import { DBSchema, IDBPDatabase, openDB } from 'idb';
import {
  AppSettings,
  NoiseChannelState,
  PomodoroSession,
  Task,
  TaskList,
} from '../types/models';

export const DB_NAME = 'ticktick_lite_db';
export const DB_VERSION = 1;

export interface TickTickLiteDB extends DBSchema {
  tasks: {
    key: string;
    value: Task;
  };
  lists: {
    key: string;
    value: TaskList;
  };
  pomodoroSessions: {
    key: string;
    value: PomodoroSession;
  };
  settings: {
    key: string;
    value: AppSettings;
  };
  audioPreset: {
    key: string;
    value: NoiseChannelState[];
  };
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  workMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
  autoStartBreak: false,
  soundOnFinish: true,
  syncWhiteNoiseWithTimer: true,
  notificationsEnabled: true,
  miniAlwaysOnTop: true,
  miniTranslucent: false,
};

export const DEFAULT_AUDIO_CHANNELS: NoiseChannelState[] = [
  { id: 'rain', label: 'Mưa rơi', enabled: false, volume: 0.45 },
  { id: 'waves', label: 'Sóng biển', enabled: false, volume: 0.4 },
  { id: 'wind', label: 'Gió rừng', enabled: false, volume: 0.35 },
  { id: 'brown', label: 'Brown Noise', enabled: false, volume: 0.35 },
  { id: 'pink', label: 'Pink Noise', enabled: false, volume: 0.3 },
  { id: 'white', label: 'White Noise', enabled: false, volume: 0.25 },
];

let dbPromise: Promise<IDBPDatabase<TickTickLiteDB>> | null = null;

export function getDb(): Promise<IDBPDatabase<TickTickLiteDB>> {
  if (!dbPromise) {
    dbPromise = openDB<TickTickLiteDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('tasks')) {
          db.createObjectStore('tasks', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('lists')) {
          db.createObjectStore('lists', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('pomodoroSessions')) {
          db.createObjectStore('pomodoroSessions', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings');
        }
        if (!db.objectStoreNames.contains('audioPreset')) {
          db.createObjectStore('audioPreset');
        }
      },
    });
  }
  return dbPromise;
}
