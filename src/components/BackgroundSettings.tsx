import React, { useRef, useState } from 'react';
import { BackgroundConfig } from '../types';
import { GRADIENT_PRESETS, STOCK_BACKGROUNDS } from '../presets';
import { Palette, Layers, Image as ImageIcon, Upload } from 'lucide-react';

interface BackgroundSettingsProps {
  config: BackgroundConfig;
  onChange: (newConfig: BackgroundConfig) => void;
}

export default function BackgroundSettings({ config, onChange }: BackgroundSettingsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  const updateField = (field: keyof BackgroundConfig, value: any) => {
    onChange({ ...config, [field]: value });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const url = URL.createObjectURL(file);
      updateField('imageUrl', url);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('image/')) {
        const url = URL.createObjectURL(file);
        updateField('imageUrl', url);
      }
    }
  };

  const types: { id: BackgroundConfig['type']; name: string; icon: any }[] = [
    { id: 'solid', name: 'Solid Color', icon: Palette },
    { id: 'gradient', name: 'Linear Gradient', icon: Layers },
    { id: 'image', name: 'Art / Image', icon: ImageIcon }
  ];

  return (
    <div className="bg-[#121212] border border-gray-800 rounded-2xl p-5 space-y-5" id="background-settings-panel">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 font-space">3. Video Background</h3>
        <p className="text-xs text-gray-500 mt-1">Configure the backdrop aesthetics of your synthesized video frame.</p>
      </div>

      {/* Tabs */}
      <div className="flex bg-[#0a0a0a] p-1 rounded-xl border border-gray-800">
        {types.map((type) => {
          const Icon = type.icon;
          return (
            <button
              key={type.id}
              onClick={() => updateField('type', type.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg transition-all ${
                config.type === type.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{type.name}</span>
            </button>
          );
        })}
      </div>

      {/* Solid options */}
      {config.type === 'solid' && (
        <div className="space-y-3 pt-1">
          <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block">Background Color</label>
          <div className="flex gap-2.5 items-center">
            <input
              type="color"
              value={config.solidColor}
              onChange={(e) => updateField('solidColor', e.target.value)}
              className="w-12 h-12 rounded-lg border border-gray-800 bg-transparent cursor-pointer p-0"
            />
            <div className="space-y-1">
              <input
                type="text"
                value={config.solidColor.toUpperCase()}
                onChange={(e) => updateField('solidColor', e.target.value)}
                placeholder="#000000"
                className="bg-[#0a0a0a] border border-gray-800 text-xs font-mono rounded-lg px-2.5 py-1.5 text-gray-200 w-28 focus:outline-none focus:border-indigo-500"
              />
              <span className="text-[10px] text-gray-500 block">Select custom hex color</span>
            </div>
          </div>
        </div>
      )}

      {/* Gradient options */}
      {config.type === 'gradient' && (
        <div className="space-y-4 pt-1">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block">Linear Gradient Presets</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {GRADIENT_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  onClick={() => {
                    updateField('gradientFrom', preset.from);
                    updateField('gradientTo', preset.to);
                  }}
                  className={`p-2 rounded-xl border text-left transition-all ${
                    config.gradientFrom === preset.from && config.gradientTo === preset.to
                      ? 'bg-indigo-600/20 border-indigo-500 text-white'
                      : 'bg-[#0a0a0a] border-gray-800 text-gray-400 hover:border-gray-700'
                  }`}
                >
                  <span className="text-[10px] font-medium text-gray-300 block mb-1.5">{preset.name}</span>
                  <div
                    className="h-3 rounded-md border border-white/5"
                    style={{ background: `linear-gradient(90deg, ${preset.from}, ${preset.to})` }}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">From</label>
              <div className="flex gap-1.5 items-center">
                <input
                  type="color"
                  value={config.gradientFrom}
                  onChange={(e) => updateField('gradientFrom', e.target.value)}
                  className="w-7 h-7 rounded border border-gray-850 bg-transparent cursor-pointer"
                />
                <input
                  type="text"
                  value={config.gradientFrom.toUpperCase()}
                  onChange={(e) => updateField('gradientFrom', e.target.value)}
                  className="bg-[#0a0a0a] border border-gray-800 text-[10px] font-mono rounded px-1.5 py-1 text-gray-200 w-20 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">To</label>
              <div className="flex gap-1.5 items-center">
                <input
                  type="color"
                  value={config.gradientTo}
                  onChange={(e) => updateField('gradientTo', e.target.value)}
                  className="w-7 h-7 rounded border border-gray-850 bg-transparent cursor-pointer"
                />
                <input
                  type="text"
                  value={config.gradientTo.toUpperCase()}
                  onChange={(e) => updateField('gradientTo', e.target.value)}
                  className="bg-[#0a0a0a] border border-gray-800 text-[10px] font-mono rounded px-1.5 py-1 text-gray-200 w-20 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest flex justify-between">
                <span>Angle</span>
                <span className="font-mono">{config.gradientAngle}°</span>
              </label>
              <input
                type="range"
                min="0"
                max="360"
                value={config.gradientAngle}
                onChange={(e) => updateField('gradientAngle', parseInt(e.target.value))}
                className="w-full h-1 bg-gray-800 rounded appearance-none accent-indigo-500 cursor-pointer mt-3"
              />
            </div>
          </div>
        </div>
      )}

      {/* Image options */}
      {config.type === 'image' && (
        <div className="space-y-4 pt-1">
          {/* Unsplash Presets */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block">Stock Art Presets</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {STOCK_BACKGROUNDS.map((bg) => (
                <button
                  key={bg.name}
                  onClick={() => updateField('imageUrl', bg.url)}
                  className={`relative aspect-video rounded-xl overflow-hidden border transition-all ${
                    config.imageUrl === bg.url
                      ? 'border-indigo-500 ring-2 ring-indigo-500/20 shadow'
                      : 'border-gray-800 hover:border-gray-700'
                  }`}
                >
                  <img
                    src={bg.url}
                    alt={bg.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-1.5 text-[8px] font-medium text-white/90 text-center truncate">
                    {bg.name}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Upload / Drag Box */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all ${
                dragActive
                  ? 'border-indigo-500 bg-indigo-600/10'
                  : 'border-gray-800 bg-[#0a0a0a] hover:border-indigo-500 text-gray-400'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />
              <Upload className="w-5 h-5 mx-auto mb-1 text-gray-500" />
              <span className="text-[10px] font-medium block">Drag image file or click to upload</span>
              <span className="text-[9px] text-gray-500 block mt-0.5">Supports PNG, JPG, WebP</span>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block">Image Web URL</label>
              <input
                type="url"
                value={config.imageUrl}
                onChange={(e) => updateField('imageUrl', e.target.value)}
                placeholder="https://example.com/image.jpg"
                className="w-full bg-[#0a0a0a] border border-gray-800 text-xs rounded-lg px-2.5 py-1.5 text-gray-200 focus:outline-none focus:border-indigo-500"
              />
              <span className="text-[9px] text-gray-500 block leading-tight">
                ⚠️ Ensure host supports CORS (e.g. Unsplash), otherwise recording will be blocked. Prefer local file upload.
              </span>
            </div>
          </div>

          {/* Blur and Dim sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-gray-800 pt-3">
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[10px] uppercase tracking-widest font-bold text-gray-500">
                <span>Background Blur</span>
                <span className="font-mono">{config.imageBlur}px</span>
              </div>
              <input
                type="range"
                min="0"
                max="15"
                step="1"
                value={config.imageBlur}
                onChange={(e) => updateField('imageBlur', parseInt(e.target.value))}
                className="w-full h-1 bg-gray-800 rounded-lg appearance-none accent-indigo-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[10px] uppercase tracking-widest font-bold text-gray-500">
                <span>Background Dim (Shadow)</span>
                <span className="font-mono">{config.imageDim}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="90"
                step="5"
                value={config.imageDim}
                onChange={(e) => updateField('imageDim', parseInt(e.target.value))}
                className="w-full h-1 bg-gray-800 rounded-lg appearance-none accent-indigo-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
