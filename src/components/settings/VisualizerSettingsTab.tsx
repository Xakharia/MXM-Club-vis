import React, { useState, useEffect, useRef } from 'react';
import {
  VisualThemeType,
  AudioSourceType,
  MusicFeatures,
  TMDancersConfig,
  DancerClip,
  AIThemeConfig,
  StrobeTriggerMode,
  BeatRhythmConfig,
  BeatCadence,
  BeatColorMode,
  LyricFont,
  LyricSourceType,
  LyricSourceStatus,
  Preset,
  SwitchTriggerMode,
  TvPerformanceProfile,
  VideoChangeInterval,
} from '../../types/visualizer';
import { CLUB_NEON_PALETTE } from '../../visuals/effects/BeatBreathingEffect';
import { AIThemeService, SAMPLE_AI_PROMPTS } from '../../services/aiThemeService';
import { AITheme } from '../../visuals/themes/AITheme';
import { VisualThemeRenderContext } from '../../visuals/ThemeEngine';
import { AVAILABLE_THEMES } from './ThemeTab';
import {
  Activity,
  BatteryCharging,
  Bookmark,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  FileAudio,
  FileText,
  Film,
  Flame,
  Gauge,
  Globe,
  Heart,
  Layers,
  Move,
  Palette,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Sliders,
  Sparkles,
  Star,
  Trash2,
  Type,
  Upload,
  Video,
  Wand2,
  Waves,
  ZoomIn,
} from 'lucide-react';

export const CLUB_BACKGROUND_SWATCHES = [
  { name: 'Void Black', color: '#000000' },
  { name: 'Deep Charcoal', color: '#09090b' },
  { name: 'Deep Navy', color: '#050b18' },
  { name: 'Crimson Noir', color: '#150508' },
  { name: 'Cyber Violet', color: '#0e0618' },
  { name: 'Emerald Shadow', color: '#03140c' },
];

export const STROBE_COLOR_SWATCHES = [
  { name: 'Pure White', color: '#ffffff' },
  { name: 'Electric Cyan', color: '#00f0ff' },
  { name: 'Neon Pink', color: '#ff007f' },
  { name: 'Laser Red', color: '#ff1744' },
  { name: 'Acid Green', color: '#00ff66' },
  { name: 'Deep Violet', color: '#a855f7' },
  { name: 'Solar Amber', color: '#ffaa00' },
  { name: 'Ultra Blue', color: '#2979ff' },
];

export const ALL_LYRIC_FONTS: { name: LyricFont; desc: string; sampleClass: string }[] = [
  { name: 'Syne', desc: 'Display Club', sampleClass: 'font-display' },
  { name: 'JetBrains Mono', desc: 'Brutalist Mono', sampleClass: 'font-mono' },
  { name: 'Outfit', desc: 'Neo Grotesque', sampleClass: 'font-sans' },
  { name: 'Oswald', desc: 'Condensed Rave', sampleClass: 'font-condensed' },
  { name: 'Orbitron', desc: 'Cyberpunk Display', sampleClass: 'font-cyber' },
  { name: 'Cinzel', desc: 'Editorial Serif', sampleClass: 'font-serif' },
];

export const ALL_LYRIC_EFFECTS = [
  { id: 'random', name: 'Random (12 Club Effects Cycling)' },
  { id: 'fire', name: 'Fire (Flame aura & heat glow)' },
  { id: 'glass', name: 'Glass (Frosted refraction card)' },
  { id: 'frozen', name: 'Frozen (Sub-zero icy crystal)' },
  { id: 'smoke', name: 'Smoke (Atmospheric vapor blur)' },
  { id: 'glitch', name: 'Glitch (RGB chromatic twitch)' },
  { id: 'neon', name: 'Neon (High voltage tube pulse)' },
  { id: 'hologram', name: 'Hologram (Cyan scanline projection)' },
  { id: 'chrome', name: 'Chrome (Liquid mercury metallic)' },
  { id: 'electric', name: 'Electric (Crackling lightning sparks)' },
  { id: 'perspective', name: 'Perspective Pop (3D kinetic zoom)' },
  { id: 'shatter', name: 'Shatter (Fractured angled shards)' },
  { id: 'liquid', name: 'Liquid (Viscous aqueous ripple)' },
];

export interface VisualizerSettingsTabProps {
  currentTheme: VisualThemeType;
  sourceType: AudioSourceType;
  performanceProfile?: TvPerformanceProfile;
  features: MusicFeatures;
  // Video Dancers
  tmConfig: TMDancersConfig;
  onChangeTmConfig: (cfg: TMDancersConfig) => void;
  dancerClips: DancerClip[];
  onAddUserClips: (files: FileList | File[]) => Promise<void>;
  onRemoveClip: (clipId: string) => Promise<void>;
  onSelectClipForTile: (tileIndex: number, clipId: string) => void;
  onToggleClipEnabled: (clipId: string) => void;
  initialTileIndex?: number;
  // AI Visualizer
  activeAITheme: AIThemeConfig;
  onApplyAITheme: (theme: AIThemeConfig) => void;
  // Positioning
  visualizerOffsetX: number;
  onVisualizerOffsetXChange: (val: number) => void;
  visualizerOffsetY: number;
  onVisualizerOffsetYChange: (val: number) => void;
  // Audio Sensitivities
  intensity: number;
  onIntensityChange: (val: number) => void;
  bassSensitivity: number;
  onBassSensitivityChange: (val: number) => void;
  beatSensitivity: number;
  onBeatSensitivityChange: (val: number) => void;
  // Strobe Light
  strobeEnabled: boolean;
  onToggleStrobe: () => void;
  strobeIntensity: number;
  onStrobeIntensityChange: (val: number) => void;
  strobeSensitivity: number;
  onStrobeSensitivityChange: (val: number) => void;
  strobeColor: string;
  onStrobeColorChange: (val: string) => void;
  strobeMode: StrobeTriggerMode;
  onStrobeModeChange: (val: StrobeTriggerMode) => void;
  strobeSpeedHz: number;
  onStrobeSpeedHzChange: (val: number) => void;
  reducedFlashMode: boolean;
  onToggleReducedFlashMode: () => void;
  // Beat & Breathing Rhythm
  beatRhythmConfig: BeatRhythmConfig;
  onChangeBeatRhythmConfig: (cfg: BeatRhythmConfig) => void;
  activeBeatColor: string;
  // Synced Lyrics (only shown when sourceType === 'file')
  lyricsEnabled: boolean;
  onToggleLyricsEnabled: (val: boolean) => void;
  lyricSources: LyricSourceStatus[];
  lyricSourceChoice: LyricSourceType;
  onSelectLyricSourceChoice: (choice: LyricSourceType) => void;
  onUploadLrcFile: (file: File) => void;
  customLrcFileName?: string;
  activeFonts: LyricFont[];
  onToggleFont: (font: LyricFont) => void;
  selectedLyricEffect: string;
  onSelectLyricEffect: (effect: string) => void;
  // Ambiance & Performance
  blurAmount: number;
  onBlurAmountChange: (val: number) => void;
  motionBlur: number;
  onMotionBlurChange: (val: number) => void;
  backgroundColor: string;
  onSelectBackgroundColor: (color: string) => void;
  fpsLimit: 30 | 60;
  onFpsLimitChange: (fps: 30 | 60) => void;
  // Presets
  presets: Preset[];
  onLoadPreset: (preset: Preset) => void;
  onSaveCurrentAsPreset: (name: string) => void;
  onSetDefaultPreset: (presetId: string) => void;
  onDeletePreset: (presetId: string) => void;
}

