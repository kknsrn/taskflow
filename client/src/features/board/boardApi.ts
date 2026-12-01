import { api } from '../../app/api';
import type { Activity, Board, Comment, Status, Task, TaskInput } from './types';

export const boardApi = api.injectEndpoints({
  endpoints: (b) => ({
    boards: b.query<Board[], void>({ query: () => '/boards', providesTags: ['Boards'] }),
    board: b.query<{ board: Board; tasks: Task[] }, string>({
      query: (id) => `/boards/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Board', id }],
    }),
    createBoard: b.mutation<Board, { name: string; description: string; color: string }>({
      query: (body) => ({ url: '/boards', method: 'POST', body }),
      invalidatesTags: ['Boards'],
    }),
    deleteBoard: b.mutation<void, string>({
      query: (id) => ({ url: `/boards/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Boards'],
    }),
    addMember: b.mutation<Board, { boardId: string; email: string }>({
      query: ({ boardId, email }) => ({ url: `/boards/${boardId}/members`, method: 'POST', body: { email } }),
      invalidatesTags: (_r, _e, { boardId }) => [{ type: 'Board', id: boardId }, 'Boards', 'Activity'],
    }),
    removeMember: b.mutation<Board, { boardId: string; userId: string }>({
      query: ({ boardId, userId }) => ({ url: `/boards/${boardId}/members/${userId}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, { boardId }) => [{ type: 'Board', id: boardId }, 'Boards'],
    }),
    activity: b.query<Activity[], string>({ query: (id) => `/boards/${id}/activity`, providesTags: ['Activity'] }),
    createTask: b.mutation<Task, { boardId: string; body: TaskInput & { title: string } }>({
      query: ({ boardId, body }) => ({ url: `/boards/${boardId}/tasks`, method: 'POST', body }),
      invalidatesTags: (_r, _e, { boardId }) => [{ type: 'Board', id: boardId }, 'Boards', 'Activity'],
    }),
    updateTask: b.mutation<Task, { id: string; boardId: string; body: TaskInput }>({
      query: ({ id, body }) => ({ url: `/tasks/${id}`, method: 'PUT', body }),
      invalidatesTags: (_r, _e, { boardId }) => [{ type: 'Board', id: boardId }, 'Boards', 'Activity'],
    }),
    deleteTask: b.mutation<void, { id: string; boardId: string }>({
      query: ({ id }) => ({ url: `/tasks/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, { boardId }) => [{ type: 'Board', id: boardId }, 'Boards', 'Activity'],
    }),
    // Optimistic update: the card jumps immediately; rolled back if the server rejects it
    moveTask: b.mutation<Task, { id: string; boardId: string; status: Status; order: number }>({
      query: ({ id, status, order }) => ({ url: `/tasks/${id}/move`, method: 'PATCH', body: { status, order } }),
      async onQueryStarted({ id, boardId, status, order }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          boardApi.util.updateQueryData('board', boardId, (draft) => {
            const t = draft.tasks.find((x) => x._id === id);
            if (t) {
              t.status = status;
              t.order = order;
            }
          })
        );
        try {
          await queryFulfilled;
          dispatch(boardApi.util.invalidateTags(['Activity', 'Boards']));
        } catch {
          patch.undo();
        }
      },
    }),
    comments: b.query<Comment[], string>({ query: (taskId) => `/tasks/${taskId}/comments`, providesTags: ['Comment'] }),
    addComment: b.mutation<Comment, { taskId: string; boardId: string; text: string }>({
      query: ({ taskId, text }) => ({ url: `/tasks/${taskId}/comments`, method: 'POST', body: { text } }),
      invalidatesTags: (_r, _e, { boardId }) => ['Comment', { type: 'Board', id: boardId }, 'Activity'],
    }),
  }),
});

export const {
  useBoardsQuery,
  useBoardQuery,
  useCreateBoardMutation,
  useDeleteBoardMutation,
  useAddMemberMutation,
  useRemoveMemberMutation,
  useActivityQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
  useMoveTaskMutation,
  useCommentsQuery,
  useAddCommentMutation,
} = boardApi;
