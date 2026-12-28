import React, { useState, useEffect } from 'react';
import { TrackMetadata, MusicFeatures } from '../types/visualizer';
import { Mic, Radio, Disc3, Sparkles } from 'lucide-react';

interface NowPlayingOverlayProps {
  track: TrackMetadata;
  features: MusicFeatures;
  bpm: number;
  userInteracting: boolean;
}

export const NowPlayingOverlay: React.FC<NowPlayingOverlayProps> = ({
  track,
  features,
  bpm,
  userInteracting,
}) => {
  const [visible, setVisible] = useState<boolean>(true);

  // Show for 3s after song change, then fade smoothly
  useEffect(() => {
    setVisible(true);
    const timer = setTimeout(() => {
      setVisible(false);
    }, 3000);

    return () => clearTimeout(timer);
  }, [track.id, track.title]);

  const isMic = track.sourceType === 'mic';
  const isDevice = track.sourceType === 'device';
  const isNoInput = track.sourceType === 'none';

  // Always show if user is actively interacting with controls or hovering
  const isShown = visible || userInteracting;

  return (
    <div
      className={`fixed top-4 left-4 z-30 transition-opacity duration-1000 ${
        isShown ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-black/60 border border-white/10 backdrop-blur-md shadow-2xl">
        {/* Source Icon / Pulsing Mic */}
        <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-white/5 border border-white/10 text-white/90">
          {isMic ? (
            <div className="relative">
              <Mic
                className="w-4 h-4 text-rose-400 transition-transform"
                style={{ transform: `scale(${1 + features.energy * 0.4})` }}
              />
              <span
                className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-500 animate-ping"
                style={{ animationDuration: '1.2s' }}
              />
            </div>
          ) : isDevice ? (
            <Radio className="w-4 h-4 text-cyan-400" />
          ) : isNoInput ? (
            <Sparkles
              className="w-4 h-4 text-emerald-400 transition-transform"
              style={{ transform: `scale(${1 + features.beatPulse * 0.35})` }}
            />
          ) : (
            <Disc3
              className="w-4 h-4 text-indigo-400 animate-spin"
              style={{ animationDuration: '4s' }}
            />
          )}
        </div>

        {/* Track info */}
        <div className="flex flex-col min-w-0 pr-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold tracking-wide text-white truncate max-w-[200px] sm:max-w-[280px]">
              {track.title}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="truncate max-w-[150px]">{track.artist}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-cyan-300 tabular-nums">
              {bpm > 0 ? `${bpm} BPM` : 'DETECTING'}
            </span>
          </div>
        </div>

        {/* Live Audio Level indicator (especially for mic / device) */}
        <div className="flex items-end gap-0.5 h-4 px-1 py-0.5">
          <div
            className="w-1 bg-cyan-400 rounded-full transition-all duration-75"
            style={{ height: `${Math.max(15, features.bass * 100)}%` }}
          />
          <div
            className="w-1 bg-indigo-400 rounded-full transition-all duration-75"
            style={{ height: `${Math.max(15, features.mid * 100)}%` }}
          />
          <div
            className="w-1 bg-pink-400 rounded-full transition-all duration-75"
            style={{ height: `${Math.max(15, features.high * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
};
