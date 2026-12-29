import React, { useState, useEffect, useRef } from 'react';
import {
  Smartphone,
  Tv,
  Wifi,
  WifiOff,
  Play,
  SkipBack,
  SkipForward,
  Zap,
  Eye,
  EyeOff,
  Upload,
  Film,
  Trash2,
  ArrowLeft,
  Server,
  Mic,
  Radio,
  Sparkles,
} from 'lucide-react';
import { VisualThemeType } from '../types/visualizer';
import {
  RemoteAction,
  RemoteClipMeta,
  RemotePresence,
  RemoteSyncedState,
  deleteRemoteClip,
  fetchRoomState,
  getClientId,
  getRemoteServerBaseUrl,
  isPrivateLanOrigin,
  sendRemoteUpdate,
  setRemoteServerBaseUrl,
  subscribeRemoteRoom,
  uploadVideoToTv,
} from '../services/remoteControlService';

interface RemoteControlViewProps {
  initialCode?: string;
  onExit: () => void;
}

const REMOTE_THEMES: Array<{ id: VisualThemeType; label: string }> = [
  { id: 'tm_dancers', label: 'Video Dancers' },
  { id: 'ai_theme', label: 'AI Visualizer' },
  { id: 'minimal', label: 'Minimal Pulse' },
  { id: 'strobe', label: 'Strobe Flash' },
  { id: 'cyber', label: 'Cyber Rave' },
  { id: 'liquid', label: 'Liquid Plasma' },
  { id: 'silhouette', label: 'Silhouette Club' },
];

