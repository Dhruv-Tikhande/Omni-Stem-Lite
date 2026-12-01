import { useRef } from 'react';
import { useChat } from '../../contexts/ChatContext';
import { useAccessibility } from '../../contexts/AccessibilityContext';
import { toast } from 'sonner';
import {
  PanelLeftClose,
  PanelLeftOpen,
  FileText,
  Upload,
  Volume2,
  Type,
  Keyboard,
  Microscope,
} from 'lucide-react';

export default function ChatHeader({ onToggleSidebar, sidebarOpen }) {
  const { activeDocument, ingestDocument, isIngesting, largeText, toggleLargeText } = useChat();
  const { announce } = useAccessibility();
  const fileInputRef = useRef(null);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    announce(`Uploading STEM file ${file.name}...`);
    try {
      const result = await ingestDocument(file);
      if (result.status === 'success') {
        const { text_blocks, visuals_processed, cache_hits } = result.telemetry || {};
        toast.success(`Ingested: ${file.name} (${visuals_processed} diagrams, ${cache_hits} cached)`);
        announce(`File ${file.name} successfully analyzed and cached.`);
      } else {
        toast.error(result.error || 'Ingestion failed');
        announce('File upload failed.');
      }
    } catch (err) {
      toast.error(`Upload failed: ${err.message}`);
      announce('Error during file upload.');
    }
    e.target.value = '';
  };

  return (
    <header
      className="w-full h-16 px-6 flex items-center justify-between border-b border-slate-800 bg-[#111827]/90 backdrop-blur-md shrink-0 z-20 text-slate-100 m-0"
      role="region"
      aria-label="Assistive Navigation and Accessibility HUD"
    >
      {/* ── Left Zone: Sidebar Toggle & Studio Title ──────────────── */}
      <div className="flex items-center gap-3.5 min-w-0">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 border border-transparent hover:border-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-400 cursor-pointer transition-colors"
          aria-label={sidebarOpen ? 'Collapse navigation sidebar' : 'Expand navigation sidebar'}
          title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          {sidebarOpen ? <PanelLeftClose size={19} /> : <PanelLeftOpen size={19} />}
        </button>

        <div className="flex items-center gap-2.5 truncate">
          <div className="flex items-center gap-2">
            <span className="font-bold text-base sm:text-lg tracking-tight text-slate-100">
              Omni-STEM
            </span>
            <span className="hidden sm:inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold tracking-wide uppercase bg-sky-950/80 text-sky-300 border border-sky-800/60">
              Studio
            </span>
          </div>

          {activeDocument ? (
            <div
              className="flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-[#161F30] text-teal-300 border border-teal-500/30 truncate max-w-[200px] sm:max-w-[300px]"
              title={`Active Grounded Material: ${activeDocument}`}
            >
              <FileText size={13} className="shrink-0 text-teal-400" />
              <span className="truncate">{activeDocument}</span>
            </div>
          ) : (
            <span className="hidden lg:inline text-xs text-slate-400 italic">
              (No document loaded)
            </span>
          )}
        </div>
      </div>

      {/* ── Center Zone: Accessibility Status HUD Pills ────────────── */}
      <div className="hidden md:flex items-center gap-2.5">
        {/* ARIA Live Indicator */}
        <div
          className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-slate-800/80 text-slate-300 border border-slate-700 flex items-center gap-2"
          title="ARIA assertive screen-reader announcements are active for NVDA & JAWS"
        >
          <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
          <span>ARIA Live: Active</span>
        </div>

        {/* Earcons Indicator */}
        <div
          className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-slate-800/80 text-slate-300 border border-slate-700 flex items-center gap-2"
          title="Web Audio API synthesized non-verbal auditory cues are enabled"
        >
          <Volume2 size={13} className="text-sky-400" />
          <span>Earcons: ON</span>
        </div>

        {/* Push-to-Talk Indicator */}
        <div
          className="px-3.5 py-1.5 rounded-full text-xs font-mono font-medium bg-slate-800/80 text-sky-200 border border-slate-700 flex items-center gap-2"
          title="Hold Spacebar anywhere to speak without touching the mouse"
        >
          <Keyboard size={13} className="text-indigo-400" />
          <span>PTT: [Spacebar]</span>
        </div>
      </div>

      {/* ── Right Zone: Quick Action Buttons & Font Size Toggle ─────── */}
      <div className="flex items-center gap-2.5">
        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.png,.jpg,.jpeg,.webp"
          className="hidden"
          onChange={handleFileUpload}
          aria-hidden="true"
        />

        {/* Upload STEM File Button */}
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isIngesting}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-sky-600 hover:bg-sky-500 text-white border border-sky-400/40 shadow-md shadow-sky-950/40 focus:outline-none focus:ring-2 focus:ring-sky-400 cursor-pointer transition-all active:scale-95 disabled:opacity-50"
          aria-label="Upload STEM diagram, PDF, or Word document"
          title="Upload STEM Diagram, PDF, or DOCX for Stage-1 Schema Extraction"
        >
          <Upload size={14} className={isIngesting ? 'animate-bounce' : ''} />
          <span className="hidden xs:inline">{isIngesting ? 'Ingesting...' : 'Upload STEM File'}</span>
        </button>

        {/* High-Contrast XL Font Size Toggle */}
        <button
          onClick={() => {
            toggleLargeText();
            announce(largeText ? 'Standard text size activated.' : 'Large print accessibility mode activated.');
          }}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-400 ${
            largeText
              ? 'bg-teal-500 text-slate-950 border-teal-300 shadow-[0_0_12px_rgba(45,212,191,0.3)]'
              : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:text-white hover:bg-slate-700/80'
          }`}
          aria-pressed={largeText}
          aria-label={largeText ? 'Switch to standard font size' : 'Switch to large print reading mode'}
          title="Toggle Large-Print Accessible Typography (A+ / XL Text)"
        >
          <Type size={13} />
          <span>{largeText ? 'XL Text: ON' : 'A+ Font'}</span>
        </button>
      </div>
    </header>
  );
}
