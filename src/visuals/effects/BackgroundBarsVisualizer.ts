import { MusicFeatures } from '../../types/visualizer';

export type BackgroundBarsStyle = 'spectrum' | 'mirrored' | 'waveform' | 'glow_pillars';

export class BackgroundBarsVisualizer {
  private peakHold: number[] = new Array(64).fill(0);
  private peakDecay: number[] = new Array(64).fill(0);
  private offscreenCanvas: HTMLCanvasElement | null = null;
  private offscreenCtx: CanvasRenderingContext2D | null = null;

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    features: MusicFeatures,
    style: BackgroundBarsStyle = 'spectrum',
    intensity: number = 1.0,
    motionBlur: boolean = false,
    motionBlurAmount: number = 0.65,
    lowPowerMode: boolean = false
  ): void {
    const bins = features.frequencyData;
    if (!bins || bins.length === 0) return;

    if (motionBlur && !lowPowerMode) {
      if (!this.offscreenCanvas) {
        this.offscreenCanvas = document.createElement('canvas');
      }
      if (this.offscreenCanvas.width !== width || this.offscreenCanvas.height !== height) {
        this.offscreenCanvas.width = width;
        this.offscreenCanvas.height = height;
        this.offscreenCtx = this.offscreenCanvas.getContext('2d');
      }

      if (this.offscreenCtx) {
        const renderCtx = this.offscreenCtx;
        const blurAmt = Math.max(0.08, Math.min(0.96, motionBlurAmount));
        const fadeAlpha = Math.max(0.04, 1.0 - blurAmt * 0.90);

        // Fade existing frame to create glowing phosphor motion blur trails
        renderCtx.save();
        renderCtx.globalCompositeOperation = 'destination-out';
        renderCtx.fillStyle = `rgba(0, 0, 0, ${fadeAlpha})`;
        renderCtx.fillRect(0, 0, width, height);
        renderCtx.restore();

        // Render bars onto the motion blur buffer
        renderCtx.save();
        this.renderBarsToContext(renderCtx, width, height, bins, features, style, intensity, lowPowerMode);
        renderCtx.restore();

        // Composite the motion-blurred visualizer onto the main scene canvas
        ctx.save();
        ctx.drawImage(this.offscreenCanvas, 0, 0);
        ctx.restore();
        return;
      }
    } else {
      // Clear cached offscreen if motion blur was just toggled off
      if (this.offscreenCtx && this.offscreenCanvas) {
        this.offscreenCtx.clearRect(0, 0, width, height);
      }
    }

    // Direct render without motion blur
    ctx.save();
    this.renderBarsToContext(ctx, width, height, bins, features, style, intensity, lowPowerMode);
    ctx.restore();
  }

  private renderBarsToContext(
    targetCtx: CanvasRenderingContext2D,
    width: number,
    height: number,
    bins: Uint8Array,
    features: MusicFeatures,
    style: BackgroundBarsStyle,
    intensity: number,
    lowPowerMode: boolean
  ): void {
    switch (style) {
      case 'mirrored':
        this.renderMirroredBars(targetCtx, width, height, bins, features, intensity);
        break;
      case 'waveform':
        this.renderWaveform(targetCtx, width, height, features, intensity, lowPowerMode);
        break;
      case 'glow_pillars':
        this.renderGlowPillars(targetCtx, width, height, bins, features, intensity);
        break;
      case 'spectrum':
      default:
        this.renderSpectrumBars(targetCtx, width, height, bins, features, intensity);
        break;
    }
  }

  /**
   * Style 1: Full Spectrum EQ Bars rising from bottom with neon gradient & peak caps
   */
  private renderSpectrumBars(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    bins: Uint8Array,
    features: MusicFeatures,
    intensity: number
  ): void {
    const barCount = 48;
    const padding = 3;
    const totalPadding = padding * (barCount + 1);
    const barWidth = Math.max(3, (width - totalPadding) / barCount);
    const maxHeight = height * 0.55 * Math.min(2.0, intensity);
    const bassBoost = 1 + features.bass * 0.45;

    // Subtle baseline floor glow
    const floorGlow = ctx.createLinearGradient(0, height - 80, 0, height);
    floorGlow.addColorStop(0, 'rgba(6, 182, 212, 0)');
    floorGlow.addColorStop(1, `rgba(6, 182, 212, ${0.12 + features.kickPulse * 0.18})`);
    ctx.fillStyle = floorGlow;
    ctx.fillRect(0, height - 80, width, 80);

    // Shared vertical gradient across all bars (avoids 48 gradient allocations per frame)
    const barGrad = ctx.createLinearGradient(0, height, 0, height - maxHeight);
    barGrad.addColorStop(0, 'rgba(168, 85, 247, 0.4)'); // purple at base
    barGrad.addColorStop(0.5, 'rgba(6, 182, 212, 0.75)'); // cyan in mid
    barGrad.addColorStop(1, 'rgba(244, 114, 182, 0.95)'); // bright pink tip

    for (let i = 0; i < barCount; i++) {
      // Sample logarithmic frequencies (more resolution in bass/mids)
      const sampleIdx = Math.floor(Math.pow(i / barCount, 1.4) * (bins.length * 0.7));
      const rawVal = bins[sampleIdx] / 255;
      const targetHeight = Math.max(4, rawVal * maxHeight * bassBoost);

      // Smooth peak hold
      if (targetHeight > this.peakHold[i]) {
        this.peakHold[i] = targetHeight;
        this.peakDecay[i] = 0;
      } else {
        this.peakDecay[i] += 0.8;
        this.peakHold[i] = Math.max(0, this.peakHold[i] - this.peakDecay[i]);
      }

      const x = padding + i * (barWidth + padding);
      const y = height - targetHeight;

      ctx.fillStyle = barGrad;
      ctx.fillRect(x, y, barWidth, targetHeight);

      // Peak cap indicator dot/dash
      if (this.peakHold[i] > 6) {
        const peakY = height - this.peakHold[i] - 3;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.fillRect(x, peakY, barWidth, 2);
      }
    }
  }

  /**
   * Style 2: Mirrored Dual Horizon EQ Bars expanding up and down from screen center
   */
  private renderMirroredBars(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    bins: Uint8Array,
    features: MusicFeatures,
    intensity: number
  ): void {
    const barCount = 40;
    const cy = height / 2;
    const padding = 4;
    const barWidth = Math.max(3, (width - padding * (barCount + 1)) / barCount);
    const maxHalfHeight = (height * 0.35) * Math.min(2.0, intensity);

    // Center horizon hairline
    ctx.strokeStyle = `rgba(0, 240, 255, ${0.25 + features.kickPulse * 0.4})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-width, cy);
    ctx.lineTo(width * 2, cy);
    ctx.stroke();

    // Shared upper & lower gradients (avoids 80 gradient allocations per frame)
    const gradUp = ctx.createLinearGradient(0, cy, 0, cy - maxHalfHeight);
    gradUp.addColorStop(0, 'rgba(6, 182, 212, 0.3)');
    gradUp.addColorStop(1, 'rgba(0, 240, 255, 0.9)');
    const gradDown = ctx.createLinearGradient(0, cy, 0, cy + maxHalfHeight);
    gradDown.addColorStop(0, 'rgba(168, 85, 247, 0.3)');
    gradDown.addColorStop(1, 'rgba(236, 72, 153, 0.9)');

    for (let i = 0; i < barCount; i++) {
      const sampleIdx = Math.floor(Math.pow(i / barCount, 1.3) * (bins.length * 0.65));
      const val = bins[sampleIdx] / 255;
      const h = Math.max(2, val * maxHalfHeight * (1 + features.bass * 0.5));
      const x = padding + i * (barWidth + padding);

      // Upper bar
      ctx.fillStyle = gradUp;
      ctx.fillRect(x, cy - h, barWidth, h);

      // Lower bar
      ctx.fillStyle = gradDown;
      ctx.fillRect(x, cy, barWidth, h);

      // Mirrored peak dots
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, cy - h - 2, barWidth, 1.5);
      ctx.fillRect(x, cy + h + 1, barWidth, 1.5);
    }
  }

  /**
   * Style 3: Floating Neon Waveform / Oscilloscope stream
   */
  private renderWaveform(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    features: MusicFeatures,
    intensity: number,
    lowPowerMode: boolean = false
  ): void {
    const wave = features.timeDomainData;
    if (!wave || wave.length === 0) return;

    const cy = height * 0.65;
    const sliceWidth = width / wave.length;
    const ampScale = (height * 0.22) * intensity * (1 + features.bass * 0.6);

    // Glowing background aura (skip costly shadowBlur on Android TV)
    ctx.save();
    if (!lowPowerMode) {
      ctx.shadowBlur = 18;
      ctx.shadowColor = '#00f0ff';
    }
    ctx.strokeStyle = `rgba(0, 240, 255, ${0.75 + features.kickPulse * 0.25})`;
    ctx.lineWidth = 2.5;

    ctx.beginPath();
    for (let i = 0; i < wave.length; i += 4) {
      const v = (wave[i] - 128) / 128.0;
      const y = cy + v * ampScale;
      const x = i * sliceWidth;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Secondary magenta harmonic wave
    ctx.shadowColor = '#ff007f';
    ctx.strokeStyle = 'rgba(255, 0, 127, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < wave.length; i += 4) {
      const v = (wave[i] - 128) / 128.0;
      const y = cy - v * ampScale * 0.75;
      const x = i * sliceWidth;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Style 4: Club Glow Pillars (ambient vertical light columns behind dancers)
   */
  private renderGlowPillars(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    bins: Uint8Array,
    features: MusicFeatures,
    intensity: number
  ): void {
    const pillarCount = 12;
    const pillarWidth = width / pillarCount;

    for (let i = 0; i < pillarCount; i++) {
      const sampleIdx = Math.floor((i / pillarCount) * (bins.length * 0.5));
      const val = bins[sampleIdx] / 255;
      const x = i * pillarWidth;
      const alpha = (0.05 + val * 0.45 * intensity) * (1 + features.kickPulse * 0.5);

      const grad = ctx.createLinearGradient(x + pillarWidth / 2, height, x + pillarWidth / 2, 0);
      const isAlt = i % 2 === 0;
      const col = isAlt ? '6, 182, 212' : '168, 85, 247'; // cyan vs purple
      grad.addColorStop(0, `rgba(${col}, ${alpha * 0.9})`);
      grad.addColorStop(0.6, `rgba(${col}, ${alpha * 0.4})`);
      grad.addColorStop(1, `rgba(${col}, 0)`);

      ctx.fillStyle = grad;
      ctx.fillRect(x + 4, 0, pillarWidth - 8, height);
    }
  }
}

export const backgroundBarsVisualizer = new BackgroundBarsVisualizer();
