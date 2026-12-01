import { useEffect } from 'react';
import { useChat } from '../../contexts/ChatContext';
import { useAccessibility } from '../../contexts/AccessibilityContext';
import NeonVoiceOrb from '../voice/NeonVoiceOrb';
import { BookOpen, ListTree, Calculator, HelpCircle, Sparkles } from 'lucide-react';

const ACTION_CARDS = [
  {
    key: '1',
    label: 'Describe Complete Diagram Layout',
    description: 'Detailed spatial orientation & component breakdown',
    query: 'Describe the complete layout and structure of this diagram step-by-step for a visually impaired student.',
    icon: ListTree,
    iconColor: 'text-sky-400',
    badgeBg: 'bg-slate-800 text-sky-300 border-slate-700',
  },
  {
    key: '2',
    label: 'Read All Labels, Numbers & Equations',
    description: 'Extract exact notation, values, and scientific units',
    query: 'Read out all visible labels, numerical values, equations, and units present in this diagram.',
    icon: BookOpen,
    iconColor: 'text-teal-400',
    badgeBg: 'bg-slate-800 text-teal-300 border-slate-700',
  },
  {
    key: '3',
    label: 'Solve & Explain Step-by-Step',
    description: 'Walk through scientific calculations and derivations',
    query: 'Explain the scientific principles shown here and solve any mathematical or physical problem step-by-step.',
    icon: Calculator,
    iconColor: 'text-indigo-400',
    badgeBg: 'bg-slate-800 text-indigo-300 border-slate-700',
  },
  {
    key: '4',
    label: 'Ask Me a Practice STEM Question',
    description: 'Interactive oral question to test my understanding',
    query: 'Based on this diagram, ask me a conceptual practice question to test my understanding.',
    icon: HelpCircle,
    iconColor: 'text-amber-400',
    badgeBg: 'bg-slate-800 text-amber-300 border-slate-700',
  },
];

export default function WelcomeScreen({ onSend, onOrbClick, isRecording = false }) {
  const { activeDocument, isLoading, isIngesting, isSpeaking } = useChat();
  const { announce } = useAccessibility();

  // Number key shortcuts [1] - [4] listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.ctrlKey || e.altKey || e.metaKey) {
        return;
      }

      const match = ACTION_CARDS.find((c) => c.key === e.key);
      if (match) {
        e.preventDefault();
        announce(`Executing action ${match.key}: ${match.label}`);
        onSend(match.query);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onSend, announce]);

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center justify-center text-center my-auto gap-6 text-slate-100 select-none py-4">
      {/* ── Studio Header Badge ───────────────────────────────────── */}
      <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-800/80 border border-slate-700 text-slate-300 text-xs font-semibold uppercase tracking-wider shadow-sm">
        <Sparkles size={13} className="text-sky-400 animate-spin" style={{ animationDuration: '6s' }} />
        <span>Schema-Guided STEM Accessibility Studio</span>
      </div>

      <div className="flex flex-col gap-2 max-w-xl">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F8FAFC]">
          Welcome to Omni-STEM Studio
        </h1>

        <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
          {activeDocument ? (
            <span>
              Ready to explore <span className="text-sky-400 font-semibold underline decoration-sky-500/40">{activeDocument}</span>.
              Hold <kbd className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-sky-200 text-xs font-mono font-bold">Spacebar</kbd> or click the Orb to speak aloud.
            </span>
          ) : (
            <span>
              AI-powered diagram comprehension for visually impaired students. Upload a diagram in the sidebar or choose an action below.
            </span>
          )}
        </p>
      </div>

      {/* ── Centerpiece: Hollow 3D Fluid Ribbon Orb ────────────────── */}
      <div className="py-2 flex flex-col items-center justify-center">
        <NeonVoiceOrb
          size={210}
          isRecording={isRecording}
          isProcessing={isLoading || isIngesting}
          isSpeaking={isSpeaking}
          onClick={onOrbClick}
        />
      </div>

      {/* ── 4 Large High-Contrast Tactile Action Cards (2x2 Grid) ─── */}
      <div className="w-full max-w-3xl mx-auto flex flex-col gap-3.5">
        <div className="text-center text-xs font-bold text-slate-400 uppercase tracking-widest">
          Tactile Quick Actions • Press <span className="text-sky-400">[1]</span>, <span className="text-sky-400">[2]</span>, <span className="text-sky-400">[3]</span>, or <span className="text-sky-400">[4]</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
          {ACTION_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.key}
                onClick={() => {
                  announce(`Executing: ${card.label}`);
                  onSend(card.query);
                }}
                disabled={isLoading}
                className="p-5 rounded-2xl bg-[#161F30] hover:bg-[#1C273C] border border-slate-700/70 hover:border-sky-400/50 flex items-start gap-4 text-left shadow-lg transition-all duration-200 cursor-pointer active:scale-98 focus:outline-none focus:ring-4 focus:ring-sky-400/40 disabled:opacity-50 group"
                aria-label={`Action ${card.key}: ${card.label}. ${card.description}`}
              >
                {/* Number Shortcut Badge */}
                <span className={`w-9 h-9 rounded-xl ${card.badgeBg} border flex items-center justify-center font-mono font-bold text-sm shrink-0 shadow-sm group-hover:scale-110 transition-transform`}>
                  {card.key}
                </span>

                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm sm:text-base text-slate-100 group-hover:text-white flex items-center gap-1.5 transition-colors">
                    <span>{card.label}</span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1 leading-snug">
                    {card.description}
                  </div>
                </div>

                <Icon size={18} className={`${card.iconColor} shrink-0 mt-0.5 group-hover:translate-x-0.5 transition-transform`} />
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Push-to-Talk Tip Footer ────────────────────────────────── */}
      <div className="text-center text-xs text-slate-400 font-medium flex items-center justify-center gap-2 pt-2">
        <span>💡 Push-to-Talk: Hold</span>
        <kbd className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-sky-200 font-mono font-bold text-xs shadow-sm">
          SPACEBAR
        </kbd>
        <span>anywhere to speak • Release to send</span>
      </div>
    </div>
  );
}
