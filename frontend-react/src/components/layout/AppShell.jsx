import { useState } from 'react';
import Sidebar from './Sidebar';
import ChatWorkspace from '../chat/ChatWorkspace';
import { Menu, Microscope } from 'lucide-react';

export default function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0B0F17] text-slate-100 font-sans gap-0 m-0 p-0">
      {/* ── Desktop Sidebar ────────────────────────────────────────── */}
      <div
        style={{
          width: sidebarOpen ? '320px' : '0px',
          minWidth: sidebarOpen ? '320px' : '0px',
          transition: 'width 0.2s cubic-bezier(0.4, 0, 0.2, 1), min-width 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          overflow: 'hidden',
          flexShrink: 0,
        }}
        className="hidden md:block h-full z-20 shrink-0 m-0 p-0"
      >
        <Sidebar
          onClose={() => setSidebarOpen(false)}
          isOpen={sidebarOpen}
        />
      </div>

      {/* ── Mobile Sidebar Overlay ─────────────────────────────────── */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden gap-0 m-0 p-0"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation Sidebar"
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileSidebarOpen(false)}
          />
          {/* Drawer content */}
          <div className="relative w-80 h-full z-51 shadow-2xl m-0 p-0">
            <Sidebar
              onClose={() => setMobileSidebarOpen(false)}
              isOpen={true}
            />
          </div>
        </div>
      )}

      {/* ── Main Studio Column (Full Width, Centered, Flush Edge-to-Edge) ─ */}
      <div className="flex-1 flex flex-col min-w-0 h-full w-full overflow-hidden relative gap-0 m-0 p-0">
        {/* Mobile top app bar */}
        <div className="md:hidden flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-[#111827]/95 z-10 shrink-0 m-0">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/80 cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-400"
              aria-label="Open navigation sidebar"
            >
              <Menu size={22} />
            </button>
            <div className="flex items-center gap-1.5">
              <Microscope size={18} className="text-sky-400" />
              <span className="font-bold text-sm tracking-tight text-slate-100">
                Omni-STEM Studio
              </span>
            </div>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-sky-300 border border-slate-700 uppercase">
            Assistive
          </span>
        </div>

        {/* Studio Workspace */}
        <ChatWorkspace
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          sidebarOpen={sidebarOpen}
        />
      </div>
    </div>
  );
}
