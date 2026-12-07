import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron';

export interface DesktopStateDto {
  isDesktop: true;
  mode: 'full' | 'mini';
  alwaysOnTop: boolean;
}

contextBridge.exposeInMainWorld('desktopAPI', {
  getState: (): Promise<DesktopStateDto> => ipcRenderer.invoke('desktop:get-state'),
  setMode: (mode: 'full' | 'mini'): Promise<DesktopStateDto> =>
    ipcRenderer.invoke('desktop:set-mode', mode),
  setAlwaysOnTop: (enabled: boolean): Promise<DesktopStateDto> =>
    ipcRenderer.invoke('desktop:set-always-on-top', enabled),
  minimize: (): Promise<void> => ipcRenderer.invoke('desktop:minimize'),
  toggleMaximize: (): Promise<void> => ipcRenderer.invoke('desktop:toggle-maximize'),
  hideToTray: (): Promise<void> => ipcRenderer.invoke('desktop:hide-to-tray'),
  notify: (title: string, body: string): Promise<void> =>
    ipcRenderer.invoke('desktop:notify', { title, body }),
  onModeChanged: (callback: (state: DesktopStateDto) => void): (() => void) => {
    const listener = (_event: IpcRendererEvent, state: DesktopStateDto) => callback(state);
    ipcRenderer.on('desktop:mode-changed', listener);
    return () => {
      ipcRenderer.removeListener('desktop:mode-changed', listener);
    };
  },
});
