import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Gauge,
  Tv,
  Smartphone,
  Wifi,
  WifiOff,
  Check,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Film,
  Activity,
  Zap,
  RefreshCw,
} from 'lucide-react';
import { TvPerformanceProfile } from '../types/visualizer';
import { generateQRMatrix } from '../utils/qrCode';
import {
  RemotePresence,
  RemoteTransportMode,
  buildPhoneRemoteLink,
} from '../services/remoteControlService';
import {
  focusFirstInContainer,
  handleSpatialDpadKeyDown,
  isBackKey,
} from '../utils/tvRemoteNav';

interface TVStartupWizardProps {
  isOpen: boolean;
  initialProfile: TvPerformanceProfile;
  pairingCode: string;
  remoteBaseUrl: string;
  remoteTransportMode: RemoteTransportMode;
  remoteStatus: 'connected' | 'reconnecting' | 'error' | 'idle';
  remotePresence: RemotePresence;
  remoteError?: string;
  onSelectProfile: (profile: TvPerformanceProfile) => void;
  onRegenerateCode: () => void;
  onFinish: () => void;
}

const PROFILE_OPTIONS: Array<{
  id: TvPerformanceProfile;
  title: string;
  badge: string;
  bullets: string[];
  accent: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'slow',
    title: 'Slow TV',
    badge: 'SMOOTHEST',
    bullets: ['2 videos at a time', 'No video zoom', 'No music visualizer'],
    accent: 'emerald',
    icon: <Film className="w-6 h-6" />,
  },
  {
    id: 'standard',
    title: 'Standard TV',
    badge: 'RECOMMENDED',
    bullets: ['2 videos at a time', 'Simple bars & waveform graph', 'No heavy visualizers'],
    accent: 'cyan',
    icon: <Activity className="w-6 h-6" />,
  },
  {
    id: 'high',
    title: 'High-End',
    badge: 'FULL PHONE MODE',
    bullets: ['Up to 3 videos + zoom', 'All visualizers & effects', '30 or 60 FPS'],
    accent: 'purple',
    icon: <Sparkles className="w-6 h-6" />,
  },
];

