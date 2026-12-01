import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useBoardsQuery, useCreateBoardMutation } from '../features/board/boardApi';
import { errorMessage } from '../app/api';
import Avatar from '../components/Avatar';

const COLORS = ['#7c3aed', '#2563eb', '#16a34a', '#ea580c', '#db2777', '#0891b2'];

export default function BoardsPage() {
  const { data: boards = [], isLoading } = useBoardsQuery();
  const [create, { isLoading: creating }] = useCreateBoardMutation();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', color: COLORS[0] });
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await create(form).unwrap();
      setForm({ name: '', description: '', color: COLORS[0] });
      setOpen(false);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="container">
      <div className="page-head">
        <h1>Your boards</h1>
        <button className="btn primary" onClick={() => setOpen(true)}>+ New board</button>
      </div>
      {isLoading && <p className="muted">Loading…</p>}
      {!isLoading && boards.length === 0 && <div className="card empty">No boards yet — create one to start organising work.</div>}
      <div className="grid">
        {boards.map((b) => {
          const pct = b.taskCount ? Math.round(((b.doneCount || 0) / b.taskCount) * 100) : 0;
          return (
            <Link key={b._id} to={`/boards/${b._id}`} className="card board-card" style={{ borderTop: `4px solid ${b.color}` }}>
              <h3>{b.name}</h3>
              <p className="muted small clamp">{b.description || 'No description'}</p>
              <div className="progress"><div style={{ width: `${pct}%`, background: b.color }} /></div>
              <div className="row between small">
                <span className="muted">{b.doneCount}/{b.taskCount} done</span>
                <span className="avatars">{b.members.slice(0, 4).map((m) => <Avatar key={m._id} id={m._id} name={m.name} size={24} />)}</span>
              </div>
            </Link>
          );
        })}
      </div>

      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <form className="card modal stack" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
            <h2>Create board</h2>
            <label>Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} autoFocus /></label>
            <label>Description<textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
            <div className="row">
              {COLORS.map((c) => (
                <button type="button" key={c} aria-label={`Color ${c}`} className={`swatch ${form.color === c ? 'active' : ''}`} style={{ background: c }} onClick={() => setForm({ ...form, color: c })} />
              ))}
            </div>
            {error && <p className="error">{error}</p>}
            <div className="row">
              <button className="btn primary" disabled={creating}>Create</button>
              <button type="button" className="btn" onClick={() => setOpen(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
