import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProgressPage } from '../../src/features/progress/ProgressPage';
import { musclesBelowTarget, recentLoadRecords, weekTotals } from '../../src/features/progress/overview';
import { rangeStart } from '../../src/features/progress/ranges';
import { localDateString } from '../../src/domain/calendar';
import type { Program, WorkoutSession } from '../../src/domain/models';

const session = (id: string, completedAt: string, weightKg: number, exerciseId = 'press'): WorkoutSession => ({
  id, programId: 'program', programName: 'Strength', workoutTemplateId: 'push', workoutName: 'Push', startedAt: completedAt, completedAt, notes: '',
  guide: { currentExerciseId: null, currentSetId: null, restTimer: null },
  exercises: [{ id: `e-${id}`, exerciseId, exerciseName: exerciseId === 'press' ? 'Chest Press' : 'Push-up', muscleContribution: { chest: 1 }, restSeconds: 90, notes: '', sets: [{ id: `s-${id}`, weightKg, reps: 10, kind: 'working', completed: true }] }],
});
const program = (targets: Program['volumePlan']): Program => ({ id: 'program', name: 'Strength', notes: '', workouts: [], createdAt: '', updatedAt: '', volumePlan: targets });
// Thursday.
const now = new Date('2026-12-17T12:00:00');
const sessions = [session('old', '2026-12-01T10:00:00', 40), session('mon', '2026-12-14T10:00:00', 30), session('body', '2026-12-16T10:00:00', 0, 'push-up')];

describe('progress overview', () => {
  it('counts this week from Monday and lists only real load records', () => {
    expect(weekTotals(sessions, now)).toEqual({ sessions: 2, sets: 2 });
    expect(recentLoadRecords(sessions).map(record => [record.name, record.set.weightKg])).toEqual([['Chest Press', 40]]);
  });

  it('reports muscles below the targets the user set, and nothing without targets', () => {
    expect(musclesBelowTarget(sessions, [program(undefined)], now)).toBeNull();
    const targets = program({ goal: 'custom', targets: [
      { muscle: 'chest', lower: 4, upper: 8, basis: 'weighted', period: 'sevenDayAverage', priority: 'focus' },
      { muscle: 'abs', lower: 0, upper: 8, basis: 'weighted', period: 'sevenDayAverage', priority: 'maintain' },
    ] });
    expect(musclesBelowTarget(sessions, [targets], now)).toEqual({ programName: 'Strength', unknown: 0, below: [{ muscle: 'chest', value: 2, lower: 4, days: 7 }] });
  });

  it('does not guess a direct count for exercises without reviewed roles', () => {
    const direct = program({ goal: 'custom', targets: [{ muscle: 'chest', lower: 4, upper: 8, basis: 'direct', period: 'sevenDayAverage', priority: 'focus' }] });
    expect(musclesBelowTarget(sessions, [direct], now)).toMatchObject({ below: [], unknown: 1 });
  });

  it('counts range starts inclusively and clamps to short months', () => {
    expect(localDateString(rangeStart('4w', now))).toBe('2026-11-20');
    expect(localDateString(rangeStart('3m', new Date('2026-05-31T12:00:00')))).toBe('2026-03-01');
    expect(localDateString(rangeStart('1y', now))).toBe('2025-12-18');
  });
});

describe('progress quick ranges', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(now); });
  afterEach(() => { vi.useRealTimers(); });

  it('filters the chart, keeps custom dates and puts the overview first', async () => {
    const user = userEvent.setup();
    render(<ProgressPage sessions={[session('long-ago', '2025-01-10T10:00:00', 50), ...sessions]} />);
    expect(screen.getByRole('heading', { name: 'This week' })).toBeInTheDocument();
    const ranges = screen.getByRole('group', { name: 'Quick ranges' });
    expect(within(ranges).getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(within(ranges).getByRole('button', { name: '4 weeks' }));
    expect(screen.getByLabelText('From')).toHaveValue('2026-11-20');
    expect(within(ranges).getByRole('button', { name: '4 weeks' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Best in selected period')).toBeInTheDocument();
    await user.click(within(ranges).getByRole('button', { name: 'All' }));
    expect(screen.getByLabelText('From')).toHaveValue('');
    expect(screen.getByText('Data table').closest('details')).not.toHaveAttribute('open');
  });
});
