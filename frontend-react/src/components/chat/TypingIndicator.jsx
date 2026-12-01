import { Brain } from 'lucide-react';

export default function TypingIndicator() {
  return (
    <div className="flex items-center gap-3 py-4 animate-fade-in" aria-live="polite" aria-label="Omni-STEM is reasoning">
      <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 text-sky-400 flex items-center justify-center shrink-0 shadow-md">
        <Brain size={16} className="animate-pulse" />
      </div>

      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#161F30] border border-slate-700/80 text-xs text-slate-200 shadow-md">
        <span className="font-semibold text-sky-300">Grounding STEM Schema</span>
        <div className="flex items-center gap-1.5 ml-1">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-2 h-2 rounded-full bg-teal-400"
              style={{
                animation: `pulse-dot 1.2s ease-in-out ${i * 0.2}s infinite`,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
