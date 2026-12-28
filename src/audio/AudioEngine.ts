import { AudioSourceType, MusicFeatures, TrackMetadata } from '../types/visualizer';
import { BUILT_IN_TRACKS, generateClubAudioBuffer } from './clubTracks';

export interface AudioEngineListeners {
  onFeaturesUpdate?: (features: MusicFeatures) => void;
  onTrackChange?: (track: TrackMetadata) => void;
  onPlaybackStateChange?: (isPlaying: boolean) => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onError?: (error: string) => void;
  onSourceChange?: (source: AudioSourceType, statusMsg?: string) => void;
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private masterGain: GainNode | null = null;
  private silentSink: GainNode | null = null;
  
  // Audio sources
  private currentSourceType: AudioSourceType = 'file';
  private sourceStatusMessage: string = 'Ready';
  private micStream: MediaStream | null = null;
  private micSourceNode: MediaStreamAudioSourceNode | null = null;
  private deviceStream: MediaStream | null = null;
  private deviceSourceNode: MediaStreamAudioSourceNode | null = null;

  // File playback
  private currentBuffer: AudioBuffer | null = null;
  private bufferSource: AudioBufferSourceNode | null = null;
  private playbackStartTime: number = 0;
  private pausedAtTime: number = 0;
  private isPlaying: boolean = false;
  private isTrackLoaded: boolean = false;

  // Track metadata
  private currentTrack: TrackMetadata = BUILT_IN_TRACKS[0];
  private currentTrackIndex: number = 0;

  // Audio Analysis Data
  private frequencyData: Uint8Array = new Uint8Array(1024);
  private timeDomainData: Uint8Array = new Uint8Array(1024);
  
  // Beat / Kick detection internals
  private beatThreshold: number = 0.28;
  private beatHistory: number[] = [];
  private lastBeatTime: number = 0;
  private beatIntervals: number[] = [];
  private beatCount: number = 0;
  private estimatedBpm: number = 128;
  private beatPulse: number = 0;
  private kickPulse: number = 0;
  private quietTimer: number = 0;
  private isQuiet: boolean = false;

  // Sliders & Battery Optimization
  public bassSensitivity: number = 1.0;
  public beatSensitivity: number = 1.0;
  public overallIntensity: number = 1.0;
  public targetFps: number = 30; // Limit FPS to 30 for battery consumption
  private lastProcessTimestamp: number = 0;

  private listeners: AudioEngineListeners = {};
  private animationFrameId: number | null = null;
  private silentMediaAudio: HTMLAudioElement | null = null;
  private lastMediaSessionPositionUpdate: number = 0;

  // Autonomous No-Input Random Visualizer state
  private randomBpm: number = 128;
  private nextRandomBeatTime: number = 0;
  private randomSection: 'drop' | 'groove' | 'breakdown' = 'groove';
  private randomSectionBeatsLeft: number = 16;
  private randomEnergyLevel: number = 0.55;
  private randomSoftMode: boolean = true;
  private lastBreakdownFrameTime: number = 0;

  constructor(listeners: AudioEngineListeners = {}) {
    this.listeners = listeners;
    this.setupMediaSession();
  }

  public setListeners(listeners: AudioEngineListeners) {
    this.listeners = { ...this.listeners, ...listeners };
  }

  private initContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtxClass();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0.82;
      this.frequencyData = new Uint8Array(this.analyser.frequencyBinCount);
      this.timeDomainData = new Uint8Array(this.analyser.frequencyBinCount);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.9;
      this.masterGain.connect(this.ctx.destination);

      // Silent sink node ensures Chromium/WebKit actively processes and pulls audio buffers
      // through the AnalyserNode for live MediaStream sources (mic and device capture)
      this.silentSink = this.ctx.createGain();
      this.silentSink.gain.value = 0;
      this.analyser.connect(this.silentSink);
      this.silentSink.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public async startLoop() {
    if (this.currentSourceType !== 'none') {
      this.initContext();
    }
    if (!this.animationFrameId) {
      this.processLoop();
    }
  }

  public stopLoop() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Load a built-in club track and synthesize buffer
   */
  public async loadBuiltInTrack(index: number = 0): Promise<void> {
    const ctx = this.initContext();
    const track = BUILT_IN_TRACKS[index % BUILT_IN_TRACKS.length];
    this.currentTrackIndex = index % BUILT_IN_TRACKS.length;
    this.currentTrack = track;
    this.currentSourceType = 'file';
    this.sourceStatusMessage = `Loaded: ${track.title}`;

    this.stopCurrentPlayback();
    
    // Generate buffer dynamically
    this.currentBuffer = generateClubAudioBuffer(ctx, track.style, track.bpm, track.duration);
    this.pausedAtTime = 0;
    this.isTrackLoaded = true;

    this.listeners.onTrackChange?.(this.currentTrack);
    this.listeners.onSourceChange?.(this.currentSourceType, this.sourceStatusMessage);
    this.listeners.onTimeUpdate?.(0, track.duration);
    this.updateMediaSession();
  }

