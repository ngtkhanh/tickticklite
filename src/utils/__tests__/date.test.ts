import { describe, expect, it } from 'vitest';
import {
  addDays,
  combineLocalDateTime,
  computeNextRecurrenceDate,
  formatRelativeDateLabel,
  getMonthGridDays,
  getWeekDays,
  parseLocalDateKey,
  toLocalDateKey,
} from '../date';

describe('date utilities (local timezone safe)', () => {
  it('formats and parses YYYY-MM-DD in local timezone without day drift', () => {
    const localDate = new Date(2026, 11, 7, 23, 45, 0);
    const key = toLocalDateKey(localDate);
    expect(key).toBe('2026-12-07');

    const parsed = parseLocalDateKey(key);
    expect(parsed.getFullYear()).toBe(2026);
    expect(parsed.getMonth()).toBe(11);
    expect(parsed.getDate()).toBe(7);
  });

  it('adds days accurately across month and year boundaries', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('computes next recurrence dates including end-of-month clamping', () => {
    expect(computeNextRecurrenceDate('2026-12-07', 'none')).toBeNull();
    expect(computeNextRecurrenceDate('2026-12-07', 'daily')).toBe('2026-12-08');
    expect(computeNextRecurrenceDate('2026-12-07', 'weekly')).toBe('2026-12-14');
    expect(computeNextRecurrenceDate('2026-01-31', 'monthly')).toBe('2026-02-28');
    expect(computeNextRecurrenceDate('2024-01-31', 'monthly')).toBe('2024-02-29');
  });

  it('builds a 42-day Monday-start month grid', () => {
    const days = getMonthGridDays(2026, 11); // December 2026
    expect(days).toHaveLength(42);
    // Dec 1, 2026 is Tuesday -> Monday start is Nov 30, 2026
    expect(days[0]).toBe('2026-11-30');
    expect(days[1]).toBe('2026-12-01');
  });

  it('builds 7 Monday-to-Sunday days for a given date', () => {
    // 2026-12-09 is Wednesday -> Monday 2026-12-07 to Sunday 2026-12-13
    const week = getWeekDays('2026-12-09');
    expect(week).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
    ]);
  });

  it('combines local date and HH:mm time cleanly', () => {
    const dt = combineLocalDateTime('2026-12-07', '09:30');
    expect(dt.getFullYear()).toBe(2026);
    expect(dt.getMonth()).toBe(11);
    expect(dt.getDate()).toBe(7);
    expect(dt.getHours()).toBe(9);
    expect(dt.getMinutes()).toBe(30);
  });

  it('formats relative labels for Today, Tomorrow, Yesterday', () => {
    const today = '2026-12-07';
    expect(formatRelativeDateLabel('2026-12-07', today)).toBe('Hôm nay');
    expect(formatRelativeDateLabel('2026-12-08', today)).toBe('Ngày mai');
    expect(formatRelativeDateLabel('2026-12-06', today)).toBe('Hôm qua');
  });
});
