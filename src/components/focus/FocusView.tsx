import React from 'react';
import { Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { useTimerStore } from '../../stores/useTimerStore';
import { useTaskStore } from '../../stores/useTaskStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { formatTimeMinutes, toLocalDateKey } from '../../utils/date';
import { PomodoroMode } from '../../types/models';
import { getModeDurationSeconds } from '../../stores/useTimerStore';

export const FocusView: React.FC = () => {
  const {
    mode,
    status,
    remainingSeconds,
    linkedTaskId,
    sessions,
    start,
    pause,
    reset,
    setMode,
    skipMode,
    setLinkedTask,
  } = useTimerStore();
  const { tasks } = useTaskStore();
  const {
    settings,
    audioChannels,
    audioMuted,
    toggleNoiseChannel,
    setNoiseVolume,
    applyAudioPreset,
    toggleAudioMuted,
  } = useSettingsStore();

  const totalSeconds = getModeDurationSeconds(mode, settings);
  const progress = Math.max(0, Math.min(1, 1 - remainingSeconds / totalSeconds));
  const radius = 88;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progress);

  const todayKey = toLocalDateKey(new Date());
  const todayFocusSessions = sessions.filter(
    (s) => s.mode === 'work' && toLocalDateKey(new Date(s.completedAt)) === todayKey,
  );
  const todayMinutes = Math.round(
    todayFocusSessions.reduce((acc, s) => acc + s.durationSeconds, 0) / 60,
  );

  const activeTasks = tasks.filter((t) => !t.completed);

  const handleStartPause = () => {
    if (status === 'running') {
      pause();
      if (settings.syncWhiteNoiseWithTimer && !audioMuted) {
        toggleAudioMuted();
      }
    } else {
      start(Date.now(), settings);
      if (settings.syncWhiteNoiseWithTimer && audioMuted) {
        toggleAudioMuted();
      }
    }
  };

  return (
    <section aria-label="Pomodoro và White Noise">
      <header className="view-header">
        <div>
          <h1 className="view-title">Pomodoro & White Noise</h1>
          <p className="view-subtitle">
            Hôm nay: {todayFocusSessions.length} phiên tập trung ({todayMinutes} phút)
          </p>
        </div>
      </header>

      <div className="focus-layout">
        <div className="card-panel pomodoro-clock">
          <div className="segmented-control" role="tablist" aria-label="Chế độ Pomodoro">
            {([
              { id: 'work', label: 'Tập trung' },
              { id: 'shortBreak', label: 'Nghỉ ngắn' },
              { id: 'longBreak', label: 'Nghỉ dài' },
            ] as Array<{ id: PomodoroMode; label: string }>).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={mode === tab.id}
                className={`segmented-btn ${mode === tab.id ? 'is-active' : ''}`}
                onClick={() => setMode(tab.id, settings)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="pomodoro-ring-wrap">
            <svg width="210" height="210" viewBox="0 0 210 210" aria-hidden="true">
              <circle
                cx="105"
                cy="105"
                r={radius}
                fill="none"
                stroke="var(--color-border)"
                strokeWidth="10"
              />
              <circle
                cx="105"
                cy="105"
                r={radius}
                fill="none"
                stroke="var(--color-primary)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                transform="rotate(-90 105 105)"
              />
            </svg>
            <div className="pomodoro-time-text" aria-live="polite">
              {formatTimeMinutes(remainingSeconds)}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button type="button" className="btn-primary" onClick={handleStartPause}>
              {status === 'running' ? <Pause size={17} /> : <Play size={17} />}
              <span>{status === 'running' ? 'Tạm dừng' : 'Bắt đầu'}</span>
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => reset(settings)}
              aria-label="Đặt lại đồng hồ"
            >
              <RotateCcw size={16} />
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => skipMode(settings)}
              aria-label="Chuyển sang phiên tiếp theo"
            >
              <SkipForward size={16} />
            </button>
          </div>

          <div className="field-group" style={{ width: '100%' }}>
            <label className="field-label" htmlFor="pomodoro-task-select">
              Gắn với công việc
            </label>
            <select
              id="pomodoro-task-select"
              className="field-select"
              value={linkedTaskId ?? ''}
              onChange={(e) => setLinkedTask(e.target.value || null)}
            >
              <option value="">Không gắn việc cụ thể</option>
              {activeTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="card-panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 16 }}>White Noise Mixer (Offline)</h2>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--color-text-muted)' }}>
                Âm thanh tổng hợp trực tiếp bằng Web Audio API
              </p>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={toggleAudioMuted}
              aria-label={audioMuted ? 'Bật lại âm thanh' : 'Tắt tiếng tất cả'}
              title={audioMuted ? 'Bật lại âm thanh' : 'Tắt tiếng tất cả'}
            >
              {audioMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void applyAudioPreset('rainFocus')}
            >
              Mưa & Gió
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void applyAudioPreset('oceanCalm')}
            >
              Sóng biển dịu
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void applyAudioPreset('brownDeep')}
            >
              Brown Noise
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void applyAudioPreset('silence')}
            >
              Tắt hết
            </button>
          </div>

          <div>
            {audioChannels.map((ch) => (
              <div key={ch.id} className="noise-channel-row">
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={ch.enabled}
                    onChange={() => void toggleNoiseChannel(ch.id)}
                  />
                  <span style={{ fontWeight: 500 }}>{ch.label}</span>
                </label>

                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={ch.volume}
                  aria-label={`Âm lượng ${ch.label}`}
                  onChange={(e) => void setNoiseVolume(ch.id, Number(e.target.value))}
                />

                <span style={{ fontSize: 12, color: 'var(--color-text-muted)', textAlign: 'right' }}>
                  {Math.round(ch.volume * 100)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
