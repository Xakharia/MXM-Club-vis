import { VisualTheme, VisualThemeRenderContext } from '../ThemeEngine';

export class MinimalTheme implements VisualTheme {
  public readonly id = 'minimal';
  public readonly name = 'Minimal';
  public readonly description = 'Minimalist audio-reactive linear pulse array, baseline ripples, and kick impulse hairlines.';

  private wavePhase: number = 0;
  private peakSpikes: { x: number; height: number; alpha: number }[] = [];

  public render(context: VisualThemeRenderContext): void {
    const { ctx, width, height, features, backgroundColor } = context;
    const centerY = height * 0.52;

    if (!context.backgroundAlreadyCleared && context.motionBlur <= 0) {
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);
    }

    this.wavePhase += 0.04 + features.energy * 0.05;

    // Trigger vertical kick pulse spikes on kicks
    if (features.isKick || features.kickPulse > 0.8) {
      this.peakSpikes.push({
        x: width * 0.5 + (Math.random() - 0.5) * (width * 0.6),
        height: height * (0.25 + features.kickPulse * 0.2),
        alpha: 0.95
      });
    }

    // Render & decay kick spikes
    for (let i = this.peakSpikes.length - 1; i >= 0; i--) {
      const sp = this.peakSpikes[i];
      sp.alpha *= 0.9;
      ctx.beginPath();
      ctx.moveTo(sp.x, centerY - sp.height * sp.alpha);
      ctx.lineTo(sp.x, centerY + sp.height * sp.alpha);
      ctx.strokeStyle = `rgba(255, 255, 255, ${sp.alpha.toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      if (sp.alpha < 0.02) {
        this.peakSpikes.splice(i, 1);
      }
    }

    // Minimal Horizontal Linear Audio Frequency Array
    const segmentCount = 64;
    const segWidth = width / segmentCount;
    const bins = features.frequencyData;

    ctx.save();
    ctx.lineWidth = 1.5;

    // Top and bottom symmetrical mirrored linear waveforms
    ctx.beginPath();
    for (let i = 0; i <= segmentCount; i++) {
      const binIdx = Math.floor((i / segmentCount) * (bins.length * 0.35));
      const freqVal = (bins[binIdx] / 255);
      const amp = freqVal * (height * 0.18) * (1 + features.bass * 0.4);
      const x = i * segWidth;
      const y = centerY - amp;

      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.45 + features.bass * 0.45})`;
    ctx.stroke();

    // Bottom mirrored waveform
    ctx.beginPath();
    for (let i = 0; i <= segmentCount; i++) {
      const binIdx = Math.floor((i / segmentCount) * (bins.length * 0.35));
      const freqVal = (bins[binIdx] / 255);
      const amp = freqVal * (height * 0.18) * (1 + features.bass * 0.4);
      const x = i * segWidth;
      const y = centerY + amp;

      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.45 + features.bass * 0.45})`;
    ctx.stroke();

    // Razor-sharp center horizontal baseline
    ctx.beginPath();
    ctx.moveTo(-width, centerY);
    ctx.lineTo(width * 2, centerY);
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.2 + features.kickPulse * 0.6})`;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Floating horizontal cursor ticks (non-circular)
    const tickCount = 8;
    for (let i = 1; i <= tickCount; i++) {
      const tx = (width / (tickCount + 1)) * i;
      const tickH = 6 + features.mid * 14;
      ctx.beginPath();
      ctx.moveTo(tx, centerY - tickH);
      ctx.lineTo(tx, centerY + tickH);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.stroke();
    }

    ctx.restore();
  }
}
