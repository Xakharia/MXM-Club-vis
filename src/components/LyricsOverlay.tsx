import React, { useMemo, useState, useEffect } from 'react';
import { LyricFont, LyricLine } from '../types/visualizer';

export interface LyricsOverlayProps {
  currentLine: LyricLine | null;
  lineIndex: number;
  lineDurationSec?: number;
  activeFonts: LyricFont[];
  selectedEffect?: string;
  isBehindTiles?: boolean;
}

const EFFECTS = [
  'fire',
  'glass',
  'frozen',
  'smoke',
  'glitch',
  'neon',
  'hologram',
  'chrome',
  'electric',
  'perspective',
  'shatter',
  'liquid'
] as const;

export const LyricsOverlay: React.FC<LyricsOverlayProps> = ({
  currentLine,
  lineIndex,
  lineDurationSec = 4.5,
  activeFonts,
  selectedEffect,
  isBehindTiles = false,
}) => {
  const [lineExpired, setLineExpired] = useState(false);

  useEffect(() => {
    if (!currentLine) {
      setLineExpired(true);
      return;
    }
    setLineExpired(false);
    const safeMs = Math.max(800, Math.min(15000, (lineDurationSec || 4.5) * 1000));
    const timer = window.setTimeout(() => {
      setLineExpired(true);
    }, safeMs);
    return () => clearTimeout(timer);
  }, [currentLine?.text, currentLine?.time, lineIndex, lineDurationSec]);

  if (!currentLine) return null;

  // Derive pseudo-random effect, font, and position per line index
  const effect = useMemo(() => {
    if (selectedEffect && selectedEffect !== 'random') {
      return selectedEffect;
    }
    return EFFECTS[lineIndex % EFFECTS.length];
  }, [lineIndex, selectedEffect]);

  const font = useMemo(() => {
    const fonts = activeFonts.length > 0 ? activeFonts : ['Syne', 'Orbitron', 'Oswald'];
    return fonts[lineIndex % fonts.length];
  }, [lineIndex, activeFonts]);

  // Position presets: varied across screen
  const positionClass = useMemo(() => {
    const pos = [
      'top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center',
      'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center',
      'bottom-1/4 left-1/2 -translate-x-1/2 translate-y-1/2 text-center',
      'top-1/3 left-1/4 -translate-x-1/4 text-left',
      'bottom-1/3 right-1/4 translate-x-1/4 text-right',
    ];
    return pos[lineIndex % pos.length];
  }, [lineIndex]);

  // Map font name to CSS class
  const getFontFamily = (f: string) => {
    switch (f) {
      case 'Syne': return 'font-display';
      case 'JetBrains Mono': return 'font-mono';
      case 'Outfit': return 'font-sans';
      case 'Oswald': return 'font-condensed tracking-wide';
      case 'Orbitron': return 'font-cyber tracking-widest';
      case 'Cinzel': return 'font-serif tracking-wider';
      default: return 'font-display';
    }
  };

  // Render specific style classes per effect
  const renderEffectStyle = () => {
    switch (effect) {
      case 'fire':
        return 'fire-effect text-3xl sm:text-5xl md:text-6xl font-black uppercase tracking-wider drop-shadow-[0_0_25px_rgba(255,80,0,0.9)]';
      
      case 'glass':
        return 'text-2xl sm:text-4xl md:text-5xl font-semibold tracking-wide text-white/95 px-6 py-3 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/30 shadow-[0_8px_32px_0_rgba(255,255,255,0.15)]';
      
      case 'frozen':
        return 'text-3xl sm:text-5xl md:text-6xl font-bold uppercase tracking-wider text-cyan-100 drop-shadow-[0_0_18px_#38bdf8] border-b-2 border-cyan-400/40 pb-1';
      
      case 'smoke':
        return 'text-3xl sm:text-5xl md:text-6xl font-light tracking-widest text-slate-200/80 blur-[0.4px] hover:blur-0 transition-all duration-700 drop-shadow-[0_0_35px_rgba(255,255,255,0.4)]';
      
      case 'glitch':
        return 'animate-glitch text-3xl sm:text-5xl md:text-6xl font-black tracking-tight uppercase text-white';
      
      case 'neon':
        return 'neon-effect text-3xl sm:text-5xl md:text-6xl font-bold uppercase tracking-widest text-pink-50';
      
      case 'hologram':
        return 'text-2xl sm:text-4xl md:text-5xl font-mono uppercase tracking-widest text-cyan-300 opacity-90 drop-shadow-[0_0_12px_#06b6d4] bg-cyan-950/30 px-5 py-2 rounded border border-cyan-500/40';
      
      case 'chrome':
        return 'chrome-text text-3xl sm:text-6xl font-black uppercase tracking-tight drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]';
      
      case 'electric':
        return 'electric-effect text-3xl sm:text-5xl md:text-6xl font-black uppercase tracking-wider text-sky-100';
      
      case 'perspective':
        return 'text-3xl sm:text-6xl md:text-7xl font-black uppercase tracking-tighter text-amber-400 drop-shadow-[0_15px_20px_rgba(0,0,0,0.9)] transform -rotate-2 scale-105';
      
      case 'shatter':
        return 'text-3xl sm:text-5xl md:text-6xl font-black uppercase tracking-widest text-rose-400 drop-shadow-[4px_4px_0px_#9f1239] skew-x-[-8deg]';
      
      case 'liquid':
        return 'text-3xl sm:text-5xl md:text-6xl font-semibold tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-teal-200 via-sky-400 to-indigo-400 drop-shadow-[0_0_20px_rgba(45,212,191,0.6)] animate-pulse';
      
      default:
        return 'text-3xl sm:text-5xl font-bold text-white drop-shadow-md';
    }
  };

  // Calculate deterministic random 3D perspective per line for an immersive cinematic visual
  const perspectiveStyle = useMemo(() => {
    const seed = lineIndex * 41 + (currentLine.text.length * 17);
    const rotX = (((seed * 7) % 25) - 12);  // -12deg to +12deg tilt
    const rotY = (((seed * 11) % 31) - 15); // -15deg to +15deg turn
    const rotZ = (((seed * 13) % 9) - 4);   // -4deg to +4deg roll
    const originX = 35 + ((seed * 5) % 31); // 35% to 65%
    const originY = 40 + ((seed * 3) % 25); // 40% to 65%
    const transZ = ((seed * 2) % 25);       // 0px to 25px pop

    return {
      perspective: '850px',
      transformStyle: 'preserve-3d' as const,
      transform: `perspective(850px) rotateX(${rotX}deg) rotateY(${rotY}deg) rotateZ(${rotZ}deg) translateZ(${transZ}px)`,
      transformOrigin: `${originX}% ${originY}%`,
    };
  }, [lineIndex, currentLine.text]);

  return (
    <div
      className={`absolute ${positionClass} max-w-[85vw] pointer-events-none select-none transition-all duration-700 ${
        isBehindTiles ? 'z-5' : 'z-20'
      } ${lineExpired ? 'opacity-0 scale-95' : 'opacity-100 scale-100'}`}
      style={{ perspective: '900px' }}
    >
      {/* 3D Perspective Container with Random Angle */}
      <div 
        key={`${lineIndex}-${currentLine.time}`}
        style={perspectiveStyle}
        className="transition-transform duration-700 ease-out"
      >
        {/* Soft, Slow Continuous Motion Layer while being shown */}
        <div className="animate-lyric-motion">
          <div
            className={`${getFontFamily(font)} ${renderEffectStyle()} transition-all duration-500 transform animate-in fade-in zoom-in-95 duration-500`}
          >
            {currentLine.text}
          </div>
        </div>
      </div>
    </div>
  );
};

