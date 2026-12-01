export type Status = 'todo' | 'in-progress' | 'review' | 'done';
export type Priority = 'low' | 'medium' | 'high' | 'urgent';

export interface Member {
  _id: string;
  name: string;
  email: string;
}

export interface Board {
  _id: string;
  name: string;
  description: string;
  color: string;
  owner: string;
  members: Member[];
  taskCount?: number;
  doneCount?: number;
}

export interface Task {
  _id: string;
  board: string;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  assignee: Member | null;
  dueDate: string | null;
  labels: string[];
  order: number;
  commentCount: number;
}

export interface TaskInput {
  title?: string;
  description?: string;
  status?: Status;
  priority?: Priority;
  assignee?: string | null;
  dueDate?: string | null;
  labels?: string[];
}

export interface Comment {
  _id: string;
  author: { _id: string; name: string };
  text: string;
  createdAt: string;
}

export interface Activity {
  _id: string;
  user: { name: string };
  message: string;
  createdAt: string;
}

export const COLUMNS: { id: Status; title: string }[] = [
  { id: 'todo', title: 'To Do' },
  { id: 'in-progress', title: 'In Progress' },
  { id: 'review', title: 'Review' },
  { id: 'done', title: 'Done' },
];

/**
 * Fractional ordering: given the ordered column (without the dragged card) and the
 * index where it is dropped, return an order value between its new neighbours.
 */
export function orderForIndex(column: Pick<Task, 'order'>[], index: number): number {
  const before = column[index - 1]?.order;
  const after = column[index]?.order;
  if (before === undefined && after === undefined) return 1000;
  if (before === undefined) return after! - 1000;
  if (after === undefined) return before + 1000;
  return (before + after) / 2;
}

export function isOverdue(t: Pick<Task, 'dueDate' | 'status'>) {
  if (!t.dueDate || t.status === 'done') return false;
  const due = new Date(t.dueDate);
  due.setHours(23, 59, 59, 999);
  return due.getTime() < Date.now();
}
