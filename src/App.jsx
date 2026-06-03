import { useState, useRef, useEffect, useCallback } from "react";

// ─── Helpers ────────────────────────────────────────────────────────────────
const genId = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
const LS_KEY = "noteify_react_notes";
const COLORS = ["#f4c87a", "#7acff4", "#b47af4", "#f47a7a", "#7af4b0"];
const CATS = ["personal", "work", "ideas"];
const CAT_ICONS = { personal: "👤", work: "💼", ideas: "💡", starred: "⭐", all: "✦" };

const formatDate = (ts) => {
  const diff = Date.now() - ts;
  if (diff < 60000) return "just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`;
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const stripHtml = (h) => {
  const d = document.createElement("div");
  d.innerHTML = h;
  return d.textContent || "";
};

const SEED = [
  {
    id: genId(),
    title: "Welcome to Noteify ✦",
    content: "<p>Your notes app. Add, edit, star, and delete notes.</p><p>Use <strong>Ctrl+N</strong> to create a new note, <strong>Ctrl+F</strong> to search.</p>",
    category: "personal",
    color: "#f4c87a",
    starred: true,
    createdAt: Date.now() - 1000,
    updatedAt: Date.now() - 1000,
  },
  {
    id: genId(),
    title: "Project Ideas",
    content: "<ul><li>Build a habit tracker</li><li>Design a portfolio</li><li>Learn Rust</li></ul>",
    category: "ideas",
    color: "#b47af4",
    starred: false,
    createdAt: Date.now() - 86400000,
    updatedAt: Date.now() - 86400000,
  },
  {
    id: genId(),
    title: "Q3 Goals",
    content: "<p>Ship MVP by end of month. Weekly team syncs every Monday. Review OKRs with leadership.</p>",
    category: "work",
    color: "#7acff4",
    starred: false,
    createdAt: Date.now() - 172800000,
    updatedAt: Date.now() - 172800000,
  },
];

// ─── Styles ──────────────────────────────────────────────────────────────────
const css = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=DM+Mono:wght@400;500&family=DM+Sans:wght@300;400;500;600&display=swap');

:root {
  --bg: #0f0f12;
  --sidebar-bg: #16161d;
  --card-bg: #1e1e28;
  --border: #2a2a38;
  --accent: #f4c87a;
  --text: #e8e8f0;
  --muted: #6e6e8a;
  --dim: #3a3a50;
  --danger: #f47a7a;
  --radius: 14px;
  --shadow: 0 8px 40px rgba(0,0,0,.45);
  --tr: 0.22s cubic-bezier(.4,0,.2,1);
}

body { font-family: 'DM Sans', sans-serif; background: var(--bg); color: var(--text); }

.app { display: flex; height: 100vh; overflow: hidden; }

/* ── Sidebar ── */
.sidebar {
  width: 260px; background: var(--sidebar-bg); border-right: 1px solid var(--border);
  display: flex; flex-direction: column; padding: 24px 16px; gap: 18px;
  flex-shrink: 0; transition: width var(--tr), padding var(--tr); overflow: hidden; z-index: 10;
}
.sidebar.collapsed { width: 64px; padding: 24px 10px; }

.sidebar-top {
  display: flex; align-items: center; justify-content: space-between;
}
.sidebar.collapsed .sidebar-top {
  flex-direction: column; gap: 8px; align-items: center;
}

.logo { display: flex; align-items: center; gap: 10px; white-space: nowrap; overflow: visible; }
.logo-icon { font-size: 22px; animation: spin 6s linear infinite; flex-shrink: 0; }
@keyframes spin { to { transform: rotate(360deg); } }
.logo-text {
  font-family: 'Playfair Display', serif; font-size: 1.3rem; font-weight: 700;
  transition: font-size var(--tr), opacity var(--tr);
}

/* Collapsed logo: stack icon + name vertically, always visible */
.sidebar.collapsed .logo {
  flex-direction: column; gap: 3px; align-items: center;
}
.sidebar.collapsed .logo-icon { font-size: 18px; }
.sidebar.collapsed .logo-text {
  font-size: 0.52rem; letter-spacing: 0.13em; opacity: 0.7;
  text-transform: uppercase; text-align: center;
}

.toggle-btn {
  background: transparent; border: none; color: var(--muted); cursor: pointer;
  font-size: 1rem; padding: 6px 8px; border-radius: 8px;
  transition: color var(--tr), background var(--tr); flex-shrink: 0;
}
.toggle-btn:hover { background: var(--border); color: var(--accent); }

.search-box {
  display: flex; align-items: center; gap: 8px;
  background: rgba(255,255,255,.04); border: 1px solid var(--border);
  border-radius: 10px; padding: 8px 12px; transition: border-color var(--tr);
}
.search-box:focus-within { border-color: var(--accent); }
.search-icon { color: var(--muted); font-size: .8rem; flex-shrink: 0; }
.search-box input {
  background: none; border: none; outline: none; color: var(--text);
  font-family: 'DM Sans', sans-serif; font-size: .875rem; width: 100%;
}
.search-box input::placeholder { color: var(--muted); }
.sidebar.collapsed .search-box { padding: 8px; justify-content: center; }
.sidebar.collapsed .search-box input { display: none; }

.section-label {
  font-family: 'DM Mono', monospace; font-size: .68rem; text-transform: uppercase;
  letter-spacing: .12em; color: var(--muted); padding: 0 8px; display: block; margin-bottom: 6px;
}
.sidebar.collapsed .section-label { display: none; }

.cat-list { list-style: none; display: flex; flex-direction: column; gap: 2px; }
.cat-item {
  display: flex; align-items: center; gap: 10px; padding: 9px 12px;
  border-radius: 10px; cursor: pointer; font-size: .875rem; color: var(--muted);
  transition: background var(--tr), color var(--tr); white-space: nowrap; position: relative;
}
.cat-item:hover { background: rgba(255,255,255,.05); color: var(--text); }
.cat-item.active { background: rgba(244,200,122,.12); color: var(--accent); }
.cat-icon { flex-shrink: 0; font-size: .9rem; }
.cat-label { flex: 1; }
.cat-count {
  margin-left: auto; font-family: 'DM Mono', monospace; font-size: .7rem;
  background: rgba(255,255,255,.07); padding: 2px 7px; border-radius: 20px; flex-shrink: 0;
}
.cat-item.active .cat-count { background: rgba(244,200,122,.2); }
.sidebar.collapsed .cat-label,
.sidebar.collapsed .cat-count { display: none; }
.sidebar.collapsed .cat-item { justify-content: center; padding: 9px; }

.sidebar.collapsed .cat-item::after {
  content: attr(data-tip); position: absolute; left: calc(100% + 10px); top: 50%;
  transform: translateY(-50%); background: #2a2a38; color: var(--text); font-size: .78rem;
  padding: 5px 10px; border-radius: 8px; white-space: nowrap; pointer-events: none;
  opacity: 0; border: 1px solid var(--border); transition: opacity .15s; z-index: 100;
}
.sidebar.collapsed .cat-item:hover::after { opacity: 1; }

.sidebar-footer { margin-top: auto; }
.btn-new {
  width: 100%; background: var(--accent); color: #111; border: none; border-radius: 10px;
  padding: 11px 16px; font-family: 'DM Sans', sans-serif; font-weight: 600; font-size: .9rem;
  cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px;
  transition: background var(--tr), transform .15s, border-radius var(--tr), width var(--tr), padding var(--tr);
}
.btn-new:hover { background: #f8d89a; transform: translateY(-1px); }
.btn-new:active { transform: translateY(0); }

/* Collapsed: circular centered + button with pulse */
.sidebar.collapsed .btn-new {
  width: 40px; height: 40px; padding: 0; border-radius: 50%; margin: 0 auto;
  animation: btnPulse 2.4s ease-in-out infinite;
}
@keyframes btnPulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(244,200,122,0.5); }
  50%       { box-shadow: 0 0 0 7px rgba(244,200,122,0); }
}
.sidebar.collapsed .btn-new:hover { animation: none; }
.sidebar.collapsed .btn-new-label { display: none; }
.btn-new-plus {
  font-size: 1.3rem; line-height: 1; transition: transform .2s;
}
.btn-new:hover .btn-new-plus { transform: rotate(90deg); }

