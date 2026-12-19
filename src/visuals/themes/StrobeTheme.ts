import { VisualTheme, VisualThemeRenderContext } from '../ThemeEngine';

// Helper to convert hex to rgb
function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let c = (hex || '#ffffff').replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const num = parseInt(c, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export class StrobeTheme implements VisualTheme {
  public readonly id = 'strobe';
  public readonly name = 'Strobe';
  public readonly description = 'High-energy audio-reactive strobe light with full brightness and custom neon color control.';

  private lastFlashTime: number = 0;
  private currentFlashAlpha: number = 0;
  private continuousTimer: number = 0;

  public render(context: VisualThemeRenderContext): void {
    const { ctx, width, height, backgroundColor, features, strobeColor = '#ffffff' } = context;

    if (!context.backgroundAlreadyCleared && context.motionBlur <= 0) {
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);
    }

    const rgb = hexToRgb(strobeColor);
    const cx = width / 2;
    const cy = height / 2;

    // Dynamic Club Strobe Grid & Razor Horizon
    ctx.save();
    const gridAlpha = 0.08 + features.bass * 0.15;
    ctx.strokeStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${gridAlpha})`;
    ctx.lineWidth = 1;

    // Horizon Hairline
    ctx.beginPath();
    ctx.moveTo(-width, cy);
    ctx.lineTo(width * 2, cy);
    ctx.stroke();

    // Central crosshair pulses
    const crossSize = 30 + features.bass * 50;
    ctx.beginPath();
    ctx.moveTo(cx - crossSize, cy);
    ctx.lineTo(cx + crossSize, cy);
    ctx.moveTo(cx, cy - crossSize);
    ctx.lineTo(cx, cy + crossSize);
    ctx.strokeStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${0.3 + features.kickPulse * 0.5})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Strobe Blinds Bars (Club Shutter Effect)
    const blindCount = 8;
    const blindHeight = height / (blindCount * 2);
    for (let i = 0; i < blindCount; i++) {
      const y = i * blindHeight * 2;
      ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${0.03 + features.high * 0.05})`;
      ctx.fillRect(0, y, width, blindHeight * 0.4);
    }

    // Audio Equalizer Flash Columns
    const barCount = 32;
    const barWidth = width / barCount;
    const bins = features.frequencyData;
    for (let i = 0; i < barCount; i++) {
      const binIdx = Math.floor((i / barCount) * (bins.length * 0.3));
      const val = bins[binIdx] / 255;
      const h = val * (height * 0.35) * (1 + features.bass * 0.5);
      const x = i * barWidth;
      const colAlpha = 0.15 + val * 0.6;
      ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${colAlpha})`;
      ctx.fillRect(x + 2, cy - h / 2, barWidth - 4, h);
    }
    ctx.restore();

    // Render strobe flash overlay when strobeEnabled is active
    this.renderStrobeOverlay(context, false);
  }

  /**
   * Reusable Strobe Flash overlay (can overlay any theme, including TM Dancers)
   * forceThemeActive: true when rendered by StrobeTheme itself
   */
  public renderStrobeOverlay(context: VisualThemeRenderContext, forceThemeActive: boolean = false): void {
    const { 
      ctx, 
      width, 
      height, 
      features, 
      strobeEnabled, 
      strobeIntensity = 0.8, 
      strobeSensitivity = 0.75,
      strobeColor = '#ffffff', 
      strobeMode = 'bass_bpm',
      strobeSpeedHz = 8,
      reducedFlashMode,
      deltaTime = 0.016
    } = context;

    // Must be enabled or active as the main theme
    if (!strobeEnabled && !forceThemeActive) return;

    const now = performance.now();
    const timeSinceLastFlash = (now - this.lastFlashTime) / 1000;
    this.continuousTimer += deltaTime;

    let shouldFlash = false;

    if (reducedFlashMode) {
      // Reduced flash safety mode: strictly capped at 2Hz (0.5s interval)
      if (timeSinceLastFlash >= 0.5) {
        if (strobeMode === 'manual_speed' || strobeMode === 'speed_meter') {
          shouldFlash = true;
        } else if (features.isKick || features.isBeat || features.beatPulse > 0.4) {
          shouldFlash = true;
        }
      }
    } else {
      // 2 Strobe Light Options:
      // Option 1: Bass frequency strobe with sensitivity synchronized to song BPM / beats
      // Option 2: Strobe light speed change manually via speed meter with brightness and color control
      if (strobeMode === 'manual_speed' || strobeMode === 'speed_meter') {
        // Option 2: Manual speed control via speed meter (1 Hz to 20 Hz)
        const targetHz = Math.max(0.5, Math.min(25, strobeSpeedHz || 8));
        const interval = 1.0 / targetHz;
        if (timeSinceLastFlash >= interval) {
          shouldFlash = true;
        }
      } else {
        // Option 1: Bass Frequency Strobe with sensitivity (max 90%, default 75%, mid & treble removed)
        const sens = Math.max(0.05, Math.min(0.90, strobeSensitivity ?? 0.75));
        const mult = (sens / 0.90) * 2.4;
        const isBassHit = (features.rawBass * mult) > 0.42 || 
                          (features.bass * mult) > 0.50 || 
                          (features.kickPulse * mult) > 0.45;
        const triggerActive = (features.isKick && sens >= 0.15) || (features.isBeat && (features.bass * mult) > 0.35) || isBassHit;

        // Lock to song BPM refractory period
        const minInterval = (60 / Math.max(60, Math.min(180, features.bpm || 128))) * 0.42;
        if (triggerActive && timeSinceLastFlash >= Math.min(0.10, minInterval)) {
          shouldFlash = true;
        }
      }
    }

    if (shouldFlash) {
      this.lastFlashTime = now;
      let targetAlpha = strobeIntensity;
      if (reducedFlashMode) {
        targetAlpha = Math.min(0.35, strobeIntensity * 0.35);
      }
      this.currentFlashAlpha = targetAlpha;
    } else {
      // Smooth exponential decay: slightly smoother decay so flash is crisp yet clearly visible
      const decayRate = reducedFlashMode ? 0.78 : 0.82;
      this.currentFlashAlpha = Math.max(0, this.currentFlashAlpha * decayRate);
    }

    if (this.currentFlashAlpha > 0.015) {
      const rgb = hexToRgb(strobeColor);
      ctx.save();
      
      // Use screen composite mode for vibrant luminous club lighting
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${this.currentFlashAlpha.toFixed(3)})`;
      ctx.fillRect(-width, -height, width * 3, height * 3);

      // Add a hot white center glow when intensity is high
      if (this.currentFlashAlpha > 0.6) {
        const centerAlpha = (this.currentFlashAlpha - 0.5) * 0.6;
        ctx.fillStyle = `rgba(255, 255, 255, ${centerAlpha.toFixed(3)})`;
        ctx.fillRect(-width, -height, width * 3, height * 3);
      }

      ctx.restore();
    }
  }
}
