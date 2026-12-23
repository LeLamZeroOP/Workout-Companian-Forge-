import { afterEach, describe, expect, it, vi } from 'vitest';
import { addDays, addMonths, monthWeeks, sessionsByLocalDate } from '../../src/domain/monthCalendar';
import type { WorkoutSession } from '../../src/domain/models';

afterEach(() => vi.unstubAllEnvs());
const done = (completedAt: string) => ({ completedAt } as WorkoutSession);

describe('month calendar', () => {
  it('lays out Monday-first weeks, including leap February', () => {
    const weeks = monthWeeks(2028, 1);
    expect(weeks[0]).toEqual([null, '2028-02-01', '2028-02-02', '2028-02-03', '2028-02-04', '2028-02-05', '2028-02-06']);
    expect(weeks.flat().filter(Boolean)).toHaveLength(29);
    expect(weeks.every(week => week.length === 7)).toBe(true);
  });

  it('moves across month and year ends, clamping the day', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2027-01-15', -1)).toBe('2026-12-15');
  });

  it.each([
    ['Pacific/Auckland', '2027-01-01'],
    ['America/New_York', '2026-12-31'],
  ])('files a session under the local date in %s', (zone, date) => {
    vi.stubEnv('TZ', zone);
    expect([...sessionsByLocalDate([done('2026-12-31T23:00:00Z')]).keys()]).toEqual([date]);
  });

  it('keeps one cell per day across a daylight-saving change', () => {
    vi.stubEnv('TZ', 'America/Santiago');
    const days = monthWeeks(2026, 8).flat().filter(Boolean);
    expect(new Set(days).size).toBe(30);
    expect(addDays('2026-09-05', 1)).toBe('2026-09-06');
  });
});
