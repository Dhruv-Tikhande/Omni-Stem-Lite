import { User } from 'lucide-react';
import { useChat } from '../../contexts/ChatContext';

export default function UserMessage({ content, index }) {
  const { largeText } = useChat();

  return (
    <div className="flex gap-2.5 py-1.5 justify-end w-full">
      <div
        className={`max-w-[85%] sm:max-w-[80%] p-3.5 rounded-xl rounded-tr-sm bg-[#1E293B] text-slate-100 shadow-sm border border-slate-700/70 break-words whitespace-pre-wrap transition-all ${
          largeText ? 'text-base leading-relaxed' : 'text-sm text-[15px] leading-relaxed'
        }`}
        role="region"
        aria-label="Student Question"
      >
        <div className="flex items-center gap-1.5 text-[10px] font-bold text-sky-400 uppercase tracking-wider mb-1">
          <User size={11} />
          <span>Student Query</span>
        </div>
        <div>{content}</div>
      </div>
    </div>
  );
}
