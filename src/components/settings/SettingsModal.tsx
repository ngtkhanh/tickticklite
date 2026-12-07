import React, { useRef, useState } from 'react';
import { Download, Upload, X } from 'lucide-react';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useTaskStore } from '../../stores/useTaskStore';
import { useTimerStore } from '../../stores/useTimerStore';
import { requestSystemNotificationPermission } from '../../services/desktopBridge';

export const SettingsModal: React.FC = () => {
  const {
    settings,
    isSettingsOpen,
    setSettingsOpen,
    updateSettings,
    exportJson,
    importJson,
  } = useSettingsStore();
  const hydrateTasks = useTaskStore((s) => s.hydrate);
  const hydrateTimer = useTimerStore((s) => s.hydrate);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (!isSettingsOpen) return null;

  const handleExport = async () => {
    const json = await exportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ticktick-lite-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('Đã xuất file sao lưu JSON.');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importJson(text);
      await Promise.all([hydrateTasks(), hydrateTimer()]);
      setStatusMessage('Đã khôi phục dữ liệu thành công.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Lỗi khi nhập dữ liệu.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Cài đặt ứng dụng">
      <div className="modal-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Cài đặt & Sao lưu</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setSettingsOpen(false)}
            aria-label="Đóng cài đặt"
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
          <div className="field-group">
            <label className="field-label" htmlFor="set-work">
              Focus (phút)
            </label>
            <input
              id="set-work"
              type="number"
              min={1}
              max={120}
              className="field-input"
              value={settings.workMinutes}
              onChange={(e) =>
                void updateSettings({ workMinutes: Math.max(1, Number(e.target.value)) })
              }
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="set-short">
              Nghỉ ngắn (phút)
            </label>
            <input
              id="set-short"
              type="number"
              min={1}
              max={60}
              className="field-input"
              value={settings.shortBreakMinutes}
              onChange={(e) =>
                void updateSettings({ shortBreakMinutes: Math.max(1, Number(e.target.value)) })
              }
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="set-long">
              Nghỉ dài (phút)
            </label>
            <input
              id="set-long"
              type="number"
              min={1}
              max={90}
              className="field-input"
              value={settings.longBreakMinutes}
              onChange={(e) =>
                void updateSettings({ longBreakMinutes: Math.max(1, Number(e.target.value)) })
              }
            />
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="set-theme">
            Giao diện (Theme)
          </label>
          <select
            id="set-theme"
            className="field-select"
            value={settings.theme}
            onChange={(e) =>
              void updateSettings({ theme: e.target.value as 'light' | 'dark' | 'system' })
            }
          >
            <option value="system">Theo hệ thống</option>
            <option value="light">Sáng (Light)</option>
            <option value="dark">Tối (Dark)</option>
          </select>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input
            type="checkbox"
            checked={settings.syncWhiteNoiseWithTimer}
            onChange={(e) =>
              void updateSettings({ syncWhiteNoiseWithTimer: e.target.checked })
            }
          />
          <span>Tự động tạm dừng / phát White Noise theo Pomodoro</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input
            type="checkbox"
            checked={settings.miniTranslucent}
            onChange={(e) => void updateSettings({ miniTranslucent: e.target.checked })}
          />
          <span>Làm mờ nhẹ nền Mini Note Widget</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input
            type="checkbox"
            checked={settings.notificationsEnabled}
            onChange={async (e) => {
              const enabled = e.target.checked;
              if (enabled) {
                await requestSystemNotificationPermission();
              }
              await updateSettings({ notificationsEnabled: enabled });
            }}
          />
          <span>Bật thông báo hệ thống (Windows / Browser Notification)</span>
        </label>

        <div
          style={{
            borderTop: '1px solid var(--color-border)',
            paddingTop: 12,
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            alignItems: 'center',
          }}
        >
          <button type="button" className="btn-secondary" onClick={() => void handleExport()}>
            <Download size={15} />
            <span>Xuất sao lưu JSON</span>
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={15} />
            <span>Nhập từ JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={(e) => void handleImport(e)}
          />
        </div>

        {statusMessage && (
          <div style={{ fontSize: 13, color: 'var(--color-primary)' }}>{statusMessage}</div>
        )}
      </div>
    </div>
  );
};
