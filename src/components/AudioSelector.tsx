import React, { useRef, useState } from 'react';
import { Upload, Music, Mic, Volume2, Play, Pause, Square } from 'lucide-react';

interface AudioSelectorProps {
  onAudioFileSelect: (file: File) => void;
  onSelectSynth: (type: 'ambient' | 'cyber' | null) => void;
  onSelectMic: (active: boolean) => void;
  isPlaying: boolean;
  onPlayPause: () => void;
  onStop: () => void;
  selectedSource: 'file' | 'synth-ambient' | 'synth-cyber' | 'mic' | 'none';
  audioFileName: string;
  volume: number;
  onVolumeChange: (vol: number) => void;
}

export default function AudioSelector({
  onAudioFileSelect,
  onSelectSynth,
  onSelectMic,
  isPlaying,
  onPlayPause,
  onStop,
  selectedSource,
  audioFileName,
  volume,
  onVolumeChange
}: AudioSelectorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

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
      if (file.type.startsWith('audio/')) {
        onAudioFileSelect(file);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onAudioFileSelect(e.target.files[0]);
    }
  };

  return (
    <div className="bg-[#121212] border border-gray-800 rounded-2xl p-5 space-y-5" id="audio-input-panel">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 font-space">1. Audio Input Source</h3>
        <p className="text-xs text-gray-500 mt-1">Upload your own audio, play a synthesized loop, or stream your mic.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Synth 1 */}
        <button
          onClick={() => onSelectSynth('ambient')}
          className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
            selectedSource === 'synth-ambient'
              ? 'bg-indigo-600/20 border-indigo-500 text-indigo-400'
              : 'bg-[#0a0a0a] border-gray-800 text-gray-400 hover:border-gray-700 hover:text-white'
          }`}
          id="btn-synth-ambient"
        >
          <Music className="w-5 h-5 mb-1.5" />
          <span className="text-xs font-semibold block">Ambient Synth</span>
          <span className="text-[10px] text-gray-500 mt-0.5">Generates chords</span>
        </button>

        {/* Synth 2 */}
        <button
          onClick={() => onSelectSynth('cyber')}
          className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
            selectedSource === 'synth-cyber'
              ? 'bg-indigo-600/20 border-indigo-500 text-indigo-400'
              : 'bg-[#0a0a0a] border-gray-800 text-gray-400 hover:border-gray-700 hover:text-white'
          }`}
          id="btn-synth-cyber"
        >
          <Music className="w-5 h-5 mb-1.5" />
          <span className="text-xs font-semibold block">Cyber Synth</span>
          <span className="text-[10px] text-gray-500 mt-0.5">High-tempo beat</span>
        </button>

        {/* Live Mic */}
        <button
          onClick={() => onSelectMic(selectedSource !== 'mic')}
          className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
            selectedSource === 'mic'
              ? 'bg-indigo-600/20 border-indigo-500 text-indigo-400'
              : 'bg-[#0a0a0a] border-gray-800 text-gray-400 hover:border-gray-700 hover:text-white'
          }`}
          id="btn-live-mic"
        >
          <Mic className="w-5 h-5 mb-1.5" />
          <span className="text-xs font-semibold block">Live Microphone</span>
          <span className="text-[10px] text-gray-500 mt-0.5">Real-time spectrum</span>
        </button>
      </div>

      {/* Drag & Drop Audio Upload */}
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
          dragActive
            ? 'border-indigo-500 bg-indigo-600/10'
            : selectedSource === 'file'
            ? 'border-indigo-500 bg-[#0a0a0a] text-indigo-400'
            : 'border-gray-800 bg-[#0a0a0a] hover:border-indigo-500 text-gray-400 hover:text-white'
        }`}
        id="audio-dropzone"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={handleFileChange}
        />
        <Upload className="w-8 h-8 mx-auto mb-2 text-gray-500" />
        <p className="text-xs font-medium">
          {selectedSource === 'file' ? (
            <span className="text-indigo-400 font-mono text-xs break-all">{audioFileName}</span>
          ) : (
            'Drag & drop audio or click to browse'
          )}
        </p>
        <p className="text-[10px] text-gray-500 mt-1">Supports MP3, WAV, M4A, OGG up to 50MB</p>
      </div>

      {/* Main Playback and Volume Bar */}
      {selectedSource !== 'none' && (
        <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={onPlayPause}
              disabled={selectedSource === 'mic'}
              className={`p-2.5 rounded-full transition-all flex items-center justify-center ${
                selectedSource === 'mic'
                  ? 'bg-gray-800 text-gray-600 cursor-not-allowed'
                  : isPlaying
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md'
                  : 'bg-white hover:bg-gray-200 text-black shadow-md'
              }`}
              id="playback-play-pause"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
            </button>
            <button
              onClick={onStop}
              disabled={selectedSource === 'mic'}
              className="p-2.5 rounded-full bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              id="playback-stop"
            >
              <Square className="w-4 h-4 fill-current" />
            </button>
            <div className="text-xs">
              <span className="text-gray-300 font-medium font-mono">
                {selectedSource === 'mic' ? 'Live Stream' : isPlaying ? 'Playing' : 'Ready'}
              </span>
              <span className="text-gray-700 mx-1.5">|</span>
              <span className="text-[10px] text-gray-500 font-mono capitalize">
                {selectedSource.replace('synth-', '')} mode
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Volume2 className="w-4 h-4 text-gray-400" />
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              className="h-1.5 rounded-lg appearance-none bg-gray-800 accent-indigo-500 cursor-pointer w-24 sm:w-32"
            />
            <span className="text-[10px] font-mono text-gray-500 w-8 text-right">{Math.round(volume * 100)}%</span>
          </div>
        </div>
      )}
    </div>
  );
}
