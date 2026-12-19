import { VisualTheme, VisualThemeRenderContext } from '../ThemeEngine';

export class LiquidTheme implements VisualTheme {
  public readonly id = 'liquid';
  public readonly name = 'Liquid';
  public readonly description = 'Viscous audio-reactive fluid orb with harmonic liquid waves and bass deformation.';

  private wavePhase: number = 0;

  public render(context: VisualThemeRenderContext): void {
    const { ctx, width, height, features, backgroundColor, elapsedTime } = context;
    const cx = width / 2;
    const cy = height / 2;
    const baseR = Math.min(width, height) * 0.24;

    if (!context.backgroundAlreadyCleared && context.motionBlur <= 0) {
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);
    }

    this.wavePhase += 0.03 + features.mid * 0.05;

    // Harmonic liquid orb
    const points = 64;
    const angleStep = (Math.PI * 2) / points;

    ctx.save();
    ctx.beginPath();

    for (let i = 0; i <= points; i++) {
      const theta = i * angleStep;
      // Multi-harmonic deform
      const d1 = Math.sin(theta * 4 + this.wavePhase) * (features.bass * 35);
      const d2 = Math.cos(theta * 7 - this.wavePhase * 1.5) * (features.mid * 20);
      const d3 = Math.sin(theta * 12 + this.wavePhase * 2) * (features.high * 15);
      const r = baseR * (1 + features.kickPulse * 0.25) + d1 + d2 + d3;

      const x = cx + Math.cos(theta) * r;
      const y = cy + Math.sin(theta) * r;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.closePath();

    // Metallic liquid gradient
    const grad = ctx.createRadialGradient(cx - baseR * 0.3, cy - baseR * 0.3, baseR * 0.1, cx, cy, baseR * 1.4);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.3, '#38bdf8');
    grad.addColorStop(0.7, '#8b5cf6');
    grad.addColorStop(1, '#0f172a');

    ctx.fillStyle = grad;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 25 + features.kickPulse * 25;
    ctx.fill();

    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.restore();
  }
}
