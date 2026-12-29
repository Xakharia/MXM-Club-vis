/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  VisualThemeType, 
  MusicFeatures, 
  Preset, 
  TMDancersConfig, 
  DancerClip, 
  TrackMetadata, 
  LyricLine, 
  LyricFont,
  DanceGenre,
  AIDancerProfile,
  AIThemeConfig,
  StrobeTriggerMode,
  LyricSourceType,
  LyricSourceStatus,
  AudioSourceType,
  TvPerformanceProfile
} from './types/visualizer';
import { AudioEngine } from './audio/AudioEngine';
import { BUILT_IN_TRACKS } from './audio/clubTracks';
import { ThemeRegistry, VisualThemeRenderContext } from './visuals/ThemeEngine';
import { MinimalTheme } from './visuals/themes/MinimalTheme';
import { StrobeTheme } from './visuals/themes/StrobeTheme';
import { CyberTheme } from './visuals/themes/CyberTheme';
import { LiquidTheme } from './visuals/themes/LiquidTheme';
import { SilhouetteTheme } from './visuals/themes/SilhouetteTheme';
import { AITheme, DEFAULT_AI_THEME } from './visuals/themes/AITheme';
import { backgroundBarsVisualizer } from './visuals/effects/BackgroundBarsVisualizer';
import { loadAllDancerClips, saveUserVideoClip, removeUserVideoClip, BUILT_IN_DANCER_CLIPS } from './visuals/dancerClips';
import { LyricsService } from './lyrics/LyricsService';
import { AIThemeService } from './services/aiThemeService';
import { LyricsOverlay } from './components/LyricsOverlay';
import { NowPlayingOverlay } from './components/NowPlayingOverlay';
import { TransportBar } from './components/TransportBar';
import { VolumeGestureOverlay } from './components/VolumeGestureOverlay';
import { TMDancersOverlay } from './components/TMDancersOverlay';
import { StrobeSafetyModal } from './components/StrobeSafetyModal';
import { UnifiedSettingsModal, SettingsTabType } from './components/UnifiedSettingsModal';
import { TVStartupWizard } from './components/TVStartupWizard';
import { RemoteControlView } from './components/RemoteControlView';
import {
  RemoteAction,
  RemoteClipMeta,
  RemotePresence,
  RemoteSyncedState,
  RemoteTransportMode,
  createOrJoinTvRoom,
  getClientId,
  getRemoteServerBaseUrl,
  getSavedTvPairCode,
  resolveRemoteUrl,
  sendRemoteUpdate,
  startLocalWifiRemoteServer,
  subscribeRemoteRoom,
} from './services/remoteControlService';
import {
  focusElement,
  handleSpatialDpadKeyDown,
  isBackKey,
  isConfirmKey,
  isDpadKey,
  isTvModeEnabled,
  loadSavedTvProfile,
  saveTvProfile,
} from './utils/tvRemoteNav';
import { BpmCounterHud } from './components/BpmCounterHud';
import { beatBreathingEffect } from './visuals/effects/BeatBreathingEffect';
import { BeatRhythmConfig, DEFAULT_BEAT_RHYTHM_CONFIG } from './types/visualizer';
import { Maximize, Sparkles, Film, Plus, Settings } from 'lucide-react';

// Create persistent theme instances
const minimalTheme = new MinimalTheme();
const strobeTheme = new StrobeTheme();
const cyberTheme = new CyberTheme();
const liquidTheme = new LiquidTheme();
const silhouetteTheme = new SilhouetteTheme();
const aiTheme = new AITheme();

// Register clean themes
ThemeRegistry.register(minimalTheme);
ThemeRegistry.register(strobeTheme);
ThemeRegistry.register(cyberTheme);
ThemeRegistry.register(liquidTheme);
ThemeRegistry.register(silhouetteTheme);
ThemeRegistry.register(aiTheme);

const PRESETS_STORAGE_KEY = 'club_visualizer_presets_v1';
const STROBE_WARNED_KEY = 'club_strobe_warning_acknowledged';
const APP_STATE_STORAGE_KEY = 'club_visualizer_app_state_v1';

export interface SavedAppState {
  theme?: VisualThemeType;
  backgroundColor?: string;
  intensity?: number;
  bassSensitivity?: number;
  beatSensitivity?: number;
  blurAmount?: number;
  motionBlur?: number;
  fpsLimit?: 30 | 60;
  strobeEnabled?: boolean;
  strobeIntensity?: number;
  strobeSensitivity?: number;
  strobeColor?: string;
  strobeMode?: StrobeTriggerMode;
  strobeSpeedHz?: number;
  reducedFlashMode?: boolean;
  tmConfig?: TMDancersConfig;
  lyricsEnabled?: boolean;
  lyricSourceChoice?: LyricSourceType;
  activeFonts?: LyricFont[];
  selectedLyricEffect?: string;
  customLrcFileName?: string;
  customLrcText?: string;
  volume?: number;
  currentTrackId?: string;
  beatRhythm?: BeatRhythmConfig;
  lastAudioSource?: AudioSourceType;
  visualizerOffsetX?: number;
  visualizerOffsetY?: number;
}

