import User from '../models/User.js';
import Board from '../models/Board.js';
import Task from '../models/Task.js';
import Activity from '../models/Activity.js';

const day = (n) => new Date(Date.now() + n * 86400000);

// Demo workspace: two users sharing a product board
export async function seed() {
  if (await User.exists({ email: 'demo@taskflow.dev' })) return;
  const [demo, teammate] = await User.create([
    { name: 'Demo User', email: 'demo@taskflow.dev', password: 'demo1234' },
    { name: 'Divya Raman', email: 'divya@taskflow.dev', password: 'demo1234' },
  ]);
  const board = await Board.create({
    name: 'ShopSphere v2 Launch',
    description: 'Sprint board for the next e-commerce release',
    color: '#7c3aed',
    owner: demo._id,
    members: [demo._id, teammate._id],
  });
  const T = (title, status, priority, assignee, due, labels, order, description = '') => ({
    board: board._id, title, status, priority, assignee, dueDate: due, labels, order, description, createdBy: demo._id,
  });
  await Task.create([
    T('Design checkout page in Figma', 'done', 'high', teammate._id, day(-5), ['design'], 1000, 'Mobile-first flow with address autofill.'),
    T('Set up CI with GitHub Actions', 'done', 'medium', demo._id, day(-3), ['devops'], 2000),
    T('Integrate Razorpay payment gateway', 'in-progress', 'urgent', demo._id, day(2), ['backend', 'payments'], 1000, 'Use webhooks to confirm payment and update order status.'),
    T('Product search with filters', 'in-progress', 'high', teammate._id, day(4), ['frontend'], 2000),
    T('Write API tests for orders', 'review', 'medium', demo._id, day(1), ['testing'], 1000),
    T('Order confirmation emails', 'todo', 'medium', null, day(7), ['backend'], 1000),
    T('Wishlist feature', 'todo', 'low', teammate._id, day(10), ['frontend'], 2000),
    T('Performance audit (Lighthouse > 90)', 'todo', 'high', null, day(6), ['frontend', 'perf'], 3000),
  ]);
  await Activity.create({ board: board._id, user: demo._id, message: `created the board "${board.name}"` });
  console.log('Seeded TaskFlow demo data');
}
