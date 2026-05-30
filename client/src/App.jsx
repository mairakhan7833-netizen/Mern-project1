import { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

// ── Constants ────────────────────────────────────────────
const QUOTES = [
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "Focus is the art of knowing what to ignore.", author: "James Clear" },
  { text: "Do the hard thing first. The rest follows.", author: "Unknown" },
  { text: "Clarity is the antidote to anxiety.", author: "Naval Ravikant" },
  { text: "Small things done consistently create remarkable results.", author: "Unknown" },
  { text: "A year from now you'll wish you had started today.", author: "Karen Lamb" },
  { text: "Simplicity is the ultimate sophistication.", author: "Leonardo da Vinci" },
];

const DAYS        = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const MONTHS      = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const SHORT_MONTHS= ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const PRIORITIES = [
  { value: "high",   label: "High",   color: "#C96A4B" },
  { value: "medium", label: "Medium", color: "#D4943A" },
  { value: "low",    label: "Low",    color: "#A8B6A0" },
];

const CATEGORIES = ["Work","Personal","Health","Learning","Creative","Other"];
const FILTERS    = ["All","Active","Completed"];

// ── Helpers ──────────────────────────────────────────────
function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function formatDueDate(dateStr) {
  if (!dateStr) return null;
  const due   = new Date(dateStr + "T00:00:00");
  const today = new Date(); today.setHours(0,0,0,0);
  const diff  = Math.round((due - today) / 86400000);
  if (diff === 0) return { label: "Today",    overdue: false, soon: true  };
  if (diff === 1) return { label: "Tomorrow", overdue: false, soon: true  };
  if (diff <  0) return { label: `${SHORT_MONTHS[due.getMonth()]} ${due.getDate()}`, overdue: true,  soon: false };
  return              { label: `${SHORT_MONTHS[due.getMonth()]} ${due.getDate()}`, overdue: false, soon: false };
}

function getPriorityMeta(val) {
  return PRIORITIES.find(p => p.value === val) || PRIORITIES[1];
}

// ── LocalStorage ─────────────────────────────────────────
const LS_TASKS = "taskfolio_tasks";
const LS_DONE  = "taskfolio_done";
const LS_THEME = "taskfolio_theme";
const LS_META  = "taskfolio_meta";

// ── PriorityDot ───────────────────────────────────────────
function PriorityDot({ priority, size = 8 }) {
  const meta = getPriorityMeta(priority);
  return (
    <span
      className="priority-dot"
      style={{ background: meta.color, width: size, height: size }}
      title={meta.label + " priority"}
    />
  );
}

// ── DueBadge ─────────────────────────────────────────────
function DueBadge({ dateStr }) {
  const info = formatDueDate(dateStr);
  if (!info) return null;
  return (
    <span className={`due-badge ${info.overdue ? "due-overdue" : info.soon ? "due-soon" : ""}`}>
      {info.overdue ? "⚑ " : "◷ "}{info.label}
    </span>
  );
}

// ── CategoryChip ─────────────────────────────────────────
function CategoryChip({ category }) {
  if (!category) return null;
  return <span className="category-chip">{category}</span>;
}

// ── TaskDescription ───────────────────────────────────────
function TaskDescription({ description }) {
  if (!description) return null;
  return <p className="task-description">{description}</p>;
}

// ── ConfirmModal ─────────────────────────────────────────
function ConfirmModal({ task, onConfirm, onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box confirm-box" onClick={e => e.stopPropagation()}>
        <div className="confirm-icon">⚠</div>
        <div className="confirm-title">Remove task?</div>
        <div className="confirm-body">
          "<em>{task?.text}</em>" will be permanently removed from your workspace.
        </div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Keep it</button>
          <button className="btn btn-danger" onClick={onConfirm}>Remove</button>
        </div>
      </div>
    </div>
  );
}