export const RemoteControlView: React.FC<RemoteControlViewProps> = ({ initialCode = '', onExit }) => {
  const isLocalWifi = isPrivateLanOrigin();
  const [serverUrl, setServerUrl] = useState<string>(() =>
    isLocalWifi ? window.location.origin : getRemoteServerBaseUrl()
  );
  const [showServerConfig, setShowServerConfig] = useState<boolean>(
    () => !isLocalWifi && !getRemoteServerBaseUrl()
  );
  const [codeInput, setCodeInput] = useState<string>(initialCode.replace(/\D/g, '').slice(0, 6));
  const [connectedCode, setConnectedCode] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected' | 'reconnecting' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [presence, setPresence] = useState<RemotePresence>({ tvConnected: false, tvCount: 0, phoneCount: 0 });
  const [tvState, setTvState] = useState<RemoteSyncedState>({});
  const [remoteClips, setRemoteClips] = useState<RemoteClipMeta[]>([]);

  // Video upload state
  const [targetTile, setTargetTile] = useState<number | 'auto'>(0);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadMessage, setUploadMessage] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  const connectToCode = async (rawCode: string, rawServer = serverUrl) => {
    const cleanCode = rawCode.replace(/\D/g, '').slice(0, 6);
    const cleanServer = rawServer.trim().replace(/\/+$/, '');
    if (!cleanServer) {
      setErrorMsg('Enter your hosted Server URL first.');
      setShowServerConfig(true);
      return;
    }
    if (cleanCode.length !== 6) {
      setErrorMsg('Enter the 6-digit pairing code shown on your TV.');
      return;
    }

    setRemoteServerBaseUrl(cleanServer);
    setErrorMsg('');
    setStatus('connecting');

    if (unsubscribeRef.current) {
      unsubscribeRef.current();
      unsubscribeRef.current = null;
    }

    try {
      const initial = await fetchRoomState(cleanCode, cleanServer);
      setTvState(initial.state || {});
      setRemoteClips(initial.clips || []);
      setPresence(initial.presence);
      setConnectedCode(cleanCode);

      unsubscribeRef.current = subscribeRemoteRoom(
        cleanCode,
        'phone',
        {
          onSync: (data) => {
            setTvState(data.state || {});
            setRemoteClips(data.clips || []);
            setPresence(data.presence);
            setStatus('connected');
          },
          onStateUpdated: (data) => {
            setTvState(data.state || {});
          },
          onClipAdded: (clip) => {
            setRemoteClips((prev) => (prev.some((c) => c.id === clip.id) ? prev : [clip, ...prev]));
          },
          onClipRemoved: (clipId) => {
            setRemoteClips((prev) => prev.filter((c) => c.id !== clipId));
          },
          onPresence: (p) => setPresence(p),
          onConnectionChange: (conn) => setStatus(conn),
        },
        cleanServer,
        getClientId(),
        isLocalWifi ? 'polling' : 'sse'
      );
      setStatus('connected');
    } catch (err: any) {
      setStatus('error');
      setErrorMsg(err?.message || 'Could not connect to TV.');
    }
  };

  useEffect(() => {
    const startServer = isLocalWifi ? window.location.origin : getRemoteServerBaseUrl();
    if (initialCode.replace(/\D/g, '').length === 6 && startServer) {
      connectToCode(initialCode, startServer);
    }
    return () => {
      if (unsubscribeRef.current) unsubscribeRef.current();
    };
  }, []);

  const pushPatch = (patch: RemoteSyncedState) => {
    if (!connectedCode) return;
    setTvState((prev) => ({
      ...prev,
      ...patch,
      ...(patch.tmConfig && prev.tmConfig ? { tmConfig: { ...prev.tmConfig, ...patch.tmConfig } } : {}),
    }));
    sendRemoteUpdate(connectedCode, { patch }, serverUrl).catch((err) => {
      setErrorMsg(err?.message || 'Failed to sync setting to TV.');
    });
  };

  const pushAction = (action: RemoteAction) => {
    if (!connectedCode) return;
    sendRemoteUpdate(connectedCode, { action }, serverUrl).catch((err) => {
      setErrorMsg(err?.message || 'Failed to send command to TV.');
    });
  };

  const handleVideoFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0 || !connectedCode) return;
    setErrorMsg('');
    const list = Array.from(files);

    for (let i = 0; i < list.length; i++) {
      const file = list[i];
      const tileIdx = targetTile === 'auto' ? undefined : targetTile;
      setUploadProgress(0);
      setUploadMessage(`Sending ${file.name} (${i + 1}/${list.length})…`);
      try {
        const uploaded = await uploadVideoToTv(connectedCode, file, {
          tileIndex: tileIdx,
          baseUrl: serverUrl,
          onProgress: (pct) => setUploadProgress(pct),
        });
        setRemoteClips((prev) => (prev.some((c) => c.id === uploaded.id) ? prev : [uploaded, ...prev]));
        setUploadMessage(`Sent "${uploaded.name}" to TV!`);
      } catch (err: any) {
        setErrorMsg(err?.message || `Failed to upload ${file.name}.`);
        setUploadMessage('');
      }
    }

    setUploadProgress(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setTimeout(() => setUploadMessage(''), 3500);
  };

  const handleDeleteClip = async (clipId: string) => {
    if (!connectedCode) return;
    await deleteRemoteClip(connectedCode, clipId, serverUrl);
    setRemoteClips((prev) => prev.filter((c) => c.id !== clipId));
    pushAction({ type: 'remove_clip', payload: { clipId } });
  };

  const allTvClips = [
    ...remoteClips.map((c) => ({ id: c.id, name: c.name, type: c.type, isRemote: true })),
    ...(tvState.clipsSummary || []).filter((c) => !remoteClips.some((r) => r.id === c.id)).map((c) => ({ ...c, isRemote: false })),
  ];

  const isVideoTheme = !tvState.theme || tvState.theme === 'tm_dancers' || tvState.theme === 'video_dancers';
  const tmConfig = tvState.tmConfig || {};

  return (
    <div className="min-h-screen w-screen bg-black text-white overflow-y-auto pb-12 select-text">
      {/* Top Bar */}
      <div className="sticky top-0 z-20 flex items-center justify-between gap-2 px-4 py-3 bg-zinc-950/95 border-b border-white/10 backdrop-blur-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white shrink-0"
            title="Back to Visualizer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm font-bold flex items-center gap-1.5 truncate">
              <Smartphone className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>TV Remote Control</span>
            </h1>
            {connectedCode && (
              <p className="text-[11px] font-mono text-cyan-300">
                Room {connectedCode}{isLocalWifi ? ' · Local WiFi Direct' : ''}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isLocalWifi && (
            <button
              type="button"
              onClick={() => setShowServerConfig((v) => !v)}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300"
              title="Server URL"
            >
              <Server className="w-4 h-4" />
            </button>
          )}
          <div
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border ${
              status === 'connected' && presence.tvConnected
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : status === 'connected'
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-zinc-900 border-white/15 text-slate-400'
            }`}
          >
            {status === 'connected' ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>
              {status === 'connected'
                ? presence.tvConnected
                  ? 'TV Online'
                  : 'Waiting TV'
                : status === 'connecting'
                  ? 'Connecting'
                  : status === 'reconnecting'
                    ? 'Retrying'
                    : 'Not Paired'}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-4 flex flex-col gap-4">
        {/* Server URL (collapsed by default on web; hidden on direct local WiFi) */}
        {!isLocalWifi && showServerConfig && (
          <div className="p-3.5 rounded-2xl bg-zinc-950 border border-white/10 flex flex-col gap-2">
            <label className="text-xs font-semibold text-slate-300">Relay Server URL</label>
            <input
              type="url"
              value={serverUrl}
              onChange={(e) => setServerUrl(e.target.value)}
              placeholder="https://your-deployed-server.run.app"
              className="px-3 py-2 rounded-xl bg-black border border-white/15 text-xs font-mono text-white"
            />
          </div>
        )}

        {/* Pairing Card */}
        <div className="p-4 rounded-2xl bg-zinc-950 border border-white/10 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            <Tv className="w-3.5 h-3.5 text-cyan-400" />
            <span>{connectedCode ? 'Paired TV Code' : 'Pair With Your TV'}</span>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="6-digit code"
              className="flex-1 px-4 py-2.5 rounded-xl bg-black border border-cyan-500/40 font-mono text-xl font-bold tracking-[0.2em] text-center text-cyan-300"
            />
            <button
              type="button"
              onClick={() => connectToCode(codeInput)}
              className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-sm transition-colors"
            >
              {connectedCode === codeInput && status === 'connected' ? 'Synced' : 'Connect'}
            </button>
          </div>
          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Remote Controls (shown once paired) */}
        {connectedCode && (
          <>
            {/* Quick Transport & TV Actions */}
            <div className="p-4 rounded-2xl bg-zinc-950 border border-white/10 flex flex-col gap-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Quick Actions</div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => pushAction({ type: 'prev_theme' })}
                  className="flex flex-col items-center gap-1 py-3 rounded-xl bg-white/10 active:bg-cyan-500/30 text-xs font-semibold"
                >
                  <SkipBack className="w-5 h-5" />
                  <span>Prev Theme</span>
                </button>
                <button
                  type="button"
                  onClick={() => pushAction({ type: 'toggle_play' })}
                  className="flex flex-col items-center gap-1 py-3 rounded-xl bg-cyan-600 active:bg-cyan-500 text-xs font-bold"
                >
                  <Play className="w-5 h-5" />
                  <span>Play / Pause</span>
                </button>
                <button
                  type="button"
                  onClick={() => pushAction({ type: 'next_theme' })}
                  className="flex flex-col items-center gap-1 py-3 rounded-xl bg-white/10 active:bg-cyan-500/30 text-xs font-semibold"
                >
                  <SkipForward className="w-5 h-5" />
                  <span>Next Theme</span>
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => pushAction({ type: 'toggle_strobe' })}
                  className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold border ${
                    tvState.strobeEnabled
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Strobe</span>
                </button>
                <button
                  type="button"
                  onClick={() => pushAction({ type: 'show_controls' })}
                  className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-slate-200"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Show UI</span>
                </button>
                <button
                  type="button"
                  onClick={() => pushAction({ type: 'hide_controls' })}
                  className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-slate-200"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Hide UI</span>
                </button>
              </div>
            </div>

            {/* Audio Input Source */}
            <div className="p-4 rounded-2xl bg-zinc-950 border border-white/10 flex flex-col gap-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">TV Audio Input</div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => pushAction({ type: 'set_source_none' })}
                  className={`flex flex-col items-center gap-1 py-2.5 rounded-xl text-xs font-semibold border ${
                    tvState.sourceType === 'none'
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Random</span>
                </button>
                <button
                  type="button"
                  onClick={() => pushAction({ type: 'set_source_mic' })}
                  className={`flex flex-col items-center gap-1 py-2.5 rounded-xl text-xs font-semibold border ${
                    tvState.sourceType === 'mic'
                      ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  <Mic className="w-4 h-4" />
                  <span>Mic</span>
                </button>
                <button
                  type="button"
                  onClick={() => pushAction({ type: 'set_source_device' })}
                  className={`flex flex-col items-center gap-1 py-2.5 rounded-xl text-xs font-semibold border ${
                    tvState.sourceType === 'device'
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  <Radio className="w-4 h-4" />
                  <span>System</span>
                </button>
              </div>
            </div>

            {/* Theme Selector */}
            <div className="p-4 rounded-2xl bg-zinc-950 border border-white/10 flex flex-col gap-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Visualizer Theme</div>
              <div className="grid grid-cols-2 gap-2">
                {REMOTE_THEMES.map((t) => {
                  const active =
                    tvState.theme === t.id || (t.id === 'tm_dancers' && tvState.theme === 'video_dancers');
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => pushPatch({ theme: t.id })}
                      className={`py-2.5 px-3 rounded-xl text-xs font-semibold border text-left transition-colors ${
                        active
                          ? 'bg-cyan-500 text-black border-cyan-400 font-bold'
                          : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Send Video From Phone To TV */}
            <div className="p-4 rounded-2xl bg-zinc-950 border border-cyan-500/30 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
                  <Film className="w-4 h-4" />
                  <span>Send Videos to TV</span>
                </div>
                <span className="text-[10px] text-slate-400">MP4 / WebM / MOV / GIF</span>
              </div>
              {isLocalWifi && (
                <p className="text-[11px] text-amber-200/90 bg-amber-500/10 border border-amber-500/25 rounded-lg px-2.5 py-1.5">
                  Best for TV: 720p H.264 MP4 (HEVC / 4K files may fail on older TVs).
                </p>
              )}

              <div className="grid grid-cols-4 gap-1.5 text-xs">
                {(['auto', 0, 1, 2] as const).map((slot) => (
                  <button
                    key={String(slot)}
                    type="button"
                    onClick={() => setTargetTile(slot)}
                    className={`py-2 rounded-lg font-semibold border ${
                      targetTile === slot
                        ? 'bg-cyan-500 text-black border-cyan-400 font-bold'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    {slot === 'auto' ? 'Auto' : `Tile ${slot + 1}`}
                  </button>
                ))}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime,image/gif,.mp4,.webm,.mov,.m4v,.gif"
                multiple
                className="hidden"
                onChange={(e) => handleVideoFilesSelected(e.target.files)}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadProgress !== null}
                className="w-full py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2"
              >
                <Upload className="w-4 h-4" />
                <span>{uploadProgress !== null ? `Uploading ${uploadProgress}%` : 'Choose Video From Phone'}</span>
              </button>

              {uploadProgress !== null && (
                <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-cyan-400 transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}

              {uploadMessage && (
                <div className="text-xs text-emerald-300 font-medium">{uploadMessage}</div>
              )}

              {/* TV Clip List */}
              {allTvClips.length > 0 && (
                <div className="flex flex-col gap-1.5 pt-2 border-t border-white/10">
                  <div className="text-[11px] font-semibold text-slate-400">Videos on TV (tap T1–T3 to play)</div>
                  {allTvClips.map((clip) => (
                    <div
                      key={clip.id}
                      className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/5 border border-white/10"
                    >
                      <span className="text-xs text-white truncate flex-1">{clip.name}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        {[0, 1, 2].map((tileIdx) => (
                          <button
                            key={tileIdx}
                            type="button"
                            onClick={() =>
                              pushAction({
                                type: 'assign_clip',
                                payload: { tileIndex: tileIdx, clipId: clip.id },
                              })
                            }
                            className="px-2 py-1 rounded-md bg-white/10 hover:bg-cyan-500 hover:text-black text-[10px] font-bold"
                          >
                            T{tileIdx + 1}
                          </button>
                        ))}
                        {clip.isRemote && (
                          <button
                            type="button"
                            onClick={() => handleDeleteClip(clip.id)}
                            className="p-1 rounded-md text-rose-400 hover:bg-rose-500/20"
                            title="Remove uploaded video"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Live Sliders */}
            <div className="p-4 rounded-2xl bg-zinc-950 border border-white/10 flex flex-col gap-4">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">TV Settings</div>

              <label className="flex flex-col gap-1 text-xs">
                <span className="flex justify-between">
                  <span className="text-slate-300">Volume</span>
                  <span className="font-mono text-cyan-300">{Math.round((tvState.volume ?? 0.9) * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={tvState.volume ?? 0.9}
                  onChange={(e) => pushPatch({ volume: parseFloat(e.target.value) })}
                  className="accent-cyan-400"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs">
                <span className="flex justify-between">
                  <span className="text-slate-300">Intensity</span>
                  <span className="font-mono text-cyan-300">{(tvState.intensity ?? 1.2).toFixed(2)}x</span>
                </span>
                <input
                  type="range"
                  min={0.5}
                  max={2.5}
                  step={0.05}
                  value={tvState.intensity ?? 1.2}
                  onChange={(e) => pushPatch({ intensity: parseFloat(e.target.value) })}
                  className="accent-cyan-400"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs">
                <span className="flex justify-between">
                  <span className="text-slate-300">Bass Sensitivity</span>
                  <span className="font-mono text-cyan-300">{(tvState.bassSensitivity ?? 1.2).toFixed(2)}x</span>
                </span>
                <input
                  type="range"
                  min={0.5}
                  max={2.5}
                  step={0.05}
                  value={tvState.bassSensitivity ?? 1.2}
                  onChange={(e) => pushPatch({ bassSensitivity: parseFloat(e.target.value) })}
                  className="accent-cyan-400"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs">
                <span className="flex justify-between">
                  <span className="text-slate-300">Horizontal Position (X)</span>
                  <span className="font-mono text-cyan-300">{tvState.visualizerOffsetX ?? 0}%</span>
                </span>
                <input
                  type="range"
                  min={-40}
                  max={40}
                  step={1}
                  value={tvState.visualizerOffsetX ?? 0}
                  onChange={(e) => pushPatch({ visualizerOffsetX: parseInt(e.target.value, 10) })}
                  className="accent-cyan-400"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs">
                <span className="flex justify-between">
                  <span className="text-slate-300">Vertical Position (Y)</span>
                  <span className="font-mono text-cyan-300">{tvState.visualizerOffsetY ?? 0}%</span>
                </span>
                <input
                  type="range"
                  min={-40}
                  max={40}
                  step={1}
                  value={tvState.visualizerOffsetY ?? 0}
                  onChange={(e) => pushPatch({ visualizerOffsetY: parseInt(e.target.value, 10) })}
                  className="accent-cyan-400"
                />
              </label>

              {/* Video Dancers Quick Toggles */}
              {isVideoTheme && (
                <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">Tile Count</span>
                    <div className="flex gap-1">
                      {([1, 2, 3] as const).map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => pushPatch({ tmConfig: { tileCount: n } })}
                          className={`px-3 py-1 rounded-lg font-bold ${
                            (tmConfig.tileCount ?? 3) === n ? 'bg-cyan-500 text-black' : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">Video Fit</span>
                    <div className="flex gap-1">
                      {(['fit', 'fill'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => pushPatch({ tmConfig: { fitMode: mode } })}
                          className={`px-3 py-1 rounded-lg font-bold uppercase ${
                            (tmConfig.fitMode ?? 'fit') === mode
                              ? 'bg-cyan-500 text-black'
                              : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">Video Playback</span>
                    <div className="flex gap-1">
                      {(['loop', 'random'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => pushPatch({ tmConfig: { playMode: mode } })}
                          className={`px-3 py-1 rounded-lg font-bold uppercase ${
                            (tmConfig.playMode ?? 'loop') === mode
                              ? 'bg-cyan-500 text-black'
                              : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10 text-xs">
                <button
                  type="button"
                  onClick={() => pushPatch({ lyricsEnabled: !(tvState.lyricsEnabled ?? true) })}
                  className={`py-2 rounded-xl font-semibold border ${
                    (tvState.lyricsEnabled ?? true)
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                      : 'bg-white/5 border-white/10 text-slate-400'
                  }`}
                >
                  Lyrics: {(tvState.lyricsEnabled ?? true) ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={() => pushPatch({ fpsLimit: tvState.fpsLimit === 60 ? 30 : 60 })}
                  className="py-2 rounded-xl font-semibold border bg-white/5 border-white/10 text-slate-200"
                >
                  FPS: {tvState.fpsLimit ?? 30}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
