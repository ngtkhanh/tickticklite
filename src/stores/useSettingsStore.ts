import { create } from 'zustand';
import {
  AppSettings,
  DesktopMode,
  DesktopState,
  NoiseChannelId,
  NoiseChannelState,
} from '../types/models';
import { DEFAULT_AUDIO_CHANNELS, DEFAULT_SETTINGS } from '../storage/db';
import {
  exportBackupData,
  getAudioChannels,
  getSettings,
  importBackupData,
  saveAudioChannels,
  saveSettings,
} from '../storage/repository';
import { audioEngine } from '../services/audioEngine';
import {
  getDesktopState,
  setWindowAlwaysOnTop,
  setWindowMode,
} from '../services/desktopBridge';

export type AudioPresetName = 'rainFocus' | 'oceanCalm' | 'brownDeep' | 'silence';

interface SettingsStoreState {
  settings: AppSettings;
  audioChannels: NoiseChannelState[];
  audioMuted: boolean;
  desktopState: DesktopState;
  isSettingsOpen: boolean;
  hydrate: () => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  toggleNoiseChannel: (id: NoiseChannelId) => Promise<void>;
  setNoiseVolume: (id: NoiseChannelId, volume: number) => Promise<void>;
  applyAudioPreset: (preset: AudioPresetName) => Promise<void>;
  toggleAudioMuted: () => void;
  toggleAnyAudioQuick: () => Promise<void>;
  switchDesktopMode: (mode: DesktopMode) => Promise<void>;
  toggleMiniAlwaysOnTop: () => Promise<void>;
  setDesktopState: (state: DesktopState) => void;
  setSettingsOpen: (open: boolean) => void;
  exportJson: () => Promise<string>;
  importJson: (jsonText: string) => Promise<void>;
  applyThemeToDom: (theme: AppSettings['theme']) => void;
}

export const useSettingsStore = create<SettingsStoreState>((set, get) => ({
  settings: { ...DEFAULT_SETTINGS },
  audioChannels: DEFAULT_AUDIO_CHANNELS.map((c) => ({ ...c })),
  audioMuted: false,
  desktopState: { isDesktop: false, mode: 'full', alwaysOnTop: true },
  isSettingsOpen: false,

  applyThemeToDom: (theme) => {
    if (typeof document === 'undefined') return;
    const prefersDark =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    const resolved = theme === 'system' ? (prefersDark ? 'dark' : 'light') : theme;
    document.documentElement.setAttribute('data-theme', resolved);
  },

  hydrate: async () => {
    const [settings, audioChannels, desktopState] = await Promise.all([
      getSettings(),
      getAudioChannels(),
      getDesktopState(),
    ]);
    get().applyThemeToDom(settings.theme);
    set({ settings, audioChannels, desktopState });
  },

  updateSettings: async (patch) => {
    const next = { ...get().settings, ...patch };
    await saveSettings(next);
    if (patch.theme !== undefined) {
      get().applyThemeToDom(next.theme);
    }
    set({ settings: next });
  },

  toggleNoiseChannel: async (id) => {
    const next = get().audioChannels.map((c) =>
      c.id === id ? { ...c, enabled: !c.enabled } : c,
    );
    await saveAudioChannels(next);
    set({ audioChannels: next, audioMuted: false });
    audioEngine.syncChannels(next, false);
  },

  setNoiseVolume: async (id, volume) => {
    const clamped = Math.max(0, Math.min(1, volume));
    const next = get().audioChannels.map((c) =>
      c.id === id ? { ...c, volume: clamped, enabled: clamped > 0 ? true : c.enabled } : c,
    );
    await saveAudioChannels(next);
    set({ audioChannels: next });
    audioEngine.syncChannels(next, get().audioMuted);
  },

  applyAudioPreset: async (preset) => {
    const next = get().audioChannels.map((c) => {
      if (preset === 'silence') return { ...c, enabled: false };
      if (preset === 'rainFocus') {
        if (c.id === 'rain') return { ...c, enabled: true, volume: 0.5 };
        if (c.id === 'wind') return { ...c, enabled: true, volume: 0.25 };
        return { ...c, enabled: false };
      }
      if (preset === 'oceanCalm') {
        if (c.id === 'waves') return { ...c, enabled: true, volume: 0.55 };
        if (c.id === 'pink') return { ...c, enabled: true, volume: 0.2 };
        return { ...c, enabled: false };
      }
      // brownDeep
      if (c.id === 'brown') return { ...c, enabled: true, volume: 0.55 };
      return { ...c, enabled: false };
    });
    await saveAudioChannels(next);
    set({ audioChannels: next, audioMuted: false });
    audioEngine.syncChannels(next, false);
  },

  toggleAudioMuted: () => {
    const nextMuted = !get().audioMuted;
    set({ audioMuted: nextMuted });
    audioEngine.syncChannels(get().audioChannels, nextMuted);
  },

  toggleAnyAudioQuick: async () => {
    const { audioChannels, audioMuted } = get();
    const hasEnabled = audioChannels.some((c) => c.enabled);
    if (!hasEnabled) {
      await get().applyAudioPreset('rainFocus');
      return;
    }
    const nextMuted = !audioMuted;
    set({ audioMuted: nextMuted });
    audioEngine.syncChannels(audioChannels, nextMuted);
  },

  switchDesktopMode: async (mode) => {
    const updated = await setWindowMode(mode);
    set({ desktopState: updated });
  },

  toggleMiniAlwaysOnTop: async () => {
    const next = !get().desktopState.alwaysOnTop;
    const updated = await setWindowAlwaysOnTop(next);
    await get().updateSettings({ miniAlwaysOnTop: next });
    set({ desktopState: updated });
  },

  setDesktopState: (desktopState) => set({ desktopState }),

  setSettingsOpen: (isSettingsOpen) => set({ isSettingsOpen }),

  exportJson: async () => {
    const payload = await exportBackupData();
    return JSON.stringify(payload, null, 2);
  },

  importJson: async (jsonText) => {
    const parsed = JSON.parse(jsonText) as unknown;
    await importBackupData(parsed);
    await get().hydrate();
  },
}));
