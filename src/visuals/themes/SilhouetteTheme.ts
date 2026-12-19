import { VisualTheme, VisualThemeRenderContext } from '../ThemeEngine';

export class SilhouetteTheme implements VisualTheme {
  public readonly id = 'silhouette';
  public readonly name = 'Silhouette Club';
  public readonly description = 'Ultra high-contrast club silhouettes backlit by shifting atmospheric beam colors.';

  private colorPhase: number = 0;

  public render(context: VisualThemeRenderContext): void {
    const { ctx, width, height, features, backgroundColor, elapsedTime } = context;

    this.colorPhase += 0.015 + features.energy * 0.03;

    // Dynamic backlight atmosphere
    const bgGrad = ctx.createRadialGradient(
      width / 2, height * 0.45, 20,
      width / 2, height * 0.5, Math.max(width, height) * 0.7
    );

    const hue1 = (this.colorPhase * 60) % 360;
    const hue2 = (hue1 + 90) % 360;

    bgGrad.addColorStop(0, `hsla(${hue1}, 90%, 50%, ${0.5 + features.kickPulse * 0.3})`);
    bgGrad.addColorStop(0.5, `hsla(${hue2}, 85%, 25%, 0.25)`);
    bgGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    if (!context.backgroundAlreadyCleared && context.motionBlur <= 0) {
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.fillStyle = bgGrad;
    ctx.fillRect(-width, -height, width * 3, height * 3);

    // Radiating backlight rays
    const rays = 18;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < rays; i++) {
      const angle = (i / rays) * Math.PI * 2 + elapsedTime * 0.2;
      const rayLen = Math.max(width, height) * 1.5;
      ctx.beginPath();
      ctx.moveTo(width / 2, height * 0.45);
      ctx.lineTo(
        width / 2 + Math.cos(angle - 0.08) * rayLen,
        height * 0.45 + Math.sin(angle - 0.08) * rayLen
      );
      ctx.lineTo(
        width / 2 + Math.cos(angle + 0.08) * rayLen,
        height * 0.45 + Math.sin(angle + 0.08) * rayLen
      );
      ctx.closePath();
      ctx.fillStyle = `hsla(${hue1}, 100%, 70%, ${(0.05 + features.bass * 0.08).toFixed(3)})`;
      ctx.fill();
    }
    ctx.restore();

    // Foreground silhouette club crowd / dancer
    const cy = height * 0.88;
    ctx.save();
    ctx.fillStyle = '#000000';

    // Base floor extended to cover X/Y offsets smoothly
    ctx.fillRect(-width, cy, width * 3, height * 2);

    // Crowd shapes bouncing to kick
    const crowdCount = 14;
    const crowdStep = width / crowdCount;
    const bounce = features.kickPulse * 22;

    for (let i = -6; i <= crowdCount + 6; i++) {
      const x = i * crowdStep;
      const idxMod = ((i % 3) + 3) % 3;
      const idxAbs = Math.abs(i);
      const headR = 24 + idxMod * 4;
      const headY = cy - 40 - ((idxAbs * 7) % 25) - (idxAbs % 2 === 0 ? bounce : bounce * 0.5);

      ctx.beginPath();
      ctx.arc(x, headY, headR, 0, Math.PI * 2);
      ctx.fill();

      // Torso
      ctx.beginPath();
      ctx.moveTo(x - headR * 1.6, cy + 20);
      ctx.lineTo(x + headR * 1.6, cy + 20);
      ctx.lineTo(x + headR * 0.8, headY + 10);
      ctx.lineTo(x - headR * 0.8, headY + 10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}
