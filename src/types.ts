export type VisualizerStyle = 'circular' | 'waveform' | 'bars' | 'particles' | 'retro';

export type BackgroundType = 'solid' | 'gradient' | 'image';

export interface ColorPalette {
  id: string;
  name: string;
  colors: string[]; // Gradient or primary color colors
  glowColor: string;
}

export interface TextOverlay {
  text: string;
  font: 'sans' | 'space' | 'serif' | 'mono';
  size: number; // in pixels
  color: string;
  opacity: number; // 0 to 1
  position: 'top' | 'center' | 'bottom' | 'custom';
  customY: number; // 0 to 100 percentage from top
  glow: boolean;
}

export interface VisualizerConfig {
  style: VisualizerStyle;
  barCount: number;
  sensitivity: number;
  paletteId: string;
  glow: boolean;
  particleCount: number;
  lineWidth: number;
  circleRadius: number; // For circular visualizer
}

export interface BackgroundConfig {
  type: BackgroundType;
  solidColor: string;
  gradientFrom: string;
  gradientTo: string;
  gradientAngle: number;
  imageUrl: string;
  imageBlur: number; // in pixels
  imageDim: number; // opacity percentage (0-100)
}

export interface AudioTrack {
  id: string;
  title: string;
  artist: string;
  url: string; // Blob URL or path or synthesis
  duration: number; // in seconds
  isPreset: boolean;
}

export type ExportState = 'idle' | 'recording' | 'processing' | 'completed' | 'failed';

export interface ExportProgress {
  state: ExportState;
  elapsed: number; // in seconds
  total: number; // in seconds
  percentage: number; // 0 to 100
  videoBlobUrl?: string;
  error?: string;
}
