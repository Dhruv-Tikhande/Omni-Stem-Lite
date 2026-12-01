import { useEffect, useRef } from 'react';

/**
 * NeonVoiceOrb
 * 
 * An HTML5 Canvas-rendered hollow 3D fluid ribbon ring for multimodal STEM accessibility.
 * Renders 20 layered, smooth harmonic sine-wave rings with soft alpha blending (screen mode)
 * and calming gradients of Ocean Cyan (#00E5FF), Royal Blue (#3B82F6), Soft Violet (#8B5CF6),
 * and Rose Pink (#EC4899).
 * 
 * The center is completely hollow and dark (no center dot).
 */
export default function NeonVoiceOrb({
  isRecording = false,
  isProcessing = false,
  isSpeaking = false,
  onClick,
  size = 180,
  className = '',
}) {
  const canvasRef = useRef(null);
  const animFrameRef = useRef(null);

  // Determine current active state
  const currentState = isRecording
    ? 'recording'
    : isProcessing
    ? 'processing'
    : isSpeaking
    ? 'speaking'
    : 'idle';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Retina / High-DPI scaling
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;

    const cx = (size * dpr) / 2;
    const cy = (size * dpr) / 2;
    const baseRadius = (size * dpr) * 0.35;

    let time = 0;

    // 20 Layered Ribbon Ring Profiles
    const LAYER_COUNT = 20;
    const ribbonLayers = [];
    for (let i = 0; i < LAYER_COUNT; i++) {
      const progress = i / (LAYER_COUNT - 1); // 0 to 1
      ribbonLayers.push({
        k1: 3 + (i % 3),
        k2: 5 + (i % 2),
        k3: 2 + (i % 4),
        speed: 0.8 + 0.5 * Math.sin(i * 1.3),
        phase: (i / LAYER_COUNT) * Math.PI * 2,
        radOffset: (progress - 0.5) * 0.18, // radial ribbon thickness
        width: (2.0 + 3.2 * Math.sin(progress * Math.PI)) * dpr,
        alpha: 0.22 + 0.35 * Math.sin(progress * Math.PI),
      });
    }

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // State-specific motion parameters
      let ampFactor = 0.09;
      let speedMult = 0.02;

      if (currentState === 'recording') {
        ampFactor = 0.26 + 0.08 * Math.sin(time * 5);
        speedMult = 0.06;
      } else if (currentState === 'processing') {
        ampFactor = 0.14 + 0.04 * Math.sin(time * 3);
        speedMult = 0.04;
      } else if (currentState === 'speaking') {
        const speechEnvelope = Math.sin(time * 4) * Math.cos(time * 2.2);
        ampFactor = 0.20 + 0.12 * Math.abs(speechEnvelope);
        speedMult = 0.045;
      } else {
        // Idle calming breathing
        ampFactor = 0.09 + 0.03 * Math.sin(time * 1.5);
        speedMult = 0.018;
      }

      time += speedMult;

      // ── Soft ambient halo behind the ribbon ─────────────────────
      ctx.save();
      const haloGrad = ctx.createRadialGradient(
        cx, cy, baseRadius * 0.7,
        cx, cy, baseRadius * 1.45
      );
      if (currentState === 'recording') {
        haloGrad.addColorStop(0, 'rgba(236, 72, 153, 0)');
        haloGrad.addColorStop(0.5, 'rgba(236, 72, 153, 0.16)');
        haloGrad.addColorStop(1, 'rgba(11, 15, 23, 0)');
      } else if (currentState === 'speaking') {
        haloGrad.addColorStop(0, 'rgba(0, 229, 255, 0)');
        haloGrad.addColorStop(0.5, 'rgba(0, 229, 255, 0.18)');
        haloGrad.addColorStop(1, 'rgba(11, 15, 23, 0)');
      } else if (currentState === 'processing') {
        haloGrad.addColorStop(0, 'rgba(139, 92, 246, 0)');
        haloGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.16)');
        haloGrad.addColorStop(1, 'rgba(11, 15, 23, 0)');
      } else {
        haloGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        haloGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.12)');
        haloGrad.addColorStop(1, 'rgba(11, 15, 23, 0)');
      }
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // ── Draw 20 Layered 3D Fluid Ribbon Rings with Screen Blending ──
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      const steps = 150; // Smooth curve interpolation

      ribbonLayers.forEach((layer, idx) => {
        ctx.save();
        ctx.beginPath();

        // Color gradient for the layer
        const grad = ctx.createLinearGradient(
          cx - baseRadius, cy - baseRadius,
          cx + baseRadius, cy + baseRadius
        );

        if (currentState === 'recording') {
          grad.addColorStop(0, `rgba(236, 72, 153, ${layer.alpha})`); // Rose pink
          grad.addColorStop(0.5, `rgba(139, 92, 246, ${layer.alpha})`); // Violet
          grad.addColorStop(1, `rgba(0, 229, 255, ${layer.alpha})`);   // Cyan
        } else if (currentState === 'speaking') {
          grad.addColorStop(0, `rgba(0, 229, 255, ${layer.alpha})`);   // Ocean Cyan
          grad.addColorStop(0.5, `rgba(59, 130, 246, ${layer.alpha})`); // Royal Blue
          grad.addColorStop(1, `rgba(139, 92, 246, ${layer.alpha})`);  // Soft Violet
        } else if (currentState === 'processing') {
          grad.addColorStop(0, `rgba(56, 189, 248, ${layer.alpha})`);  // Sky blue
          grad.addColorStop(0.5, `rgba(139, 92, 246, ${layer.alpha})`); // Violet
          grad.addColorStop(1, `rgba(45, 212, 191, ${layer.alpha})`);  // Teal
        } else {
          // Calming ocean gradient
          grad.addColorStop(0, `rgba(0, 229, 255, ${layer.alpha * 0.9})`);  // Cyan
          grad.addColorStop(0.4, `rgba(59, 130, 246, ${layer.alpha})`);     // Royal Blue
          grad.addColorStop(0.7, `rgba(139, 92, 246, ${layer.alpha * 0.95})`);// Violet
          grad.addColorStop(1, `rgba(56, 189, 248, ${layer.alpha * 0.85})`);// Sky Blue
        }

        ctx.strokeStyle = grad;
        ctx.lineWidth = layer.width;
        ctx.shadowBlur = 18 * dpr;
        ctx.shadowColor = currentState === 'recording'
          ? 'rgba(236, 72, 153, 0.45)'
          : 'rgba(0, 229, 255, 0.45)';
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        // Trace closed harmonic ring in polar coordinates
        for (let s = 0; s <= steps; s++) {
          const theta = (s / steps) * Math.PI * 2;
          const tOffset = time * layer.speed + layer.phase;

          const h1 = Math.sin(layer.k1 * theta + tOffset);
          const h2 = Math.cos(layer.k2 * theta - tOffset * 0.8);
          const h3 = Math.sin(layer.k3 * theta + tOffset * 1.3);

          const r = baseRadius * (1 + layer.radOffset) +
                    (baseRadius * ampFactor) * (0.6 * h1 + 0.3 * h2 + 0.1 * h3);

          const x = cx + r * Math.cos(theta);
          const y = cy + r * Math.sin(theta);

          if (s === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }

        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      });

      ctx.restore();
      // NO CENTER DOT — CENTER IS COMPLETELY HOLLOW AND DARK!

      animFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [currentState, size]);

  // Status message mapping with Calming Slate styling
  const statusInfo = {
    idle: {
      text: '🎙️ Hold SPACEBAR or Click Orb to Speak',
      border: 'border-slate-700/80',
      bg: 'bg-slate-800/80 text-slate-300',
      dot: 'bg-sky-400',
    },
    recording: {
      text: '🔴 Listening... Release SPACEBAR to Send',
      border: 'border-rose-500/70 shadow-[0_0_15px_rgba(244,63,94,0.25)]',
      bg: 'bg-rose-950/70 text-rose-200 animate-pulse',
      dot: 'bg-rose-400',
    },
    processing: {
      text: '🧠 Analyzing STEM Diagram & Reasoning...',
      border: 'border-amber-500/60 shadow-[0_0_15px_rgba(245,158,11,0.2)]',
      bg: 'bg-slate-800/90 text-amber-200',
      dot: 'bg-amber-400 animate-ping',
    },
    speaking: {
      text: '🔊 Speaking Explanation Aloud... (Click Audio Bar to Pause)',
      border: 'border-teal-500/60 shadow-[0_0_15px_rgba(45,212,191,0.25)]',
      bg: 'bg-slate-800/90 text-teal-200',
      dot: 'bg-teal-400 animate-pulse',
    },
  }[currentState];

  return (
    <div className={`flex flex-col items-center justify-center select-none ${className}`}>
      {/* Clickable Hollow Orb Ring */}
      <button
        type="button"
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick?.();
          }
        }}
        aria-label={`Omni-STEM Voice Assistant Orb. State: ${currentState}. Click to toggle voice microphone.`}
        title="Click to toggle Voice Microphone (or hold Spacebar anywhere)"
        className="relative group cursor-pointer p-1 rounded-full focus:outline-none focus:ring-4 focus:ring-sky-400/50 transition-transform active:scale-95"
        style={{
          background: 'radial-gradient(circle, rgba(15,23,42,0.9) 0%, rgba(11,15,23,0.98) 75%)',
        }}
      >
        <canvas
          ref={canvasRef}
          className="rounded-full drop-shadow-[0_0_25px_rgba(56,189,248,0.25)] transition-all duration-300"
        />

        {/* Subtle hover pulse indicator ring */}
        <div className="absolute inset-0 rounded-full border border-slate-700/40 group-hover:border-sky-400/50 transition-all pointer-events-none" />
      </button>

      {/* Accessible Status Pill */}
      <div
        className={`mt-4 px-4 py-2 rounded-full border text-xs sm:text-sm font-medium tracking-wide flex items-center gap-2 transition-all duration-300 shadow-md ${statusInfo.border} ${statusInfo.bg}`}
        aria-live="polite"
      >
        <span className={`w-2 h-2 rounded-full ${statusInfo.dot} shrink-0`} />
        <span>{statusInfo.text}</span>
      </div>
    </div>
  );
}
