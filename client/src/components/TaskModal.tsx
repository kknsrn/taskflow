import { useState, type FormEvent } from 'react';
import {
  useAddCommentMutation,
  useCommentsQuery,
  useCreateTaskMutation,
  useDeleteTaskMutation,
  useUpdateTaskMutation,
} from '../features/board/boardApi';
import { COLUMNS, type Member, type Priority, type Status, type Task } from '../features/board/types';
import { errorMessage } from '../app/api';
import Avatar from './Avatar';

interface Props {
  boardId: string;
  members: Member[];
  task?: Task;
  defaultStatus?: Status;
  onClose: () => void;
}

export default function TaskModal({ boardId, members, task, defaultStatus = 'todo', onClose }: Props) {
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    status: task?.status || defaultStatus,
    priority: task?.priority || ('medium' as Priority),
    assignee: task?.assignee?._id || '',
    dueDate: task?.dueDate?.slice(0, 10) || '',
    labels: task?.labels.join(', ') || '',
  });
  const [error, setError] = useState('');
  const [create, createState] = useCreateTaskMutation();
  const [update, updateState] = useUpdateTaskMutation();
  const [remove] = useDeleteTaskMutation();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const body = {
      title: form.title,
      description: form.description,
      status: form.status,
      priority: form.priority,
      assignee: form.assignee || null,
      dueDate: form.dueDate || null,
      labels: form.labels.split(',').map((l) => l.trim()).filter(Boolean),
    };
    try {
      if (task) await update({ id: task._id, boardId, body }).unwrap();
      else await create({ boardId, body }).unwrap();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function onDelete() {
    if (!task || !confirm('Delete this task?')) return;
    await remove({ id: task._id, boardId });
    onClose();
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal wide" onClick={(e) => e.stopPropagation()}>
        <form className="task-form" onSubmit={submit}>
          <input className="title-input" placeholder="Task title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required autoFocus={!task} />
          <div className="task-meta">
            <label>
              Status
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Status })}>
                {COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </label>
            <label>
              Priority
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>
            <label>
              Assignee
              <select value={form.assignee} onChange={(e) => setForm({ ...form, assignee: e.target.value })}>
                <option value="">Unassigned</option>
                {members.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
              </select>
            </label>
            <label>
              Due date
              <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </label>
          </div>
          <label>Labels (comma separated)<input value={form.labels} onChange={(e) => setForm({ ...form, labels: e.target.value })} placeholder="frontend, bug" /></label>
          <label>Description<textarea rows={5} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Add more detail…" /></label>
          {error && <p className="error">{error}</p>}
          <div className="row between">
            <div className="row">
              <button className="btn primary" disabled={createState.isLoading || updateState.isLoading}>{task ? 'Save' : 'Create task'}</button>
              <button type="button" className="btn" onClick={onClose}>Cancel</button>
            </div>
            {task && <button type="button" className="btn danger" onClick={onDelete}>Delete</button>}
          </div>
        </form>
        {task && <Comments taskId={task._id} boardId={boardId} />}
      </div>
    </div>
  );
}

function Comments({ taskId, boardId }: { taskId: string; boardId: string }) {
  const { data: comments = [] } = useCommentsQuery(taskId);
  const [add, { isLoading }] = useAddCommentMutation();
  const [text, setText] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    await add({ taskId, boardId, text }).unwrap();
    setText('');
  }

  return (
    <section className="comments">
      <h3>Comments</h3>
      {comments.length === 0 && <p className="muted small">No comments yet.</p>}
      {comments.map((c) => (
        <div key={c._id} className="comment">
          <Avatar id={c.author._id} name={c.author.name} size={28} />
          <div>
            <div className="small"><strong>{c.author.name}</strong> <span className="muted">· {new Date(c.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></div>
            <p>{c.text}</p>
          </div>
        </div>
      ))}
      <form className="row" onSubmit={submit}>
        <input className="grow" placeholder="Write a comment…" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn" disabled={isLoading || !text.trim()}>Post</button>
      </form>
    </section>
  );
}
