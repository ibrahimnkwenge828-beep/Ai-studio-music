import React, { useEffect, useRef, useState } from 'react';
import { ExportState, ExportProgress } from '../types';
import { Video, HelpCircle, Download, CheckCircle2, Play, AlertCircle } from 'lucide-react';

interface ExporterWidgetProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  audioContextRef: React.RefObject<AudioContext | null>;
  audioDestNodeRef: React.RefObject<MediaStreamAudioDestinationNode | null>;
  selectedSource: 'file' | 'synth-ambient' | 'synth-cyber' | 'mic' | 'none';
  isPlaying: boolean;
  onStartPlayback: () => void;
  onStopPlayback: () => void;
  trackDuration: number; // in seconds
}

export default function ExporterWidget({
  canvasRef,
  audioContextRef,
  audioDestNodeRef,
  selectedSource,
  isPlaying,
  onStartPlayback,
  onStopPlayback,
  trackDuration
}: ExporterWidgetProps) {
  const [progress, setProgress] = useState<ExportProgress>({
    state: 'idle',
    elapsed: 0,
    total: 15,
    percentage: 0
  });

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const recordingStartTimeRef = useRef<number>(0);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startRecording = (durationSeconds: number | null) => {
    const canvas = canvasRef.current;
    const audioCtx = audioContextRef.current;
    const audioDest = audioDestNodeRef.current;

    if (!canvas) {
      setProgress({ state: 'failed', elapsed: 0, total: 0, percentage: 0, error: 'Visualizer canvas is not initialized.' });
      return;
    }

    if (selectedSource === 'none') {
      setProgress({ state: 'failed', elapsed: 0, total: 0, percentage: 0, error: 'Please select an audio source first.' });
      return;
    }

    setProgress({
      state: 'recording',
      elapsed: 0,
      total: durationSeconds || 60, // default limit if manual
      percentage: 0
    });

    // 1. Ensure audio context is running
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    // 2. Capture Streams
    // Capture canvas stream at standard 30 FPS
    const canvasStream = canvas.captureStream(30);
    const combinedStream = new MediaStream();

    // Add canvas video tracks
    canvasStream.getVideoTracks().forEach(track => combinedStream.addTrack(track));

    // Add high-fidelity audio tracks from our Web Audio destination node
    if (audioDest && audioDest.stream) {
      audioDest.stream.getAudioTracks().forEach(track => combinedStream.addTrack(track));
    }

    // 3. Select supported MIME type (VP9/VP8 WebM are standard)
    let selectedMimeType = 'video/webm;codecs=vp9,opus';
    if (!MediaRecorder.isTypeSupported(selectedMimeType)) {
      selectedMimeType = 'video/webm;codecs=vp8,opus';
    }
    if (!MediaRecorder.isTypeSupported(selectedMimeType)) {
      selectedMimeType = 'video/webm';
    }

    // 4. Initialize and start MediaRecorder
    recordedChunksRef.current = [];
    try {
      const options = {
        mimeType: selectedMimeType,
        videoBitsPerSecond: 3000000, // 3 Mbps - crystal clear!
        audioBitsPerSecond: 192000 // 192 kbps - high fidelity stereo!
      };
      
      const recorder = new MediaRecorder(combinedStream, options);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        handleRecordingStop();
      };

      // Play audio automatically when recording starts so visualizer triggers!
      if (!isPlaying) {
        onStartPlayback();
      }

      recorder.start(100); // chunk size 100ms
      recordingStartTimeRef.current = Date.now();

      // 5. Setup Progress & Timer
      const maxDuration = durationSeconds || 300; // limit to 5 mins max
      const intervalMs = 250; // update progress four times a second

      timerRef.current = window.setInterval(() => {
        const elapsed = (Date.now() - recordingStartTimeRef.current) / 1000;
        const percent = Math.min(100, (elapsed / maxDuration) * 100);

        setProgress(prev => ({
          ...prev,
          elapsed: Math.round(elapsed),
          total: maxDuration,
          percentage: Math.round(percent)
        }));

        // Auto stop if we hit the duration limit
        if (durationSeconds && elapsed >= durationSeconds) {
          stopRecording();
        }
      }, intervalMs);

    } catch (err: any) {
      console.error('Failed to create MediaRecorder:', err);
      setProgress({
        state: 'failed',
        elapsed: 0,
        total: 0,
        percentage: 0,
        error: `Encoding error: ${err?.message || 'MediaRecorder not supported in this browser'}`
      });
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    
    // Stop playback as well
    onStopPlayback();
  };

  const handleRecordingStop = () => {
    setProgress(prev => ({ ...prev, state: 'processing' }));

    setTimeout(() => {
      try {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const videoBlobUrl = URL.createObjectURL(blob);
        
        setProgress(prev => ({
          ...prev,
          state: 'completed',
          percentage: 100,
          videoBlobUrl
        }));
      } catch (err: any) {
        setProgress(prev => ({
          ...prev,
          state: 'failed',
          error: `Failed to compile tracks: ${err?.message || 'Unknown error'}`
        }));
      }
    }, 1000);
  };

  const downloadVideo = () => {
    if (!progress.videoBlobUrl) return;
    const a = document.createElement('a');
    a.href = progress.videoBlobUrl;
    // Generate lovely timestamped file name
    const timestamp = new Date().toISOString().slice(0,10);
    a.download = `audiovideo-render-${timestamp}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="bg-[#121212] border border-gray-800 rounded-2xl p-5 space-y-4" id="video-export-panel">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 font-space flex items-center gap-1.5">
          <Video className="w-4 h-4 text-indigo-400" />
          <span>5. Export & Generate Video</span>
        </h3>
        <p className="text-xs text-gray-500 mt-1">Encode and capture your customized canvas visualizer in real-time.</p>
      </div>

      {progress.state === 'idle' && (
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Quick Record Button */}
            <button
              onClick={() => startRecording(15)}
              disabled={selectedSource === 'none'}
              className="flex flex-col items-center justify-center p-4 rounded-xl border border-dashed border-indigo-500/20 bg-[#0a0a0a] hover:bg-indigo-600/10 hover:border-indigo-500/40 text-indigo-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              id="btn-quick-export"
            >
              <span className="text-xs font-bold uppercase tracking-wider block text-indigo-300">Quick 15s Test</span>
              <span className="text-[10px] text-gray-500 mt-1">Recommended for quick previewing</span>
            </button>

            {/* Custom/Full Record Button */}
            <button
              onClick={() => startRecording(selectedSource === 'file' && trackDuration > 0 ? Math.ceil(trackDuration) : 60)}
              disabled={selectedSource === 'none'}
              className="flex flex-col items-center justify-center p-4 rounded-xl border border-dashed border-indigo-500/20 bg-[#0a0a0a] hover:bg-indigo-600/10 hover:border-indigo-500/40 text-indigo-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              id="btn-full-export"
            >
              <span className="text-xs font-bold uppercase tracking-wider block text-indigo-300">
                {selectedSource === 'file' && trackDuration > 0 
                  ? `Full Track (${Math.ceil(trackDuration)}s)` 
                  : 'Record Custom (60s)'}
              </span>
              <span className="text-[10px] text-gray-500 mt-1">Record and render the full track duration</span>
            </button>
          </div>

          <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl p-3 flex items-start gap-2 text-[10px] text-gray-400 leading-relaxed">
            <HelpCircle className="w-4 h-4 text-gray-500 shrink-0 mt-0.5" />
            <p>
              **How it works**: Client-side hardware recording captures the canvas visual frames and Web Audio stream directly. 
              Keep the visualizer page open and playing until the recording finishes. It takes exactly the chosen duration to render.
            </p>
          </div>
        </div>
      )}

      {/* Recording State */}
      {progress.state === 'recording' && (
        <div className="bg-[#0a0a0a] border border-red-500/10 rounded-xl p-5 text-center space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
              <span className="text-xs font-bold text-red-400 uppercase tracking-wide">Recording Live Canvas...</span>
            </div>
            <span className="text-xs text-gray-400 font-mono font-semibold">
              {progress.elapsed}s / {progress.total}s
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-gray-900 rounded-full h-2.5 overflow-hidden border border-gray-800">
            <div
              className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${progress.percentage}%` }}
            />
          </div>

          <div className="flex justify-between items-center text-[10px] text-gray-500">
            <span>Keep tab focused for smooth framerates</span>
            <span className="font-mono">{progress.percentage}%</span>
          </div>

          <button
            onClick={stopRecording}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs py-2.5 rounded-xl transition-all shadow-md uppercase tracking-wider"
            id="btn-stop-recording"
          >
            Stop & Compile Video Now
          </button>
        </div>
      )}

      {/* Processing State */}
      {progress.state === 'processing' && (
        <div className="bg-[#0a0a0a] border border-indigo-500/10 rounded-xl p-6 text-center space-y-3">
          <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <span className="text-xs font-bold text-indigo-400 uppercase tracking-wide block">Compiling Audio & Video Tracks...</span>
          <p className="text-[10px] text-gray-500">Finalizing multiplexer, writing container headers, and encoding VP9 codec frames.</p>
        </div>
      )}

      {/* Completed State */}
      {progress.state === 'completed' && (
        <div className="bg-[#0a0a0a] border border-emerald-500/15 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <div>
              <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wide">Video Generated Successfully!</h4>
              <p className="text-[10px] text-gray-400">High-fidelity HD WebM multiplex file ready for download.</p>
            </div>
          </div>

          {/* Video Preview */}
          {progress.videoBlobUrl && (
            <div className="aspect-video w-full rounded-lg overflow-hidden border border-gray-800 bg-black">
              <video
                src={progress.videoBlobUrl}
                controls
                className="w-full h-full object-contain"
              />
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={downloadVideo}
              className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs py-3 px-4 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-lg"
              id="btn-download-video"
            >
              <Download className="w-4 h-4 text-white" />
              <span>Download Video File</span>
            </button>
            <button
              onClick={() => setProgress({ state: 'idle', elapsed: 0, total: 15, percentage: 0 })}
              className="bg-gray-800 hover:bg-gray-700 border border-gray-750 text-gray-300 font-semibold text-xs py-3 px-4 rounded-xl transition-all"
              id="btn-reset-export"
            >
              Record New
            </button>
          </div>
        </div>
      )}

      {/* Failed State */}
      {progress.state === 'failed' && (
        <div className="bg-[#0a0a0a] border border-red-500/20 rounded-xl p-5 space-y-3">
          <div className="flex items-start gap-2 text-red-400">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wide">Generation Failed</h4>
              <p className="text-[10px] text-gray-400 mt-0.5">{progress.error || 'Unknown rendering error occurred.'}</p>
            </div>
          </div>

          <button
            onClick={() => setProgress({ state: 'idle', elapsed: 0, total: 15, percentage: 0 })}
            className="w-full bg-gray-800 hover:bg-gray-750 border border-gray-700 text-gray-300 font-semibold text-xs py-2 rounded-xl transition-all"
          >
            Try Again
          </button>
        </div>
      )}
    </div>
  );
}
