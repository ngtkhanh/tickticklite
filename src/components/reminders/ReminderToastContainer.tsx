import React from 'react';
import { Bell, Check, Clock, X } from 'lucide-react';
import { Task } from '../../types/models';

interface ReminderToastContainerProps {
  activeToasts: Task[];
  onDismiss: (taskId: string) => void;
  onSnooze: (taskId: string, minutes: number) => void;
  onDone: (taskId: string) => void;
}

export const ReminderToastContainer: React.FC<ReminderToastContainerProps> = ({
  activeToasts,
  onDismiss,
  onSnooze,
  onDone,
}) => {
  if (activeToasts.length === 0) return null;

  return (
    <div className="toast-stack" role="region" aria-label="Thông báo nhắc lịch">
      {activeToasts.map((task) => (
        <div key={task.id} className="reminder-toast">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 13 }}>
              <Bell size={15} color="var(--color-primary)" />
              <span>Nhắc lịch công việc</span>
            </div>
            <button
              type="button"
              className="icon-btn"
              style={{ minWidth: 24, minHeight: 24 }}
              onClick={() => onDismiss(task.id)}
              aria-label="Đóng thông báo"
            >
              <X size={14} />
            </button>
          </div>

          <div style={{ fontWeight: 600 }}>{task.title}</div>
          {task.dueTime && (
            <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
              Lúc {task.dueTime}
            </div>
          )}

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn-primary"
              style={{ padding: '5px 10px', fontSize: 12 }}
              onClick={() => onDone(task.id)}
            >
              <Check size={13} />
              <span>Xong</span>
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '5px 10px', fontSize: 12 }}
              onClick={() => onSnooze(task.id, 10)}
            >
              <Clock size={13} />
              <span>Hoãn 10 phút</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
