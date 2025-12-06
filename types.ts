export interface BeadColor {
  id: string;
  name: string;
  hex: string;
  brand: 'Perler' | 'Hama' | 'Artkal';
}

export interface PixelData {
  x: number;
  y: number;
  color: BeadColor;
}

export interface TemplateConfig {
  width: number; // in beads
  height: number; // in beads (calculated based on aspect ratio)
  dither: boolean;
  brightness: number; // -1 to 1
  contrast: number; // -1 to 1
}

export interface GenerationConfig {
  prompt: string;
  aspectRatio: '1:1' | '3:4' | '4:3' | '16:9' | '9:16';
}

export type LoadingState = 'idle' | 'processing' | 'generating' | 'error';
