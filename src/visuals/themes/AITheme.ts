import { VisualTheme, VisualThemeRenderContext } from '../ThemeEngine';
import { AIThemeConfig } from '../../types/visualizer';

export const DEFAULT_AI_THEME: AIThemeConfig = {
  id: 'builtin_ai_odyssey',
  name: 'Cosmic Neon Odyssey',
  prompt: 'Hyper-dimensional neon wormhole with sound-reactive twisting tentacles, holographic plasma rings, and ultraviolet stardust',
  description: 'Deep cosmic hyperspace portal warping through neon geometry with reactive bass gravity and kaleidoscopic stardust.',
  backgroundColor: '#04020a',
  palette: ['#00f0ff', '#ff007f', '#7928ca', '#00ff88', '#ffe600'],
  geometry: 'tunnel',
  particleShape: 'star',
  elementCount: 64,
  speed: 1.4,
  trailPersistence: 0.35,
  glowIntensity: 0.85,
  symmetry: 6,
  bassReaction: 'expand',
  beatReaction: 'pulse_particles',
  kickReaction: 'camera_shake',
  trebleReaction: 'sparkle',
  blendMode: 'lighter',
  wireframe: true,
  lineThickness: 2,
  audioScale: 1.6,
  createdAt: 1700000000000,
  isLiked: true,
};

// Particle state cache for physics simulation
interface AIParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  size: number;
  colorIdx: number;
  angle: number;
  orbitRadius: number;
  phase: number;
}

export class AITheme implements VisualTheme {
  public readonly id = 'ai_theme';
  public readonly name = 'AI Visualizer';
  public readonly description = 'Custom AI-generated generative sound-reactive visualizer crafted to your exact imagination.';

  public config: AIThemeConfig = { ...DEFAULT_AI_THEME };
  private particles: AIParticle[] = [];
  private particleCountInitialized = 0;
  private cameraShakeOffset = { x: 0, y: 0 };

  constructor(initialConfig?: AIThemeConfig) {
    if (initialConfig) {
      this.config = initialConfig;
    }
    this.initParticles(this.config.elementCount);
  }

  public setConfig(newConfig: AIThemeConfig): void {
    this.config = newConfig;
    this.initParticles(newConfig.elementCount);
  }

  private initParticles(count: number): void {
    this.particles = [];
    const safeCount = Math.max(16, Math.min(count, 180));
    for (let i = 0; i < safeCount; i++) {
      this.particles.push({
        x: (Math.random() - 0.5) * 800,
        y: (Math.random() - 0.5) * 800,
        z: Math.random() * 1000 + 50,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        size: Math.random() * 4 + 1.5,
        colorIdx: i % (this.config.palette.length || 5),
        angle: (i / safeCount) * Math.PI * 2,
        orbitRadius: Math.random() * 300 + 40,
        phase: Math.random() * Math.PI * 2,
      });
    }
    this.particleCountInitialized = safeCount;
  }

