import { useState, useRef, useEffect } from 'react';
import { VisualizerConfig, BackgroundConfig, TextOverlay } from './types';
import { AudioSynth } from './utils/audioSynth';
import VideoVisualizer from './components/VideoVisualizer';
import AudioSelector from './components/AudioSelector';
import VisualizerSettings from './components/VisualizerSettings';
import BackgroundSettings from './components/BackgroundSettings';
import TextSettings from './components/TextSettings';
import ExporterWidget from './components/ExporterWidget';
import { Music, Sliders, Layers, Type, Film, Sparkles, Monitor, Smartphone } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  // 1. Audio States
  const [selectedSource, setSelectedSource] = useState<'file' | 'synth-ambient' | 'synth-cyber' | 'mic' | 'none'>('none');
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [audioFileName, setAudioFileName] = useState('');
  const [trackDuration, setTrackDuration] = useState(0);
  const [isPortrait, setIsPortrait] = useState(false); // Default is Landscape (16:9)

  // 2. Customizations States
  const [visualizerConfig, setVisualizerConfig] = useState<VisualizerConfig>({
    style: 'circular',
    barCount: 64,
    sensitivity: 1.2,
    paletteId: 'cyberpunk',
    glow: true,
    particleCount: 100,
    lineWidth: 3,
    circleRadius: 100
  });

  const [backgroundConfig, setBackgroundConfig] = useState<BackgroundConfig>({
    type: 'gradient',
    solidColor: '#0a0d14',
    gradientFrom: '#1f1c2c',
    gradientTo: '#928dab',
    gradientAngle: 135,
    imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1200&auto=format&fit=crop',
    imageBlur: 4,
    imageDim: 40
  });

  const [textOverlays, setTextOverlays] = useState<TextOverlay[]>([
    {
      text: 'SYNTHESIZED HARMONY',
      font: 'space',
      size: 36,
      color: '#ffffff',
      opacity: 1,
      position: 'center',
      customY: 50,
      glow: true
    },
    {
      text: 'Visualizer Studio',
      font: 'sans',
      size: 18,
      color: '#00f0ff',
      opacity: 0.8,
      position: 'bottom',
      customY: 80,
      glow: false
    }
  ]);

  // Active Tab
  const [activeTab, setActiveTab] = useState<'audio' | 'style' | 'backdrop' | 'text' | 'export'>('audio');

  // 3. Audio Graph Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const audioDestNodeRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const synthRef = useRef<AudioSynth>(new AudioSynth());
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micSourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);

  // Canvas Ref
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Initialize Audio Context and core nodes (Lazy loaded on first user gesture)
  const initAudio = () => {
    if (audioContextRef.current) return audioContextRef.current;

    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    audioContextRef.current = ctx;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyserRef.current = analyser;

    const gainNode = ctx.createGain();
    gainNode.gain.value = volume;
    gainNodeRef.current = gainNode;

    const destNode = ctx.createMediaStreamDestination();
    audioDestNodeRef.current = destNode;

    // Connect Analyser -> Gain -> Context Destination (speakers)
    analyser.connect(gainNode);
    gainNode.connect(ctx.destination);

    // ALSO connect Gain -> MediaStream Destination (MediaRecorder)
    gainNode.connect(destNode);

    return ctx;
  };

  // Synchronize gain volume slider
  useEffect(() => {
    if (gainNodeRef.current) {
      // In microphone mode, mute local speaker feedback loop to prevent howling
      if (selectedSource === 'mic') {
        gainNodeRef.current.gain.value = 0;
      } else {
        gainNodeRef.current.gain.value = volume;
      }
    }
  }, [volume, selectedSource]);

  // Cleanup active streams on source swap
  const cleanupCurrentSource = () => {
    setIsPlaying(false);

    // Stop synth if running
    synthRef.current.stop();

    // Stop uploaded audio
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current.currentTime = 0;
    }

    // Stop mic if running
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach(track => track.stop());
      micStreamRef.current = null;
    }
    if (micSourceNodeRef.current) {
      micSourceNodeRef.current.disconnect();
      micSourceNodeRef.current = null;
    }
  };

  // Handle uploaded audio file
  const handleAudioFileSelect = (file: File) => {
    cleanupCurrentSource();
    const ctx = initAudio();

    setAudioFileName(file.name);
    setSelectedSource('file');

    const fileUrl = URL.createObjectURL(file);

    // Create audio element if missing
    if (!audioElementRef.current) {
      const audio = new Audio();
      audio.crossOrigin = 'anonymous';
      audioElementRef.current = audio;

      // Connect HTML5 audio into analyser
      const source = ctx.createMediaElementSource(audio);
      source.connect(analyserRef.current!);
    }

    audioElementRef.current.src = fileUrl;
    audioElementRef.current.load();

    // Update overlay text with file metadata if desired
    const cleanName = file.name.replace(/\.[^/.]+$/, ""); // strip extension
    const updatedOverlays = [...textOverlays];
    if (updatedOverlays[0]) {
      updatedOverlays[0].text = cleanName.substring(0, 30).toUpperCase();
    }
    if (updatedOverlays[1]) {
      updatedOverlays[1].text = 'User Audio Track';
    }
    setTextOverlays(updatedOverlays);

    audioElementRef.current.onloadedmetadata = () => {
      setTrackDuration(audioElementRef.current?.duration || 0);
    };

    audioElementRef.current.onended = () => {
      setIsPlaying(false);
    };
  };

  // Handle procedural synthesiser launch
  const handleSelectSynth = (type: 'ambient' | 'cyber' | null) => {
    cleanupCurrentSource();
    const ctx = initAudio();

    if (!type) {
      setSelectedSource('none');
      return;
    }

    setSelectedSource(type === 'ambient' ? 'synth-ambient' : 'synth-cyber');
    setTrackDuration(60); // custom synthesis render default limit

    const updatedOverlays = [...textOverlays];
    if (updatedOverlays[0]) {
      updatedOverlays[0].text = type === 'ambient' ? 'AMBIENT STARFALL' : 'CYBERPUNK BEATS';
    }
    if (updatedOverlays[1]) {
      updatedOverlays[1].text = 'Procedural Web Synthesizer';
    }
    setTextOverlays(updatedOverlays);
  };

  // Handle Live Microphone activation
  const handleSelectMic = async (active: boolean) => {
    cleanupCurrentSource();
    if (!active) {
      setSelectedSource('none');
      return;
    }

    const ctx = initAudio();
    setSelectedSource('mic');
    setTrackDuration(0);

    const updatedOverlays = [...textOverlays];
    if (updatedOverlays[0]) {
      updatedOverlays[0].text = 'LIVE MICROPHONE FEED';
    }
    if (updatedOverlays[1]) {
      updatedOverlays[1].text = 'Real-time Ambient Spectrum';
    }
    setTextOverlays(updatedOverlays);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const source = ctx.createMediaStreamSource(stream);
      micSourceNodeRef.current = source;
      source.connect(analyserRef.current!);

      // Mute local loopback to prevent squeals
      if (gainNodeRef.current) gainNodeRef.current.gain.value = 0;
      setIsPlaying(true);
    } catch (err) {
      console.error('Error fetching mic feed:', err);
      setSelectedSource('none');
      alert('Could not access microphone. Please confirm browser frame permissions.');
    }
  };

  // Playback Control Triggers
  const handlePlayPause = () => {
    if (selectedSource === 'none' || selectedSource === 'mic') return;

    const ctx = initAudio();
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    if (isPlaying) {
      // Pause
      setIsPlaying(false);
      if (selectedSource.startsWith('synth')) {
        synthRef.current.stop();
      } else if (audioElementRef.current) {
        audioElementRef.current.pause();
      }
    } else {
      // Play
      setIsPlaying(true);
      if (selectedSource === 'synth-ambient' || selectedSource === 'synth-cyber') {
        synthRef.current.start(ctx, analyserRef.current!);
      } else if (audioElementRef.current) {
        audioElementRef.current.play();
      }
    }
  };

  const handleStop = () => {
    setIsPlaying(false);
    synthRef.current.stop();
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current.currentTime = 0;
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0d0d] text-gray-200 font-sans selection:bg-indigo-600 selection:text-white pb-12">
      {/* Header */}
      <header className="h-16 border-b border-gray-800 flex items-center justify-between px-8 bg-[#121212] sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 w-full">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-900/20">
              <Film className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white font-space">SONIC<span className="text-indigo-400">VISION</span></h1>
              <p className="text-[10px] text-gray-400">Pure Client-side Audio to Video Visualizer Studio</p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono bg-[#0a0a0a] px-3 py-1.5 rounded-lg border border-gray-800">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
            <span className="text-gray-300">GPU Hardware Rendering</span>
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left column: Visualizer Stage & Exporter */}
        <div className="lg:col-span-7 space-y-6">
          {/* Stage Controls */}
          <div className="flex items-center justify-between bg-[#121212] px-4 py-2.5 rounded-xl border border-gray-800">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider font-space">Visualizer Monitor</span>
            
            {/* Resolution/Orientation Toggle */}
            <div className="flex gap-1.5 bg-[#0a0a0a] p-1 rounded-lg border border-gray-800">
              <button
                onClick={() => setIsPortrait(false)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-semibold transition-all ${
                  !isPortrait
                    ? 'bg-indigo-600 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
                title="Landscape Video (16:9)"
              >
                <Monitor className="w-3 h-3" />
                <span>16:9 Landscape</span>
              </button>
              <button
                onClick={() => setIsPortrait(true)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-semibold transition-all ${
                  isPortrait
                    ? 'bg-indigo-600 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
                title="Portrait Video (9:16)"
              >
                <Smartphone className="w-3 h-3" />
                <span>9:16 Portrait</span>
              </button>
            </div>
          </div>

          {/* Core Interactive Canvas Visualizer */}
          <VideoVisualizer
            analyser={analyserRef.current}
            visualizerConfig={visualizerConfig}
            backgroundConfig={backgroundConfig}
            textOverlays={textOverlays}
            isPortrait={isPortrait}
            isPlaying={isPlaying}
            canvasRef={canvasRef}
          />

          {/* Exporter Card */}
          <ExporterWidget
            canvasRef={canvasRef}
            audioContextRef={audioContextRef}
            audioDestNodeRef={audioDestNodeRef}
            selectedSource={selectedSource}
            isPlaying={isPlaying}
            onStartPlayback={handlePlayPause}
            onStopPlayback={handleStop}
            trackDuration={trackDuration}
          />
        </div>

        {/* Right column: Config Sidebar Cards */}
        <div className="lg:col-span-5 space-y-6">
          {/* Menu Sidebar Tab Selectors */}
          <div className="flex bg-[#121212] p-1 rounded-xl border border-gray-800 overflow-x-auto scroller-hidden">
            <button
              onClick={() => setActiveTab('audio')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold rounded-lg shrink-0 transition-all ${
                activeTab === 'audio'
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              <span>Audio</span>
            </button>
            <button
              onClick={() => setActiveTab('style')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold rounded-lg shrink-0 transition-all ${
                activeTab === 'style'
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Waves</span>
            </button>
            <button
              onClick={() => setActiveTab('backdrop')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold rounded-lg shrink-0 transition-all ${
                activeTab === 'backdrop'
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Backdrop</span>
            </button>
            <button
              onClick={() => setActiveTab('text')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold rounded-lg shrink-0 transition-all ${
                activeTab === 'text'
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <Type className="w-3.5 h-3.5" />
              <span>Captions</span>
            </button>
          </div>

          {/* Dynamic Forms Container */}
          <div className="relative min-h-[400px]">
            <AnimatePresence mode="wait">
              {activeTab === 'audio' && (
                <motion.div
                  key="audio"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                >
                  <AudioSelector
                    onAudioFileSelect={handleAudioFileSelect}
                    onSelectSynth={handleSelectSynth}
                    onSelectMic={handleSelectMic}
                    isPlaying={isPlaying}
                    onPlayPause={handlePlayPause}
                    onStop={handleStop}
                    selectedSource={selectedSource}
                    audioFileName={audioFileName}
                    volume={volume}
                    onVolumeChange={setVolume}
                  />
                </motion.div>
              )}

              {activeTab === 'style' && (
                <motion.div
                  key="style"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                >
                  <VisualizerSettings
                    config={visualizerConfig}
                    onChange={setVisualizerConfig}
                  />
                </motion.div>
              )}

              {activeTab === 'backdrop' && (
                <motion.div
                  key="backdrop"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                >
                  <BackgroundSettings
                    config={backgroundConfig}
                    onChange={setBackgroundConfig}
                  />
                </motion.div>
              )}

              {activeTab === 'text' && (
                <motion.div
                  key="text"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                >
                  <TextSettings
                    overlays={textOverlays}
                    onChange={setTextOverlays}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  );
}
