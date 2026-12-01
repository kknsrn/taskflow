# ✅ TaskFlow

A MERN Kanban project-management app with drag-and-drop tasks, team boards, comments and an activity feed.

![CI](https://github.com/kknsrn/taskflow/actions/workflows/ci.yml/badge.svg)

**🔗 Live demo:** https://taskflow-v81f.onrender.com  
**📦 Repo:** https://github.com/kknsrn/taskflow

> Hosted on a free tier — the first request after a while can take ~30–50 s while the server wakes up.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Board owner | `demo@taskflow.dev` | `demo1234` |
| Teammate | `divya@taskflow.dev` | `demo1234` |

## Features

- Create **boards** and invite teammates by email (owner-only member management)
- **Drag-and-drop Kanban** (native HTML5 DnD) across To Do / In Progress / Review / Done
- **Fractional ordering** — moving a card updates only that card; **optimistic UI** with automatic rollback on failure
- Tasks with **priority, assignee, due date (overdue highlighting), labels and description**
- **Comments** on tasks and a board **activity feed**
- Filter the board by search text, assignee ("assigned to me", unassigned) and priority
- Board progress overview (tasks done / total) via aggregation; removing a member unassigns their tasks
- JWT authentication, bcrypt password hashing, request validation with **Zod**, centralised error handling
- Security middleware: Helmet, rate limiting, CORS; production build served by Express as a single service

## Tech stack

- **Frontend:** React 18, TypeScript, Redux Toolkit + RTK Query, React Router, Vite
- **Backend:** Node.js, Express, MongoDB, Mongoose, JWT, Zod
- **Testing:** Jest + Supertest + mongodb-memory-server (API), Vitest (frontend logic)
- **DevOps:** GitHub Actions CI, Render (app) + MongoDB Atlas (database)

## Architecture

```
client/  React + TS (Vite)        server/  Express REST API
  src/app       store, RTK Query    src/models       Mongoose schemas
  src/features  feature slices/APIs  src/controllers  business logic
  src/pages     route components     src/routes       routers + auth/role guards
  src/components shared UI           src/middleware   auth, validation, errors
                                     tests/           Jest + Supertest
```

In production, `npm run build` builds the React app and Express serves `client/dist` alongside the `/api` routes, so the whole app deploys as one web service.

## API

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Log in, returns JWT |
| GET | `/api/auth/me` | Current user |
| GET/POST | `/api/boards` | My boards with progress / create board |
| GET/PUT/DELETE | `/api/boards/:id` | Board with tasks / update / delete (owner) |
| POST | `/api/boards/:id/members` | Invite member by email (owner) |
| DELETE | `/api/boards/:id/members/:userId` | Remove member (owner) |
| GET | `/api/boards/:id/activity` | Activity feed |
| POST | `/api/boards/:boardId/tasks` | Create task |
| PUT/DELETE | `/api/tasks/:id` | Update / delete task |
| PATCH | `/api/tasks/:id/move` | Move task `{status, order}` |
| GET/POST | `/api/tasks/:id/comments` | List / add comments |

## Run locally

Requires Node.js 20+ and a MongoDB connection string (local MongoDB or a free Atlas cluster).

```bash
git clone https://github.com/kknsrn/taskflow.git
cd taskflow
npm run install:all
cp server/.env.example server/.env   # set MONGO_URI and JWT_SECRET

npm run dev:server   # API on http://localhost:5000
npm run dev:client   # React on http://localhost:5173 (proxies /api)
```

Demo data is seeded automatically on first start.

## Tests

```bash
npm test            # server (Jest + Supertest, in-memory MongoDB) and client (Vitest)
```

## Deploy (Render + MongoDB Atlas)

1. Create a free MongoDB Atlas cluster, a database user, and allow access from `0.0.0.0/0`.
2. On Render create an Environment Group named `mern-db` with your `MONGO_URI`.
3. Choose **New → Blueprint** and pick this repo (`render.yaml` is included) (`JWT_SECRET` is generated automatically).

## Author

**Saran B** — Full Stack Developer (MERN) · [GitHub](https://github.com/kknsrn)
