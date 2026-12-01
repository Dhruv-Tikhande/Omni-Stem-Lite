import { useRef, useEffect, useState, useCallback } from 'react';
import { useChat } from '../../contexts/ChatContext';
import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import ChatComposer from './ChatComposer';
import WelcomeScreen from './WelcomeScreen';
import NeonVoiceOrb from '../voice/NeonVoiceOrb';
import { Activity } from 'lucide-react';

export default function ChatWorkspace({ onToggleSidebar, sidebarOpen }) {
  const { messages, isLoading, isIngesting, isSpeaking, sendMessage, activeDocument } = useChat();
  const [isRecording, setIsRecording] = useState(false);
  const scrollRef = useRef(null);

  // Listen to global Push-to-Talk recording state
  useEffect(() => {
    const handlePttState = (e) => {
      if (typeof e.detail?.isRecording === 'boolean') {
        setIsRecording(e.detail.isRecording);
      }
    };
    window.addEventListener('omnistem-ptt-state', handlePttState);
    return () => window.removeEventListener('omnistem-ptt-state', handlePttState);
  }, []);

  // Programmatically toggle microphone when Orb is clicked
  const handleOrbClick = useCallback(() => {
    window.dispatchEvent(new CustomEvent('omnistem-toggle-mic'));
  }, []);

  // Auto-scroll on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isLoading]);

  const hasMessages = messages.length > 0;

  return (
    <main
      className="w-full flex-1 flex flex-col h-full min-w-0 overflow-hidden bg-[#0B0F17] text-slate-100 m-0 p-0"
      role="main"
      aria-label="Omni-STEM Tutoring Workspace"
    >
      {/* ── Top Accessibility HUD Bar ─────────────────────────────── */}
      <ChatHeader onToggleSidebar={onToggleSidebar} sidebarOpen={sidebarOpen} />

      {/* ── Middle Workspace Area ─────────────────────────────────── */}
      {hasMessages ? (
        <div className="flex-1 flex flex-row w-full min-h-0 overflow-hidden">
          {/* Left Column (Left 45% to 50% of the workspace) */}
          <section
            className="w-[45%] lg:w-[48%] h-full flex flex-col items-center justify-center px-6 border-r border-slate-800/60 bg-[#0B0F17] shrink-0 select-none"
            aria-label="Voice Interaction Hub"
          >
            <NeonVoiceOrb
              size={250}
              isRecording={isRecording}
              isProcessing={isLoading || isIngesting}
              isSpeaking={isSpeaking}
              onClick={handleOrbClick}
            />
            <div className="mt-5 flex flex-col items-center text-center">
              <h2 className="text-base font-bold text-slate-100 tracking-tight flex items-center gap-2">
                <span>Omni-STEM Audio Orb</span>
                {isSpeaking && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-300 bg-teal-950/80 px-2 py-0.5 rounded-full border border-teal-500/40 animate-pulse">
                    <Activity size={10} /> Active Audio
                  </span>
                )}
                {isRecording && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-300 bg-rose-950/80 px-2 py-0.5 rounded-full border border-rose-500/40 animate-pulse">
                    ● Recording
                  </span>
                )}
              </h2>
              <div className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-slate-800 text-xs font-medium text-slate-300 shadow-inner">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isRecording
                      ? 'bg-rose-500 animate-ping'
                      : isSpeaking
                      ? 'bg-teal-400 animate-pulse'
                      : isLoading
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-sky-400'
                  }`}
                />
                <span>
                  {isRecording
                    ? 'Recording Voice...'
                    : isSpeaking
                    ? 'Speaking explanation aloud...'
                    : isLoading
                    ? 'Reasoning across diagram...'
                    : 'Hold SPACEBAR or Click Orb to Speak'}
                </span>
              </div>
              {activeDocument && (
                <div className="mt-3.5 flex items-center gap-2 text-xs text-slate-400 bg-slate-900/60 px-3 py-1 rounded-lg border border-slate-800/80 max-w-[240px] truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-400 shrink-0" />
                  <span className="truncate">{activeDocument}</span>
                </div>
              )}
            </div>
          </section>

          {/* Right Column (Right 50% to 55% of the workspace): Scrollable MessageList */}
          <section
            ref={scrollRef}
            className="flex-1 h-full overflow-y-auto px-6 py-5 bg-[#0B0F17]"
            tabIndex={0}
            aria-label="Conversation Messages Stream"
          >
            <div className="w-full max-w-2xl mx-auto flex flex-col">
              <MessageList messages={messages} isLoading={isLoading} />
            </div>
          </section>
        </div>
      ) : (
        <div
          ref={scrollRef}
          className="w-full flex-1 flex flex-col items-center justify-center overflow-y-auto px-6 sm:px-8 py-6"
          tabIndex={0}
          aria-label="Conversation Scroll Area"
        >
          <WelcomeScreen
            onSend={sendMessage}
            onOrbClick={handleOrbClick}
            isRecording={isRecording}
          />
        </div>
      )}

      {/* ── Bottom Dock: Perfectly Centered Query Composer ───────── */}
      <ChatComposer />
    </main>
  );
}
