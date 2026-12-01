import { useMemo, useState, type DragEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAppSelector } from '../app/store';
import { useActivityQuery, useBoardQuery, useDeleteBoardMutation, useMoveTaskMutation } from '../features/board/boardApi';
import { COLUMNS, orderForIndex, type Status, type Task } from '../features/board/types';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import MembersPanel from '../components/MembersPanel';
import Avatar from '../components/Avatar';

export default function BoardPage() {
  const { id = '' } = useParams();
  const me = useAppSelector((s) => s.auth.user!);
  const { data, isLoading, isError } = useBoardQuery(id);
  const { data: activity = [] } = useActivityQuery(id);
  const [moveTask] = useMoveTaskMutation();
  const [deleteBoard] = useDeleteBoardMutation();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [assignee, setAssignee] = useState('');
  const [priority, setPriority] = useState('');
  const [modal, setModal] = useState<{ task?: Task; status?: Status } | null>(null);
  const [showMembers, setShowMembers] = useState(false);
  const [showActivity, setShowActivity] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{ status: Status; index: number } | null>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return (data?.tasks || []).filter(
      (t) =>
        (!q || t.title.toLowerCase().includes(q) || t.labels.some((l) => l.toLowerCase().includes(q))) &&
        (!assignee || (assignee === 'none' ? !t.assignee : t.assignee?._id === assignee)) &&
        (!priority || t.priority === priority)
    );
  }, [data, search, assignee, priority]);

  if (isLoading) return <div className="container muted">Loading board…</div>;
  if (isError || !data) return <div className="container error">Board not found.</div>;
  const { board, tasks } = data;
  const isOwner = board.owner === me._id;
  const filtering = Boolean(search || assignee || priority);

  const columnTasks = (status: Status, list = filtered) =>
    list.filter((t) => t.status === status).sort((a, b) => a.order - b.order);

  // Work out the drop index from the pointer position over the cards in a column
  function onDragOver(e: DragEvent<HTMLDivElement>, status: Status) {
    e.preventDefault();
    const cards = [...e.currentTarget.querySelectorAll<HTMLElement>('[data-testid="task-card"]:not(.dragging)')];
    const index = cards.findIndex((c) => e.clientY < c.getBoundingClientRect().top + c.offsetHeight / 2);
    const next = { status, index: index === -1 ? cards.length : index };
    if (dropTarget?.status !== next.status || dropTarget.index !== next.index) setDropTarget(next);
  }

  function onDrop(e: DragEvent, status: Status) {
    e.preventDefault();
    const taskId = dragId || e.dataTransfer.getData('text/plain');
    setDragId(null);
    setDropTarget(null);
    if (!taskId) return;
    // Order is computed against the full column (not just the filtered view) so filters don't corrupt ordering
    const visible = columnTasks(status).filter((t) => t._id !== taskId);
    const full = columnTasks(status, tasks).filter((t) => t._id !== taskId);
    const index = dropTarget?.status === status ? dropTarget.index : visible.length;
    const anchor = visible[index];
    const fullIndex = anchor ? full.findIndex((t) => t._id === anchor._id) : full.length;
    const order = orderForIndex(full, fullIndex);
    const task = tasks.find((t) => t._id === taskId);
    if (task && (task.status !== status || task.order !== order)) moveTask({ id: taskId, boardId: id, status, order });
  }

  return (
    <div className="board-page">
      <div className="board-head" style={{ borderBottom: `3px solid ${board.color}` }}>
        <div className="row">
          <Link to="/" className="muted">← Boards</Link>
          <h1>{board.name}</h1>
        </div>
        <div className="row">
          <button className="avatars btn-plain" onClick={() => setShowMembers(true)} title="Members">
            {board.members.map((m) => <Avatar key={m._id} id={m._id} name={m.name} size={30} />)}
            <span className="btn sm">👥 Members</span>
          </button>
          <button className="btn sm" onClick={() => setShowActivity((v) => !v)}>🕒 Activity</button>
          {isOwner && (
            <button className="btn sm danger" onClick={async () => { if (confirm('Delete this board and all its tasks?')) { await deleteBoard(id); navigate('/'); } }}>
              Delete board
            </button>
          )}
        </div>
      </div>

      <div className="toolbar">
        <input placeholder="Search tasks or labels…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
          <option value="">All assignees</option>
          <option value={me._id}>Assigned to me</option>
          <option value="none">Unassigned</option>
          {board.members.filter((m) => m._id !== me._id).map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
        </select>
        <select value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="">Any priority</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        {filtering && <button className="btn sm" onClick={() => { setSearch(''); setAssignee(''); setPriority(''); }}>Clear</button>}
      </div>

      <div className="board-body">
        <div className="columns">
          {COLUMNS.map((col) => {
            const list = columnTasks(col.id);
            return (
              <div
                key={col.id}
                className={`column ${dropTarget?.status === col.id ? 'over' : ''}`}
                onDragOver={(e) => onDragOver(e, col.id)}
                onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDropTarget(null); }}
                onDrop={(e) => onDrop(e, col.id)}
                data-column={col.id}
              >
                <div className="column-head">
                  <span className={`dot ${col.id}`} />
                  <strong>{col.title}</strong>
                  <span className="count">{list.length}</span>
                </div>
                <div className="cards">
                  {list.map((t, i) => (
                    <div key={t._id}>
                      {dropTarget?.status === col.id && dropTarget.index === i && dragId !== t._id && <div className="drop-line" />}
                      <TaskCard
                        task={t}
                        dragging={dragId === t._id}
                        onOpen={() => setModal({ task: t })}
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/plain', t._id);
                          e.dataTransfer.effectAllowed = 'move';
                          setDragId(t._id);
                        }}
                      />
                    </div>
                  ))}
                  {dropTarget?.status === col.id && dropTarget.index >= list.filter((t) => t._id !== dragId).length && <div className="drop-line" />}
                </div>
                <button className="add-card" onClick={() => setModal({ status: col.id })}>+ Add task</button>
              </div>
            );
          })}
        </div>
        {showActivity && (
          <aside className="activity card">
            <div className="row between"><h3>Activity</h3><button className="btn sm" onClick={() => setShowActivity(false)}>✕</button></div>
            {activity.map((a) => (
              <div key={a._id} className="activity-item small">
                <strong>{a.user.name}</strong> {a.message}
                <div className="muted">{new Date(a.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
              </div>
            ))}
          </aside>
        )}
      </div>

      {modal && (
        <TaskModal
          boardId={id}
          members={board.members}
          task={modal.task}
          defaultStatus={modal.status}
          onClose={() => setModal(null)}
        />
      )}
      {showMembers && <MembersPanel board={board} isOwner={isOwner} onClose={() => setShowMembers(false)} />}
    </div>
  );
}
