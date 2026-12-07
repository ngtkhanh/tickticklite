import * as fs from 'node:fs';
import * as path from 'node:path';

export type WindowMode = 'full' | 'mini';

export interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PersistedWindowState {
  mode: WindowMode;
  fullBounds: WindowBounds | null;
  miniBounds: WindowBounds | null;
  alwaysOnTop: boolean;
}

export const MINI_DEFAULT_WIDTH = 330;
export const MINI_DEFAULT_HEIGHT = 440;
export const MINI_SCREEN_MARGIN = 16;

export const DEFAULT_WINDOW_STATE: PersistedWindowState = {
  mode: 'full',
  fullBounds: null,
  miniBounds: null,
  alwaysOnTop: true,
};

export function clampBoundsToWorkArea(
  bounds: WindowBounds,
  workArea: WindowBounds,
): WindowBounds {
  const width = Math.min(Math.max(bounds.width, 300), Math.max(workArea.width, 300));
  const height = Math.min(Math.max(bounds.height, 360), Math.max(workArea.height, 360));
  const maxX = Math.max(workArea.x, workArea.x + workArea.width - width);
  const maxY = Math.max(workArea.y, workArea.y + workArea.height - height);
  const x = Math.min(Math.max(bounds.x, workArea.x), maxX);
  const y = Math.min(Math.max(bounds.y, workArea.y), maxY);
  return { x, y, width, height };
}

export function computeDefaultMiniBounds(workArea: WindowBounds): WindowBounds {
  const width = Math.min(MINI_DEFAULT_WIDTH, Math.max(workArea.width, 300));
  const height = Math.min(MINI_DEFAULT_HEIGHT, Math.max(workArea.height, 360));
  const x = workArea.x + workArea.width - width - MINI_SCREEN_MARGIN;
  const y = workArea.y + workArea.height - height - MINI_SCREEN_MARGIN;
  return clampBoundsToWorkArea({ x, y, width, height }, workArea);
}

export function computeDefaultFullBounds(workArea: WindowBounds): WindowBounds {
  const width = Math.min(1120, workArea.width);
  const height = Math.min(740, workArea.height);
  const x = workArea.x + Math.max(0, Math.floor((workArea.width - width) / 2));
  const y = workArea.y + Math.max(0, Math.floor((workArea.height - height) / 2));
  return { x, y, width, height };
}

export function loadWindowState(filePath: string): PersistedWindowState {
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<PersistedWindowState>;
    return {
      mode: parsed.mode === 'mini' ? 'mini' : 'full',
      fullBounds: parsed.fullBounds ?? null,
      miniBounds: parsed.miniBounds ?? null,
      alwaysOnTop: typeof parsed.alwaysOnTop === 'boolean' ? parsed.alwaysOnTop : true,
    };
  } catch {
    return { ...DEFAULT_WINDOW_STATE };
  }
}

export function saveWindowState(filePath: string, state: PersistedWindowState): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(state, null, 2), 'utf-8');
}