  /**
   * Play / Pause toggle supporting file, microphone, device audio, and no-input random mode
   */
  public togglePlay(): void {
    if (this.currentSourceType === 'file') {
      if (this.isPlaying) {
        this.pause();
      } else {
        this.play();
      }
    } else if (this.currentSourceType === 'none') {
      this.isPlaying = !this.isPlaying;
      this.updateMediaSession();
      this.listeners.onPlaybackStateChange?.(this.isPlaying);
      if (this.isPlaying) {
        this.startLoop();
      }
    } else if (this.currentSourceType === 'mic') {
      if (this.isPlaying) {
        this.stopCurrentPlayback();
        this.disconnectLiveSources();
        this.isPlaying = false;
        this.pauseSilentMediaAudio();
        this.updateMediaSession();
        this.listeners.onPlaybackStateChange?.(false);
      } else {
        this.setMicrophoneSource();
      }
    } else if (this.currentSourceType === 'device') {
      if (this.isPlaying) {
        this.stopCurrentPlayback();
        this.disconnectLiveSources();
        this.isPlaying = false;
        this.pauseSilentMediaAudio();
        this.updateMediaSession();
        this.listeners.onPlaybackStateChange?.(false);
      } else {
        this.setDeviceAudioSource();
      }
    }
  }

  public play(): void {
    const ctx = this.initContext();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (this.currentSourceType !== 'file' || !this.currentBuffer) {
      if (!this.currentBuffer) {
        this.loadBuiltInTrack(0).then(() => this.play());
      }
      return;
    }

    if (this.isPlaying) return;

    this.bufferSource = ctx.createBufferSource();
    this.bufferSource.buffer = this.currentBuffer;

    if (this.analyser) {
      this.bufferSource.connect(this.analyser);
    }
    if (this.masterGain) {
      this.bufferSource.connect(this.masterGain);
    }

    const offset = this.pausedAtTime % this.currentBuffer.duration;
    this.playbackStartTime = ctx.currentTime - offset;
    this.bufferSource.start(0, offset);

    this.bufferSource.onended = () => {
      if (this.isPlaying) {
        this.nextTrack();
      }
    };

    this.isPlaying = true;
    this.startSilentMediaAudio();
    this.updateMediaSession();
    this.listeners.onPlaybackStateChange?.(true);
    this.startLoop();
  }

  public pause(): void {
    if (!this.isPlaying) return;
    if (this.currentSourceType === 'none') {
      this.isPlaying = false;
      this.updateMediaSession();
      this.listeners.onPlaybackStateChange?.(false);
      return;
    }
    if (this.ctx && this.bufferSource) {
      this.pausedAtTime = this.ctx.currentTime - this.playbackStartTime;
      try {
        this.bufferSource.stop();
        this.bufferSource.disconnect();
      } catch {
        // already stopped
      }
      this.bufferSource = null;
    }
    this.isPlaying = false;
    this.pauseSilentMediaAudio();
    this.updateMediaSession();
    this.listeners.onPlaybackStateChange?.(false);
  }

  public seek(targetTime: number): void {
    if (this.currentSourceType !== 'file' || !this.currentBuffer) return;
    const clampedTime = Math.max(0, Math.min(targetTime, this.currentBuffer.duration));
    const wasPlaying = this.isPlaying;
    if (wasPlaying) {
      this.pause();
      this.pausedAtTime = clampedTime;
      this.play();
    } else {
      this.pausedAtTime = clampedTime;
      this.listeners.onTimeUpdate?.(this.pausedAtTime, this.currentBuffer.duration);
      this.updateMediaSessionPosition(clampedTime, this.currentBuffer.duration);
    }
  }

  public nextTrack(): void {
    const nextIdx = (this.currentTrackIndex + 1) % BUILT_IN_TRACKS.length;
    this.loadBuiltInTrack(nextIdx).then(() => {
      this.play();
    });
  }

  public prevTrack(): void {
    const prevIdx = (this.currentTrackIndex - 1 + BUILT_IN_TRACKS.length) % BUILT_IN_TRACKS.length;
    this.loadBuiltInTrack(prevIdx).then(() => {
      this.play();
    });
  }