  public render(context: VisualThemeRenderContext): void {
    const { ctx, width, height, features, elapsedTime, deltaTime, motionBlur } = context;
    const cfg = context.aiThemeConfig || this.config;

    // Re-init particles if count changed
    if (this.particleCountInitialized !== cfg.elementCount) {
      this.initParticles(cfg.elementCount);
    }

    // Audio-reactive scale multipliers
    const bass = features.bass * cfg.audioScale;
    const mid = features.mid * cfg.audioScale;
    const high = features.high * cfg.audioScale;
    const kick = features.kickPulse * cfg.audioScale;
    const beat = features.beatPulse * cfg.audioScale;
    const energy = features.energy * cfg.audioScale;

    // Camera shake on kick
    if (cfg.kickReaction === 'camera_shake' && features.isKick) {
      this.cameraShakeOffset = {
        x: (Math.random() - 0.5) * 14 * kick,
        y: (Math.random() - 0.5) * 14 * kick,
      };
    } else {
      this.cameraShakeOffset.x *= 0.85;
      this.cameraShakeOffset.y *= 0.85;
    }

    // Trail persistence / motion blur clear
    if (!context.backgroundAlreadyCleared && motionBlur <= 0) {
      ctx.fillStyle = cfg.backgroundColor || '#000000';
      ctx.fillRect(0, 0, width, height);
    }

    ctx.save();
    ctx.translate(width / 2 + this.cameraShakeOffset.x, height / 2 + this.cameraShakeOffset.y);

    // Apply globalCompositeOperation
    if (cfg.blendMode) {
      ctx.globalCompositeOperation = cfg.blendMode;
    }

    // Setup Glow
    if (cfg.glowIntensity > 0) {
      ctx.shadowBlur = Math.round(15 * cfg.glowIntensity * (1 + beat * 0.5));
    }

    const palette = cfg.palette && cfg.palette.length > 0 
      ? cfg.palette 
      : ['#00f0ff', '#ff007f', '#7928ca', '#00ff88', '#ffe600'];

    // Render based on geometry
    switch (cfg.geometry) {
      case 'tunnel':
        this.renderTunnel(ctx, width, height, cfg, palette, elapsedTime, bass, kick, beat, high);
        break;
      case 'particles_orbit':
        this.renderParticlesOrbit(ctx, cfg, palette, elapsedTime, deltaTime, bass, kick, beat, high, energy);
        break;
      case 'waveform_mesh':
        this.renderWaveformMesh(ctx, width, height, cfg, palette, features, elapsedTime, bass, kick);
        break;
      case 'mandala_fractal':
        this.renderMandala(ctx, width, height, cfg, palette, elapsedTime, bass, kick, beat, high);
        break;
      case 'matrix_cascade':
        this.renderMatrixCascade(ctx, width, height, cfg, palette, elapsedTime, bass, high);
        break;
      case 'aurora_waves':
        this.renderAuroraWaves(ctx, width, height, cfg, palette, elapsedTime, bass, mid, high);
        break;
      case 'plasma_blobs':
        this.renderPlasmaBlobs(ctx, width, height, cfg, palette, elapsedTime, bass, kick, beat);
        break;
      case 'equalizer_pillars':
        this.renderEqualizerPillars(ctx, width, height, cfg, palette, features, elapsedTime, bass, kick);
        break;
      case 'sound_rings':
      default:
        this.renderSoundRings(ctx, width, height, cfg, palette, elapsedTime, bass, kick, beat, high);
        break;
    }

    // Secondary layer: Treble Sparkle or Stardust Overlay if trebleReaction is sparkle
    if (cfg.trebleReaction === 'sparkle' && high > 0.3) {
      this.renderTrebleSparkles(ctx, cfg, palette, high);
    }

    ctx.restore();
  }

