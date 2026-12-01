import { useState, useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { Copy, RefreshCw, Volume2, AlertCircle, Check, Headphones } from 'lucide-react';
import { useChat } from '../../contexts/ChatContext';
import { useAccessibility } from '../../contexts/AccessibilityContext';
import MarkdownRenderer from './MarkdownRenderer';
import AudioPlayer from '../voice/AudioPlayer';
import * as api from '../../services/api';

export default function AssistantMessage({ content, latency, isError, isLatest, autoPlayAudio }) {
  const { regenerateLastResponse, largeText } = useChat();
  const { announce } = useAccessibility();
  const [audioUrl, setAudioUrl] = useState(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const autoPlayTriggeredRef = useRef(false);
  const isCancelledRef = useRef(false);

  // Copy answer to clipboard
  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      toast.success('Copied explanation to clipboard');
      announce('Explanation copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy');
    }
  }, [content, announce]);

  // Read aloud / TTS fetch
  const handleReadAloud = useCallback(async () => {
    if (audioUrl) {
      setAudioUrl(null);
      return;
    }
    isCancelledRef.current = false;
    setAudioLoading(true);
    announce('Generating speech audio...');
    try {
      const url = await api.textToSpeech(content);
      if (isCancelledRef.current) {
        return; // Aborted because user pressed Spacebar or initiated speech
      }
      setAudioUrl(url);
      announce('Audio ready. Playing spoken explanation.');
    } catch {
      if (!isCancelledRef.current) {
        toast.error('Text-to-speech audio unavailable');
        announce('Text to speech service unavailable.');
      }
    } finally {
      setAudioLoading(false);
    }
  }, [content, audioUrl, announce]);

  // Auto-play gTTS audio immediately when a newly generated AI response arrives
  useEffect(() => {
    if (autoPlayAudio && isLatest && !isError && !autoPlayTriggeredRef.current && !audioUrl) {
      autoPlayTriggeredRef.current = true;
      handleReadAloud();
    }
  }, [autoPlayAudio, isLatest, isError, audioUrl, handleReadAloud]);

  // Abort pending TTS fetch immediately if user starts speaking or presses Spacebar
  useEffect(() => {
    const handleStop = () => {
      isCancelledRef.current = true;
      setAudioLoading(false);
      setAudioUrl(null);
    };

    const handleKeyDown = (e) => {
      const targetTag = e.target?.tagName?.toUpperCase();
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA') return;
      if (e.code === 'Space') {
        handleStop();
      }
    };

    window.addEventListener('omnistem-stop-tts', handleStop);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('omnistem-stop-tts', handleStop);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <article
      className={`my-2.5 p-4 rounded-xl border transition-all duration-200 shadow-md ${
        isError
          ? 'bg-rose-950/40 border-rose-500/60 text-rose-100'
          : 'bg-[#161F30] border-slate-700/70 text-slate-100 hover:border-slate-600'
      }`}
      role="region"
      aria-label="Omni-STEM Spoken Tutoring Response"
    >
      {/* ── Card Header ─────────────────────────────────────────── */}
      <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-700/60 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-sky-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            {isError ? <AlertCircle size={14} /> : <Headphones size={14} />}
          </div>
          <div>
            <span className="font-bold text-xs sm:text-sm tracking-tight text-white flex items-center gap-1.5">
              <span>Omni-STEM Audio Tutor</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-teal-300 border border-slate-700">
                Grounded
              </span>
            </span>
          </div>
        </div>

        {/* Right side telemetry & quick actions */}
        <div className="flex items-center gap-1.5">
          {latency != null && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800/90 border border-slate-700 text-sky-300">
              ⚡ {latency}s
            </span>
          )}

          {/* Copy button */}
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer text-xs font-medium"
            title="Copy response text"
            aria-label="Copy response text to clipboard"
          >
            {copied ? <Check size={12} className="text-teal-400" /> : <Copy size={12} />}
            <span className="hidden xs:inline">{copied ? 'Copied' : 'Copy'}</span>
          </button>

          {/* Read aloud / Audio button */}
          <button
            onClick={handleReadAloud}
            disabled={audioLoading}
            className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sky-950/80 hover:bg-sky-900 text-sky-200 hover:text-white border border-sky-800/80 transition-colors cursor-pointer text-xs font-semibold"
            title={audioUrl ? 'Stop Audio' : 'Read explanation aloud with audio tutor voice'}
            aria-label={audioUrl ? 'Stop Audio' : 'Read explanation aloud'}
          >
            <Volume2 size={13} className={audioLoading ? 'animate-bounce text-sky-400' : 'text-sky-300'} />
            <span>{audioLoading ? 'Generating...' : audioUrl ? 'Close Audio' : 'Read Aloud'}</span>
          </button>

          {/* Regenerate if latest */}
          {isLatest && !isError && (
            <button
              onClick={regenerateLastResponse}
              className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
              title="Regenerate last response"
              aria-label="Regenerate this response"
            >
              <RefreshCw size={12} />
            </button>
          )}
        </div>
      </div>

      {/* ── Spoken Tutoring Body with Compact Typography ───────────── */}
      <div className={`markdown-content transition-all ${largeText ? 'text-base sm:text-lg leading-relaxed' : 'text-sm sm:text-[15px] leading-relaxed'} text-[#F8FAFC]`}>
        <MarkdownRenderer content={content} />
      </div>

      {/* ── Inline Audio Player ──────────────────────────────────── */}
      {audioUrl && (
        <div className="mt-3 pt-2.5 border-t border-slate-700/60">
          <AudioPlayer src={audioUrl} autoPlay={true} />
        </div>
      )}
    </article>
  );
}
