import request from 'supertest';
import { setupDB, clearDB, teardownDB } from './setup.js';

let app;

beforeAll(async () => {
  await setupDB();
  app = (await import('../src/app.js')).default;
});
afterEach(clearDB);
afterAll(teardownDB);

async function register(name) {
  const res = await request(app).post('/api/auth/register').send({ name, email: `${name}@x.com`, password: 'secret123' });
  return { token: res.body.token, id: res.body.user._id, auth: { Authorization: `Bearer ${res.body.token}` } };
}

async function boardFor(user) {
  const res = await request(app).post('/api/boards').set(user.auth).send({ name: 'Sprint 1' });
  return res.body;
}

describe('Boards', () => {
  it('lists only boards the user belongs to, with task counts', async () => {
    const a = await register('alice');
    const b = await register('bobby');
    const board = await boardFor(a);
    await request(app).post(`/api/boards/${board._id}/tasks`).set(a.auth).send({ title: 'T1' });
    await request(app).post(`/api/boards/${board._id}/tasks`).set(a.auth).send({ title: 'T2', status: 'done' });
    const mine = await request(app).get('/api/boards').set(a.auth);
    expect(mine.body[0]).toMatchObject({ taskCount: 2, doneCount: 1 });
    const theirs = await request(app).get('/api/boards').set(b.auth);
    expect(theirs.body).toHaveLength(0);
    expect((await request(app).get(`/api/boards/${board._id}`).set(b.auth)).status).toBe(404);
  });

  it('owner can invite members by email; members cannot invite', async () => {
    const a = await register('alice');
    const b = await register('bobby');
    const c = await register('carol');
    const board = await boardFor(a);
    const res = await request(app).post(`/api/boards/${board._id}/members`).set(a.auth).send({ email: 'bobby@x.com' });
    expect(res.body.members).toHaveLength(2);
    const dup = await request(app).post(`/api/boards/${board._id}/members`).set(a.auth).send({ email: 'bobby@x.com' });
    expect(dup.status).toBe(409);
    const byMember = await request(app).post(`/api/boards/${board._id}/members`).set(b.auth).send({ email: 'carol@x.com' });
    expect(byMember.status).toBe(403);
    expect(c.id).toBeDefined();
  });

  it('removing a member unassigns their tasks', async () => {
    const a = await register('alice');
    const b = await register('bobby');
    const board = await boardFor(a);
    await request(app).post(`/api/boards/${board._id}/members`).set(a.auth).send({ email: 'bobby@x.com' });
    const { body: task } = await request(app).post(`/api/boards/${board._id}/tasks`).set(a.auth).send({ title: 'T', assignee: b.id });
    expect(task.assignee.name).toBe('bobby');
    await request(app).delete(`/api/boards/${board._id}/members/${b.id}`).set(a.auth);
    const { body } = await request(app).get(`/api/boards/${board._id}`).set(a.auth);
    expect(body.tasks[0].assignee).toBeNull();
  });
});

describe('Tasks', () => {
  it('appends new tasks to the bottom of their column', async () => {
    const a = await register('alice');
    const board = await boardFor(a);
    const t1 = await request(app).post(`/api/boards/${board._id}/tasks`).set(a.auth).send({ title: 'First' });
    const t2 = await request(app).post(`/api/boards/${board._id}/tasks`).set(a.auth).send({ title: 'Second' });
    expect(t2.body.order).toBeGreaterThan(t1.body.order);
  });

  it('rejects assignees who are not board members', async () => {
    const a = await register('alice');
    const outsider = await register('eve');
    const board = await boardFor(a);
    const res = await request(app).post(`/api/boards/${board._id}/tasks`).set(a.auth).send({ title: 'T', assignee: outsider.id });
    expect(res.status).toBe(400);
  });

  it('moves a task between columns and logs activity', async () => {
    const a = await register('alice');
    const board = await boardFor(a);
    const { body: task } = await request(app).post(`/api/boards/${board._id}/tasks`).set(a.auth).send({ title: 'Ship it' });
    const moved = await request(app).patch(`/api/tasks/${task._id}/move`).set(a.auth).send({ status: 'done', order: 500 });
    expect(moved.body).toMatchObject({ status: 'done', order: 500 });
    const act = await request(app).get(`/api/boards/${board._id}/activity`).set(a.auth);
    expect(act.body[0].message).toBe('moved "Ship it" to Done');
  });

  it('adds comments and increments the counter', async () => {
    const a = await register('alice');
    const board = await boardFor(a);
    const { body: task } = await request(app).post(`/api/boards/${board._id}/tasks`).set(a.auth).send({ title: 'Review' });
    await request(app).post(`/api/tasks/${task._id}/comments`).set(a.auth).send({ text: 'Looks good!' });
    const comments = await request(app).get(`/api/tasks/${task._id}/comments`).set(a.auth);
    expect(comments.body[0].author.name).toBe('alice');
    const { body } = await request(app).get(`/api/boards/${board._id}`).set(a.auth);
    expect(body.tasks[0].commentCount).toBe(1);
  });
});
