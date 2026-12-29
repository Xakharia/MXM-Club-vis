import express from 'express';
import path from 'path';
import fs from 'fs';
import os from 'os';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

// CORS for standalone Capacitor APKs connecting to this hosted server URL
app.use('/api/remote', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Client-Id');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json({ limit: '2mb' }));

// ============================================================
// Real-time TV ↔ Phone Remote Control Relay (SSE + HTTP Upload)
// ============================================================
interface RemoteClipMeta {
  id: string;
  name: string;
  type: 'video' | 'gif';
  mimeType: string;
  ext: string;
  fileSize: number;
  tileIndex?: number;
  url: string;
  filePath: string;
  createdAt: number;
}

interface RemoteSSEClient {
  id: string;
  role: 'tv' | 'phone';
  res: express.Response;
}

interface RemoteEventRecord {
  seq: number;
  event: string;
  payload: unknown;
}

interface RemoteRoom {
  code: string;
  state: Record<string, any>;
  clips: RemoteClipMeta[];
  clients: Set<RemoteSSEClient>;
  events: RemoteEventRecord[];
  seq: number;
  activePollers: Map<string, { role: 'tv' | 'phone'; lastSeen: number }>;
  createdAt: number;
  lastActivityAt: number;
}

const REMOTE_UPLOAD_ROOT = path.join(os.tmpdir(), 'clubviz-remote-videos');
const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB
const ROOM_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const ALLOWED_EXTENSIONS = new Map<string, { mime: string; type: 'video' | 'gif' }>([
  ['.mp4', { mime: 'video/mp4', type: 'video' }],
  ['.webm', { mime: 'video/webm', type: 'video' }],
  ['.mov', { mime: 'video/quicktime', type: 'video' }],
  ['.m4v', { mime: 'video/mp4', type: 'video' }],
  ['.gif', { mime: 'image/gif', type: 'gif' }],
]);

const remoteRooms = new Map<string, RemoteRoom>();

try {
  fs.mkdirSync(REMOTE_UPLOAD_ROOT, { recursive: true });
} catch (err) {
  console.warn('Could not initialize remote upload directory:', err);
}

function normalizeCode(raw: unknown): string {
  return String(raw || '').replace(/\D/g, '').slice(0, 6);
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 25; attempt++) {
    const code = String(crypto.randomInt(100000, 1000000));
    if (!remoteRooms.has(code)) return code;
  }
  return String(Date.now()).slice(-6);
}

function getOrCreateRoom(requestedCode?: string): RemoteRoom {
  const clean = normalizeCode(requestedCode);
  if (clean.length === 6 && remoteRooms.has(clean)) {
    const existing = remoteRooms.get(clean)!;
    existing.lastActivityAt = Date.now();
    return existing;
  }
  const code = clean.length === 6 ? clean : generateRoomCode();
  const room: RemoteRoom = {
    code,
    state: {},
    clips: [],
    clients: new Set(),
    events: [],
    seq: 0,
    activePollers: new Map(),
    createdAt: Date.now(),
    lastActivityAt: Date.now(),
  };
  remoteRooms.set(code, room);
  return room;
}

function getPresence(room: RemoteRoom) {
  const now = Date.now();
  const tvIds = new Set<string>();
  const phoneIds = new Set<string>();
  for (const client of room.clients) {
    if (client.role === 'tv') tvIds.add(client.id);
    else phoneIds.add(client.id);
  }
  for (const [id, info] of room.activePollers.entries()) {
    if (now - info.lastSeen > 8000) {
      room.activePollers.delete(id);
      continue;
    }
    if (info.role === 'tv') tvIds.add(id);
    else phoneIds.add(id);
  }
  return {
    tvConnected: tvIds.size > 0,
    tvCount: tvIds.size,
    phoneCount: phoneIds.size,
  };
}

function serializeClip(clip: RemoteClipMeta) {
  const { filePath: _omit, ...publicMeta } = clip;
  return publicMeta;
}

function broadcast(room: RemoteRoom, event: string, payload: unknown, excludeClientId?: string) {
  room.seq += 1;
  room.events.push({ seq: room.seq, event, payload });
  if (room.events.length > 100) {
    room.events.splice(0, room.events.length - 100);
  }
  const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of room.clients) {
    if (excludeClientId && client.id === excludeClientId) continue;
    try {
      client.res.write(data);
    } catch {
      room.clients.delete(client);
    }
  }
}

