import { Task } from '../types/models';
import { combineLocalDateTime, toLocalDateKey } from '../utils/date';
import { isTaskCompletedOnDate } from '../utils/taskRecurrence';

const REMINDER_WINDOW_MS = 15 * 60 * 1000;

export function findDueReminders(tasks: Task[], now: Date): Task[] {
  const nowMs = now.getTime();
  const todayKey = toLocalDateKey(now);

  return tasks.filter((task) => {
    if (isTaskCompletedOnDate(task, todayKey) || task.completed) return false;
    if (!task.dueDate || !task.dueTime) return false;
    if (task.reminderOffsetMinutes === null || task.reminderOffsetMinutes === undefined) {
      return false;
    }
    if (task.reminderFiredAt !== null) return false;

    const dueAt = combineLocalDateTime(task.dueDate, task.dueTime).getTime();
    const triggerAt = dueAt - task.reminderOffsetMinutes * 60 * 1000;
    return triggerAt <= nowMs && nowMs - triggerAt <= REMINDER_WINDOW_MS;
  });
}
