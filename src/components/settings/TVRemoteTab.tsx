import React, { useMemo, useState } from 'react';
import {
  Tv,
  Smartphone,
  Copy,
  Check,
  RefreshCw,
  Wifi,
  WifiOff,
  Server,
  ExternalLink,
  Gauge,
  Film,
  Activity,
  Sparkles,
} from 'lucide-react';
import { generateQRMatrix } from '../../utils/qrCode';
import {
  buildPhoneRemoteLink,
  getRemoteServerBaseUrl,
  setRemoteServerBaseUrl,
  RemotePresence,
  RemoteTransportMode,
} from '../../services/remoteControlService';
import { TvPerformanceProfile } from '../../types/visualizer';

interface TVRemoteTabProps {
  pairingCode: string;
  remoteBaseUrl: string;
  transportMode: RemoteTransportMode;
  connectionStatus: 'connected' | 'reconnecting' | 'error' | 'idle';
  presence: RemotePresence;
  serverError?: string;
  performanceProfile: TvPerformanceProfile;
  onChangePerformanceProfile: (profile: TvPerformanceProfile) => void;
  onOpenTvSetupWizard: () => void;
  onRegenerateCode: () => void;
  onServerUrlChange: (url: string) => void;
  onOpenPhoneRemote: () => void;
}

