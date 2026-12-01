import { useState, type FormEvent } from 'react';
import { useAddMemberMutation, useRemoveMemberMutation } from '../features/board/boardApi';
import type { Board } from '../features/board/types';
import { errorMessage } from '../app/api';
import Avatar from './Avatar';

export default function MembersPanel({ board, isOwner, onClose }: { board: Board; isOwner: boolean; onClose: () => void }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [add, { isLoading }] = useAddMemberMutation();
  const [remove] = useRemoveMemberMutation();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await add({ boardId: board._id, email }).unwrap();
      setEmail('');
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal stack" onClick={(e) => e.stopPropagation()}>
        <div className="row between">
          <h2>Members</h2>
          <button className="btn sm" onClick={onClose}>✕</button>
        </div>
        {board.members.map((m) => (
          <div key={m._id} className="row between">
            <span className="row">
              <Avatar id={m._id} name={m.name} size={32} />
              <span>
                <strong>{m.name}</strong> {m._id === board.owner && <span className="badge">Owner</span>}
                <div className="muted small">{m.email}</div>
              </span>
            </span>
            {isOwner && m._id !== board.owner && (
              <button className="btn sm danger" onClick={() => remove({ boardId: board._id, userId: m._id })}>Remove</button>
            )}
          </div>
        ))}
        {isOwner ? (
          <form className="stack" onSubmit={submit}>
            <label>
              Invite by email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="teammate@company.com" required />
            </label>
            {error && <p className="error">{error}</p>}
            <button className="btn primary" disabled={isLoading}>Add member</button>
          </form>
        ) : (
          <p className="muted small">Only the board owner can manage members.</p>
        )}
      </div>
    </div>
  );
}
