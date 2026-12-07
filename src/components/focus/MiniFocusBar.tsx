import React from 'react';
import { Pause, Play, Timer, Volume2, VolumeX } from 'lucide-react';
import { useTimerStore } from '../../stores/useTimerStore';
import { useTaskStore } from '../../stores/useTaskStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { formatTimeMinutes } from '../../utils/date';

export const MiniFocusBar: React.FC = () => {
  const { mode, status, remainingSeconds, start, pause } = useTimerStore();
  const { activeView, setActiveView } = useTaskStore();
  const { settings, audioChannels, audioMuted, toggleAnyAudioQuick } = useSettingsStore();

  const hasAudioActive = !audioMuted && audioChannels.some((c) => c.enabled);
  if (activeView.type === 'focus') return null;
  if (status === 'idle' && !hasAudioActive) return null;

  return (
    <div className="mini-focus-bar" aria-label="Thanh điều khiển tập trung nhanh">
      <button
        type="button"
        onClick={() => setActiveView({ type: 'focus' })}
        style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}
      >
        <Timer size={16} color="var(--color-primary)" />
        <span style={{ fontFamily: 'var(--font-mono)' }}>
          {formatTimeMinutes(remainingSeconds)}
        </span>
        <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
          ({mode === 'work' ? 'Focus' : 'Nghỉ'})
        </span>
      </button>

      <button
        type="button"
        className="icon-btn"
        onClick={() => (status === 'running' ? pause() : start(Date.now(), settings))}
        aria-label={status === 'running' ? 'Tạm dừng Pomodoro' : 'Tiếp tục Pomodoro'}
      >
        {status === 'running' ? <Pause size={15} /> : <Play size={15} />}
      </button>

      <button
        type="button"
        className="icon-btn"
        onClick={() => void toggleAnyAudioQuick()}
        aria-label={hasAudioActive ? 'Tắt nhanh White Noise' : 'Bật nhanh White Noise'}
      >
        {hasAudioActive ? <Volume2 size={15} color="var(--color-primary)" /> : <VolumeX size={15} />}
      </button>
    </div>
  );
};
