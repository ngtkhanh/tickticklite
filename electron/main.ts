import {
  app,
  BrowserWindow,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  Notification,
  screen,
  Tray,
} from 'electron';
import * as path from 'node:path';
import {
  clampBoundsToWorkArea,
  computeDefaultFullBounds,
  computeDefaultMiniBounds,
  loadWindowState,
  PersistedWindowState,
  saveWindowState,
  WindowMode,
} from './windowState';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;
let statePath = '';
let windowState: PersistedWindowState = {
  mode: 'full',
  fullBounds: null,
  miniBounds: null,
  alwaysOnTop: true,
};

function getAssetPath(filename: string): string {
  return path.join(__dirname, '..', 'electron', 'assets', filename);
}

function getWorkAreaForWindow(win: BrowserWindow | null) {
  if (win) {
    const bounds = win.getBounds();
    return screen.getDisplayMatching(bounds).workArea;
  }
  return screen.getPrimaryDisplay().workArea;
}

function toDto() {
  return {
    isDesktop: true as const,
    mode: windowState.mode,
    alwaysOnTop: windowState.alwaysOnTop,
  };
}

function persistCurrentBounds(): void {
  if (!mainWindow || mainWindow.isDestroyed() || mainWindow.isMinimized()) return;
  const current = mainWindow.getBounds();
  if (windowState.mode === 'mini') {
    windowState.miniBounds = current;
  } else if (!mainWindow.isMaximized()) {
    windowState.fullBounds = current;
  }
  saveWindowState(statePath, windowState);
}

function applyMode(targetMode: WindowMode): void {
  if (!mainWindow || mainWindow.isDestroyed()) return;

  if (windowState.mode !== targetMode) {
    persistCurrentBounds();
  }

  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  }

  const workArea = getWorkAreaForWindow(mainWindow);

  if (targetMode === 'mini') {
    const target = windowState.miniBounds
      ? clampBoundsToWorkArea(windowState.miniBounds, workArea)
      : computeDefaultMiniBounds(workArea);
    mainWindow.setMinimumSize(300, 360);
    mainWindow.setBounds(target, true);
    mainWindow.setAlwaysOnTop(windowState.alwaysOnTop, 'floating');
  } else {
    const target = windowState.fullBounds
      ? clampBoundsToWorkArea(windowState.fullBounds, workArea)
      : computeDefaultFullBounds(workArea);
    mainWindow.setAlwaysOnTop(false);
    mainWindow.setMinimumSize(760, 520);
    mainWindow.setBounds(target, true);
  }

  windowState.mode = targetMode;
  saveWindowState(statePath, windowState);

  if (!mainWindow.isVisible()) {
    mainWindow.show();
  }
  mainWindow.focus();
  mainWindow.webContents.send('desktop:mode-changed', toDto());
}

function createWindow(): void {
  const workArea = screen.getPrimaryDisplay().workArea;
  const initialBounds =
    windowState.mode === 'mini'
      ? windowState.miniBounds
        ? clampBoundsToWorkArea(windowState.miniBounds, workArea)
        : computeDefaultMiniBounds(workArea)
      : windowState.fullBounds
        ? clampBoundsToWorkArea(windowState.fullBounds, workArea)
        : computeDefaultFullBounds(workArea);

  const icon = nativeImage.createFromPath(getAssetPath('icon.png'));

  mainWindow = new BrowserWindow({
    x: initialBounds.x,
    y: initialBounds.y,
    width: initialBounds.width,
    height: initialBounds.height,
    minWidth: windowState.mode === 'mini' ? 300 : 760,
    minHeight: windowState.mode === 'mini' ? 360 : 520,
    frame: false,
    show: false,
    icon,
    alwaysOnTop: windowState.mode === 'mini' ? windowState.alwaysOnTop : false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('moved', () => {
    persistCurrentBounds();
  });

  mainWindow.on('resized', () => {
    persistCurrentBounds();
  });

  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      persistCurrentBounds();
      mainWindow?.hide();
    }
  });

  const devUrl = process.env.ELECTRON_START_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

function createTray(): void {
  const icon = nativeImage.createFromPath(getAssetPath('icon.png'));
  tray = new Tray(icon);
  tray.setToolTip('TickTick Lite');

  const menu = Menu.buildFromTemplate([
    {
      label: 'Mở Full App',
      click: () => applyMode('full'),
    },
    {
      label: 'Chế độ Mini Note (Góc màn hình)',
      click: () => applyMode('mini'),
    },
    {
      label: 'Bật / Tắt Ghim nổi (Mini Note)',
      click: () => {
        windowState.alwaysOnTop = !windowState.alwaysOnTop;
        if (mainWindow && windowState.mode === 'mini') {
          mainWindow.setAlwaysOnTop(windowState.alwaysOnTop, 'floating');
        }
        saveWindowState(statePath, windowState);
        mainWindow?.webContents.send('desktop:mode-changed', toDto());
      },
    },
    { type: 'separator' },
    {
      label: 'Thoát hoàn toàn',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(menu);
  tray.on('click', () => {
    if (!mainWindow) return;
    if (mainWindow.isVisible()) {
      mainWindow.focus();
    } else {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function registerIpc(): void {
  ipcMain.handle('desktop:get-state', () => toDto());

  ipcMain.handle('desktop:set-mode', (_event, mode: WindowMode) => {
    applyMode(mode);
    return toDto();
  });

  ipcMain.handle('desktop:set-always-on-top', (_event, enabled: boolean) => {
    windowState.alwaysOnTop = enabled;
    if (mainWindow && !mainWindow.isDestroyed() && windowState.mode === 'mini') {
      mainWindow.setAlwaysOnTop(enabled, 'floating');
    }
    saveWindowState(statePath, windowState);
    mainWindow?.webContents.send('desktop:mode-changed', toDto());
    return toDto();
  });

  ipcMain.handle('desktop:minimize', () => {
    mainWindow?.minimize();
  });

  ipcMain.handle('desktop:toggle-maximize', () => {
    if (!mainWindow) return;
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  });

  ipcMain.handle('desktop:hide-to-tray', () => {
    persistCurrentBounds();
    mainWindow?.hide();
  });

  ipcMain.handle('desktop:notify', (_event, payload: { title: string; body: string }) => {
    if (Notification.isSupported()) {
      const n = new Notification({ title: payload.title, body: payload.body });
      n.on('click', () => {
        mainWindow?.show();
        mainWindow?.focus();
      });
      n.show();
    }
  });
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (!mainWindow.isVisible()) mainWindow.show();
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    app.setAppUserModelId('com.personal.tickticklite');
    statePath = path.join(app.getPath('userData'), 'window-state.json');
    windowState = loadWindowState(statePath);

    registerIpc();
    createWindow();
    createTray();

    globalShortcut.register('CommandOrControl+Shift+Space', () => {
      if (!mainWindow) return;
      if (mainWindow.isVisible()) {
        mainWindow.hide();
      } else {
        applyMode('mini');
      }
    });
  });

  app.on('before-quit', () => {
    isQuitting = true;
    persistCurrentBounds();
  });

  app.on('will-quit', () => {
    globalShortcut.unregisterAll();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin' && isQuitting) {
      app.quit();
    }
  });
}
