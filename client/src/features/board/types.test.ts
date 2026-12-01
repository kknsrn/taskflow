import { isOverdue, orderForIndex } from './types';

describe('orderForIndex', () => {
  const col = [{ order: 1000 }, { order: 2000 }, { order: 3000 }];
  it('places at top, middle and bottom', () => {
    expect(orderForIndex(col, 0)).toBe(0);
    expect(orderForIndex(col, 1)).toBe(1500);
    expect(orderForIndex(col, 3)).toBe(4000);
  });
  it('handles empty columns', () => {
    expect(orderForIndex([], 0)).toBe(1000);
  });
});

describe('isOverdue', () => {
  it('is false for done tasks and tasks without a due date', () => {
    expect(isOverdue({ dueDate: '2000-01-01', status: 'done' })).toBe(false);
    expect(isOverdue({ dueDate: null, status: 'todo' })).toBe(false);
  });
  it('is true for past due dates', () => {
    expect(isOverdue({ dueDate: '2000-01-01', status: 'todo' })).toBe(true);
  });
});
