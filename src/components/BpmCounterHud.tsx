import React, { useEffect, useState, useRef } from 'react';
import { MusicFeatures, BeatRhythmConfig } from '../types/visualizer';
import { Activity, Sliders, Waves, Heart, Sparkles } from 'lucide-react';

interface BpmCounterHudProps {
  features: MusicFeatures;
  config: BeatRhythmConfig;
  activeColor: string;
  onOpenControlBar: () => void;
  visible?: boolean;
}

export const BpmCounterHud: React.FC<BpmCounterHudProps> = ({
  features,
  config,
  activeColor,
  onOpenControlBar,
  visible = true,
}) => {
  const bpm = Math.round(features.bpm || 128);
  const [pulseScale, setPulseScale] = useState(1);
  const [currentBeatStep, setCurrentBeatStep] = useState(0);
  const lastBeatRef = useRef(false);

  // Classify musical genre/tempo feel based on BPM
  const getBpmFeel = (bpmVal: number) => {
    if (bpmVal < 90) return 'Downtempo / Chill';
    if (bpmVal < 115) return 'Nu-Disco / Midtempo';
    if (bpmVal < 128) return 'Deep House / Melodic';
    if (bpmVal < 136) return 'Peak-Time Techno';
    if (bpmVal < 145) return 'Hard Techno / Rave';
    if (bpmVal < 160) return 'Psytrance / Hardstyle';
    return 'Drum & Bass / Jungle';
  };

  // Sync beat step sequencer dots and pulse animation
  useEffect(() => {
    if (features.isBeat && !lastBeatRef.current) {
      setCurrentBeatStep((prev) => (prev + 1) % 4);
      setPulseScale(1.15 + (features.bass * 0.15));
      const timeout = setTimeout(() => setPulseScale(1.0), 120);
      return () => clearTimeout(timeout);
    }
    lastBeatRef.current = features.isBeat;
  }, [features.isBeat, features.bass]);

  const cadenceLabel = {
    every_beat: '1/1 BEAT',
    every_other_beat: '1/2 BEAT',
    quarter_beat: '1/4 BEAT',
    soft_breath: 'BREATH',
  }[config.cadence];

  return (
    <button
      type="button"
      onClick={onOpenControlBar}
      className={`fixed top-4 left-1/2 -translate-x-1/2 z-30 transition-all duration-300 cursor-pointer select-none group rounded-2xl ${
        visible ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 -translate-y-4 pointer-events-none'
      }`}
      title="Open Beat & Breathing Rhythm Controls"
    >
      <div
        className="flex items-center gap-3 px-4 py-2 rounded-2xl bg-black/80 hover:bg-black/90 border border-white/20 hover:border-cyan-400/80 backdrop-blur-xl shadow-2xl transition-all group-hover:scale-105"
        style={{
          boxShadow: `0 0 25px ${activeColor}33, inset 0 0 15px ${activeColor}22`,
          borderColor: `${activeColor}66`,
        }}
      >
        {/* Pulsing Rhythm Orb */}
        <div className="relative flex items-center justify-center">
          <div
            className="w-3.5 h-3.5 rounded-full transition-transform duration-100"
            style={{
              backgroundColor: activeColor,
              transform: `scale(${pulseScale})`,
              boxShadow: `0 0 12px ${activeColor}, 0 0 24px ${activeColor}`,
            }}
          />
          {features.isKick && (
            <div
              className="absolute inset-0 rounded-full animate-ping opacity-75"
              style={{ backgroundColor: activeColor }}
            />
          )}
        </div>

        {/* BPM Counter Main Text */}
        <div className="flex flex-col items-start leading-none">
          <div className="flex items-baseline gap-1.5">
            <span
              className="text-2xl font-black font-mono tracking-tight transition-colors duration-200"
              style={{
                color: activeColor,
                textShadow: `0 0 10px ${activeColor}aa, 0 0 20px ${activeColor}55`,
              }}
            >
              {bpm}
            </span>
            <span className="text-[11px] font-bold uppercase tracking-widest text-slate-300">
              BPM
            </span>
          </div>

          <span className="text-[9px] font-medium text-slate-400 truncate max-w-[125px] mt-0.5">
            {getBpmFeel(bpm)}
          </span>
        </div>

        {/* Cadence & Beat Visualizer State Badge */}
        <div className="flex flex-col items-end gap-1 pl-2 border-l border-white/10">
          <div className="flex items-center gap-1.5">
            {config.enabled ? (
              <span
                className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border transition-colors uppercase"
                style={{
                  backgroundColor: `${activeColor}22`,
                  borderColor: `${activeColor}66`,
                  color: activeColor,
                }}
              >
                {config.cadence === 'soft_breath' ? 'BREATHING' : cadenceLabel}
              </span>
            ) : (
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-slate-400">
                OFF
              </span>
            )}

            {/* Quick Open Icon */}
            <div className="p-1 rounded bg-white/10 text-slate-300 group-hover:text-white group-hover:bg-cyan-500/30 transition-colors">
              <Sliders className="w-3 h-3 text-cyan-400" />
            </div>
          </div>

          {/* 4-Step Sequencer LED Beat Dots */}
          <div className="flex items-center gap-1">
            {[0, 1, 2, 3].map((step) => {
              const isActive = currentBeatStep === step;
              return (
                <div
                  key={step}
                  className={`w-1.5 h-1.5 rounded-full transition-all duration-150 ${
                    isActive ? 'scale-125' : 'scale-90 opacity-40'
                  }`}
                  style={{
                    backgroundColor: isActive ? activeColor : '#ffffff',
                    boxShadow: isActive ? `0 0 6px ${activeColor}` : 'none',
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </button>
  );
};
