import { Task } from '../types/models';
import { addDays, toLocalDateKey } from './date';

export function isTaskCompletedOnDate(task: Task, dateKey: string): boolean {
  const dates = task.completedDates ?? [];
  if (task.recurrence === 'daily') {
    return dates.includes(dateKey);
  }
  if (dates.includes(dateKey)) {
    return true;
  }
  if (task.completed) {
    if (!task.completedAt) return true;
    return toLocalDateKey(new Date(task.completedAt)) === dateKey;
  }
  return false;
}

export function shouldShowTaskInToday(task: Task, todayKey: string): boolean {
  if (task.recurrence === 'daily') {
    return task.dueDate === null || task.dueDate <= todayKey;
  }

  if (isTaskCompletedOnDate(task, todayKey)) {
    return true;
  }

  if (task.completed) {
    return false;
  }

  return task.dueDate !== null && task.dueDate <= todayKey;
}

export function normalizeTaskForDate(task: Task, todayKey: string): Task {
  if (task.recurrence !== 'daily') return task;
  if (task.subtasks.length === 0) return task;
  if (isTaskCompletedOnDate(task, todayKey)) return task;
  if (task.lastSubtaskResetDate === todayKey) return task;

  const hasCheckedSubtasks = task.subtasks.some((s) => s.completed);
  if (!hasCheckedSubtasks && task.lastSubtaskResetDate === null) {
    return task;
  }

  return {
    ...task,
    subtasks: task.subtasks.map((s) => ({ ...s, completed: false })),
    lastSubtaskResetDate: todayKey,
  };
}

export function getDailyStreak(task: Task, todayKey: string): number {
  const set = new Set(task.completedDates ?? []);
  if (set.size === 0) return 0;

  let cursor = set.has(todayKey) ? todayKey : addDays(todayKey, -1);
  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}
