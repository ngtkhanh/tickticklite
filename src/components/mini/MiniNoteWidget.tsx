import React, { useState } from 'react';
import {
  Check,
  Maximize2,
  Minus,
  Pause,
  Pin,
  PinOff,
  Play,
  Plus,
  Repeat,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useTaskStore } from '../../stores/useTaskStore';
import { useTimerStore } from '../../stores/useTimerStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { formatTimeMinutes, toLocalDateKey } from '../../utils/date';
import { hideWindowToTray } from '../../services/desktopBridge';
import { isTaskCompletedOnDate, shouldShowTaskInToday } from '../../utils/taskRecurrence';

export const MiniNoteWidget: React.FC = () => {
  const { tasks, addTask, toggleTaskComplete } = useTaskStore();
  const { status, remainingSeconds, start, pause, setLinkedTask, setMode } = useTimerStore();
  const {
    settings,
    desktopState,
    audioChannels,
    audioMuted,
    switchDesktopMode,
    toggleMiniAlwaysOnTop,
    toggleAnyAudioQuick,
  } = useSettingsStore();

  const [quickTitle, setQuickTitle] = useState('');
  const [repeatDaily, setRepeatDaily] = useState(false);

  const todayKey = toLocalDateKey(new Date());
  const todayTasks = tasks.filter((t) => shouldShowTaskInToday(t, todayKey));
  const pendingCount = todayTasks.filter((t) => !isTaskCompletedOnDate(t, todayKey)).length;
  const hasAudioActive = !audioMuted && audioChannels.some((c) => c.enabled);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    await addTask({
      title: quickTitle,
      dueDate: todayKey,
      recurrence: repeatDaily ? 'daily' : 'none',
    });
    setQuickTitle('');
  };

  const todayDisplay = new Date().toLocaleDateString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  });

  return (
    <main
      className={`mini-widget ${settings.miniTranslucent ? 'is-translucent' : ''}`}
      aria-label="Mini Sticky Note To-Do"
    >
      <header className="mini-header app-drag-region">
        <div className="mini-header-title" style={{ flex: 1 }}>
          <span>Hôm nay · {todayDisplay}</span>
          <span
            style={{
              fontSize: 11,
              padding: '1px 6px',
              borderRadius: 999,
              background: 'var(--color-primary-soft)',
              color: 'var(--color-primary)',
            }}
          >
            {pendingCount}
          </span>
        </div>

        <div className="mini-header-actions app-no-drag">
          <button
            type="button"
            className="icon-btn"
            style={{ minWidth: 28, minHeight: 28 }}
            onClick={() => void toggleMiniAlwaysOnTop()}
            aria-label={desktopState.alwaysOnTop ? 'Bỏ ghim nổi' : 'Ghim nổi trên cùng'}
            title={desktopState.alwaysOnTop ? 'Đang ghim nổi' : 'Ghim nổi trên cùng'}
          >
            {desktopState.alwaysOnTop ? (
              <Pin size={14} color="var(--color-primary)" />
            ) : (
              <PinOff size={14} />
            )}
          </button>

          <button
            type="button"
            className="icon-btn"
            style={{ minWidth: 28, minHeight: 28 }}
            onClick={() => void switchDesktopMode('full')}
            aria-label="Mở rộng về giao diện đầy đủ"
            title="Mở rộng Full App"
          >
            <Maximize2 size={14} />
          </button>

          {desktopState.isDesktop && (
            <button
              type="button"
              className="icon-btn"
              style={{ minWidth: 28, minHeight: 28 }}
              onClick={() => void hideWindowToTray()}
              aria-label="Ẩn xuống khay hệ thống"
              title="Ẩn xuống Tray"
            >
              <Minus size={14} />
            </button>
          )}
        </div>
      </header>

      <form className="mini-quick-add" onSubmit={handleQuickAdd}>
        <label className="sr-only" htmlFor="mini-quick-input">
          Thêm nhanh việc hôm nay
        </label>
        <input
          id="mini-quick-input"
          placeholder="Thêm việc hôm nay..."
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
        />
        <button
          type="button"
          className="icon-btn"
          style={{
            minWidth: 30,
            minHeight: 30,
            background: repeatDaily ? 'var(--color-primary-soft)' : 'transparent',
            color: repeatDaily ? 'var(--color-primary)' : 'var(--color-text-muted)',
          }}
          onClick={() => setRepeatDaily((v) => !v)}
          aria-pressed={repeatDaily}
          aria-label="Bật lặp hằng ngày khi thêm nhanh"
          title="Lặp hằng ngày"
        >
          <Repeat size={14} />
        </button>
        <button
          type="submit"
          className="btn-primary"
          style={{ padding: '6px 10px' }}
          aria-label="Thêm việc"
        >
          <Plus size={15} />
        </button>
      </form>

      <div className="mini-task-list">
        {todayTasks.length === 0 ? (
          <div className="empty-state" style={{ padding: '24px 12px', fontSize: 13 }}>
            Hôm nay chưa có việc nào!
          </div>
        ) : (
          todayTasks.map((task) => {
            const doneToday = isTaskCompletedOnDate(task, todayKey);
            const isOverdue =
              !doneToday &&
              task.recurrence !== 'daily' &&
              task.dueDate !== null &&
              task.dueDate < todayKey;
            return (
              <div
                key={task.id}
                className={`mini-task-row ${doneToday ? 'is-done' : ''}`}
              >
                <button
                  type="button"
                  className={`task-checkbox ${doneToday ? 'is-checked' : ''}`}
                  data-priority={task.priority}
                  onClick={() => void toggleTaskComplete(task.id, todayKey)}
                  aria-label={`Hoàn thành ${task.title}`}
                >
                  {doneToday && <Check size={11} strokeWidth={3} />}
                </button>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 500,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      textDecoration: doneToday ? 'line-through' : 'none',
                    }}
                    title={task.title}
                  >
                    {task.title}
                  </div>
                  {(task.dueTime || isOverdue || task.recurrence === 'daily') && (
                    <div
                      style={{
                        fontSize: 11,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        color: isOverdue ? 'var(--color-danger)' : 'var(--color-text-muted)',
                      }}
                    >
                      {isOverdue && <span>Quá hạn</span>}
                      {task.dueTime && <span>{task.dueTime}</span>}
                      {task.recurrence === 'daily' && (
                        <span style={{ color: 'var(--color-primary)' }}>Hằng ngày</span>
                      )}
                    </div>
                  )}
                </div>
                {!doneToday && (
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ minWidth: 26, minHeight: 26 }}
                    onClick={() => {
                      setLinkedTask(task.id);
                      setMode('work', settings);
                      start(Date.now(), settings);
                    }}
                    aria-label={`Chạy Pomodoro cho ${task.title}`}
                    title="Focus việc này"
                  >
                    <Play size={12} />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      <footer className="mini-footer-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="btn-primary"
            style={{ padding: '5px 10px', fontSize: 12 }}
            onClick={() => (status === 'running' ? pause() : start(Date.now(), settings))}
            aria-label={status === 'running' ? 'Tạm dừng Pomodoro' : 'Bắt đầu Pomodoro'}
          >
            {status === 'running' ? <Pause size={13} /> : <Play size={13} />}
            <span style={{ fontFamily: 'var(--font-mono)' }}>
              {formatTimeMinutes(remainingSeconds)}
            </span>
          </button>
        </div>

        <button
          type="button"
          className="btn-secondary"
          style={{ padding: '5px 10px', fontSize: 12 }}
          onClick={() => void toggleAnyAudioQuick()}
          aria-label="Bật tắt White Noise"
        >
          {hasAudioActive ? (
            <Volume2 size={14} color="var(--color-primary)" />
          ) : (
            <VolumeX size={14} />
          )}
          <span>{hasAudioActive ? 'Noise ON' : 'Noise OFF'}</span>
        </button>
      </footer>
    </main>
  );
};
