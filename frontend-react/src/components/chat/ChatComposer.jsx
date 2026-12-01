import { useState, useRef, useCallback, useEffect } from 'react';
import { useChat } from '../../contexts/ChatContext';
import { usePushToTalk } from '../../hooks/usePushToTalk';
import { toast } from 'sonner';
import { Send, Paperclip, Mic, MicOff, Loader2, X, Keyboard } from 'lucide-react';
import * as api from '../../services/api';

export default function ChatComposer() {
  const { sendMessage, isLoading, ingestDocument, activeDocument, largeText } = useChat();
  const { isRecording: pttRecording, transcript: pttTranscript, resetTranscript } = usePushToTalk();
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [transcribing, setTranscribing] = useState(false);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 200) + 'px';
  }, [text]);

  // Wire Push-to-Talk transcript → auto-send immediately
  useEffect(() => {
    if (pttTranscript) {
      const trimmed = pttTranscript.trim();
      resetTranscript();
      if (trimmed && !isLoading) {
        sendMessage(trimmed).catch(() => {});
      }
    }
  }, [pttTranscript, resetTranscript, sendMessage, isLoading]);

  const handleSend = useCallback(async () => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    setText('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    try {
      await sendMessage(trimmed);
    } catch {}
  }, [text, isLoading, sendMessage]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // File attachment
  const handleFileAttach = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await ingestDocument(file);
      if (result.status === 'success') {
        const { text_blocks, visuals_processed, cache_hits } = result.telemetry || {};
        toast.success(`Ingested: ${text_blocks || 1} text blocks, ${visuals_processed || 1} visuals (${cache_hits || 0} cached)`);
      } else {
        toast.error(result.error || 'Failed');
      }
    } catch (err) {
      toast.error(err.message);
    }
    e.target.value = '';
  };

  // Direct mic button recording (fallback or manual click)
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        clearInterval(timerRef.current);
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setTranscribing(true);
        try {
          const result = await api.transcribeAudio(blob);
          if (result.success && result.text) {
            setText(result.text);
            toast.success('Transcribed voice question');
          } else {
            toast.error('Could not detect speech');
          }
        } catch {
          toast.error('Transcription failed');
        } finally {
          setTranscribing(false);
        }
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
      setRecordingTime(0);
      timerRef.current = setInterval(() => setRecordingTime((t) => t + 1), 1000);
    } catch {
      toast.error('Microphone access denied');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.ondataavailable = null;
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
    }
    clearInterval(timerRef.current);
    setRecording(false);
    setRecordingTime(0);
  };

  const formatTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  return (
    <footer
      className="w-full shrink-0 border-t border-slate-800 bg-[#111827]/95 backdrop-blur-md z-10 m-0"
      role="region"
      aria-label="Student Query Composer and Voice Dock"
    >
      <div className="w-full max-w-3xl mx-auto px-6 py-4 flex flex-col gap-2">
        {/* Active Push-to-Talk or Manual Recording Indicator */}
        {pttRecording && (
          <div
            className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-rose-950/80 border border-rose-500/80 text-rose-200 text-xs font-semibold animate-pulse shadow-md w-fit"
            role="status"
            aria-live="assertive"
          >
            <span className="w-2 h-2 rounded-full bg-rose-400" />
            <span>🎤 Push-to-Talk Recording... Release Spacebar to Ask</span>
          </div>
        )}

        {recording ? (
          <div className="flex items-center gap-3 px-5 py-3.5 rounded-2xl bg-rose-950/70 border border-rose-500 shadow-xl">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
            <span className="flex-1 text-sm font-semibold text-rose-100 font-mono">
              Recording Voice Question… {formatTime(recordingTime)}
            </span>
            <button
              onClick={cancelRecording}
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-rose-900/40 cursor-pointer"
              title="Cancel recording"
              aria-label="Cancel recording"
            >
              <X size={18} />
            </button>
            <button
              onClick={stopRecording}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md cursor-pointer"
              title="Stop and transcribe"
              aria-label="Stop recording and transcribe"
            >
              <MicOff size={15} />
              <span>Finish</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <div className="relative flex items-end gap-2.5 px-5 py-3.5 rounded-2xl bg-[#161F30] border border-slate-700/80 focus-within:border-sky-400 focus-within:shadow-[0_0_20px_rgba(56,189,248,0.2)] shadow-xl transition-all">
              {/* File Attachment */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.png,.jpg,.jpeg,.webp"
                className="hidden"
                onChange={handleFileAttach}
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2 rounded-xl text-slate-400 hover:text-sky-300 hover:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-sky-400 cursor-pointer transition-colors"
                title="Attach STEM Diagram or Document"
                aria-label="Attach STEM Diagram or Document"
              >
                <Paperclip size={18} />
              </button>

              {/* Text Input */}
              <textarea
                ref={textareaRef}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                disabled={isLoading || transcribing}
                placeholder={
                  activeDocument
                    ? `Ask anything about ${activeDocument} (or hold Spacebar to speak)...`
                    : 'Ask any STEM question or upload a diagram (hold Spacebar to speak)...'
                }
                className={`flex-1 bg-transparent border-none outline-none text-[#F8FAFC] placeholder-[#94A3B8] resize-none font-sans max-h-48 py-1 px-1 ${
                  largeText ? 'text-base sm:text-lg' : 'text-sm sm:text-base'
                }`}
                aria-label="Question for Omni-STEM tutor"
              />

              {/* Voice button */}
              {transcribing ? (
                <div className="p-2 text-sky-400">
                  <Loader2 size={18} className="animate-spin" />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={startRecording}
                  disabled={isLoading}
                  className="p-2 rounded-xl text-slate-400 hover:text-sky-300 hover:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-sky-400 cursor-pointer transition-colors"
                  title="Click to speak question"
                  aria-label="Record voice question"
                >
                  <Mic size={18} />
                </button>
              )}

              {/* Send button */}
              <button
                type="button"
                onClick={handleSend}
                disabled={!text.trim() || isLoading}
                className={`px-3.5 py-2 rounded-xl flex items-center justify-center gap-1.5 font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  text.trim() && !isLoading
                    ? 'bg-sky-600 hover:bg-sky-500 text-white shadow-sky-950/50 active:scale-95'
                    : 'bg-slate-800 text-slate-400'
                }`}
                aria-label="Send question to Omni-STEM"
              >
                {isLoading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <>
                    <Send size={15} />
                    <span className="hidden sm:inline">Ask</span>
                  </>
                )}
              </button>
            </div>

            {/* Accessible Keyboard Hint */}
            <div className="flex items-center justify-between px-2 text-xs text-[#94A3B8]">
              <span className="flex items-center gap-1.5">
                <Keyboard size={13} className="text-sky-400" />
                <span>
                  Tip: Hold <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-sky-200 font-mono font-bold text-xs">Spacebar</kbd> anywhere to talk
                </span>
              </span>
              <span className="hidden sm:inline text-slate-400">
                Press Enter to send, Shift+Enter for newline
              </span>
            </div>
          </div>
        )}
      </div>
    </footer>
  );
}