// ── EditModal ─────────────────────────────────────────────
function EditModal({ todo, onSave, onClose }) {
  const [value,    setValue]    = useState(todo.text);
  const [desc,     setDesc]     = useState(todo.description || "");
  const [priority, setPriority] = useState(todo.priority || "medium");
  const [dueDate,  setDueDate]  = useState(todo.dueDate   || "");
  const [category, setCategory] = useState(todo.category  || "");

  const handleSave = () => {
    if (!value.trim()) return;
    onSave(todo._id, { text: value.trim(), description: desc.trim(), priority, dueDate, category });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box edit-modal-box" onClick={e => e.stopPropagation()}>
        <div className="modal-label">Edit task</div>

        <div className="edit-modal-grid">
          {/* Left column */}
          <div className="edit-col-left">
            <div className="field-group">
              <label className="field-label">Title</label>
              <input
                className="field-input"
                value={value}
                onChange={e => setValue(e.target.value)}
                autoFocus
                onKeyDown={e => { if (e.key === "Enter") handleSave(); }}
                placeholder="Task title…"
              />
            </div>
            <div className="field-group">
              <label className="field-label">Description <span className="field-optional">optional</span></label>
              <textarea
                className="field-input field-textarea"
                value={desc}
                onChange={e => setDesc(e.target.value)}
                placeholder="Add more context…"
                rows={3}
              />
            </div>
          </div>

          {/* Right column */}
          <div className="edit-col-right">
            <div className="field-group">
              <label className="field-label">Priority</label>
              <div className="priority-pills">
                {PRIORITIES.map(p => (
                  <button
                    key={p.value}
                    className={`priority-pill ${priority === p.value ? "active" : ""}`}
                    style={{ "--pc": p.color }}
                    onClick={() => setPriority(p.value)}
                  >
                    <span className="pill-dot" />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field-group">
              <label className="field-label">Due date</label>
              <input
                type="date"
                className="field-input field-date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label">Category</label>
              <div className="cat-pills">
                {CATEGORIES.map(c => (
                  <button
                    key={c}
                    className={`cat-pill ${category === c ? "active" : ""}`}
                    onClick={() => setCategory(category === c ? "" : c)}
                  >{c}</button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>Save changes</button>
        </div>
      </div>
    </div>
  );
}

// ── CelebrationBurst ──────────────────────────────────────
function CelebrationBurst() {
  return (
    <div className="celebration-burst" aria-hidden="true">
      {["✦","◆","●","▲","✦","◆"].map((s, i) => (
        <span
          key={i}
          className="burst-particle"
          style={{ "--delay": `${i * 60}ms`, "--angle": `${i * 60}deg` }}
        >{s}</span>
      ))}
    </div>
  );
}

// ── TaskItem ──────────────────────────────────────────────
function TaskItem({ todo, meta, isCompleted, onToggleComplete, onEdit, onDelete, style }) {
  const [showBurst, setShowBurst] = useState(false);

  const handleComplete = () => {
    if (!isCompleted) { setShowBurst(true); setTimeout(() => setShowBurst(false), 700); }
    onToggleComplete(todo._id);
  };

  return (
    <li className={`task-item ${isCompleted ? "task-done" : ""}`} style={style}>
      {showBurst && <CelebrationBurst />}
      <div className="task-left">
        <button
          className={`check-btn ${isCompleted ? "checked" : ""}`}
          onClick={handleComplete}
          title={isCompleted ? "Mark incomplete" : "Mark complete"}
        >
          {isCompleted ? (
            <svg className="check-svg" viewBox="0 0 14 14" fill="none">
              <path d="M2 7L5.5 10.5L12 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          ) : (
            <span className="check-inner" />
          )}
        </button>

        <div className="task-body">
          <div className="task-top-row">
            <PriorityDot priority={meta?.priority} />
            <span className={`task-text ${isCompleted ? "task-text-done" : ""}`}>{todo.text}</span>
          </div>
          {meta?.description && !isCompleted && (
            <TaskDescription description={meta.description} />
          )}
          <div className="task-meta-row">
            {meta?.category && <CategoryChip category={meta.category} />}
            {meta?.dueDate  && <DueBadge dateStr={meta.dueDate} />}
          </div>
        </div>
      </div>

      <div className="task-actions">
        {!isCompleted && (
          <button className="btn btn-subtle" onClick={() => onEdit(todo)}>Edit</button>
        )}
        <button className="btn btn-ghost-danger" onClick={() => onDelete(todo)}>Remove</button>
      </div>
    </li>
  );
}

// ── CreateTaskPanel ───────────────────────────────────────
function CreateTaskPanel({ onAdd, addPulse }) {
  const [title,    setTitle]    = useState("");
  const [desc,     setDesc]     = useState("");
  const [priority, setPriority] = useState("medium");
  const [dueDate,  setDueDate]  = useState("");
  const [category, setCategory] = useState("");
  const [expanded, setExpanded] = useState(false);

  const handleAdd = () => {
    if (!title.trim()) return;
    onAdd({ title: title.trim(), desc: desc.trim(), priority, dueDate, category });
    setTitle(""); setDesc(""); setPriority("medium"); setDueDate(""); setCategory("");
    setExpanded(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleAdd(); }
  };

  return (
    <div className={`create-panel ${addPulse ? "pulse" : ""} ${expanded ? "expanded" : ""}`}>
      {/* Always-visible title row */}
      <div className="create-title-row">
        <input
          className="create-title-input"
          type="text"
          placeholder="Add a task…"
          value={title}
          onChange={e => { setTitle(e.target.value); if (!expanded && e.target.value) setExpanded(true); }}
          onFocus={() => setExpanded(true)}
          onKeyDown={handleKeyDown}
        />
        {!expanded && (
          <button
            className="btn btn-primary create-add-btn"
            onClick={handleAdd}
            disabled={!title.trim()}
          >
            Add task
          </button>
        )}
      </div>

      {/* Expanded details */}
      {expanded && (
        <>
          <textarea
            className="create-desc-input"
            placeholder="Description (optional)…"
            value={desc}
            onChange={e => setDesc(e.target.value)}
            rows={2}
          />

          <div className="create-options-grid">
            {/* Priority */}
            <div className="field-group">
              <label className="field-label">Priority</label>
              <div className="priority-pills">
                {PRIORITIES.map(p => (
                  <button
                    key={p.value}
                    className={`priority-pill ${priority === p.value ? "active" : ""}`}
                    style={{ "--pc": p.color }}
                    onClick={() => setPriority(p.value)}
                  >
                    <span className="pill-dot" />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Due date */}
            <div className="field-group">
              <label className="field-label">Due date</label>
              <input
                type="date"
                className="field-input field-date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
              />
            </div>

            {/* Category */}
            <div className="field-group create-category-group">
              <label className="field-label">Category</label>
              <div className="cat-pills">
                {CATEGORIES.map(c => (
                  <button
                    key={c}
                    className={`cat-pill ${category === c ? "active" : ""}`}
                    onClick={() => setCategory(category === c ? "" : c)}
                  >{c}</button>
                ))}
              </div>
            </div>
          </div>

          <div className="create-footer-row">
            <button
              className="btn btn-ghost"
              onClick={() => { setExpanded(false); setTitle(""); setDesc(""); setPriority("medium"); setDueDate(""); setCategory(""); }}
            >
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleAdd}
              disabled={!title.trim()}
            >
              Add task
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ── App ───────────────────────────────────────────────────
function App() {
  const [todos,        setTodos]        = useState([]);
  const [taskMeta,     setTaskMeta]     = useState({});
  const [completedIds, setCompletedIds] = useState(new Set());
  const [editingTodo,  setEditingTodo]  = useState(null);
  const [pendingDelete,setPendingDelete]= useState(null);
  const [addPulse,     setAddPulse]     = useState(false);
  const [darkMode,     setDarkMode]     = useState(() => localStorage.getItem(LS_THEME) === "dark");
  const [filter,       setFilter]       = useState("All");
  const [search,       setSearch]       = useState("");
  const [serverDown,   setServerDown]   = useState(false);

  const now     = new Date();
  const dateStr = `${DAYS[now.getDay()]}, ${MONTHS[now.getMonth()]} ${now.getDate()}`;
  const quote   = QUOTES[now.getDay() % QUOTES.length];

  // Theme
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", darkMode ? "dark" : "light");
    localStorage.setItem(LS_THEME, darkMode ? "dark" : "light");
  }, [darkMode]);

  // Persist meta & completed
  useEffect(() => { try { localStorage.setItem(LS_META, JSON.stringify(taskMeta)); } catch(_){} }, [taskMeta]);
  useEffect(() => { try { localStorage.setItem(LS_DONE, JSON.stringify([...completedIds])); } catch(_){} }, [completedIds]);

  // Restore on mount
  useEffect(() => {
    try {
      const m = localStorage.getItem(LS_META); if (m) setTaskMeta(JSON.parse(m));
      const d = localStorage.getItem(LS_DONE); if (d) setCompletedIds(new Set(JSON.parse(d)));
    } catch(_) {}
  }, []);

  // ── API ──────────────────────────────────────────────────

  // Returns the fetched list so callers can act on it synchronously.
  const getTodos = async () => {
    try {
      const result = await axios.get("http://localhost:5000/todos");
      const list = result.data;
      setTodos(list);
      try { localStorage.setItem(LS_TASKS, JSON.stringify(list)); } catch(_) {}
      setServerDown(false);
      return list;
    } catch(_) {
      setServerDown(true);
      try {
        const c = localStorage.getItem(LS_TASKS);
        if (c) { const list = JSON.parse(c); setTodos(list); return list; }
      } catch(__) {}
      return [];
    }
  };

  const addTodo = async ({ title, desc, priority, dueDate, category }) => {
    setAddPulse(true);
    setTimeout(() => setAddPulse(false), 600);

    try {
      const res = await axios.post("http://localhost:5000/add-todo", { text: title });

      // The API may return the new doc directly or nested under .data / .todo
      const newDoc = res.data?.todo ?? res.data;
      const newId  = newDoc?._id ?? newDoc?.id;

      if (newId) {
        // Set meta before fetching the list so the task card renders with all fields immediately.
        setTaskMeta(prev => ({
          ...prev,
          [newId]: { priority, dueDate, category, description: desc },
        }));
        setServerDown(false);
        await getTodos();
      } else {
        // API didn't return an id in the POST response — fetch the list first,
        // then identify the newest task by comparing against current todos.
        setServerDown(false);
        const updatedList = await getTodos();
        const currentIds  = new Set(todos.map(t => t._id ?? t.id));
        const newTask     = updatedList.find(t => !currentIds.has(t._id ?? t.id));
        if (newTask) {
          const foundId = newTask._id ?? newTask.id;
          setTaskMeta(prev => ({
            ...prev,
            [foundId]: { priority, dueDate, category, description: desc },
          }));
        }
      }
    } catch(_) {
      setServerDown(true);
      await getTodos();
    }
  };

  const deleteTodo = async (id) => {
    try { await axios.delete(`http://localhost:5000/delete/${id}`); } catch(_) {}
    setCompletedIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    setTaskMeta(prev => { const n = {...prev}; delete n[id]; return n; });
    setPendingDelete(null);
    getTodos();
  };

  const updateTodo = async (id, updates) => {
    if (!updates.text) return;
    try { await axios.put(`http://localhost:5000/update/${id}`, { text: updates.text }); } catch(_) {}
    setTaskMeta(prev => ({ ...prev, [id]: { priority: updates.priority, dueDate: updates.dueDate, category: updates.category, description: updates.description } }));
    setEditingTodo(null);
    getTodos();
  };

  const toggleComplete = (id) => {
    setCompletedIds(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };

  useEffect(() => { getTodos(); }, []);

  // ── Derived ──────────────────────────────────────────────
  const activeTodos    = todos.filter(t => !completedIds.has(t._id));
  const doneTodos      = todos.filter(t =>  completedIds.has(t._id));
  const totalCount     = todos.length;
  const completedCount = doneTodos.length;
  const remaining      = activeTodos.length;
  const progress       = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const filterTodos = (list) => {
    let out = list;
    if (filter === "Active")    out = out.filter(t => !completedIds.has(t._id));
    if (filter === "Completed") out = out.filter(t =>  completedIds.has(t._id));
    if (search.trim()) { const q = search.toLowerCase(); out = out.filter(t => t.text.toLowerCase().includes(q)); }
    return out;
  };

  const visibleTodos  = filterTodos(filter === "Completed" ? doneTodos : filter === "Active" ? activeTodos : todos);
  const visibleActive = visibleTodos.filter(t => !completedIds.has(t._id));
  const visibleDone   = visibleTodos.filter(t =>  completedIds.has(t._id));
  const allEmpty      = todos.length === 0 && !search;

  return (
    <div className="workspace">
      <div className="sidebar-strip" />

      <div className="content">

        {/* ── Header ─────────────────────────────────── */}
        <header className="header">
          <div className="header-top">
            <div className="date-chip">{dateStr}</div>
            <button
              className="theme-toggle"
              onClick={() => setDarkMode(d => !d)}
              title="Toggle theme"
              aria-label="Toggle dark mode"
            >
              {darkMode ? "☀" : "◐"}
            </button>
          </div>
          <div className="greeting">{getGreeting()}<span className="comma">,</span></div>
          <div className="header-sub">Here's what needs your attention today.</div>

          {totalCount > 0 && (
            <div className="stats-row">
              <div className="stat">
                <span className="stat-num">{totalCount}</span>
                <span className="stat-label">Total</span>
              </div>
              <div className="stat-div" />
              <div className="stat">
                <span className="stat-num" style={{color:"var(--terracotta)"}}>{remaining}</span>
                <span className="stat-label">Remaining</span>
              </div>
              <div className="stat-div" />
              <div className="stat">
                <span className="stat-num" style={{color:"var(--sage)"}}>{completedCount}</span>
                <span className="stat-label">Done</span>
              </div>
            </div>
          )}

          {totalCount > 0 && (
            <div className="momentum-wrap">
              <div className="momentum-label">
                <span>Today's Momentum</span>
                <span>{progress}%</span>
              </div>
              <div className="momentum-track">
                <div className="momentum-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
        </header>

        {serverDown && (
          <div className="server-notice">
            ◎ Server offline — showing cached tasks. Changes will sync when reconnected.
          </div>
        )}

        {/* ── Quote ──────────────────────────────────── */}
        <div className="quote-strip">
          <span className="quote-mark">"</span>
          <span className="quote-text">{quote.text}</span>
          <span className="quote-author">— {quote.author}</span>
        </div>

        {/* ── Create Task Panel ───────────────────────── */}
        <div className="input-zone">
          <div className="input-label">+ New task</div>
          <CreateTaskPanel onAdd={addTodo} addPulse={addPulse} />
        </div>

        {/* ── Search + Filter ─────────────────────────── */}
        <div className="controls-row">
          <div className="search-wrap">
            <span className="search-icon">⌕</span>
            <input
              type="text"
              className="search-input"
              placeholder="Search tasks…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && <button className="search-clear" onClick={() => setSearch("")}>×</button>}
          </div>
          <div className="filter-tabs">
            {FILTERS.map(f => (
              <button
                key={f}
                className={`filter-tab ${filter === f ? "active" : ""}`}
                onClick={() => setFilter(f)}
              >{f}</button>
            ))}
          </div>
        </div>

        {/* ── Active tasks ────────────────────────────── */}
        <section className="task-section">
          <div className="section-header">
            <div className="section-title">Tasks</div>
            {visibleActive.length > 0 && (
              <div className="task-count">{visibleActive.length} item{visibleActive.length !== 1 ? "s" : ""}</div>
            )}
          </div>

          {allEmpty ? (
            <div className="empty-state">
              <div className="empty-icon">◎</div>
              <div className="empty-title">Your canvas is clear.</div>
              <div className="empty-sub">Add your first task above and make today count.</div>
            </div>
          ) : visibleActive.length === 0 && filter !== "Completed" ? (
            <div className="empty-state empty-state-small">
              <span className="empty-icon-small">✦</span>
              <span className="empty-title-small">
                {search ? "No tasks match your search." : "All caught up — great work."}
              </span>
            </div>
          ) : (
            <ul className="task-list">
              {visibleActive.map((todo, i) => (
                <TaskItem
                  key={todo._id}
                  todo={todo}
                  meta={taskMeta[todo._id]}
                  isCompleted={false}
                  onToggleComplete={toggleComplete}
                  onEdit={setEditingTodo}
                  onDelete={t => setPendingDelete(t)}
                  style={{ "--i": i }}
                />
              ))}
            </ul>
          )}
        </section>

        {/* ── Completed section ───────────────────────── */}
        {(filter === "All" || filter === "Completed") && visibleDone.length > 0 && (
          <section className="task-section completed-section">
            <div className="section-header">
              <div className="section-title section-title-done">Completed</div>
              <div className="task-count">{visibleDone.length} done</div>
            </div>
            <ul className="task-list">
              {visibleDone.map((todo, i) => (
                <TaskItem
                  key={todo._id}
                  todo={todo}
                  meta={taskMeta[todo._id]}
                  isCompleted={true}
                  onToggleComplete={toggleComplete}
                  onEdit={setEditingTodo}
                  onDelete={t => setPendingDelete(t)}
                  style={{ "--i": i }}
                />
              ))}
            </ul>
          </section>
        )}

        <footer className="footer">
          <span className="footer-brand">TaskFolio</span>
          <span className="footer-dot">·</span>
          <span className="footer-note">Designed with intention</span>
        </footer>
      </div>

      {pendingDelete && (
        <ConfirmModal
          task={pendingDelete}
          onConfirm={() => deleteTodo(pendingDelete._id)}
          onClose={() => setPendingDelete(null)}
        />
      )}
      {editingTodo && (
        <EditModal
          todo={{ ...editingTodo, ...(taskMeta[editingTodo._id] || {}) }}
          onSave={updateTodo}
          onClose={() => setEditingTodo(null)}
        />
      )}
    </div>
  );
}

export default App;