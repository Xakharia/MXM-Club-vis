import React from 'react';
import { Play, Pause, SkipBack, SkipForward, Sliders, Radio, Mic, FileAudio, Sparkles } from 'lucide-react';
import { AudioSourceType } from '../types/visualizer';

interface TransportBarProps {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  sourceType: AudioSourceType;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onOpenSourceModal: () => void;
  onOpenControlsModal: () => void;
  visible: boolean;
}

export const TransportBar: React.FC<TransportBarProps> = ({
  isPlaying,
  currentTime,
  duration,
  sourceType,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onOpenSourceModal,
  onOpenControlsModal,
  visible,
}) => {
  const formatTime = (secs: number) => {
    if (!secs || isNaN(secs) || secs < 0) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const isLiveStream = sourceType === 'mic' || sourceType === 'device';
  const isNoInput = sourceType === 'none';

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`fixed bottom-4 left-1/2 -translate-x-1/2 w-[92vw] max-w-2xl z-30 transition-all duration-300 ${
        visible ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-6 pointer-events-none'
      }`}
    >
      <div className="flex flex-col gap-2 p-3 sm:px-5 sm:py-3.5 rounded-2xl bg-black/75 border border-white/15 backdrop-blur-xl shadow-2xl">
        {/* Scrubber / Seek Bar or Live/Auto Banner */}
        {isNoInput ? (
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${isPlaying ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-500'}`} />
              <span className="font-mono text-emerald-300">NO INPUT • RANDOM VISUALIZER</span>
            </div>
            <span className="font-mono text-slate-400">AUTONOMOUS BEATS</span>
          </div>
        ) : !isLiveStream ? (
          <div className="flex items-center gap-3 w-full">
            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
              {formatTime(currentTime)}
            </span>
            <div
              className="relative flex-1 h-2 bg-white/10 hover:bg-white/20 rounded-full cursor-pointer transition-colors group"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const pos = (e.clientX - rect.left) / rect.width;
                onSeek(pos * duration);
              }}
            >
              <div
                className="absolute top-0 left-0 h-full bg-cyan-400 rounded-full group-hover:bg-cyan-300 transition-all"
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-white rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ left: `calc(${progress}% - 7px)` }}
              />
            </div>
            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
              {formatTime(duration)}
            </span>
          </div>
        ) : (
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              <span className="font-mono text-white/90">
                {sourceType === 'device' ? 'SYSTEM SOUND MONITORING' : 'LIVE MICROPHONE'}
              </span>
            </div>
            <span className="font-mono text-slate-400">INPUT MONITORING</span>
          </div>
        )}

        {/* Buttons Row */}
        <div className="flex items-center justify-between mt-1">
          {/* Audio Source Selector Button */}
          <button
            onClick={onOpenSourceModal}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            {sourceType === 'mic' ? (
              <Mic className="w-3.5 h-3.5 text-rose-400" />
            ) : sourceType === 'device' ? (
              <Radio className="w-3.5 h-3.5 text-cyan-400" />
            ) : sourceType === 'none' ? (
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <FileAudio className="w-3.5 h-3.5 text-indigo-400" />
            )}
            <span>
              {sourceType === 'none'
                ? 'No Input'
                : sourceType === 'device'
                  ? 'System Audio'
                  : sourceType === 'mic'
                    ? 'Mic'
                    : 'File'}
            </span>
          </button>

          {/* Core Transport Controls */}
          <div className="flex items-center gap-2 sm:gap-4">
            <button
              onClick={onPrev}
              disabled={isLiveStream || isNoInput}
              title="Previous Track"
              className={`p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors ${
                isLiveStream || isNoInput ? 'opacity-30 cursor-not-allowed' : ''
              }`}
            >
              <SkipBack className="w-5 h-5" />
            </button>

            <button
              onClick={onTogglePlay}
              title={isPlaying ? 'Pause' : 'Play'}
              className="p-3 rounded-full bg-white text-black hover:bg-cyan-300 hover:scale-105 active:scale-95 transition-all shadow-lg cursor-pointer"
            >
              {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>

            <button
              onClick={onNext}
              disabled={isLiveStream || isNoInput}
              title="Next Track"
              className={`p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors ${
                isLiveStream || isNoInput ? 'opacity-30 cursor-not-allowed' : ''
              }`}
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Controls Menu Trigger */}
          <button
            onClick={onOpenControlsModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-300 hover:text-white transition-colors"
          >
            <Sliders className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </div>
    </div>
  );
};