/* ── Main ── */
.main { flex: 1; display: flex; flex-direction: column; overflow: hidden; min-width: 0; }

.topbar {
  display: flex; align-items: center; justify-content: space-between;
  padding: 20px 28px; border-bottom: 1px solid var(--border); gap: 12px; flex-shrink: 0;
}
.topbar-left { display: flex; align-items: baseline; gap: 12px; }
.page-title { font-family: 'Playfair Display', serif; font-size: 1.6rem; font-weight: 700; }
.note-count { font-family: 'DM Mono', monospace; font-size: .75rem; color: var(--muted); }
.topbar-right { display: flex; align-items: center; gap: 10px; }

.sort-wrap { display: flex; align-items: center; gap: 8px; font-size: .8rem; color: var(--muted); }
.sort-wrap select {
  background: rgba(255,255,255,.05); border: 1px solid var(--border); border-radius: 8px;
  color: var(--text); padding: 6px 10px; font-size: .8rem; cursor: pointer; outline: none;
  transition: border-color var(--tr);
}
.sort-wrap select:focus { border-color: var(--accent); }

.icon-btn {
  background: rgba(255,255,255,.05); border: 1px solid var(--border); color: var(--muted);
  border-radius: 8px; padding: 6px 10px; cursor: pointer; transition: all var(--tr); font-size: 1rem;
}
.icon-btn:hover { border-color: var(--accent); color: var(--accent); }

