import { Router } from 'express';
import * as b from '../controllers/board.controller.js';
import * as t from '../controllers/task.controller.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

export const boardRouter = Router();
boardRouter.use(protect);
boardRouter.get('/', b.myBoards);
boardRouter.post('/', validate(b.boardSchema), b.createBoard);
boardRouter.get('/:id', b.getBoard);
boardRouter.put('/:id', validate(b.boardSchema), b.updateBoard);
boardRouter.delete('/:id', b.deleteBoard);
boardRouter.get('/:id/activity', b.activity);
boardRouter.post('/:id/members', validate(b.memberSchema), b.addMember);
boardRouter.delete('/:id/members/:userId', b.removeMember);
boardRouter.post('/:boardId/tasks', validate(t.createTaskSchema), t.createTask);

export const taskRouter = Router();
taskRouter.use(protect);
taskRouter.put('/:id', validate(t.updateTaskSchema), t.updateTask);
taskRouter.patch('/:id/move', validate(t.moveSchema), t.moveTask);
taskRouter.delete('/:id', t.deleteTask);
taskRouter.get('/:id/comments', t.listComments);
taskRouter.post('/:id/comments', validate(t.commentSchema), t.addComment);
