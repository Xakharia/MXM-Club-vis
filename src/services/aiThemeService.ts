import { AIThemeConfig, AIThemeGeometry } from '../types/visualizer';
import { DEFAULT_AI_THEME } from '../visuals/themes/AITheme';

const SAVED_AI_THEMES_KEY = 'club_ai_saved_themes_v1';

export const SAMPLE_AI_PROMPTS = [
  'Hyper-dimensional neon wormhole with sound-reactive twisting tentacles, holographic plasma rings, and ultraviolet stardust',
  '80s Outrun synthwave sunset grid with glowing wireframe mountains and neon horizon sun pumping to bass kicks',
  'Deep ocean bioluminescent jellyfish and electric coral pulsing with golden ambient frequencies',
  'Sacred geometry mandala kaleidoscope with spinning golden fractals and kaleidoscopic stardust',
  'Cyberpunk digital matrix rain storm with glowing kanji glyphs and electric purple lightning',
  'Acid techno laser labyrinth with high-frequency strobe pillars and emerald mirrors',
  'Interstellar black hole accretion disk with sound-reactive gravitational lensing and plasma flares',
];

// Algorithmic offline synthesizer ensuring the user gets an instant theme even without network/API
export function synthesizeProceduralTheme(prompt: string): AIThemeConfig {
  const pLower = prompt.toLowerCase();

  // Determine geometry
  let geometry: AIThemeGeometry = 'tunnel';
  if (pLower.includes('matrix') || pLower.includes('rain') || pLower.includes('code') || pLower.includes('digital')) {
    geometry = 'matrix_cascade';
  } else if (pLower.includes('mandala') || pLower.includes('sacred') || pLower.includes('kaleidoscope') || pLower.includes('fractal')) {
    geometry = 'mandala_fractal';
  } else if (pLower.includes('wave') || pLower.includes('ocean') || pLower.includes('synthwave') || pLower.includes('ribbon')) {
    geometry = 'waveform_mesh';
  } else if (pLower.includes('particle') || pLower.includes('star') || pLower.includes('stardust') || pLower.includes('orbit')) {
    geometry = 'particles_orbit';
  } else if (pLower.includes('aurora') || pLower.includes('cloud') || pLower.includes('nebula') || pLower.includes('fluid')) {
    geometry = 'aurora_waves';
  } else if (pLower.includes('plasma') || pLower.includes('blob') || pLower.includes('electric') || pLower.includes('lightning')) {
    geometry = 'plasma_blobs';
  } else if (pLower.includes('pillar') || pLower.includes('equalizer') || pLower.includes('bars') || pLower.includes('city')) {
    geometry = 'equalizer_pillars';
  } else if (pLower.includes('ring') || pLower.includes('sonar') || pLower.includes('circle') || pLower.includes('pulse')) {
    geometry = 'sound_rings';
  }

  // Determine palette
  let palette = ['#00f0ff', '#ff007f', '#7928ca', '#00ff88', '#ffe600'];
  let bg = '#020108';

  if (pLower.includes('ocean') || pLower.includes('water') || pLower.includes('aqua')) {
    palette = ['#00e5ff', '#0077b6', '#0096c7', '#48cae4', '#ade8f4'];
    bg = '#010c14';
  } else if (pLower.includes('synthwave') || pLower.includes('retro') || pLower.includes('80s') || pLower.includes('outrun')) {
    palette = ['#ff007f', '#7928ca', '#00f0ff', '#ffbe0b', '#fb5607'];
    bg = '#0e0417';
  } else if (pLower.includes('acid') || pLower.includes('matrix') || pLower.includes('cyber')) {
    palette = ['#00ff66', '#00f0ff', '#39ff14', '#0d5c22', '#70e000'];
    bg = '#010d05';
  } else if (pLower.includes('gold') || pLower.includes('solar') || pLower.includes('sun') || pLower.includes('sacred')) {
    palette = ['#ffd700', '#ffaa00', '#ff5400', '#ffe600', '#fff3b0'];
    bg = '#0f0801';
  } else if (pLower.includes('dark') || pLower.includes('industrial') || pLower.includes('techno') || pLower.includes('berghain')) {
    palette = ['#ffffff', '#00f0ff', '#ff1744', '#707070', '#303030'];
    bg = '#000000';
  }

  // Generate catchy name
  const words = prompt.split(/\s+/).filter(w => w.length > 2);
  const keyword = words[Math.floor(Math.random() * words.length)] || 'Cosmic';
  const capKeyword = keyword.charAt(0).toUpperCase() + keyword.slice(1).replace(/[^a-zA-Z]/g, '');
  const title = `${capKeyword} ${geometry.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}`;

  return {
    id: `ai_theme_${Date.now()}`,
    name: title,
    prompt,
    description: `AI synthesized theme matching "${prompt}". Rendered with reactive ${geometry} geometry and dynamic sound blending.`,
    backgroundColor: bg,
    palette,
    geometry,
    particleShape: pLower.includes('star') ? 'star' : pLower.includes('diamond') ? 'diamond' : 'circle',
    elementCount: 60,
    speed: 1.3,
    trailPersistence: 0.35,
    glowIntensity: 0.8,
    symmetry: geometry === 'mandala_fractal' ? 8 : 6,
    bassReaction: 'expand',
    beatReaction: 'pulse_particles',
    kickReaction: 'camera_shake',
    trebleReaction: 'sparkle',
    blendMode: 'lighter',
    wireframe: true,
    lineThickness: 2,
    audioScale: 1.5,
    createdAt: Date.now(),
    isLiked: false,
  };
}

