import React, { useState } from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Flame,
  Play,
  Repeat,
} from 'lucide-react';
import { Task, TaskList } from '../../types/models';
import { formatRelativeDateLabel, toLocalDateKey } from '../../utils/date';
import { getDailyStreak, isTaskCompletedOnDate } from '../../utils/taskRecurrence';

interface TaskItemProps {
  task: Task;
  list?: TaskList;
  isSelected: boolean;
  onToggleComplete: (id: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onSelect: (id: string) => void;
  onStartFocus: (id: string) => void;
}

const RECURRENCE_LABEL: Record<Task['recurrence'], string> = {
  none: '',
  daily: 'Hằng ngày',
  weekly: 'Hằng tuần',
  monthly: 'Hằng tháng',
};

export const TaskItem: React.FC<TaskItemProps> = ({
  task,
  list,
  isSelected,
  onToggleComplete,
  onToggleSubtask,
  onSelect,
  onStartFocus,
}) => {
  const todayKey = toLocalDateKey(new Date());
  const isCompletedToday = isTaskCompletedOnDate(task, todayKey);
  const isOverdue =
    !isCompletedToday &&
    task.recurrence !== 'daily' &&
    task.dueDate !== null &&
    task.dueDate < todayKey;

  const doneSubtasks = task.subtasks.filter((s) => s.completed).length;
  const streak = task.recurrence === 'daily' ? getDailyStreak(task, todayKey) : 0;

  const [subtasksExpanded, setSubtasksExpanded] = useState(
    task.subtasks.length > 0 && task.subtasks.length <= 6,
  );

  return (
    <div
      className={`task-card ${isSelected ? 'is-selected' : ''} ${
        isCompletedToday ? 'is-completed' : ''
      }`}
    >
      <div className="task-item-row">
        <button
          type="button"
          className={`task-checkbox ${isCompletedToday ? 'is-checked' : ''}`}
          data-priority={task.priority}
          onClick={() => onToggleComplete(task.id)}
          aria-label={`Đánh dấu hoàn thành ${task.title}`}
        >
          {isCompletedToday && <Check size={12} strokeWidth={3} />}
        </button>

        <button type="button" className="task-main" onClick={() => onSelect(task.id)}>
          <div className="task-title">{task.title}</div>
          <div className="task-badges">
            {task.dueDate && task.recurrence !== 'daily' && (
              <span className={isOverdue ? 'badge-overdue' : ''}>
                {formatRelativeDateLabel(task.dueDate, todayKey)}
                {task.dueTime ? ` · ${task.dueTime}` : ''}
              </span>
            )}
            {task.recurrence === 'daily' && task.dueTime && (
              <span>{task.dueTime}</span>
            )}
            {task.recurrence !== 'none' && (
              <span className="badge-pill is-daily">
                <Repeat size={11} aria-hidden="true" />
                <span>{RECURRENCE_LABEL[task.recurrence]}</span>
              </span>
            )}
            {streak > 0 && (
              <span className="badge-pill is-streak" title="Chuỗi ngày hoàn thành liên tiếp">
                <Flame size={11} aria-hidden="true" />
                <span>{streak} ngày</span>
              </span>
            )}
            {task.reminderOffsetMinutes !== null && task.dueTime && (
              <span title="Có nhắc nhở" aria-label="Có nhắc nhở">
                <Bell size={12} />
              </span>
            )}
            {task.subtasks.length > 0 && (
              <span className="badge-pill">
                {doneSubtasks}/{task.subtasks.length} bước
              </span>
            )}
            {list && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span className="list-dot" style={{ width: 7, height: 7, background: list.color }} />
                {list.name}
              </span>
            )}
          </div>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {task.subtasks.length > 0 && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => setSubtasksExpanded((v) => !v)}
              aria-label={subtasksExpanded ? 'Thu gọn việc con' : 'Mở rộng việc con'}
              aria-expanded={subtasksExpanded}
            >
              {subtasksExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
            </button>
          )}
          {!isCompletedToday && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => onStartFocus(task.id)}
              aria-label={`Tập trung Pomodoro cho ${task.title}`}
              title="Chạy Pomodoro cho việc này"
            >
              <Play size={15} />
            </button>
          )}
        </div>
      </div>

      {task.subtasks.length > 0 && subtasksExpanded && (
        <div className="inline-subtasks">
          {task.subtasks.map((sub) => (
            <div key={sub.id} className="inline-subtask-row">
              <button
                type="button"
                className={`task-checkbox ${sub.completed ? 'is-checked' : ''}`}
                style={{ width: 16, height: 16, marginTop: 0 }}
                onClick={() => onToggleSubtask(task.id, sub.id)}
                aria-label={`Hoàn thành bước ${sub.title}`}
              >
                {sub.completed && <Check size={10} strokeWidth={3} />}
              </button>
              <span
                style={{
                  textDecoration: sub.completed ? 'line-through' : 'none',
                  color: sub.completed ? 'var(--color-text-muted)' : 'var(--color-text-secondary)',
                }}
              >
                {sub.title}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
