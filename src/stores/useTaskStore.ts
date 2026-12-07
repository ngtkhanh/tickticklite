import { create } from 'zustand';
import {
  ActiveView,
  Priority,
  RecurrenceRule,
  Subtask,
  Task,
  TaskList,
} from '../types/models';
import {
  deleteListById,
  deleteTaskById,
  getAllLists,
  getAllTasks,
  saveList,
  saveTask,
  seedDefaultListsIfEmpty,
} from '../storage/repository';
import { addDays, computeNextRecurrenceDate, toLocalDateKey } from '../utils/date';
import {
  isTaskCompletedOnDate,
  normalizeTaskForDate,
  shouldShowTaskInToday,
} from '../utils/taskRecurrence';

const makeId = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const PRIORITY_RANK: Record<Priority, number> = {
  high: 3,
  medium: 2,
  low: 1,
  none: 0,
};

export interface AddTaskInput {
  title: string;
  notes?: string;
  listId?: string | null;
  dueDate?: string | null;
  dueTime?: string | null;
  durationMinutes?: number;
  reminderOffsetMinutes?: number | null;
  priority?: Priority;
  recurrence?: RecurrenceRule;
  subtasks?: string[];
}

interface TaskStoreState {
  tasks: Task[];
  lists: TaskList[];
  activeView: ActiveView;
  selectedTaskId: string | null;
  isLoading: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  setActiveView: (view: ActiveView) => void;
  setSelectedTaskId: (id: string | null) => void;
  addTask: (input: AddTaskInput) => Promise<Task>;
  updateTask: (id: string, patch: Partial<Task>) => Promise<void>;
  toggleTaskComplete: (id: string, todayKey?: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  rescheduleTask: (
    id: string,
    dueDate: string | null,
    dueTime?: string | null,
    durationMinutes?: number,
  ) => Promise<void>;
  markReminderFired: (id: string, firedAtIso: string) => Promise<void>;
  snoozeTaskReminder: (id: string, minutes: number, now?: Date) => Promise<void>;
  addSubtask: (taskId: string, title: string) => Promise<void>;
  toggleSubtask: (taskId: string, subtaskId: string, todayKey?: string) => Promise<void>;
  deleteSubtask: (taskId: string, subtaskId: string) => Promise<void>;
  addList: (name: string, color?: string) => Promise<TaskList>;
  deleteList: (id: string) => Promise<void>;
  getVisibleTasks: (todayKey?: string) => Task[];
}

function sortTasks(tasks: Task[], todayKey = toLocalDateKey(new Date())): Task[] {
  return [...tasks].sort((a, b) => {
    const aDone = isTaskCompletedOnDate(a, todayKey);
    const bDone = isTaskCompletedOnDate(b, todayKey);
    if (aDone !== bDone) return aDone ? 1 : -1;

    const dateA = a.dueDate ?? '9999-99-99';
    const dateB = b.dueDate ?? '9999-99-99';
    if (dateA !== dateB) return dateA.localeCompare(dateB);

    const timeA = a.dueTime ?? '99:99';
    const timeB = b.dueTime ?? '99:99';
    if (timeA !== timeB) return timeA.localeCompare(timeB);

    const prioDiff = PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
    if (prioDiff !== 0) return prioDiff;

    return a.createdAt.localeCompare(b.createdAt);
  });
}

export const useTaskStore = create<TaskStoreState>((set, get) => ({
  tasks: [],
  lists: [],
  activeView: { type: 'today' },
  selectedTaskId: null,
  isLoading: true,
  error: null,

  hydrate: async () => {
    set({ isLoading: true, error: null });
    try {
      const todayKey = toLocalDateKey(new Date());
      const lists = await seedDefaultListsIfEmpty();
      const rawTasks = await getAllTasks();
      const normalizedTasks: Task[] = [];

      for (const task of rawTasks) {
        const normalized = normalizeTaskForDate(task, todayKey);
        if (normalized !== task) {
          await saveTask(normalized);
        }
        normalizedTasks.push(normalized);
      }

      set({ tasks: sortTasks(normalizedTasks, todayKey), lists, isLoading: false });
    } catch (err) {
      set({
        isLoading: false,
        error: err instanceof Error ? err.message : 'Không thể tải dữ liệu công việc.',
      });
    }
  },

  setActiveView: (view) => set({ activeView: view }),

  setSelectedTaskId: (id) => set({ selectedTaskId: id }),

  addTask: async (input) => {
    const trimmed = input.title.trim();
    if (!trimmed) {
      throw new Error('Tiêu đề công việc không được để trống.');
    }

    const now = new Date().toISOString();
    const todayKey = toLocalDateKey(new Date());
    const initialSubtasks: Subtask[] = (input.subtasks ?? [])
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => ({ id: makeId(), title: s, completed: false }));

    const task: Task = {
      id: makeId(),
      title: trimmed,
      notes: input.notes ?? '',
      listId: input.listId ?? null,
      dueDate:
        input.dueDate !== undefined
          ? input.dueDate
          : input.recurrence && input.recurrence !== 'none'
            ? todayKey
            : null,
      dueTime: input.dueTime ?? null,
      durationMinutes: input.durationMinutes ?? 30,
      reminderOffsetMinutes:
        input.reminderOffsetMinutes !== undefined
          ? input.reminderOffsetMinutes
          : input.dueTime
            ? 0
            : null,
      reminderFiredAt: null,
      priority: input.priority ?? 'none',
      recurrence: input.recurrence ?? 'none',
      subtasks: initialSubtasks,
      completed: false,
      completedAt: null,
      completedDates: [],
      lastSubtaskResetDate: initialSubtasks.length > 0 ? todayKey : null,
      createdAt: now,
      updatedAt: now,
    };

    await saveTask(task);
    set((state) => ({ tasks: sortTasks([...state.tasks, task], todayKey) }));
    return task;
  },

  updateTask: async (id, patch) => {
    const current = get().tasks.find((t) => t.id === id);
    if (!current) return;

    const scheduleChanged =
      (patch.dueDate !== undefined && patch.dueDate !== current.dueDate) ||
      (patch.dueTime !== undefined && patch.dueTime !== current.dueTime) ||
      (patch.reminderOffsetMinutes !== undefined &&
        patch.reminderOffsetMinutes !== current.reminderOffsetMinutes);

    const updated: Task = {
      ...current,
      ...patch,
      reminderFiredAt:
        patch.reminderFiredAt !== undefined
          ? patch.reminderFiredAt
          : scheduleChanged
            ? null
            : current.reminderFiredAt,
      updatedAt: new Date().toISOString(),
    };

    await saveTask(updated);
    set((state) => ({
      tasks: sortTasks(state.tasks.map((t) => (t.id === id ? updated : t))),
    }));
  },

  toggleTaskComplete: async (id, todayKey = toLocalDateKey(new Date())) => {
    const current = get().tasks.find((t) => t.id === id);
    if (!current) return;

    const nowIso = new Date().toISOString();
    const prevDates = current.completedDates ?? [];
    const wasDoneToday = isTaskCompletedOnDate(current, todayKey);

    if (current.recurrence === 'daily') {
      const nextDates = wasDoneToday
        ? prevDates.filter((d) => d !== todayKey)
        : Array.from(new Set([...prevDates, todayKey])).sort();
      const updated: Task = {
        ...current,
        completed: false,
        completedAt: !wasDoneToday ? nowIso : current.completedAt,
        completedDates: nextDates,
        lastSubtaskResetDate: todayKey,
        updatedAt: nowIso,
      };
      await saveTask(updated);
      set((state) => ({
        tasks: sortTasks(
          state.tasks.map((t) => (t.id === id ? updated : t)),
          todayKey,
        ),
      }));
      return;
    }

    if (current.recurrence === 'weekly' || current.recurrence === 'monthly') {
      const nextDates = wasDoneToday
        ? prevDates.filter((d) => d !== todayKey)
        : Array.from(new Set([...prevDates, todayKey])).sort();
      const nextDue =
        !wasDoneToday && current.dueDate && current.dueDate <= todayKey
          ? computeNextRecurrenceDate(current.dueDate, current.recurrence)
          : current.dueDate;
      const updated: Task = {
        ...current,
        completed: false,
        dueDate: nextDue ?? current.dueDate,
        completedAt: !wasDoneToday ? nowIso : current.completedAt,
        completedDates: nextDates,
        reminderFiredAt: !wasDoneToday ? null : current.reminderFiredAt,
        updatedAt: nowIso,
      };
      await saveTask(updated);
      set((state) => ({
        tasks: sortTasks(
          state.tasks.map((t) => (t.id === id ? updated : t)),
          todayKey,
        ),
      }));
      return;
    }

    const nextCompleted = !current.completed;
    const nextDates = nextCompleted
      ? Array.from(new Set([...prevDates, todayKey])).sort()
      : prevDates.filter((d) => d !== todayKey);

    const updated: Task = {
      ...current,
      completed: nextCompleted,
      completedAt: nextCompleted ? nowIso : null,
      completedDates: nextDates,
      updatedAt: nowIso,
    };

    await saveTask(updated);
    set((state) => ({
      tasks: sortTasks(
        state.tasks.map((t) => (t.id === id ? updated : t)),
        todayKey,
      ),
    }));
  },

  deleteTask: async (id) => {
    await deleteTaskById(id);
    set((state) => ({
      tasks: state.tasks.filter((t) => t.id !== id),
      selectedTaskId: state.selectedTaskId === id ? null : state.selectedTaskId,
    }));
  },

  rescheduleTask: async (id, dueDate, dueTime, durationMinutes) => {
    const current = get().tasks.find((t) => t.id === id);
    if (!current) return;

    const nextDueTime = dueTime !== undefined ? dueTime : current.dueTime;
    const updated: Task = {
      ...current,
      dueDate,
      dueTime: nextDueTime,
      durationMinutes: durationMinutes ?? current.durationMinutes,
      reminderOffsetMinutes:
        nextDueTime && current.reminderOffsetMinutes === null ? 0 : current.reminderOffsetMinutes,
      reminderFiredAt: null,
      updatedAt: new Date().toISOString(),
    };

    await saveTask(updated);
    set((state) => ({
      tasks: sortTasks(state.tasks.map((t) => (t.id === id ? updated : t))),
    }));
  },

  markReminderFired: async (id, firedAtIso) => {
    await get().updateTask(id, { reminderFiredAt: firedAtIso });
  },

  snoozeTaskReminder: async (id, minutes, now = new Date()) => {
    const current = get().tasks.find((t) => t.id === id);
    if (!current) return;

    const target = new Date(now.getTime() + minutes * 60 * 1000);
    const dueDate = toLocalDateKey(target);
    const dueTime = `${String(target.getHours()).padStart(2, '0')}:${String(
      target.getMinutes(),
    ).padStart(2, '0')}`;

    const updated: Task = {
      ...current,
      dueDate,
      dueTime,
      reminderOffsetMinutes: 0,
      reminderFiredAt: null,
      updatedAt: new Date().toISOString(),
    };

    await saveTask(updated);
    set((state) => ({
      tasks: sortTasks(state.tasks.map((t) => (t.id === id ? updated : t))),
    }));
  },

  addSubtask: async (taskId, title) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const current = get().tasks.find((t) => t.id === taskId);
    if (!current) return;
    const nextSubtask: Subtask = { id: makeId(), title: trimmed, completed: false };
    await get().updateTask(taskId, {
      subtasks: [...current.subtasks, nextSubtask],
      lastSubtaskResetDate: toLocalDateKey(new Date()),
    });
  },

  toggleSubtask: async (taskId, subtaskId, todayKey = toLocalDateKey(new Date())) => {
    const current = get().tasks.find((t) => t.id === taskId);
    if (!current) return;
    const normalized = normalizeTaskForDate(current, todayKey);
    await get().updateTask(taskId, {
      subtasks: normalized.subtasks.map((s) =>
        s.id === subtaskId ? { ...s, completed: !s.completed } : s,
      ),
      lastSubtaskResetDate: todayKey,
    });
  },

  deleteSubtask: async (taskId, subtaskId) => {
    const current = get().tasks.find((t) => t.id === taskId);
    if (!current) return;
    await get().updateTask(taskId, {
      subtasks: current.subtasks.filter((s) => s.id !== subtaskId),
    });
  },

  addList: async (name, color = '#0d9488') => {
    const trimmed = name.trim();
    if (!trimmed) throw new Error('Tên danh sách không được để trống.');
    const lists = await getAllLists();
    const newList: TaskList = {
      id: makeId(),
      name: trimmed,
      color,
      order: lists.length,
      createdAt: new Date().toISOString(),
    };
    await saveList(newList);
    set((state) => ({ lists: [...state.lists, newList] }));
    return newList;
  },

  deleteList: async (id) => {
    await deleteListById(id);
    const affected = get().tasks.filter((t) => t.listId === id);
    for (const task of affected) {
      await saveTask({ ...task, listId: null, updatedAt: new Date().toISOString() });
    }
    set((state) => ({
      lists: state.lists.filter((l) => l.id !== id),
      tasks: state.tasks.map((t) => (t.listId === id ? { ...t, listId: null } : t)),
      activeView:
        state.activeView.type === 'list' && state.activeView.listId === id
          ? { type: 'today' }
          : state.activeView,
    }));
  },

  getVisibleTasks: (todayKey = toLocalDateKey(new Date())) => {
    const { tasks, activeView } = get();
    if (activeView.type === 'completed') {
      return tasks.filter((t) => t.completed || (t.completedDates?.length ?? 0) > 0);
    }

    if (activeView.type === 'today') {
      return tasks.filter((t) => shouldShowTaskInToday(t, todayKey));
    }

    if (activeView.type === 'next7days') {
      const limitKey = addDays(todayKey, 6);
      return tasks.filter(
        (t) =>
          isTaskCompletedOnDate(t, todayKey) ||
          (!t.completed && t.dueDate !== null && t.dueDate <= limitKey),
      );
    }

    if (activeView.type === 'list') {
      return tasks.filter(
        (t) =>
          t.listId === activeView.listId &&
          (!t.completed || isTaskCompletedOnDate(t, todayKey)),
      );
    }

    return tasks.filter((t) => !t.completed || isTaskCompletedOnDate(t, todayKey));
  },
}));
