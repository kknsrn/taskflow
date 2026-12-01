import { z } from 'zod';
import Board from '../models/Board.js';
import Task from '../models/Task.js';
import Comment from '../models/Comment.js';
import Activity from '../models/Activity.js';
import User from '../models/User.js';
import { ApiError, asyncHandler } from '../middleware/error.js';

export const boardSchema = z.object({
  name: z.string().min(2).max(80),
  description: z.string().max(500).optional().default(''),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().default('#7c3aed'),
});

export const memberSchema = z.object({ email: z.string().email() });

export const log = (board, user, message) => Activity.create({ board, user, message });

// Loads a board and checks the current user belongs to it. Used by board + task controllers.
export async function loadBoard(boardId, user, { ownerOnly = false } = {}) {
  const board = await Board.findById(boardId);
  if (!board || !board.isMember(user._id)) throw new ApiError(404, 'Board not found');
  if (ownerOnly && !board.owner.equals(user._id)) throw new ApiError(403, 'Only the board owner can do this');
  return board;
}

export const myBoards = asyncHandler(async (req, res) => {
  const boards = await Board.find({ members: req.user._id }).populate('members', 'name email').sort({ updatedAt: -1 }).lean();
  const counts = await Task.aggregate([
    { $match: { board: { $in: boards.map((b) => b._id) } } },
    { $group: { _id: '$board', total: { $sum: 1 }, done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } } } },
  ]);
  const map = Object.fromEntries(counts.map((c) => [c._id.toString(), c]));
  res.json(boards.map((b) => ({ ...b, taskCount: map[b._id]?.total || 0, doneCount: map[b._id]?.done || 0 })));
});

export const createBoard = asyncHandler(async (req, res) => {
  const board = await Board.create({ ...req.body, owner: req.user._id, members: [req.user._id] });
  await log(board._id, req.user._id, `created the board "${board.name}"`);
  res.status(201).json(board);
});

export const getBoard = asyncHandler(async (req, res) => {
  const board = await loadBoard(req.params.id, req.user);
  await board.populate('members', 'name email');
  const tasks = await Task.find({ board: board._id }).populate('assignee', 'name email').sort({ order: 1 });
  res.json({ board, tasks });
});

export const updateBoard = asyncHandler(async (req, res) => {
  const board = await loadBoard(req.params.id, req.user, { ownerOnly: true });
  Object.assign(board, req.body);
  await board.save();
  res.json(board);
});

export const deleteBoard = asyncHandler(async (req, res) => {
  const board = await loadBoard(req.params.id, req.user, { ownerOnly: true });
  const taskIds = await Task.find({ board: board._id }).distinct('_id');
  await Promise.all([
    Comment.deleteMany({ task: { $in: taskIds } }),
    Task.deleteMany({ board: board._id }),
    Activity.deleteMany({ board: board._id }),
  ]);
  await board.deleteOne();
  res.json({ message: 'Board deleted' });
});

export const addMember = asyncHandler(async (req, res) => {
  const board = await loadBoard(req.params.id, req.user, { ownerOnly: true });
  const user = await User.findOne({ email: req.body.email.toLowerCase() });
  if (!user) throw new ApiError(404, 'No TaskFlow user with that email — ask them to sign up first');
  if (board.isMember(user._id)) throw new ApiError(409, `${user.name} is already a member`);
  board.members.push(user._id);
  await board.save();
  await log(board._id, req.user._id, `added ${user.name} to the board`);
  await board.populate('members', 'name email');
  res.json(board);
});

export const removeMember = asyncHandler(async (req, res) => {
  const board = await loadBoard(req.params.id, req.user, { ownerOnly: true });
  if (board.owner.equals(req.params.userId)) throw new ApiError(400, "The owner can't be removed");
  board.members = board.members.filter((m) => !m.equals(req.params.userId));
  await board.save();
  // Unassign their tasks on this board
  await Task.updateMany({ board: board._id, assignee: req.params.userId }, { assignee: null });
  await board.populate('members', 'name email');
  res.json(board);
});

export const activity = asyncHandler(async (req, res) => {
  const board = await loadBoard(req.params.id, req.user);
  res.json(await Activity.find({ board: board._id }).populate('user', 'name').sort({ createdAt: -1 }).limit(30));
});