/* ── Notes Grid ── */
.notes-area {
  flex: 1; overflow-y: auto; padding: 24px 28px;
  display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px; align-content: start;
}
.notes-area.list { grid-template-columns: 1fr; }
.notes-area::-webkit-scrollbar { width: 6px; }
.notes-area::-webkit-scrollbar-thumb { background: var(--border); border-radius: 99px; }

.empty {
  grid-column: 1 / -1; display: flex; flex-direction: column; align-items: center;
  justify-content: center; padding: 80px 20px; color: var(--muted); text-align: center; gap: 10px;
}
.empty-icon { font-size: 3rem; color: var(--dim); animation: pulse 2.5s ease-in-out infinite; }
@keyframes pulse { 0%,100%{opacity:.4;transform:scale(1)} 50%{opacity:1;transform:scale(1.1)} }
.empty-title { font-family: 'Playfair Display', serif; font-size: 1.1rem; color: var(--dim); }
.empty-sub { font-size: .85rem; color: var(--dim); }

/* ── Note Card ── */
.note-card {
  background: var(--card-bg); border: 1px solid var(--border); border-radius: var(--radius);
  padding: 18px; cursor: pointer;
  transition: transform var(--tr), box-shadow var(--tr), border-color var(--tr);
  display: flex; flex-direction: column; gap: 10px; position: relative; overflow: hidden;
  animation: cardIn .3s ease both;
}
@keyframes cardIn { from{opacity:0;transform:translateY(10px) scale(.98)} to{opacity:1;transform:none} }
.note-card::before {
  content: ''; position: absolute; top: 0; left: 0; width: 100%; height: 3px;
  background: var(--accent-line, #f4c87a); opacity: .75;
}
.note-card:hover { transform: translateY(-3px); box-shadow: 0 12px 40px rgba(0,0,0,.35); border-color: rgba(255,255,255,.12); }

.card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.card-title {
  font-family: 'Playfair Display', serif; font-size: 1rem; font-weight: 700;
  line-height: 1.3; overflow: hidden; display: -webkit-box;
  -webkit-line-clamp: 2; -webkit-box-orient: vertical;
}
.card-actions { display: flex; gap: 4px; opacity: 0; transition: opacity var(--tr); flex-shrink: 0; }
.note-card:hover .card-actions { opacity: 1; }
.card-act-btn {
  background: none; border: none; color: var(--dim); cursor: pointer;
  font-size: .85rem; padding: 4px 6px; border-radius: 6px;
  transition: color var(--tr), background var(--tr);
}
.card-act-btn:hover { color: var(--danger); background: rgba(244,122,122,.1); }
.card-act-btn.star:hover { color: var(--accent); background: rgba(244,200,122,.1); }
.card-act-btn.star.on { color: var(--accent); opacity: 1; }

.card-preview {
  font-size: .82rem; color: var(--muted); line-height: 1.6; overflow: hidden;
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical;
}
.card-foot { display: flex; align-items: center; justify-content: space-between; margin-top: 4px; }
.card-tag {
  font-family: 'DM Mono', monospace; font-size: .68rem; padding: 2px 8px;
  border-radius: 20px; background: rgba(255,255,255,.06); color: var(--muted);
  text-transform: uppercase; letter-spacing: .08em;
}
.card-date { font-family: 'DM Mono', monospace; font-size: .68rem; color: var(--dim); }

.list .note-card { flex-direction: row; align-items: center; padding: 14px 18px; gap: 14px; }
.list .note-card::before { width: 3px; height: 100%; }
.list .card-head { flex: 0 0 200px; }
.list .card-preview { -webkit-line-clamp: 1; flex: 1; }
.list .card-foot { flex: 0 0 140px; flex-direction: column; align-items: flex-end; gap: 4px; }
.list .card-actions { opacity: 1; }

/* ── Modal ── */
.overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,.7); backdrop-filter: blur(6px);
  display: flex; align-items: center; justify-content: center; z-index: 100;
  opacity: 0; pointer-events: none; transition: opacity var(--tr); padding: 20px;
}
.overlay.open { opacity: 1; pointer-events: all; }