function deleteRoomFiles(room: RemoteRoom) {
  const roomDir = path.join(REMOTE_UPLOAD_ROOT, room.code);
  try {
    fs.rmSync(roomDir, { recursive: true, force: true });
  } catch {
    // ignore cleanup failures
  }
}

// Periodic cleanup of stale rooms & temp uploaded videos
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of remoteRooms.entries()) {
    if (room.clients.size === 0 && now - room.lastActivityAt > ROOM_TTL_MS) {
      deleteRoomFiles(room);
      remoteRooms.delete(code);
    }
  }
}, 15 * 60 * 1000).unref();

// Keep SSE connections alive through proxies
setInterval(() => {
  for (const room of remoteRooms.values()) {
    for (const client of room.clients) {
      try {
        client.res.write(': keepalive\n\n');
      } catch {
        room.clients.delete(client);
      }
    }
  }
}, 20000).unref();

// Create or reconnect a TV room
app.post('/api/remote/create', (req, res) => {
  const room = getOrCreateRoom(req.body?.code);
  if (req.body?.state && typeof req.body.state === 'object') {
    room.state = { ...room.state, ...req.body.state };
  }
  return res.json({
    code: room.code,
    state: room.state,
    clips: room.clips.map(serializeClip),
    presence: getPresence(room),
  });
});

// Get room state & clip list
app.get('/api/remote/state', (req, res) => {
  const code = normalizeCode(req.query.code);
  if (code.length !== 6) {
    return res.status(400).json({ error: 'Valid 6-digit pairing code is required.' });
  }
  const room = remoteRooms.get(code);
  if (!room) {
    return res.status(404).json({ error: 'Pairing code not found. Make sure the TV app is open.' });
  }
  room.lastActivityAt = Date.now();
  return res.json({
    code: room.code,
    state: room.state,
    clips: room.clips.map(serializeClip),
    presence: getPresence(room),
  });
});

