import { VisualTheme, VisualThemeRenderContext } from '../ThemeEngine';

export class CyberTheme implements VisualTheme {
  public readonly id = 'cyber';
  public readonly name = 'Cyber';
  public readonly description = 'Cyberpunk 3D perspective grid with audio frequency pillars and horizon sun.';

  public render(context: VisualThemeRenderContext): void {
    const { ctx, width, height, features, backgroundColor, elapsedTime } = context;
    const horizonY = height * 0.55;

    if (!context.backgroundAlreadyCleared && context.motionBlur <= 0) {
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);
    }

    // Horizon Sun
    const sunR = Math.min(width, height) * 0.18;
    const sunPulse = 1 + features.bass * 0.2;
    const sunGrad = ctx.createLinearGradient(width / 2, horizonY - sunR * sunPulse, width / 2, horizonY);
    sunGrad.addColorStop(0, '#f43f5e');
    sunGrad.addColorStop(0.5, '#ec4899');
    sunGrad.addColorStop(1, '#8b5cf6');

    ctx.save();
    ctx.beginPath();
    ctx.arc(width / 2, horizonY, sunR * sunPulse, Math.PI, 0);
    ctx.fillStyle = sunGrad;
    ctx.fill();

    // Sun horizontal blind slices
    for (let y = horizonY - sunR * sunPulse; y < horizonY; y += 10) {
      const sliceH = ((y - (horizonY - sunR * sunPulse)) / (sunR * sunPulse)) * 4;
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(width / 2 - sunR * 1.2, y, sunR * 2.4, sliceH);
    }
    ctx.restore();

    // 3D Perspective Grid
    const gridOffset = (elapsedTime * (60 + features.bass * 120)) % 40;
    ctx.save();
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 1.2;
    ctx.globalAlpha = 0.65;

    // Longitudinal grid lines converging to horizon
    const lineCount = 24;
    for (let i = -lineCount; i <= lineCount; i++) {
      const xBottom = width / 2 + i * (width / 16);
      ctx.beginPath();
      ctx.moveTo(width / 2, horizonY);
      ctx.lineTo(xBottom, height);
      ctx.stroke();
    }

    // Transverse grid lines with perspective spacing
    for (let d = 1; d <= 25; d++) {
      const p = Math.pow(d / 25, 2.2);
      const y = horizonY + p * (height - horizonY) + (gridOffset * (1 - p) * 0.2);
      if (y > horizonY && y < height) {
        ctx.beginPath();
        ctx.moveTo(-width, y);
        ctx.lineTo(width * 2, y);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Audio Equalizer Spectrum Pillars along horizon
    const bins = features.frequencyData;
    const barCount = 36;
    const barWidth = width / barCount;
    ctx.save();
    for (let i = 0; i < barCount; i++) {
      const binIdx = Math.floor((i / barCount) * (bins.length * 0.4));
      const val = (bins[binIdx] / 255) * (1 + features.energy * 0.5);
      const h = val * (height * 0.28);
      const x = i * barWidth;

      const barGrad = ctx.createLinearGradient(0, horizonY - h, 0, horizonY);
      barGrad.addColorStop(0, '#00ffff');
      barGrad.addColorStop(1, '#a855f7');

      ctx.fillStyle = barGrad;
      ctx.fillRect(x + 1, horizonY - h, barWidth - 2, h);
    }
    ctx.restore();
  }
}
