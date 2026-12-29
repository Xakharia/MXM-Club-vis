import { BeatRhythmConfig, MusicFeatures } from '../../types/visualizer';

// Club Neon Palette for Color Cycle and Random Color modes
export const CLUB_NEON_PALETTE = [
  '#00f0ff', // Electric Cyan
  '#ff007f', // Neon Magenta
  '#7928ca', // Deep Violet
  '#00ff88', // Acid Lime
  '#ffe600', // Laser Yellow
  '#ff4500', // Neon Orange
  '#00d4ff', // Sky Pulse
  '#e0e7ff', // Radiant White
];

export class BeatBreathingEffect {
  private lastTriggerTime: number = 0;
  private currentPulseAlpha: number = 0;
  private beatCounter: number = 0;
  private lastBeatFlag: boolean = false;
  private cycleIndex: number = 0;
  private activeColor: string = '#00f0ff';
  private currentScale: number = 1.0;

  /**
   * Calculate current breathing scale, pulse alpha, and active color
   */
  public update(
    features: MusicFeatures,
    config: BeatRhythmConfig,
    elapsedTime: number,
    deltaTime: number
  ): { scale: number; pulseAlpha: number; activeColor: string; breathPhase: number } {
    if (!config.enabled) {
      return { scale: 1.0, pulseAlpha: 0, activeColor: config.customColor || '#00f0ff', breathPhase: 0 };
    }

    const bpm = Math.max(60, Math.min(220, features.bpm || 128));
    const secondsPerBeat = 60 / bpm;

    // Detect beat edges
    const isNewBeat = features.isBeat && !this.lastBeatFlag;
    this.lastBeatFlag = features.isBeat;

    if (isNewBeat) {
      this.beatCounter++;
    }

    // Determine cadence trigger interval
    let triggerInterval = secondsPerBeat;
    let isCadenceHit = false;

    const now = performance.now() / 1000;

    if (config.cadence === 'every_beat') {
      triggerInterval = secondsPerBeat;
      isCadenceHit = isNewBeat;
    } else if (config.cadence === 'every_other_beat') {
      triggerInterval = secondsPerBeat * 2;
      isCadenceHit = isNewBeat && (this.beatCounter % 2 === 0);
    } else if (config.cadence === 'quarter_beat') {
      triggerInterval = secondsPerBeat * 0.25;
      const quarterPhase = (elapsedTime % triggerInterval) / triggerInterval;
      if (quarterPhase < 0.15 && (now - this.lastTriggerTime) > (triggerInterval * 0.7)) {
        isCadenceHit = true;
      }
    } else if (config.cadence === 'soft_breath') {
      triggerInterval = Math.max(0.4, secondsPerBeat * 1.5);
      if ((now - this.lastTriggerTime) >= triggerInterval) {
        isCadenceHit = true;
      }
    }

    // Handle cadence pulse trigger
    if (isCadenceHit && (now - this.lastTriggerTime) >= (triggerInterval * 0.45)) {
      this.lastTriggerTime = now;
      this.currentPulseAlpha = config.intensity;

      // Color selection on cadence
      if (config.colorMode === 'random') {
        const remaining = CLUB_NEON_PALETTE.filter(c => c !== this.activeColor);
        this.activeColor = remaining[Math.floor(Math.random() * remaining.length)];
      } else if (config.colorMode === 'cycle') {
        this.cycleIndex = (this.cycleIndex + 1) % CLUB_NEON_PALETTE.length;
        this.activeColor = CLUB_NEON_PALETTE[this.cycleIndex];
      } else {
        this.activeColor = config.customColor || '#00f0ff';
      }
    } else {
      // Exponential decay
      this.currentPulseAlpha = Math.max(0, this.currentPulseAlpha - deltaTime * 3.5);
    }

    // Continuous smooth breathing phase (sine wave synchronized to beat tempo)
    const breathCadenceMultiplier = config.cadence === 'every_other_beat' ? 0.5 : (config.cadence === 'quarter_beat' ? 4 : 1);
    const breathFrequency = (bpm / 60) * breathCadenceMultiplier;
    // Normalized 0 to 1 smooth breath curve
    const breathSine = (Math.sin(elapsedTime * breathFrequency * Math.PI * 2 - Math.PI / 2) + 1) / 2;

    // Calculate scale modulation based on style
    let targetScale = 1.0;
    if (config.style === 'breath' || config.cadence === 'soft_breath') {
      // Soft organic breathing: subtle zoom expansion (e.g. 1.0 to 1.04)
      const breathDepth = 0.04 * config.intensity;
      targetScale = 1.0 + (breathSine * breathDepth) + (this.currentPulseAlpha * 0.02);
    } else if (config.style === 'pulse') {
      // Snappy beat jump
      targetScale = 1.0 + (this.currentPulseAlpha * 0.06);
    } else {
      targetScale = 1.0 + (this.currentPulseAlpha * 0.025);
    }

    // Smooth lerp scale
    this.currentScale += (targetScale - this.currentScale) * 0.25;

    return {
      scale: this.currentScale,
      pulseAlpha: this.currentPulseAlpha,
      activeColor: this.activeColor,
      breathPhase: breathSine,
    };
  }

  /**
   * Render glowing ambient beat breath aura & edge vignette onto canvas
   */
  public renderOverlay(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    pulseAlpha: number,
    activeColor: string,
    config: BeatRhythmConfig,
    breathPhase: number,
    lowPowerMode: boolean = false
  ): void {
    if (!config.enabled) return;

    ctx.save();

    // Parse active color to RGB
    const hex = activeColor.replace('#', '');
    const num = parseInt(hex.length === 3 ? hex.split('').map(x => x + x).join('') : hex, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;

    const cx = width / 2;
    const cy = height / 2;
    const maxRadius = Math.max(width, height) * 0.75;

    // 1. Soft Breathing Vignette Glow on screen edges
    const vignetteAlpha = (config.style === 'vignette' || config.style === 'breath' || config.cadence === 'soft_breath')
      ? (0.05 + breathPhase * 0.12 * config.intensity + pulseAlpha * 0.15)
      : (pulseAlpha * 0.18);

    if (vignetteAlpha > 0.01) {
      const grad = ctx.createRadialGradient(cx, cy, maxRadius * 0.35, cx, cy, maxRadius);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
      grad.addColorStop(0.7, `rgba(${r}, ${g}, ${b}, ${(vignetteAlpha * 0.5).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${vignetteAlpha.toFixed(3)})`);

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    // 2. Central Expanding Glow Aura on beat hit
    if (config.style === 'glow_aura' && pulseAlpha > 0.02) {
      ctx.globalCompositeOperation = 'screen';
      const auraRadius = (1.0 - pulseAlpha / config.intensity) * (maxRadius * 0.5) + (maxRadius * 0.2);
      const ringAlpha = (pulseAlpha * 0.4).toFixed(3);

      ctx.beginPath();
      ctx.arc(cx, cy, auraRadius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${ringAlpha})`;
      ctx.lineWidth = 3 + pulseAlpha * 5;
      if (!lowPowerMode) {
        ctx.shadowColor = `rgba(${r}, ${g}, ${b}, 0.8)`;
        ctx.shadowBlur = 20;
      }
      ctx.stroke();
    }

    ctx.restore();
  }
}

export const beatBreathingEffect = new BeatBreathingEffect();
