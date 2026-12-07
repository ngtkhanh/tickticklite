import { describe, expect, it } from 'vitest';
import { findDueReminders } from '../reminderScheduler';
import { Task } from '../../types/models';

const makeTask = (overrides: Partial<Task> = {}): Task => ({
  id: 't1',
  title: 'Daily standup',
  notes: '',
  listId: null,
  dueDate: '2026-12-07',
  dueTime: '10:00',
  durationMinutes: 30,
  reminderOffsetMinutes: 15,
  reminderFiredAt: null,
  priority: 'medium',
  recurrence: 'none',
  subtasks: [],
  completed: false,
  completedAt: null,
  createdAt: '2026-12-07T00:00:00.000Z',
  updatedAt: '2026-12-07T00:00:00.000Z',
  ...overrides,
});

describe('findDueReminders', () => {
  it('returns tasks whose reminder trigger time falls within [now - 15m, now]', () => {
    const dueTask = makeTask({ id: 'due', dueTime: '10:00', reminderOffsetMinutes: 15 }); // triggers 09:45
    const futureTask = makeTask({ id: 'future', dueTime: '10:30', reminderOffsetMinutes: 15 }); // triggers 10:15
    const alreadyFired = makeTask({
      id: 'fired',
      dueTime: '10:00',
      reminderOffsetMinutes: 15,
      reminderFiredAt: '2026-12-07T02:45:00.000Z',
    });
    const completedTask = makeTask({
      id: 'done',
      dueTime: '10:00',
      reminderOffsetMinutes: 15,
      completed: true,
    });
    const staleTask = makeTask({ id: 'stale', dueTime: '09:00', reminderOffsetMinutes: 0 }); // 09:00 -> >15m ago at 09:50

    const now = new Date(2026, 11, 7, 9, 50, 0);
    const result = findDueReminders([dueTask, futureTask, alreadyFired, completedTask, staleTask], now);

    expect(result.map((t) => t.id)).toEqual(['due']);
  });
});
