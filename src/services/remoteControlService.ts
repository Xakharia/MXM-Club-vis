import { TMDancersConfig, VisualThemeType, AudioSourceType } from '../types/visualizer';

export interface RemoteSyncedState {
  theme?: VisualThemeType;
  backgroundColor?: string;
  intensity?: number;
  bassSensitivity?: number;
  beatSensitivity?: number;
  strobeEnabled?: boolean;
  strobeIntensity?: number;
  strobeSensitivity?: number;
  strobeColor?: string;
  reducedFlashMode?: boolean;
  blurAmount?: number;
  motionBlur?: number;
  fpsLimit?: 30 | 60;
  volume?: number;
  isPlaying?: boolean;
  sourceType?: AudioSourceType;
  lyricsEnabled?: boolean;
  visualizerOffsetX?: number;
  visualizerOffsetY?: number;
  tmConfig?: Partial<TMDancersConfig>;
  clipsSummary?: Array<{ id: string; name: string; type: 'video' | 'gif'; isUser?: boolean }>;
}

export interface RemoteClipMeta {
  id: string;
  name: string;
  type: 'video' | 'gif';
  mimeType: string;
  ext: string;
  fileSize: number;
  tileIndex?: number;
  url: string;
  createdAt: number;
}

export interface RemotePresence {
  tvConnected: boolean;
  tvCount: number;
  phoneCount: number;
}

export interface RemoteAction {
  type:
    | 'toggle_play'
    | 'next_track'
    | 'prev_track'
    | 'next_theme'
    | 'prev_theme'
    | 'toggle_strobe'
    | 'show_controls'
    | 'hide_controls'
    | 'set_source_none'
    | 'set_source_mic'
    | 'set_source_device'
    | 'assign_clip'
    | 'remove_clip';
  payload?: Record<string, any>;
}

const SERVER_URL_KEY = 'clubviz_remote_server_url_v1';
const TV_PAIR_CODE_KEY = 'clubviz_tv_pair_code_v1';
const CLIENT_ID_KEY = 'clubviz_remote_client_id_v1';

export function getClientId(): string {
  try {
    const existing = sessionStorage.getItem(CLIENT_ID_KEY);
    if (existing) return existing;
    const id = `c-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(CLIENT_ID_KEY, id);
    return id;
  } catch {
    return `c-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
}

export function isNativeCapacitorOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return (
    (host === 'localhost' && window.location.port === '' && window.location.protocol === 'https:') ||
    window.location.protocol === 'capacitor:' ||
    window.location.protocol === 'ionic:'
  );
}

export function getDefaultServerBaseUrl(): string {
  if (typeof window === 'undefined') return '';
  if (isNativeCapacitorOrigin()) return '';
  return window.location.origin;
}

export function getRemoteServerBaseUrl(): string {
  try {
    const saved = localStorage.getItem(SERVER_URL_KEY);
    if (saved && saved.trim()) {
      return saved.trim().replace(/\/+$/, '');
    }
  } catch {
    // ignore storage errors
  }
  return getDefaultServerBaseUrl();
}

export function setRemoteServerBaseUrl(url: string): void {
  const cleaned = url.trim().replace(/\/+$/, '');
  try {
    if (!cleaned) {
      localStorage.removeItem(SERVER_URL_KEY);
    } else {
      localStorage.setItem(SERVER_URL_KEY, cleaned);
    }
  } catch {
    // ignore storage errors
  }
}

