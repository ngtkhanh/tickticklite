import { create } from 'zustand';
import { PomodoroMode, PomodoroSession } from '../types/models';
import { getAllSessions, saveSession } from '../storage/repository';

export interface TimerDurations {
  workMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  longBreakInterval: number;
}

export interface TimerTickConfig extends TimerDurations {
  autoStartBreak: boolean;
}

const makeId = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `pom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export function getModeDurationSeconds(mode: PomodoroMode, cfg: TimerDurations): number {
  if (mode === 'work') return Math.max(1, cfg.workMinutes) * 60;
  if (mode === 'shortBreak') return Math.max(1, cfg.shortBreakMinutes) * 60;
  return Math.max(1, cfg.longBreakMinutes) * 60;
}

interface TimerStoreState {
  mode: PomodoroMode;
  status: 'idle' | 'running' | 'paused';
  remainingSeconds: number;
  endTimestamp: number | null;
  completedWorkCount: number;
  linkedTaskId: string | null;
  sessions: PomodoroSession[];
  hydrate: () => Promise<void>;
  start: (nowMs?: number, cfg?: TimerDurations) => void;
  pause: (nowMs?: number) => void;
  reset: (cfg?: TimerDurations) => void;
  setMode: (mode: PomodoroMode, cfg?: TimerDurations) => void;
  skipMode: (cfg?: TimerDurations) => void;
  setLinkedTask: (taskId: string | null) => void;
  tick: (nowMs?: number, cfg?: TimerTickConfig) => Promise<{ finishedMode: PomodoroMode | null }>;
}

const DEFAULT_DURATIONS: TimerDurations = {
  workMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
};

export const useTimerStore = create<TimerStoreState>((set, get) => ({
  mode: 'work',
  status: 'idle',
  remainingSeconds: DEFAULT_DURATIONS.workMinutes * 60,
  endTimestamp: null,
  completedWorkCount: 0,
  linkedTaskId: null,
  sessions: [],

  hydrate: async () => {
    const sessions = await getAllSessions();
    set({ sessions });
  },

  start: (nowMs = Date.now(), cfg = DEFAULT_DURATIONS) => {
    const { status, remainingSeconds, mode } = get();
    if (status === 'running') return;
    const baseSeconds =
      remainingSeconds > 0 ? remainingSeconds : getModeDurationSeconds(mode, cfg);
    set({
      status: 'running',
      remainingSeconds: baseSeconds,
      endTimestamp: nowMs + baseSeconds * 1000,
    });
  },

  pause: (nowMs = Date.now()) => {
    const { status, endTimestamp, remainingSeconds } = get();
    if (status !== 'running') return;
    const nextRemaining = endTimestamp
      ? Math.max(0, Math.ceil((endTimestamp - nowMs) / 1000))
      : remainingSeconds;
    set({
      status: 'paused',
      remainingSeconds: nextRemaining,
      endTimestamp: null,
    });
  },

  reset: (cfg = DEFAULT_DURATIONS) => {
    const { mode } = get();
    set({
      status: 'idle',
      endTimestamp: null,
      remainingSeconds: getModeDurationSeconds(mode, cfg),
    });
  },

  setMode: (mode, cfg = DEFAULT_DURATIONS) => {
    set({
      mode,
      status: 'idle',
      endTimestamp: null,
      remainingSeconds: getModeDurationSeconds(mode, cfg),
    });
  },

  skipMode: (cfg = DEFAULT_DURATIONS) => {
    const { mode, completedWorkCount } = get();
    let nextMode: PomodoroMode = 'work';
    if (mode === 'work') {
      const nextCount = completedWorkCount + 1;
      nextMode = nextCount % cfg.longBreakInterval === 0 ? 'longBreak' : 'shortBreak';
    }
    set({
      mode: nextMode,
      status: 'idle',
      endTimestamp: null,
      remainingSeconds: getModeDurationSeconds(nextMode, cfg),
    });
  },

  setLinkedTask: (taskId) => set({ linkedTaskId: taskId }),

  tick: async (
    nowMs = Date.now(),
    cfg = { ...DEFAULT_DURATIONS, autoStartBreak: false },
  ) => {
    const { status, endTimestamp, mode, completedWorkCount, linkedTaskId, sessions } = get();
    if (status !== 'running' || endTimestamp === null) {
      return { finishedMode: null };
    }

    const diffMs = endTimestamp - nowMs;
    if (diffMs > 0) {
      const nextRemaining = Math.ceil(diffMs / 1000);
      if (nextRemaining !== get().remainingSeconds) {
        set({ remainingSeconds: nextRemaining });
      }
      return { finishedMode: null };
    }

    // Current interval finished
    const finishedMode = mode;
    const session: PomodoroSession = {
      id: makeId(),
      taskId: linkedTaskId,
      mode: finishedMode,
      durationSeconds: getModeDurationSeconds(finishedMode, cfg),
      completedAt: new Date(nowMs).toISOString(),
    };
    await saveSession(session);

    const nextWorkCount = finishedMode === 'work' ? completedWorkCount + 1 : completedWorkCount;
    const nextMode: PomodoroMode =
      finishedMode === 'work'
        ? nextWorkCount % Math.max(1, cfg.longBreakInterval) === 0
          ? 'longBreak'
          : 'shortBreak'
        : 'work';

    const nextSeconds = getModeDurationSeconds(nextMode, cfg);
    const shouldAutoRun = cfg.autoStartBreak && finishedMode === 'work';

    set({
      mode: nextMode,
      status: shouldAutoRun ? 'running' : 'idle',
      remainingSeconds: nextSeconds,
      endTimestamp: shouldAutoRun ? nowMs + nextSeconds * 1000 : null,
      completedWorkCount: nextWorkCount,
      sessions: [...sessions, session],
    });

    return { finishedMode };
  },
}));
