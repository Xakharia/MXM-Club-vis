import React from 'react';
import { TvPerformanceProfile, VisualThemeType } from '../../types/visualizer';
import { Check, Sparkles, Disc, Flame, Film, Waves, Grid3X3, Sun, ArrowRight, Lock } from 'lucide-react';

interface ThemeTabProps {
  currentTheme: VisualThemeType;
  performanceProfile?: TvPerformanceProfile;
  onSelectTheme: (theme: VisualThemeType) => void;
  onGoToVisualizerSettings: () => void;
}

export interface ThemeMeta {
  id: VisualThemeType;
  name: string;
  badge?: string;
  desc: string;
  icon: React.ReactNode;
}

export const AVAILABLE_THEMES: ThemeMeta[] = [
  {
    id: 'tm_dancers',
    name: 'Video Dancers',
    badge: 'MAIN THEME • VIDEO / GIF',
    desc: '1 to 3 portrait video/GIF tiles featuring club dancers, optional spectrum visualizer bars, and BPM auto-switching.',
    icon: <Film className="w-5 h-5 text-cyan-400" />,
  },
  {
    id: 'ai_theme',
    name: 'AI Visualizer',
    badge: 'AI POWERED',
    desc: 'Describe any visual vision and generate custom sound-reactive geometry, shaders, and color palettes in real time.',
    icon: <Sparkles className="w-5 h-5 text-purple-400 animate-pulse" />,
  },
  {
    id: 'minimal',
    name: 'Minimal Pulse',
    desc: 'Clean linear audio-reactive pulse array, sub-bass ripples, and kick impulse hairlines.',
    icon: <Disc className="w-5 h-5 text-indigo-400" />,
  },
  {
    id: 'strobe',
    name: 'Strobe Flash',
    desc: 'Club strobe room flashing to bass frequency & song BPM with sensitivity control, or manual speed meter with brightness & color.',
    icon: <Flame className="w-5 h-5 text-amber-400" />,
  },
  {
    id: 'cyber',
    name: 'Cyber Rave',
    desc: 'Retro-futuristic 3D wireframe perspective grid with frequency spectrum horizon and sun.',
    icon: <Grid3X3 className="w-5 h-5 text-cyan-300" />,
  },
  {
    id: 'liquid',
    name: 'Liquid Plasma',
    desc: 'Viscous chrome fluid sphere deforming in real-time to sub-bass harmonics and heavy kicks.',
    icon: <Waves className="w-5 h-5 text-sky-400" />,
  },
  {
    id: 'silhouette',
    name: 'Silhouette Club',
    desc: 'High-contrast club silhouettes backlit by shifting atmospheric beam colors and beat strobes.',
    icon: <Sun className="w-5 h-5 text-rose-400" />,
  },
];

export const ThemeTab: React.FC<ThemeTabProps> = ({
  currentTheme,
  performanceProfile = 'high',
  onSelectTheme,
  onGoToVisualizerSettings,
}) => {
  const normalizedTheme = currentTheme === 'video_dancers' ? 'tm_dancers' : currentTheme;
  const activeMeta = AVAILABLE_THEMES.find((t) => t.id === normalizedTheme) || AVAILABLE_THEMES[0];

  const isThemeAllowed = (id: VisualThemeType): boolean => {
    if (performanceProfile === 'high') return true;
    return id === 'tm_dancers';
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Live selection notice */}
      <div className="px-3.5 py-2.5 rounded-xl bg-cyan-950/30 border border-cyan-500/30 flex flex-wrap items-center justify-between gap-2 text-xs text-cyan-200">
        <span>
          Select any theme to switch immediately. Active: <strong className="text-white">{activeMeta.name}</strong>
          {performanceProfile !== 'high' && (
            <span className="ml-2 text-amber-300">
              ({performanceProfile === 'slow' ? 'Slow TV' : 'Standard TV'} profile locks heavy visualizers)
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={onGoToVisualizerSettings}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-[11px] transition-colors shrink-0 cursor-pointer"
        >
          <span>Configure</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      {/* Themes Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {AVAILABLE_THEMES.map((theme) => {
          const isSelected = normalizedTheme === theme.id;
          const allowed = isThemeAllowed(theme.id);
          return (
            <div
              key={theme.id}
              className={`rounded-xl border transition-all flex flex-col justify-between ${
                !allowed
                  ? 'bg-white/[0.02] border-white/10 opacity-55'
                  : isSelected
                    ? 'bg-cyan-950/40 border-cyan-400 shadow-[0_0_25px_rgba(6,182,212,0.25)] ring-1 ring-cyan-400/60'
                    : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'
              }`}
            >
              <button
                type="button"
                disabled={!allowed}
                onClick={() => allowed && onSelectTheme(theme.id)}
                className={`w-full text-left p-4 rounded-xl flex flex-col justify-between flex-1 ${
                  allowed ? 'cursor-pointer' : 'cursor-not-allowed'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2.5">
                      <div className={`p-2 rounded-lg ${isSelected ? 'bg-cyan-500/20' : 'bg-white/10'}`}>
                        {theme.icon}
                      </div>
                      <span className="text-sm font-bold text-white">{theme.name}</span>
                    </div>
                    {!allowed ? (
                      <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : isSelected ? (
                      <div className="w-5 h-5 rounded-full bg-cyan-400 text-black flex items-center justify-center font-bold">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                    ) : (
                      <div className="w-5 h-5 rounded-full border border-white/20" />
                    )}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed mb-2.5">{theme.desc}</p>
                </div>

                <div className="flex items-center justify-between gap-2">
                  {!allowed ? (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950/70 text-amber-300 border border-amber-500/30">
                      Requires High-End Profile
                    </span>
                  ) : theme.badge ? (
                    <span className="text-[10px] font-mono tracking-wider px-2 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-500/30">
                      {theme.badge}
                    </span>
                  ) : (
                    <span />
                  )}
                </div>
              </button>
              {isSelected && allowed && (
                <div className="px-4 pb-3 -mt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={onGoToVisualizerSettings}
                    className="text-[11px] text-cyan-300 hover:text-cyan-200 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <span>Theme Settings</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
