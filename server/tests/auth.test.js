import request from 'supertest';
import { setupDB, clearDB, teardownDB } from './setup.js';

let app;

beforeAll(async () => {
  await setupDB();
  app = (await import('../src/app.js')).default;
});
afterEach(clearDB);
afterAll(teardownDB);

describe('Auth API', () => {
  const user = { name: 'Test User', email: 'test@example.com', password: 'secret123' };

  it('registers a user and returns a token', async () => {
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.password).toBeUndefined();
  });

  it('rejects duplicate emails', async () => {
    await request(app).post('/api/auth/register').send(user);
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.status).toBe(409);
  });

  it('logs in and fetches the current user', async () => {
    await request(app).post('/api/auth/register').send(user);
    const login = await request(app).post('/api/auth/login').send({ email: user.email, password: user.password });
    expect(login.status).toBe(200);
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);
    expect(me.body.user.email).toBe(user.email);
  });

  it('rejects wrong passwords', async () => {
    await request(app).post('/api/auth/register').send(user);
    const res = await request(app).post('/api/auth/login').send({ email: user.email, password: 'wrong' });
    expect(res.status).toBe(401);
  });
});