// Real-time SSE stream for TV and phone clients
app.get('/api/remote/stream', (req, res) => {
  const code = normalizeCode(req.query.code);
  const role: 'tv' | 'phone' = req.query.role === 'tv' ? 'tv' : 'phone';
  const clientId = String(req.query.clientId || crypto.randomUUID());

  if (code.length !== 6) {
    return res.status(400).json({ error: 'Valid 6-digit pairing code is required.' });
  }

  const room = role === 'tv' ? getOrCreateRoom(code) : remoteRooms.get(code);
  if (!room) {
    return res.status(404).json({ error: 'Pairing code not found. Open TV Remote on the TV first.' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const client: RemoteSSEClient = { id: clientId, role, res };
  room.clients.add(client);
  room.lastActivityAt = Date.now();

  const presence = getPresence(room);
  res.write(
    `event: sync\ndata: ${JSON.stringify({
      code: room.code,
      state: room.state,
      clips: room.clips.map(serializeClip),
      presence,
    })}\n\n`
  );
  broadcast(room, 'presence', presence, clientId);

  req.on('close', () => {
    room.clients.delete(client);
    room.lastActivityAt = Date.now();
    broadcast(room, 'presence', getPresence(room));
  });
});

// Lightweight polling endpoint (matches the embedded Android TV local WiFi server)
app.get('/api/remote/poll', (req, res) => {
  const code = normalizeCode(req.query.code);
  const role: 'tv' | 'phone' = req.query.role === 'tv' ? 'tv' : 'phone';
  const clientId = String(req.query.clientId || '');
  const since = Number(req.query.since || 0);

  if (code.length !== 6) {
    return res.status(400).json({ error: 'Valid 6-digit pairing code is required.' });
  }
  const room = role === 'tv' ? getOrCreateRoom(code) : remoteRooms.get(code);
  if (!room) {
    return res.status(404).json({ error: 'Pairing code not found.' });
  }
  if (clientId) {
    room.activePollers.set(clientId, { role, lastSeen: Date.now() });
  }
  room.lastActivityAt = Date.now();
  const events = room.events.filter((ev) => ev.seq > since);
  return res.json({
    code: room.code,
    seq: room.seq,
    state: room.state,
    clips: room.clips.map(serializeClip),
    presence: getPresence(room),
    events,
  });
});

// Update room state and/or trigger an immediate action on the TV
app.post('/api/remote/state', (req, res) => {
  const code = normalizeCode(req.body?.code);
  const clientId = String(req.body?.clientId || req.headers['x-client-id'] || '');
  const patch = req.body?.patch;
  const action = req.body?.action;

  if (code.length !== 6) {
    return res.status(400).json({ error: 'Valid 6-digit pairing code is required.' });
  }
  const room = remoteRooms.get(code);
  if (!room) {
    return res.status(404).json({ error: 'Room not found.' });
  }
  room.lastActivityAt = Date.now();

  if (patch && typeof patch === 'object') {
    room.state = {
      ...room.state,
      ...patch,
      ...(patch.tmConfig && room.state.tmConfig
        ? { tmConfig: { ...room.state.tmConfig, ...patch.tmConfig } }
        : {}),
    };
    broadcast(room, 'state:updated', { patch, state: room.state, senderId: clientId }, clientId);
  }

  if (action && typeof action === 'object' && typeof action.type === 'string') {
    broadcast(room, 'action:triggered', { action, senderId: clientId }, clientId);
  }

  return res.json({
    ok: true,
    state: room.state,
    presence: getPresence(room),
  });
});

// Upload a video or GIF from phone directly to the TV room (streamed to disk)
app.post('/api/remote/upload-video', (req, res) => {
  const code = normalizeCode(req.query.code);
  if (code.length !== 6) {
    return res.status(400).json({ error: 'Valid 6-digit pairing code is required.' });
  }
  const room = remoteRooms.get(code);
  if (!room) {
    return res.status(404).json({ error: 'Pairing code not found.' });
  }

  const rawName = String(req.query.name || 'Phone Video').trim().slice(0, 80);
  const safeName = rawName.replace(/[<>:"/\\|?*\x00-\x1f]/g, '').trim() || 'Phone Video';
  const rawExt = path.extname(String(req.query.filename || req.query.ext || '.mp4')).toLowerCase();
  const extInfo = ALLOWED_EXTENSIONS.get(rawExt) || ALLOWED_EXTENSIONS.get('.mp4')!;
  const safeExt = ALLOWED_EXTENSIONS.has(rawExt) ? rawExt : '.mp4';

  const tileParam = req.query.tileIndex !== undefined ? Number(req.query.tileIndex) : undefined;
  const tileIndex =
    tileParam !== undefined && Number.isInteger(tileParam) && tileParam >= 0 && tileParam <= 2
      ? tileParam
      : undefined;

  const clipId = `remote-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const roomDir = path.join(REMOTE_UPLOAD_ROOT, code);
  fs.mkdirSync(roomDir, { recursive: true });
  const filePath = path.join(roomDir, `${clipId}${safeExt}`);

  const writeStream = fs.createWriteStream(filePath);
  let bytesWritten = 0;
  let aborted = false;

  req.on('data', (chunk: Buffer) => {
    bytesWritten += chunk.length;
    if (bytesWritten > MAX_VIDEO_BYTES && !aborted) {
      aborted = true;
      writeStream.destroy();
      try {
        fs.unlinkSync(filePath);
      } catch {
        // ignore
      }
      if (!res.headersSent) {
        res.status(413).json({ error: 'Video exceeds maximum size of 100 MB.' });
      }
      req.destroy();
    }
  });

  req.on('error', () => {
    aborted = true;
    writeStream.destroy();
    try {
      fs.unlinkSync(filePath);
    } catch {
      // ignore
    }
  });

  writeStream.on('error', (err) => {
    aborted = true;
    console.error('Remote video upload write error:', err);
    try {
      fs.unlinkSync(filePath);
    } catch {
      // ignore
    }
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to save uploaded video.' });
    }
  });

  writeStream.on('finish', () => {
    if (aborted) return;
    if (bytesWritten === 0) {
      try {
        fs.unlinkSync(filePath);
      } catch {
        // ignore
      }
      return res.status(400).json({ error: 'Empty file received.' });
    }

    const finalizeClip = (finalPath: string, finalMime: string, finalExt: string, finalSize: number) => {
      const clip: RemoteClipMeta = {
        id: clipId,
        name: safeName,
        type: extInfo.type,
        mimeType: finalMime,
        ext: finalExt,
        fileSize: finalSize,
        tileIndex,
        url: `/api/remote/video/${code}/${clipId}`,
        filePath: finalPath,
        createdAt: Date.now(),
      };

      room.clips.unshift(clip);
      // Keep at most 20 uploaded clips per room to prevent unbounded disk usage
      while (room.clips.length > 20) {
        const oldest = room.clips.pop();
        if (oldest) {
          try {
            fs.unlinkSync(oldest.filePath);
          } catch {
            // ignore
          }
        }
      }
      room.lastActivityAt = Date.now();

      const publicClip = serializeClip(clip);
      broadcast(room, 'clip:added', { clip: publicClip });
      return res.status(201).json({ ok: true, clip: publicClip });
    };

    // Transcode uploaded videos to TV-universal H.264 Baseline yuv420p max 720p when ffmpeg is available
    if (extInfo.type === 'video') {
      const transcodedPath = path.join(roomDir, `${clipId}-tv.mp4`);
      execFile(
        'ffmpeg',
        [
          '-y',
          '-i', filePath,
          '-vf', "scale='if(gt(iw,ih),min(720,iw),-2)':'if(gt(iw,ih),-2,min(720,ih))',format=yuv420p",
          '-c:v', 'libx264',
          '-profile:v', 'baseline',
          '-level', '3.1',
          '-preset', 'veryfast',
          '-crf', '25',
          '-maxrate', '1600k',
          '-bufsize', '3200k',
          '-color_primaries', 'bt709',
          '-color_trc', 'bt709',
          '-colorspace', 'bt709',
          '-an',
          '-movflags', '+faststart',
          transcodedPath,
        ],
        { timeout: 45000 },
        (err) => {
          if (!err && fs.existsSync(transcodedPath)) {
            try {
              const stat = fs.statSync(transcodedPath);
              if (stat.size > 0) {
                fs.unlinkSync(filePath);
                finalizeClip(transcodedPath, 'video/mp4', '.mp4', stat.size);
                return;
              }
            } catch {
              // fallback to raw upload below
            }
          }
          try {
            if (fs.existsSync(transcodedPath)) fs.unlinkSync(transcodedPath);
          } catch {
            // ignore
          }
          finalizeClip(filePath, extInfo.mime, safeExt, bytesWritten);
        }
      );
      return;
    }

    finalizeClip(filePath, extInfo.mime, safeExt, bytesWritten);
  });

  req.pipe(writeStream);
});

// Stream an uploaded remote video with byte-range support (for Android TV <video>)
app.get('/api/remote/video/:code/:clipId', (req, res) => {
  const code = normalizeCode(req.params.code);
  const clipId = String(req.params.clipId || '');
  const room = remoteRooms.get(code);
  const clip = room?.clips.find((c) => c.id === clipId);
  if (!room || !clip || !fs.existsSync(clip.filePath)) {
    return res.status(404).json({ error: 'Video not found.' });
  }

  const stat = fs.statSync(clip.filePath);
  const fileSize = stat.size;
  const range = req.headers.range;

  res.setHeader('Content-Type', clip.mimeType);
  res.setHeader('Accept-Ranges', 'bytes');

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    if (Number.isNaN(start) || start >= fileSize || end >= fileSize || start > end) {
      res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
      return;
    }
    const chunkSize = end - start + 1;
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
    res.setHeader('Content-Length', String(chunkSize));
    fs.createReadStream(clip.filePath, { start, end }).pipe(res);
  } else {
    res.setHeader('Content-Length', String(fileSize));
    fs.createReadStream(clip.filePath).pipe(res);
  }
});

// Remove an uploaded remote video from the room
app.delete('/api/remote/video/:code/:clipId', (req, res) => {
  const code = normalizeCode(req.params.code);
  const clipId = String(req.params.clipId || '');
  const room = remoteRooms.get(code);
  if (!room) {
    return res.status(404).json({ error: 'Room not found.' });
  }
  const idx = room.clips.findIndex((c) => c.id === clipId);
  if (idx === -1) {
    return res.json({ ok: true });
  }
  const [removed] = room.clips.splice(idx, 1);
  try {
    fs.unlinkSync(removed.filePath);
  } catch {
    // ignore
  }
  room.lastActivityAt = Date.now();
  broadcast(room, 'clip:removed', { clipId });
  return res.json({ ok: true });
});

// ============================================================
// Server-side Gemini AI Theme Generator
// ============================================================
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.post('/api/ai/generate-theme', async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key not configured on server',
        fallback: true,
      });
    }

    const systemInstruction = `You are a world-class audio-visual synthesizer and generative visuals designer for elite electronic music clubs, warehouse raves, and music festivals.
Generate a structured club visualizer theme specification based on the user's creative vision.
Return exclusively a JSON object matching the requested schema.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: `Design an audio-reactive visualizer theme for this vision: "${prompt}". Choose vibrant, high-contrast neon/club color palettes, harmonious reactive physics, geometry, particle shapes, and energetic movement.`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: 'Creative evocative theme name, 2-5 words' },
            description: { type: Type.STRING, description: 'Short sensory description of what this theme depicts' },
            backgroundColor: { type: Type.STRING, description: 'Deep dark hex color for canvas background e.g. #020208' },
            palette: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Array of 5 vibrant neon/glow hex colors e.g. ["#00f0ff", "#ff007f", "#7928ca", "#00ff88", "#ffe600"]',
            },
            geometry: {
              type: Type.STRING,
              description: 'Primary visual layout: one of tunnel, particles_orbit, waveform_mesh, mandala_fractal, matrix_cascade, aurora_waves, plasma_blobs, equalizer_pillars, sound_rings',
            },
            particleShape: {
              type: Type.STRING,
              description: 'Shape of drawing elements: circle, diamond, star, laser_line, or glyph',
            },
            elementCount: { type: Type.INTEGER, description: 'Number of geometric entities or particles (between 25 and 140)' },
            speed: { type: Type.NUMBER, description: 'Animation base speed multiplier (0.5 to 2.5)' },
            trailPersistence: { type: Type.NUMBER, description: 'Motion trail persistence (0.1 to 0.7)' },
            glowIntensity: { type: Type.NUMBER, description: 'Glow amount (0.2 to 1.0)' },
            symmetry: { type: Type.INTEGER, description: 'Kaleidoscopic symmetry slices (1 to 12)' },
            bassReaction: {
              type: Type.STRING,
              description: 'Reaction to bass: expand, rotate_fast, shockwave, color_shift, jitter, or bounce',
            },
            beatReaction: {
              type: Type.STRING,
              description: 'Reaction to beat pulse: flash, pulse_particles, invert, spawn_burst, or orbit_snap',
            },
            kickReaction: {
              type: Type.STRING,
              description: 'Reaction to kick drum: camera_shake, heavy_ripple, strobe_glow, or zoom_punch',
            },
            trebleReaction: {
              type: Type.STRING,
              description: 'Reaction to high/treble: sparkle, line_jitter, frequency_ribbons, or shimmer',
            },
            blendMode: {
              type: Type.STRING,
              description: 'Canvas globalCompositeOperation: lighter, screen, or source-over',
            },
            wireframe: { type: Type.BOOLEAN, description: 'Whether wireframe lines or filled elements predominate' },
            lineThickness: { type: Type.NUMBER, description: 'Stroke line width in pixels (1 to 5)' },
            audioScale: { type: Type.NUMBER, description: 'Responsiveness factor to audio energy (1.0 to 2.5)' },
          },
          required: [
            'name', 'description', 'backgroundColor', 'palette', 'geometry',
            'particleShape', 'elementCount', 'speed', 'trailPersistence', 'glowIntensity',
            'symmetry', 'bassReaction', 'beatReaction', 'kickReaction', 'trebleReaction',
            'blendMode', 'wireframe', 'lineThickness', 'audioScale',
          ],
        },
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error('No response from Gemini API');
    }
    const themeData = JSON.parse(text);
    return res.json({ success: true, theme: themeData });
  } catch (err: any) {
    console.error('Error generating AI visualizer theme:', err);
    return res.status(500).json({ error: err.message || 'Failed to generate theme with AI' });
  }
});

// Explicitly serve Web App Manifest with correct MIME type for PWABuilder & browsers
app.get(['/manifest.json', '/manifest.webmanifest'], (_req, res) => {
  res.setHeader('Content-Type', 'application/manifest+json');
  const manifestPath = path.resolve(__dirname, 'public', 'manifest.json');
  res.sendFile(manifestPath);
});

// Serve built-in dancer videos directly with proper Content-Type and byte-range support
app.use('/videos', express.static(path.resolve(__dirname, 'public', 'videos')));

// Dev vs Prod Vite handling
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      plugins: [
        {
          name: 'disable-hmr-client-ws',
          enforce: 'post',
          transform(code, id) {
            if (id.includes('vite/dist/client/client.mjs')) {
              return {
                code: code.replace(
                  'transport.connect(createHMRHandler(handleMessage));',
                  '/* HMR WebSocket connection disabled */'
                ),
                map: null,
              };
            }
          },
        },
      ],
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(port, () => {
    console.log(`Club Visualizer server running at http://localhost:${port}`);
  });
}

startServer();
