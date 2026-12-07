import { DesktopState } from './models';

export interface ElectronDesktopAPI {
  getState: () => Promise<DesktopState>;
  setMode: (mode: 'full' | 'mini') => Promise<DesktopState>;
  setAlwaysOnTop: (enabled: boolean) => Promise<DesktopState>;
  minimize: () => Promise<void>;
  toggleMaximize: () => Promise<void>;
  hideToTray: () => Promise<void>;
  notify: (title: string, body: string) => Promise<void>;
  onModeChanged: (callback: (state: DesktopState) => void) => () => void;
}

declare global {
  interface Window {
    desktopAPI?: ElectronDesktopAPI;
  }
}
