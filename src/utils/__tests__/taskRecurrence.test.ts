import { describe, expect, it } from 'vitest';
import {
  getDailyStreak,
  isTaskCompletedOnDate,
  normalizeTaskForDate,
  shouldShowTaskInToday,
} from '../taskRecurrence';
import { Task } from '../../types/models';

const baseTask = (overrides: Partial<Task> = {}): Task => ({
  id: 't-daily',
  title: 'Checklist mỗi ngày',
  notes: '',
  listId: null,
  dueDate: '2026-12-07',
  dueTime: null,
  durationMinutes: 30,
  reminderOffsetMinutes: null,
  reminderFiredAt: null,
  priority: 'none',
  recurrence: 'daily',
  subtasks: [
    { id: 's1', title: 'Uống nước', completed: false },
    { id: 's2', title: 'Đọc sách 20p', completed: false },
  ],
  completed: false,
  completedAt: null,
  completedDates: [],
  lastSubtaskResetDate: null,
  createdAt: '2026-12-07T01:00:00.000Z',
  updatedAt: '2026-12-07T01:00:00.000Z',
  ...overrides,
});

describe('taskRecurrence (daily persistence & retention)', () => {
  it('marks daily task completed on todayKey while resetting for tomorrow', () => {
    const task = baseTask({ completedDates: ['2026-12-07'] });
    expect(isTaskCompletedOnDate(task, '2026-12-07')).toBe(true);
    expect(isTaskCompletedOnDate(task, '2026-12-08')).toBe(false);
    expect(shouldShowTaskInToday(task, '2026-12-07')).toBe(true);
    expect(shouldShowTaskInToday(task, '2026-12-08')).toBe(true);
  });

  it('keeps non-recurring task completed today visible in Today view without deleting it', () => {
    const doneToday = baseTask({
      recurrence: 'none',
      dueDate: '2026-12-07',
      completed: true,
      completedAt: '2026-12-07T08:00:00.000Z',
      completedDates: ['2026-12-07'],
    });
    expect(shouldShowTaskInToday(doneToday, '2026-12-07')).toBe(true);
    expect(shouldShowTaskInToday(doneToday, '2026-12-08')).toBe(false);
  });

  it('resets subtasks of a daily task when entering a new day', () => {
    const yesterdayDone = baseTask({
      completedDates: ['2026-12-06'],
      lastSubtaskResetDate: '2026-12-06',
      subtasks: [
        { id: 's1', title: 'Uống nước', completed: true },
        { id: 's2', title: 'Đọc sách 20p', completed: true },
      ],
    });

    const normalized = normalizeTaskForDate(yesterdayDone, '2026-12-07');
    expect(normalized.subtasks.every((s) => !s.completed)).toBe(true);
    expect(normalized.lastSubtaskResetDate).toBe('2026-12-07');
  });

  it('computes consecutive daily streak correctly', () => {
    const task = baseTask({
      completedDates: ['2026-12-05', '2026-12-06', '2026-12-07'],
    });
    expect(getDailyStreak(task, '2026-12-07')).toBe(3);
  });
});