export const VisualizerSettingsTab: React.FC<VisualizerSettingsTabProps> = ({
  currentTheme,
  sourceType,
  performanceProfile = 'high',
  features,
  tmConfig,
  onChangeTmConfig,
  dancerClips,
  onAddUserClips,
  onRemoveClip,
  onSelectClipForTile,
  onToggleClipEnabled,
  initialTileIndex = 0,
  activeAITheme,
  onApplyAITheme,
  visualizerOffsetX,
  onVisualizerOffsetXChange,
  visualizerOffsetY,
  onVisualizerOffsetYChange,
  intensity,
  onIntensityChange,
  bassSensitivity,
  onBassSensitivityChange,
  beatSensitivity,
  onBeatSensitivityChange,
  strobeEnabled,
  onToggleStrobe,
  strobeIntensity,
  onStrobeIntensityChange,
  strobeSensitivity,
  onStrobeSensitivityChange,
  strobeColor,
  onStrobeColorChange,
  strobeMode,
  onStrobeModeChange,
  strobeSpeedHz,
  onStrobeSpeedHzChange,
  reducedFlashMode,
  onToggleReducedFlashMode,
  beatRhythmConfig,
  onChangeBeatRhythmConfig,
  activeBeatColor,
  lyricsEnabled,
  onToggleLyricsEnabled,
  lyricSources,
  lyricSourceChoice,
  onSelectLyricSourceChoice,
  onUploadLrcFile,
  customLrcFileName,
  activeFonts,
  onToggleFont,
  selectedLyricEffect,
  onSelectLyricEffect,
  blurAmount,
  onBlurAmountChange,
  motionBlur,
  onMotionBlurChange,
  backgroundColor,
  onSelectBackgroundColor,
  fpsLimit,
  onFpsLimitChange,
  presets,
  onLoadPreset,
  onSaveCurrentAsPreset,
  onSetDefaultPreset,
  onDeletePreset,
}) => {
  const normalizedTheme = currentTheme === 'video_dancers' ? 'tm_dancers' : currentTheme;
  const isVideoTheme = normalizedTheme === 'tm_dancers';
  const isAITheme = normalizedTheme === 'ai_theme';
  const isFileInput = sourceType === 'file';
  const isNoInput = sourceType === 'none';

  // Visibility checks for Video Dancers canvas layers
  const barsEnabled = isVideoTheme && tmConfig.showVisualizerBars !== false;
  const videoTilesMoved = isVideoTheme && Boolean(tmConfig.moveWithVisualizerPosition);
  const canMoveAnythingInCurrentTheme = !isVideoTheme || barsEnabled || videoTilesMoved;
  const showDreamyHaze = !isVideoTheme || barsEnabled;
  const showGlobalMotionBlur =
    !isVideoTheme ||
    (barsEnabled && tmConfig.visualizerBarsLayer !== 'front' && tmConfig.visualizerBarsMotionBlur === false);

  const themeMeta = AVAILABLE_THEMES.find((t) => t.id === normalizedTheme) || AVAILABLE_THEMES[0];

  // Video Dancers local sub-state
  const videoFileInputRef = useRef<HTMLInputElement>(null);
  const [videoSubTab, setVideoSubTab] = useState<'chooser' | 'layout'>('chooser');
  const [selectedTileForAssignment, setSelectedTileForAssignment] = useState<number>(initialTileIndex);
  const [isUploadingVideo, setIsUploadingVideo] = useState<boolean>(false);
  const [isDraggingVideo, setIsDraggingVideo] = useState<boolean>(false);

  useEffect(() => {
    setSelectedTileForAssignment(initialTileIndex);
  }, [initialTileIndex]);

  // AI Theme Studio local state
  const [aiSubTab, setAiSubTab] = useState<'create' | 'saved'>('create');
  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [isGeneratingAI, setIsGeneratingAI] = useState<boolean>(false);
  const [aiStatusMessage, setAiStatusMessage] = useState<string>('');
  const [previewAITheme, setPreviewAITheme] = useState<AIThemeConfig>(activeAITheme);
  const [savedAIThemes, setSavedAIThemes] = useState<AIThemeConfig[]>(() => AIThemeService.loadSavedThemes());
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const aiThemeRendererRef = useRef<AITheme>(new AITheme(activeAITheme));

  useEffect(() => {
    setPreviewAITheme(activeAITheme);
    aiThemeRendererRef.current.setConfig(activeAITheme);
  }, [activeAITheme]);

  // Live 60FPS Mini Preview when AI Visualizer theme is active
  useEffect(() => {
    if (!isAITheme) return;

    let animId: number;
    let isRunning = true;
    const startTime = performance.now();
    let lastTime = performance.now();

    const loop = () => {
      if (!isRunning) return;
      animId = requestAnimationFrame(loop);

      const canvas = previewCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const now = performance.now();
      const deltaTime = (now - lastTime) / 1000;
      lastTime = now;
      const elapsedTime = (now - startTime) / 1000;

      const isLiveMusic = features.energy > 0.05;
      const simBass = isLiveMusic ? features.bass : Math.sin(elapsedTime * 4) * 0.5 + 0.5;
      const simMid = isLiveMusic ? features.mid : Math.cos(elapsedTime * 3) * 0.4 + 0.4;
      const simHigh = isLiveMusic ? features.high : Math.sin(elapsedTime * 6) * 0.3 + 0.3;
      const simKick = isLiveMusic ? features.kickPulse : Math.sin(elapsedTime * 8) > 0.7 ? 1 : 0;
      const simBeat = isLiveMusic ? features.beatPulse : Math.sin(elapsedTime * 4) > 0.5 ? 0.8 : 0;

      const trail = previewAITheme.trailPersistence ?? 0.3;
      const bg = previewAITheme.backgroundColor || '#04020a';
      const hex6 = /^#([0-9a-fA-F]{6})$/.test(bg) ? bg : '#04020a';
      ctx.fillStyle = trail > 0 ? `${hex6}55` : hex6;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const renderContext: VisualThemeRenderContext = {
        canvas,
        ctx,
        width: canvas.width,
        height: canvas.height,
        features: {
          ...features,
          bass: simBass,
          mid: simMid,
          high: simHigh,
          energy: isLiveMusic ? features.energy : 0.7,
          isKick: isLiveMusic ? features.isKick : simKick > 0.5,
          kickPulse: simKick,
          isBeat: isLiveMusic ? features.isBeat : simBeat > 0.4,
          beatPulse: simBeat,
        },
        backgroundColor: bg,
        backgroundAlreadyCleared: true,
        strobeEnabled: false,
        strobeIntensity: 0,
        reducedFlashMode: false,
        motionBlur: trail,
        deltaTime,
        elapsedTime,
        aiThemeConfig: previewAITheme,
      };

      aiThemeRendererRef.current.render(renderContext);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      isRunning = false;
      cancelAnimationFrame(animId);
    };
  }, [isAITheme, previewAITheme, features]);

  // Lyrics & Presets local state
  const lrcFileInputRef = useRef<HTMLInputElement>(null);
  const [newPresetName, setNewPresetName] = useState<string>('');
  const [isCreatingPreset, setIsCreatingPreset] = useState<boolean>(false);

  const updateTm = (partial: Partial<TMDancersConfig>) => {
    onChangeTmConfig({ ...tmConfig, ...partial });
  };

  const updateBeatRhythm = (partial: Partial<BeatRhythmConfig>) => {
    onChangeBeatRhythmConfig({ ...beatRhythmConfig, ...partial });
  };

  const handleVideoFiles = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return;
    setIsUploadingVideo(true);
    try {
      await onAddUserClips(files);
    } catch (err) {
      console.error('Error adding user videos', err);
    } finally {
      setIsUploadingVideo(false);
      if (videoFileInputRef.current) videoFileInputRef.current.value = '';
    }
  };

  const handleGenerateAI = async (customPrompt?: string) => {
    const targetPrompt = customPrompt || aiPrompt;
    if (!targetPrompt.trim()) return;

    setIsGeneratingAI(true);
    setAiStatusMessage('Synthesizing audio-reactive neon geometry...');

    try {
      const generated = await AIThemeService.generateTheme(targetPrompt.trim());
      setPreviewAITheme(generated);
      aiThemeRendererRef.current.setConfig(generated);
      const updated = AIThemeService.saveTheme(generated);
      setSavedAIThemes(updated);
      onApplyAITheme(generated);
      setAiStatusMessage('');
    } catch {
      setAiStatusMessage('Error synthesizing theme. Procedural theme applied.');
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const handleSavePresetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPresetName.trim()) {
      onSaveCurrentAsPreset(newPresetName.trim());
      setNewPresetName('');
      setIsCreatingPreset(false);
    }
  };

  const assigned = tmConfig.assignedClipIds || [
    dancerClips[0]?.id || '',
    dancerClips[1]?.id || '',
    dancerClips[2]?.id || '',
  ];

  const zoomDisabled = tmConfig.zoomMode === 'off' || tmConfig.zoomMode === 'manual';

  return (
    <div className="flex flex-col gap-4">
      {/* Active Theme Summary Banner */}
      <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-3">
        <div className="p-2 rounded-xl bg-cyan-500/20 border border-cyan-500/30">{themeMeta.icon}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-white">{themeMeta.name}</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
              Showing Active Controls Only
            </span>
          </div>
          <p className="text-[11px] text-slate-400 truncate">{themeMeta.desc}</p>
        </div>
      </div>

      {/* ================================================================== */}
      {/* 1. THEME-SPECIFIC: VIDEO DANCERS (Only shown in Video Dancers mode) */}
      {/* ================================================================== */}
      {isVideoTheme && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingVideo(true);
          }}
          onDragLeave={() => setIsDraggingVideo(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingVideo(false);
            if (e.dataTransfer.files?.length > 0) handleVideoFiles(e.dataTransfer.files);
          }}
          className={`p-4 rounded-xl border transition-all flex flex-col gap-3.5 ${
            isDraggingVideo ? 'bg-cyan-950/30 border-cyan-400 ring-2 ring-cyan-500/40' : 'bg-cyan-950/15 border-cyan-500/30'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Film className="w-4 h-4 text-cyan-400" />
              <h4 className="text-sm font-bold text-white">Video Dancers &amp; EQ Bars</h4>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300">
                {dancerClips.length} Clips
              </span>
            </div>

            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-black/50 border border-white/10">
              <button
                type="button"
                onClick={() => setVideoSubTab('chooser')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  videoSubTab === 'chooser' ? 'bg-cyan-500 text-black font-bold shadow' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Video className="w-3.5 h-3.5" />
                <span>Videos &amp; Tiles</span>
              </button>
              <button
                type="button"
                onClick={() => setVideoSubTab('layout')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  videoSubTab === 'layout' ? 'bg-cyan-500 text-black font-bold shadow' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Layout, Bars &amp; Zoom</span>
              </button>
            </div>
          </div>

          {videoSubTab === 'chooser' ? (
            <div className="flex flex-col gap-3.5">
              {/* Live Screen Tiles */}
              <div className="p-3.5 rounded-xl bg-black/40 border border-white/10">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <div>
                    <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-cyan-400" />
                      Live Screen Tiles ({tmConfig.tileCount} Active)
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Select a tile, then click a video below to assign it immediately
                    </span>
                  </div>
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-black/60 border border-white/10">
                    {(performanceProfile === 'high' ? ([1, 2, 3] as const) : ([1, 2] as const)).map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => updateTm({ tileCount: num })}
                        className={`px-2.5 py-1 text-xs rounded-md font-semibold transition-colors cursor-pointer ${
                          tmConfig.tileCount === num ? 'bg-cyan-500 text-black font-bold' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {num} {num === 1 ? 'Tile' : 'Tiles'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {Array.from({ length: tmConfig.tileCount }).map((_, idx) => {
                    const assignedId = assigned[idx];
                    const activeClip = dancerClips.find((c) => c.id === assignedId) || dancerClips[idx % dancerClips.length];
                    const isSelected = selectedTileForAssignment === idx;

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedTileForAssignment(idx)}
                        className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-cyan-950/40 border-cyan-400 ring-1 ring-cyan-400/50'
                            : 'bg-white/5 border-white/10 hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-mono font-bold text-cyan-300">TILE {idx + 1}</span>
                          {isSelected && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-cyan-500 text-black font-bold">
                              Target
                            </span>
                          )}
                        </div>
                        <div className="font-semibold text-xs text-white truncate">{activeClip ? activeClip.name : 'None'}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Upload Video/GIF Drop Zone */}
              <button
                type="button"
                onClick={() => videoFileInputRef.current?.click()}
                className="w-full p-4 rounded-xl border-2 border-dashed border-cyan-500/40 hover:border-cyan-400 bg-cyan-950/10 hover:bg-cyan-950/25 transition-all cursor-pointer flex items-center justify-center gap-3 text-left"
              >
                <input
                  ref={videoFileInputRef}
                  type="file"
                  multiple
                  accept="video/mp4,video/webm,video/quicktime,image/gif"
                  onChange={(e) => handleVideoFiles(e.target.files)}
                  className="hidden"
                />
                <div className="p-2.5 rounded-full bg-cyan-500/20 text-cyan-400 shrink-0">
                  <Upload className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">
                    {isUploadingVideo ? 'Saving Videos to Storage...' : 'Click or Press OK to Upload Videos / GIFs'}
                  </div>
                  <p className="text-[11px] text-slate-400">Best for TV: 720p H.264 MP4 (saved locally)</p>
                </div>
              </button>

              {/* Video Library Grid */}
              {dancerClips.length === 0 ? (
                <div className="p-6 rounded-xl bg-black/40 border border-white/10 text-center text-xs text-slate-400">
                  No videos in library yet. Upload MP4/WebM/GIF loops above.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {dancerClips.map((c) => {
                    const isAssignedAny =
                      assigned[0] === c.id ||
                      (tmConfig.tileCount >= 2 && assigned[1] === c.id) ||
                      (tmConfig.tileCount >= 3 && assigned[2] === c.id);
                    const isEnabled = c.enabled !== false;

                    return (
                      <div
                        key={c.id}
                        className={`p-2.5 rounded-xl border transition-all flex flex-col justify-between ${
                          isAssignedAny
                            ? 'bg-zinc-900 border-cyan-500/50 shadow-lg'
                            : 'bg-black/40 border-white/10 hover:border-white/20'
                        }`}
                      >
                        <button
                          type="button"
                          className="relative w-full aspect-[9/11] max-h-[135px] rounded-lg bg-black overflow-hidden mb-2 flex items-center justify-center border border-white/10 group cursor-pointer"
                          onClick={() => onSelectClipForTile(selectedTileForAssignment, c.id)}
                          aria-label={`Assign ${c.name} to Tile ${selectedTileForAssignment + 1}`}
                        >
                          {c.type === 'gif' || c.url.endsWith('.gif') ? (
                            <img src={c.url} alt={c.name} className="w-full h-full object-cover pointer-events-none" />
                          ) : (
                            <video
                              src={c.url}
                              loop
                              muted
                              playsInline
                              autoPlay
                              preload="metadata"
                              className="w-full h-full object-cover pointer-events-none"
                            />
                          )}
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="text-[10px] font-bold text-white bg-cyan-600 px-2 py-1 rounded">
                              Assign to Tile {selectedTileForAssignment + 1}
                            </span>
                          </div>
                        </button>

                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="font-semibold text-xs text-white truncate" title={c.name}>
                            {c.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => onToggleClipEnabled(c.id)}
                            title={isEnabled ? 'Included in random rotation' : 'Excluded from rotation'}
                            className="text-cyan-400 hover:text-cyan-300 shrink-0 cursor-pointer"
                          >
                            {isEnabled ? (
                              <CheckCircle2 className="w-4 h-4 fill-cyan-400 text-black" />
                            ) : (
                              <Circle className="w-4 h-4 text-slate-500" />
                            )}
                          </button>
                        </div>

                        <div className="flex items-center gap-1 pt-1.5 border-t border-white/10">
                          {Array.from({ length: tmConfig.tileCount }).map((_, tileIdx) => (
                            <button
                              key={tileIdx}
                              type="button"
                              onClick={() => onSelectClipForTile(tileIdx, c.id)}
                              className={`flex-1 py-1 text-[10px] font-bold rounded transition-colors cursor-pointer ${
                                assigned[tileIdx] === c.id
                                  ? 'bg-cyan-500 text-black'
                                  : 'bg-white/10 hover:bg-white/20 text-slate-300'
                              }`}
                            >
                              T{tileIdx + 1}
                            </button>
                          ))}
                          {c.isUser !== false && (
                            <button
                              type="button"
                              onClick={() => onRemoveClip(c.id)}
                              title="Delete clip"
                              className="p-1 rounded bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 shrink-0 ml-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {/* Aspect Ratio Fitting Mode */}
              <div className="p-3.5 rounded-xl bg-black/40 border border-white/10">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">Aspect Ratio Fitting Mode</h4>
                <div className="flex rounded-lg bg-black/60 p-1 border border-white/10 max-w-sm">
                  <button
                    type="button"
                    onClick={() => updateTm({ fitMode: 'fit' })}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      tmConfig.fitMode === 'fit' ? 'bg-cyan-500 text-black shadow' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Fit (Preserve Ratio)
                  </button>
                  <button
                    type="button"
                    onClick={() => updateTm({ fitMode: 'fill' })}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      tmConfig.fitMode === 'fill' ? 'bg-cyan-500 text-black shadow' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Fill (Edge-to-Edge)
                  </button>
                </div>
              </div>

              {/* Background Music Visualizer Bars */}
              <div className="p-3.5 rounded-xl bg-black/40 border border-cyan-500/30 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-cyan-400" />
                    <div>
                      <span className="text-xs font-bold text-white block">Audio Spectrum Visualizer Bars</span>
                      <span className="text-[10px] text-slate-400">
                        {performanceProfile === 'slow'
                          ? 'Disabled in Slow TV profile (switch profile in TV Remote tab to enable)'
                          : performanceProfile === 'standard'
                            ? 'Simple bar & waveform graph modes enabled for Standard TV'
                            : 'EQ frequency spectrum bars rendered behind or in front of video tiles'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={performanceProfile !== 'slow' && tmConfig.showVisualizerBars !== false}
                    aria-label="Toggle Audio Spectrum Visualizer Bars"
                    disabled={performanceProfile === 'slow'}
                    onClick={() => updateTm({ showVisualizerBars: !(tmConfig.showVisualizerBars !== false) })}
                    className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                      performanceProfile === 'slow'
                        ? 'bg-white/10 opacity-40 cursor-not-allowed'
                        : tmConfig.showVisualizerBars !== false
                          ? 'bg-cyan-500 cursor-pointer'
                          : 'bg-white/20 cursor-pointer'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        performanceProfile !== 'slow' && tmConfig.showVisualizerBars !== false
                          ? 'translate-x-5.5'
                          : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                {performanceProfile !== 'slow' && tmConfig.showVisualizerBars !== false && (
                  <div className="pt-2 border-t border-cyan-500/20 flex flex-col gap-2.5">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { id: 'spectrum', name: 'Spectrum EQ', desc: 'Neon Rising Bars' },
                        { id: 'mirrored', name: 'Mirrored Dual', desc: 'Center Horizon EQ' },
                        { id: 'waveform', name: 'Waveform Graph', desc: 'Smooth Line Graph' },
                        ...(performanceProfile === 'high'
                          ? [{ id: 'glow_pillars', name: 'Club Pillars', desc: 'Ambient Light Columns' }]
                          : []),
                      ].map((styleOpt) => (
                        <button
                          key={styleOpt.id}
                          type="button"
                          onClick={() => updateTm({ visualizerBarsStyle: styleOpt.id as any })}
                          className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                            (tmConfig.visualizerBarsStyle || 'spectrum') === styleOpt.id
                              ? 'bg-cyan-950/60 border-cyan-400 text-white'
                              : 'bg-white/5 border-white/10 text-slate-300'
                          }`}
                        >
                          <span className="font-bold text-xs block text-white">{styleOpt.name}</span>
                          <span className="text-[10px] text-slate-400 block">{styleOpt.desc}</span>
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => updateTm({ visualizerBarsLayer: 'behind' })}
                        className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                          tmConfig.visualizerBarsLayer !== 'front'
                            ? 'bg-cyan-950/60 border-cyan-400 text-white'
                            : 'bg-white/5 border-white/10 text-slate-300'
                        }`}
                      >
                        <span className="font-bold text-xs block text-white">Behind Video (Background)</span>
                        <span className="text-[10px] text-slate-400">EQ bars render behind video tiles</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => updateTm({ visualizerBarsLayer: 'front' })}
                        className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                          tmConfig.visualizerBarsLayer === 'front'
                            ? 'bg-cyan-950/60 border-cyan-400 text-white'
                            : 'bg-white/5 border-white/10 text-slate-300'
                        }`}
                      >
                        <span className="font-bold text-xs block text-white">In Front of Video (Overlay)</span>
                        <span className="text-[10px] text-slate-400">EQ bars dance on top of video tiles</span>
                      </button>
                    </div>

                    {performanceProfile === 'high' && (
                      <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-white">Visualizer Bars Motion Blur</span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={tmConfig.visualizerBarsMotionBlur !== false}
                            aria-label="Toggle Visualizer Bars Motion Blur"
                            onClick={() => updateTm({ visualizerBarsMotionBlur: !(tmConfig.visualizerBarsMotionBlur !== false) })}
                            className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer ${
                              tmConfig.visualizerBarsMotionBlur !== false ? 'bg-cyan-500' : 'bg-white/20'
                            }`}
                          >
                            <span
                              className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                                tmConfig.visualizerBarsMotionBlur !== false ? 'translate-x-5' : 'translate-x-0.5'
                              }`}
                            />
                          </button>
                        </div>

                        {tmConfig.visualizerBarsMotionBlur !== false && (
                          <div>
                            <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
                              <span>Motion Blur Trail Intensity</span>
                              <span className="font-mono text-cyan-300 font-bold">
                                {Math.round((tmConfig.visualizerBarsMotionBlurAmount ?? 0.65) * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min="0.10"
                              max="0.95"
                              step="0.05"
                              value={tmConfig.visualizerBarsMotionBlurAmount ?? 0.65}
                              onChange={(e) => updateTm({ visualizerBarsMotionBlurAmount: parseFloat(e.target.value) })}
                              className="w-full accent-cyan-400 bg-white/10 rounded-lg h-1.5 cursor-pointer"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Video Playback & Random Change */}
              <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                    Video Playback &amp; Change Mode
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => updateTm({ playMode: 'loop' })}
                    className={`flex items-center justify-center gap-2 p-2 rounded-xl border text-xs font-bold cursor-pointer ${
                      tmConfig.playMode !== 'random'
                        ? 'bg-cyan-500 text-black border-cyan-400'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    <Repeat className="w-3.5 h-3.5" />
                    <span>Loop Current Video</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateTm({ playMode: 'random' })}
                    className={`flex items-center justify-center gap-2 p-2 rounded-xl border text-xs font-bold cursor-pointer ${
                      tmConfig.playMode === 'random'
                        ? 'bg-cyan-500 text-black border-cyan-400'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Randomly Change</span>
                  </button>
                </div>

                {tmConfig.playMode === 'random' && (
                  <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
                    <span className="text-[11px] font-semibold text-cyan-300 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      Random Change Timing
                    </span>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                      {[
                        { id: 15, label: '15s' },
                        { id: 30, label: '30s' },
                        { id: 45, label: '45s' },
                        { id: 60, label: '1 Min' },
                        { id: 'bpm_change', label: 'BPM Change' },
                      ].map((item) => {
                        const isSelected = tmConfig.changeInterval === item.id || (!tmConfig.changeInterval && item.id === 30);
                        return (
                          <button
                            key={String(item.id)}
                            type="button"
                            onClick={() => updateTm({ changeInterval: item.id as VideoChangeInterval })}
                            className={`p-2 rounded-xl border text-xs font-bold cursor-pointer ${
                              isSelected ? 'bg-cyan-950/60 border-cyan-400 text-cyan-300' : 'bg-white/5 border-white/10 text-slate-300'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>

                    <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300 pt-1">
                      <input
                        type="checkbox"
                        checked={tmConfig.stagger !== false}
                        onChange={(e) => updateTm({ stagger: e.target.checked })}
                        className="rounded border-white/20 bg-black/40 text-cyan-500 focus:ring-0"
                      />
                      <span>Stagger Tile Cuts (smooth delay between tiles)</span>
                    </label>
                  </div>
                )}
              </div>

              {/* 2x Body Zoom (hide Zoom Sync when Zoom Mode is Off) */}
              <div className="p-3.5 rounded-xl bg-black/40 border border-white/10">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                  <ZoomIn className="w-3.5 h-3.5 text-amber-400" />
                  2x Body Zoom (Upper / Lower Crop Punch)
                </h4>

                <div className={`grid grid-cols-1 ${!zoomDisabled ? 'sm:grid-cols-2' : ''} gap-3`}>
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Zoom Trigger Mode</label>
                    {performanceProfile === 'slow' ? (
                      <div className="py-2 px-3 rounded-lg bg-white/5 border border-white/10 text-xs text-amber-300">
                        Disabled in Slow TV profile (always 1x)
                      </div>
                    ) : (
                      <select
                        value={zoomDisabled ? 'off' : tmConfig.zoomMode || 'beats'}
                        onChange={(e) => updateTm({ zoomMode: e.target.value as SwitchTriggerMode })}
                        className="w-full py-2 px-3 rounded-lg bg-black/60 border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400"
                      >
                        <option value="beats">On Beats (Punch In)</option>
                        <option value="timer">Timer Interval</option>
                        <option value="song_change">Song Change</option>
                        <option value="off">Off (Normal 1x)</option>
                      </select>
                    )}
                  </div>

                  {!zoomDisabled && (
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">Zoom Synchronization</label>
                      <div className="flex rounded-lg bg-black/60 p-1 border border-white/10">
                        <button
                          type="button"
                          onClick={() => updateTm({ zoomSync: 'synced' })}
                          className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                            tmConfig.zoomSync === 'synced' ? 'bg-amber-500 text-black' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Synced All Tiles
                        </button>
                        <button
                          type="button"
                          onClick={() => updateTm({ zoomSync: 'random' })}
                          className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                            tmConfig.zoomSync === 'random' ? 'bg-amber-500 text-black' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Random Per Dancer
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================== */}
      {/* 2. THEME-SPECIFIC: AI VISUALIZER STUDIO (Only in AI Visualizer)    */}
      {/* ================================================================== */}
      {isAITheme && (
        <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-500/30 flex flex-col gap-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <h4 className="text-sm font-bold text-white">AI Visualizer Studio</h4>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-black/50 border border-white/10 text-xs">
              <button
                type="button"
                onClick={() => setAiSubTab('create')}
                className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                  aiSubTab === 'create'
                    ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => setAiSubTab('saved')}
                className={`px-3 py-1 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer ${
                  aiSubTab === 'saved'
                    ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <span>Saved Library</span>
                <span className="px-1.5 rounded-full bg-white/20 text-[10px]">{savedAIThemes.length}</span>
              </button>
            </div>
          </div>

          {aiSubTab === 'create' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 space-y-3">
                <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-2.5">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
                    <Wand2 className="w-3.5 h-3.5 text-cyan-400" />
                    Describe Your Visual Vision
                  </label>
                  <textarea
                    rows={3}
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="E.g., Hyper-dimensional neon wormhole with sound-reactive plasma rings..."
                    className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-500 resize-none"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleGenerateAI();
                      }
                    }}
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-zinc-400">{aiStatusMessage || 'Press Enter to generate'}</span>
                    <button
                      type="button"
                      disabled={isGeneratingAI || !aiPrompt.trim()}
                      onClick={() => handleGenerateAI()}
                      className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isGeneratingAI ? 'Generating...' : 'Create AI Theme'}</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {SAMPLE_AI_PROMPTS.map((sample, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={isGeneratingAI}
                      onClick={() => {
                        setAiPrompt(sample);
                        handleGenerateAI(sample);
                      }}
                      className="text-left text-[10px] px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 cursor-pointer"
                    >
                      {sample.length > 48 ? `${sample.slice(0, 48)}...` : sample}
                    </button>
                  ))}
                </div>

                <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{previewAITheme.name}</span>
                    <div className="flex items-center gap-1.5 text-[10px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-white/5 text-zinc-300 border border-white/10">
                        Speed: {previewAITheme.speed}x
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white/5 text-zinc-300 border border-white/10">
                        Symmetry: {previewAITheme.symmetry}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {previewAITheme.palette?.map((col, idx) => (
                      <div key={idx} className="w-4 h-4 rounded-full border border-white/20" style={{ backgroundColor: col }} />
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col gap-2">
                <div className="relative aspect-square w-full max-w-[260px] mx-auto rounded-2xl overflow-hidden border border-white/20 bg-black">
                  <canvas ref={previewCanvasRef} width={320} height={320} className="w-full h-full object-cover" />
                </div>
                <button
                  type="button"
                  onClick={() => onApplyAITheme(previewAITheme)}
                  className="flex items-center justify-center gap-1.5 w-full py-2 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-bold cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Apply Preview Theme</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {savedAIThemes.map((thm) => (
                <div
                  key={thm.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setPreviewAITheme(thm);
                    aiThemeRendererRef.current.setConfig(thm);
                    onApplyAITheme(thm);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPreviewAITheme(thm);
                      aiThemeRendererRef.current.setConfig(thm);
                      onApplyAITheme(thm);
                    }
                  }}
                  className={`p-3 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                    activeAITheme.id === thm.id ? 'bg-cyan-500/15 border-cyan-400' : 'bg-black/40 border-white/10 hover:border-white/25'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-white">{thm.name}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSavedAIThemes(AIThemeService.toggleLikeTheme(thm.id));
                          }}
                          className={`p-1 ${thm.isLiked ? 'text-rose-400' : 'text-zinc-500 hover:text-white'}`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${thm.isLiked ? 'fill-rose-400' : ''}`} />
                        </button>
                        {savedAIThemes.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSavedAIThemes(AIThemeService.deleteTheme(thm.id));
                            }}
                            className="p-1 text-zinc-500 hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-[10px] text-zinc-400 line-clamp-2 mt-1">{thm.description}</p>
                  </div>
                  <div className="flex items-center gap-1 mt-2 pt-2 border-t border-white/10">
                    {thm.palette?.slice(0, 5).map((col, idx) => (
                      <div key={idx} className="w-3 h-3 rounded-full border border-white/20" style={{ backgroundColor: col }} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================================================================== */}
      {/* 3. VISUALIZER POSITIONING                                          */}
      {/* ================================================================== */}
      <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-500/30 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                <Move className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sm font-bold text-white block">Visualizer Positioning</span>
                <span className="text-[11px] text-slate-300">
                  {canMoveAnythingInCurrentTheme
                    ? 'Shift horizontal (X) and vertical (Y) placement'
                    : 'Enable EQ Bars or "Move Video Tiles Too" below to reposition'}
                </span>
              </div>
            </div>
            {canMoveAnythingInCurrentTheme && (
              <button
                type="button"
                onClick={() => {
                  onVisualizerOffsetXChange(0);
                  onVisualizerOffsetYChange(0);
                }}
                disabled={visualizerOffsetX === 0 && visualizerOffsetY === 0}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                  visualizerOffsetX === 0 && visualizerOffsetY === 0
                    ? 'bg-white/5 border-white/10 text-slate-500 cursor-not-allowed'
                    : 'bg-indigo-500/20 hover:bg-indigo-500/30 border-indigo-400/40 text-indigo-200 cursor-pointer'
                }`}
              >
                <RotateCcw className="w-3 h-3" />
                Center
              </button>
            )}
          </div>

          {canMoveAnythingInCurrentTheme && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
                    <span>Horizontal (X)</span>
                    <span className="font-mono text-indigo-300 font-semibold">
                      {visualizerOffsetX > 0 ? `+${visualizerOffsetX}%` : `${visualizerOffsetX}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="-50"
                    max="50"
                    step="1"
                    value={visualizerOffsetX}
                    onChange={(e) => onVisualizerOffsetXChange(parseInt(e.target.value, 10))}
                    className="w-full accent-indigo-400 bg-white/10 rounded-lg h-1.5 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
                    <span>Vertical (Y)</span>
                    <span className="font-mono text-indigo-300 font-semibold">
                      {visualizerOffsetY > 0 ? `+${visualizerOffsetY}%` : `${visualizerOffsetY}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="-50"
                    max="50"
                    step="1"
                    value={visualizerOffsetY}
                    onChange={(e) => onVisualizerOffsetYChange(parseInt(e.target.value, 10))}
                    className="w-full accent-indigo-400 bg-white/10 rounded-lg h-1.5 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-indigo-500/20">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onVisualizerOffsetXChange(0);
                      onVisualizerOffsetYChange(-25);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] text-slate-300 cursor-pointer"
                  >
                    Upper
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onVisualizerOffsetXChange(0);
                      onVisualizerOffsetYChange(0);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] text-slate-300 cursor-pointer"
                  >
                    Center
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onVisualizerOffsetXChange(0);
                      onVisualizerOffsetYChange(25);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] text-slate-300 cursor-pointer"
                  >
                    Lower
                  </button>
                </div>

                {isVideoTheme && (
                  <label className="flex items-center gap-2 cursor-pointer text-[11px] text-slate-300">
                    <input
                      type="checkbox"
                      checked={Boolean(tmConfig.moveWithVisualizerPosition)}
                      onChange={(e) => updateTm({ moveWithVisualizerPosition: e.target.checked })}
                      className="rounded border-white/20 bg-black/40 text-indigo-400 focus:ring-0"
                    />
                    <span>Move Video Tiles Too</span>
                  </label>
                )}
              </div>
            </>
          )}

          {!canMoveAnythingInCurrentTheme && isVideoTheme && (
            <label className="flex items-center gap-2 cursor-pointer text-xs text-indigo-200 pt-1">
              <input
                type="checkbox"
                checked={Boolean(tmConfig.moveWithVisualizerPosition)}
                onChange={(e) => updateTm({ moveWithVisualizerPosition: e.target.checked })}
                className="rounded border-white/20 bg-black/40 text-indigo-400 focus:ring-0"
              />
              <span>Move Video Tiles with X/Y Position</span>
            </label>
          )}
        </div>

      {/* ================================================================== */}
      {/* 4. AUDIO SENSITIVITIES (Hide Beat Sensitivity in No-Input mode)    */}
      {/* ================================================================== */}
      <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-3">
        <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Audio Sensitivities</h4>
        <div>
          <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
            <span>Visual Intensity</span>
            <span className="font-mono text-cyan-300 font-semibold">{intensity.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="2.5"
            step="0.05"
            value={intensity}
            onChange={(e) => onIntensityChange(parseFloat(e.target.value))}
            className="w-full accent-cyan-400 bg-white/10 rounded-lg h-1.5 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
            <span>Bass Sensitivity (Sub-bass &amp; Kicks)</span>
            <span className="font-mono text-cyan-300 font-semibold">{bassSensitivity.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="2.5"
            step="0.05"
            value={bassSensitivity}
            onChange={(e) => onBassSensitivityChange(parseFloat(e.target.value))}
            className="w-full accent-cyan-400 bg-white/10 rounded-lg h-1.5 cursor-pointer"
          />
        </div>

        {/* Beat Sensitivity is only used by real audio analysis (file, mic, device) */}
        {!isNoInput && (
          <div>
            <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
              <span>Beat Pulse Sensitivity</span>
              <span className="font-mono text-cyan-300 font-semibold">{beatSensitivity.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="2.5"
              step="0.05"
              value={beatSensitivity}
              onChange={(e) => onBeatSensitivityChange(parseFloat(e.target.value))}
              className="w-full accent-cyan-400 bg-white/10 rounded-lg h-1.5 cursor-pointer"
            />
          </div>
        )}
      </div>

      {/* ================================================================== */}
      {/* 5. STROBE LIGHT (Kept across all themes; sub-options conditional)  */}
      {/* ================================================================== */}
      <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/30 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <span className="text-sm font-bold text-white flex items-center gap-2">
                Strobe Light
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                    strobeEnabled
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : 'bg-white/10 text-slate-400 border-white/10'
                  }`}
                >
                  {strobeEnabled ? 'ACTIVE' : 'OFF'}
                </span>
              </span>
              <p className="text-[11px] text-slate-300">
                Bass frequency BPM strobe with sensitivity or manual speed meter
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={strobeEnabled}
            aria-label="Toggle Strobe Light"
            onClick={onToggleStrobe}
            className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ml-3 cursor-pointer ${
              strobeEnabled ? 'bg-amber-500' : 'bg-white/20'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                strobeEnabled ? 'translate-x-5.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {strobeEnabled && (
          <div className="pt-3 border-t border-amber-500/20 flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onStrobeModeChange('bass_bpm')}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  strobeMode !== 'speed_meter' && strobeMode !== 'manual_speed'
                    ? 'bg-cyan-950/60 border-cyan-400 text-cyan-200'
                    : 'bg-white/5 border-white/10 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold text-xs text-white">
                  <Activity className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Bass Frequency Strobe</span>
                </div>
                <span className="text-[10px] text-slate-400 block">Syncs with kicks &amp; sub-bass BPM</span>
              </button>

              <button
                type="button"
                onClick={() => onStrobeModeChange('speed_meter')}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  strobeMode === 'speed_meter' || strobeMode === 'manual_speed'
                    ? 'bg-amber-950/60 border-amber-400 text-amber-200'
                    : 'bg-white/5 border-white/10 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold text-xs text-white">
                  <Gauge className="w-3.5 h-3.5 text-amber-400" />
                  <span>Manual Speed Meter</span>
                </div>
                <span className="text-[10px] text-slate-400 block">Configure flash Hz manually</span>
              </button>
            </div>

            {strobeMode !== 'speed_meter' && strobeMode !== 'manual_speed' ? (
              <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/30">
                <div className="flex items-center justify-between text-xs text-white mb-1">
                  <span className="font-semibold text-cyan-300">Strobe Bass Sensitivity</span>
                  <span className="font-mono text-cyan-300 font-bold">
                    {Math.min(90, Math.round(strobeSensitivity * 100))}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="0.90"
                  step="0.01"
                  value={Math.min(0.9, strobeSensitivity)}
                  onChange={(e) => onStrobeSensitivityChange(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 bg-white/10 rounded-lg h-1.5 cursor-pointer"
                />
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-black/40 border border-amber-500/30">
                <div className="flex items-center justify-between text-xs text-white mb-1">
                  <span className="font-semibold text-amber-300">Strobe Speed Meter</span>
                  <span className="font-mono text-amber-300 font-bold">{strobeSpeedHz.toFixed(1)} Hz</span>
                </div>
                <input
                  type="range"
                  min="1.0"
                  max="20.0"
                  step="0.5"
                  value={strobeSpeedHz}
                  onChange={(e) => onStrobeSpeedHzChange(parseFloat(e.target.value))}
                  className="w-full accent-amber-400 bg-white/10 rounded-lg h-1.5 cursor-pointer"
                />
              </div>
            )}

            <div>
              <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
                <span>Strobe Brightness</span>
                <span className="font-mono text-amber-300 font-bold">{Math.round(strobeIntensity * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="1.0"
                step="0.05"
                value={strobeIntensity}
                onChange={(e) => onStrobeIntensityChange(parseFloat(e.target.value))}
                className="w-full accent-amber-400 bg-white/10 rounded-lg h-1.5 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
                <span>Strobe Light Color</span>
                <label className="flex items-center gap-1 text-[11px] text-amber-300 cursor-pointer">
                  <span>Custom</span>
                  <input
                    type="color"
                    value={strobeColor}
                    onChange={(e) => onStrobeColorChange(e.target.value)}
                    className="w-4 h-4 rounded cursor-pointer bg-transparent border-0"
                  />
                </label>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                {STROBE_COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.name}
                    type="button"
                    onClick={() => onStrobeColorChange(swatch.color)}
                    title={swatch.name}
                    className={`flex flex-col items-center gap-1 p-1.5 rounded-lg border cursor-pointer ${
                      strobeColor.toLowerCase() === swatch.color.toLowerCase()
                        ? 'border-amber-400 bg-white/15'
                        : 'border-white/10 bg-white/5'
                    }`}
                  >
                    <div className="w-4 h-4 rounded border border-white/30" style={{ backgroundColor: swatch.color }} />
                    <span className="text-[9px] text-slate-300 truncate w-full text-center">
                      {swatch.name.split(' ')[0]}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
              <input
                type="checkbox"
                checked={reducedFlashMode}
                onChange={onToggleReducedFlashMode}
                className="rounded border-white/20 bg-black/40 text-emerald-500 focus:ring-0"
              />
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Reduced-flash safety mode (Capped at 2Hz)</span>
            </label>
          </div>
        )}
      </div>

      {/* ================================================================== */}
      {/* 6. BEAT & BREATHING RHYTHM                                         */}
      {/* ================================================================== */}
      <div className="p-4 rounded-xl bg-sky-950/20 border border-sky-500/30 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              className="p-1.5 rounded-lg border"
              style={{ backgroundColor: `${activeBeatColor}22`, borderColor: `${activeBeatColor}66`, color: activeBeatColor }}
            >
              <Waves className="w-4 h-4" />
            </div>
            <div>
              <span className="text-sm font-bold text-white flex items-center gap-2">
                Beat &amp; Breathing Rhythm
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-cyan-300">
                  {Math.round(features.bpm || 128)} BPM
                </span>
              </span>
              <p className="text-[11px] text-slate-300">Tempo-synced screen breathing, glow aura &amp; dynamic colors</p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={beatRhythmConfig.enabled}
            aria-label="Toggle Beat & Breathing Rhythm"
            onClick={() => updateBeatRhythm({ enabled: !beatRhythmConfig.enabled })}
            className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ml-3 cursor-pointer ${
              beatRhythmConfig.enabled ? 'bg-cyan-500' : 'bg-white/20'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                beatRhythmConfig.enabled ? 'translate-x-5.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {beatRhythmConfig.enabled && (
          <div className="pt-3 border-t border-sky-500/20 flex flex-col gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'every_beat', label: 'Every Beat (1/1)' },
                  { id: 'every_other_beat', label: 'Half Beat (1/2)' },
                  { id: 'quarter_beat', label: 'Quarter (1/4)' },
                  { id: 'soft_breath', label: 'Soft Breath' },
                ] as { id: BeatCadence; label: string }[]
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => updateBeatRhythm({ cadence: c.id })}
                  className={`p-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                    beatRhythmConfig.cadence === c.id
                      ? 'bg-cyan-950/60 border-cyan-400 text-white'
                      : 'bg-black/40 border-white/10 text-slate-300'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  { id: 'custom', label: 'Fixed Color' },
                  { id: 'cycle', label: 'Auto Color Cycle' },
                  { id: 'random', label: 'Random Colors' },
                ] as { id: BeatColorMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => updateBeatRhythm({ colorMode: m.id })}
                  className={`p-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                    beatRhythmConfig.colorMode === m.id
                      ? 'bg-purple-950/60 border-purple-400 text-white'
                      : 'bg-black/40 border-white/10 text-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {beatRhythmConfig.colorMode === 'custom' && (
              <div className="flex items-center gap-2 flex-wrap p-2.5 rounded-xl bg-black/40 border border-white/10">
                {CLUB_NEON_PALETTE.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => updateBeatRhythm({ customColor: hex })}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                      beatRhythmConfig.customColor === hex ? 'scale-125 border-white' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <input
                  type="color"
                  value={beatRhythmConfig.customColor || '#00f0ff'}
                  onChange={(e) => updateBeatRhythm({ customColor: e.target.value })}
                  className="w-6 h-6 rounded-full bg-transparent border-0 cursor-pointer"
                />
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'breath', label: 'Soft Breath' },
                { id: 'pulse', label: 'Kick Punch' },
                { id: 'glow_aura', label: 'Glow Aura' },
                { id: 'vignette', label: 'Edge Vignette' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => updateBeatRhythm({ style: s.id as any })}
                  className={`p-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                    beatRhythmConfig.style === s.id
                      ? 'bg-cyan-950/60 border-cyan-400 text-white'
                      : 'bg-black/40 border-white/10 text-slate-300'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
                <span>Breathing / Pulse Intensity</span>
                <span className="font-mono text-cyan-300 font-bold">{Math.round(beatRhythmConfig.intensity * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.10"
                max="1.0"
                step="0.05"
                value={beatRhythmConfig.intensity}
                onChange={(e) => updateBeatRhythm({ intensity: parseFloat(e.target.value) })}
                className="w-full accent-cyan-400 bg-white/10 rounded-lg h-1.5 cursor-pointer"
              />
            </div>
          </div>
        )}

        <label className="flex items-center justify-between pt-2 border-t border-white/10 cursor-pointer text-xs text-slate-300">
          <span>Show Glowing BPM HUD Counter</span>
          <input
            type="checkbox"
            checked={beatRhythmConfig.showBpmHud !== false}
            onChange={(e) => updateBeatRhythm({ showBpmHud: e.target.checked })}
            className="rounded border-white/20 bg-black/40 text-cyan-500 focus:ring-0"
          />
        </label>
      </div>

      {/* ================================================================== */}
      {/* 7. SYNCED LYRICS (ONLY shown for Audio File / Built-in Track input) */}
      {/* ================================================================== */}
      {isFileInput && (
        <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                <Type className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sm font-bold text-white flex items-center gap-2">
                  Synced Lyrics
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                      lyricsEnabled
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-white/10 text-slate-400 border-white/10'
                    }`}
                  >
                    {lyricsEnabled ? 'ACTIVE' : 'OFF'}
                  </span>
                </span>
                <p className="text-[11px] text-slate-300">Timed lyric overlays for audio file playback</p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={lyricsEnabled}
              aria-label="Toggle Synced Lyrics"
              onClick={() => onToggleLyricsEnabled(!lyricsEnabled)}
              className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ml-3 cursor-pointer ${
                lyricsEnabled ? 'bg-emerald-500' : 'bg-white/20'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  lyricsEnabled ? 'translate-x-5.5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {lyricsEnabled && (
            <div className="pt-3 border-t border-emerald-500/20 flex flex-col gap-3">
              <input
                type="file"
                ref={lrcFileInputRef}
                accept=".lrc,.txt"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onUploadLrcFile(file);
                    e.target.value = '';
                  }
                }}
                className="hidden"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {/* Online */}
                {(() => {
                  const onlineStatus = lyricSources?.find((s) => s.type === 'online');
                  const isAvail = onlineStatus?.available;
                  const isSelected = lyricSourceChoice === 'online';
                  return (
                    <button
                      type="button"
                      onClick={() => onSelectLyricSourceChoice('online')}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-950/60 border-emerald-400 text-white'
                          : 'bg-white/5 border-white/10 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="flex items-center gap-1 font-bold text-xs text-white">
                          <Globe className="w-3.5 h-3.5 text-cyan-400" />
                          Online (LRCLIB)
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {isAvail ? `${onlineStatus?.count} lines found` : 'Search by track name'}
                      </span>
                    </button>
                  );
                })()}

                {/* Built-in */}
                {(() => {
                  const embeddedStatus = lyricSources?.find((s) => s.type === 'embedded');
                  const isAvail = !!embeddedStatus?.available;
                  const isSelected = lyricSourceChoice === 'embedded';
                  if (!isAvail) return null; // Hide completely if current track has no built-in lyrics!
                  return (
                    <button
                      type="button"
                      onClick={() => onSelectLyricSourceChoice('embedded')}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-950/60 border-emerald-400 text-white'
                          : 'bg-white/5 border-white/10 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="flex items-center gap-1 font-bold text-xs text-white">
                          <FileAudio className="w-3.5 h-3.5 text-purple-400" />
                          Built-in Lyrics
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>
                      <span className="text-[10px] text-slate-400">{embeddedStatus?.count} lines included</span>
                    </button>
                  );
                })()}

                {/* Custom .LRC */}
                {(() => {
                  const lrcStatus = lyricSources?.find((s) => s.type === 'lrc_file');
                  const hasLrc = (lrcStatus?.count ?? 0) > 0;
                  const isSelected = lyricSourceChoice === 'lrc_file';
                  return (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => (hasLrc ? onSelectLyricSourceChoice('lrc_file') : lrcFileInputRef.current?.click())}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          if (hasLrc) onSelectLyricSourceChoice('lrc_file');
                          else lrcFileInputRef.current?.click();
                        }
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected ? 'bg-emerald-950/60 border-emerald-400 text-white' : 'bg-white/5 border-white/10 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="flex items-center gap-1 font-bold text-xs text-white">
                          <FileText className="w-3.5 h-3.5 text-amber-400" />
                          .LRC File
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            lrcFileInputRef.current?.click();
                          }}
                          className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-semibold cursor-pointer"
                        >
                          {hasLrc ? 'Replace' : 'Upload'}
                        </button>
                      </div>
                      <span className="text-[10px] text-slate-400 block truncate">
                        {hasLrc ? `${customLrcFileName || 'lyrics.lrc'} (${lrcStatus?.count} lines)` : 'Load local .lrc file'}
                      </span>
                    </div>
                  );
                })()}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {ALL_LYRIC_FONTS.map((f) => {
                  const isSelected = activeFonts.includes(f.name);
                  return (
                    <button
                      key={f.name}
                      type="button"
                      onClick={() => onToggleFont(f.name)}
                      className={`p-2 rounded-lg border text-left flex items-center justify-between cursor-pointer ${
                        isSelected ? 'bg-cyan-950/50 border-cyan-400 text-white' : 'bg-white/5 border-white/10 text-slate-400'
                      }`}
                    >
                      <span className={`text-xs ${f.sampleClass}`}>{f.name}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <select
                value={selectedLyricEffect}
                onChange={(e) => onSelectLyricEffect(e.target.value)}
                className="w-full py-2 px-3 rounded-lg bg-black/70 border border-white/20 text-xs text-white focus:outline-none focus:border-cyan-400"
              >
                {ALL_LYRIC_EFFECTS.map((eff) => (
                  <option key={eff.id} value={eff.id}>
                    {eff.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* ================================================================== */}
      {/* 8. VISUAL EFFECTS & BACKGROUND (Hide Blur/Trails when invisible)   */}
      {/* ================================================================== */}
      {(showDreamyHaze || showGlobalMotionBlur) && (
        <div className={`grid grid-cols-1 ${showDreamyHaze && showGlobalMotionBlur ? 'sm:grid-cols-2' : ''} gap-3`}>
          {showDreamyHaze && (
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
                <span>Dreamy Haze / Soft Blur</span>
                <span className="font-mono text-cyan-300 font-semibold">{blurAmount}px</span>
              </div>
              <input
                type="range"
                min="0"
                max="16"
                step="1"
                value={blurAmount}
                onChange={(e) => onBlurAmountChange(parseInt(e.target.value, 10))}
                className="w-full accent-cyan-400 bg-white/10 rounded-lg h-1.5 cursor-pointer"
              />
            </div>
          )}

          {showGlobalMotionBlur && (
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
                <span>Motion Trail Persistence</span>
                <span className="font-mono text-cyan-300 font-semibold">{Math.round(motionBlur * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="0.80"
                step="0.05"
                value={motionBlur}
                onChange={(e) => onMotionBlurChange(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 bg-white/10 rounded-lg h-1.5 cursor-pointer"
              />
            </div>
          )}
        </div>
      )}

      <div className="p-4 rounded-xl bg-white/5 border border-white/10">
        <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 mb-3">
          <Palette className="w-4 h-4 text-purple-400" />
          Club Background
        </span>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {CLUB_BACKGROUND_SWATCHES.map((swatch) => (
            <button
              key={swatch.name}
              type="button"
              onClick={() => onSelectBackgroundColor(swatch.color)}
              className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-all cursor-pointer ${
                backgroundColor === swatch.color ? 'border-cyan-400 bg-white/10' : 'border-white/10 bg-white/5'
              }`}
            >
              <div className="w-7 h-7 rounded-lg border border-white/20" style={{ backgroundColor: swatch.color }} />
              <span className="text-[10px] text-slate-300 truncate w-full text-center">{swatch.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ================================================================== */}
      {/* 9. PERFORMANCE / FPS                                               */}
      {/* ================================================================== */}
      <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 flex flex-col gap-2.5">
        <div className="flex items-center gap-2">
          <BatteryCharging className="w-4 h-4 text-emerald-400" />
          <span className="text-sm font-bold text-white">Battery Consumption &amp; FPS</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onFpsLimitChange(30)}
            className={`p-2.5 rounded-xl border text-left cursor-pointer ${
              fpsLimit === 30 ? 'bg-emerald-950/60 border-emerald-400 text-white' : 'bg-white/5 border-white/10 text-slate-300'
            }`}
          >
            <span className="font-bold text-xs block">30 FPS (Battery Saver)</span>
            <span className="text-[10px] text-slate-400">Lowest power draw</span>
          </button>
          <button
            type="button"
            onClick={() => onFpsLimitChange(60)}
            className={`p-2.5 rounded-xl border text-left cursor-pointer ${
              fpsLimit === 60 ? 'bg-emerald-950/60 border-emerald-400 text-white' : 'bg-white/5 border-white/10 text-slate-300'
            }`}
          >
            <span className="font-bold text-xs block">60 FPS (Standard)</span>
            <span className="text-[10px] text-slate-400">Smooth high refresh rate</span>
          </button>
        </div>
      </div>

      {/* ================================================================== */}
      {/* 10. CLUB PRESETS                                                   */}
      {/* ================================================================== */}
      <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-amber-400" />
            <div>
              <h4 className="text-sm font-bold text-white">Club Presets</h4>
              <p className="text-[11px] text-slate-400">Save &amp; load themes, positioning, strobe, and dancer layouts</p>
            </div>
          </div>
          {!isCreatingPreset && (
            <button
              type="button"
              onClick={() => setIsCreatingPreset(true)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-cyan-400" />
              <span>Save Current</span>
            </button>
          )}
        </div>

        {isCreatingPreset && (
          <form onSubmit={handleSavePresetSubmit} className="flex gap-2">
            <input
              type="text"
              autoFocus
              placeholder="Preset name (e.g. Midnight Club)"
              value={newPresetName}
              onChange={(e) => setNewPresetName(e.target.value)}
              className="flex-1 py-2 px-3 rounded-xl bg-black/60 border border-cyan-500/50 text-xs text-white placeholder-slate-500 focus:outline-none"
            />
            <button type="submit" className="py-2 px-4 rounded-xl bg-cyan-500 text-black font-semibold text-xs cursor-pointer">
              Save
            </button>
            <button
              type="button"
              onClick={() => setIsCreatingPreset(false)}
              className="py-2 px-3 rounded-xl bg-white/10 text-slate-300 text-xs cursor-pointer"
            >
              Cancel
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {presets.map((preset) => (
            <div
              key={preset.id}
              role="button"
              tabIndex={0}
              onClick={() => onLoadPreset(preset)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onLoadPreset(preset);
                }
              }}
              className="flex items-center justify-between p-3 rounded-xl bg-black/40 hover:bg-white/10 border border-white/10 cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-4 h-4 rounded border border-white/20 shrink-0" style={{ backgroundColor: preset.backgroundColor }} />
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-white block truncate">{preset.name}</span>
                  <span className="text-[10px] text-slate-400 capitalize">{preset.theme.replace('_', ' ')}</span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => onSetDefaultPreset(preset.id)}
                  className={`p-1 rounded ${preset.isDefault ? 'text-amber-400' : 'text-slate-400 hover:text-amber-300'}`}
                  title={preset.isDefault ? 'Default preset' : 'Make default'}
                >
                  <Star className={`w-3.5 h-3.5 ${preset.isDefault ? 'fill-current' : ''}`} />
                </button>
                {!preset.id.startsWith('builtin-') && (
                  <button
                    type="button"
                    onClick={() => onDeletePreset(preset.id)}
                    className="p-1 rounded text-slate-400 hover:text-rose-400"
                    title="Delete preset"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