export function getSavedTvPairCode(): string {
  try {
    return localStorage.getItem(TV_PAIR_CODE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveTvPairCode(code: string): void {
  try {
    localStorage.setItem(TV_PAIR_CODE_KEY, code);
  } catch {
    // ignore storage errors
  }
}

export function resolveRemoteUrl(relativeOrAbsolute: string, baseUrl = getRemoteServerBaseUrl()): string {
  if (/^https?:\/\//i.test(relativeOrAbsolute)) return relativeOrAbsolute;
  return `${baseUrl}${relativeOrAbsolute.startsWith('/') ? '' : '/'}${relativeOrAbsolute}`;
}

export function buildPhoneRemoteLink(code: string, baseUrl = getRemoteServerBaseUrl()): string {
  const origin = baseUrl || (typeof window !== 'undefined' ? window.location.origin : '');
  return `${origin}/?remote=${encodeURIComponent(code)}`;
}

export type RemoteTransportMode = 'local-wifi' | 'server-relay';

export interface LocalServerInfo {
  apiUrl: string; // e.g. http://127.0.0.1:8765 (for TV WebView requests)
  lanUrl: string; // e.g. http://192.168.1.42:8765 (for phone QR code)
  ip: string;
  port: number;
  code: string;
}

interface NativeLocalServerPlugin {
  start(options?: { code?: string; port?: number }): Promise<LocalServerInfo>;
  getInfo(): Promise<LocalServerInfo>;
  stop(): Promise<void>;
}

function getNativeLocalServerPlugin(): NativeLocalServerPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as any).Capacitor;
  const plugin = cap?.Plugins?.LocalRemoteServer;
  if (plugin && typeof plugin.start === 'function') {
    return plugin as NativeLocalServerPlugin;
  }
  return null;
}

export function isPrivateLanOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  const h = window.location.hostname;
  return (
    /^192\.168\./.test(h) ||
    /^10\./.test(h) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
    h === '127.0.0.1' ||
    h.endsWith('.local')
  );
}

export async function startLocalWifiRemoteServer(
  preferredCode?: string
): Promise<LocalServerInfo | null> {
  const plugin = getNativeLocalServerPlugin();
  if (!plugin) return null;
  try {
    const info = await plugin.start({
      code: preferredCode || undefined,
      port: 8765,
    });
    if (info && info.apiUrl) {
      return {
        ...info,
        apiUrl: info.apiUrl.replace(/\/+$/, ''),
        lanUrl: (info.lanUrl || '').replace(/\/+$/, ''),
      };
    }
  } catch (err) {
    console.warn('Local WiFi server plugin failed to start:', err);
  }
  return null;
}

export async function createOrJoinTvRoom(
  preferredCode?: string,
  initialState?: RemoteSyncedState,
  baseUrl = getRemoteServerBaseUrl()
): Promise<{ code: string; state: RemoteSyncedState; clips: RemoteClipMeta[]; presence: RemotePresence }> {
  if (!baseUrl) {
    throw new Error('Set your hosted Server URL first so the TV APK can connect.');
  }
  const res = await fetch(`${baseUrl}/api/remote/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: preferredCode, state: initialState }),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Server returned ${res.status}`);
  }
  const data = await res.json();
  saveTvPairCode(data.code);
  return data;
}

export async function fetchRoomState(
  code: string,
  baseUrl = getRemoteServerBaseUrl()
): Promise<{ code: string; state: RemoteSyncedState; clips: RemoteClipMeta[]; presence: RemotePresence }> {
  if (!baseUrl) {
    throw new Error('Enter the hosted Server URL to connect to your TV.');
  }
  const res = await fetch(`${baseUrl}/api/remote/state?code=${encodeURIComponent(code)}`);
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Pairing code not found (${res.status})`);
  }
  return res.json();
}

export async function sendRemoteUpdate(
  code: string,
  payload: { patch?: RemoteSyncedState; action?: RemoteAction },
  baseUrl = getRemoteServerBaseUrl(),
  clientId = getClientId()
): Promise<void> {
  if (!baseUrl || !code) return;
  const res = await fetch(`${baseUrl}/api/remote/state`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Client-Id': clientId,
    },
    body: JSON.stringify({
      code,
      clientId,
      ...payload,
    }),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Sync failed (${res.status})`);
  }
}