  public async loadUserAudioFile(file: File): Promise<void> {
    const ctx = this.initContext();
    this.stopCurrentPlayback();
    this.disconnectLiveSources();

    try {
      this.sourceStatusMessage = `Decoding: ${file.name}...`;
      this.listeners.onSourceChange?.('file', this.sourceStatusMessage);
      
      const arrayBuffer = await file.arrayBuffer();
      const decodedBuffer = await ctx.decodeAudioData(arrayBuffer);
      
      this.currentBuffer = decodedBuffer;
      this.currentSourceType = 'file';
      this.pausedAtTime = 0;
      this.isTrackLoaded = true;

      // Extract title and artist from filename
      let title = file.name.replace(/\.[^/.]+$/, "");
      let artist = 'Local Audio';
      if (title.includes(' - ')) {
        const parts = title.split(' - ');
        artist = parts[0].trim();
        title = parts[1].trim();
      }

      this.currentTrack = {
        id: `user-${Date.now()}`,
        title,
        artist,
        duration: decodedBuffer.duration,
        sourceType: 'file',
        bpm: 128
      };

      this.sourceStatusMessage = `Playing: ${this.currentTrack.title}`;
      this.listeners.onTrackChange?.(this.currentTrack);
      this.listeners.onSourceChange?.(this.currentSourceType, this.sourceStatusMessage);
      this.play();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to decode audio file';
      this.sourceStatusMessage = `Error: ${msg}`;
      this.listeners.onError?.(msg);
      this.listeners.onSourceChange?.('file', this.sourceStatusMessage);
    }
  }

