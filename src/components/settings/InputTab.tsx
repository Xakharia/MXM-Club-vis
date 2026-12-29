import React, { useRef } from 'react';
import { Mic, Radio, Check, Upload, AlertCircle, Sparkles, ArrowRight } from 'lucide-react';
import { AudioSourceType } from '../../types/visualizer';

interface InputTabProps {
  currentSource: AudioSourceType;
  sourceStatus: string;
  savedSource?: AudioSourceType;
  onSelectNoInput: () => void;
  onSelectMic: () => void;
  onSelectDevice: () => void;
  onUploadFile: (file: File) => void;
  onGoToThemeTab?: () => void;
}

export const InputTab: React.FC<InputTabProps> = ({
  currentSource,
  sourceStatus,
  savedSource = 'file',
  onSelectNoInput,
  onSelectMic,
  onSelectDevice,
  onUploadFile,
  onGoToThemeTab,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isMobile =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

  return (
    <div className="flex flex-col gap-3">
      {/* Status banner */}
      <div className="px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 truncate">
          <span className="text-slate-400">Active Input:</span>
          <span className="font-mono text-cyan-300 font-medium truncate">{sourceStatus}</span>
        </div>
        <span className="shrink-0 px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 text-[10px] font-mono border border-cyan-500/20">
          Auto-Saves Choice
        </span>
      </div>

      {/* 1. No Input (Random Music Visualizer) */}
      <button
        type="button"
        onClick={onSelectNoInput}
        className={`w-full text-left p-4 rounded-xl border cursor-pointer transition-all ${
          currentSource === 'none'
            ? 'bg-emerald-950/30 border-emerald-500/60 shadow-[0_0_20px_rgba(16,185,129,0.18)]'
            : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`p-2.5 rounded-xl shrink-0 ${
                currentSource === 'none' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/10 text-slate-300'
              }`}
            >
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-semibold text-white">No Input (Random Music Visualizer)</h4>
                {savedSource === 'none' && (
                  <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono border border-emerald-500/30">
                    Default Saved
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Autonomous random beats, bass drops & breakdowns with no mic or sound input required
              </p>
            </div>
          </div>
          {currentSource === 'none' && <Check className="w-5 h-5 text-emerald-400 shrink-0" />}
        </div>
      </button>

      {/* 2. Microphone Input */}
      <button
        type="button"
        onClick={onSelectMic}
        className={`w-full text-left p-4 rounded-xl border cursor-pointer transition-all ${
          currentSource === 'mic'
            ? 'bg-rose-950/20 border-rose-500/50 shadow-[0_0_20px_rgba(244,63,94,0.15)]'
            : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`p-2.5 rounded-xl shrink-0 ${
                currentSource === 'mic' ? 'bg-rose-500/20 text-rose-400' : 'bg-white/10 text-slate-300'
              }`}
            >
              <Mic className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-semibold text-white">Microphone Input</h4>
                {savedSource === 'mic' && (
                  <span className="px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300 text-[10px] font-mono border border-rose-500/30">
                    Default Saved
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Listens to external club speakers or ambient sound (muted output)
              </p>
            </div>
          </div>
          {currentSource === 'mic' && <Check className="w-5 h-5 text-rose-400 shrink-0" />}
        </div>
      </button>

      {/* 3. System Sound Monitoring (Device / System Audio) */}
      <div
        className={`p-4 rounded-xl border transition-all ${
          currentSource === 'device'
            ? 'bg-cyan-950/30 border-cyan-500/60 shadow-[0_0_20px_rgba(6,182,212,0.18)]'
            : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'
        }`}
      >
        <button
          type="button"
          className="w-full text-left flex items-center justify-between gap-3 cursor-pointer rounded-lg"
          onClick={onSelectDevice}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`p-2.5 rounded-xl shrink-0 ${
                currentSource === 'device' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-white/10 text-slate-300'
              }`}
            >
              <Radio className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-semibold text-white">
                  {isMobile ? 'System Sound Monitoring (Speaker Sensor)' : 'System Sound Monitoring (Device Audio)'}
                </h4>
                {savedSource === 'device' && (
                  <span className="px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-mono border border-cyan-500/30">
                    Default Saved
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                {isMobile
                  ? 'Monitors audio from Spotify, YouTube, or your phone speakers in real-time'
                  : 'Monitors system audio from Spotify, YouTube, or browser tabs'}
              </p>
            </div>
          </div>
          {currentSource === 'device' && <Check className="w-5 h-5 text-cyan-400 shrink-0" />}
        </button>

        <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-col gap-1 text-[11px] text-slate-400">
          {isMobile ? (
            <>
              <span className="text-cyan-300 font-medium">Mobile High-Fidelity Sound Monitoring:</span>
              <span>
                Android browsers cannot intercept internal app streams due to OS sandboxing. This mode activates raw
                unfiltered speaker audio monitoring.
              </span>
            </>
          ) : (
            <>
              <span className="text-cyan-300 font-medium">How to monitor system audio on Desktop:</span>
              <span>1. Click above to open the browser share dialog.</span>
              <span>
                2. Select a <strong>Tab</strong> (like Spotify/YouTube) or <strong>Entire Screen</strong>.
              </span>
              <span>
                3. Ensure <strong className="text-white">&quot;Also share audio&quot;</strong> is checked.
              </span>
            </>
          )}
        </div>
      </div>

      {/* 4. Local Audio File */}
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
          currentSource === 'file'
            ? 'bg-indigo-950/20 border-indigo-500/50 shadow-[0_0_20px_rgba(99,102,241,0.15)]'
            : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`p-2.5 rounded-xl shrink-0 ${
                currentSource === 'file' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-white/10 text-slate-300'
              }`}
            >
              <Upload className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-semibold text-white">Audio File / Built-in Tracks</h4>
                {savedSource === 'file' && (
                  <span className="px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 text-[10px] font-mono border border-indigo-500/30">
                    Default Saved
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Click to upload MP3, WAV, FLAC, or OGG from your device (enables Synced Lyrics)
              </p>
            </div>
          </div>
          {currentSource === 'file' && <Check className="w-5 h-5 text-indigo-400 shrink-0" />}
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.flac,.ogg,.m4a"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onUploadFile(file);
                e.target.value = '';
              }
            }}
          />
        </div>
      </button>

      {/* Footer info & Next Tab Shortcut */}
      <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-400">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
            <AlertCircle className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>Your input selection is automatically saved for your next session.</span>
          </div>
          <span className="text-[11px] text-slate-400">
            Connected to system notification shade & lock screen media controls.
          </span>
        </div>

        {onGoToThemeTab && (
          <button
            type="button"
            onClick={onGoToThemeTab}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-colors shrink-0 cursor-pointer"
          >
            <span>Next: Theme</span>
            <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
          </button>
        )}
      </div>
    </div>
  );
};
