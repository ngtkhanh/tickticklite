import {
  AppSettings,
  BackupPayload,
  NoiseChannelState,
  PomodoroSession,
  Task,
  TaskList,
} from '../types/models';
import { DEFAULT_AUDIO_CHANNELS, DEFAULT_SETTINGS, getDb } from './db';

const SETTINGS_KEY = 'app';
const AUDIO_KEY = 'channels';

export async function getAllTasks(): Promise<Task[]> {
  const db = await getDb();
  return db.getAll('tasks');
}

export async function saveTask(task: Task): Promise<void> {
  const db = await getDb();
  await db.put('tasks', task);
}

export async function deleteTaskById(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('tasks', id);
}

export async function getAllLists(): Promise<TaskList[]> {
  const db = await getDb();
  const lists = await db.getAll('lists');
  return lists.sort((a, b) => a.order - b.order);
}

export async function saveList(list: TaskList): Promise<void> {
  const db = await getDb();
  await db.put('lists', list);
}

export async function deleteListById(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('lists', id);
}

export async function getAllSessions(): Promise<PomodoroSession[]> {
  const db = await getDb();
  return db.getAll('pomodoroSessions');
}

export async function saveSession(session: PomodoroSession): Promise<void> {
  const db = await getDb();
  await db.put('pomodoroSessions', session);
}

export async function getSettings(): Promise<AppSettings> {
  const db = await getDb();
  const saved = await db.get('settings', SETTINGS_KEY);
  return saved ? { ...DEFAULT_SETTINGS, ...saved } : { ...DEFAULT_SETTINGS };
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await getDb();
  await db.put('settings', settings, SETTINGS_KEY);
}

export async function getAudioChannels(): Promise<NoiseChannelState[]> {
  const db = await getDb();
  const saved = await db.get('audioPreset', AUDIO_KEY);
  if (!saved || !Array.isArray(saved) || saved.length === 0) {
    return DEFAULT_AUDIO_CHANNELS.map((c) => ({ ...c }));
  }
  return saved;
}

export async function saveAudioChannels(channels: NoiseChannelState[]): Promise<void> {
  const db = await getDb();
  await db.put('audioPreset', channels, AUDIO_KEY);
}

export async function seedDefaultListsIfEmpty(): Promise<TaskList[]> {
  const existing = await getAllLists();
  if (existing.length > 0) return existing;

  const now = new Date().toISOString();
  const defaults: TaskList[] = [
    { id: 'list-personal', name: 'Cá nhân', color: '#3b6ff5', order: 0, createdAt: now },
    { id: 'list-work', name: 'Công việc', color: '#10b981', order: 1, createdAt: now },
  ];
  for (const list of defaults) {
    await saveList(list);
  }
  return defaults;
}

export async function exportBackupData(): Promise<BackupPayload> {
  const [tasks, lists, pomodoroSessions, settings, audioChannels] = await Promise.all([
    getAllTasks(),
    getAllLists(),
    getAllSessions(),
    getSettings(),
    getAudioChannels(),
  ]);

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    tasks,
    lists,
    pomodoroSessions,
    settings,
    audioChannels,
  };
}

function isValidBackupPayload(raw: unknown): raw is BackupPayload {
  if (!raw || typeof raw !== 'object') return false;
  const candidate = raw as Partial<BackupPayload>;
  return (
    candidate.version === 1 &&
    Array.isArray(candidate.tasks) &&
    Array.isArray(candidate.lists) &&
    Array.isArray(candidate.pomodoroSessions) &&
    typeof candidate.settings === 'object' &&
    candidate.settings !== null
  );
}

export async function importBackupData(raw: unknown): Promise<void> {
  if (!isValidBackupPayload(raw)) {
    throw new Error('Định dạng file sao lưu không hợp lệ.');
  }

  const db = await getDb();
  const tx = db.transaction(
    ['tasks', 'lists', 'pomodoroSessions', 'settings', 'audioPreset'],
    'readwrite',
  );

  await Promise.all([
    tx.objectStore('tasks').clear(),
    tx.objectStore('lists').clear(),
    tx.objectStore('pomodoroSessions').clear(),
  ]);

  for (const task of raw.tasks) {
    await tx.objectStore('tasks').put(task);
  }
  for (const list of raw.lists) {
    await tx.objectStore('lists').put(list);
  }
  for (const session of raw.pomodoroSessions) {
    await tx.objectStore('pomodoroSessions').put(session);
  }

  await tx
    .objectStore('settings')
    .put({ ...DEFAULT_SETTINGS, ...raw.settings }, SETTINGS_KEY);

  if (Array.isArray(raw.audioChannels) && raw.audioChannels.length > 0) {
    await tx.objectStore('audioPreset').put(raw.audioChannels, AUDIO_KEY);
  }

  await tx.done;
}

export async function clearAllDataForTest(): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(
    ['tasks', 'lists', 'pomodoroSessions', 'settings', 'audioPreset'],
    'readwrite',
  );
  await Promise.all([
    tx.objectStore('tasks').clear(),
    tx.objectStore('lists').clear(),
    tx.objectStore('pomodoroSessions').clear(),
    tx.objectStore('settings').clear(),
    tx.objectStore('audioPreset').clear(),
  ]);
  await tx.done;
}
