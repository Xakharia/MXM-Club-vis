import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

// Initialize server-side Gemini client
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

// Endpoint to generate a custom visualizer theme with Gemini AI
app.post('/api/ai/generate-theme', async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    if (!ai) {
      return res.status(503).json({ 
        error: 'Gemini API key not configured on server',
        fallback: true 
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
              description: 'Array of 5 vibrant neon/glow hex colors e.g. ["#00f0ff", "#ff007f", "#7928ca", "#00ff88", "#ffe600"]'
            },
            geometry: {
              type: Type.STRING,
              description: 'Primary visual layout: one of tunnel, particles_orbit, waveform_mesh, mandala_fractal, matrix_cascade, aurora_waves, plasma_blobs, equalizer_pillars, sound_rings'
            },
            particleShape: {
              type: Type.STRING,
              description: 'Shape of drawing elements: circle, diamond, star, laser_line, or glyph'
            },
            elementCount: { type: Type.INTEGER, description: 'Number of geometric entities or particles (between 25 and 140)' },
            speed: { type: Type.NUMBER, description: 'Animation base speed multiplier (0.5 to 2.5)' },
            trailPersistence: { type: Type.NUMBER, description: 'Motion trail persistence (0.1 to 0.7)' },
            glowIntensity: { type: Type.NUMBER, description: 'Glow amount (0.2 to 1.0)' },
            symmetry: { type: Type.INTEGER, description: 'Kaleidoscopic symmetry slices (1 to 12)' },
            bassReaction: {
              type: Type.STRING,
              description: 'Reaction to bass: expand, rotate_fast, shockwave, color_shift, jitter, or bounce'
            },
            beatReaction: {
              type: Type.STRING,
              description: 'Reaction to beat pulse: flash, pulse_particles, invert, spawn_burst, or orbit_snap'
            },
            kickReaction: {
              type: Type.STRING,
              description: 'Reaction to kick drum: camera_shake, heavy_ripple, strobe_glow, or zoom_punch'
            },
            trebleReaction: {
              type: Type.STRING,
              description: 'Reaction to high/treble: sparkle, line_jitter, frequency_ribbons, or shimmer'
            },
            blendMode: {
              type: Type.STRING,
              description: 'Canvas globalCompositeOperation: lighter, screen, or source-over'
            },
            wireframe: { type: Type.BOOLEAN, description: 'Whether wireframe lines or filled elements predominate' },
            lineThickness: { type: Type.NUMBER, description: 'Stroke line width in pixels (1 to 5)' },
            audioScale: { type: Type.NUMBER, description: 'Responsiveness factor to audio energy (1.0 to 2.5)' }
          },
          required: [
            'name', 'description', 'backgroundColor', 'palette', 'geometry',
            'particleShape', 'elementCount', 'speed', 'trailPersistence', 'glowIntensity',
            'symmetry', 'bassReaction', 'beatReaction', 'kickReaction', 'trebleReaction',
            'blendMode', 'wireframe', 'lineThickness', 'audioScale'
          ]
        }
      }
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
