export type TvPerformanceProfile = 'slow' | 'standard' | 'high';

export type VisualThemeType = 
  | 'video_dancers'
  | 'ai_theme'
  | 'minimal'
  | 'strobe'
  | 'cyber'
  | 'liquid'
  | 'silhouette'
  | 'dancer'
  | 'duo'
  | 'tm_dancers'; // backward-compatible alias for video_dancers

export type AIThemeGeometry = 
  | 'tunnel' 
  | 'particles_orbit' 
  | 'waveform_mesh' 
  | 'mandala_fractal' 
  | 'matrix_cascade' 
  | 'aurora_waves' 
  | 'plasma_blobs' 
  | 'equalizer_pillars' 
  | 'sound_rings';

export interface AIThemeConfig {
  id: string;
  name: string;
  prompt: string;
  description: string;
  backgroundColor: string;
  palette: string[]; // 5 vibrant hex colors
  geometry: AIThemeGeometry;
  particleShape: 'circle' | 'diamond' | 'star' | 'laser_line' | 'glyph';
  elementCount: number;
  speed: number;
  trailPersistence: number;
  glowIntensity: number;
  symmetry: number; // 1 to 12
  bassReaction: 'expand' | 'rotate_fast' | 'shockwave' | 'color_shift' | 'jitter' | 'bounce';
  beatReaction: 'flash' | 'pulse_particles' | 'invert' | 'spawn_burst' | 'orbit_snap';
  kickReaction: 'camera_shake' | 'heavy_ripple' | 'strobe_glow' | 'zoom_punch';
  trebleReaction: 'sparkle' | 'line_jitter' | 'frequency_ribbons' | 'shimmer';
  blendMode: 'lighter' | 'screen' | 'source-over';
  wireframe: boolean;
  lineThickness: number;
  audioScale: number;
  createdAt: number;
  isLiked?: boolean;
}

// 2 Strobe Light Options:
// 1. 'bass_bpm' / 'bpm' = strobe with the song BPM / bass frequency (with dedicated strobe sensitivity)
// 2. 'manual_speed' / 'speed_meter' = strobe light speed change manually with brightness and color control
export type StrobeTriggerMode = 'bass_bpm' | 'manual_speed' | 'bpm' | 'speed_meter' | 'bass';

export type AudioSourceType = 'file' | 'mic' | 'device' | 'none';

export interface MusicFeatures {
  bass: number;          // 0 to 1 normalized
  mid: number;           // 0 to 1 normalized
  high: number;          // 0 to 1 normalized
  energy: number;        // 0 to 1 overall
  rawBass: number;
  rawMid: number;
  rawHigh: number;
  isBeat: boolean;
  beatPulse: number;     // 1.0 down to 0 decaying pulse
  isKick: boolean;
  kickPulse: number;     // 1.0 down to 0 decaying kick
  beatCount: number;
  bpm: number;
  isQuiet: boolean;
  frequencyData: Uint8Array;
  timeDomainData: Uint8Array;
}

export type DanceGenre = 'auto' | 'electronic' | 'hiphop' | 'rock';

export interface AIDancerProfile {
  id: string;
  name: string;
  genre: 'electronic' | 'hiphop' | 'rock';
  colorScheme: [string, string, string];
  energyBias: number;
  headbangIntensity: number;
  bounceSpeed: number;
  createdAt: number;
  liked: boolean;
  activeMove?: string;
}

export interface Preset {
  id: string;
  name: string;
  theme: VisualThemeType;
  backgroundColor: string;
  intensity: number;
  bassSensitivity: number;
  beatSensitivity: number;
  strobeEnabled: boolean;
  strobeIntensity: number;
  strobeSensitivity?: number; // 0.05 to 0.90 (max 90%, default 75%) bass strobe sensitivity
  strobeColor?: string;
  strobeMode?: StrobeTriggerMode;
  strobeSpeedHz?: number; // 1 to 24 Hz
  reducedFlashMode: boolean;
  blurAmount?: number; // 0 to 20px
  motionBlur?: number; // 0.0 to 0.9 (temporal trail blending)
  fpsLimit?: 30 | 60;  // Frame rate limit for battery optimization (30 FPS default)
  offsetX?: number;    // Horizontal visualizer offset percentage (-50 to 50)
  offsetY?: number;    // Vertical visualizer offset percentage (-50 to 50)
  tmDancers: TMDancersConfig;
  aiTheme?: AIThemeConfig;
  isDefault?: boolean;
}