export const TVRemoteTab: React.FC<TVRemoteTabProps> = ({
  pairingCode,
  remoteBaseUrl,
  transportMode,
  connectionStatus,
  presence,
  serverError,
  performanceProfile,
  onChangePerformanceProfile,
  onOpenTvSetupWizard,
  onRegenerateCode,
  onServerUrlChange,
  onOpenPhoneRemote,
}) => {
  const [serverInput, setServerInput] = useState<string>(() => getRemoteServerBaseUrl());
  const [copied, setCopied] = useState(false);

  const remoteUrl = useMemo(() => {
    if (!pairingCode) return '';
    const base = transportMode === 'local-wifi' ? remoteBaseUrl : serverInput.trim().replace(/\/+$/, '') || remoteBaseUrl;
    if (!base) return '';
    return buildPhoneRemoteLink(pairingCode, base);
  }, [pairingCode, remoteBaseUrl, serverInput, transportMode]);

  const qrMatrix = useMemo(() => {
    if (!remoteUrl) return null;
    try {
      return generateQRMatrix(remoteUrl);
    } catch {
      return null;
    }
  }, [remoteUrl]);

  const handleCopyLink = async () => {
    if (!remoteUrl) return;
    try {
      await navigator.clipboard.writeText(remoteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSaveServerUrl = () => {
    setRemoteServerBaseUrl(serverInput);
    onServerUrlChange(serverInput.trim().replace(/\/+$/, ''));
  };

  const quietZone = 4;
  const qrSize = qrMatrix ? qrMatrix.length + quietZone * 2 : 0;

  return (
    <div className="flex flex-col gap-4">
      {/* TV Performance Profile Selector */}
      <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-emerald-400" />
            <div>
              <h4 className="text-sm font-bold text-white">TV Performance Profile</h4>
              <p className="text-[11px] text-slate-400">
                Choose how many videos and visual effects run on your TV
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenTvSetupWizard}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-cyan-200 cursor-pointer"
          >
            Run TV Startup Wizard
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            {
              id: 'slow' as TvPerformanceProfile,
              label: 'Slow TV',
              desc: '2 videos · No zoom · No visualizer',
              icon: <Film className="w-4 h-4 text-emerald-300" />,
            },
            {
              id: 'standard' as TvPerformanceProfile,
              label: 'Standard TV',
              desc: '2 videos · Simple bars & graph only',
              icon: <Activity className="w-4 h-4 text-cyan-300" />,
            },
            {
              id: 'high' as TvPerformanceProfile,
              label: 'High-End',
              desc: 'Up to 3 videos · All visualizers',
              icon: <Sparkles className="w-4 h-4 text-purple-300" />,
            },
          ].map((prof) => {
            const active = performanceProfile === prof.id;
            return (
              <button
                key={prof.id}
                type="button"
                onClick={() => onChangePerformanceProfile(prof.id)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-cyan-950/50 border-cyan-400 ring-1 ring-cyan-400/50'
                    : 'bg-black/40 border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-1.5">
                    {prof.icon}
                    <span className="text-xs font-bold text-white">{prof.label}</span>
                  </div>
                  {active && <Check className="w-3.5 h-3.5 text-cyan-300" />}
                </div>
                <span className="text-[11px] text-slate-400 block">{prof.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Status Banner */}
      <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 rounded-xl bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 shrink-0">
            <Tv className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-bold text-white">
              {transportMode === 'local-wifi'
                ? 'Local WiFi Phone Remote (Offline Direct)'
                : 'Phone Remote & Video Send'}
            </h4>
            <p className="text-xs text-slate-400">
              {transportMode === 'local-wifi'
                ? 'Running directly on your TV over local WiFi — no internet needed. Keep phone & TV on the same WiFi.'
                : 'Web previews cannot host a direct local WiFi server, so pairing uses the server relay. Inside the installed Android TV APK, pairing runs directly on local WiFi.'}
            </p>
          </div>
        </div>

        <div
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
            connectionStatus === 'connected'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
              : connectionStatus === 'reconnecting'
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
          }`}
        >
          {connectionStatus === 'connected' ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
          <span>
            {connectionStatus === 'connected'
              ? presence.phoneCount > 0
                ? `${presence.phoneCount} Phone${presence.phoneCount > 1 ? 's' : ''} Paired`
                : 'Ready to Pair'
              : connectionStatus === 'reconnecting'
                ? 'Reconnecting…'
                : 'Offline'}
          </span>
        </div>
      </div>

      {serverError && (
        <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
          {serverError}
        </div>
      )}

      {/* QR Code + Pairing Code Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center p-5 rounded-2xl bg-black/50 border border-white/10">
        {/* Real Scannable SVG QR Code */}
        <div className="flex flex-col items-center justify-center gap-2">
          <div className="p-3 rounded-2xl bg-white shadow-2xl border border-white/20">
            {qrMatrix ? (
              <svg
                width="200"
                height="200"
                viewBox={`0 0 ${qrSize} ${qrSize}`}
                shapeRendering="crispEdges"
                aria-label="QR code to pair phone remote"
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
              <div className="w-[200px] h-[200px] flex items-center justify-center text-xs text-slate-600 text-center p-4">
                {transportMode === 'local-wifi'
                  ? 'Connect TV to WiFi to generate QR code'
                  : 'Set Server URL below to generate QR code'}
              </div>
            )}
          </div>
          <span className="text-[11px] text-slate-400">
            {transportMode === 'local-wifi' ? 'Scan on phone (same local WiFi)' : 'Scan with your phone camera'}
          </span>
        </div>

        {/* Large 6-digit code & Actions */}
        <div className="flex flex-col gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-slate-400 font-semibold mb-1.5">
              TV PIN Code
            </div>
            <div className="flex items-center gap-2">
              <div className="px-5 py-3 rounded-xl bg-zinc-900 border border-cyan-500/40 font-mono text-3xl sm:text-4xl font-black tracking-[0.25em] text-cyan-300 shadow-inner">
                {pairingCode || '------'}
              </div>
              <button
                type="button"
                onClick={onRegenerateCode}
                title="Generate a new pairing code"
                aria-label="Generate new pairing code"
                className="p-3 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white border border-white/10 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {remoteUrl && (
            <div className="flex flex-col gap-2">
              <div className="text-[11px] text-slate-400 break-all font-mono bg-white/5 px-3 py-2 rounded-lg border border-white/10">
                {remoteUrl}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy Remote Link'}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenPhoneRemote}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/15 transition-colors cursor-pointer"
                >
                  <Smartphone className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Use This Device as Remote</span>
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </button>
              </div>
            </div>
          )}

          {!remoteUrl && (
            <button
              type="button"
              onClick={onOpenPhoneRemote}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/15 transition-colors cursor-pointer"
            >
              <Smartphone className="w-4 h-4 text-cyan-300" />
              <span>Open Phone Remote Mode</span>
            </button>
          )}
        </div>
      </div>

      {/* Optional External Relay Server URL (only needed when not on embedded local WiFi server) */}
      {transportMode !== 'local-wifi' && (
        <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <Server className="w-3.5 h-3.5 text-cyan-400" />
            <span>Relay Server URL (optional fallback for remote networks)</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Inside the Android TV APK, the built-in local WiFi server starts automatically. On web browsers, this points to the app server automatically.
          </p>
          <div className="flex gap-2 mt-1">
            <input
              type="url"
              value={serverInput}
              onChange={(e) => setServerInput(e.target.value)}
              placeholder="https://your-deployed-server-url.run.app"
              className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white placeholder:text-slate-500 font-mono"
            />
            <button
              type="button"
              onClick={handleSaveServerUrl}
              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-bold transition-colors cursor-pointer shrink-0"
            >
              Save &amp; Reconnect
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
