import { useState, useMemo, useCallback, useRef } from 'react';
import { useChat } from '../../contexts/ChatContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useAccessibility } from '../../contexts/AccessibilityContext';
import { toast } from 'sonner';
import {
  Plus,
  Search,
  FileText,
  Trash2,
  Pencil,
  Check,
  X,
  Upload,
  Loader2,
  Sun,
  Moon,
  Monitor,
  Microscope,
  CheckCircle2,
  ImageIcon,
  Maximize2,
} from 'lucide-react';

// ── Date grouping helper ────────────────────────────────────────
function groupByDate(sessions) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const weekAgo = new Date(today);
  weekAgo.setDate(today.getDate() - 7);

  const groups = { Today: [], Yesterday: [], 'Previous 7 Days': [], Older: [] };

  for (const s of sessions) {
    const d = s.created_at ? new Date(s.created_at) : null;
    if (!d || isNaN(d)) {
      groups['Older'].push(s);
      continue;
    }
    if (d >= today) groups['Today'].push(s);
    else if (d >= yesterday) groups['Yesterday'].push(s);
    else if (d >= weekAgo) groups['Previous 7 Days'].push(s);
    else groups['Older'].push(s);
  }
  return Object.entries(groups).filter(([, items]) => items.length > 0);
}

export default function Sidebar({ onClose, isOpen }) {
  const {
    sessionId,
    sessions,
    sessionsLoading,
    activeDocument,
    activePreviewUrl,
    newChat,
    loadSession,
    removeSession,
    renameSessionTitle,
    ingestDocument,
    isIngesting,
  } = useChat();
  const { preference, setTheme } = useTheme();
  const { announce } = useAccessibility();

  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const fileInputRef = useRef(null);

  // Filter sessions by search query
  const filtered = useMemo(() => {
    if (!search.trim()) return sessions;
    const q = search.toLowerCase();
    return sessions.filter((s) => s.title?.toLowerCase().includes(q));
  }, [sessions, search]);

  const grouped = useMemo(() => groupByDate(filtered), [filtered]);

  // Handle file ingestion
  const handleFileChange = useCallback(
    async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      announce(`Processing ${file.name}...`);
      try {
        const result = await ingestDocument(file);
        if (result.status === 'success') {
          const { text_blocks, visuals_processed, cache_hits } = result.telemetry || {};
          toast.success(
            `Ingested: ${text_blocks || 1} text blocks, ${visuals_processed || 1} visuals (${cache_hits || 0} cached)`
          );
          announce(`Ingestion complete for ${file.name}. Schema cached.`);
        } else {
          toast.error(result.error || 'Ingestion failed');
        }
      } catch (err) {
        toast.error(`Upload failed: ${err.message}`);
      }
      e.target.value = '';
    },
    [ingestDocument, announce]
  );

  // Rename handlers
  const startRename = (s) => {
    setEditingId(s.session_id);
    setEditTitle(s.title);
  };
  const confirmRename = async () => {
    if (!editTitle.trim()) return;
    try {
      await renameSessionTitle(editingId, editTitle.trim());
      toast.success('Renamed conversation');
      announce(`Session renamed to ${editTitle.trim()}`);
    } catch {
      toast.error('Rename failed');
    }
    setEditingId(null);
  };

  // Delete handlers
  const confirmDelete = async (sid) => {
    try {
      await removeSession(sid);
      toast.success('Conversation deleted');
      announce('Conversation deleted.');
    } catch {
      toast.error('Delete failed');
    }
    setDeletingId(null);
  };

  // Determine file type badge
  const docBadge = useMemo(() => {
    if (!activeDocument) return null;
    const ext = activeDocument.split('.').pop()?.toLowerCase();
    if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) return { label: 'STEM DIAGRAM', icon: ImageIcon };
    if (ext === 'pdf') return { label: 'PDF DOCUMENT', icon: FileText };
    if (['docx', 'doc'].includes(ext)) return { label: 'WORD DOCUMENT', icon: FileText };
    return { label: 'STEM MATERIAL', icon: FileText };
  }, [activeDocument]);

  return (
    <aside
      className="w-full h-full flex flex-col justify-between p-4 border-r border-slate-800 bg-[#111827] text-slate-200 select-none overflow-hidden m-0"
      aria-label="STEM Sessions and Document Explorer"
    >
      {/* ── Top Section: Brand & New Session Button ───────────────── */}
      <div className="flex flex-col gap-3">
        {/* Brand Header */}
        <div className="flex items-center gap-3 pb-2 border-b border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-sky-950/40 shrink-0">
            <Microscope size={22} />
          </div>
          <div>
            <div className="font-bold text-base tracking-tight text-slate-100 flex items-center gap-1.5">
              <span>Omni-STEM</span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-800 uppercase">
                Lite
              </span>
            </div>
            <div className="text-xs text-slate-400 font-medium">Assistive Studio</div>
          </div>
        </div>

        {/* New Session Button */}
        <button
          onClick={() => {
            newChat();
            announce('New STEM session created.');
          }}
          className="w-full flex items-center justify-center gap-2 p-3.5 rounded-xl font-bold text-sm bg-[#161F30] hover:bg-[#1C273C] text-slate-100 border border-slate-700/80 hover:border-sky-400/60 shadow-md focus:outline-none focus:ring-2 focus:ring-sky-400 transition-all cursor-pointer active:scale-98"
          aria-label="Create new STEM tutoring session"
        >
          <Plus size={18} className="text-sky-400" />
          <span>New STEM Session</span>
        </button>

        {/* ── Active Material Preview Card ────────────────────────── */}
        <div className="flex flex-col gap-1.5">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-1 flex items-center justify-between">
            <span>Active Material</span>
            {activeDocument && (
              <span className="text-[10px] font-semibold text-teal-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" /> Grounded
              </span>
            )}
          </div>

          {activeDocument ? (
            <div className="rounded-xl border border-slate-700/70 bg-[#161F30] p-3.5 shadow-md flex flex-col gap-2.5">
              {/* Visual preview or stylized blueprint container */}
              {activePreviewUrl ? (
                <div className="relative w-full h-28 rounded-lg overflow-hidden border border-slate-700 bg-slate-950 flex items-center justify-center">
                  <img
                    src={activePreviewUrl}
                    alt={`Preview of diagram ${activeDocument}`}
                    className="w-full h-full object-contain cursor-pointer hover:scale-105 transition-transform"
                    onClick={() => setLightboxOpen(true)}
                  />
                  <button
                    onClick={() => setLightboxOpen(true)}
                    className="absolute bottom-1.5 right-1.5 p-1 rounded bg-slate-900/80 text-white/90 hover:text-white hover:bg-slate-900 transition-colors"
                    title="Expand diagram preview"
                    aria-label="Expand diagram preview"
                  >
                    <Maximize2 size={13} />
                  </button>
                </div>
              ) : (
                /* Stylized High-Contrast STEM Blueprint Card for PDF/DOCX */
                <div
                  className="w-full h-20 rounded-lg border border-slate-700 bg-[#0F172A] p-2.5 flex flex-col justify-between"
                  style={{
                    backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(56, 189, 248, 0.12) 1px, transparent 0)',
                    backgroundSize: '12px 12px',
                  }}
                >
                  <div className="flex items-center justify-between">
                    {docBadge && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-slate-800 text-sky-300 border border-slate-700 flex items-center gap-1">
                        <docBadge.icon size={11} /> {docBadge.label}
                      </span>
                    )}
                    <CheckCircle2 size={15} className="text-teal-400" />
                  </div>
                  <div className="truncate text-xs font-mono font-semibold text-sky-200">
                    {activeDocument}
                  </div>
                </div>
              )}

              {/* Document Details & Caching Tag */}
              <div className="flex flex-col gap-1">
                <div className="text-xs font-semibold text-slate-100 truncate" title={activeDocument}>
                  {activeDocument}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="flex items-center gap-1 text-teal-300 font-medium">
                    <CheckCircle2 size={12} /> Schema Cached
                  </span>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-sky-400 hover:text-sky-300 hover:underline cursor-pointer font-medium"
                  >
                    Replace
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Empty state: high-contrast dashed prompt card */
            <div
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl border border-dashed border-slate-700 hover:border-sky-400/70 bg-[#161F30]/60 hover:bg-[#161F30] p-4 text-center cursor-pointer transition-all group"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  fileInputRef.current?.click();
                }
              }}
              aria-label="No diagram loaded. Click to upload a STEM diagram, PDF, or Word document."
            >
              <div className="w-8 h-8 rounded-full bg-slate-800 text-sky-400 group-hover:text-sky-300 mx-auto flex items-center justify-center mb-1.5 transition-colors">
                <Upload size={15} />
              </div>
              <div className="text-xs font-semibold text-slate-200">No Diagram Loaded</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Click to upload STEM material</div>
            </div>
          )}
        </div>

        {/* Search Bar */}
        <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 focus-within:border-sky-400 transition-colors">
          <Search size={14} className="text-slate-400 shrink-0" />
          <input
            type="text"
            placeholder="Search past sessions…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent border-none outline-none text-xs text-slate-100 placeholder-slate-400"
            aria-label="Search conversation history"
          />
        </div>
      </div>

      {/* ── Middle Section: Past Sessions List ────────────────────── */}
      <div className="flex-1 overflow-y-auto py-2 my-2 space-y-3" role="navigation" aria-label="Past STEM Sessions">
        {sessionsLoading ? (
          <div className="flex justify-center items-center py-10">
            <Loader2 size={20} className="animate-spin text-sky-400" />
          </div>
        ) : grouped.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-400">
            {search ? 'No matching sessions found.' : 'No sessions recorded yet.'}
          </div>
        ) : (
          grouped.map(([label, items]) => (
            <div key={label} className="space-y-1">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                {label}
              </div>
              {items.map((sess) => {
                const isActive = sess.session_id === sessionId;
                const isEditing = editingId === sess.session_id;
                const isDeleting = deletingId === sess.session_id;

                return (
                  <div
                    key={sess.session_id}
                    onClick={() => {
                      if (!isEditing && !isDeleting) {
                        loadSession(sess.session_id);
                        announce(`Loaded session: ${sess.title || 'Untitled'}`);
                      }
                    }}
                    className={`group relative flex items-center gap-2.5 p-3 rounded-xl text-xs cursor-pointer transition-all ${
                      isActive
                        ? 'border-l-4 border-sky-400 bg-sky-950/40 text-white font-semibold shadow-sm'
                        : 'text-slate-300 hover:bg-slate-800/60 hover:text-white border border-transparent'
                    }`}
                    role="button"
                    tabIndex={0}
                    aria-current={isActive ? 'true' : undefined}
                  >
                    <FileText
                      size={14}
                      className={isActive ? 'text-sky-400 shrink-0' : 'text-slate-400 shrink-0'}
                    />

                    {isEditing ? (
                      <input
                        type="text"
                        value={editTitle}
                        autoFocus
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') confirmRename();
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        className="flex-1 bg-slate-950 border border-sky-400 rounded px-1.5 py-0.5 text-xs text-white outline-none"
                      />
                    ) : isDeleting ? (
                      <span className="flex-1 text-xs text-rose-400 font-bold">Delete this session?</span>
                    ) : (
                      <span className="flex-1 truncate" title={sess.title || 'Untitled'}>
                        {sess.title || 'Untitled'}
                      </span>
                    )}

                    {/* Action buttons */}
                    {isEditing ? (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            confirmRename();
                          }}
                          className="p-1 text-teal-400 hover:text-teal-300"
                          title="Save"
                        >
                          <Check size={13} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingId(null);
                          }}
                          className="p-1 text-slate-400 hover:text-slate-300"
                          title="Cancel"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ) : isDeleting ? (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            confirmDelete(sess.session_id);
                          }}
                          className="p-1 text-rose-400 hover:text-rose-300 font-bold"
                          title="Confirm Delete"
                        >
                          <Check size={13} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingId(null);
                          }}
                          className="p-1 text-slate-400 hover:text-slate-300"
                          title="Cancel"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ) : (
                      <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            startRename(sess);
                          }}
                          className="p-1 text-slate-400 hover:text-sky-300 rounded"
                          title="Rename session"
                          aria-label={`Rename ${sess.title}`}
                        >
                          <Pencil size={12} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingId(sess.session_id);
                          }}
                          className="p-1 text-slate-400 hover:text-rose-400 rounded"
                          title="Delete session"
                          aria-label={`Delete ${sess.title}`}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>

      {/* ── Bottom Section: Upload Button & Theme Switcher ────────── */}
      <div className="pt-3 border-t border-slate-800 flex flex-col gap-2.5">
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.png,.jpg,.jpeg,.webp"
          onChange={handleFileChange}
          className="hidden"
          aria-hidden="true"
        />

        {/* Upload dropzone button */}
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isIngesting}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files[0];
            if (file) {
              const fakeEvent = { target: { files: [file], value: '' } };
              handleFileChange(fakeEvent);
            }
          }}
          className="w-full flex items-center justify-center gap-2 p-3.5 rounded-xl border border-dashed border-slate-700 hover:border-sky-400 bg-slate-900/60 hover:bg-slate-900 text-slate-200 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
          aria-label="Upload PDF, DOCX, or Image file for analysis"
        >
          {isIngesting ? (
            <>
              <Loader2 size={16} className="animate-spin text-sky-400" />
              <span>Analyzing Diagram...</span>
            </>
          ) : (
            <>
              <Upload size={15} className="text-sky-400" />
              <span>Upload PDF, DOCX, or Image</span>
            </>
          )}
        </button>

        {/* Theme row */}
        <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800 text-xs">
          <button
            onClick={() => setTheme('dark')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1 rounded font-medium transition-all ${
              preference === 'dark' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Moon size={12} /> Dark
          </button>
          <button
            onClick={() => setTheme('light')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1 rounded font-medium transition-all ${
              preference === 'light' ? 'bg-slate-200 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sun size={12} /> Light
          </button>
          <button
            onClick={() => setTheme('system')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1 rounded font-medium transition-all ${
              preference === 'system' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Monitor size={12} /> Auto
          </button>
        </div>

        <div className="text-center text-[10px] text-slate-400 pt-0.5">
          Omni-STEM Studio v1.0 • VIT Mumbai
        </div>
      </div>

      {/* ── Image Lightbox Modal ──────────────────────────────────── */}
      {lightboxOpen && activePreviewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] bg-slate-900 rounded-2xl border border-slate-700 p-4 shadow-2xl flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
              <span className="text-sm font-bold text-white truncate">{activeDocument}</span>
              <button
                onClick={() => setLightboxOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white"
                aria-label="Close image preview"
              >
                <X size={18} />
              </button>
            </div>
            <img
              src={activePreviewUrl}
              alt={`Full view of ${activeDocument}`}
              className="max-h-[75vh] w-auto object-contain rounded-lg"
            />
          </div>
        </div>
      )}
    </aside>
  );
}
