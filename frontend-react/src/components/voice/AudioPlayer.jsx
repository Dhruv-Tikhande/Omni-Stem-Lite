import { useRef, useState, useEffect, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { useChat } from '../../contexts/ChatContext';

export default function AudioPlayer({ src, autoPlay = false }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const { setIsSpeaking } = useChat();

  // Notify global TTS state
  const broadcastSpeaking = useCallback((isSpk) => {
    setIsSpeaking?.(isSpk);
    window.dispatchEvent(new CustomEvent('omnistem-tts-state', { detail: { isSpeaking: isSpk } }));
  }, [setIsSpeaking]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onPlay = () => {
      setPlaying(true);
      broadcastSpeaking(true);
    };

    const onPause = () => {
      setPlaying(false);
      broadcastSpeaking(false);
    };

    const onEnded = () => {
      setPlaying(false);
      setProgress(0);
      broadcastSpeaking(false);
    };

    const onTimeUpdate = () => setProgress(audio.currentTime);
    const onLoaded = () => setDuration(audio.duration || 0);

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoaded);

    if (autoPlay) {
      audio.play().catch(() => {});
    }

    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoaded);
      try {
        audio.pause();
      } catch (_) {}
      broadcastSpeaking(false);
    };
  }, [src, autoPlay, broadcastSpeaking]);

  // Immediately stop audio when Spacebar is pressed or omnistem-stop-tts fires
  useEffect(() => {
    const stopAudio = () => {
      const audio = audioRef.current;
      if (audio) {
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch (_) {}
      }
      // Globally pause any playing audio element
      document.querySelectorAll('audio').forEach((el) => {
        try {
          el.pause();
          el.currentTime = 0;
        } catch (_) {}
      });
      setPlaying(false);
      broadcastSpeaking(false);
    };

    const handleKeyDown = (e) => {
      const targetTag = e.target?.tagName?.toUpperCase();
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA') return;
      if (e.code === 'Space') {
        stopAudio();
      }
    };

    window.addEventListener('omnistem-stop-tts', stopAudio);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('omnistem-stop-tts', stopAudio);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [broadcastSpeaking]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
    } else {
      audio.play().catch(() => {});
    }
  };

  const replay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    audio.play().catch(() => {});
  };

  const cycleSpeed = () => {
    const speeds = [1, 1.25, 1.5];
    const nextIdx = (speeds.indexOf(playbackRate) + 1) % speeds.length;
    const nextSpeed = speeds[nextIdx];
    setPlaybackRate(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
  };

  const formatTime = (t) => {
    if (!t || isNaN(t)) return '0:00';
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const pct = duration > 0 ? (progress / duration) * 100 : 0;

  return (
    <div
      className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-2.5 mt-2 rounded-xl bg-[#0F172A] border border-slate-700/80 shadow-sm text-slate-100 max-w-xl"
      role="region"
      aria-label="Accessible Audio Player"
    >
      <audio ref={audioRef} src={src} preload="metadata" />

      {/* ── Control Buttons ────────────────────────────────────────── */}
      <div className="flex items-center gap-1.5">
        {/* Play / Pause */}
        <button
          onClick={toggle}
          className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-md shadow-sky-950/60 focus:outline-none focus:ring-2 focus:ring-sky-400 transition-transform active:scale-95 cursor-pointer"
          aria-label={playing ? 'Pause Audio Tutoring' : 'Play Audio Tutoring'}
        >
          {playing ? (
            <>
              <Pause size={13} className="fill-white" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play size={13} className="fill-white ml-0.5" />
              <span>Play</span>
            </>
          )}
        </button>

        {/* Replay Button */}
        <button
          onClick={replay}
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 hover:text-white transition-colors cursor-pointer"
          title="Replay from beginning"
          aria-label="Replay audio from beginning"
        >
          <RotateCcw size={13} />
        </button>

        {/* Playback Speed Button */}
        <button
          onClick={cycleSpeed}
          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-mono font-bold text-xs border border-slate-700 hover:text-sky-200 transition-colors cursor-pointer"
          title="Change playback speed (1x, 1.25x, 1.5x)"
          aria-label={`Playback speed is ${playbackRate}x. Click to change.`}
        >
          {playbackRate}x
        </button>
      </div>

      {/* ── Scrubber & Time ────────────────────────────────────────── */}
      <div className="flex-1 flex items-center gap-2.5 min-w-0">
        <div
          className="flex-1 h-2.5 rounded-full bg-slate-900 border border-slate-800 relative cursor-pointer overflow-hidden"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const clickPct = (e.clientX - rect.left) / rect.width;
            if (audioRef.current && duration > 0) {
              audioRef.current.currentTime = clickPct * duration;
            }
          }}
          role="progressbar"
          aria-valuenow={Math.round(pct)}
          aria-valuemin="0"
          aria-valuemax="100"
          aria-label="Audio progress bar"
        >
          <div
            className="h-full bg-gradient-to-r from-sky-500 to-teal-400 rounded-full transition-all duration-100 shadow-[0_0_8px_rgba(56,189,248,0.5)]"
            style={{ width: `${pct}%` }}
          />
        </div>

        <span className="text-[11px] font-mono text-sky-300 font-medium shrink-0 tabular-nums">
          {formatTime(progress)} / {formatTime(duration)}
        </span>
      </div>
    </div>
  );
}