  // 1. Hyperspace / Neon Tunnel
  private renderTunnel(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cfg: AIThemeConfig,
    palette: string[],
    time: number,
    bass: number,
    kick: number,
    beat: number,
    high: number
  ): void {
    const maxRadius = Math.max(width, height) * 0.75;
    const ringCount = Math.min(cfg.elementCount, 40);
    const speed = cfg.speed * (1 + bass * 0.8);
    const zoomPunch = cfg.kickReaction === 'zoom_punch' ? kick * 0.25 : 0;
    const symmetry = Math.max(1, cfg.symmetry || 6);

    ctx.lineWidth = cfg.lineThickness;

    // Radiating warp streaks
    const streakCount = symmetry * 4;
    for (let i = 0; i < streakCount; i++) {
      const angle = (i / streakCount) * Math.PI * 2 + (time * 0.15 * speed);
      const color = palette[i % palette.length];
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.beginPath();
      const innerR = 20 * (1 + beat * 0.5);
      const outerR = maxRadius * (1 + zoomPunch);
      ctx.moveTo(Math.cos(angle) * innerR, Math.sin(angle) * innerR);
      ctx.lineTo(Math.cos(angle) * outerR, Math.sin(angle) * outerR);
      ctx.stroke();
    }

    // Concentric perspective rings advancing toward camera
    for (let i = 0; i < ringCount; i++) {
      const progress = ((i / ringCount + (time * 0.4 * speed)) % 1);
      const radius = Math.pow(progress, 2.2) * maxRadius * (1 + zoomPunch);
      if (radius < 5) continue;

      const alpha = Math.sin(progress * Math.PI);
      const color = palette[(i + Math.floor(time * 2)) % palette.length];
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.globalAlpha = alpha;

      const sides = symmetry >= 3 ? symmetry : 0;

      if (sides >= 3 && cfg.wireframe) {
        ctx.beginPath();
        for (let s = 0; s <= sides; s++) {
          const a = (s / sides) * Math.PI * 2 + (time * 0.2 * (i % 2 === 0 ? 1 : -1));
          const r = radius * (1 + (s % 2 === 0 ? bass * 0.15 : 0));
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Ring accent nodes
      if (cfg.particleShape !== 'laser_line' && radius > 40) {
        ctx.fillStyle = color;
        for (let s = 0; s < symmetry; s++) {
          const nodeAngle = (s / symmetry) * Math.PI * 2 + time * 0.2;
          const nx = Math.cos(nodeAngle) * radius;
          const ny = Math.sin(nodeAngle) * radius;
          this.drawParticleShape(ctx, nx, ny, cfg.particleShape, 3 + beat * 3);
        }
      }
    }
    ctx.globalAlpha = 1.0;
  }

  // 2. Swarm Particles Orbit
  private renderParticlesOrbit(
    ctx: CanvasRenderingContext2D,
    cfg: AIThemeConfig,
    palette: string[],
    time: number,
    deltaTime: number,
    bass: number,
    kick: number,
    beat: number,
    high: number,
    energy: number
  ): void {
    const rotSpeed = cfg.speed * (0.8 + bass * 1.2);
    ctx.lineWidth = cfg.lineThickness;

    // Draw central audio core
    const coreR = 25 * (1 + kick * 0.8 + bass * 0.4);
    const coreColor = palette[0];
    ctx.fillStyle = coreColor;
    ctx.shadowColor = coreColor;
    ctx.beginPath();
    ctx.arc(0, 0, coreR, 0, Math.PI * 2);
    ctx.fill();

    // Secondary pulse ring around core
    ctx.strokeStyle = palette[1 % palette.length];
    ctx.beginPath();
    ctx.arc(0, 0, coreR * (1.4 + beat * 0.5), 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.angle += (rotSpeed * 0.02 * (150 / (p.orbitRadius + 50))) + (deltaTime * (i % 2 === 0 ? 1 : -1));
      const currentRadius = p.orbitRadius * (1 + (cfg.bassReaction === 'expand' ? bass * 0.4 : 0) + (p.phase % 0.3));
      
      const px = Math.cos(p.angle) * currentRadius;
      const py = Math.sin(p.angle) * currentRadius * 0.65; // isometric perspective

      const color = palette[p.colorIdx % palette.length];
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.shadowColor = color;

      const size = p.size * (1 + beat * 0.6 + high * 0.5);
      this.drawParticleShape(ctx, px, py, cfg.particleShape, size);

      // Connect near neighbors with laser threads
      if (cfg.wireframe && i % 3 === 0 && i < this.particles.length - 1) {
        const next = this.particles[i + 1];
        const nx = Math.cos(next.angle) * next.orbitRadius * (1 + bass * 0.3);
        const ny = Math.sin(next.angle) * next.orbitRadius * 0.65;
        const dist = Math.hypot(px - nx, py - ny);
        if (dist < 100) {
          ctx.globalAlpha = Math.max(0.1, 1 - dist / 100);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(nx, ny);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1.0;
  }

  // 3. Audio Waveform Mesh
  private renderWaveformMesh(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cfg: AIThemeConfig,
    palette: string[],
    features: any,
    time: number,
    bass: number,
    kick: number
  ): void {
    const ribbons = Math.min(cfg.elementCount, 12);
    const freq = features.frequencyData || [];
    const timeDomain = features.timeDomainData || [];
    const step = Math.floor(freq.length / 64) || 1;
    const wSpan = width * 0.85;

    ctx.lineWidth = cfg.lineThickness;

    for (let r = 0; r < ribbons; r++) {
      const color = palette[r % palette.length];
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.fillStyle = color;

      const yOffset = (r - ribbons / 2) * (26 + bass * 20);
      const phase = r * 0.4 + time * cfg.speed * 2;

      ctx.beginPath();
      for (let i = 0; i < 64; i++) {
        const x = -wSpan / 2 + (i / 63) * wSpan;
        const sampleIdx = (i * step) % freq.length;
        const amp = (freq[sampleIdx] || 0) / 255;
        const wave = (timeDomain[sampleIdx] ? (timeDomain[sampleIdx] - 128) / 128 : 0);

        const y = yOffset + Math.sin(i * 0.2 + phase) * 25 * (1 + bass) + wave * 60 * (1 + kick) - amp * 80;

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);

        // Accent nodes along peaks
        if (!cfg.wireframe && i % 8 === 0) {
          this.drawParticleShape(ctx, x, y, cfg.particleShape, 3 + amp * 4);
        }
      }
      ctx.stroke();
    }
  }

  // 4. Sacred Geometry / Mandala Fractal
  private renderMandala(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cfg: AIThemeConfig,
    palette: string[],
    time: number,
    bass: number,
    kick: number,
    beat: number,
    high: number
  ): void {
    const symmetry = Math.max(3, cfg.symmetry || 8);
    const layers = Math.min(cfg.elementCount, 24);
    const maxR = Math.min(width, height) * 0.45;
    ctx.lineWidth = cfg.lineThickness;

    for (let l = 1; l <= layers; l++) {
      const radius = (l / layers) * maxR * (1 + bass * 0.25 + (l % 2 === 0 ? kick * 0.15 : 0));
      const rot = (l % 2 === 0 ? 1 : -1) * (time * 0.3 * cfg.speed + l * 0.1);
      const color = palette[l % palette.length];
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.fillStyle = color;

      ctx.beginPath();
      for (let s = 0; s <= symmetry; s++) {
        const angle = (s / symmetry) * Math.PI * 2 + rot;
        const petRadius = radius * (1 + Math.sin(s * 3 + time * 2) * 0.2 * (1 + beat));
        const px = Math.cos(angle) * petRadius;
        const py = Math.sin(angle) * petRadius;

        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);

        // Secondary petal loops
        const loopR = petRadius * 0.25;
        ctx.arc(px, py, loopR, 0, Math.PI * 2);
      }
      ctx.stroke();

      // Kaleidoscope perimeter vertices
      if (l % 3 === 0) {
        for (let s = 0; s < symmetry; s++) {
          const a = (s / symmetry) * Math.PI * 2 + rot;
          const px = Math.cos(a) * radius;
          const py = Math.sin(a) * radius;
          this.drawParticleShape(ctx, px, py, cfg.particleShape, 3 + high * 4);
        }
      }
    }
  }

  // 5. Cyber Matrix Cascade
  private renderMatrixCascade(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cfg: AIThemeConfig,
    palette: string[],
    time: number,
    bass: number,
    high: number
  ): void {
    const columns = Math.min(cfg.elementCount, 32);
    const colWidth = width / columns;
    const glyphs = '0123456789ABCDEFRAVEXYZΩΨЖ⚡';
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';

    for (let c = 0; c < columns; c++) {
      const color = palette[c % palette.length];
      const speed = (0.5 + (c % 5) * 0.2) * cfg.speed * (1 + bass * 0.7);
      const yBase = -height / 2;
      const columnY = ((time * 120 * speed + c * 45) % height) + yBase;
      const x = -width / 2 + c * colWidth + colWidth / 2;

      // Draw trail of glyphs
      const trailLen = 12;
      for (let t = 0; t < trailLen; t++) {
        const gy = columnY - t * 18;
        if (gy < -height / 2 || gy > height / 2) continue;

        const alpha = Math.max(0.08, 1 - t / trailLen);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = t === 0 ? '#ffffff' : color;
        ctx.shadowColor = color;

        const glyphChar = glyphs[(c * 7 + t + Math.floor(time * 5)) % glyphs.length];
        ctx.fillText(glyphChar, x, gy);
      }
    }
    ctx.globalAlpha = 1.0;
  }

  // 6. Aurora Waves
  private renderAuroraWaves(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cfg: AIThemeConfig,
    palette: string[],
    time: number,
    bass: number,
    mid: number,
    high: number
  ): void {
    const waveCount = Math.min(cfg.elementCount, 8);
    const points = 48;
    const wSpan = width * 1.1;

    for (let w = 0; w < waveCount; w++) {
      const color = palette[w % palette.length];
      const yOffset = (w - waveCount / 2) * 55;
      const speed = cfg.speed * (0.6 + w * 0.15);

      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.lineWidth = cfg.lineThickness;
      ctx.globalAlpha = 0.45 + (w % 2 === 0 ? mid * 0.3 : high * 0.3);

      ctx.beginPath();
      ctx.moveTo(-wSpan / 2, height / 2);

      for (let p = 0; p <= points; p++) {
        const x = -wSpan / 2 + (p / points) * wSpan;
        const normX = p / points;
        const sin1 = Math.sin(normX * 5 + time * speed + w);
        const cos1 = Math.cos(normX * 3 - time * speed * 0.8);
        const y = yOffset + (sin1 * 50 + cos1 * 30) * (1 + bass * 0.6);

        if (p === 0) ctx.lineTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.lineTo(wSpan / 2, height / 2);
      ctx.closePath();

      if (cfg.wireframe) {
        ctx.stroke();
      } else {
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1.0;
  }

  // 7. Plasma Electric Blobs
  private renderPlasmaBlobs(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cfg: AIThemeConfig,
    palette: string[],
    time: number,
    bass: number,
    kick: number,
    beat: number
  ): void {
    const blobCount = Math.min(cfg.elementCount, 16);
    const nodes: { x: number; y: number; r: number; color: string }[] = [];

    for (let i = 0; i < blobCount; i++) {
      const angle = (i / blobCount) * Math.PI * 2 + time * 0.4 * cfg.speed;
      const dist = (Math.sin(time * 0.8 + i) * 0.3 + 0.6) * Math.min(width, height) * 0.3;
      const x = Math.cos(angle) * dist;
      const y = Math.sin(angle) * dist;
      const r = (18 + (i % 4) * 8) * (1 + bass * 0.5 + (i % 2 === 0 ? kick * 0.4 : 0));
      const color = palette[i % palette.length];
      nodes.push({ x, y, r, color });

      // Draw plasma node
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Electric arcs connecting close plasma nodes
    ctx.lineWidth = cfg.lineThickness;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const d = Math.hypot(dx, dy);
        if (d < 160) {
          ctx.strokeStyle = nodes[i].color;
          ctx.globalAlpha = Math.max(0.1, 1 - d / 160) * (1 + beat * 0.5);
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          // Zigzag lightning arc
          const midX = (nodes[i].x + nodes[j].x) / 2 + (Math.random() - 0.5) * 15 * kick;
          const midY = (nodes[i].y + nodes[j].y) / 2 + (Math.random() - 0.5) * 15 * kick;
          ctx.lineTo(midX, midY);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1.0;
  }

  // 8. 3D Equalizer Pillars
  private renderEqualizerPillars(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cfg: AIThemeConfig,
    palette: string[],
    features: any,
    time: number,
    bass: number,
    kick: number
  ): void {
    const pillars = Math.min(cfg.elementCount, 36);
    const freq = features.frequencyData || [];
    const step = Math.floor(freq.length / pillars) || 1;
    const radius = Math.min(width, height) * 0.32;
    ctx.lineWidth = cfg.lineThickness;

    for (let i = 0; i < pillars; i++) {
      const angle = (i / pillars) * Math.PI * 2 + time * 0.2 * cfg.speed;
      const val = (freq[i * step] || 0) / 255;
      const heightVal = 20 + val * 160 * (1 + bass * 0.6 + kick * 0.4);
      const color = palette[i % palette.length];

      const x1 = Math.cos(angle) * radius;
      const y1 = Math.sin(angle) * radius * 0.65;
      const x2 = Math.cos(angle) * (radius + heightVal);
      const y2 = Math.sin(angle) * (radius + heightVal) * 0.65;

      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Top glowing cap
      ctx.fillStyle = '#ffffff';
      this.drawParticleShape(ctx, x2, y2, cfg.particleShape, 3 + val * 4);
    }
  }

  // 9. Sound Sonar Rings
  private renderSoundRings(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cfg: AIThemeConfig,
    palette: string[],
    time: number,
    bass: number,
    kick: number,
    beat: number,
    high: number
  ): void {
    const ringCount = Math.min(cfg.elementCount, 20);
    const maxR = Math.max(width, height) * 0.55;
    ctx.lineWidth = cfg.lineThickness;

    for (let i = 0; i < ringCount; i++) {
      const progress = ((i / ringCount + time * 0.3 * cfg.speed) % 1);
      const r = progress * maxR * (1 + bass * 0.2);
      const alpha = Math.sin(progress * Math.PI);
      const color = palette[i % palette.length];

      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.globalAlpha = alpha;

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      // Orbiting strobe pulses
      if (i % 2 === 0) {
        for (let j = 0; j < 4; j++) {
          const a = (j / 4) * Math.PI * 2 + time * 0.8 * (i % 2 === 0 ? 1 : -1);
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          ctx.fillStyle = color;
          this.drawParticleShape(ctx, px, py, cfg.particleShape, 3 + high * 4);
        }
      }
    }
    ctx.globalAlpha = 1.0;
  }

  // Treble sparkle overlay
  private renderTrebleSparkles(
    ctx: CanvasRenderingContext2D,
    cfg: AIThemeConfig,
    palette: string[],
    high: number
  ): void {
    ctx.save();
    const sparkleCount = Math.floor(high * 24);
    for (let i = 0; i < sparkleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * 320;
      const x = Math.cos(angle) * dist;
      const y = Math.sin(angle) * dist;
      const color = palette[Math.floor(Math.random() * palette.length)];
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      const s = Math.random() * 4 + 2;
      this.drawParticleShape(ctx, x, y, 'star', s);
    }
    ctx.restore();
  }

  // Draw configured particle shape
  private drawParticleShape(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    shape: string,
    size: number
  ): void {
    switch (shape) {
      case 'diamond':
        ctx.beginPath();
        ctx.moveTo(x, y - size);
        ctx.lineTo(x + size, y);
        ctx.lineTo(x, y + size);
        ctx.lineTo(x - size, y);
        ctx.closePath();
        ctx.fill();
        break;
      case 'star':
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? size : size * 0.45;
          const a = (i / 8) * Math.PI * 2;
          const sx = x + Math.cos(a) * r;
          const sy = y + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();
        break;
      case 'laser_line':
        ctx.beginPath();
        ctx.moveTo(x - size * 2, y);
        ctx.lineTo(x + size * 2, y);
        ctx.stroke();
        break;
      case 'glyph':
        ctx.fillRect(x - size * 0.6, y - size * 0.6, size * 1.2, size * 1.2);
        break;
      case 'circle':
      default:
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
        break;
    }
  }
}
