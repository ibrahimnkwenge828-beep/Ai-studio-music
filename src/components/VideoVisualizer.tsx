import React, { useEffect, useRef, useState } from 'react';
import { VisualizerConfig, BackgroundConfig, TextOverlay, ColorPalette } from '../types';
import { PALETTES } from '../presets';

interface VideoVisualizerProps {
  analyser: AnalyserNode | null;
  visualizerConfig: VisualizerConfig;
  backgroundConfig: BackgroundConfig;
  textOverlays: TextOverlay[];
  isPortrait?: boolean; // toggle 16:9 (Landscape) vs 9:16 (Portrait)
  isPlaying: boolean;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}

export default function VideoVisualizer({
  analyser,
  visualizerConfig,
  backgroundConfig,
  textOverlays,
  isPortrait = false,
  isPlaying,
  canvasRef
}: VideoVisualizerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState(false);
  
  // Animation/Particle states
  const animationRef = useRef<number | null>(null);
  const particlesRef = useRef<Array<{ x: number; y: number; vx: number; vy: number; radius: number; color: string; alpha: number }>>([]);
  const peaksRef = useRef<number[]>([]);
  const retroOffsetRef = useRef<number>(0);

  // Load and cache background image with CORS enabled to avoid tained canvas
  useEffect(() => {
    if (backgroundConfig.type === 'image' && backgroundConfig.imageUrl) {
      setImageLoading(true);
      setImageError(false);
      setBgImage(null);

      const img = new Image();
      img.crossOrigin = 'anonymous'; // CRITICAL: prevents tainted canvas for external images
      img.src = backgroundConfig.imageUrl;

      img.onload = () => {
        setBgImage(img);
        setImageLoading(false);
      };

      img.onerror = () => {
        console.error('Failed to load background image:', backgroundConfig.imageUrl);
        setImageError(true);
        setImageLoading(false);
      };
    } else {
      setBgImage(null);
    }
  }, [backgroundConfig.type, backgroundConfig.imageUrl]);

  // Handle resizing of the visualizer canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // We set internal high-res resolutions so the exported video is extremely crisp!
    // Standard Landscape: 1280x720, Portrait: 720x1280
    if (isPortrait) {
      canvas.width = 720;
      canvas.height = 1280;
    } else {
      canvas.width = 1280;
      canvas.height = 720;
    }
  }, [isPortrait, canvasRef]);

  // Main canvas render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { willReadFrequently: false });
    if (!ctx) return;

    const bufferLength = analyser ? analyser.frequencyBinCount : 128;
    const dataArrayFreq = new Uint8Array(bufferLength);
    const dataArrayTime = new Uint8Array(bufferLength);

    // Initialize particles once if count changes
    const initParticles = (count: number, width: number, height: number, colors: string[]) => {
      const arr = [];
      for (let i = 0; i < count; i++) {
        arr.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 1.5,
          vy: (Math.random() - 0.5) * 1.5,
          radius: Math.random() * 3 + 1,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: Math.random() * 0.5 + 0.3
        });
      }
      particlesRef.current = arr;
    };

    // Get current palette
    const currentPalette = PALETTES.find(p => p.id === visualizerConfig.paletteId) || PALETTES[0];

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;

      // 1. Get analyser data
      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(dataArrayFreq);
        analyser.getByteTimeDomainData(dataArrayTime);
      } else {
        // Fallback fake/ambient data when paused or not started
        const now = Date.now();
        for (let i = 0; i < bufferLength; i++) {
          dataArrayFreq[i] = Math.max(0, Math.sin(i * 0.15 + now * 0.002) * 50 + 40 + Math.sin(i * 0.05 + now * 0.001) * 30);
          dataArrayTime[i] = Math.sin(i * 0.05 + now * 0.005) * 40 + 128;
        }
      }

      // Initialize peaks arrays if needed
      if (peaksRef.current.length !== visualizerConfig.barCount) {
        peaksRef.current = new Array(visualizerConfig.barCount).fill(0);
      }

      // Initialize particles if needed
      if (particlesRef.current.length !== visualizerConfig.particleCount) {
        initParticles(visualizerConfig.particleCount, width, height, currentPalette.colors);
      }

      // 2. Draw Background
      ctx.save();
      if (backgroundConfig.type === 'solid') {
        ctx.fillStyle = backgroundConfig.solidColor;
        ctx.fillRect(0, 0, width, height);
      } else if (backgroundConfig.type === 'gradient') {
        const angleRad = (backgroundConfig.gradientAngle * Math.PI) / 180;
        // Calculate gradient line matching the angle
        const x1 = width / 2 - Math.cos(angleRad) * width / 2;
        const y1 = height / 2 - Math.sin(angleRad) * height / 2;
        const x2 = width / 2 + Math.cos(angleRad) * width / 2;
        const y2 = height / 2 + Math.sin(angleRad) * height / 2;

        const grad = ctx.createLinearGradient(x1, y1, x2, y2);
        grad.addColorStop(0, backgroundConfig.gradientFrom);
        grad.addColorStop(1, backgroundConfig.gradientTo);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      } else if (backgroundConfig.type === 'image' && bgImage) {
        // Draw blurred and dimmed image cover style
        ctx.fillStyle = '#0a0a0a'; // Fallback backdrop
        ctx.fillRect(0, 0, width, height);

        // Aspect ratio cover algorithm
        const imgRatio = bgImage.width / bgImage.height;
        const canvasRatio = width / height;
        let dx = 0, dy = 0, dw = width, dh = height;

        if (imgRatio > canvasRatio) {
          dw = height * imgRatio;
          dx = (width - dw) / 2;
        } else {
          dh = width / imgRatio;
          dy = (height - dh) / 2;
        }

        // Apply blur on Canvas (only if supported and blur > 0)
        if (backgroundConfig.imageBlur > 0) {
          ctx.filter = `blur(${backgroundConfig.imageBlur}px)`;
        }

        ctx.drawImage(bgImage, dx, dy, dw, dh);
        ctx.filter = 'none'; // reset filter

        // Draw Dim overlay
        if (backgroundConfig.imageDim > 0) {
          ctx.fillStyle = `rgba(0, 0, 0, ${backgroundConfig.imageDim / 100})`;
          ctx.fillRect(0, 0, width, height);
        }
      } else {
        // Default deep slate empty canvas
        ctx.fillStyle = '#0a0b10';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.restore();

      // Calculate bass/audio intensity to drive scale/pulse effects
      let sum = 0;
      const count = Math.min(10, bufferLength);
      for (let i = 0; i < count; i++) {
        sum += dataArrayFreq[i];
      }
      const bassIntensity = sum / count / 255; // 0 to 1

      // 3. Draw Audio Visualizer Curves
      ctx.save();
      
      // Set visualizer coloring & glowing style
      if (visualizerConfig.glow) {
        ctx.shadowBlur = 15;
        ctx.shadowColor = currentPalette.glowColor || currentPalette.colors[0];
      }

      const colors = currentPalette.colors;

      if (visualizerConfig.style === 'bars') {
        const barCount = Math.min(visualizerConfig.barCount, bufferLength);
        const barWidth = width / barCount;
        const space = 2; // pixel space between bars

        for (let i = 0; i < barCount; i++) {
          // Average some values to look cleaner
          const rawValue = dataArrayFreq[Math.floor((i / barCount) * bufferLength)];
          const heightMultiplier = visualizerConfig.sensitivity * 1.5;
          const barHeight = (rawValue / 255) * (height * 0.6) * heightMultiplier;

          // Decay peaks
          if (barHeight > peaksRef.current[i]) {
            peaksRef.current[i] = barHeight;
          } else {
            peaksRef.current[i] = Math.max(0, peaksRef.current[i] - 1.5);
          }

          const x = i * barWidth;
          const y = height - barHeight;

          // Gradient color for each bar
          const colorIndex = Math.floor((i / barCount) * colors.length);
          ctx.fillStyle = colors[colorIndex];

          // Draw the main bar (rounded top)
          ctx.beginPath();
          ctx.roundRect(x + space, y, barWidth - space * 2, barHeight, [4, 4, 0, 0]);
          ctx.fill();

          // Draw peak dot
          if (peaksRef.current[i] > 2) {
            ctx.fillStyle = colors[(colorIndex + 1) % colors.length];
            ctx.beginPath();
            ctx.arc(
              x + barWidth / 2,
              height - peaksRef.current[i] - 8,
              Math.max(1, (barWidth - space * 2) / 3),
              0,
              Math.PI * 2
            );
            ctx.fill();
          }
        }
      } else if (visualizerConfig.style === 'circular') {
        const centerX = width / 2;
        const centerY = height / 2;
        const baseRadius = visualizerConfig.circleRadius + (bassIntensity * 30);
        const barCount = visualizerConfig.barCount;

        // Draw central elegant core circle
        ctx.beginPath();
        ctx.arc(centerX, centerY, baseRadius - 5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(10, 11, 16, 0.4)';
        ctx.strokeStyle = colors[0];
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fill();

        for (let i = 0; i < barCount; i++) {
          const rawValue = dataArrayFreq[Math.floor((i / barCount) * bufferLength)];
          const heightMultiplier = visualizerConfig.sensitivity * 1.2;
          const spikeHeight = (rawValue / 255) * 120 * heightMultiplier;

          const angle = (i / barCount) * Math.PI * 2;
          const xStart = centerX + Math.cos(angle) * baseRadius;
          const yStart = centerY + Math.sin(angle) * baseRadius;
          const xEnd = centerX + Math.cos(angle) * (baseRadius + spikeHeight);
          const yEnd = centerY + Math.sin(angle) * (baseRadius + spikeHeight);

          // Ring gradient color
          const colorIndex = Math.floor((i / barCount) * colors.length);
          const gradient = ctx.createLinearGradient(xStart, yStart, xEnd, yEnd);
          gradient.addColorStop(0, colors[colorIndex]);
          gradient.addColorStop(1, colors[(colorIndex + 1) % colors.length] + '33'); // fade out at tip

          ctx.strokeStyle = gradient;
          ctx.lineWidth = visualizerConfig.lineWidth;
          ctx.lineCap = 'round';

          ctx.beginPath();
          ctx.moveTo(xStart, yStart);
          ctx.lineTo(xEnd, yEnd);
          ctx.stroke();
        }
      } else if (visualizerConfig.style === 'waveform') {
        // Dynamic oscilloscope line running across the horizontal center
        ctx.strokeStyle = colors[0];
        ctx.lineWidth = visualizerConfig.lineWidth * 1.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        ctx.beginPath();
        const sliceWidth = width / bufferLength;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const v = dataArrayTime[i] / 128.0; // centered around 1.0
          const offset = (v - 1.0) * 150 * visualizerConfig.sensitivity;
          const y = height / 2 + offset;

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
          x += sliceWidth;
        }

        // Draw multiple glow-layered paths
        if (visualizerConfig.glow) {
          ctx.save();
          ctx.shadowBlur = 30;
          ctx.shadowColor = colors[0];
          ctx.strokeStyle = colors[0];
          ctx.stroke();
          ctx.restore();
        }
        
        ctx.stroke();
      } else if (visualizerConfig.style === 'particles') {
        // Floating space stars pulsing and rushing based on music beats
        particlesRef.current.forEach(p => {
          // Boost speed & size dynamically based on beat intensity
          const speedFactor = 1 + bassIntensity * 8;
          p.x += p.vx * speedFactor;
          p.y += p.vy * speedFactor;

          // Wrap boundaries
          if (p.x < 0) p.x = width;
          if (p.x > width) p.x = 0;
          if (p.y < 0) p.y = height;
          if (p.y > height) p.y = 0;

          // Pulse diameter
          const pSize = p.radius * (1 + bassIntensity * 2.5);

          ctx.beginPath();
          ctx.arc(p.x, p.y, pSize, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.alpha;
          ctx.fill();
        });
        ctx.globalAlpha = 1.0; // reset alpha
      } else if (visualizerConfig.style === 'retro') {
        // 80s Cyber Synth Wave Grid with digital reactive equalizer skyscrapers
        const horizonY = height * 0.55;
        
        // Draw Retro Sun
        const sunRadius = 120 + (bassIntensity * 15);
        const sunX = width / 2;
        const sunY = horizonY - 20;
        
        const sunGrad = ctx.createLinearGradient(sunX, sunY - sunRadius, sunX, sunY + sunRadius);
        sunGrad.addColorStop(0, '#ff007f');
        sunGrad.addColorStop(0.5, '#ff5e00');
        sunGrad.addColorStop(1, '#ffd200');
        
        ctx.save();
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunRadius, 0, Math.PI, true); // half circle top
        ctx.fillStyle = sunGrad;
        ctx.fill();
        
        // Draw retro horizontal line slits in the sun
        ctx.fillStyle = 'rgba(0,0,0,0.15)'; // match bg
        for (let y = sunY - sunRadius; y < sunY; y += 15) {
          const slotHeight = Math.max(1, (y - (sunY - sunRadius)) / 15 * 1.5);
          ctx.fillRect(sunX - sunRadius - 10, y, sunRadius * 2 + 20, slotHeight);
        }
        ctx.restore();

        // Scroll grid offset
        retroOffsetRef.current = (retroOffsetRef.current + 1 + bassIntensity * 4) % 40;

        // Draw 3D Receding Floor Grid lines
        ctx.strokeStyle = '#7000ff';
        ctx.lineWidth = 1;
        const gridYStart = horizonY;
        const gridYEnd = height;

        // Receding horizontal lines
        for (let i = 0; i < 15; i++) {
          const ratio = i / 15;
          // Exponential spacing to look receding in 3D
          const lineY = gridYStart + Math.pow(ratio, 2.2) * (gridYEnd - gridYStart) + retroOffsetRef.current * (ratio * 0.5);
          if (lineY < height) {
            ctx.beginPath();
            ctx.moveTo(0, lineY);
            ctx.lineTo(width, lineY);
            ctx.stroke();
          }
        }

        // Perspective vertical lines going to central vanishing point
        const vanishingX = width / 2;
        const vanishingY = horizonY;
        const lineCount = 20;
        for (let i = -lineCount; i <= lineCount; i++) {
          const xAtBottom = vanishingX + (i * 80);
          ctx.beginPath();
          ctx.moveTo(vanishingX, vanishingY);
          ctx.lineTo(xAtBottom, height);
          ctx.stroke();
        }

        // Equalizer skyscrapers along the horizon line
        const skylineCount = Math.min(64, bufferLength);
        const skyscraperWidth = width / skylineCount;
        
        for (let i = 0; i < skylineCount; i++) {
          const rawValue = dataArrayFreq[Math.floor((i / skylineCount) * bufferLength)];
          const barHeight = (rawValue / 255) * 110 * visualizerConfig.sensitivity;
          
          const x = i * skyscraperWidth;
          const y = horizonY - barHeight;

          // Retro neon cyan skyscraper grid columns
          ctx.fillStyle = '#00f0ff';
          ctx.beginPath();
          ctx.rect(x + 2, y, skyscraperWidth - 4, barHeight);
          ctx.fill();

          // Dark wireframe slits inside skyscrapers
          ctx.fillStyle = 'rgba(10, 11, 16, 0.6)';
          for (let h = y + 5; h < horizonY; h += 8) {
            ctx.fillRect(x + 1, h, skyscraperWidth - 2, 3);
          }
        }
      }

      ctx.restore();

      // 4. Draw Text Overlays directly on canvas so they export into the video!
      textOverlays.forEach(overlay => {
        if (!overlay.text.trim()) return;

        ctx.save();
        ctx.globalAlpha = overlay.opacity;

        // Font family map matching our imported CSS fonts
        const fontMap = {
          sans: 'Inter',
          space: 'Space Grotesk',
          serif: 'Playfair Display',
          mono: 'JetBrains Mono'
        };

        const fontName = fontMap[overlay.font] || 'sans-serif';
        ctx.font = `bold ${overlay.size}px "${fontName}", sans-serif`;
        ctx.fillStyle = overlay.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Set glow
        if (overlay.glow) {
          ctx.shadowBlur = 12;
          ctx.shadowColor = overlay.color;
        }

        // Calculate Y-coordinate based on layout position
        let yPos = height / 2;
        if (overlay.position === 'top') {
          yPos = height * 0.18;
        } else if (overlay.position === 'bottom') {
          yPos = height * 0.82;
        } else if (overlay.position === 'custom') {
          yPos = (overlay.customY / 100) * height;
        }

        // Draw styled text
        ctx.fillText(overlay.text, width / 2, yPos);
        ctx.restore();
      });

      // Keep looping
      animationRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [analyser, visualizerConfig, backgroundConfig, textOverlays, isPlaying, canvasRef]);

  return (
    <div 
      ref={containerRef} 
      className="relative w-full aspect-video max-w-4xl mx-auto bg-[#0a0a0a] rounded-2xl overflow-hidden border border-gray-800 shadow-2xl"
      id="visualizer-stage"
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full object-contain block"
      />
      {imageLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 backdrop-blur-sm transition-opacity duration-300">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <span className="mt-3 text-xs text-gray-400 font-mono">Loading background...</span>
        </div>
      )}
      {imageError && (
        <div className="absolute bottom-4 right-4 bg-red-950/80 border border-red-500/30 text-red-300 text-xs px-3 py-1.5 rounded-lg backdrop-blur-sm">
          ⚠️ Image failed to load (CORS error or link broken). Solid color used.
        </div>
      )}
    </div>
  );
}
