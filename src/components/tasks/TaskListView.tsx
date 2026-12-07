import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronRight, Repeat, Sparkles } from 'lucide-react';
import { useTaskStore } from '../../stores/useTaskStore';
import { useTimerStore } from '../../stores/useTimerStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { Task } from '../../types/models';
import { addDays, formatRelativeDateLabel, toLocalDateKey } from '../../utils/date';
import { isTaskCompletedOnDate } from '../../utils/taskRecurrence';
import { QuickAddBar } from './QuickAddBar';
import { TaskItem } from './TaskItem';

interface TaskListViewProps {
  quickAddRef?: React.RefObject<HTMLInputElement | null>;
}

export const TaskListView: React.FC<TaskListViewProps> = ({ quickAddRef }) => {
  const {
    lists,
    activeView,
    selectedTaskId,
    setSelectedTaskId,
    setActiveView,
    addTask,
    toggleTaskComplete,
    toggleSubtask,
    getVisibleTasks,
  } = useTaskStore();
  const { setLinkedTask, setMode, start } = useTimerStore();
  const { settings } = useSettingsStore();

  const [showCompletedToday, setShowCompletedToday] = useState(true);

  const todayKey = toLocalDateKey(new Date());
  const visibleTasks = getVisibleTasks(todayKey);
  const listMap = new Map(lists.map((l) => [l.id, l]));

  let heading = 'Hôm nay';
  let subtitle = new Date().toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  if (activeView.type === 'next7days') {
    heading = '7 ngày tới';
    subtitle = 'Lịch trình tuần này và các việc cần làm';
  } else if (activeView.type === 'all') {
    heading = 'Tất cả công việc';
    subtitle = `${visibleTasks.length} công việc`;
  } else if (activeView.type === 'completed') {
    heading = 'Đã hoàn thành';
    subtitle = `${visibleTasks.length} việc đã từng hoàn thành`;
  } else if (activeView.type === 'list') {
    const found = listMap.get(activeView.listId);
    heading = found ? found.name : 'Danh sách';
    subtitle = `${visibleTasks.length} công việc`;
  }

  const handleStartFocus = (taskId: string) => {
    setLinkedTask(taskId);
    setMode('work', settings);
    start(Date.now(), settings);
    setActiveView({ type: 'focus' });
  };

  const handleCreateSampleDailyChecklist = async () => {
    const created = await addTask({
      title: 'Checklist mỗi ngày',
      dueDate: todayKey,
      recurrence: 'daily',
      subtasks: ['Uống đủ nước', 'Kiểm tra lịch công việc', 'Đọc sách 20 phút'],
    });
    setSelectedTaskId(created.id);
  };

  // Separate active vs completed-today items (keeping completed items visible right here!)
  const doneTodayOrCompleted: Task[] = [];
  const overdueTasks: Task[] = [];
  const groupedByDate = new Map<string, Task[]>();
  const dailyActiveTasks: Task[] = [];
  const unscheduledTasks: Task[] = [];

  for (const task of visibleTasks) {
    if (activeView.type === 'completed') {
      doneTodayOrCompleted.push(task);
      continue;
    }

    if (isTaskCompletedOnDate(task, todayKey)) {
      doneTodayOrCompleted.push(task);
      continue;
    }

    if (task.recurrence === 'daily') {
      dailyActiveTasks.push(task);
    } else if (!task.dueDate) {
      unscheduledTasks.push(task);
    } else if (task.dueDate < todayKey) {
      overdueTasks.push(task);
    } else {
      groupedByDate.set(task.dueDate, [...(groupedByDate.get(task.dueDate) ?? []), task]);
    }
  }

  const sortedDateKeys = Array.from(groupedByDate.keys()).sort();

  const defaultDate =
    activeView.type === 'today'
      ? todayKey
      : activeView.type === 'next7days'
        ? addDays(todayKey, 1)
        : null;

  const totalCount = visibleTasks.length;
  const doneCount = doneTodayOrCompleted.length;
  const progressPercent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return (
    <section aria-label={heading}>
      <header className="view-header">
        <div>
          <h1 className="view-title">{heading}</h1>
          <p className="view-subtitle">{subtitle}</p>
        </div>

        {activeView.type !== 'completed' && totalCount > 0 && (
          <div className="today-progress-pill" aria-label="Tiến độ hôm nay">
            <div className="today-progress-meta">
              <span>Tiến độ</span>
              <span>
                {doneCount}/{totalCount} ({progressPercent}%)
              </span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>
        )}
      </header>

      {activeView.type !== 'completed' && (
        <QuickAddBar
          defaultDueDate={defaultDate}
          defaultListId={activeView.type === 'list' ? activeView.listId : null}
          inputRef={quickAddRef}
        />
      )}

      {visibleTasks.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon" aria-hidden="true">
            <Sparkles size={22} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--color-text-primary)' }}>
              {activeView.type === 'completed'
                ? 'Chưa có công việc nào hoàn thành'
                : 'Danh sách hôm nay đang trống'}
            </div>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--color-text-muted)', maxWidth: 420 }}>
              {activeView.type === 'completed'
                ? 'Khi bạn đánh dấu tích hoàn thành công việc, lịch sử sẽ được lưu lại tại đây.'
                : 'Chọn "Lặp hằng ngày" và thêm "Việc con" ở thanh phía trên để tạo checklist lặp lại mỗi ngày (tích xong vẫn giữ hiển thị để theo dõi).'}
            </p>
          </div>
          {activeView.type !== 'completed' && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void handleCreateSampleDailyChecklist()}
            >
              <Repeat size={14} />
              <span>Tạo mẫu Checklist hằng ngày</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {overdueTasks.length > 0 && (
            <div className="task-group">
              <div className="task-group-header">
                <h2 className="task-group-title is-overdue">Quá hạn ({overdueTasks.length})</h2>
              </div>
              <div className="task-list">
                {overdueTasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    list={task.listId ? listMap.get(task.listId) : undefined}
                    isSelected={selectedTaskId === task.id}
                    onToggleComplete={(id) => void toggleTaskComplete(id, todayKey)}
                    onToggleSubtask={(tid, sid) => void toggleSubtask(tid, sid, todayKey)}
                    onSelect={setSelectedTaskId}
                    onStartFocus={handleStartFocus}
                  />
                ))}
              </div>
            </div>
          )}

          {dailyActiveTasks.length > 0 && (
            <div className="task-group">
              <div className="task-group-header">
                <h2 className="task-group-title">
                  <Repeat size={13} aria-hidden="true" />
                  <span>Việc lặp hằng ngày ({dailyActiveTasks.length})</span>
                </h2>
              </div>
              <div className="task-list">
                {dailyActiveTasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    list={task.listId ? listMap.get(task.listId) : undefined}
                    isSelected={selectedTaskId === task.id}
                    onToggleComplete={(id) => void toggleTaskComplete(id, todayKey)}
                    onToggleSubtask={(tid, sid) => void toggleSubtask(tid, sid, todayKey)}
                    onSelect={setSelectedTaskId}
                    onStartFocus={handleStartFocus}
                  />
                ))}
              </div>
            </div>
          )}

          {sortedDateKeys.map((dateKey) => {
            const group = groupedByDate.get(dateKey) ?? [];
            return (
              <div key={dateKey} className="task-group">
                <div className="task-group-header">
                  <h2 className="task-group-title">
                    {formatRelativeDateLabel(dateKey, todayKey)} ({group.length})
                  </h2>
                </div>
                <div className="task-list">
                  {group.map((task) => (
                    <TaskItem
                      key={task.id}
                      task={task}
                      list={task.listId ? listMap.get(task.listId) : undefined}
                      isSelected={selectedTaskId === task.id}
                      onToggleComplete={(id) => void toggleTaskComplete(id, todayKey)}
                      onToggleSubtask={(tid, sid) => void toggleSubtask(tid, sid, todayKey)}
                      onSelect={setSelectedTaskId}
                      onStartFocus={handleStartFocus}
                    />
                  ))}
                </div>
              </div>
            );
          })}

          {unscheduledTasks.length > 0 && (
            <div className="task-group">
              <div className="task-group-header">
                <h2 className="task-group-title">Chưa xếp ngày ({unscheduledTasks.length})</h2>
              </div>
              <div className="task-list">
                {unscheduledTasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    list={task.listId ? listMap.get(task.listId) : undefined}
                    isSelected={selectedTaskId === task.id}
                    onToggleComplete={(id) => void toggleTaskComplete(id, todayKey)}
                    onToggleSubtask={(tid, sid) => void toggleSubtask(tid, sid, todayKey)}
                    onSelect={setSelectedTaskId}
                    onStartFocus={handleStartFocus}
                  />
                ))}
              </div>
            </div>
          )}

          {doneTodayOrCompleted.length > 0 && (
            <div className="task-group">
              <div className="task-group-header">
                <button
                  type="button"
                  className="task-group-title is-done-group"
                  onClick={() => setShowCompletedToday((v) => !v)}
                  aria-expanded={showCompletedToday}
                >
                  {showCompletedToday ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <CheckCircle2 size={13} aria-hidden="true" />
                  <span>
                    {activeView.type === 'completed'
                      ? `Tất cả đã hoàn thành (${doneTodayOrCompleted.length})`
                      : `Đã xong hôm nay (${doneTodayOrCompleted.length})`}
                  </span>
                </button>
              </div>
              {showCompletedToday && (
                <div className="task-list">
                  {doneTodayOrCompleted.map((task) => (
                    <TaskItem
                      key={task.id}
                      task={task}
                      list={task.listId ? listMap.get(task.listId) : undefined}
                      isSelected={selectedTaskId === task.id}
                      onToggleComplete={(id) => void toggleTaskComplete(id, todayKey)}
                      onToggleSubtask={(tid, sid) => void toggleSubtask(tid, sid, todayKey)}
                      onSelect={setSelectedTaskId}
                      onStartFocus={handleStartFocus}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
};
