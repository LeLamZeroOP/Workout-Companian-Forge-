import { getLatestMeasurement } from '../domain/bodyMeasurements';
import { localDateString } from '../domain/calendar';
import { entriesForDate, getDiaryTotal, getEffectiveTarget } from '../domain/foodDiary';
import type { AppDataV2, WorkoutPreferences } from '../domain/models';
import type { AppRoute } from './navigation';

/** The current state behind a row on the More page; undefined falls back to its description. */
export function moreSummary(route: AppRoute, data: AppDataV2, now = new Date()): string | undefined {
  if (route === 'history') {
    const dates = data.sessions.flatMap(session => session.completedAt ? [session.completedAt] : []).sort();
    return dates.length ? `${dates.length} ${dates.length === 1 ? 'workout' : 'workouts'}, last on ${new Date(dates.at(-1)!).toLocaleDateString([], { month: 'short', day: 'numeric' })}` : undefined;
  }
  if (route === 'body') {
    const latest = getLatestMeasurement(data.body.measurements);
    return latest ? `${latest.weightKg} kg at your last entry` : undefined;
  }
  if (route === 'nutrition') {
    const today = localDateString(now);
    const entries = entriesForDate(data.nutrition.diary, today);
    if (!entries.length) return undefined;
    const target = getEffectiveTarget(data.nutrition.targets, today);
    return `${Math.round(getDiaryTotal(entries).caloriesKcal).toLocaleString()}${target ? ` of ${target.caloriesKcal.toLocaleString()}` : ''} kcal today`;
  }
  return undefined;
}

export function settingsSummaries(settings: WorkoutPreferences, theme: 'system' | 'light' | 'dark') {
  const on = [settings.restAlertSound && 'sound', settings.restAlertVibration && 'vibration', settings.keepScreenAwake && 'screen awake'].filter(Boolean).join(', ');
  return {
    workout: on ? `On: ${on}` : 'Alerts and screen awake are off',
    appearance: theme === 'system' ? 'Follows your device' : theme === 'dark' ? 'Dark theme' : 'Light theme',
  };
}
