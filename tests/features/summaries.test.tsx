import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { moreSummary, settingsSummaries } from '../../src/app/summaries';
import { createDefaultData } from '../../src/data/defaults';
import { createSession } from '../../src/domain/workout';
import type { BodyMeasurement } from '../../src/domain/models';
import { WeightTrendChart } from '../../src/features/body/WeightTrendChart';

const now = new Date('2026-10-08T12:00:00');
const weight = (id: string, recordedAt: string, weightKg: number): BodyMeasurement => ({ id, recordedAt, weightKg, bodyFatPercent: null, waistCm: null, chestCm: null, hipsCm: null, upperArmCm: null, thighCm: null, notes: '' });

it('describes saved records on More and falls back when there are none', () => {
  const data = createDefaultData(); const plan = data.programs[0]!;
  expect(['history', 'body', 'nutrition', 'settings'].map(route => moreSummary(route as 'history', data, now))).toEqual([undefined, undefined, undefined, undefined]);
  const done = createSession(plan, plan.workouts[0]!, data.exercises, '2026-10-07T10:00:00');
  data.sessions.push({ ...done, completedAt: '2026-10-07T11:00:00' }, { ...done, id: 'active' });
  data.body.measurements.push(weight('a', '2026-10-07T08:00:00', 74.5));
  expect(moreSummary('history', data, now)).toMatch(/^1 workout, last on /);
  expect(moreSummary('body', data, now)).toBe('74.5 kg at your last entry');
});

it('says what each setting is now', () => {
  expect(settingsSummaries({ restAlertSound: true, restAlertVibration: false, keepScreenAwake: true }, 'dark')).toEqual({ workout: 'On: sound, screen awake', appearance: 'Dark theme' });
  expect(settingsSummaries({ restAlertSound: false, restAlertVibration: false, keepScreenAwake: false }, 'system').workout).toBe('Alerts and screen awake are off');
});

it('limits the weight chart to a range while keeping averages from every entry', async () => {
  render(<WeightTrendChart now={now} measurements={[weight('old', '2026-01-10T08:00:00', 80), weight('new', '2026-10-07T08:00:00', 70)]} />);
  await userEvent.click(screen.getByRole('button', { name: '4 weeks' }));
  const rows = screen.getAllByRole('row', { hidden: true });
  expect(rows).toHaveLength(2);
  expect(rows[1]).toHaveTextContent('75 kg');
});