.modal {
  background: var(--sidebar-bg); border: 1px solid var(--border); border-radius: 20px;
  width: 100%; max-width: 640px; max-height: 90vh; display: flex; flex-direction: column;
  box-shadow: var(--shadow); transform: scale(.95) translateY(10px);
  transition: transform var(--tr); overflow: hidden;
}
.overlay.open .modal { transform: none; }

.modal-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 20px 24px 0; gap: 12px;
}
.modal-meta { display: flex; align-items: center; gap: 14px; }

.cat-sel {
  background: rgba(255,255,255,.06); border: 1px solid var(--border); border-radius: 8px;
  color: var(--text); padding: 5px 10px; font-family: 'DM Mono', monospace;
  font-size: .75rem; cursor: pointer; outline: none;
}
.dots { display: flex; gap: 6px; }
.dot {
  width: 16px; height: 16px; border-radius: 50%; cursor: pointer;
  border: 2px solid transparent; transition: transform .15s, border-color .15s;
}
.dot:hover { transform: scale(1.2); }
.dot.on { border-color: rgba(255,255,255,.5); transform: scale(1.15); }

.modal-acts { display: flex; gap: 8px; }
.modal-icon-btn {
  background: none; border: none; cursor: pointer; font-size: 1rem; padding: 6px 8px;
  border-radius: 8px; transition: color var(--tr), background var(--tr); color: var(--muted);
}
.modal-icon-btn.star:hover { color: var(--accent); background: rgba(244,200,122,.1); }
.modal-icon-btn.star.on { color: var(--accent); }
.modal-icon-btn.close-btn:hover { color: var(--danger); background: rgba(244,122,122,.1); }

.title-input {
  background: none; border: none; outline: none; color: var(--text);
  font-family: 'Playfair Display', serif; font-size: 1.5rem; font-weight: 700;
  padding: 16px 24px 8px; width: 100%;
}
.title-input::placeholder { color: var(--dim); }

.toolbar {
  display: flex; align-items: center; gap: 2px; padding: 6px 18px;
  border-bottom: 1px solid var(--border); flex-wrap: wrap;
}
.tb-btn {
  background: none; border: none; color: var(--muted); padding: 6px 9px;
  border-radius: 7px; cursor: pointer; font-size: .8rem;
  transition: color var(--tr), background var(--tr);
}
.tb-btn:hover { background: rgba(255,255,255,.07); color: var(--text); }
.tb-sep { width: 1px; height: 20px; background: var(--border); margin: 0 4px; }

.editor {
  flex: 1; padding: 16px 24px; outline: none; color: var(--text);
  font-family: 'DM Sans', sans-serif; font-size: .92rem; line-height: 1.75;
  overflow-y: auto; min-height: 180px; max-height: 360px;
}
.editor:empty::before { content: attr(data-ph); color: var(--dim); pointer-events: none; }
.editor ul, .editor ol { padding-left: 1.4em; }
.editor::-webkit-scrollbar { width: 4px; }
.editor::-webkit-scrollbar-thumb { background: var(--border); border-radius: 99px; }