function loadSavedAppState(): SavedAppState | null {
  try {
    const raw = localStorage.getItem(APP_STATE_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.warn('Failed to parse saved app state:', e);
  }
  return null;
}

// Default TM Dancers configuration (Main Theme with background visualizer bars and motion blur)
const DEFAULT_TM_CONFIG: TMDancersConfig = {
  tileCount: 3,
  fitMode: 'fit',
  playMode: 'loop',
  changeInterval: 30,
  switchMode: 'beats',
  switchBeats: 16,
  switchSeconds: 10,
  shuffle: false,
  stagger: true,
  zoomMode: 'beats',
  zoomBeats: 32,
  zoomSeconds: 15,
  zoomSync: 'synced',
  showVisualizerBars: true,
  visualizerBarsStyle: 'spectrum',
  visualizerBarsMotionBlur: true,
  visualizerBarsMotionBlurAmount: 0.65,
  visualizerBarsLayer: 'behind',
  moveWithVisualizerPosition: false,
  assignedClipIds: [
    'builtin-dancer-ballroom',
    'builtin-dancer-back-tattoo',
    'builtin-dancer-neon-line',
  ],
};

// Helper to convert hex color to rgba for canvas temporal blending
function hexToRgba(hex: string, alpha: number): string {
  let c = hex.replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const num = parseInt(c, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

// Detect Android TV / Smart TV mode (also supports ?tv=1 preview override)
const IS_TV_MODE = isTvModeEnabled();

// 6 Signature Club Presets
const INITIAL_PRESETS: Preset[] = [
  {
    id: 'builtin-tm-arena',
    name: 'Video Dancers Arena (Main)',
    theme: 'tm_dancers',
    backgroundColor: '#050b18',
    intensity: 1.3,
    bassSensitivity: 1.4,
    beatSensitivity: 1.2,
    strobeEnabled: false,
    strobeIntensity: 0.7,
    strobeSensitivity: 0.75,
    reducedFlashMode: false,
    blurAmount: 0,
    motionBlur: 0.25,
    tmDancers: { ...DEFAULT_TM_CONFIG, tileCount: 3, showVisualizerBars: true, visualizerBarsMotionBlur: !IS_TV_MODE },
    isDefault: true,
  },
  {
    id: 'builtin-liquid-wave',
    name: 'Liquid Plasma Wave',
    theme: 'liquid',
    backgroundColor: '#030712',
    intensity: 1.3,
    bassSensitivity: 1.3,
    beatSensitivity: 1.4,
    strobeEnabled: false,
    strobeIntensity: 0.6,
    reducedFlashMode: false,
    blurAmount: 2,
    motionBlur: 0.30,
    tmDancers: { ...DEFAULT_TM_CONFIG },
  },
  {
    id: 'builtin-berghain',
    name: 'Berghain Dark Techno',
    theme: 'minimal',
    backgroundColor: '#000000',
    intensity: 1.4,
    bassSensitivity: 1.5,
    beatSensitivity: 1.2,
    strobeEnabled: false,
    strobeIntensity: 0.8,
    strobeSensitivity: 0.75,
    reducedFlashMode: false,
    blurAmount: 0,
    motionBlur: 0.35,
    tmDancers: { ...DEFAULT_TM_CONFIG },
  },
  {
    id: 'builtin-cyber-rave',
    name: 'Tokyo Cyber Rave',
    theme: 'cyber',
    backgroundColor: '#0e0618',
    intensity: 1.3,
    bassSensitivity: 1.3,
    beatSensitivity: 1.1,
    strobeEnabled: false,
    strobeIntensity: 0.6,
    reducedFlashMode: false,
    blurAmount: 4,
    motionBlur: 0.45,
    tmDancers: { ...DEFAULT_TM_CONFIG },
  },
  {
    id: 'builtin-ai-portal',
    name: 'AI Hyperspace Portal',
    theme: 'ai_theme',
    backgroundColor: '#04020a',
    intensity: 1.5,
    bassSensitivity: 1.4,
    beatSensitivity: 1.3,
    strobeEnabled: false,
    strobeIntensity: 0.85,
    strobeSensitivity: 0.75,
    strobeColor: '#00f0ff',
    strobeMode: 'bass_bpm',
    reducedFlashMode: false,
    blurAmount: 2,
    motionBlur: 0.40,
    tmDancers: { ...DEFAULT_TM_CONFIG },
    aiTheme: { ...DEFAULT_AI_THEME },
  },
  {
    id: 'builtin-velvet-lounge',
    name: 'Minimal Velvet Lounge',
    theme: 'minimal',
    backgroundColor: '#150508',
    intensity: 0.85,
    bassSensitivity: 1.0,
    beatSensitivity: 0.8,
    strobeEnabled: false,
    strobeIntensity: 0.4,
    reducedFlashMode: true,
    blurAmount: 6,
    motionBlur: 0.20,
    tmDancers: { ...DEFAULT_TM_CONFIG },
  },
];

export default function App() {
  const appRootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fgCanvasRef = useRef<HTMLCanvasElement>(null);
  const audioEngineRef = useRef<AudioEngine | null>(null);

  // Audio features state
  const [features, setFeatures] = useState<MusicFeatures>({
    bass: 0,
    mid: 0,
    high: 0,
    energy: 0,
    rawBass: 0,
    rawMid: 0,
    rawHigh: 0,
    isBeat: false,
    beatPulse: 0,
    isKick: false,
    kickPulse: 0,
    beatCount: 0,
    bpm: 134,
    isQuiet: false,
    frequencyData: new Uint8Array(1024),
    timeDomainData: new Uint8Array(1024),
  });

  // Saved App State from previous session
  const [savedState] = useState<SavedAppState | null>(() => loadSavedAppState());

  // Track & Playback state
  const [currentTrack, setCurrentTrack] = useState<TrackMetadata>(() => {
    if (savedState?.currentTrackId) {
      const found = BUILT_IN_TRACKS.find(t => t.id === savedState.currentTrackId);
      if (found) return found;
    }
    return BUILT_IN_TRACKS[0];
  });
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(120);
  const [sourceStatus, setSourceStatus] = useState<string>('Ready');
  const [volume, setVolume] = useState<number>(savedState?.volume ?? 0.9);
  const [lastInputSource, setLastInputSource] = useState<AudioSourceType>(savedState?.lastAudioSource ?? 'none');

  // Visual Theme & Global settings (Video Dancers is the Main Theme)
  const [theme, setTheme] = useState<VisualThemeType>(() => {
    const saved = savedState?.theme as string | undefined;
    if (!saved || saved === 'starlight' || saved === 'bass_video') return 'tm_dancers';
    return saved as VisualThemeType;
  });
  const [backgroundColor, setBackgroundColor] = useState<string>(savedState?.backgroundColor ?? '#000000');
  const [intensity, setIntensity] = useState<number>(savedState?.intensity ?? 1.2);
  const [bassSensitivity, setBassSensitivity] = useState<number>(savedState?.bassSensitivity ?? 1.2);
  const [beatSensitivity, setBeatSensitivity] = useState<number>(savedState?.beatSensitivity ?? 1.1);
  const [blurAmount, setBlurAmount] = useState<number>(savedState?.blurAmount ?? 0);
  const [motionBlur, setMotionBlur] = useState<number>(savedState?.motionBlur ?? 0.25);
  const [visualizerOffsetX, setVisualizerOffsetX] = useState<number>(savedState?.visualizerOffsetX ?? 0);
  const [visualizerOffsetY, setVisualizerOffsetY] = useState<number>(savedState?.visualizerOffsetY ?? 0);

  // Battery consumption & frame rate limit (Default 30 FPS for battery optimization)
  const [fpsLimit, setFpsLimit] = useState<30 | 60>(savedState?.fpsLimit ?? 30);

  // Strobe Light with Bass Frequency Strobe Sensitivity (max 90%, default 75%) or Configurable Speed Meter
  const [strobeEnabled, setStrobeEnabled] = useState<boolean>(savedState?.strobeEnabled ?? false);
  const [strobeIntensity, setStrobeIntensity] = useState<number>(savedState?.strobeIntensity ?? 0.75);
  const [strobeSensitivity, setStrobeSensitivity] = useState<number>(Math.min(0.90, savedState?.strobeSensitivity ?? 0.75));
  const [strobeColor, setStrobeColor] = useState<string>(savedState?.strobeColor ?? '#ffffff');
  const [strobeMode, setStrobeMode] = useState<StrobeTriggerMode>(savedState?.strobeMode ?? 'bass_bpm');
  const [strobeSpeedHz, setStrobeSpeedHz] = useState<number>(savedState?.strobeSpeedHz ?? 8.0);
  const [reducedFlashMode, setReducedFlashMode] = useState<boolean>(savedState?.reducedFlashMode ?? false);

  // AI Visualizer Theme state
  const [activeAITheme, setActiveAITheme] = useState<AIThemeConfig>(() => {
    const list = AIThemeService.loadSavedThemes();
    return list[0] || DEFAULT_AI_THEME;
  });

  // Swipe theme order and HUD indicator (Video Dancers is the Main Theme)
  const THEME_ORDER: VisualThemeType[] = [
    'tm_dancers',
    'ai_theme',
    'minimal',
    'strobe',
    'cyber',
    'liquid',
    'silhouette',
  ];

  const THEME_NAMES: Record<VisualThemeType, string> = {
    tm_dancers: 'Video Dancers (Main Theme)',
    video_dancers: 'Video Dancers (Main Theme)',
    ai_theme: 'AI Visualizer',
    minimal: 'Minimal Pulse',
    strobe: 'Strobe Flash',
    cyber: 'Cyber Rave',
    liquid: 'Liquid Plasma',
    silhouette: 'Silhouette Club',
    dancer: 'Video Dancers (Main Theme)',
    duo: 'Video Dancers (Main Theme)',
  };

  const pointerStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const [themeToast, setThemeToast] = useState<{ visible: boolean; name: string; direction: 'next' | 'prev' } | null>(null);
  const themeToastTimerRef = useRef<number | null>(null);

  // TM Dancers configuration
  const [tmConfig, setTmConfig] = useState<TMDancersConfig>(
    savedState?.tmConfig ? { ...DEFAULT_TM_CONFIG, ...savedState.tmConfig } : DEFAULT_TM_CONFIG
  );
  const [dancerClips, setDancerClips] = useState<DancerClip[]>(BUILT_IN_DANCER_CLIPS);
  const [videoManagerTargetTile, setVideoManagerTargetTile] = useState<number>(0);

  // Load persistent user videos from IndexedDB
  useEffect(() => {
    loadAllDancerClips().then((loaded) => {
      setDancerClips(loaded || []);
    });
  }, []);

  // Lyrics state with source options (Online, Embedded, or .LRC file)
  const [lyricsEnabled, setLyricsEnabled] = useState<boolean>(savedState?.lyricsEnabled ?? true);
  const [lyricSourceChoice, setLyricSourceChoice] = useState<LyricSourceType>(savedState?.lyricSourceChoice ?? 'online');
  const [lyricSources, setLyricSources] = useState<LyricSourceStatus[]>([]);
  const [customLrcFileName, setCustomLrcFileName] = useState<string>(savedState?.customLrcFileName ?? '');
  const [customLrcText, setCustomLrcText] = useState<string>(savedState?.customLrcText ?? '');
  const [customLrcLyrics, setCustomLrcLyrics] = useState<LyricLine[]>(() => {
    if (savedState?.customLrcText) {
      return LyricsService.parseLRC(savedState.customLrcText);
    }
    return [];
  });
  const [activeLyrics, setActiveLyrics] = useState<LyricLine[]>([]);
  const [currentLyricLine, setCurrentLyricLine] = useState<LyricLine | null>(null);
  const [lyricLineIndex, setLyricLineIndex] = useState<number>(0);
  const [activeFonts, setActiveFonts] = useState<LyricFont[]>(
    savedState?.activeFonts && savedState.activeFonts.length > 0
      ? savedState.activeFonts
      : ['Syne', 'Orbitron', 'Oswald']
  );
  const [selectedLyricEffect, setSelectedLyricEffect] = useState<string>(savedState?.selectedLyricEffect ?? 'random');

  // Presets
  const [presets, setPresets] = useState<Preset[]>(() => {
    try {
      const stored = localStorage.getItem(PRESETS_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch {
      // fallback
    }
    return INITIAL_PRESETS;
  });

  // Beat & Breathing Rhythm state
  const [beatRhythmConfig, setBeatRhythmConfig] = useState<BeatRhythmConfig>(
    () => savedState?.beatRhythm ?? DEFAULT_BEAT_RHYTHM_CONFIG
  );
  const [activeBeatColor, setActiveBeatColor] = useState<string>(
    beatRhythmConfig.customColor || '#00f0ff'
  );
  const beatRhythmRef = useRef<BeatRhythmConfig>(beatRhythmConfig);
  const lastActiveBeatColorRef = useRef<string>(activeBeatColor);
  beatRhythmRef.current = beatRhythmConfig;

  // UI Visibility & Unified 3-Tab Settings Modal
  const [controlsVisible, setControlsVisible] = useState<boolean>(true);
  const [userInteracting, setUserInteracting] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTabType>('visualizer');
  const [showStrobeSafetyModal, setShowStrobeSafetyModal] = useState<boolean>(false);

  const openSettings = useCallback((tab: SettingsTabType = 'visualizer') => {
    setSettingsTab(tab);
    setIsSettingsOpen(true);
  }, []);

  const hideControlsTimerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(performance.now());
  const lastFrameTimeRef = useRef<number>(performance.now());
  const volumeRef = useRef<number>(volume);
  const isSettingsOpenRef = useRef<boolean>(isSettingsOpen);
  const showStrobeModalRef = useRef<boolean>(showStrobeSafetyModal);
  const controlsVisibleRef = useRef<boolean>(controlsVisible);
  volumeRef.current = volume;
  isSettingsOpenRef.current = isSettingsOpen;
  showStrobeModalRef.current = showStrobeSafetyModal;
  controlsVisibleRef.current = controlsVisible;

  // TV ↔ Phone Remote Control Mode (?remote=CODE enters phone remote directly)
  const initialRemoteCode =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('remote') || ''
      : '';
  const [isPhoneRemoteMode, setIsPhoneRemoteMode] = useState<boolean>(Boolean(initialRemoteCode));
  const [performanceProfile, setPerformanceProfile] = useState<TvPerformanceProfile>(() => loadSavedTvProfile());
  const [showTvStartupWizard, setShowTvStartupWizard] = useState<boolean>(
    () => IS_TV_MODE && !Boolean(initialRemoteCode)
  );
  const [remoteTransportMode, setRemoteTransportMode] = useState<RemoteTransportMode>('server-relay');
  const [remoteApiBaseUrl, setRemoteApiBaseUrl] = useState<string>(() => getRemoteServerBaseUrl());
  const [remoteQrBaseUrl, setRemoteQrBaseUrl] = useState<string>(() => getRemoteServerBaseUrl());
  const [remotePairingCode, setRemotePairingCode] = useState<string>(() => getSavedTvPairCode());
  const [remoteStatus, setRemoteStatus] = useState<'connected' | 'reconnecting' | 'error' | 'idle'>('idle');
  const [remotePresence, setRemotePresence] = useState<RemotePresence>({
    tvConnected: false,
    tvCount: 0,
    phoneCount: 0,
  });
  const [remoteServerError, setRemoteServerError] = useState<string>('');
  const [remoteServerUrlVersion, setRemoteServerUrlVersion] = useState<number>(0);
  const isRemoteUpdateRef = useRef<boolean>(false);
  const remoteUnsubscribeRef = useRef<(() => void) | null>(null);
  const lastSoundTimeRef = useRef<number>(performance.now());
  const remoteCodeRef = useRef<string>(remotePairingCode);
  const remoteApiBaseUrlRef = useRef<string>(remoteApiBaseUrl);
  const performanceProfileRef = useRef<TvPerformanceProfile>(performanceProfile);
  const showTvStartupWizardRef = useRef<boolean>(showTvStartupWizard);
  remoteCodeRef.current = remotePairingCode;
  remoteApiBaseUrlRef.current = remoteApiBaseUrl;
  performanceProfileRef.current = performanceProfile;
  showTvStartupWizardRef.current = showTvStartupWizard;

  // Render loop refs to decouple RAF from high-frequency React state
  const featuresRef = useRef<MusicFeatures>(features);
  const themeRef = useRef<VisualThemeType>(theme);
  const bgRef = useRef<string>(backgroundColor);
  const strobeRef = useRef<boolean>(strobeEnabled);
  const strobeIntRef = useRef<number>(strobeIntensity);
  const strobeSensRef = useRef<number>(strobeSensitivity);
  const strobeColorRef = useRef<string>(strobeColor);
  const strobeModeRef = useRef<StrobeTriggerMode>(strobeMode);
  const strobeSpeedHzRef = useRef<number>(strobeSpeedHz);
  const redFlashRef = useRef<boolean>(reducedFlashMode);
  const blurRef = useRef<number>(blurAmount);
  const motionBlurRef = useRef<number>(motionBlur);
  const aiThemeRef = useRef<AIThemeConfig>(activeAITheme);
  const fpsLimitRef = useRef<number>(fpsLimit);
  const tmConfigRef = useRef<TMDancersConfig>(tmConfig);
  const intensityRef = useRef<number>(intensity);
  const visualizerOffsetRef = useRef<{ x: number; y: number }>({ x: visualizerOffsetX, y: visualizerOffsetY });

  featuresRef.current = features;
  themeRef.current = theme;
  bgRef.current = backgroundColor;
  strobeRef.current = strobeEnabled;
  strobeIntRef.current = strobeIntensity;
  strobeSensRef.current = strobeSensitivity;
  strobeColorRef.current = strobeColor;
  strobeModeRef.current = strobeMode;
  strobeSpeedHzRef.current = strobeSpeedHz;
  redFlashRef.current = reducedFlashMode;
  blurRef.current = blurAmount;
  motionBlurRef.current = motionBlur;
  aiThemeRef.current = activeAITheme;
  fpsLimitRef.current = fpsLimit;
  tmConfigRef.current = tmConfig;
  intensityRef.current = intensity;
  visualizerOffsetRef.current = { x: visualizerOffsetX, y: visualizerOffsetY };

  // Activity timer: fade out ALL text, info badges, and controls after 3 seconds of inactivity
  const resetActivityTimer = useCallback(() => {
    setControlsVisible(true);
    setUserInteracting(true);
    if (hideControlsTimerRef.current) {
      clearTimeout(hideControlsTimerRef.current);
    }
    hideControlsTimerRef.current = window.setTimeout(() => {
      if (!isSettingsOpenRef.current && !showStrobeModalRef.current && !showTvStartupWizardRef.current) {
        setControlsVisible(false);
      }
      setUserInteracting(false);
    }, 3000);
  }, []);

  // Trigger initial 3-second auto-fade timer on mount and when closing modals
  useEffect(() => {
    if (!isSettingsOpen && !showStrobeSafetyModal && !showTvStartupWizard) {
      resetActivityTimer();
    } else if (hideControlsTimerRef.current) {
      clearTimeout(hideControlsTimerRef.current);
      setControlsVisible(true);
    }
  }, [isSettingsOpen, showStrobeSafetyModal, showTvStartupWizard, resetActivityTimer]);

  // Screen click reveals controls and resets the 3s inactivity fade timer
  const handleScreenClick = () => {
    if (isSettingsOpen || showStrobeSafetyModal || showTvStartupWizard) return;
    resetActivityTimer();
  };

  // Initialize AudioEngine (throttle React re-renders on TV while keeping featuresRef real-time)
  useEffect(() => {
    let lastReactFeatureUpdate = 0;
    const minFeatureIntervalMs = IS_TV_MODE ? 85 : 42;

    const engine = new AudioEngine({
      onFeaturesUpdate: (feat) => {
        featuresRef.current = feat;
        const now = performance.now();
        if (now - lastReactFeatureUpdate >= minFeatureIntervalMs) {
          lastReactFeatureUpdate = now;
          setFeatures(feat);
        }
      },
      onTrackChange: (t) => setCurrentTrack(t),
      onPlaybackStateChange: (playing) => setIsPlaying(playing),
      onTimeUpdate: (cur, dur) => {
        setCurrentTime(cur);
        setDuration(dur);
      },
      onSourceChange: (src, msg) => {
        if (msg) setSourceStatus(msg);
      },
    });

    audioEngineRef.current = engine;
    engine.bassSensitivity = bassSensitivity;
    engine.beatSensitivity = beatSensitivity;
    engine.overallIntensity = intensity;
    engine.targetFps = fpsLimit;

    // Load default preset only on first visit if no state was previously saved
    if (!savedState) {
      const defaultPreset = presets.find(p => p.isDefault);
      if (defaultPreset) {
        applyPreset(defaultPreset);
      }
    }

    // Restore last selected input source; on first run or Android TV start with soft random visualizer moves
    const trackIndex = BUILT_IN_TRACKS.findIndex(t => t.id === currentTrack.id);
    if (savedState?.lastAudioSource === 'mic') {
      engine.setMicrophoneSource().catch(() => {
        setLastInputSource('none');
        engine.setNoInputSource('soft');
      });
    } else if (savedState?.lastAudioSource === 'device') {
      engine.setDeviceAudioSource().catch(() => {
        setLastInputSource('none');
        engine.setNoInputSource('soft');
      });
    } else if (savedState?.lastAudioSource === 'file') {
      engine.loadBuiltInTrack(trackIndex >= 0 ? trackIndex : 0);
    } else {
      setLastInputSource('none');
      engine.setNoInputSource('soft');
    }

    return () => {
      engine.stopLoop();
    };
  }, []);

  // Auto-fallback to soft random visualizer movements if live mic/device stays silent > 5s
  useEffect(() => {
    if (currentTrack.sourceType === 'mic' || currentTrack.sourceType === 'device') {
      if (features.energy > 0.04) {
        lastSoundTimeRef.current = performance.now();
      } else if (performance.now() - lastSoundTimeRef.current > 5000) {
        setLastInputSource('none');
        audioEngineRef.current?.setNoInputSource('soft');
      }
    } else {
      lastSoundTimeRef.current = performance.now();
    }
  }, [features.energy, currentTrack.sourceType]);

  // Sync sliders & FPS limit to AudioEngine
  useEffect(() => {
    if (audioEngineRef.current) {
      audioEngineRef.current.bassSensitivity = bassSensitivity;
      audioEngineRef.current.beatSensitivity = beatSensitivity;
      audioEngineRef.current.overallIntensity = intensity;
      audioEngineRef.current.targetFps = fpsLimit;
    }
  }, [bassSensitivity, beatSensitivity, intensity, fpsLimit]);

  // Always save full app state so the app starts in the exact last state
  useEffect(() => {
    const state: SavedAppState = {
      theme,
      backgroundColor,
      intensity,
      bassSensitivity,
      beatSensitivity,
      blurAmount,
      motionBlur,
      fpsLimit,
      strobeEnabled,
      strobeIntensity,
      strobeSensitivity,
      strobeColor,
      strobeMode,
      strobeSpeedHz,
      reducedFlashMode,
      tmConfig,
      lyricsEnabled,
      lyricSourceChoice,
      activeFonts,
      selectedLyricEffect,
      customLrcFileName,
      customLrcText,
      volume,
      currentTrackId: currentTrack.id,
      beatRhythm: beatRhythmConfig,
      lastAudioSource: lastInputSource,
      visualizerOffsetX,
      visualizerOffsetY,
    };
    try {
      localStorage.setItem(APP_STATE_STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Failed to persist app state:', e);
    }
  }, [
    theme,
    backgroundColor,
    intensity,
    bassSensitivity,
    beatSensitivity,
    blurAmount,
    motionBlur,
    fpsLimit,
    strobeEnabled,
    strobeIntensity,
    strobeSensitivity,
    strobeColor,
    strobeMode,
    strobeSpeedHz,
    reducedFlashMode,
    tmConfig,
    lyricsEnabled,
    lyricSourceChoice,
    activeFonts,
    selectedLyricEffect,
    customLrcFileName,
    customLrcText,
    volume,
    currentTrack.id,
    beatRhythmConfig,
    lastInputSource,
    visualizerOffsetX,
    visualizerOffsetY,
  ]);

  // Check availability of all 3 lyric sources whenever track or custom LRC changes
  useEffect(() => {
    LyricsService.checkSourcesAvailability(currentTrack, customLrcLyrics, customLrcFileName).then((sources) => {
      setLyricSources(sources);
    });
  }, [currentTrack, customLrcLyrics, customLrcFileName]);

  // Resolve active lyrics lines based on selected source choice (Online, Embedded, or .LRC File)
  useEffect(() => {
    LyricsService.getLyricsByChoice(currentTrack, lyricSourceChoice, customLrcLyrics).then((lines) => {
      setActiveLyrics(lines);
    });
  }, [currentTrack, lyricSourceChoice, customLrcLyrics]);

  // Handle custom .lrc file upload
  const handleUploadLrcFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = (e.target?.result as string) || '';
      const parsed = LyricsService.parseLRC(text);
      setCustomLrcText(text);
      setCustomLrcFileName(file.name);
      setCustomLrcLyrics(parsed);
      setLyricSourceChoice('lrc_file');
    };
    reader.readAsText(file);
  };

  // Toggle active font (keep between 1 and 3 fonts selected)
  const handleToggleFont = (font: LyricFont) => {
    setActiveFonts(prev => {
      if (prev.includes(font)) {
        if (prev.length <= 1) return prev;
        return prev.filter(f => f !== font);
      } else {
        if (prev.length >= 3) {
          return [...prev.slice(1), font];
        }
        return [...prev, font];
      }
    });
  };

  // Sync lyrics position to current playback time
  useEffect(() => {
    if (!lyricsEnabled || activeLyrics.length === 0) {
      setCurrentLyricLine(null);
      return;
    }
    const { current, index } = LyricsService.getCurrentLine(activeLyrics, currentTime);
    setCurrentLyricLine(current);
    if (index >= 0) {
      setLyricLineIndex(index);
    }
  }, [currentTime, activeLyrics, lyricsEnabled]);

  // Apply TV performance profile (Slow / Standard / High-End)
  const applyPerformanceProfile = useCallback((profile: TvPerformanceProfile) => {
    saveTvProfile(profile);
    setPerformanceProfile(profile);
    if (profile === 'slow') {
      setTheme('tm_dancers');
      setTmConfig((prev) => ({
        ...prev,
        tileCount: 2,
        zoomMode: 'off',
        showVisualizerBars: false,
        visualizerBarsMotionBlur: false,
      }));
      setMotionBlur(0);
      setBlurAmount(0);
      setStrobeEnabled(false);
      setBeatRhythmConfig((prev) => ({ ...prev, enabled: false }));
      setFpsLimit(30);
    } else if (profile === 'standard') {
      setTheme('tm_dancers');
      setTmConfig((prev) => ({
        ...prev,
        tileCount: 2,
        showVisualizerBars: true,
        visualizerBarsStyle:
          prev.visualizerBarsStyle === 'glow_pillars' ? 'spectrum' : prev.visualizerBarsStyle,
        visualizerBarsMotionBlur: false,
      }));
      setMotionBlur(0);
      setBlurAmount(0);
      setFpsLimit(30);
    }
  }, []);

  // Apply TV performance profile (Slow / Standard / High-End)
  const applyPerformanceProfile = useCallback((profile: TvPerformanceProfile) => {
    saveTvProfile(profile);
    setPerformanceProfile(profile);
    if (profile === 'slow') {
      setTheme('tm_dancers');
      setTmConfig((prev) => ({
        ...prev,
        tileCount: 2,
        zoomMode: 'off',
        showVisualizerBars: false,
        visualizerBarsMotionBlur: false,
      }));
      setMotionBlur(0);
      setBlurAmount(0);
      setStrobeEnabled(false);
      setBeatRhythmConfig((prev) => ({ ...prev, enabled: false }));
      setFpsLimit(30);
    } else if (profile === 'standard') {
      setTheme('tm_dancers');
      setTmConfig((prev) => ({
        ...prev,
        tileCount: 2,
        showVisualizerBars: true,
        visualizerBarsStyle:
          prev.visualizerBarsStyle === 'glow_pillars' ? 'spectrum' : prev.visualizerBarsStyle,
        visualizerBarsMotionBlur: false,
      }));
      setMotionBlur(0);
      setBlurAmount(0);
      setFpsLimit(30);
    }
  }, []);

  // Apply a Preset
  const applyPreset = (p: Preset) => {
    const safeTheme = (p.theme as string) === 'bass_video' ? 'tm_dancers' : p.theme;
    setTheme(safeTheme);
    setBackgroundColor(p.backgroundColor);
    setIntensity(p.intensity);
    setBassSensitivity(p.bassSensitivity);
    setBeatSensitivity(p.beatSensitivity);
    setStrobeEnabled(p.strobeEnabled);
    setStrobeIntensity(p.strobeIntensity);
    if (typeof p.strobeSensitivity === 'number') {
      setStrobeSensitivity(Math.min(0.90, p.strobeSensitivity));
    }
    if (p.strobeColor) setStrobeColor(p.strobeColor);
    if (p.strobeMode) setStrobeMode(p.strobeMode);
    if (typeof p.strobeSpeedHz === 'number') {
      setStrobeSpeedHz(p.strobeSpeedHz);
    }
    if (p.fpsLimit) {
      setFpsLimit(p.fpsLimit);
    }
    setReducedFlashMode(p.reducedFlashMode);
    if (typeof p.blurAmount === 'number') {
      setBlurAmount(p.blurAmount);
    }
    if (typeof p.motionBlur === 'number') {
      setMotionBlur(p.motionBlur);
    }
    setVisualizerOffsetX(typeof p.offsetX === 'number' ? p.offsetX : 0);
    setVisualizerOffsetY(typeof p.offsetY === 'number' ? p.offsetY : 0);
    if (p.tmDancers) {
      setTmConfig(p.tmDancers);
    }
    if (p.aiTheme) {
      setActiveAITheme(p.aiTheme);
      aiTheme.setConfig(p.aiTheme);
    }
  };

  const handleSavePreset = (name: string) => {
    const newPreset: Preset = {
      id: `user-${Date.now()}`,
      name,
      theme,
      backgroundColor,
      intensity,
      bassSensitivity,
      beatSensitivity,
      strobeEnabled,
      strobeIntensity,
      strobeSensitivity,
      strobeColor,
      strobeMode,
      strobeSpeedHz,
      fpsLimit,
      reducedFlashMode,
      blurAmount,
      motionBlur,
      offsetX: visualizerOffsetX,
      offsetY: visualizerOffsetY,
      tmDancers: { ...tmConfig },
      aiTheme: activeAITheme,
    };
    const updated = [newPreset, ...presets];
    setPresets(updated);
    localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(updated));
  };

  const handleSetDefaultPreset = (id: string) => {
    const updated = presets.map(p => ({
      ...p,
      isDefault: p.id === id
    }));
    setPresets(updated);
    localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(updated));
  };

  const handleDeletePreset = (id: string) => {
    const updated = presets.filter(p => p.id !== id);
    setPresets(updated);
    localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(updated));
  };

  // Strobe toggle with safety warning
  const handleToggleStrobe = () => {
    if (!strobeEnabled) {
      const warned = localStorage.getItem(STROBE_WARNED_KEY);
      if (!warned) {
        setShowStrobeSafetyModal(true);
        return;
      }
      setStrobeEnabled(true);
    } else {
      setStrobeEnabled(false);
    }
  };

  const handleConfirmStrobeSafety = (useReduced: boolean) => {
    localStorage.setItem(STROBE_WARNED_KEY, 'true');
    setReducedFlashMode(useReduced);
    setStrobeEnabled(true);
    setShowStrobeSafetyModal(false);
  };

  // Volume change
  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    audioEngineRef.current?.setVolume(newVol);
  };

  // Dancer clips & video management
  const handleSelectClipForTile = (tileIndex: number, clipId: string) => {
    setTmConfig(prev => {
      const assigned: [string, string, string] = prev.assignedClipIds 
        ? [...prev.assignedClipIds] 
        : [dancerClips[0]?.id || '', dancerClips[1]?.id || '', dancerClips[2]?.id || ''];
      assigned[tileIndex] = clipId;
      return {
        ...prev,
        assignedClipIds: [assigned[0], assigned[1], assigned[2]],
      };
    });
  };

  const handleToggleClipEnabled = (clipId: string) => {
    setDancerClips(prev => {
      return prev.map(c => {
        if (c.id === clipId) {
          return { ...c, enabled: c.enabled === false ? true : false };
        }
        return c;
      });
    });
  };

  const handleAddUserClips = async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const newClips: DancerClip[] = [];
    for (const file of fileArray) {
      try {
        const clip = await saveUserVideoClip(file);
        newClips.push(clip);
      } catch (err) {
        console.error('Failed to save user video', err);
      }
    }

    if (newClips.length > 0) {
      setDancerClips(prev => [...newClips, ...prev]);

      // Automatically assign the newly added video to the target tile or Tile 1 so user immediately sees their video!
      setTmConfig(prev => {
        const currentAssigned: [string, string, string] = prev.assignedClipIds 
          ? [...prev.assignedClipIds] 
          : [dancerClips[0]?.id || '', dancerClips[1]?.id || '', dancerClips[2]?.id || ''];

        currentAssigned[videoManagerTargetTile] = newClips[0].id;
        if (newClips.length > 1 && prev.tileCount >= 2) {
          currentAssigned[(videoManagerTargetTile + 1) % prev.tileCount] = newClips[1].id;
        }

        return {
          ...prev,
          assignedClipIds: currentAssigned,
        };
      });
    }
  };

  const handleRemoveClip = async (id: string) => {
    await removeUserVideoClip(id);
    setDancerClips(prev => prev.filter(c => c.id !== id));
  };

  // Toggle fullscreen
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  // Robust, Freeze-Free Canvas Render Loop & Orientation Handler
  useEffect(() => {
    let animId: number;
    let isRunning = true;

    // Direct resize handler ensuring landscape orientation change never deadlocks
    const handleResize = () => {
      const useLowDpr = IS_TV_MODE || performanceProfileRef.current !== 'high';
      const dpr = useLowDpr ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      const w = window.innerWidth;
      const h = window.innerHeight;
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      const fgCanvas = fgCanvasRef.current;
      if (fgCanvas) {
        fgCanvas.width = Math.floor(w * dpr);
        fgCanvas.height = Math.floor(h * dpr);
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    handleResize();

    let lastRenderTimestamp = 0;

    let fgCanvasHasContent = false;
    let cachedMainCtx: CanvasRenderingContext2D | null = null;
    let cachedFgCtx: CanvasRenderingContext2D | null = null;

    const renderLoop = (timestamp?: number) => {
      if (!isRunning) return;
      animId = requestAnimationFrame(renderLoop);

      const now = typeof timestamp === 'number' ? timestamp : performance.now();
      const targetFps = fpsLimitRef.current || 30;
      const frameInterval = 1000 / targetFps; // ~33.33ms for 30 FPS

      // Limit FPS to 30 (or selected limit) to optimize battery and TV performance
      if (lastRenderTimestamp && (now - lastRenderTimestamp) < (frameInterval - 1.5)) {
        return;
      }
      lastRenderTimestamp = now;

      try {
        const canvas = canvasRef.current;
        if (!canvas) return;
        if (!cachedMainCtx) {
          cachedMainCtx = canvas.getContext('2d', { alpha: false });
        }
        const ctx = cachedMainCtx;
        if (!ctx) return;

        const deltaTime = (now - lastFrameTimeRef.current) / 1000;
        lastFrameTimeRef.current = now;
        const elapsedTime = (now - startTimeRef.current) / 1000;

        // Cap DPR to 1 on Android TV / non-high profiles to cut pixel fill cost by 2x-4x
        const activeProfile = performanceProfileRef.current;
        const useTvLowCost = IS_TV_MODE || activeProfile !== 'high';
        const dpr = useTvLowCost ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
        const displayWidth = window.innerWidth;
        const displayHeight = window.innerHeight;

        const targetW = Math.floor(displayWidth * dpr);
        const targetH = Math.floor(displayHeight * dpr);

        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        ctx.save();
        ctx.scale(dpr, dpr);

        const currentFeatures = featuresRef.current;
        const currentThemeId = themeRef.current;
        const currentBg = bgRef.current;
        const currentStrobe = strobeRef.current;
        const currentStrobeInt = strobeIntRef.current;
        const currentRedFlash = redFlashRef.current;
        const currentMotionBlur = motionBlurRef.current;

        const renderContext: VisualThemeRenderContext = {
          canvas,
          ctx,
          width: displayWidth,
          height: displayHeight,
          features: currentFeatures,
          backgroundColor: currentBg,
          backgroundAlreadyCleared: true,
          strobeEnabled: currentStrobe,
          strobeIntensity: currentStrobeInt,
          strobeSensitivity: strobeSensRef.current,
          strobeColor: strobeColorRef.current,
          strobeMode: strobeModeRef.current,
          strobeSpeedHz: strobeSpeedHzRef.current,
          reducedFlashMode: currentRedFlash,
          motionBlur: currentMotionBlur,
          deltaTime,
          elapsedTime,
          aiThemeConfig: aiThemeRef.current,
        };

        // Temporal blending / motion blur trailing background fill:
        if (currentMotionBlur > 0) {
          // Blend with previous frame buffer to produce phosphor trails
          const blendAlpha = Math.max(0.04, 1.0 - currentMotionBlur * 0.92);
          ctx.fillStyle = hexToRgba(currentBg, blendAlpha);
          ctx.fillRect(0, 0, displayWidth, displayHeight);
        } else {
          // Crisp / Instant clear without trails
          ctx.fillStyle = currentBg;
          ctx.fillRect(0, 0, displayWidth, displayHeight);
        }

        // 0. Update Beat & Breathing Rhythm Engine (calculates cadence pulses and live color)
        const breathData = beatBreathingEffect.update(
          currentFeatures,
          beatRhythmRef.current,
          elapsedTime,
          deltaTime
        );

        if (breathData.activeColor !== lastActiveBeatColorRef.current) {
          lastActiveBeatColorRef.current = breathData.activeColor;
          setActiveBeatColor(breathData.activeColor);
        }

        const isVideoTheme = currentThemeId === 'tm_dancers' || currentThemeId === 'video_dancers';
        const shiftX = (visualizerOffsetRef.current.x / 100) * displayWidth;
        const shiftY = (visualizerOffsetRef.current.y / 100) * displayHeight;

        ctx.save();
        // Keep background visualizers completely still (no scaling/tilting/bouncing) behind Video Dancers theme
        if (!isVideoTheme && beatRhythmRef.current.enabled && breathData.scale !== 1.0) {
          const cx = displayWidth / 2;
          const cy = displayHeight / 2;
          ctx.translate(cx, cy);
          ctx.scale(breathData.scale, breathData.scale);
          ctx.translate(-cx, -cy);
        }
        // Apply user Horizontal (X) & Vertical (Y) visualizer positioning offset
        if (shiftX !== 0 || shiftY !== 0) {
          ctx.translate(shiftX, shiftY);
        }

        const fgCanvas = fgCanvasRef.current;
        const isSlowProfile = activeProfile === 'slow';
        const isBarsActive = !isSlowProfile && tmConfigRef.current.showVisualizerBars !== false;
        const isFrontLayer = tmConfigRef.current.visualizerBarsLayer === 'front';
        const safeBarStyle =
          activeProfile === 'standard' && tmConfigRef.current.visualizerBarsStyle === 'glow_pillars'
            ? 'spectrum'
            : (tmConfigRef.current.visualizerBarsStyle || 'spectrum');
        const safeBarMotionBlur =
          activeProfile === 'high' && tmConfigRef.current.visualizerBarsMotionBlur !== false;

        // In Video Dancers Theme:
        if (isVideoTheme) {
          if (isSlowProfile) {
            // Slow TV profile: skip all music visualizer rendering to maximize video decode smoothness
            if (fgCanvas && fgCanvasHasContent) {
              if (!cachedFgCtx) cachedFgCtx = fgCanvas.getContext('2d');
              cachedFgCtx?.clearRect(0, 0, fgCanvas.width, fgCanvas.height);
              fgCanvasHasContent = false;
            }
          } else if (isBarsActive) {
            if (isFrontLayer && fgCanvas) {
              if (!cachedFgCtx) cachedFgCtx = fgCanvas.getContext('2d');
              const fgCtx = cachedFgCtx;
              if (fgCtx) {
                if (fgCanvas.width !== targetW || fgCanvas.height !== targetH) {
                  fgCanvas.width = targetW;
                  fgCanvas.height = targetH;
                }
                fgCtx.save();
                fgCtx.scale(dpr, dpr);
                fgCtx.clearRect(0, 0, displayWidth, displayHeight);
                if (shiftX !== 0 || shiftY !== 0) {
                  fgCtx.translate(shiftX, shiftY);
                }
                backgroundBarsVisualizer.render(
                  fgCtx,
                  displayWidth,
                  displayHeight,
                  currentFeatures,
                  safeBarStyle,
                  intensityRef.current,
                  safeBarMotionBlur,
                  tmConfigRef.current.visualizerBarsMotionBlurAmount ?? 0.65,
                  useTvLowCost
                );
                fgCtx.restore();
                fgCanvasHasContent = true;
              }
            } else {
              // Clear fgCanvas only once when switching away from front layer
              if (fgCanvas && fgCanvasHasContent) {
                if (!cachedFgCtx) cachedFgCtx = fgCanvas.getContext('2d');
                cachedFgCtx?.clearRect(0, 0, fgCanvas.width, fgCanvas.height);
                fgCanvasHasContent = false;
              }
              // Render stationary background visualizer bars behind dancers
              backgroundBarsVisualizer.render(
                ctx,
                displayWidth,
                displayHeight,
                currentFeatures,
                safeBarStyle,
                intensityRef.current,
                safeBarMotionBlur,
                tmConfigRef.current.visualizerBarsMotionBlurAmount ?? 0.65,
                useTvLowCost
              );
            }
          } else if (fgCanvas && fgCanvasHasContent) {
            if (!cachedFgCtx) cachedFgCtx = fgCanvas.getContext('2d');
            cachedFgCtx?.clearRect(0, 0, fgCanvas.width, fgCanvas.height);
            fgCanvasHasContent = false;
          }
        } else {
          if (fgCanvas && fgCanvasHasContent) {
            if (!cachedFgCtx) cachedFgCtx = fgCanvas.getContext('2d');
            cachedFgCtx?.clearRect(0, 0, fgCanvas.width, fgCanvas.height);
            fgCanvasHasContent = false;
          }
          // Render selected theme
          const activeThemeInstance = ThemeRegistry.get(currentThemeId) || minimalTheme;
          activeThemeInstance.render(renderContext);
        }
        ctx.restore();

        // Foreground Strobe Flash Layer (unshifted full-screen overlay)
        if (currentStrobe && currentThemeId !== 'strobe') {
          strobeTheme.renderStrobeOverlay(renderContext);
        }

        // Render ambient glowing beat breathing overlay only on non-video themes (keeps Video Dancers background steady)
        if (!isVideoTheme && beatRhythmRef.current.enabled) {
          beatBreathingEffect.renderOverlay(
            ctx,
            displayWidth,
            displayHeight,
            breathData.pulseAlpha,
            breathData.activeColor,
            beatRhythmRef.current,
            breathData.breathPhase,
            useTvLowCost
          );
        }

        ctx.restore();
      } catch {
        // Safe catch to ensure orientation resize or context shift never terminates the RAF loop
      }
    };

    animId = requestAnimationFrame(renderLoop);

    return () => {
      isRunning = false;
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  // Build current TV state snapshot for syncing to paired phone remotes
  const buildRemoteStateSnapshot = useCallback((): RemoteSyncedState => {
    return {
      theme,
      backgroundColor,
      intensity,
      bassSensitivity,
      beatSensitivity,
      strobeEnabled,
      strobeIntensity,
      strobeSensitivity,
      strobeColor,
      reducedFlashMode,
      blurAmount,
      motionBlur,
      fpsLimit,
      volume,
      isPlaying,
      sourceType: currentTrack.sourceType,
      lyricsEnabled,
      visualizerOffsetX,
      visualizerOffsetY,
      tmConfig,
      clipsSummary: dancerClips.map((c) => ({
        id: c.id,
        name: c.name,
        type: c.type,
        isUser: c.isUser,
      })),
    };
  }, [
    theme,
    backgroundColor,
    intensity,
    bassSensitivity,
    beatSensitivity,
    strobeEnabled,
    strobeIntensity,
    strobeSensitivity,
    strobeColor,
    reducedFlashMode,
    blurAmount,
    motionBlur,
    fpsLimit,
    volume,
    isPlaying,
    currentTrack.sourceType,
    lyricsEnabled,
    visualizerOffsetX,
    visualizerOffsetY,
    tmConfig,
    dancerClips,
  ]);

  const applyRemotePatch = useCallback((patch: RemoteSyncedState) => {
    isRemoteUpdateRef.current = true;
    if (patch.theme !== undefined) setTheme(patch.theme);
    if (patch.backgroundColor !== undefined) setBackgroundColor(patch.backgroundColor);
    if (typeof patch.intensity === 'number') setIntensity(patch.intensity);
    if (typeof patch.bassSensitivity === 'number') setBassSensitivity(patch.bassSensitivity);
    if (typeof patch.beatSensitivity === 'number') setBeatSensitivity(patch.beatSensitivity);
    if (typeof patch.strobeEnabled === 'boolean') setStrobeEnabled(patch.strobeEnabled);
    if (typeof patch.strobeIntensity === 'number') setStrobeIntensity(patch.strobeIntensity);
    if (typeof patch.strobeSensitivity === 'number') setStrobeSensitivity(Math.min(0.9, patch.strobeSensitivity));
    if (patch.strobeColor !== undefined) setStrobeColor(patch.strobeColor);
    if (typeof patch.reducedFlashMode === 'boolean') setReducedFlashMode(patch.reducedFlashMode);
    if (typeof patch.blurAmount === 'number') setBlurAmount(patch.blurAmount);
    if (typeof patch.motionBlur === 'number') setMotionBlur(patch.motionBlur);
    if (patch.fpsLimit === 30 || patch.fpsLimit === 60) setFpsLimit(patch.fpsLimit);
    if (typeof patch.volume === 'number') {
      const clamped = Math.max(0, Math.min(1, patch.volume));
      setVolume(clamped);
      audioEngineRef.current?.setVolume(clamped);
    }
    if (typeof patch.lyricsEnabled === 'boolean') setLyricsEnabled(patch.lyricsEnabled);
    if (typeof patch.visualizerOffsetX === 'number') setVisualizerOffsetX(patch.visualizerOffsetX);
    if (typeof patch.visualizerOffsetY === 'number') setVisualizerOffsetY(patch.visualizerOffsetY);
    if (patch.tmConfig && typeof patch.tmConfig === 'object') {
      setTmConfig((prev) => ({ ...prev, ...patch.tmConfig }));
    }
    window.setTimeout(() => {
      isRemoteUpdateRef.current = false;
    }, 80);
  }, []);

  const handleReceivedRemoteClip = useCallback(async (clipMeta: RemoteClipMeta, baseUrl: string) => {
    try {
      const fullUrl = resolveRemoteUrl(clipMeta.url, baseUrl);
      const res = await fetch(fullUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const file = new File([blob], `${clipMeta.name}${clipMeta.ext || '.mp4'}`, {
        type: clipMeta.mimeType || blob.type || 'video/mp4',
      });
      const savedClip = await saveUserVideoClip(file);
      const clipWithRemoteId: DancerClip = { ...savedClip, id: clipMeta.id };

      // Idempotent add (avoid duplicates on SSE reconnect)
      setDancerClips((prev) => {
        if (prev.some((c) => c.id === clipWithRemoteId.id)) return prev;
        return [clipWithRemoteId, ...prev];
      });

      // Switch to Video Dancers theme & assign clip to requested tile so it plays immediately on TV
      setTheme('tm_dancers');
      setTmConfig((prev) => {
        const assigned: [string, string, string] = prev.assignedClipIds
          ? [...prev.assignedClipIds]
          : [dancerClips[0]?.id || '', dancerClips[1]?.id || '', dancerClips[2]?.id || ''];
        const targetTile = clipMeta.tileIndex !== undefined ? clipMeta.tileIndex : 0;
        assigned[targetTile] = clipWithRemoteId.id;
        return { ...prev, assignedClipIds: assigned };
      });
    } catch (err) {
      console.warn('Could not download remote video to TV IndexedDB, streaming directly:', err);
      const directClip: DancerClip = {
        id: clipMeta.id,
        name: clipMeta.name,
        url: resolveRemoteUrl(clipMeta.url, baseUrl),
        type: clipMeta.type,
        enabled: true,
        isUser: true,
        fileSize: clipMeta.fileSize,
      };
      setDancerClips((prev) => (prev.some((c) => c.id === directClip.id) ? prev : [directClip, ...prev]));
      setTheme('tm_dancers');
      setTmConfig((prev) => {
        const assigned: [string, string, string] = prev.assignedClipIds
          ? [...prev.assignedClipIds]
          : [dancerClips[0]?.id || '', dancerClips[1]?.id || '', dancerClips[2]?.id || ''];
        const targetTile = clipMeta.tileIndex !== undefined ? clipMeta.tileIndex : 0;
        assigned[targetTile] = directClip.id;
        return { ...prev, assignedClipIds: assigned };
      });
    }
  }, [dancerClips]);

  const handleRemoteAction = useCallback((action: RemoteAction) => {
    switch (action.type) {
      case 'toggle_play':
        audioEngineRef.current?.togglePlay();
        break;
      case 'next_track':
        audioEngineRef.current?.nextTrack();
        break;
      case 'prev_track':
        audioEngineRef.current?.prevTrack();
        break;
      case 'next_theme':
        handleSwipeTheme('next');
        break;
      case 'prev_theme':
        handleSwipeTheme('prev');
        break;
      case 'toggle_strobe':
        handleToggleStrobe();
        break;
      case 'show_controls':
        resetActivityTimer();
        break;
      case 'hide_controls':
        setControlsVisible(false);
        setUserInteracting(false);
        break;
      case 'set_source_none':
        setLastInputSource('none');
        audioEngineRef.current?.setNoInputSource('soft');
        break;
      case 'set_source_mic':
        setLastInputSource('mic');
        audioEngineRef.current?.setMicrophoneSource();
        break;
      case 'set_source_device':
        setLastInputSource('device');
        audioEngineRef.current?.setDeviceAudioSource();
        break;
      case 'assign_clip': {
        const tileIdx = Number(action.payload?.tileIndex);
        const clipId = String(action.payload?.clipId || '');
        if (tileIdx >= 0 && tileIdx <= 2 && clipId) {
          handleSelectClipForTile(tileIdx, clipId);
        }
        break;
      }
      case 'remove_clip': {
        const clipId = String(action.payload?.clipId || '');
        if (clipId) {
          handleRemoveClip(clipId);
        }
        break;
      }
    }
  }, [resetActivityTimer]);

  const buildRemoteStateRef = useRef(buildRemoteStateSnapshot);
  buildRemoteStateRef.current = buildRemoteStateSnapshot;
  const handleRemoteActionRef = useRef(handleRemoteAction);
  handleRemoteActionRef.current = handleRemoteAction;
  const handleReceivedRemoteClipRef = useRef(handleReceivedRemoteClip);
  handleReceivedRemoteClipRef.current = handleReceivedRemoteClip;

  const connectTvRemoteRoom = useCallback(async (preferredCode?: string) => {
    if (isPhoneRemoteMode) return;

    if (remoteUnsubscribeRef.current) {
      remoteUnsubscribeRef.current();
      remoteUnsubscribeRef.current = null;
    }

    // 1. Inside Android TV APK: start embedded offline local WiFi server (no internet needed)
    const localServer = await startLocalWifiRemoteServer(preferredCode);
    if (localServer) {
      setRemoteTransportMode('local-wifi');
      setRemoteApiBaseUrl(localServer.apiUrl);
      setRemoteQrBaseUrl(localServer.lanUrl || localServer.apiUrl);
      setRemotePairingCode(localServer.code);
      setRemoteServerError(
        localServer.lanUrl
          ? ''
          : 'Connect this TV to WiFi so your phone can reach it on the local network.'
      );
      setRemoteStatus('connected');

      sendRemoteUpdate(
        localServer.code,
        { patch: buildRemoteStateRef.current() },
        localServer.apiUrl
      ).catch(() => {});

      remoteUnsubscribeRef.current = subscribeRemoteRoom(
        localServer.code,
        'tv',
        {
          onSync: (data) => {
            setRemotePresence(data.presence);
            setRemoteStatus('connected');
          },
          onStateUpdated: (data) => applyRemotePatch(data.patch),
          onAction: (data) => handleRemoteActionRef.current(data.action),
          onClipAdded: (clip) => handleReceivedRemoteClipRef.current(clip, localServer.apiUrl),
          onClipRemoved: (clipId) => {
            setDancerClips((prev) => prev.filter((c) => c.id !== clipId));
          },
          onPresence: (p) => setRemotePresence(p),
          onConnectionChange: (s) => setRemoteStatus(s),
        },
        localServer.apiUrl,
        getClientId(),
        'polling'
      );
      return;
    }

    // 2. Web browser fallback: use hosted server relay (browsers cannot host LAN TCP servers)
    const baseUrl = getRemoteServerBaseUrl();
    setRemoteTransportMode('server-relay');
    setRemoteApiBaseUrl(baseUrl);
    setRemoteQrBaseUrl(baseUrl);

    if (!baseUrl) {
      setRemoteStatus('idle');
      setRemoteServerError('Set your hosted Server URL below to enable Phone-to-TV pairing.');
      return;
    }

    try {
      setRemoteServerError('');
      const created = await createOrJoinTvRoom(preferredCode, buildRemoteStateRef.current(), baseUrl);
      setRemotePairingCode(created.code);
      setRemotePresence(created.presence);
      setRemoteStatus('connected');

      remoteUnsubscribeRef.current = subscribeRemoteRoom(
        created.code,
        'tv',
        {
          onSync: (data) => {
            setRemotePresence(data.presence);
            setRemoteStatus('connected');
          },
          onStateUpdated: (data) => applyRemotePatch(data.patch),
          onAction: (data) => handleRemoteActionRef.current(data.action),
          onClipAdded: (clip) => handleReceivedRemoteClipRef.current(clip, baseUrl),
          onClipRemoved: (clipId) => {
            setDancerClips((prev) => prev.filter((c) => c.id !== clipId));
          },
          onPresence: (p) => setRemotePresence(p),
          onConnectionChange: (s) => setRemoteStatus(s),
        },
        baseUrl,
        getClientId(),
        'sse'
      );
    } catch (err: any) {
      setRemoteStatus('error');
      setRemoteServerError(err?.message || 'Could not reach remote relay server.');
    }
  }, [isPhoneRemoteMode, applyRemotePatch]);

  // Connect TV pairing room on mount / when server URL updates
  useEffect(() => {
    if (isPhoneRemoteMode) return;
    connectTvRemoteRoom(remoteCodeRef.current || undefined);
    return () => {
      if (remoteUnsubscribeRef.current) {
        remoteUnsubscribeRef.current();
        remoteUnsubscribeRef.current = null;
      }
    };
  }, [isPhoneRemoteMode, remoteServerUrlVersion]);

  // Push local TV state updates to paired phones (debounced, skipping echoed remote updates)
  useEffect(() => {
    if (isPhoneRemoteMode || !remotePairingCode || isRemoteUpdateRef.current) return;
    const baseUrl = remoteApiBaseUrlRef.current || getRemoteServerBaseUrl();
    if (!baseUrl) return;
    const timer = window.setTimeout(() => {
      sendRemoteUpdate(remotePairingCode, { patch: buildRemoteStateSnapshot() }, baseUrl).catch(() => {});
    }, 180);
    return () => clearTimeout(timer);
  }, [isPhoneRemoteMode, remotePairingCode, buildRemoteStateSnapshot]);

  // Android TV native Back & Menu bridge
  useEffect(() => {
    const win = window as any;
    win.__clubvizHandleBack = () => {
      if (showStrobeModalRef.current) {
        setShowStrobeSafetyModal(false);
        return true;
      }
      if (showTvStartupWizardRef.current) {
        setShowTvStartupWizard(false);
        return true;
      }
      if (isSettingsOpenRef.current) {
        setIsSettingsOpen(false);
        return true;
      }
      if (controlsVisibleRef.current) {
        setControlsVisible(false);
        setUserInteracting(false);
        return true;
      }
      return false;
    };
    const handleMenuEvent = () => {
      openSettings('visualizer');
    };
    window.addEventListener('clubviz-open-settings', handleMenuEvent);
    return () => {
      delete win.__clubvizHandleBack;
      window.removeEventListener('clubviz-open-settings', handleMenuEvent);
    };
  }, [openSettings]);

  // Android TV D-pad & Desktop Keyboard Shortcuts
  useEffect(() => {
    const focusDefaultHudButton = () => {
      const btn = appRootRef.current?.querySelector<HTMLElement>('[data-tv-hud-default="true"]');
      if (btn) focusElement(btn);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      // Let active modals handle their own D-pad & Back navigation
      if (showTvStartupWizardRef.current || isSettingsOpenRef.current || showStrobeModalRef.current) {
        return;
      }

      const wasVisible = controlsVisibleRef.current;
      resetActivityTimer();

      // Back / Escape hides HUD when on visualizer
      if (isBackKey(e.key)) {
        if (wasVisible) {
          e.preventDefault();
          setControlsVisible(false);
          setUserInteracting(false);
        }
        return;
      }

      // D-pad arrows: wake HUD & focus Settings if hidden; spatially navigate ALL HUD buttons if visible
      if (isDpadKey(e.key)) {
        if (!wasVisible) {
          e.preventDefault();
          window.setTimeout(focusDefaultHudButton, 40);
          return;
        }
        if (handleSpatialDpadKeyDown(e, appRootRef.current)) {
          return;
        }
      }

      if (isConfirmKey(e.key, e.code)) {
        const active = document.activeElement as HTMLElement | null;
        if (!wasVisible) {
          e.preventDefault();
          window.setTimeout(focusDefaultHudButton, 40);
          return;
        }
        if (active && active !== document.body && appRootRef.current?.contains(active)) {
          // Let native <button> handle Enter; trigger custom role buttons
          const role = active.getAttribute('role');
          if (role === 'button' || role === 'switch') {
            e.preventDefault();
            active.click();
          }
          return;
        }
        e.preventDefault();
        openSettings('visualizer');
        return;
      }

      switch (e.code) {
        case 'Space':
        case 'MediaPlayPause':
          e.preventDefault();
          audioEngineRef.current?.togglePlay();
          break;
        case 'MediaTrackNext':
          audioEngineRef.current?.nextTrack();
          break;
        case 'MediaTrackPrevious':
          audioEngineRef.current?.prevTrack();
          break;
        case 'KeyS':
          handleToggleStrobe();
          break;
        case 'KeyM':
          audioEngineRef.current?.setMicrophoneSource();
          break;
        case 'KeyR':
          openSettings('remote');
          break;
        case 'KeyF':
          toggleFullscreen();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointermove', resetActivityTimer);
    window.addEventListener('pointerdown', resetActivityTimer);
    window.addEventListener('touchstart', resetActivityTimer, { passive: true });
    window.addEventListener('wheel', resetActivityTimer, { passive: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointermove', resetActivityTimer);
      window.removeEventListener('pointerdown', resetActivityTimer);
      window.removeEventListener('touchstart', resetActivityTimer);
      window.removeEventListener('wheel', resetActivityTimer);
    };
  }, [resetActivityTimer, openSettings]);

  // Swipe to change theme: slide left -> next theme, slide right -> previous theme
  const handleSwipeTheme = useCallback((dir: 'next' | 'prev') => {
    const currentIndex = THEME_ORDER.indexOf(themeRef.current);
    let newIndex = currentIndex;
    if (dir === 'next') {
      newIndex = (currentIndex + 1) % THEME_ORDER.length;
    } else {
      newIndex = (currentIndex - 1 + THEME_ORDER.length) % THEME_ORDER.length;
    }
    const nextTheme = THEME_ORDER[newIndex];
    setTheme(nextTheme);

    const name = nextTheme === 'ai_theme' ? `AI: ${activeAITheme.name}` : THEME_NAMES[nextTheme];
    setThemeToast({ visible: true, name, direction: dir });

    if (themeToastTimerRef.current) clearTimeout(themeToastTimerRef.current);
    themeToastTimerRef.current = window.setTimeout(() => {
      setThemeToast(null);
    }, 1800);
  }, [activeAITheme]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (isSettingsOpen || showStrobeSafetyModal) return;
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('input') || target.closest('textarea')) return;

    pointerStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
    };
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!pointerStartRef.current || isSettingsOpen || showStrobeSafetyModal) {
      pointerStartRef.current = null;
      return;
    }

    const deltaX = e.clientX - pointerStartRef.current.x;
    const deltaY = e.clientY - pointerStartRef.current.y;
    const elapsed = performance.now() - pointerStartRef.current.time;
    pointerStartRef.current = null;

    if (Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY) * 1.3 && elapsed < 600) {
      handleSwipeTheme(deltaX < 0 ? 'next' : 'prev');
    }
  };

  const isVideoThemeActive = theme === 'tm_dancers' || theme === 'video_dancers';
  const isLyricBehindTiles = isVideoThemeActive && lyricLineIndex % 3 === 0;
  const currentLyricDurationSec = (() => {
    if (!currentLyricLine) return 4.5;
    const nextLine = activeLyrics[lyricLineIndex + 1];
    if (nextLine && nextLine.time > currentLyricLine.time) {
      return Math.max(1.2, Math.min(12, nextLine.time - currentLyricLine.time));
    }
    return 4.5;
  })();

  // Phone Remote Control App mode (?remote=CODE or toggled from Settings -> TV Remote)
  if (isPhoneRemoteMode) {
    return (
      <RemoteControlView
        initialCode={initialRemoteCode || remotePairingCode}
        onExit={() => {
          setIsPhoneRemoteMode(false);
          if (typeof window !== 'undefined' && window.location.search.includes('remote=')) {
            window.history.replaceState({}, '', window.location.pathname);
          }
        }}
      />
    );
  }

  const effectiveTmConfig: TMDancersConfig =
    performanceProfile === 'slow'
      ? {
          ...tmConfig,
          tileCount: Math.min(2, tmConfig.tileCount) as 1 | 2 | 3,
          zoomMode: 'off',
          showVisualizerBars: false,
          visualizerBarsMotionBlur: false,
        }
      : performanceProfile === 'standard'
        ? {
            ...tmConfig,
            tileCount: Math.min(2, tmConfig.tileCount) as 1 | 2 | 3,
            visualizerBarsStyle:
              tmConfig.visualizerBarsStyle === 'glow_pillars'
                ? 'spectrum'
                : tmConfig.visualizerBarsStyle,
            visualizerBarsMotionBlur: false,
          }
        : tmConfig;

  return (
    <div
      ref={appRootRef}
      onClick={handleScreenClick}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="relative w-screen h-screen overflow-hidden select-none bg-black"
      style={{ backgroundColor }}
    >
      {/* Visual Canvas with optional Dreamy Haze / Blur option */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-0 transition-[filter] duration-300"
        style={{ 
          width: '100vw', 
          height: '100vh',
          filter: blurAmount > 0 ? `blur(${blurAmount}px)` : 'none'
        }}
      />

      {/* Behind-Tiles Lyrics Layer (for TM Dancers depth) */}
      {lyricsEnabled && isLyricBehindTiles && (
        <LyricsOverlay
          currentLine={currentLyricLine}
          lineIndex={lyricLineIndex}
          lineDurationSec={currentLyricDurationSec}
          activeFonts={activeFonts}
          selectedEffect={selectedLyricEffect}
          isBehindTiles={true}
        />
      )}

      {/* Video Dancers Portrait Tiles Layer */}
      {isVideoThemeActive && (
        <TMDancersOverlay
          config={effectiveTmConfig}
          clips={dancerClips}
          features={features}
          trackId={currentTrack.id}
          offsetX={visualizerOffsetX}
          offsetY={visualizerOffsetY}
          onSelectClipForTile={handleSelectClipForTile}
          onOpenVideoManager={(tileIdx) => {
            setVideoManagerTargetTile(tileIdx ?? 0);
            openSettings('visualizer');
          }}
        />
      )}

      {/* Foreground Visualizer Bars Canvas (When set to 'front' - overlays directly in front of the videos) */}
      <canvas
        ref={fgCanvasRef}
        className={`fixed inset-0 pointer-events-none z-15 transition-opacity duration-300 ${
          isVideoThemeActive &&
          performanceProfile !== 'slow' &&
          effectiveTmConfig.showVisualizerBars !== false &&
          effectiveTmConfig.visualizerBarsLayer === 'front'
            ? 'opacity-100'
            : 'opacity-0'
        }`}
        style={{
          width: '100vw',
          height: '100vh',
          mixBlendMode: 'screen',
          filter: blurAmount > 0 ? `blur(${blurAmount}px)` : 'none',
        }}
      />

      {/* In-Front Lyrics Layer */}
      {lyricsEnabled && !isLyricBehindTiles && (
        <LyricsOverlay
          currentLine={currentLyricLine}
          lineIndex={lyricLineIndex}
          lineDurationSec={currentLyricDurationSec}
          activeFonts={activeFonts}
          selectedEffect={selectedLyricEffect}
          isBehindTiles={false}
        />
      )}

      {/* Top Left: Now Playing & Audio Source Pill */}
      <NowPlayingOverlay
        track={currentTrack}
        features={features}
        bpm={features.bpm}
        userInteracting={controlsVisible || userInteracting}
      />

      {/* Prominently Positioned Glowing BPM Counter HUD (Real-Time BPM, beat pulse indicator, cadence status) */}
      {beatRhythmConfig.showBpmHud !== false && (
        <BpmCounterHud
          features={features}
          config={beatRhythmConfig}
          activeColor={activeBeatColor}
          onOpenControlBar={() => openSettings('visualizer')}
          visible={controlsVisible}
        />
      )}

      {/* Top Right Quick Actions: Unified Settings & Fullscreen (fully fade out after 3s idle) */}
      <div
        className={`fixed top-4 right-4 z-30 flex items-center gap-2 transition-opacity duration-700 ${
          controlsVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setShowTvStartupWizard(true);
          }}
          title="TV Setup & Performance Profile"
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-black/50 hover:bg-black/80 border border-white/20 hover:border-emerald-400/70 text-xs font-semibold text-emerald-300 hover:text-white backdrop-blur-md transition-all shadow-xl cursor-pointer"
        >
          <span>
            {performanceProfile === 'slow'
              ? 'Slow TV'
              : performanceProfile === 'standard'
                ? 'Standard TV'
                : 'High-End'}
          </span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openSettings('remote');
          }}
          title="TV Remote & QR Pairing (R)"
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-black/50 hover:bg-black/80 border border-white/20 hover:border-cyan-400/70 text-xs font-semibold text-white hover:text-cyan-200 backdrop-blur-md transition-all shadow-xl cursor-pointer"
        >
          <span>TV Remote</span>
        </button>

        <button
          type="button"
          data-tv-hud-default="true"
          onClick={(e) => {
            e.stopPropagation();
            openSettings('visualizer');
          }}
          title="Open Settings (Input, Theme, Visualizer & TV Remote)"
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-black/50 hover:bg-black/80 border border-white/20 hover:border-cyan-400/70 text-xs font-semibold text-cyan-300 hover:text-white backdrop-blur-md transition-all shadow-xl group cursor-pointer"
        >
          <Settings className="w-4 h-4 text-cyan-400 group-hover:rotate-45 transition-transform duration-300" />
          <span>Settings</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFullscreen();
          }}
          title="Toggle Fullscreen (F)"
          className="p-2 rounded-xl bg-black/50 hover:bg-black/80 border border-white/15 text-white/80 hover:text-white backdrop-blur-md transition-all shadow-xl cursor-pointer"
        >
          <Maximize className="w-4 h-4" />
        </button>
      </div>

      {/* Volume Gesture Overlay (Left 35% of screen drag gesture, handles vertical volume & horizontal swipe) */}
      <VolumeGestureOverlay
        sourceType={currentTrack.sourceType}
        volume={volume}
        onVolumeChange={handleVolumeChange}
        onSwipeTheme={handleSwipeTheme}
      />

      {/* Floating AI Theme Studio Action Button (when in AI Theme mode) */}
      {theme === 'ai_theme' && (
        <div
          className={`fixed bottom-24 left-6 z-30 transition-opacity duration-300 ${
            controlsVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              openSettings('visualizer');
            }}
            className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-cyan-950/80 to-purple-950/80 hover:from-cyan-900/90 hover:to-purple-900/90 border border-cyan-500/50 backdrop-blur-md shadow-xl text-xs font-semibold text-white transition-all cursor-pointer group"
          >
            <Sparkles className="w-4 h-4 text-cyan-400 group-hover:rotate-12 transition-transform" />
            <span>AI Theme: {activeAITheme.name}</span>
            <span className="px-1.5 py-0.5 rounded-md bg-cyan-500/20 text-cyan-300 text-[10px] font-mono">
              Customize ✨
            </span>
          </button>
        </div>
      )}

      {/* Floating TM Video Dancers Controller Bar */}
      {isVideoThemeActive && (
        <div
          className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-30 transition-opacity duration-300 max-w-[95vw] ${
            controlsVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-black/85 border border-cyan-500/40 backdrop-blur-xl shadow-2xl">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setVideoManagerTargetTile(0);
                openSettings('visualizer');
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-all shadow-lg hover:shadow-cyan-500/25 cursor-pointer"
            >
              <Film className="w-3.5 h-3.5" />
              <span>Choose Videos ({dancerClips.filter(c => c.enabled !== false).length})</span>
            </button>

            {/* Quick Tile Badges */}
            <div className="hidden sm:flex items-center gap-1.5 pl-1.5 pr-1 border-l border-white/10 text-xs">
              {Array.from({ length: tmConfig.tileCount }).map((_, idx) => {
                const assignedId = tmConfig.assignedClipIds?.[idx];
                const clip = dancerClips.find(c => c.id === assignedId) || (dancerClips.length > 0 ? dancerClips[idx % dancerClips.length] : undefined);
                return (
                  <button
                    key={idx}
                    onClick={(e) => {
                      e.stopPropagation();
                      setVideoManagerTargetTile(idx);
                      openSettings('visualizer');
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white text-[11px] font-medium transition-colors cursor-pointer"
                    title={`Click to change video for Tile ${idx + 1}`}
                  >
                    <span className="text-cyan-400 font-mono font-bold">T{idx + 1}:</span>
                    <span className="truncate max-w-[85px]">{clip?.name || 'Clip'}</span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                openSettings('visualizer');
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-cyan-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
              title="Add more videos or GIFs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Add Video</span>
            </button>
          </div>
        </div>
      )}

      {/* Sleek Theme Transition Toast Indicator */}
      {themeToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-4 py-2 rounded-2xl bg-black/85 border border-cyan-500/40 backdrop-blur-xl shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200 pointer-events-none">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-mono text-zinc-400">
            {themeToast.direction === 'next' ? 'Next Theme →' : '← Previous Theme'}
          </span>
          <span className="text-xs font-bold text-white tracking-wide">
            {themeToast.name}
          </span>
        </div>
      )}

      {/* Bottom Transport Bar */}
      <TransportBar
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        sourceType={currentTrack.sourceType}
        onTogglePlay={() => audioEngineRef.current?.togglePlay()}
        onPrev={() => {
          setLastInputSource('file');
          audioEngineRef.current?.prevTrack();
        }}
        onNext={() => {
          setLastInputSource('file');
          audioEngineRef.current?.nextTrack();
        }}
        onSeek={(time) => audioEngineRef.current?.seek(time)}
        onOpenSourceModal={() => openSettings('input')}
        onOpenControlsModal={() => openSettings('visualizer')}
        visible={controlsVisible}
      />

      {/* Unified 4-Tab Settings Menu (Input | Theme | Visualizer Settings | TV Remote) */}
      <UnifiedSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        activeTab={settingsTab}
        onChangeTab={setSettingsTab}
        performanceProfile={performanceProfile}
        onChangePerformanceProfile={applyPerformanceProfile}
        onOpenTvSetupWizard={() => {
          setIsSettingsOpen(false);
          setShowTvStartupWizard(true);
        }}
        // Input Tab Props
        sourceType={currentTrack.sourceType}
        sourceStatus={sourceStatus}
        savedSource={lastInputSource}
        onSelectNoInput={() => {
          setLastInputSource('none');
          audioEngineRef.current?.setNoInputSource('soft');
        }}
        onSelectMic={() => {
          setLastInputSource('mic');
          audioEngineRef.current?.setMicrophoneSource();
        }}
        onSelectDevice={() => {
          setLastInputSource('device');
          audioEngineRef.current?.setDeviceAudioSource();
        }}
        onUploadFile={(file) => {
          setLastInputSource('file');
          audioEngineRef.current?.loadUserAudioFile(file);
        }}
        // Theme Tab Props
        currentTheme={theme}
        onSelectTheme={(t) => setTheme(t)}
        // TV Remote Tab Props
        remotePairingCode={remotePairingCode}
        remoteBaseUrl={remoteQrBaseUrl}
        remoteTransportMode={remoteTransportMode}
        remoteStatus={remoteStatus}
        remotePresence={remotePresence}
        remoteServerError={remoteServerError}
        onRegenerateRemoteCode={() => {
          const fresh = String(Math.floor(100000 + Math.random() * 900000));
          connectTvRemoteRoom(fresh);
        }}
        onRemoteServerUrlChange={() => setRemoteServerUrlVersion((v) => v + 1)}
        onOpenPhoneRemote={() => {
          setIsSettingsOpen(false);
          setIsPhoneRemoteMode(true);
        }}
        // Visualizer Settings Tab Props
        features={features}
        tmConfig={tmConfig}
        onChangeTmConfig={setTmConfig}
        dancerClips={dancerClips}
        onAddUserClips={handleAddUserClips}
        onRemoveClip={handleRemoveClip}
        onSelectClipForTile={handleSelectClipForTile}
        onToggleClipEnabled={handleToggleClipEnabled}
        initialTileIndex={videoManagerTargetTile}
        activeAITheme={activeAITheme}
        onApplyAITheme={(newTheme) => {
          setActiveAITheme(newTheme);
          aiTheme.setConfig(newTheme);
          setTheme('ai_theme');
        }}
        visualizerOffsetX={visualizerOffsetX}
        onVisualizerOffsetXChange={setVisualizerOffsetX}
        visualizerOffsetY={visualizerOffsetY}
        onVisualizerOffsetYChange={setVisualizerOffsetY}
        intensity={intensity}
        onIntensityChange={setIntensity}
        bassSensitivity={bassSensitivity}
        onBassSensitivityChange={setBassSensitivity}
        beatSensitivity={beatSensitivity}
        onBeatSensitivityChange={setBeatSensitivity}
        strobeEnabled={strobeEnabled}
        onToggleStrobe={handleToggleStrobe}
        strobeIntensity={strobeIntensity}
        onStrobeIntensityChange={setStrobeIntensity}
        strobeSensitivity={strobeSensitivity}
        onStrobeSensitivityChange={setStrobeSensitivity}
        strobeColor={strobeColor}
        onStrobeColorChange={setStrobeColor}
        strobeMode={strobeMode}
        onStrobeModeChange={setStrobeMode}
        strobeSpeedHz={strobeSpeedHz}
        onStrobeSpeedHzChange={setStrobeSpeedHz}
        reducedFlashMode={reducedFlashMode}
        onToggleReducedFlashMode={() => setReducedFlashMode(prev => !prev)}
        beatRhythmConfig={beatRhythmConfig}
        onChangeBeatRhythmConfig={setBeatRhythmConfig}
        activeBeatColor={activeBeatColor}
        lyricsEnabled={lyricsEnabled}
        onToggleLyricsEnabled={setLyricsEnabled}
        lyricSources={lyricSources}
        lyricSourceChoice={lyricSourceChoice}
        onSelectLyricSourceChoice={setLyricSourceChoice}
        onUploadLrcFile={handleUploadLrcFile}
        customLrcFileName={customLrcFileName}
        activeFonts={activeFonts}
        onToggleFont={handleToggleFont}
        selectedLyricEffect={selectedLyricEffect}
        onSelectLyricEffect={setSelectedLyricEffect}
        blurAmount={blurAmount}
        onBlurAmountChange={setBlurAmount}
        motionBlur={motionBlur}
        onMotionBlurChange={setMotionBlur}
        backgroundColor={backgroundColor}
        onSelectBackgroundColor={setBackgroundColor}
        fpsLimit={fpsLimit}
        onFpsLimitChange={setFpsLimit}
        presets={presets}
        onLoadPreset={(p) => applyPreset(p)}
        onSaveCurrentAsPreset={handleSavePreset}
        onSetDefaultPreset={handleSetDefaultPreset}
        onDeletePreset={handleDeletePreset}
      />

      {/* TV Startup Wizard (asks Performance Profile first, then local WiFi QR / PIN pairing) */}
      <TVStartupWizard
        isOpen={showTvStartupWizard}
        initialProfile={performanceProfile}
        pairingCode={remotePairingCode}
        remoteBaseUrl={remoteQrBaseUrl}
        remoteTransportMode={remoteTransportMode}
        remoteStatus={remoteStatus}
        remotePresence={remotePresence}
        remoteError={remoteServerError}
        onSelectProfile={applyPerformanceProfile}
        onRegenerateCode={() => {
          const fresh = String(Math.floor(100000 + Math.random() * 900000));
          connectTvRemoteRoom(fresh);
        }}
        onFinish={() => setShowTvStartupWizard(false)}
      />

      {/* TV Startup Wizard (asks Performance Profile first, then local WiFi QR / PIN pairing) */}
      <TVStartupWizard
        isOpen={showTvStartupWizard}
        initialProfile={performanceProfile}
        pairingCode={remotePairingCode}
        remoteBaseUrl={remoteQrBaseUrl}
        remoteTransportMode={remoteTransportMode}
        remoteStatus={remoteStatus}
        remotePresence={remotePresence}
        remoteError={remoteServerError}
        onSelectProfile={applyPerformanceProfile}
        onRegenerateCode={() => {
          const fresh = String(Math.floor(100000 + Math.random() * 900000));
          connectTvRemoteRoom(fresh);
        }}
        onFinish={() => setShowTvStartupWizard(false)}
      />

      {/* Strobe Safety Modal (overlays above Settings if triggered for the first time) */}
      <StrobeSafetyModal
        isOpen={showStrobeSafetyModal}
        onConfirm={handleConfirmStrobeSafety}
        onCancel={() => setShowStrobeSafetyModal(false)}
      />
    </div>
  );
}
