import { beforeEach, describe, expect, it } from 'vitest';
import { useTaskStore } from '../useTaskStore';
import { useTimerStore } from '../useTimerStore';
import { clearAllDataForTest } from '../../storage/repository';
import { toLocalDateKey, addDays } from '../../utils/date';

describe('Zustand stores (tasks & pomodoro timer)', () => {
  beforeEach(async () => {
    await clearAllDataForTest();
    useTaskStore.setState({
      tasks: [],
      lists: [],
      activeView: { type: 'today' },
      selectedTaskId: null,
      isLoading: false,
      error: null,
    });
    useTimerStore.setState({
      mode: 'work',
      status: 'idle',
      remainingSeconds: 25 * 60,
      endTimestamp: null,
      completedWorkCount: 0,
      linkedTaskId: null,
      sessions: [],
    });
  });

  it('adds tasks, toggles daily recurring completion while keeping task visible in Today, and resets on next day', async () => {
    const todayKey = toLocalDateKey(new Date());
    const tomorrowKey = addDays(todayKey, 1);
    const farFutureKey = addDays(todayKey, 14);

    const store = useTaskStore.getState();
    const t1 = await store.addTask({
      title: 'Morning routine',
      dueDate: todayKey,
      recurrence: 'daily',
      priority: 'high',
    });
    await store.addTask({
      title: 'Tomorrow task',
      dueDate: tomorrowKey,
    });
    await store.addTask({
      title: 'Far future task',
      dueDate: farFutureKey,
    });

    const todayList = useTaskStore.getState().getVisibleTasks(todayKey);
    expect(todayList.map((t) => t.title)).toEqual(['Morning routine']);

    useTaskStore.getState().setActiveView({ type: 'next7days' });
    const weekList = useTaskStore.getState().getVisibleTasks(todayKey);
    expect(weekList.map((t) => t.title)).toEqual(['Morning routine', 'Tomorrow task']);

    // Completing daily task marks it done for todayKey AND keeps it visible in Today
    useTaskStore.getState().setActiveView({ type: 'today' });
    await useTaskStore.getState().toggleTaskComplete(t1.id, todayKey);
    const updatedTodayList = useTaskStore.getState().getVisibleTasks(todayKey);
    const updatedDaily = updatedTodayList.find((t) => t.id === t1.id);

    expect(updatedDaily).toBeDefined();
    expect(updatedDaily?.completedDates).toContain(todayKey);

    // On tomorrowKey, the same daily task is automatically active again (not completed for tomorrow)
    const tomorrowTodayList = useTaskStore.getState().getVisibleTasks(tomorrowKey);
    const dailyTomorrow = tomorrowTodayList.find((t) => t.id === t1.id);
    expect(dailyTomorrow).toBeDefined();
    expect(dailyTomorrow?.completedDates).not.toContain(tomorrowKey);
  });

  it('computes timer remaining seconds from endTimestamp and rotates modes', async () => {
    const now = 1_700_000_000_000;
    useTimerStore.getState().start(now, { workMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15, longBreakInterval: 4 });
    expect(useTimerStore.getState().status).toBe('running');

    // Simulate 10 seconds passing
    await useTimerStore.getState().tick(now + 10_000, {
      workMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      longBreakInterval: 4,
      autoStartBreak: false,
    });
    expect(useTimerStore.getState().remainingSeconds).toBe(25 * 60 - 10);

    // Simulate work timer finishing
    await useTimerStore.getState().tick(now + 25 * 60 * 1000, {
      workMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      longBreakInterval: 4,
      autoStartBreak: false,
    });
    expect(useTimerStore.getState().mode).toBe('shortBreak');
    expect(useTimerStore.getState().completedWorkCount).toBe(1);
    expect(useTimerStore.getState().sessions).toHaveLength(1);
  });
});
