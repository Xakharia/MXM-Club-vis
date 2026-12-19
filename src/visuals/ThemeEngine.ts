import { MusicFeatures, VisualThemeType, AIThemeConfig } from '../types/visualizer';

export interface VisualThemeRenderContext {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  features: MusicFeatures;
  backgroundColor: string;
  backgroundAlreadyCleared?: boolean;
  strobeEnabled: boolean;
  strobeIntensity: number;
  strobeSensitivity?: number; // Bass frequency strobe sensitivity (0.05 to 0.90 max 90%, default 75%)
  strobeColor?: string;
  strobeMode?: string;
  strobeSpeedHz?: number;
  reducedFlashMode: boolean;
  motionBlur: number;
  deltaTime: number;
  elapsedTime: number;
  aiThemeConfig?: AIThemeConfig;
}

export interface VisualTheme {
  readonly id: VisualThemeType;
  readonly name: string;
  readonly description: string;
  init?(ctx: VisualThemeRenderContext): void;
  render(context: VisualThemeRenderContext): void;
  destroy?(): void;
}

export class ThemeRegistry {
  private static themes: Map<VisualThemeType, VisualTheme> = new Map();

  public static register(theme: VisualTheme): void {
    ThemeRegistry.themes.set(theme.id, theme);
  }

  public static get(id: VisualThemeType): VisualTheme | undefined {
    return ThemeRegistry.themes.get(id);
  }

  public static getAll(): VisualTheme[] {
    return Array.from(ThemeRegistry.themes.values());
  }

  public static has(id: VisualThemeType): boolean {
    return ThemeRegistry.themes.has(id);
  }
}
