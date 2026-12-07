import { DesktopMode, DesktopState } from '../types/models';

export function isDesktopEnvironment(): boolean {
  return typeof window !== 'undefined' && typeof window.desktopAPI !== 'undefined';
}

export async function getDesktopState(): Promise<DesktopState> {
  if (!window.desktopAPI) {
    return { isDesktop: false, mode: 'full', alwaysOnTop: true };
  }
  return window.desktopAPI.getState();
}

export async function setWindowMode(mode: DesktopMode): Promise<DesktopState> {
  if (!window.desktopAPI) {
    return { isDesktop: false, mode, alwaysOnTop: true };
  }
  return window.desktopAPI.setMode(mode);
}

export async function setWindowAlwaysOnTop(enabled: boolean): Promise<DesktopState> {
  if (!window.desktopAPI) {
    return { isDesktop: false, mode: 'full', alwaysOnTop: enabled };
  }
  return window.desktopAPI.setAlwaysOnTop(enabled);
}

export async function minimizeDesktopWindow(): Promise<void> {
  await window.desktopAPI?.minimize();
}

export async function toggleMaximizeDesktopWindow(): Promise<void> {
  await window.desktopAPI?.toggleMaximize();
}

export async function hideWindowToTray(): Promise<void> {
  await window.desktopAPI?.hideToTray();
}

export async function listenDesktopModeChange(
  handler: (state: DesktopState) => void,
): Promise<() => void> {
  if (!window.desktopAPI) return () => {};
  return window.desktopAPI.onModeChanged(handler);
}

export async function requestSystemNotificationPermission(): Promise<boolean> {
  if (isDesktopEnvironment()) {
    return true;
  }

  if (typeof Notification === 'undefined') return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  const perm = await Notification.requestPermission();
  return perm === 'granted';
}

export async function sendDesktopNotification(title: string, body: string): Promise<void> {
  if (window.desktopAPI) {
    await window.desktopAPI.notify(title, body);
    return;
  }

  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    new Notification(title, { body });
  }
}
