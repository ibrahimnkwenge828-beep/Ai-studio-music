import { TextOverlay } from '../types';
import { Type, Trash2, Plus } from 'lucide-react';

interface TextSettingsProps {
  overlays: TextOverlay[];
  onChange: (newOverlays: TextOverlay[]) => void;
}

export default function TextSettings({ overlays, onChange }: TextSettingsProps) {
  const fonts = [
    { id: 'sans', name: 'Inter (Sans)' },
    { id: 'space', name: 'Space Grotesk (Tech)' },
    { id: 'serif', name: 'Playfair Display (Serif)' },
    { id: 'mono', name: 'JetBrains Mono (Mono)' }
  ] as const;

  const positions = [
    { id: 'top', name: 'Top Banner' },
    { id: 'center', name: 'Centered Focus' },
    { id: 'bottom', name: 'Bottom Caption' },
    { id: 'custom', name: 'Custom Height' }
  ] as const;

  const updateOverlay = (index: number, field: keyof TextOverlay, value: any) => {
    const updated = [...overlays];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  const removeOverlay = (index: number) => {
    onChange(overlays.filter((_, i) => i !== index));
  };

  const addOverlay = () => {
    if (overlays.length >= 5) return; // limit to 5 overlays
    const newOverlay: TextOverlay = {
      text: 'Custom Caption',
      font: 'sans',
      size: 32,
      color: '#ffffff',
      opacity: 1,
      position: 'bottom',
      customY: 80,
      glow: false
    };
    onChange([...overlays, newOverlay]);
  };

  return (
    <div className="bg-[#121212] border border-gray-800 rounded-2xl p-5 space-y-5" id="text-overlays-panel">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 font-space">4. Text Overlays</h3>
          <p className="text-xs text-gray-500 mt-1">Add titles, artist badges, scrolling captions, or a watermark.</p>
        </div>
        <button
          onClick={addOverlay}
          disabled={overlays.length >= 5}
          className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-500 disabled:bg-[#0a0a0a] disabled:text-gray-600 disabled:cursor-not-allowed text-white font-semibold text-xs px-2.5 py-1.5 rounded-lg transition-all shadow-md"
          id="btn-add-overlay"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Line</span>
        </button>
      </div>

      <div className="space-y-4">
        {overlays.length === 0 ? (
          <div className="text-center py-6 border border-dashed border-gray-800 rounded-xl bg-[#0a0a0a] text-gray-500 text-xs">
            No active text overlays. Click "Add Line" to overlay titles.
          </div>
        ) : (
          overlays.map((overlay, idx) => (
            <div key={idx} className="bg-[#0a0a0a] rounded-xl p-4 border border-gray-800 space-y-3.5 relative animate-fade-in">
              <div className="flex gap-2 items-center justify-between">
                <span className="text-[10px] font-mono text-gray-500 uppercase tracking-widest font-semibold">Line {idx + 1}</span>
                <button
                  onClick={() => removeOverlay(idx)}
                  className="p-1 rounded hover:bg-gray-800 text-gray-500 hover:text-red-400 transition-all"
                  title="Delete Line"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Text Input */}
              <div className="flex gap-2 items-center">
                <Type className="w-4 h-4 text-gray-500 shrink-0" />
                <input
                  type="text"
                  value={overlay.text}
                  onChange={(e) => updateOverlay(idx, 'text', e.target.value)}
                  placeholder="Enter custom overlay text..."
                  className="w-full bg-[#121212] border border-gray-800 text-xs rounded-lg px-2.5 py-1.5 text-gray-200 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Grid of Styles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {/* Font Select */}
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">Font Pair</label>
                  <select
                    value={overlay.font}
                    onChange={(e) => updateOverlay(idx, 'font', e.target.value)}
                    className="w-full bg-[#121212] border border-gray-800 text-xs rounded-md px-2 py-1.5 text-gray-300 focus:outline-none focus:border-indigo-500"
                  >
                    {fonts.map((f) => (
                      <option key={f.id} value={f.id} className="bg-[#121212]">
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Position Select */}
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">Screen Placement</label>
                  <select
                    value={overlay.position}
                    onChange={(e) => updateOverlay(idx, 'position', e.target.value)}
                    className="w-full bg-[#121212] border border-gray-800 text-xs rounded-md px-2 py-1.5 text-gray-300 focus:outline-none focus:border-indigo-500"
                  >
                    {positions.map((p) => (
                      <option key={p.id} value={p.id} className="bg-[#121212]">
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Extra Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {/* Font Size */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-[9px] font-bold text-gray-500 uppercase tracking-widest">
                    <span>Font Size</span>
                    <span className="font-mono">{overlay.size}px</span>
                  </div>
                  <input
                    type="range"
                    min="14"
                    max="96"
                    step="2"
                    value={overlay.size}
                    onChange={(e) => updateOverlay(idx, 'size', parseInt(e.target.value))}
                    className="w-full h-1 bg-gray-800 rounded appearance-none accent-indigo-500 cursor-pointer mt-2"
                  />
                </div>

                {/* Custom Y Height */}
                {overlay.position === 'custom' && (
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-[9px] font-bold text-gray-500 uppercase tracking-widest">
                      <span>Y-Position Height</span>
                      <span className="font-mono">{overlay.customY}%</span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="95"
                      step="1"
                      value={overlay.customY}
                      onChange={(e) => updateOverlay(idx, 'customY', parseInt(e.target.value))}
                      className="w-full h-1 bg-gray-800 rounded appearance-none accent-indigo-500 cursor-pointer mt-2"
                    />
                  </div>
                )}
              </div>

              {/* Color, Opacity & Glow */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-850">
                {/* Text Color */}
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={overlay.color}
                    onChange={(e) => updateOverlay(idx, 'color', e.target.value)}
                    className="w-5 h-5 rounded border border-gray-800 bg-transparent cursor-pointer p-0"
                  />
                  <input
                    type="text"
                    value={overlay.color.toUpperCase()}
                    onChange={(e) => updateOverlay(idx, 'color', e.target.value)}
                    className="bg-[#121212] border border-gray-800 text-[10px] font-mono rounded px-1.5 py-0.5 text-gray-300 w-16 focus:outline-none"
                  />
                </div>

                {/* Opacity */}
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">Opacity</span>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={overlay.opacity}
                    onChange={(e) => updateOverlay(idx, 'opacity', parseFloat(e.target.value))}
                    className="w-16 h-1 bg-gray-800 rounded appearance-none accent-indigo-500 cursor-pointer"
                  />
                  <span className="text-[10px] font-mono text-gray-500 w-6">{Math.round(overlay.opacity * 100)}%</span>
                </div>

                {/* Glow Toggle */}
                <label className="flex items-center gap-1.5 cursor-pointer text-[10px] font-bold text-gray-400">
                  <input
                    type="checkbox"
                    checked={overlay.glow}
                    onChange={(e) => updateOverlay(idx, 'glow', e.target.checked)}
                    className="w-3 h-3 rounded border-gray-800 text-indigo-500 bg-gray-950 focus:ring-indigo-500 focus:ring-offset-black"
                  />
                  <span>Glow Effect</span>
                </label>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
