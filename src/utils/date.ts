import { RecurrenceRule } from '../types/models';

const pad2 = (n: number): string => String(n).padStart(2, '0');

export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return `${year}-${month}-${day}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function addDays(dateKey: string, days: number): string {
  const dt = parseLocalDateKey(dateKey);
  dt.setDate(dt.getDate() + days);
  return toLocalDateKey(dt);
}

export function computeNextRecurrenceDate(
  dateKey: string,
  rule: RecurrenceRule,
): string | null {
  if (rule === 'none') return null;
  if (rule === 'daily') return addDays(dateKey, 1);
  if (rule === 'weekly') return addDays(dateKey, 7);

  // monthly: clamp day to last day of target month (e.g., Jan 31 -> Feb 28/29)
  const [year, month, day] = dateKey.split('-').map(Number);
  const targetMonthIndex = month; // current 1-based month == next month's 0-based index
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const normalizedMonthIndex = targetMonthIndex % 12;
  const maxDayInTargetMonth = new Date(targetYear, normalizedMonthIndex + 1, 0).getDate();
  const clampedDay = Math.min(day, maxDayInTargetMonth);
  return toLocalDateKey(new Date(targetYear, normalizedMonthIndex, clampedDay));
}

export function getMonthGridDays(year: number, monthIndex: number): string[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
  const gridStart = new Date(year, monthIndex, 1 - mondayOffset);

  const days: string[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    days.push(toLocalDateKey(d));
  }
  return days;
}

export function getWeekDays(anchorDateKey: string): string[] {
  const anchor = parseLocalDateKey(anchorDateKey);
  const mondayOffset = (anchor.getDay() + 6) % 7;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() - mondayOffset);

  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    days.push(toLocalDateKey(d));
  }
  return days;
}

export function combineLocalDateTime(dateKey: string, timeHHmm: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  const [hh, mm] = timeHHmm.split(':').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
}

export function formatRelativeDateLabel(dateKey: string, todayKey: string): string {
  if (dateKey === todayKey) return 'Hôm nay';
  if (dateKey === addDays(todayKey, 1)) return 'Ngày mai';
  if (dateKey === addDays(todayKey, -1)) return 'Hôm qua';

  const dt = parseLocalDateKey(dateKey);
  return dt.toLocaleDateString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  });
}

export function formatTimeMinutes(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${pad2(mins)}:${pad2(secs)}`;
}
