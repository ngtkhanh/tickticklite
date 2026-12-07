import React, { useEffect, useRef, useState } from 'react';
import { Menu, Minimize2, Minus, Square, X } from 'lucide-react';
import { useTaskStore } from './stores/useTaskStore';
import { useTimerStore } from './stores/useTimerStore';
import { useSettingsStore } from './stores/useSettingsStore';
import { findDueReminders } from './services/reminderScheduler';
import { audioEngine } from './services/audioEngine';
import {
  hideWindowToTray,
  listenDesktopModeChange,
  minimizeDesktopWindow,
  sendDesktopNotification,
  toggleMaximizeDesktopWindow,
} from './services/desktopBridge';
import { Task } from './types/models';
import { Sidebar } from './components/layout/Sidebar';
import { TaskListView } from './components/tasks/TaskListView';
import { TaskDetailPanel } from './components/tasks/TaskDetailPanel';
import { CalendarView } from './components/calendar/CalendarView';
import { FocusView } from './components/focus/FocusView';
import { MiniFocusBar } from './components/focus/MiniFocusBar';
import { MiniNoteWidget } from './components/mini/MiniNoteWidget';
import { ReminderToastContainer } from './components/reminders/ReminderToastContainer';
import { SettingsModal } from './components/settings/SettingsModal';

