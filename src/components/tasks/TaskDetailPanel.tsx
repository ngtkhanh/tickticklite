import React, { useState } from 'react';
import { Check, Plus, Timer, Trash2, X } from 'lucide-react';
import { useTaskStore } from '../../stores/useTaskStore';
import { useTimerStore } from '../../stores/useTimerStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { Priority, RecurrenceRule } from '../../types/models';

export const TaskDetailPanel: React.FC = () => {
  const {
    tasks,
    lists,
    selectedTaskId,
    setSelectedTaskId,
    updateTask,
    deleteTask,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
    setActiveView,
  } = useTaskStore();
  const { setLinkedTask, setMode, start } = useTimerStore();
  const { settings } = useSettingsStore();

  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  const task = tasks.find((t) => t.id === selectedTaskId);
  if (!task) return null;

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim()) return;
    await addSubtask(task.id, newSubtaskTitle);
    setNewSubtaskTitle('');
  };

  return (
    <aside className="detail-panel" aria-label="Chi tiết công việc">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--color-text-muted)' }}>
          Chi tiết công việc
        </span>
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => void deleteTask(task.id)}
            aria-label="Xóa công việc"
            title="Xóa công việc"
          >
            <Trash2 size={16} color="var(--color-danger)" />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setSelectedTaskId(null)}
            aria-label="Đóng chi tiết"
          >
            <X size={17} />
          </button>
        </div>
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="detail-title">
          Tiêu đề
        </label>
        <input
          id="detail-title"
          className="field-input"
          value={task.title}
          onChange={(e) => void updateTask(task.id, { title: e.target.value })}
        />
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="detail-notes">
          Ghi chú
        </label>
        <textarea
          id="detail-notes"
          className="field-textarea"
          placeholder="Thêm mô tả hoặc ghi chú..."
          value={task.notes}
          onChange={(e) => void updateTask(task.id, { notes: e.target.value })}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div className="field-group">
          <label className="field-label" htmlFor="detail-date">
            Ngày
          </label>
          <input
            id="detail-date"
            type="date"
            className="field-input"
            value={task.dueDate ?? ''}
            onChange={(e) =>
              void updateTask(task.id, { dueDate: e.target.value || null })
            }
          />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="detail-time">
            Giờ
          </label>
          <input
            id="detail-time"
            type="time"
            className="field-input"
            value={task.dueTime ?? ''}
            onChange={(e) =>
              void updateTask(task.id, {
                dueTime: e.target.value || null,
                reminderOffsetMinutes:
                  e.target.value && task.reminderOffsetMinutes === null
                    ? 0
                    : task.reminderOffsetMinutes,
              })
            }
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div className="field-group">
          <label className="field-label" htmlFor="detail-reminder">
            Nhắc nhở
          </label>
          <select
            id="detail-reminder"
            className="field-select"
            value={task.reminderOffsetMinutes === null ? 'off' : String(task.reminderOffsetMinutes)}
            onChange={(e) =>
              void updateTask(task.id, {
                reminderOffsetMinutes: e.target.value === 'off' ? null : Number(e.target.value),
              })
            }
          >
            <option value="off">Tắt</option>
            <option value="0">Đúng giờ</option>
            <option value="5">Trước 5 phút</option>
            <option value="15">Trước 15 phút</option>
            <option value="30">Trước 30 phút</option>
          </select>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="detail-recurrence">
            Lặp lại
          </label>
          <select
            id="detail-recurrence"
            className="field-select"
            value={task.recurrence}
            onChange={(e) =>
              void updateTask(task.id, { recurrence: e.target.value as RecurrenceRule })
            }
          >
            <option value="none">Không lặp</option>
            <option value="daily">Hằng ngày</option>
            <option value="weekly">Hằng tuần</option>
            <option value="monthly">Hằng tháng</option>
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div className="field-group">
          <label className="field-label" htmlFor="detail-priority">
            Ưu tiên
          </label>
          <select
            id="detail-priority"
            className="field-select"
            value={task.priority}
            onChange={(e) =>
              void updateTask(task.id, { priority: e.target.value as Priority })
            }
          >
            <option value="none">Không</option>
            <option value="low">Thấp</option>
            <option value="medium">Trung bình</option>
            <option value="high">Cao</option>
          </select>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="detail-list">
            Danh sách
          </label>
          <select
            id="detail-list"
            className="field-select"
            value={task.listId ?? ''}
            onChange={(e) =>
              void updateTask(task.id, { listId: e.target.value || null })
            }
          >
            <option value="">Inbox</option>
            {lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field-group">
        <span className="field-label">Các bước nhỏ (Subtasks)</span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {task.subtasks.map((sub) => (
            <div key={sub.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className={`task-checkbox ${sub.completed ? 'is-checked' : ''}`}
                style={{ width: 16, height: 16, marginTop: 0 }}
                onClick={() => void toggleSubtask(task.id, sub.id)}
                aria-label={`Đánh dấu bước ${sub.title}`}
              >
                {sub.completed && <Check size={10} strokeWidth={3} />}
              </button>
              <span
                style={{
                  flex: 1,
                  fontSize: 13,
                  textDecoration: sub.completed ? 'line-through' : 'none',
                  color: sub.completed ? 'var(--color-text-muted)' : 'inherit',
                }}
              >
                {sub.title}
              </span>
              <button
                type="button"
                className="icon-btn"
                style={{ minWidth: 24, minHeight: 24 }}
                onClick={() => void deleteSubtask(task.id, sub.id)}
                aria-label={`Xóa bước ${sub.title}`}
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddSubtask} style={{ display: 'flex', gap: 6, marginTop: 4 }}>
          <label className="sr-only" htmlFor="subtask-input">
            Thêm bước nhỏ
          </label>
          <input
            id="subtask-input"
            className="field-input"
            placeholder="Thêm bước nhỏ..."
            value={newSubtaskTitle}
            onChange={(e) => setNewSubtaskTitle(e.target.value)}
          />
          <button type="submit" className="btn-secondary" aria-label="Thêm bước">
            <Plus size={15} />
          </button>
        </form>
      </div>

      <button
        type="button"
        className="btn-primary"
        onClick={() => {
          setLinkedTask(task.id);
          setMode('work', settings);
          start(Date.now(), settings);
          setActiveView({ type: 'focus' });
        }}
      >
        <Timer size={16} />
        <span>Bắt đầu Pomodoro cho việc này</span>
      </button>
    </aside>
  );
};
