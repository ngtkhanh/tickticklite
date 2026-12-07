import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useTaskStore } from '../../stores/useTaskStore';
import { Task } from '../../types/models';
import {
  addDays,
  getMonthGridDays,
  getWeekDays,
  parseLocalDateKey,
  toLocalDateKey,
} from '../../utils/date';

type CalendarMode = 'month' | 'week' | 'day';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 06:00 - 23:00

export const CalendarView: React.FC = () => {
  const { tasks, setSelectedTaskId, rescheduleTask, addTask } = useTaskStore();
  const [calMode, setCalMode] = useState<CalendarMode>('month');
  const [anchorKey, setAnchorKey] = useState<string>(() => toLocalDateKey(new Date()));
  const [quickPromptDate, setQuickPromptDate] = useState<{
    dateKey: string;
    timeHHmm: string | null;
  } | null>(null);
  const [quickTitle, setQuickTitle] = useState('');

  const todayKey = toLocalDateKey(new Date());
  const activeTasks = tasks.filter((t) => !t.completed);
  const anchorDate = parseLocalDateKey(anchorKey);

  const navigate = (delta: number) => {
    if (calMode === 'month') {
      const next = new Date(anchorDate.getFullYear(), anchorDate.getMonth() + delta, 1);
      setAnchorKey(toLocalDateKey(next));
    } else if (calMode === 'week') {
      setAnchorKey(addDays(anchorKey, delta * 7));
    } else {
      setAnchorKey(addDays(anchorKey, delta));
    }
  };

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDropOnSlot = async (
    e: React.DragEvent,
    dateKey: string,
    timeHHmm: string | null,
  ) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    if (!taskId) return;
    await rescheduleTask(taskId, dateKey, timeHHmm);
  };

  const handleQuickCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPromptDate || !quickTitle.trim()) return;
    const created = await addTask({
      title: quickTitle,
      dueDate: quickPromptDate.dateKey,
      dueTime: quickPromptDate.timeHHmm,
      reminderOffsetMinutes: quickPromptDate.timeHHmm ? 0 : null,
    });
    setQuickTitle('');
    setQuickPromptDate(null);
    setSelectedTaskId(created.id);
  };

  const monthDays = getMonthGridDays(anchorDate.getFullYear(), anchorDate.getMonth());
  const timeDays = calMode === 'week' ? getWeekDays(anchorKey) : [anchorKey];

  const headerTitle =
    calMode === 'month'
      ? anchorDate.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })
      : calMode === 'week'
        ? `Tuần ${timeDays[0].slice(5)} → ${timeDays[6].slice(5)}`
        : anchorDate.toLocaleDateString('vi-VN', {
            weekday: 'long',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
          });

  const renderTaskChip = (task: Task) => (
    <button
      key={task.id}
      type="button"
      draggable
      onDragStart={(e) => handleDragStart(e, task.id)}
      onClick={(e) => {
        e.stopPropagation();
        setSelectedTaskId(task.id);
      }}
      className="cal-chip"
      title={`${task.title}${task.dueTime ? ` (${task.dueTime})` : ''}`}
    >
      {task.dueTime ? `${task.dueTime} ` : ''}
      {task.title}
    </button>
  );

  return (
    <section aria-label="Lịch công việc">
      <div className="calendar-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <h1 className="view-title" style={{ textTransform: 'capitalize' }}>
            {headerTitle}
          </h1>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              className="icon-btn"
              onClick={() => navigate(-1)}
              aria-label="Khoảng trước"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setAnchorKey(todayKey)}
            >
              Hôm nay
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => navigate(1)}
              aria-label="Khoảng sau"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div className="segmented-control" role="tablist" aria-label="Chế độ xem lịch">
          {(['month', 'week', 'day'] as CalendarMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              role="tab"
              aria-selected={calMode === mode}
              className={`segmented-btn ${calMode === mode ? 'is-active' : ''}`}
              onClick={() => setCalMode(mode)}
            >
              {mode === 'month' ? 'Tháng' : mode === 'week' ? 'Tuần' : 'Ngày'}
            </button>
          ))}
        </div>
      </div>

      {quickPromptDate && (
        <form
          onSubmit={handleQuickCreateSubmit}
          className="quick-add-card"
          style={{ marginBottom: 14, flexDirection: 'row', alignItems: 'center' }}
        >
          <Plus size={16} color="var(--color-primary)" />
          <input
            className="quick-add-input"
            placeholder={`Thêm việc cho ${quickPromptDate.dateKey}${
              quickPromptDate.timeHHmm ? ` lúc ${quickPromptDate.timeHHmm}` : ''
            }...`}
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            autoFocus
          />
          <button type="submit" className="btn-primary">
            Lưu
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setQuickPromptDate(null)}
          >
            Hủy
          </button>
        </form>
      )}

      {calMode === 'month' ? (
        <div className="month-grid">
          {WEEKDAYS.map((day) => (
            <div key={day} className="month-weekday">
              {day}
            </div>
          ))}
          {monthDays.map((dateKey) => {
            const dt = parseLocalDateKey(dateKey);
            const isOutside = dt.getMonth() !== anchorDate.getMonth();
            const isToday = dateKey === todayKey;
            const dayTasks = activeTasks.filter((t) => t.dueDate === dateKey);

            return (
              <div
                key={dateKey}
                className={`month-cell ${isOutside ? 'is-outside' : ''} ${
                  isToday ? 'is-today' : ''
                }`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => void handleDropOnSlot(e, dateKey, null)}
                onClick={() => setQuickPromptDate({ dateKey, timeHHmm: null })}
              >
                <div className="month-cell-day">
                  <span>{dt.getDate()}</span>
                </div>
                {dayTasks.slice(0, 3).map(renderTaskChip)}
                {dayTasks.length > 3 && (
                  <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                    +{dayTasks.length - 3} việc khác
                  </span>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className="time-grid-wrapper"
          style={{ ['--cols' as string]: timeDays.length }}
        >
          <div className="time-grid-allday">
            <div className="time-hour-label">Cả ngày</div>
            {timeDays.map((dateKey) => {
              const allDay = activeTasks.filter((t) => t.dueDate === dateKey && !t.dueTime);
              return (
                <div
                  key={dateKey}
                  className="time-slot-cell"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => void handleDropOnSlot(e, dateKey, null)}
                  onClick={() => setQuickPromptDate({ dateKey, timeHHmm: null })}
                >
                  <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 2 }}>
                    {parseLocalDateKey(dateKey).toLocaleDateString('vi-VN', {
                      weekday: 'short',
                      day: '2-digit',
                      month: '2-digit',
                    })}
                  </div>
                  {allDay.map(renderTaskChip)}
                </div>
              );
            })}
          </div>

          {HOURS.map((hour) => {
            const hourStr = `${String(hour).padStart(2, '0')}:00`;
            return (
              <div key={hour} className="time-grid-row">
                <div className="time-hour-label">{hourStr}</div>
                {timeDays.map((dateKey) => {
                  const slotTasks = activeTasks.filter((t) => {
                    if (t.dueDate !== dateKey || !t.dueTime) return false;
                    return Number(t.dueTime.split(':')[0]) === hour;
                  });
                  return (
                    <div
                      key={`${dateKey}-${hour}`}
                      className="time-slot-cell"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => void handleDropOnSlot(e, dateKey, hourStr)}
                      onClick={() => setQuickPromptDate({ dateKey, timeHHmm: hourStr })}
                    >
                      {slotTasks.map(renderTaskChip)}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
