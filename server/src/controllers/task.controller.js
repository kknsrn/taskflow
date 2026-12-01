import { z } from 'zod';
import mongoose from 'mongoose';
import Task, { STATUSES } from '../models/Task.js';
import Comment from '../models/Comment.js';
import { ApiError, asyncHandler } from '../middleware/error.js';
import { loadBoard, log } from './board.controller.js';

const objectId = z.string().refine((v) => mongoose.isValidObjectId(v), 'Invalid id');

const taskFields = {
  title: z.string().min(1).max(150),
  description: z.string().max(5000).optional(),
  status: z.enum(STATUSES).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  assignee: objectId.nullable().optional(),
  dueDate: z.coerce.date().nullable().optional(),
  labels: z.array(z.string().min(1).max(20)).max(6).optional(),
};

export const createTaskSchema = z.object(taskFields);
export const updateTaskSchema = z.object(taskFields).partial();
export const moveSchema = z.object({ status: z.enum(STATUSES), order: z.number().finite() });
export const commentSchema = z.object({ text: z.string().trim().min(1).max(2000) });

const STATUS_LABEL = { todo: 'To Do', 'in-progress': 'In Progress', review: 'Review', done: 'Done' };

function assertAssignee(board, assignee) {
  if (assignee && !board.isMember(assignee)) throw new ApiError(400, 'Assignee must be a board member');
}

async function loadTask(req) {
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');
  const board = await loadBoard(task.board, req.user);
  return { task, board };
}

export const createTask = asyncHandler(async (req, res) => {
  const board = await loadBoard(req.params.boardId, req.user);
  assertAssignee(board, req.body.assignee);
  const status = req.body.status || 'todo';
  // New cards go to the bottom of their column
  const last = await Task.findOne({ board: board._id, status }).sort({ order: -1 }).select('order');
  const task = await Task.create({ ...req.body, status, board: board._id, createdBy: req.user._id, order: (last?.order ?? 0) + 1000 });
  await log(board._id, req.user._id, `created task "${task.title}"`);
  res.status(201).json(await task.populate('assignee', 'name email'));
});

export const updateTask = asyncHandler(async (req, res) => {
  const { task, board } = await loadTask(req);
  assertAssignee(board, req.body.assignee);
  const prevStatus = task.status;
  Object.assign(task, req.body);
  await task.save();
  if (req.body.status && req.body.status !== prevStatus) {
    await log(board._id, req.user._id, `moved "${task.title}" to ${STATUS_LABEL[task.status]}`);
  }
  res.json(await task.populate('assignee', 'name email'));
});

export const moveTask = asyncHandler(async (req, res) => {
  const { task, board } = await loadTask(req);
  const prevStatus = task.status;
  task.status = req.body.status;
  task.order = req.body.order;
  await task.save();
  if (prevStatus !== task.status) await log(board._id, req.user._id, `moved "${task.title}" to ${STATUS_LABEL[task.status]}`);
  res.json(await task.populate('assignee', 'name email'));
});

export const deleteTask = asyncHandler(async (req, res) => {
  const { task, board } = await loadTask(req);
  await Comment.deleteMany({ task: task._id });
  await task.deleteOne();
  await log(board._id, req.user._id, `deleted task "${task.title}"`);
  res.json({ message: 'Task deleted' });
});

export const listComments = asyncHandler(async (req, res) => {
  const { task } = await loadTask(req);
  res.json(await Comment.find({ task: task._id }).populate('author', 'name').sort({ createdAt: 1 }));
});

export const addComment = asyncHandler(async (req, res) => {
  const { task, board } = await loadTask(req);
  const comment = await Comment.create({ task: task._id, author: req.user._id, text: req.body.text });
  task.commentCount += 1;
  await task.save();
  await log(board._id, req.user._id, `commented on "${task.title}"`);
  res.status(201).json(await comment.populate('author', 'name'));
});