.modal-foot {
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px 24px 20px; border-top: 1px solid var(--border);
}
.char-ct { font-family: 'DM Mono', monospace; font-size: .72rem; color: var(--dim); }
.foot-btns { display: flex; gap: 10px; }
.btn-cancel {
  background: rgba(255,255,255,.06); color: var(--muted); border: none; border-radius: 9px;
  padding: 9px 20px; font-family: 'DM Sans', sans-serif; font-weight: 600; font-size: .87rem;
  cursor: pointer; transition: all var(--tr);
}
.btn-cancel:hover { background: rgba(255,255,255,.1); color: var(--text); }
.btn-save {
  background: var(--accent); color: #111; border: none; border-radius: 9px;
  padding: 9px 20px; font-family: 'DM Sans', sans-serif; font-weight: 600; font-size: .87rem;
  cursor: pointer; transition: all var(--tr);
}
.btn-save:hover { background: #f8d89a; transform: translateY(-1px); }

/* ── Toast ── */
.toast {
  position: fixed; bottom: 24px; left: 50%;
  transform: translateX(-50%) translateY(20px);
  background: #2a2a38; color: var(--text); padding: 10px 20px; border-radius: 30px;
  font-size: .85rem; box-shadow: 0 4px 24px rgba(0,0,0,.5);
  opacity: 0; pointer-events: none; transition: all .3s ease;
  border: 1px solid var(--border); z-index: 9999; white-space: nowrap;
}
.toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

/* ── Responsive ── */
@media (max-width: 680px) {
  .sidebar { position: absolute; height: 100%; }
  .notes-area { grid-template-columns: 1fr; padding: 16px; }
  .topbar { padding: 14px 16px; }
  .page-title { font-size: 1.2rem; }
}
`;

// ─── useToast Hook ────────────────────────────────────────────────────────────
function useToast() {
  const [msg, setMsg] = useState("");
  const [visible, setVisible] = useState(false);
  const timerRef = useRef(null);

  const show = useCallback((text) => {
    clearTimeout(timerRef.current);
    setMsg(text);
    setVisible(true);
    timerRef.current = setTimeout(() => setVisible(false), 2200);
  }, []);

  return { msg, visible, show };
}

// ─── NoteModal Component ──────────────────────────────────────────────────────
function NoteModal({ note, onSave, onClose }) {
  // useRef: auto-focuses the title input when modal opens
  const titleRef = useRef(null);
  const editorRef = useRef(null);

  const [title, setTitle] = useState(note?.title || "");
  const [category, setCategory] = useState(note?.category || "personal");
  const [color, setColor] = useState(note?.color || COLORS[0]);
  const [starred, setStarred] = useState(note?.starred || false);
  const [charCount, setCharCount] = useState(0);

  // Focus the title input on mount via useRef
  useEffect(() => {
    const t = setTimeout(() => titleRef.current?.focus(), 120);
    if (note && editorRef.current) {
      editorRef.current.innerHTML = note.content || "";
      setCharCount(stripHtml(note.content || "").length);
    }
    return () => clearTimeout(t);
  }, [note]);

  const handleEditorInput = () => {
    setCharCount(stripHtml(editorRef.current?.innerHTML || "").length);
  };

  const execCmd = (cmd) => {
    document.execCommand(cmd, false, null);
    editorRef.current?.focus();
  };

  // ✅ FIX: wrap handleSave in useCallback so it's a stable reference
  const handleSave = useCallback(() => {
    const content = editorRef.current?.innerHTML.trim() || "";
    onSave({ title: title.trim() || "Untitled", content, category, color, starred });
  }, [title, category, color, starred, onSave]);

  // ✅ FIX: now handleSave and onClose are listed as dependencies — no warning
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") onClose();
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handleSave, onClose]);

  return (
    <div className="overlay open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-head">
          <div className="modal-meta">
            <select className="cat-sel" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATS.map((c) => (
                <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
              ))}
            </select>
            <div className="dots">
              {COLORS.map((c) => (
                <span
                  key={c}
                  className={`dot${color === c ? " on" : ""}`}
                  style={{ background: c }}
                  onClick={() => setColor(c)}
                />
              ))}
            </div>
          </div>
          <div className="modal-acts">
            <button
              className={`modal-icon-btn star${starred ? " on" : ""}`}
              onClick={() => setStarred((s) => !s)}
              title="Star note"
            >
              {starred ? "⭐" : "☆"}
            </button>
            <button className="modal-icon-btn close-btn" onClick={onClose} title="Close">✕</button>
          </div>
        </div>

        {/* useRef applied here — auto-focuses on modal open */}
        <input
          ref={titleRef}
          className="title-input"
          placeholder="Note title..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <div className="toolbar">
          {[["B", "bold"], ["I", "italic"], ["U", "underline"]].map(([label, cmd]) => (
            <button key={cmd} className="tb-btn" onMouseDown={(e) => { e.preventDefault(); execCmd(cmd); }}>
              <span style={
                cmd === "bold" ? { fontWeight: 900 } :
                cmd === "italic" ? { fontStyle: "italic" } :
                { textDecoration: "underline" }
              }>{label}</span>
            </button>
          ))}
          <span className="tb-sep" />
          {[["• List", "insertUnorderedList"], ["1. List", "insertOrderedList"]].map(([label, cmd]) => (
            <button key={cmd} className="tb-btn" onMouseDown={(e) => { e.preventDefault(); execCmd(cmd); }}>
              {label}
            </button>
          ))}
          <span className="tb-sep" />
          {[["◀", "justifyLeft"], ["▬", "justifyCenter"], ["▶", "justifyRight"]].map(([label, cmd]) => (
            <button key={cmd} className="tb-btn" onMouseDown={(e) => { e.preventDefault(); execCmd(cmd); }}>
              {label}
            </button>
          ))}
        </div>

        <div
          ref={editorRef}
          className="editor"
          contentEditable
          suppressContentEditableWarning
          data-ph="Start writing your note..."
          onInput={handleEditorInput}
        />

        <div className="modal-foot">
          <span className="char-ct">{charCount} chars</span>
          <div className="foot-btns">
            <button className="btn-cancel" onClick={onClose}>Cancel</button>
            <button className="btn-save" onClick={handleSave}>Save Note</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  // useState: primary notes state — persisted to localStorage
  const [notes, setNotes] = useState(() => {
    try {
      const stored = localStorage.getItem(LS_KEY);
      const parsed = stored ? JSON.parse(stored) : null;
      return parsed?.length ? parsed : SEED;
    } catch {
      return SEED;
    }
  });

  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [view, setView] = useState("grid");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null); // null | "new" | noteId
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // useRef: search input — focused via Ctrl+F
  const searchRef = useRef(null);

  const toast = useToast();

  // Persist notes to localStorage on every change
  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(notes));
  }, [notes]);

  // ✅ FIX: wrap onClose in useCallback so NoteModal's useEffect dep is stable
  const handleClose = useCallback(() => setModal(null), []);

  // Global keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      if (modal) return;
      if ((e.ctrlKey || e.metaKey) && e.key === "n") { e.preventDefault(); setModal("new"); }
      if ((e.ctrlKey || e.metaKey) && e.key === "f") { e.preventDefault(); searchRef.current?.focus(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [modal]);

  // Filtered + sorted notes
  const filtered = (() => {
    let out = [...notes];
    if (filter === "starred") out = out.filter((n) => n.starred);
    else if (filter !== "all") out = out.filter((n) => n.category === filter);
    if (search) {
      const q = search.toLowerCase();
      out = out.filter(
        (n) => n.title.toLowerCase().includes(q) || stripHtml(n.content).toLowerCase().includes(q)
      );
    }
    if (sort === "newest") out.sort((a, b) => b.updatedAt - a.updatedAt);
    else if (sort === "oldest") out.sort((a, b) => a.updatedAt - b.updatedAt);
    else if (sort === "a-z") out.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === "z-a") out.sort((a, b) => b.title.localeCompare(a.title));
    return out;
  })();

  const counts = {
    all: notes.length,
    personal: notes.filter((n) => n.category === "personal").length,
    work: notes.filter((n) => n.category === "work").length,
    ideas: notes.filter((n) => n.category === "ideas").length,
    starred: notes.filter((n) => n.starred).length,
  };

  // CRUD — all go through setNotes (useState)
  const saveNote = useCallback((data) => {
    if (modal === "new") {
      setNotes((prev) => [
        { id: genId(), ...data, createdAt: Date.now(), updatedAt: Date.now() },
        ...prev,
      ]);
      toast.show("✓ Note saved");
    } else {
      setNotes((prev) =>
        prev.map((n) => (n.id === modal ? { ...n, ...data, updatedAt: Date.now() } : n))
      );
      toast.show("✓ Note updated");
    }
    setModal(null);
  }, [modal, toast]);

  const deleteNote = (id, e) => {
    e.stopPropagation();
    if (!confirm("Delete this note?")) return;
    setNotes((prev) => prev.filter((n) => n.id !== id));
    toast.show("🗑 Note deleted");
  };

  const toggleStar = (id, e) => {
    e.stopPropagation();
    const note = notes.find((n) => n.id === id);
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, starred: !n.starred } : n)));
    toast.show(note?.starred ? "Unstarred" : "⭐ Starred");
  };

  const editingNote = modal && modal !== "new" ? notes.find((n) => n.id === modal) : null;

  const FILTER_ITEMS = [
    { key: "all", label: "All Notes" },
    { key: "personal", label: "Personal" },
    { key: "work", label: "Work" },
    { key: "ideas", label: "Ideas" },
    { key: "starred", label: "Starred" },
  ];

  return (
    <>
      <style>{css}</style>
      <div className="app">

        {/* ── Sidebar ── */}
        <aside className={`sidebar${sidebarCollapsed ? " collapsed" : ""}`}>
          <div className="sidebar-top">
            <div className="logo">
              <span className="logo-icon">✦</span>
              <span className="logo-text">Noteify</span>
            </div>
            <button className="toggle-btn" onClick={() => setSidebarCollapsed((c) => !c)} title="Toggle Sidebar">
              ☰
            </button>
          </div>

          {/* useRef on search input */}
          <div className="search-box">
            <span className="search-icon">🔍</span>
            <input
              ref={searchRef}
              placeholder="Search notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div>
            <span className="section-label">Categories</span>
            <ul className="cat-list">
              {FILTER_ITEMS.map(({ key, label }) => (
                <li
                  key={key}
                  className={`cat-item${filter === key ? " active" : ""}`}
                  data-tip={label}
                  onClick={() => setFilter(key)}
                >
                  <span className="cat-icon">{CAT_ICONS[key]}</span>
                  <span className="cat-label">{label}</span>
                  <span className="cat-count">{counts[key]}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="sidebar-footer">
            <button className="btn-new" onClick={() => setModal("new")}>
              <span className="btn-new-plus">＋</span>
              <span className="btn-new-label">New Note</span>
            </button>
          </div>
        </aside>

        {/* ── Main Content ── */}
        <main className="main">
          <header className="topbar">
            <div className="topbar-left">
              <h1 className="page-title">
                {FILTER_ITEMS.find((f) => f.key === filter)?.label || "Notes"}
              </h1>
              <span className="note-count">
                {filtered.length} note{filtered.length !== 1 ? "s" : ""}
              </span>
            </div>
            <div className="topbar-right">
              <div className="sort-wrap">
                <label>Sort:</label>
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="newest">Newest</option>
                  <option value="oldest">Oldest</option>
                  <option value="a-z">A–Z</option>
                  <option value="z-a">Z–A</option>
                </select>
              </div>
              <button
                className="icon-btn"
                onClick={() => setView((v) => (v === "grid" ? "list" : "grid"))}
                title="Toggle view"
              >
                {view === "grid" ? "⊞" : "☰"}
              </button>
            </div>
          </header>

          <section className={`notes-area${view === "list" ? " list" : ""}`}>
            {filtered.length === 0 ? (
              <div className="empty">
                <div className="empty-icon">✦</div>
                <p className="empty-title">No notes yet</p>
                <p className="empty-sub">Click <strong>New Note</strong> to get started</p>
              </div>
            ) : (
              filtered.map((note, i) => {
                const preview = stripHtml(note.content).slice(0, 120);
                return (
                  <div
                    key={note.id}
                    className="note-card"
                    style={{ "--accent-line": note.color, animationDelay: `${i * 0.04}s` }}
                    onClick={() => setModal(note.id)}
                  >
                    <div className="card-head">
                      <div className="card-title">{note.title || "Untitled"}</div>
                      <div className="card-actions">
                        <button
                          className={`card-act-btn star${note.starred ? " on" : ""}`}
                          onClick={(e) => toggleStar(note.id, e)}
                          title="Star"
                        >
                          {note.starred ? "⭐" : "☆"}
                        </button>
                        <button
                          className="card-act-btn"
                          onClick={(e) => deleteNote(note.id, e)}
                          title="Delete"
                        >
                          🗑
                        </button>
                      </div>
                    </div>
                    {preview && <div className="card-preview">{preview}</div>}
                    <div className="card-foot">
                      <span className="card-tag">{note.category}</span>
                      <span className="card-date">{formatDate(note.updatedAt)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </section>
        </main>
      </div>

      {/* Modal */}
      {modal && (
        <NoteModal
          note={editingNote}
          onSave={saveNote}
          onClose={handleClose}
        />
      )}

      {/* Toast */}
      <div className={`toast${toast.visible ? " show" : ""}`}>{toast.msg}</div>
    </>
  );
}
