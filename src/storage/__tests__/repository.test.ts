import { describe, expect, it, beforeEach } from 'vitest';
import {
  clearAllDataForTest,
  exportBackupData,
  getAllLists,
  getAllSessions,
  getAllTasks,
  getSettings,
  importBackupData,
  saveList,
  saveSession,
  saveSettings,
  saveTask,
  deleteTaskById,
} from '../repository';
import { AppSettings, PomodoroSession, Task, TaskList } from '../../types/models';

const sampleTask = (overrides: Partial<Task> = {}): Task => ({
  id: 'task-1',
  title: 'Review code',
  notes: '',
  listId: 'list-work',
  dueDate: '2026-12-07',
  dueTime: '10:00',
  durationMinutes: 30,
  reminderOffsetMinutes: 15,
  reminderFiredAt: null,
  priority: 'high',
  recurrence: 'none',
  subtasks: [],
  completed: false,
  completedAt: null,
  createdAt: '2026-12-07T01:00:00.000Z',
  updatedAt: '2026-12-07T01:00:00.000Z',
  ...overrides,
});

describe('IndexedDB repository', () => {
  beforeEach(async () => {
    await clearAllDataForTest();
  });

  it('creates, reads, updates and deletes tasks and lists', async () => {
    const list: TaskList = {
      id: 'list-work',
      name: 'Work',
      color: '#3b6ff5',
      order: 0,
      createdAt: '2026-12-07T01:00:00.000Z',
    };
    await saveList(list);
    await saveTask(sampleTask());

    const lists = await getAllLists();
    expect(lists).toHaveLength(1);
    expect(lists[0].name).toBe('Work');

    const tasks = await getAllTasks();
    expect(tasks).toHaveLength(1);
    expect(tasks[0].title).toBe('Review code');

    await deleteTaskById('task-1');
    expect(await getAllTasks()).toHaveLength(0);
  });

  it('persists pomodoro sessions and settings', async () => {
    const session: PomodoroSession = {
      id: 'pom-1',
      taskId: 'task-1',
      mode: 'work',
      durationSeconds: 1500,
      completedAt: '2026-12-07T03:00:00.000Z',
    };
    await saveSession(session);
    const sessions = await getAllSessions();
    expect(sessions).toHaveLength(1);
    expect(sessions[0].durationSeconds).toBe(1500);

    const currentSettings = await getSettings();
    const updated: AppSettings = { ...currentSettings, workMinutes: 30 };
    await saveSettings(updated);
    expect((await getSettings()).workMinutes).toBe(30);
  });

  it('exports and imports valid backup payloads and rejects invalid payloads', async () => {
    await saveTask(sampleTask({ id: 't-export', title: 'Backup item' }));
    const backup = await exportBackupData();
    expect(backup.version).toBe(1);
    expect(backup.tasks).toHaveLength(1);

    await clearAllDataForTest();
    expect(await getAllTasks()).toHaveLength(0);

    await importBackupData(backup);
    const restored = await getAllTasks();
    expect(restored).toHaveLength(1);
    expect(restored[0].title).toBe('Backup item');

    await expect(importBackupData({ invalid: true })).rejects.toThrow();
  });
});
