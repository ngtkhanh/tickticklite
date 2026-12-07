import { describe, expect, it } from 'vitest';
import {
  clampBoundsToWorkArea,
  computeDefaultMiniBounds,
  WindowBounds,
} from '../windowState';

describe('Electron windowState helpers', () => {
  it('computes default bottom-right Mini Note bounds inside work area', () => {
    const workArea: WindowBounds = { x: 0, y: 0, width: 1920, height: 1040 };
    const mini = computeDefaultMiniBounds(workArea);
    expect(mini.width).toBe(330);
    expect(mini.height).toBe(440);
    expect(mini.x).toBe(1920 - 330 - 16);
    expect(mini.y).toBe(1040 - 440 - 16);
  });

  it('clamps off-screen bounds back inside work area', () => {
    const workArea: WindowBounds = { x: 100, y: 40, width: 1280, height: 720 };
    const offscreen: WindowBounds = { x: 3000, y: -120, width: 330, height: 440 };
    const clamped = clampBoundsToWorkArea(offscreen, workArea);
    expect(clamped.x).toBe(100 + 1280 - 330);
    expect(clamped.y).toBe(40);
  });
});
