import { VisualizerConfig } from '../types';
import { PALETTES } from '../presets';
import { Sliders, Sparkles } from 'lucide-react';

interface VisualizerSettingsProps {
  config: VisualizerConfig;
  onChange: (newConfig: VisualizerConfig) => void;
}

export default function VisualizerSettings({ config, onChange }: VisualizerSettingsProps) {
  const styles: { id: VisualizerConfig['style']; name: string; desc: string }[] = [
    { id: 'circular', name: 'Radial Ring', desc: 'Concentric audio spikes radiating out from center' },
    { id: 'bars', name: 'Equalizer Bars', desc: 'Classic vertical frequency columns with decaying peak lines' },
    { id: 'waveform', name: 'Waveform', desc: 'Smooth flowing real-time oscilloscope line wave' },
    { id: 'particles', name: 'Particle Storm', desc: 'Starfield speed and size reacts to sub-bass frequencies' },
    { id: 'retro', name: 'Retro Sunset', desc: '80s Grid Horizon with glowing skyscraper equalizer columns' }
  ];

  const updateField = (field: keyof VisualizerConfig, value: any) => {
    onChange({ ...config, [field]: value });
  };

  return (
    <div className="bg-[#121212] border border-gray-800 rounded-2xl p-5 space-y-5" id="visualizer-settings-panel">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 font-space">2. Visualizer Style</h3>
        <p className="text-xs text-gray-500 mt-1">Select and adjust the reactive visualizer rendering engine.</p>
      </div>

      {/* Grid of Styles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {styles.map((style) => (
          <button
            key={style.id}
            onClick={() => updateField('style', style.id)}
            className={`p-3 text-left rounded-xl border transition-all ${
              config.style === style.id
                ? 'bg-indigo-600/20 border-indigo-500 text-white'
                : 'bg-[#0a0a0a] border-gray-800 text-gray-400 hover:border-gray-700 hover:text-white'
            }`}
          >
            <span className="text-xs font-semibold block">{style.name}</span>
            <span className="text-[10px] text-gray-500 block leading-normal mt-0.5">{style.desc}</span>
          </button>
        ))}
      </div>

      <div className="border-t border-gray-800 pt-4 space-y-4">
        {/* Color Palette Presets */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block">Color Palette</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {PALETTES.map((palette) => (
              <button
                key={palette.id}
                onClick={() => updateField('paletteId', palette.id)}
                className={`p-2 rounded-xl border text-left transition-all ${
                  config.paletteId === palette.id
                    ? 'bg-indigo-600/20 border-indigo-500 text-white'
                    : 'bg-[#0a0a0a] border-gray-800 text-gray-400 hover:border-gray-700'
                }`}
              >
                <span className="text-[10px] font-medium text-gray-300 block mb-1">{palette.name}</span>
                <div className="flex gap-1">
                  {palette.colors.slice(0, 3).map((col, idx) => (
                    <div
                      key={idx}
                      className="w-3.5 h-3.5 rounded-full border border-white/10"
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Sensitivity */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-[10px] uppercase tracking-widest font-bold text-gray-500">
              <span>Sensitivity</span>
              <span className="font-mono">{config.sensitivity.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="3"
              step="0.1"
              value={config.sensitivity}
              onChange={(e) => updateField('sensitivity', parseFloat(e.target.value))}
              className="w-full h-1 bg-gray-800 rounded-lg appearance-none accent-indigo-500 cursor-pointer"
            />
          </div>

          {/* Line Width */}
          {['circular', 'waveform'].includes(config.style) && (
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[10px] uppercase tracking-widest font-bold text-gray-500">
                <span>Line Thickness</span>
                <span className="font-mono">{config.lineWidth}px</span>
              </div>
              <input
                type="range"
                min="1"
                max="8"
                step="1"
                value={config.lineWidth}
                onChange={(e) => updateField('lineWidth', parseInt(e.target.value))}
                className="w-full h-1 bg-gray-800 rounded-lg appearance-none accent-indigo-500 cursor-pointer"
              />
            </div>
          )}

          {/* Bar count */}
          {['circular', 'bars'].includes(config.style) && (
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[10px] uppercase tracking-widest font-bold text-gray-500">
                <span>Resolution (Bars)</span>
                <span className="font-mono">{config.barCount} bars</span>
              </div>
              <input
                type="range"
                min="16"
                max="128"
                step="16"
                value={config.barCount}
                onChange={(e) => updateField('barCount', parseInt(e.target.value))}
                className="w-full h-1 bg-gray-800 rounded-lg appearance-none accent-indigo-500 cursor-pointer"
              />
            </div>
          )}

          {/* Circle radius */}
          {config.style === 'circular' && (
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[10px] uppercase tracking-widest font-bold text-gray-500">
                <span>Core Ring Size</span>
                <span className="font-mono">{config.circleRadius}px</span>
              </div>
              <input
                type="range"
                min="60"
                max="180"
                step="5"
                value={config.circleRadius}
                onChange={(e) => updateField('circleRadius', parseInt(e.target.value))}
                className="w-full h-1 bg-gray-800 rounded-lg appearance-none accent-indigo-500 cursor-pointer"
              />
            </div>
          )}

          {/* Particle Count */}
          {config.style === 'particles' && (
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[10px] uppercase tracking-widest font-bold text-gray-500">
                <span>Particle Count</span>
                <span className="font-mono">{config.particleCount} stars</span>
              </div>
              <input
                type="range"
                min="50"
                max="250"
                step="25"
                value={config.particleCount}
                onChange={(e) => updateField('particleCount', parseInt(e.target.value))}
                className="w-full h-1 bg-gray-800 rounded-lg appearance-none accent-indigo-500 cursor-pointer"
              />
            </div>
          )}
        </div>

        {/* Extra Toggles */}
        <div className="flex items-center gap-3 bg-[#0a0a0a] p-3 rounded-xl border border-gray-800">
          <input
            type="checkbox"
            id="glow"
            checked={config.glow}
            onChange={(e) => updateField('glow', e.target.checked)}
            className="w-4 h-4 rounded border-gray-800 text-indigo-500 focus:ring-indigo-500 focus:ring-offset-black bg-gray-900"
          />
          <label htmlFor="glow" className="text-xs text-gray-300 font-medium cursor-pointer flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" /> Enable Neon Glow Layer Effects
          </label>
        </div>
      </div>
    </div>
  );
}