export const App: React.FC = () => {
  const {
    tasks,
    activeView,
    isLoading,
    hydrate: hydrateTasks,
    markReminderFired,
    snoozeTaskReminder,
    toggleTaskComplete,
  } = useTaskStore();
  const { status: timerStatus, hydrate: hydrateTimer, tick } = useTimerStore();
  const {
    settings,
    desktopState,
    hydrate: hydrateSettings,
    setDesktopState,
    switchDesktopMode,
  } = useSettingsStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [reminderToasts, setReminderToasts] = useState<Task[]>([]);
  const quickAddRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void Promise.all([hydrateTasks(), hydrateTimer(), hydrateSettings()]);
  }, [hydrateTasks, hydrateTimer, hydrateSettings]);

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    void listenDesktopModeChange((nextState) => {
      setDesktopState(nextState);
    }).then((unlisten) => {
      cleanup = unlisten;
    });
    return () => {
      cleanup?.();
    };
  }, [setDesktopState]);

  // Pomodoro tick loop (timestamp-based, accurate even when backgrounded)
  useEffect(() => {
    if (timerStatus !== 'running') return;
    const id = window.setInterval(() => {
      void tick(Date.now(), settings).then(({ finishedMode }) => {
        if (!finishedMode) return;
        if (settings.soundOnFinish) {
          audioEngine.playChime('pomodoro');
        }
        if (settings.notificationsEnabled) {
          const title =
            finishedMode === 'work' ? 'Hoàn thành phiên tập trung!' : 'Hết giờ nghỉ!';
          const body =
            finishedMode === 'work'
              ? 'Hãy nghỉ ngắn một chút trước khi tiếp tục.'
              : 'Đã đến lúc quay lại làm việc.';
          void sendDesktopNotification(title, body);
        }
      });
    }, 500);

    return () => window.clearInterval(id);
  }, [timerStatus, tick, settings]);

  // Reminder scheduler loop (15s tick + immediate check)
  useEffect(() => {
    const checkReminders = async () => {
      const now = new Date();
      const due = findDueReminders(useTaskStore.getState().tasks, now);
      if (due.length === 0) return;

      const firedIso = now.toISOString();
      for (const task of due) {
        await markReminderFired(task.id, firedIso);
        setReminderToasts((prev) =>
          prev.some((t) => t.id === task.id) ? prev : [...prev, task],
        );
        if (settings.notificationsEnabled) {
          void sendDesktopNotification(
            `Nhắc lịch: ${task.title}`,
            task.dueTime ? `Đến giờ thực hiện (${task.dueTime})` : 'Đã tới lịch hẹn',
          );
        }
      }
      audioEngine.playChime('reminder');
    };

    void checkReminders();
    const id = window.setInterval(() => {
      void checkReminders();
    }, 15_000);
    return () => window.clearInterval(id);
  }, [tasks.length, markReminderFired, settings.notificationsEnabled]);

  // Global keyboard shortcut: Ctrl+K focuses quick-add
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        quickAddRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (isLoading) {
    return (
      <div
        style={{
          height: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--color-text-muted)',
        }}
      >
        Đang tải dữ liệu...
      </div>
    );
  }

  const dismissToast = (taskId: string) => {
    setReminderToasts((prev) => prev.filter((t) => t.id !== taskId));
  };

  if (desktopState.mode === 'mini') {
    return (
      <>
        <MiniNoteWidget />
        <ReminderToastContainer
          activeToasts={reminderToasts}
          onDismiss={dismissToast}
          onSnooze={(id, mins) => {
            void snoozeTaskReminder(id, mins);
            dismissToast(id);
          }}
          onDone={(id) => {
            void toggleTaskComplete(id);
            dismissToast(id);
          }}
        />
      </>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw', overflow: 'hidden' }}>
      {desktopState.isDesktop && (
        <div className="desktop-titlebar app-drag-region">
          <span style={{ fontWeight: 600 }}>TickTick Lite</span>
          <div className="desktop-titlebar-controls app-no-drag">
            <button
              type="button"
              className="icon-btn"
              style={{ minWidth: 28, minHeight: 26 }}
              onClick={() => void switchDesktopMode('mini')}
              aria-label="Chuyển sang Mini Note"
              title="Mini Note (Ctrl+Shift+Space)"
            >
              <Minimize2 size={13} />
            </button>
            <button
              type="button"
              className="icon-btn"
              style={{ minWidth: 28, minHeight: 26 }}
              onClick={() => void minimizeDesktopWindow()}
              aria-label="Thu nhỏ cửa sổ"
            >
              <Minus size={14} />
            </button>
            <button
              type="button"
              className="icon-btn"
              style={{ minWidth: 28, minHeight: 26 }}
              onClick={() => void toggleMaximizeDesktopWindow()}
              aria-label="Phóng to / Khôi phục cửa sổ"
            >
              <Square size={12} />
            </button>
            <button
              type="button"
              className="icon-btn"
              style={{ minWidth: 28, minHeight: 26 }}
              onClick={() => void hideWindowToTray()}
              aria-label="Ẩn xuống System Tray"
              title="Ẩn xuống Tray"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      <div className="app-shell" style={{ flex: 1, minHeight: 0, height: 'auto' }}>
      <Sidebar
        isOpenMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="app-main">
        <div className="mobile-topbar">
          <button
            type="button"
            className="icon-btn"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Mở menu"
          >
            <Menu size={20} />
          </button>
          <span style={{ fontWeight: 700 }}>TickTick Lite</span>
          <button
            type="button"
            className="icon-btn"
            onClick={() => void switchDesktopMode('mini')}
            aria-label="Thu gọn Mini Note"
          >
            <Minimize2 size={18} />
          </button>
        </div>

        <div className="app-workspace">
          <main className="app-content">
            {activeView.type === 'calendar' ? (
              <CalendarView />
            ) : activeView.type === 'focus' ? (
              <FocusView />
            ) : (
              <TaskListView quickAddRef={quickAddRef} />
            )}
          </main>

          {activeView.type !== 'focus' && <TaskDetailPanel />}
        </div>

        <MiniFocusBar />
      </div>
      </div>

      <SettingsModal />

      <ReminderToastContainer
        activeToasts={reminderToasts}
        onDismiss={dismissToast}
        onSnooze={(id, mins) => {
          void snoozeTaskReminder(id, mins);
          dismissToast(id);
        }}
        onDone={(id) => {
          void toggleTaskComplete(id);
          dismissToast(id);
        }}
      />
    </div>
  );
};

export default App;
