import type { DragEvent } from 'react';
import { isOverdue, type Task } from '../features/board/types';
import Avatar from './Avatar';

export default function TaskCard({
  task,
  onOpen,
  onDragStart,
  dragging,
}: {
  task: Task;
  onOpen: () => void;
  onDragStart: (e: DragEvent) => void;
  dragging: boolean;
}) {
  const overdue = isOverdue(task);
  return (
    <div
      className={`task-card ${dragging ? 'dragging' : ''}`}
      draggable
      onDragStart={onDragStart}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onOpen()}
      data-testid="task-card"
    >
      <div className="row labels">
        <span className={`prio ${task.priority}`}>{task.priority}</span>
        {task.labels.map((l) => <span key={l} className="label">{l}</span>)}
      </div>
      <div className="task-title">{task.title}</div>
      <div className="row between small">
        <span className="row muted">
          {task.dueDate && (
            <span className={overdue ? 'overdue' : ''}>📅 {new Date(task.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
          )}
          {task.commentCount > 0 && <span>💬 {task.commentCount}</span>}
        </span>
        {task.assignee && <Avatar id={task.assignee._id} name={task.assignee.name} size={24} />}
      </div>
    </div>
  );
}