export function uploadVideoToTv(
  code: string,
  file: File,
  options: {
    tileIndex?: number;
    baseUrl?: string;
    onProgress?: (pct: number) => void;
  } = {}
): Promise<RemoteClipMeta> {
  const baseUrl = options.baseUrl ?? getRemoteServerBaseUrl();
  if (!baseUrl) {
    return Promise.reject(new Error('Server URL is required to send videos to the TV.'));
  }

  return new Promise((resolve, reject) => {
    const params = new URLSearchParams({
      code,
      name: file.name.replace(/\.[^/.]+$/, '') || 'Phone Video',
      filename: file.name,
    });
    if (options.tileIndex !== undefined) {
      params.set('tileIndex', String(options.tileIndex));
    }

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${baseUrl}/api/remote/upload-video?${params.toString()}`);
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && options.onProgress) {
        options.onProgress(Math.round((ev.loaded / ev.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          resolve(data.clip as RemoteClipMeta);
        } catch {
          reject(new Error('Invalid upload response from server.'));
        }
      } else {
        try {
          const err = JSON.parse(xhr.responseText);
          reject(new Error(err.error || `Upload failed (${xhr.status})`));
        } catch {
          reject(new Error(`Upload failed (${xhr.status})`));
        }
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading video to TV.'));
    xhr.send(file);
  });
}

export async function deleteRemoteClip(
  code: string,
  clipId: string,
  baseUrl = getRemoteServerBaseUrl()
): Promise<void> {
  if (!baseUrl || !code) return;
  await fetch(`${baseUrl}/api/remote/video/${encodeURIComponent(code)}/${encodeURIComponent(clipId)}`, {
    method: 'DELETE',
  });
}

export interface StreamHandlers {
  onSync?: (data: {
    code: string;
    state: RemoteSyncedState;
    clips: RemoteClipMeta[];
    presence: RemotePresence;
  }) => void;
  onStateUpdated?: (data: { patch: RemoteSyncedState; state: RemoteSyncedState; senderId: string }) => void;
  onAction?: (data: { action: RemoteAction; senderId: string }) => void;
  onClipAdded?: (clip: RemoteClipMeta) => void;
  onClipRemoved?: (clipId: string) => void;
  onPresence?: (presence: RemotePresence) => void;
  onConnectionChange?: (status: 'connected' | 'reconnecting' | 'error') => void;
}

export function subscribeRemoteRoom(
  code: string,
  role: 'tv' | 'phone',
  handlers: StreamHandlers,
  baseUrl = getRemoteServerBaseUrl(),
  clientId = getClientId(),
  transport: 'sse' | 'polling' = 'sse'
): () => void {
  if (!baseUrl || !code) return () => {};

  if (transport === 'polling') {
    let cancelled = false;
    let timer: number | null = null;
    let seq = 0;
    let synced = false;

    const poll = async () => {
      if (cancelled) return;
      try {
        const url = `${baseUrl}/api/remote/poll?code=${encodeURIComponent(code)}&role=${role}&clientId=${encodeURIComponent(clientId)}&since=${seq}`;
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        if (cancelled) return;

        if (!synced) {
          synced = true;
          seq = typeof data.seq === 'number' ? data.seq : 0;
          handlers.onSync?.({
            code: data.code || code,
            state: data.state || {},
            clips: data.clips || [],
            presence: data.presence || { tvConnected: false, tvCount: 0, phoneCount: 0 },
          });
          handlers.onConnectionChange?.('connected');
        } else {
          if (data.presence) {
            handlers.onPresence?.(data.presence);
          }
          const events = Array.isArray(data.events) ? data.events : [];
          for (const ev of events) {
            if (typeof ev?.seq === 'number' && ev.seq > seq) {
              seq = ev.seq;
            }
            const payload = ev?.payload;
            switch (ev?.event) {
              case 'state:updated':
                if (payload && payload.senderId !== clientId) {
                  handlers.onStateUpdated?.(payload);
                }
                break;
              case 'action:triggered':
                if (payload && payload.senderId !== clientId) {
                  handlers.onAction?.(payload);
                }
                break;
              case 'clip:added':
                if (payload?.clip) {
                  handlers.onClipAdded?.(payload.clip);
                }
                break;
              case 'clip:removed':
                if (payload?.clipId) {
                  handlers.onClipRemoved?.(payload.clipId);
                }
                break;
              case 'presence':
                if (payload) {
                  handlers.onPresence?.(payload);
                }
                break;
            }
          }
          if (typeof data.seq === 'number' && data.seq > seq) {
            seq = data.seq;
          }
          handlers.onConnectionChange?.('connected');
        }
      } catch {
        if (!cancelled) {
          handlers.onConnectionChange?.('reconnecting');
        }
      }

      if (!cancelled) {
        timer = window.setTimeout(poll, 650);
      }
    };

    poll();
    return () => {
      cancelled = true;
      if (timer !== null) {
        clearTimeout(timer);
      }
    };
  }

  const url = `${baseUrl}/api/remote/stream?code=${encodeURIComponent(code)}&role=${role}&clientId=${encodeURIComponent(clientId)}`;
  const es = new EventSource(url);

  es.onopen = () => handlers.onConnectionChange?.('connected');
  es.onerror = () => {
    handlers.onConnectionChange?.(es.readyState === EventSource.CLOSED ? 'error' : 'reconnecting');
  };

  es.addEventListener('sync', (e) => {
    try {
      handlers.onSync?.(JSON.parse((e as MessageEvent).data));
    } catch {
      // ignore malformed payload
    }
  });

  es.addEventListener('state:updated', (e) => {
    try {
      const payload = JSON.parse((e as MessageEvent).data);
      if (payload.senderId !== clientId) {
        handlers.onStateUpdated?.(payload);
      }
    } catch {
      // ignore
    }
  });

  es.addEventListener('action:triggered', (e) => {
    try {
      const payload = JSON.parse((e as MessageEvent).data);
      if (payload.senderId !== clientId) {
        handlers.onAction?.(payload);
      }
    } catch {
      // ignore
    }
  });

  es.addEventListener('clip:added', (e) => {
    try {
      const payload = JSON.parse((e as MessageEvent).data);
      if (payload.clip) handlers.onClipAdded?.(payload.clip);
    } catch {
      // ignore
    }
  });

  es.addEventListener('clip:removed', (e) => {
    try {
      const payload = JSON.parse((e as MessageEvent).data);
      if (payload.clipId) handlers.onClipRemoved?.(payload.clipId);
    } catch {
      // ignore
    }
  });

  es.addEventListener('presence', (e) => {
    try {
      handlers.onPresence?.(JSON.parse((e as MessageEvent).data));
    } catch {
      // ignore
    }
  });

  return () => {
    es.close();
  };
}
