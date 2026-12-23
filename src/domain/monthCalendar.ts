import { localDateString } from './calendar';
import type { WorkoutSession } from './models';

/** Weeks of a month, Monday first. Days outside the month are null. Noon avoids daylight-saving gaps. */
export function monthWeeks(year: number, month: number): Array<Array<string | null>> {
  const lead = (new Date(year, month, 1, 12).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0, 12).getDate();
  const cells: Array<string | null> = Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, index) => {
    const day = index - lead + 1;
    return day >= 1 && day <= days ? localDateString(new Date(year, month, day, 12)) : null;
  });
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

/** A `YYYY-MM-DD` date moved by whole days. */
export function addDays(date: string, amount: number): string {
  const next = new Date(`${date}T12:00:00`);
  next.setDate(next.getDate() + amount);
  return localDateString(next);
}

/** The same day in another month, clamped to that month's length (31 January + 1 is 28 or 29 February). */
export function addMonths(date: string, amount: number): string {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  const last = new Date(year, month - 1 + amount + 1, 0, 12).getDate();
  return localDateString(new Date(year, month - 1 + amount, Math.min(day, last), 12));
}

/** Completed sessions by the local date they were completed on, keeping the given order. */
export function sessionsByLocalDate(sessions: WorkoutSession[]): Map<string, WorkoutSession[]> {
  const days = new Map<string, WorkoutSession[]>();
  for (const session of sessions) {
    if (!session.completedAt) continue;
    const date = localDateString(new Date(session.completedAt));
    days.set(date, [...days.get(date) ?? [], session]);
  }
  return days;
}
