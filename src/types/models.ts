export type Priority = 'none' | 'low' | 'medium' | 'high';

export type RecurrenceRule = 'none' | 'daily' | 'weekly' | 'monthly';

export type PomodoroMode = 'work' | 'shortBreak' | 'longBreak';

export type DesktopMode = 'full' | 'mini';

export type ActiveView =
  | { type: 'today' }
  | { type: 'next7days' }
  | { type: 'all' }
  | { type: 'completed' }
  | { type: 'calendar' }
  | { type: 'focus' }
  | { type: 'list'; listId: string };

export interface TaskList {
  id: string;
  name: string;
  color: string;
  order: number;
  createdAt: string;
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  listId: string | null;
  dueDate: string | null;
  dueTime: string | null;
  durationMinutes: number;
  reminderOffsetMinutes: number | null;
  reminderFiredAt: string | null;
  priority: Priority;
  recurrence: RecurrenceRule;
  subtasks: Subtask[];
  completed: boolean;
  completedAt: string | null;
  completedDates?: string[];
  lastSubtaskResetDate?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PomodoroSession {
  id: string;
  taskId: string | null;
  mode: PomodoroMode;
  durationSeconds: number;
  completedAt: string;
}

export type NoiseChannelId = 'white' | 'pink' | 'brown' | 'rain' | 'waves' | 'wind';

export interface NoiseChannelState {
  id: NoiseChannelId;
  label: string;
  enabled: boolean;
  volume: number;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  workMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  longBreakInterval: number;
  autoStartBreak: boolean;
  soundOnFinish: boolean;
  syncWhiteNoiseWithTimer: boolean;
  notificationsEnabled: boolean;
  miniAlwaysOnTop: boolean;
  miniTranslucent: boolean;
}

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  tasks: Task[];
  lists: TaskList[];
  pomodoroSessions: PomodoroSession[];
  settings: AppSettings;
  audioChannels: NoiseChannelState[];
}

export interface DesktopState {
  isDesktop: boolean;
  mode: DesktopMode;
  alwaysOnTop: boolean;
}