export const TVStartupWizard: React.FC<TVStartupWizardProps> = ({
  isOpen,
  initialProfile,
  pairingCode,
  remoteBaseUrl,
  remoteTransportMode,
  remoteStatus,
  remotePresence,
  remoteError,
  onSelectProfile,
  onRegenerateCode,
  onFinish,
}) => {
  const [step, setStep] = useState<'profile' | 'phone'>('profile');
  const [selectedProfile, setSelectedProfile] = useState<TvPerformanceProfile>(initialProfile);
  const [showQrPanel, setShowQrPanel] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setStep('profile');
      setShowQrPanel(false);
      setSelectedProfile(initialProfile);
    }
  }, [isOpen, initialProfile]);

  useEffect(() => {
    if (!isOpen) return;
    const t = window.setTimeout(() => {
      focusFirstInContainer(containerRef.current);
    }, 60);
    return () => clearTimeout(t);
  }, [isOpen, step, showQrPanel]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isBackKey(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        if (step === 'phone' && showQrPanel) {
          setShowQrPanel(false);
        } else if (step === 'phone') {
          setStep('profile');
        } else {
          onFinish();
        }
        return;
      }
      if (handleSpatialDpadKeyDown(e, containerRef.current)) {
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, step, showQrPanel, onFinish]);

  const remoteUrl = useMemo(() => {
    if (!pairingCode || !remoteBaseUrl) return '';
    return buildPhoneRemoteLink(pairingCode, remoteBaseUrl);
  }, [pairingCode, remoteBaseUrl]);

  const qrMatrix = useMemo(() => {
    if (!remoteUrl) return null;
    try {
      return generateQRMatrix(remoteUrl);
    } catch {
      return null;
    }
  }, [remoteUrl]);

  if (!isOpen) return null;

  const quietZone = 4;
  const qrSize = qrMatrix ? qrMatrix.length + quietZone * 2 : 0;

  const handleChooseProfile = (profile: TvPerformanceProfile) => {
    setSelectedProfile(profile);
    onSelectProfile(profile);
    setStep('phone');
  };

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="TV Startup Setup"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-8 bg-black/95 backdrop-blur-xl overflow-y-auto"
    >
      <div className="w-full max-w-4xl p-6 sm:p-8 rounded-3xl bg-zinc-950 border border-cyan-500/30 shadow-2xl flex flex-col gap-6 my-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-300">
              <Tv className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-wide">
                {step === 'profile' ? 'Choose TV Performance Profile' : 'Connect Phone Remote?'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Use D-pad Arrows to move · OK to select · Back to return
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono">
            <span
              className={`px-3 py-1 rounded-lg border ${
                step === 'profile'
                  ? 'bg-cyan-500 text-black border-cyan-400 font-bold'
                  : 'bg-white/5 text-slate-400 border-white/10'
              }`}
            >
              1. Performance
            </span>
            <span
              className={`px-3 py-1 rounded-lg border ${
                step === 'phone'
                  ? 'bg-cyan-500 text-black border-cyan-400 font-bold'
                  : 'bg-white/5 text-slate-400 border-white/10'
              }`}
            >
              2. Phone Remote
            </span>
          </div>
        </div>

        {/* Step 1: Performance Profile */}
        {step === 'profile' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PROFILE_OPTIONS.map((opt) => {
              const isSelected = selectedProfile === opt.id;
              const borderClass =
                opt.accent === 'emerald'
                  ? isSelected
                    ? 'border-emerald-400 bg-emerald-950/40'
                    : 'border-white/15 hover:border-emerald-400/70 bg-white/5'
                  : opt.accent === 'cyan'
                    ? isSelected
                      ? 'border-cyan-400 bg-cyan-950/40'
                      : 'border-white/15 hover:border-cyan-400/70 bg-white/5'
                    : isSelected
                      ? 'border-purple-400 bg-purple-950/40'
                      : 'border-white/15 hover:border-purple-400/70 bg-white/5';

              const iconClass =
                opt.accent === 'emerald'
                  ? 'text-emerald-300 bg-emerald-500/20'
                  : opt.accent === 'cyan'
                    ? 'text-cyan-300 bg-cyan-500/20'
                    : 'text-purple-300 bg-purple-500/20';

              return (
                <button
                  key={opt.id}
                  type="button"
                  data-tv-autofocus={isSelected ? 'true' : undefined}
                  onClick={() => handleChooseProfile(opt.id)}
                  className={`p-5 rounded-2xl border-2 text-left transition-all flex flex-col justify-between gap-4 cursor-pointer min-h-[210px] ${borderClass}`}
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className={`p-3 rounded-xl ${iconClass}`}>{opt.icon}</div>
                      {isSelected ? (
                        <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-black text-[10px] font-black">
                          <Check className="w-3 h-3 stroke-[3]" />
                          ACTIVE
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                          {opt.badge}
                        </span>
                      )}
                    </div>
                    <div>
                      <h3 className="text-lg font-black text-white">{opt.title}</h3>
                      <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                        {opt.badge}
                      </span>
                    </div>
                    <ul className="flex flex-col gap-1.5 text-sm text-slate-200">
                      {opt.bullets.map((b) => (
                        <li key={b} className="flex items-center gap-2">
                          <Zap className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xs font-bold text-cyan-300">
                    <span>Select Profile</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Step 2: Connect Phone Remote over Local WiFi */}
        {step === 'phone' && !showQrPanel && (
          <div className="flex flex-col gap-5">
            <div className="p-5 rounded-2xl bg-white/5 border border-white/10 flex items-start gap-4">
              <div className="p-3 rounded-xl bg-cyan-500/20 text-cyan-300 shrink-0">
                <Smartphone className="w-6 h-6" />
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="text-base sm:text-lg font-bold text-white">
                  Control this TV &amp; send videos from your phone
                </h3>
                <p className="text-sm text-slate-300">
                  {remoteTransportMode === 'local-wifi'
                    ? 'Runs directly on your local WiFi network — no internet required. Scan the quick QR code or type the 6-digit PIN code on your phone.'
                    : 'Pair with a quick QR code or 6-digit PIN code. (Note: direct local-WiFi-only hosting runs inside the installed Android TV APK; web previews use the server relay.)'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                data-tv-autofocus="true"
                onClick={() => setShowQrPanel(true)}
                className="p-5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-black font-black text-base flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
              >
                <Wifi className="w-5 h-5" />
                <span>Yes — Show QR &amp; PIN Code</span>
              </button>

              <button
                type="button"
                onClick={onFinish}
                className="p-5 rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-base flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
              >
                <span>Skip &amp; Start TV</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>

            <div className="flex justify-start">
              <button
                type="button"
                onClick={() => setStep('profile')}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-semibold text-slate-300 flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Performance Profile</span>
              </button>
            </div>
          </div>
        )}

        {/* Step 2B: Quick QR Code + PIN Display */}
        {step === 'phone' && showQrPanel && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center p-5 rounded-2xl bg-black/60 border border-white/10">
              {/* QR Code */}
              <div className="flex flex-col items-center gap-2">
                <div className="p-3 rounded-2xl bg-white shadow-2xl">
                  {qrMatrix ? (
                    <svg
                      width="200"
                      height="200"
                      viewBox={`0 0 ${qrSize} ${qrSize}`}
                      shapeRendering="crispEdges"
                      aria-label="QR code to connect phone on WiFi"
                    >
                      <rect x="0" y="0" width={qrSize} height={qrSize} fill="#ffffff" />
                      {qrMatrix.map((row, r) =>
                        row.map((dark, c) =>
                          dark ? (
                            <rect
                              key={`${r}-${c}`}
                              x={c + quietZone}
                              y={r + quietZone}
                              width="1"
                              height="1"
                              fill="#000000"
                            />
                          ) : null
                        )
                      )}
                    </svg>
                  ) : (
                    <div className="w-[200px] h-[200px] flex items-center justify-center text-xs text-slate-700 text-center p-4">
                      {remoteError || 'Waiting for WiFi address…'}
                    </div>
                  )}
                </div>
                <span className="text-xs text-slate-300">
                  {remoteTransportMode === 'local-wifi'
                    ? 'Local WiFi Only · Same Router Required'
                    : 'Server Relay Mode (Browser Preview)'}
                </span>
              </div>

              {/* Huge PIN + Status */}
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-bold ${
                      remotePresence.phoneCount > 0
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : remoteStatus === 'connected'
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-rose-500/20 border-rose-400 text-rose-200'
                    }`}
                  >
                    {remoteStatus === 'connected' ? (
                      <Wifi className="w-3.5 h-3.5" />
                    ) : (
                      <WifiOff className="w-3.5 h-3.5" />
                    )}
                    {remotePresence.phoneCount > 0
                      ? `${remotePresence.phoneCount} Phone Connected!`
                      : remoteStatus === 'connected'
                        ? 'Ready to Pair'
                        : 'Connecting…'}
                  </span>
                </div>

                <div>
                  <div className="text-xs uppercase tracking-widest text-slate-400 font-semibold mb-1.5">
                    6-Digit PIN Code
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="px-5 py-3 rounded-xl bg-zinc-900 border-2 border-cyan-400/60 font-mono text-3xl sm:text-4xl font-black tracking-[0.25em] text-cyan-300">
                      {pairingCode || '------'}
                    </div>
                    <button
                      type="button"
                      onClick={onRegenerateCode}
                      title="Generate new PIN code"
                      className="p-3 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 cursor-pointer"
                    >
                      <RefreshCw className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {remoteUrl && (
                  <div className="text-xs font-mono text-slate-300 bg-white/5 border border-white/10 px-3 py-2 rounded-lg break-all">
                    {remoteUrl}
                  </div>
                )}

                {remoteError && (
                  <div className="text-xs text-rose-200 bg-rose-950/60 border border-rose-500/40 px-3 py-2 rounded-lg">
                    {remoteError}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowQrPanel(false)}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-sm font-semibold text-white flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>

              <button
                type="button"
                data-tv-autofocus="true"
                onClick={onFinish}
                className="px-8 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-base flex items-center gap-2 cursor-pointer"
              >
                <Gauge className="w-5 h-5" />
                <span>Start Visualizer</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