  /**
   * Switch to Microphone input with high-sensitivity audio stream
   */
  public async setMicrophoneSource(): Promise<boolean> {
    const ctx = this.initContext();
    this.stopCurrentPlayback();
    this.disconnectLiveSources();

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Microphone access is not supported in this browser environment');
      }

      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        }
      });

      this.micSourceNode = ctx.createMediaStreamSource(this.micStream);
      if (this.analyser) {
        this.micSourceNode.connect(this.analyser);
      }

      this.currentSourceType = 'mic';
      this.sourceStatusMessage = 'Active: Microphone Input';
      this.currentTrack = {
        id: 'mic-live',
        title: 'Microphone Input',
        artist: 'Live Audio Stream',
        duration: 0,
        sourceType: 'mic',
      };

      this.isPlaying = true;
      this.startSilentMediaAudio();
      this.updateMediaSession();
      this.listeners.onTrackChange?.(this.currentTrack);
      this.listeners.onSourceChange?.('mic', this.sourceStatusMessage);
      this.listeners.onPlaybackStateChange?.(true);
      this.startLoop();
      return true;
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Microphone permission denied';
      this.sourceStatusMessage = `Unavailable: ${errMsg}`;
      this.listeners.onError?.(this.sourceStatusMessage);
      this.listeners.onSourceChange?.('mic', this.sourceStatusMessage);
      return false;
    }
  }

  /**
   * Switch to Device Audio (Capture System/Tab Audio or Mobile High-Fidelity Speaker Capture)
   */
  public async setDeviceAudioSource(): Promise<boolean> {
    const ctx = this.initContext();
    this.stopCurrentPlayback();
    this.disconnectLiveSources();

    // Check platform: mobile devices (Android / iOS) do not allow browser interception of internal app audio via getDisplayMedia
    const isMobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    const hasDisplayMedia = !!(navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function');

    // 1. Mobile or environments where getDisplayMedia is absent:
    // Seamlessly activate High-Fidelity Speaker / Device Audio Sensor (uncompressed raw audio capture)
    if (!hasDisplayMedia || isMobile) {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Device audio sensor is not available in this browser environment');
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
            channelCount: 2,
          }
        });

        this.deviceStream = stream;
        this.deviceSourceNode = ctx.createMediaStreamSource(this.deviceStream);
        if (this.analyser) {
          this.deviceSourceNode.connect(this.analyser);
        }

        this.currentSourceType = 'device';
        this.sourceStatusMessage = 'Active: Device / Speaker Audio (High-Fidelity Raw Sensor)';
        this.currentTrack = {
          id: 'device-live',
          title: 'Device / Speaker Audio',
          artist: 'High-Fidelity Audio Stream',
          duration: 0,
          sourceType: 'device'
        };

        this.isPlaying = true;
        this.startSilentMediaAudio();
        this.updateMediaSession();
        this.listeners.onTrackChange?.(this.currentTrack);
        this.listeners.onSourceChange?.('device', this.sourceStatusMessage);
        this.listeners.onPlaybackStateChange?.(true);
        this.startLoop();
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Permission denied for device audio capture';
        this.sourceStatusMessage = `Device audio unavailable: ${msg}`;
        this.listeners.onError?.(this.sourceStatusMessage);
        this.listeners.onSourceChange?.('device', this.sourceStatusMessage);
        return false;
      }
    }

    // 2. Desktop (Chrome, Edge, Firefox, Brave): Capture System/Tab Audio
    try {
      let stream: MediaStream | null = null;
      try {
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          } as any,
        });
      } catch (firstErr: any) {
        if (firstErr.name === 'NotAllowedError' || firstErr.name === 'AbortError') {
          throw firstErr;
        }
        // Fallback to basic parameters
        stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      }

      if (!stream) {
        throw new Error('Failed to acquire device audio stream');
      }

      const audioTracks = stream.getAudioTracks();
      if (!audioTracks || audioTracks.length === 0) {
        stream.getTracks().forEach(t => t.stop());
        throw new Error('No audio track selected: In the browser share popup, select a "Tab" (like Spotify/YouTube) and check "Also share audio"');
      }

      // Stop video tracks immediately so no unnecessary screen recording overhead is run
      stream.getVideoTracks().forEach(track => {
        try {
          track.stop();
        } catch {}
      });

      this.deviceStream = stream;
      this.deviceSourceNode = ctx.createMediaStreamSource(this.deviceStream);
      if (this.analyser) {
        this.deviceSourceNode.connect(this.analyser);
      }

      // Handle stream end (user clicks browser "Stop sharing" bar)
      audioTracks.forEach(track => {
        track.onended = () => {
          if (this.currentSourceType === 'device') {
            this.sourceStatusMessage = 'Device audio stream stopped';
            this.isPlaying = false;
            this.pauseSilentMediaAudio();
            this.updateMediaSession();
            this.listeners.onSourceChange?.('device', this.sourceStatusMessage);
            this.listeners.onPlaybackStateChange?.(false);
          }
        };
      });

      this.currentSourceType = 'device';
      this.sourceStatusMessage = 'Active: Device / System Audio Stream';
      this.currentTrack = {
        id: 'device-live',
        title: 'Device / System Audio Stream',
        artist: 'System Stream',
        duration: 0,
        sourceType: 'device'
      };

      this.isPlaying = true;
      this.startSilentMediaAudio();
      this.updateMediaSession();
      this.listeners.onTrackChange?.(this.currentTrack);
      this.listeners.onSourceChange?.('device', this.sourceStatusMessage);
      this.listeners.onPlaybackStateChange?.(true);
      this.startLoop();
      return true;
    } catch (err: any) {
      const isAbort = err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'AbortError');
      const errMsg = isAbort 
        ? 'Capture cancelled (make sure to select a tab and check "Share audio")' 
        : (err instanceof Error ? err.message : 'Device audio unavailable');
        
      this.sourceStatusMessage = errMsg;
      this.listeners.onError?.(errMsg);
      this.listeners.onSourceChange?.('device', this.sourceStatusMessage);
      return false;
    }
  }

  /**
   * Switch to No Input (Autonomous Random Music Visualizer - zero mic/audio permissions needed)
   */
  public async setNoInputSource(mode: 'soft' | 'normal' = 'soft'): Promise<boolean> {
    this.stopCurrentPlayback();
    this.disconnectLiveSources();
    this.pauseSilentMediaAudio();

    this.currentSourceType = 'none';
    this.randomSoftMode = mode === 'soft';
    this.randomBpm = this.randomSoftMode
      ? 92 + Math.floor(Math.random() * 18)
      : 122 + Math.floor(Math.random() * 18);
    this.estimatedBpm = this.randomBpm;
    this.nextRandomBeatTime = performance.now() + 180;
    this.randomSection = this.randomSoftMode ? 'groove' : 'drop';
    this.randomSectionBeatsLeft = 12 + Math.floor(Math.random() * 12);
    this.randomEnergyLevel = this.randomSoftMode ? 0.42 : 0.85;

    this.sourceStatusMessage = this.randomSoftMode
      ? 'Active: No Input (Soft Random Visualizer)'
      : 'Active: No Input (Random Visualizer)';
    this.currentTrack = {
      id: 'no-input-random',
      title: this.randomSoftMode ? 'Ambient Random Motion' : 'Random Music Visualizer',
      artist: 'No Input • Autonomous Groove',
      duration: 0,
      sourceType: 'none',
      bpm: this.randomBpm,
    };

    this.isPlaying = true;
    this.updateMediaSession();
    this.listeners.onTrackChange?.(this.currentTrack);
    this.listeners.onSourceChange?.('none', this.sourceStatusMessage);
    this.listeners.onPlaybackStateChange?.(true);
    this.startLoop();
    return true;
  }

  /**
   * Configure Media Session API for Android / Desktop notification & lock screen media controls
   */
  private setupMediaSession(): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;

    try {
      navigator.mediaSession.setActionHandler('play', () => {
        this.togglePlay();
      });

      navigator.mediaSession.setActionHandler('pause', () => {
        this.pause();
      });

      navigator.mediaSession.setActionHandler('previoustrack', () => {
        if (this.currentSourceType === 'file') {
          this.prevTrack();
        }
      });

      navigator.mediaSession.setActionHandler('nexttrack', () => {
        if (this.currentSourceType === 'file') {
          this.nextTrack();
        }
      });

      try {
        navigator.mediaSession.setActionHandler('seekto', (details) => {
          if (details.seekTime !== undefined) {
            this.seek(details.seekTime);
          }
        });
      } catch {}

      try {
        navigator.mediaSession.setActionHandler('seekforward', (details) => {
          const skip = details.seekOffset || 10;
          this.seek(this.getCurrentTime() + skip);
        });
      } catch {}

      try {
        navigator.mediaSession.setActionHandler('seekbackward', (details) => {
          const skip = details.seekOffset || 10;
          this.seek(this.getCurrentTime() - skip);
        });
      } catch {}

      try {
        navigator.mediaSession.setActionHandler('stop', () => {
          this.pause();
        });
      } catch {}
    } catch (e) {
      console.warn('Failed to register mediaSession action handlers:', e);
    }
  }

  /**
   * Sync active metadata, artwork, and playback state with system media notification
   */
  public updateMediaSession(): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;

    try {
      const isLiveStream = this.currentSourceType === 'mic' || this.currentSourceType === 'device';
      const sourceLabel = this.currentSourceType === 'device'
        ? 'Device Audio Stream'
        : this.currentSourceType === 'mic'
          ? 'Live Microphone Stream'
          : this.currentSourceType === 'none'
            ? 'No Input • Random Visualizer'
            : 'Club Music Visualizer';

      navigator.mediaSession.metadata = new MediaMetadata({
        title: this.currentTrack.title,
        artist: this.currentTrack.artist || 'Club Visualizer',
        album: sourceLabel,
        artwork: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
        ],
      });

      navigator.mediaSession.playbackState = this.isPlaying ? 'playing' : (isLiveStream ? 'playing' : 'paused');
    } catch (e) {
      console.warn('Error updating mediaSession metadata:', e);
    }
  }

  /**
   * Update position state in system media notification (scrubber sync)
   */
  private updateMediaSessionPosition(position: number, duration: number): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (this.currentSourceType !== 'file') return;

    try {
      if ('setPositionState' in navigator.mediaSession && duration > 0 && position >= 0 && position <= duration) {
        navigator.mediaSession.setPositionState({
          duration,
          playbackRate: 1.0,
          position,
        });
      }
    } catch {}
  }

  /**
   * Low-volume background audio loop ensuring Android OS keeps the media notification active
   */
  private startSilentMediaAudio(): void {
    try {
      if (!this.silentMediaAudio) {
        this.silentMediaAudio = new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAP8A/w==');
        this.silentMediaAudio.loop = true;
        this.silentMediaAudio.volume = 0.01;
      }
      this.silentMediaAudio.play().catch(() => {});
    } catch {}
  }

  private pauseSilentMediaAudio(): void {
    try {
      if (this.silentMediaAudio && !this.silentMediaAudio.paused) {
        this.silentMediaAudio.pause();
      }
    } catch {}
  }

  public setVolume(val: number): void {
    const clamped = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(clamped, this.ctx.currentTime);
    }
  }

  public getVolume(): number {
    return this.masterGain ? this.masterGain.gain.value : 0.9;
  }

  public getCurrentTime(): number {
    if (this.currentSourceType !== 'file' || !this.ctx) return 0;
    if (this.isPlaying) {
      return (this.ctx.currentTime - this.playbackStartTime) % (this.currentBuffer?.duration || 1);
    }
    return this.pausedAtTime;
  }

  public getDuration(): number {
    return this.currentBuffer?.duration || 0;
  }

  public getSourceType(): AudioSourceType {
    return this.currentSourceType;
  }

  public getSourceStatus(): string {
    return this.sourceStatusMessage;
  }

  public getCurrentTrack(): TrackMetadata {
    return this.currentTrack;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  private stopCurrentPlayback() {
    if (this.bufferSource) {
      try {
        this.bufferSource.stop();
        this.bufferSource.disconnect();
      } catch {
        // already stopped
      }
      this.bufferSource = null;
    }
    this.isPlaying = false;
    this.listeners.onPlaybackStateChange?.(false);
  }

  private disconnectLiveSources() {
    if (this.micSourceNode) {
      this.micSourceNode.disconnect();
      this.micSourceNode = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach(t => t.stop());
      this.micStream = null;
    }
    if (this.deviceSourceNode) {
      this.deviceSourceNode.disconnect();
      this.deviceSourceNode = null;
    }
    if (this.deviceStream) {
      this.deviceStream.getTracks().forEach(t => t.stop());
      this.deviceStream = null;
    }
  }

  /**
   * Main audio analysis loop executing throttled to targetFps (30 FPS default for battery saving)
   */
  private processLoop = (timestamp?: number) => {
    this.animationFrameId = requestAnimationFrame(this.processLoop);

    const now = typeof timestamp === 'number' ? timestamp : performance.now();
    const minInterval = 1000 / (this.targetFps || 30);
    if (this.lastProcessTimestamp && (now - this.lastProcessTimestamp) < (minInterval - 1.5)) {
      return;
    }
    this.lastProcessTimestamp = now;

    if (this.currentSourceType === 'none') {
      this.processAutonomousRandomLoop(now);
      return;
    }

    if (!this.analyser || !this.ctx) return;

    this.analyser.getByteFrequencyData(this.frequencyData as unknown as Uint8Array<ArrayBuffer>);
    this.analyser.getByteTimeDomainData(this.timeDomainData as unknown as Uint8Array<ArrayBuffer>);

    const sampleRate = this.ctx.sampleRate;
    const binCount = this.analyser.frequencyBinCount;
    const nyquist = sampleRate / 2;
    const hzPerBin = nyquist / binCount;

    // Helper to calculate energy in Hz range
    const getBandEnergy = (lowHz: number, highHz: number): number => {
      const lowBin = Math.max(0, Math.floor(lowHz / hzPerBin));
      const highBin = Math.min(binCount - 1, Math.ceil(highHz / hzPerBin));
      if (highBin <= lowBin) return 0;
      let sum = 0;
      for (let i = lowBin; i <= highBin; i++) {
        sum += this.frequencyData[i];
      }
      return sum / ((highBin - lowBin + 1) * 255);
    };

    // Calculate bands
    const rawBass = getBandEnergy(20, 220);
    const rawMid = getBandEnergy(220, 2500);
    const rawHigh = getBandEnergy(2500, 14000);

    // Scaled by sensitivities
    const bass = Math.min(1.0, rawBass * this.bassSensitivity * this.overallIntensity);
    const mid = Math.min(1.0, rawMid * this.overallIntensity);
    const high = Math.min(1.0, rawHigh * this.overallIntensity);
    const energy = Math.min(1.0, (bass * 0.5 + mid * 0.3 + high * 0.2));
    // Beat Detection (spectral flux in bass/kick region)
    // 40Hz - 140Hz is the punchy kick region
    const kickBand = getBandEnergy(40, 120) * this.beatSensitivity;
    let isKick = false;
    let isBeat = false;

    // Pulse decays smoothly
    this.beatPulse = Math.max(0, this.beatPulse - 0.05);
    this.kickPulse = Math.max(0, this.kickPulse - 0.08);

    // Beat & Kick detection with rolling average threshold
    this.beatHistory.push(kickBand);
    if (this.beatHistory.length > 45) {
      this.beatHistory.shift();
    }
    const avgEnergy = this.beatHistory.reduce((a, b) => a + b, 0) / this.beatHistory.length;
    const kickVariance = kickBand - avgEnergy;

    // Minimum 180ms debounce between beats (max 333 BPM)
    const timeSinceLastBeat = now - this.lastBeatTime;
    const dynamicThreshold = Math.max(0.18, avgEnergy * 1.35);

    if (kickBand > dynamicThreshold && kickVariance > 0.08 && timeSinceLastBeat > 210) {
      isBeat = true;
      this.beatPulse = 1.0;
      this.beatCount++;

      // Kick if the low bass energy is very pronounced
      if (rawBass > 0.35) {
        isKick = true;
        this.kickPulse = 1.0;
      }

      // Rolling BPM estimate
      if (this.lastBeatTime > 0 && timeSinceLastBeat < 1200) {
        const instantBpm = 60000 / timeSinceLastBeat;
        if (instantBpm >= 65 && instantBpm <= 185) {
          this.beatIntervals.push(instantBpm);
          if (this.beatIntervals.length > 8) this.beatIntervals.shift();
          this.estimatedBpm = Math.round(
            this.beatIntervals.reduce((a, b) => a + b, 0) / this.beatIntervals.length
          );
        }
      }
      this.lastBeatTime = now;
    }

    // Quiet Section Detection
    if (energy < 0.05) {
      this.quietTimer += 16;
      if (this.quietTimer > 1200) {
        this.isQuiet = true;
      }
    } else {
      this.quietTimer = 0;
      this.isQuiet = false;
    }

    const features: MusicFeatures = {
      bass,
      mid,
      high,
      energy,
      rawBass,
      rawMid,
      rawHigh,
      isBeat,
      beatPulse: this.beatPulse,
      isKick,
      kickPulse: this.kickPulse,
      beatCount: this.beatCount,
      bpm: this.estimatedBpm,
      isQuiet: this.isQuiet,
      frequencyData: this.frequencyData,
      timeDomainData: this.timeDomainData
    };

    this.listeners.onFeaturesUpdate?.(features);

    // Time update for file playback
    if (this.currentSourceType === 'file' && this.isPlaying && this.currentBuffer) {
      const cur = this.getCurrentTime();
      this.listeners.onTimeUpdate?.(cur, this.currentBuffer.duration);
      if (now - this.lastMediaSessionPositionUpdate > 1000) {
        this.lastMediaSessionPositionUpdate = now;
        this.updateMediaSessionPosition(cur, this.currentBuffer.duration);
      }
    }
  };

  /**
   * Autonomous procedural beat & spectrum synthesis for "No Input (Random Visualizer)" mode.
   * Alternates organically between energetic club beat drops, grooves, and brief no-beat breakdowns.
   */
  private processAutonomousRandomLoop(now: number): void {
    this.beatPulse = Math.max(0, this.beatPulse - 0.055);
    this.kickPulse = Math.max(0, this.kickPulse - 0.085);

    if (!this.isPlaying) {
      this.frequencyData.fill(0);
      this.timeDomainData.fill(128);
      this.listeners.onFeaturesUpdate?.({
        bass: 0,
        mid: 0,
        high: 0,
        energy: 0,
        rawBass: 0,
        rawMid: 0,
        rawHigh: 0,
        isBeat: false,
        beatPulse: this.beatPulse,
        isKick: false,
        kickPulse: this.kickPulse,
        beatCount: this.beatCount,
        bpm: this.randomBpm,
        isQuiet: true,
        frequencyData: this.frequencyData,
        timeDomainData: this.timeDomainData,
      });
      return;
    }

    const t = now * 0.001;
    const beatMs = 60000 / Math.max(70, this.randomBpm);
    let isBeat = false;
    let isKick = false;

    if (this.nextRandomBeatTime <= 0) {
      this.nextRandomBeatTime = now + beatMs;
    }

    // Section transitions: breakdown (no-beat ambient section for ~3-5s) vs drop/groove (energetic beats)
    if (this.randomSection === 'breakdown') {
      if (now - this.lastBreakdownFrameTime > 3600 + Math.random() * 1400) {
        this.randomSection = Math.random() < 0.65 ? 'drop' : 'groove';
        this.randomSectionBeatsLeft = 12 + Math.floor(Math.random() * 16);
        this.randomBpm = 114 + Math.floor(Math.random() * 28); // random BPM shift 114-141
        this.estimatedBpm = this.randomBpm;
        this.randomEnergyLevel = this.randomSection === 'drop' ? 0.92 : 0.72;
        this.nextRandomBeatTime = now;
      }
    }

    if (this.randomSection !== 'breakdown' && now >= this.nextRandomBeatTime) {
      // Advance beat timer
      while (this.nextRandomBeatTime <= now) {
        this.nextRandomBeatTime += beatMs;
      }

      isBeat = true;
      this.beatCount++;
      this.beatPulse = 1.0;

      // Kick hits strongly on drops and most groove beats
      const kickProb = this.randomSection === 'drop' ? 0.9 : 0.7;
      if (Math.random() < kickProb) {
        isKick = true;
        this.kickPulse = 1.0;
      }

      this.randomSectionBeatsLeft--;
      if (this.randomSectionBeatsLeft <= 0) {
        const roll = Math.random();
        if (roll < 0.35) {
          this.randomSection = 'breakdown';
          this.lastBreakdownFrameTime = now;
          this.randomEnergyLevel = 0.2;
        } else if (roll < 0.72) {
          this.randomSection = 'drop';
          this.randomSectionBeatsLeft = 12 + Math.floor(Math.random() * 16);
          this.randomEnergyLevel = 0.85 + Math.random() * 0.15;
        } else {
          this.randomSection = 'groove';
          this.randomSectionBeatsLeft = 8 + Math.floor(Math.random() * 12);
          this.randomBpm = 116 + Math.floor(Math.random() * 24);
          this.estimatedBpm = this.randomBpm;
          this.randomEnergyLevel = 0.65 + Math.random() * 0.15;
        }
      }
    }

    // Compute procedural bands synced to beat/breakdown state (gentle wave curve in soft mode)
    const isBreakdown = this.randomSection === 'breakdown';
    const scaleSoft = this.randomSoftMode ? 0.52 : 1.0;
    const bassWave = this.randomSoftMode
      ? 0.14 + (Math.sin(t * 1.15) * 0.5 + 0.5) * 0.22 + this.beatPulse * 0.16
      : isBreakdown
        ? 0.08 + Math.sin(t * 1.8) * 0.04
        : Math.min(1, 0.18 + this.kickPulse * 0.68 + this.beatPulse * 0.25 + Math.sin(t * 3.1) * 0.06);
    const midWave = this.randomSoftMode
      ? 0.16 + (Math.sin(t * 1.7 + 1.1) * 0.5 + 0.5) * 0.24 + this.beatPulse * 0.10
      : isBreakdown
        ? 0.18 + (Math.sin(t * 2.3) * 0.5 + 0.5) * 0.16
        : Math.min(1, 0.24 + (Math.sin(t * 5.7) * 0.5 + 0.5) * 0.28 * this.randomEnergyLevel + this.beatPulse * 0.22);
    const highWave = this.randomSoftMode
      ? 0.10 + (Math.cos(t * 2.4 + 0.5) * 0.5 + 0.5) * 0.18
      : isBreakdown
        ? 0.12 + (Math.cos(t * 4.1) * 0.5 + 0.5) * 0.12
        : Math.min(1, 0.22 + (Math.sin(t * 11.3) * 0.5 + 0.5) * 0.34 * this.randomEnergyLevel + (isBeat ? 0.25 : 0));

    const rawBass = Math.max(0, Math.min(1, bassWave));
    const rawMid = Math.max(0, Math.min(1, midWave));
    const rawHigh = Math.max(0, Math.min(1, highWave));

    const bass = Math.min(1.0, rawBass * this.bassSensitivity * this.overallIntensity * scaleSoft);
    const mid = Math.min(1.0, rawMid * this.overallIntensity * scaleSoft);
    const high = Math.min(1.0, rawHigh * this.overallIntensity * scaleSoft);
    const energy = Math.min(1.0, bass * 0.5 + mid * 0.3 + high * 0.2);

    // Populate synthetic frequencyData & timeDomainData for visualizers (EQ bars, waveform, liquid, cyber, etc.)
    const len = this.frequencyData.length;
    for (let i = 0; i < len; i++) {
      const ratio = i / len;
      let amp = 0;
      if (ratio < 0.08) {
        // Sub-bass & kick bins
        amp = rawBass * (1 - ratio / 0.08 * 0.25) * (0.85 + Math.sin(i * 0.7 + t * 8) * 0.15);
      } else if (ratio < 0.38) {
        // Mid synth & melody bins
        const norm = (ratio - 0.08) / 0.30;
        amp = rawMid * (0.65 + 0.35 * Math.sin(norm * Math.PI * 3 + t * 5.2));
      } else {
        // High treble & hi-hat sparkle bins
        const norm = (ratio - 0.38) / 0.62;
        amp = rawHigh * (1 - norm * 0.55) * (0.5 + 0.5 * Math.sin(i * 0.35 + t * 14));
      }
      this.frequencyData[i] = Math.max(0, Math.min(255, Math.floor(amp * 255)));

      const waveVal = Math.sin(ratio * Math.PI * 10 + t * 16) * (0.2 + bass * 0.55)
        + Math.sin(ratio * Math.PI * 26 - t * 23) * (mid * 0.25)
        + (Math.random() - 0.5) * (high * 0.15);
      this.timeDomainData[i] = Math.max(0, Math.min(255, Math.floor(128 + waveVal * 95)));
    }

    this.listeners.onFeaturesUpdate?.({
      bass,
      mid,
      high,
      energy,
      rawBass,
      rawMid,
      rawHigh,
      isBeat,
      beatPulse: this.beatPulse,
      isKick,
      kickPulse: this.kickPulse,
      beatCount: this.beatCount,
      bpm: this.randomBpm,
      isQuiet: isBreakdown && energy < 0.22,
      frequencyData: this.frequencyData,
      timeDomainData: this.timeDomainData,
    });
  }
}
