import { ColorPalette, BackgroundConfig } from './types';

export const PALETTES: ColorPalette[] = [
  {
    id: 'cyberpunk',
    name: 'Neon Cyberpunk',
    colors: ['#ff007f', '#00f0ff', '#7000ff'],
    glowColor: 'rgba(255, 0, 127, 0.5)'
  },
  {
    id: 'sunset',
    name: 'Sunset Glow',
    colors: ['#ff7e5f', '#feb47b', '#86a8e7'],
    glowColor: 'rgba(255, 126, 95, 0.5)'
  },
  {
    id: 'matrix',
    name: 'Emerald Matrix',
    colors: ['#00ff66', '#00f5d4', '#11998e'],
    glowColor: 'rgba(0, 255, 102, 0.5)'
  },
  {
    id: 'solar',
    name: 'Solar Flare',
    colors: ['#f857a6', '#ff5858', '#ffd200'],
    glowColor: 'rgba(255, 88, 88, 0.5)'
  },
  {
    id: 'cosmic',
    name: 'Cosmic Dust',
    colors: ['#9d4edf', '#5a189a', '#240046', '#00f0ff'],
    glowColor: 'rgba(157, 78, 223, 0.5)'
  },
  {
    id: 'ice',
    name: 'Minimalist Ice',
    colors: ['#e0f7fa', '#80deea', '#26c6da'],
    glowColor: 'rgba(128, 222, 234, 0.4)'
  }
];

export const GRADIENT_PRESETS = [
  { name: 'Aurora Borealis', from: '#0575e6', to: '#00f260' },
  { name: 'Midnight Blue', from: '#0f2027', to: '#203a43' },
  { name: 'Purple Sunset', from: '#3a1c71', to: '#d76d77' },
  { name: 'Warm Charcoal', from: '#1f1c2c', to: '#928dab' },
  { name: 'Ocean Depth', from: '#2b5876', to: '#4e4376' }
];

export const STOCK_BACKGROUNDS = [
  {
    name: 'Abstract Cyber Wave',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1200&auto=format&fit=crop'
  },
  {
    name: 'Deep Space Nebula',
    url: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?q=80&w=1200&auto=format&fit=crop'
  },
  {
    name: 'Calming Waves',
    url: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?q=80&w=1200&auto=format&fit=crop'
  },
  {
    name: 'Golden Hour Mountain',
    url: 'https://images.unsplash.com/photo-1475924156734-496f6cac6ec1?q=80&w=1200&auto=format&fit=crop'
  }
];