export type SwitchTriggerMode = 'beats' | 'timer' | 'song_change' | 'off' | 'manual';
export type ZoomTarget = 'upper' | 'lower' | 'none';

export type VideoPlayMode = 'loop' | 'random';
export type VideoChangeInterval = 15 | 30 | 45 | 60 | 'bpm_change';

export interface TMDancersConfig {
  tileCount: 1 | 2 | 3;
  fitMode: 'fit' | 'fill';
  playMode: VideoPlayMode;   // 'loop' = continuously loop, 'random' = randomly change after interval
  changeInterval: VideoChangeInterval; // 15 | 30 | 45 | 60 | 'bpm_change'
  switchMode?: SwitchTriggerMode;
  switchBeats?: number;      // e.g. every 16 beats
  switchSeconds?: number;    // e.g. every 10 seconds
  shuffle?: boolean;
  stagger?: boolean;
  zoomMode?: SwitchTriggerMode;
  zoomBeats?: number;
  zoomSeconds?: number;
  zoomSync?: 'synced' | 'random';
  activeClipIds?: string[]; // IDs of clips currently enabled/selected for rotation
  assignedClipIds?: [string, string, string]; // Fixed or currently assigned clips for Tile 1, 2, 3
  showVisualizerBars?: boolean; // Whether audio visualizer EQ bars are displayed on background canvas behind dancers
  visualizerBarsStyle?: 'spectrum' | 'mirrored' | 'waveform' | 'glow_pillars'; // EQ bars style
  visualizerBarsMotionBlur?: boolean; // Motion blur for background music visualizer
  visualizerBarsMotionBlurAmount?: number; // 0.0 to 1.0 motion blur trail intensity (default 0.65)
  visualizerBarsLayer?: 'behind' | 'front'; // 'behind' = canvas behind videos, 'front' = overlay in front of videos
  moveWithVisualizerPosition?: boolean; // Whether Video Dancers tiles also shift with X/Y visualizer positioning
}

export interface LyricLine {
  time: number; // in seconds
  text: string;
}

export type LyricEffect = 
  | 'fire'
  | 'glass'
  | 'frozen'
  | 'smoke'
  | 'glitch'
  | 'neon'
  | 'hologram'
  | 'chrome'
  | 'electric'
  | 'perspective'
  | 'shatter'
  | 'liquid';

export type LyricFont = 
  | 'Syne' 
  | 'JetBrains Mono' 
  | 'Outfit' 
  | 'Oswald' 
  | 'Orbitron' 
  | 'Cinzel';

export type LyricSourceType = 'online' | 'embedded' | 'lrc_file';

export interface LyricSourceStatus {
  type: LyricSourceType;
  label: string;
  available: boolean;
  count: number;
  description: string;
  fileName?: string;
}

export interface TrackMetadata {
  id: string;
  title: string;
  artist: string;
  duration: number;
  sourceType: AudioSourceType;
  genre?: string;
  bpm?: number;
  albumArt?: string;
  lyrics?: LyricLine[];
}

export interface DancerClip {
  id: string;
  name: string;
  url: string;
  type: 'video' | 'gif';
  posterUrl?: string;
  enabled?: boolean;
  isUser?: boolean;
  fileSize?: number;
}

export type BeatCadence = 'every_beat' | 'every_other_beat' | 'quarter_beat' | 'soft_breath';

export type BeatColorMode = 'custom' | 'cycle' | 'random';

export interface BeatRhythmConfig {
  enabled: boolean;
  cadence: BeatCadence; // 'every_beat' (1/1) | 'every_other_beat' (1/2) | 'quarter_beat' (1/4) | 'soft_breath'
  colorMode: BeatColorMode; // 'custom' | 'cycle' | 'random'
  customColor: string; // hex color e.g. '#00f0ff'
  intensity: number; // 0.0 to 1.0 (breathing / pulse depth)
  style: 'breath' | 'pulse' | 'glow_aura' | 'vignette'; // breathing motion style
  showBpmHud: boolean; // whether glowing BPM counter HUD is visible
}

export const DEFAULT_BEAT_RHYTHM_CONFIG: BeatRhythmConfig = {
  enabled: true,
  cadence: 'every_beat',
  colorMode: 'cycle',
  customColor: '#00f0ff',
  intensity: 0.65,
  style: 'breath',
  showBpmHud: true,
};
