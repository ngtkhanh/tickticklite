import React, { useState } from 'react';
import {
  Calendar,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  ListTodo,
  Minimize2,
  Moon,
  Plus,
  Settings,
  Sun,
  Timer,
  Trash2,
} from 'lucide-react';
import { useTaskStore } from '../../stores/useTaskStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { toLocalDateKey } from '../../utils/date';
import { isTaskCompletedOnDate, shouldShowTaskInToday } from '../../utils/taskRecurrence';

interface SidebarProps {
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

const LIST_COLORS = ['#0d9488', '#3b6ff5', '#ea580c', '#e11d48', '#8b5cf6', '#06b6d4'];

export const Sidebar: React.FC<SidebarProps> = ({ isOpenMobile, onCloseMobile }) => {
  const { tasks, lists, activeView, setActiveView, addList, deleteList } = useTaskStore();
  const { settings, updateSettings, switchDesktopMode, setSettingsOpen } = useSettingsStore();

  const [creatingList, setCreatingList] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListColor, setNewListColor] = useState(LIST_COLORS[0]);

  const todayKey = toLocalDateKey(new Date());
  const activeTasks = tasks.filter((t) => !t.completed && !isTaskCompletedOnDate(t, todayKey));
  const todayCount = tasks.filter(
    (t) => shouldShowTaskInToday(t, todayKey) && !isTaskCompletedOnDate(t, todayKey),
  ).length;
  const allCount = activeTasks.length;

  const handleSelectView = (view: Parameters<typeof setActiveView>[0]) => {
    setActiveView(view);
    onCloseMobile();
  };

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    await addList(newListName, newListColor);
    setNewListName('');
    setCreatingList(false);
  };

  const cycleTheme = () => {
    const nextTheme = settings.theme === 'dark' ? 'light' : 'dark';
    void updateSettings({ theme: nextTheme });
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpenMobile ? 'is-open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside
        className={`app-sidebar ${isOpenMobile ? 'is-open' : ''}`}
        aria-label="Điều hướng chính"
      >
        <div className="sidebar-header">
          <div className="brand-mark">
            <span className="brand-badge" aria-hidden="true">
              <CheckSquare size={16} />
            </span>
            <span>TickTick Lite</span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={cycleTheme}
            aria-label="Đổi giao diện sáng/tối"
            title="Đổi giao diện sáng/tối"
          >
            {settings.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>

        <nav className="sidebar-nav">
          <div>
            <button
              type="button"
              className="mini-mode-trigger"
              onClick={() => void switchDesktopMode('mini')}
              title="Thu gọn thành Sticky Note ở góc màn hình (Ctrl+Shift+Space)"
            >
              <Minimize2 size={15} />
              <span>Thu gọn Mini Note</span>
            </button>

            <div className="nav-section-header">Công việc</div>
            <button
              type="button"
              className={`nav-item ${activeView.type === 'today' ? 'is-active' : ''}`}
              onClick={() => handleSelectView({ type: 'today' })}
            >
              <span className="nav-item-left">
                <CheckCircle2 size={16} />
                <span className="nav-item-label">Hôm nay</span>
              </span>
              <span className="nav-count">{todayCount}</span>
            </button>

            <button
              type="button"
              className={`nav-item ${activeView.type === 'next7days' ? 'is-active' : ''}`}
              onClick={() => handleSelectView({ type: 'next7days' })}
            >
              <span className="nav-item-left">
                <CalendarDays size={16} />
                <span className="nav-item-label">7 ngày tới</span>
              </span>
            </button>

            <button
              type="button"
              className={`nav-item ${activeView.type === 'all' ? 'is-active' : ''}`}
              onClick={() => handleSelectView({ type: 'all' })}
            >
              <span className="nav-item-left">
                <ListTodo size={16} />
                <span className="nav-item-label">Tất cả</span>
              </span>
              <span className="nav-count">{allCount}</span>
            </button>

            <button
              type="button"
              className={`nav-item ${activeView.type === 'completed' ? 'is-active' : ''}`}
              onClick={() => handleSelectView({ type: 'completed' })}
            >
              <span className="nav-item-left">
                <CheckSquare size={16} />
                <span className="nav-item-label">Đã hoàn thành</span>
              </span>
            </button>
          </div>

          <div>
            <div className="nav-section-header">Lịch & Tập trung</div>
            <button
              type="button"
              className={`nav-item ${activeView.type === 'calendar' ? 'is-active' : ''}`}
              onClick={() => handleSelectView({ type: 'calendar' })}
            >
              <span className="nav-item-left">
                <Calendar size={16} />
                <span className="nav-item-label">Lịch (Calendar)</span>
              </span>
            </button>

            <button
              type="button"
              className={`nav-item ${activeView.type === 'focus' ? 'is-active' : ''}`}
              onClick={() => handleSelectView({ type: 'focus' })}
            >
              <span className="nav-item-left">
                <Timer size={16} />
                <span className="nav-item-label">Pomodoro & Noise</span>
              </span>
            </button>
          </div>

          <div>
            <div className="nav-section-header">
              <span>Danh sách</span>
              <button
                type="button"
                className="icon-btn"
                style={{ minWidth: 24, minHeight: 24 }}
                onClick={() => setCreatingList((v) => !v)}
                aria-label="Thêm danh sách mới"
              >
                <Plus size={14} />
              </button>
            </div>

            {creatingList && (
              <form
                onSubmit={handleCreateList}
                style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 8 }}
              >
                <label className="sr-only" htmlFor="new-list-input">
                  Tên danh sách mới
                </label>
                <input
                  id="new-list-input"
                  className="field-input"
                  placeholder="Tên danh sách..."
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  autoFocus
                />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {LIST_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setNewListColor(color)}
                        aria-label={`Chọn màu ${color}`}
                        style={{
                          width: 16,
                          height: 16,
                          borderRadius: '50%',
                          background: color,
                          outline: newListColor === color ? '2px solid var(--color-text-primary)' : 'none',
                        }}
                      />
                    ))}
                  </div>
                  <button type="submit" className="btn-primary" style={{ padding: '4px 10px', fontSize: 12 }}>
                    Lưu
                  </button>
                </div>
              </form>
            )}

            {lists.map((list) => {
              const count = activeTasks.filter((t) => t.listId === list.id).length;
              const isSelected = activeView.type === 'list' && activeView.listId === list.id;
              return (
                <div key={list.id} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button
                    type="button"
                    className={`nav-item ${isSelected ? 'is-active' : ''}`}
                    onClick={() => handleSelectView({ type: 'list', listId: list.id })}
                  >
                    <span className="nav-item-left">
                      <span className="list-dot" style={{ background: list.color }} />
                      <span className="nav-item-label">{list.name}</span>
                    </span>
                    <span className="nav-count">{count}</span>
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ minWidth: 26, minHeight: 26 }}
                    onClick={() => void deleteList(list.id)}
                    aria-label={`Xóa danh sách ${list.name}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="nav-item"
            onClick={() => setSettingsOpen(true)}
            aria-label="Mở cài đặt"
          >
            <span className="nav-item-left">
              <Settings size={16} />
              <span>Cài đặt & Sao lưu</span>
            </span>
          </button>
        </div>
      </aside>
    </>
  );
};