export class AIThemeService {
  public static async generateTheme(prompt: string): Promise<AIThemeConfig> {
    try {
      const res = await fetch('/api/ai/generate-theme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });

      if (!res.ok) {
        throw new Error(`Server status ${res.status}`);
      }

      const data = await res.json();
      if (data && data.success && data.theme) {
        const theme: AIThemeConfig = {
          ...data.theme,
          id: `ai_theme_${Date.now()}`,
          prompt,
          createdAt: Date.now(),
          isLiked: false,
        };
        return theme;
      }
      throw new Error('Invalid theme response schema');
    } catch (err) {
      console.warn('Backend AI generation unavailable or returned error, utilizing procedural synthesizer:', err);
      // Seamlessly generate high-quality theme locally
      return synthesizeProceduralTheme(prompt);
    }
  }

  public static loadSavedThemes(): AIThemeConfig[] {
    try {
      const stored = localStorage.getItem(SAVED_AI_THEMES_KEY);
      if (stored) {
        const list = JSON.parse(stored);
        if (Array.isArray(list) && list.length > 0) {
          return list;
        }
      }
    } catch {
      // fallback
    }
    return [DEFAULT_AI_THEME];
  }

  public static saveTheme(theme: AIThemeConfig): AIThemeConfig[] {
    const list = AIThemeService.loadSavedThemes();
    const existingIdx = list.findIndex(t => t.id === theme.id);
    let updated: AIThemeConfig[];
    if (existingIdx >= 0) {
      updated = [...list];
      updated[existingIdx] = theme;
    } else {
      updated = [theme, ...list];
    }
    localStorage.setItem(SAVED_AI_THEMES_KEY, JSON.stringify(updated));
    return updated;
  }

  public static deleteTheme(id: string): AIThemeConfig[] {
    const list = AIThemeService.loadSavedThemes();
    const updated = list.filter(t => t.id !== id);
    const final = updated.length > 0 ? updated : [DEFAULT_AI_THEME];
    localStorage.setItem(SAVED_AI_THEMES_KEY, JSON.stringify(final));
    return final;
  }

  public static toggleLikeTheme(id: string): AIThemeConfig[] {
    const list = AIThemeService.loadSavedThemes();
    const updated = list.map(t => {
      if (t.id === id) {
        return { ...t, isLiked: !t.isLiked };
      }
      return t;
    });
    localStorage.setItem(SAVED_AI_THEMES_KEY, JSON.stringify(updated));
    return updated;
  }
}
