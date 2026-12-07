import React, { useState } from 'react';
import { Bell, Calendar, Flag, ListChecks, Plus, Repeat, X } from 'lucide-react';
import { Priority, RecurrenceRule } from '../../types/models';
import { useTaskStore } from '../../stores/useTaskStore';
import { toLocalDateKey } from '../../utils/date';

interface QuickAddBarProps {
  defaultDueDate?: string | null;
  defaultListId?: string | null;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

export const QuickAddBar: React.FC<QuickAddBarProps> = ({
  defaultDueDate = toLocalDateKey(new Date()),
  defaultListId = null,
  inputRef,
}) => {
  const { addTask, lists } = useTaskStore();
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState<string>(defaultDueDate ?? '');
  const [dueTime, setDueTime] = useState<string>('');
  const [priority, setPriority] = useState<Priority>('none');
  const [recurrence, setRecurrence] = useState<RecurrenceRule>('none');
  const [listId, setListId] = useState<string>(defaultListId ?? '');
  const [reminderOffset, setReminderOffset] = useState<string>('0');

  const [showSubtasksInput, setShowSubtasksInput] = useState(false);
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [subtasksList, setSubtasksList] = useState<string[]>([]);

  const handleAddSubtaskDraft = () => {
    const trimmed = subtaskDraft.trim();
    if (!trimmed) return;
    setSubtasksList((prev) => [...prev, trimmed]);
    setSubtaskDraft('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const finalSubtasks = subtaskDraft.trim()
      ? [...subtasksList, subtaskDraft.trim()]
      : subtasksList;

    await addTask({
      title,
      dueDate: dueDate || (recurrence !== 'none' ? toLocalDateKey(new Date()) : null),
      dueTime: dueTime || null,
      priority,
      recurrence,
      listId: listId || defaultListId || null,
      reminderOffsetMinutes: dueTime ? Number(reminderOffset) : null,
      subtasks: finalSubtasks,
    });

    setTitle('');
    setDueTime('');
    setPriority('none');
    setSubtaskDraft('');
    setSubtasksList([]);
    setShowSubtasksInput(false);
  };

  return (
    <form className="quick-add-card" onSubmit={handleSubmit}>
      <div className="quick-add-row">
        <Plus size={18} color="var(--color-primary)" aria-hidden="true" />
        <label className="sr-only" htmlFor="quick-add-title">
          Thêm công việc mới
        </label>
        <input
          id="quick-add-title"
          ref={inputRef}
          className="quick-add-input"
          placeholder="Thêm việc cần làm hoặc tên checklist hằng ngày..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button type="submit" className="btn-primary">
          Thêm
        </button>
      </div>

      {showSubtasksInput && (
        <div className="quick-subtasks-box">
          {subtasksList.length > 0 && (
            <div className="quick-subtask-chips">
              {subtasksList.map((item, idx) => (
                <span key={`${item}-${idx}`} className="subtask-draft-pill">
                  <span>{item}</span>
                  <button
                    type="button"
                    aria-label={`Xóa việc con ${item}`}
                    onClick={() =>
                      setSubtasksList((prev) => prev.filter((_, i) => i !== idx))
                    }
                    style={{ display: 'inline-flex', alignItems: 'center' }}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: 6 }}>
            <label className="sr-only" htmlFor="quick-subtask-draft">
              Thêm việc con
            </label>
            <input
              id="quick-subtask-draft"
              className="field-input"
              style={{ padding: '5px 8px', fontSize: 13 }}
              placeholder="Nhập từng việc con (bấm + để thêm nhiều việc)..."
              value={subtaskDraft}
              onChange={(e) => setSubtaskDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSubtaskDraft();
                }
              }}
            />
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '4px 10px', fontSize: 12 }}
              onClick={handleAddSubtaskDraft}
            >
              + Thêm bước
            </button>
          </div>
        </div>
      )}

      <div className="quick-add-meta">
        <label className="meta-chip">
          <Calendar size={13} aria-hidden="true" />
          <span className="sr-only">Ngày hạn</span>
          <input
            type="date"
            aria-label="Ngày hạn"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </label>

        <label className="meta-chip">
          <span>Giờ:</span>
          <input
            type="time"
            aria-label="Giờ thực hiện"
            value={dueTime}
            onChange={(e) => setDueTime(e.target.value)}
          />
        </label>

        {dueTime && (
          <label className="meta-chip">
            <Bell size={13} aria-hidden="true" />
            <select
              aria-label="Nhắc trước"
              value={reminderOffset}
              onChange={(e) => setReminderOffset(e.target.value)}
            >
              <option value="0">Đúng giờ</option>
              <option value="5">Trước 5 phút</option>
              <option value="15">Trước 15 phút</option>
              <option value="30">Trước 30 phút</option>
            </select>
          </label>
        )}

        <label className={`meta-chip ${recurrence !== 'none' ? 'is-highlighted' : ''}`}>
          <Repeat size={13} aria-hidden="true" />
          <select
            aria-label="Lặp lại"
            value={recurrence}
            onChange={(e) => setRecurrence(e.target.value as RecurrenceRule)}
          >
            <option value="none">Không lặp</option>
            <option value="daily">Lặp hằng ngày</option>
            <option value="weekly">Lặp hằng tuần</option>
            <option value="monthly">Lặp hằng tháng</option>
          </select>
        </label>

        <label className="meta-chip">
          <Flag size={13} aria-hidden="true" />
          <select
            aria-label="Độ ưu tiên"
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
          >
            <option value="none">Ưu tiên</option>
            <option value="low">Thấp</option>
            <option value="medium">Trung bình</option>
            <option value="high">Cao</option>
          </select>
        </label>

        <label className="meta-chip">
          <select
            aria-label="Danh sách"
            value={listId}
            onChange={(e) => setListId(e.target.value)}
          >
            <option value="">Inbox</option>
            {lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className={`meta-chip ${showSubtasksInput || subtasksList.length > 0 ? 'is-highlighted' : ''}`}
          onClick={() => setShowSubtasksInput((v) => !v)}
        >
          <ListChecks size={13} aria-hidden="true" />
          <span>
            Việc con{subtasksList.length > 0 ? ` (${subtasksList.length})` : ''}
          </span>
        </button>
      </div>
    </form>
  );
};
