import { describe, expect, it } from 'vitest';
import type { MuscleContribution, WorkoutSession } from '../../src/domain/models';
import { dayHeatLevel, heatLevel, leastTrainedLastWeek, muscleSetsThisWeek, muscleWeeks, musclesInWorkout, plannedMuscleSets, rankMuscles, workoutHeadline } from '../../src/domain/muscleHeat';
import { describeDifference } from '../../src/domain/previousPerformance';

const session = (completedAt: string | null, muscleContribution: MuscleContribution, count: number): WorkoutSession => ({
  id: `${completedAt}`, programId: null, programName: '', workoutTemplateId: null, workoutName: '', startedAt: completedAt ?? '2026-12-22T10:00:00', completedAt, notes: '',
  guide: { currentExerciseId: null, currentSetId: null, restTimer: null },
  exercises: [{ id: 'e', exerciseId: 'x', exerciseName: 'X', muscleContribution, restSeconds: 60, notes: '', sets: Array.from({ length: count }, (_, index) => ({ id: `${index}`, weightKg: 10, reps: 8, kind: 'working' as const, completed: true })) }],
} as WorkoutSession);
// Wednesday.
const now = new Date('2026-12-23T12:00:00');

describe('muscle heat', () => {
  it('rises in steps and keeps zero separate', () => {
    expect([0, 0.5, 3.9, 4, 7, 10, 14, 30].map(heatLevel)).toEqual([0, 1, 1, 2, 3, 4, 5, 5]);
  });

  it('grades a whole day by its working sets', () => {
    expect([0, 1, 7, 8, 14, 20, 26].map(dayHeatLevel)).toEqual([0, 1, 1, 2, 3, 4, 5]);
  });

  it('adds up planned sets and ignores exercises missing from the catalog', () => {
    const exercise = (id: string, muscleContribution: MuscleContribution) => ({ id, name: id, equipment: 'other' as const, muscleContribution, isCustom: false });
    const item = (exerciseId: string, targetSets: number) => ({ id: exerciseId, exerciseId, targetSets, targetRepMin: 8, targetRepMax: 12, restSeconds: 60, notes: '' });
    const planned = plannedMuscleSets({ id: 'w', name: 'W', notes: '', exercises: [item('press', 3), item('dip', 2), item('gone', 5)] }, [exercise('press', { chest: 1, triceps: .5 }), exercise('dip', { triceps: 1 })]);
    expect(planned).toMatchObject({ chest: 3, triceps: 3.5 });
    expect(rankMuscles(planned)).toEqual(['triceps', 'chest']);
    expect(rankMuscles(plannedMuscleSets(undefined, []))).toEqual([]);
  });

  it('counts from Monday and ignores Sunday and unfinished workouts', () => {
    const sessions = [session('2026-12-20T23:30:00', { chest: 1 }, 5), session('2026-12-21T00:30:00', { chest: 1, triceps: .5 }, 4), session(null, { chest: 1 }, 9)];
    expect(muscleSetsThisWeek(sessions, now)).toMatchObject({ chest: 4, triceps: 2 });
    const weeks = muscleWeeks(sessions, now);
    expect(weeks).toHaveLength(4);
    expect(weeks.map(week => week.sets.chest ?? 0)).toEqual([0, 0, 5, 4]);
    expect(weeks.map(week => week.isCurrent)).toEqual([false, false, false, true]);
  });

  it('names the least trained muscle only when last week has one clear answer', () => {
    const last = '2026-12-16T10:00:00';
    expect(leastTrainedLastWeek(muscleWeeks([session(last, { chest: 1, calves: .5 }, 4)], now))).toEqual({ muscle: 'calves', sets: 2 });
    expect(leastTrainedLastWeek(muscleWeeks([session(last, { chest: 1, calves: 1 }, 4)], now))).toBeNull();
    expect(leastTrainedLastWeek(muscleWeeks([session('2026-12-22T10:00:00', { chest: 1, calves: .5 }, 4)], now))).toBeNull();
  });

  it('ranks a workout by planned sets and calls only untouched muscles cold', () => {
    const exercise = (id: string, muscleContribution: MuscleContribution) => ({ id, name: id, muscleContribution }) as never;
    const item = (exerciseId: string, targetSets: number) => ({ id: exerciseId, exerciseId, targetSets }) as never;
    const muscles = musclesInWorkout({ id: 'w', name: 'Push', notes: '', exercises: [item('press', 4), item('missing', 9), item('curl', 2)] }, [exercise('press', { chest: 1, triceps: .75 }), exercise('curl', { biceps: 1 })]);
    expect(muscles).toEqual(['chest', 'triceps', 'biceps']);
    expect(workoutHeadline('Upper A — chest emphasis', muscles, {})).toEqual(['Your chest is cold.', 'Upper A warms it up.']);
    expect(workoutHeadline('Legs', ['quads'], {})).toEqual(['Your quads are cold.', 'Legs warms them up.']);
    expect(workoutHeadline('Push', muscles, { chest: 2 })).toEqual(['Push is up next.']);
  });
});

it('describes a set against last time', () => {
  const last = { weightKg: 40, reps: 8 };
  expect(describeDifference({ weightKg: 42.5, reps: 8 }, last)).toBe('2.5 kg more than last time');
  expect(describeDifference({ weightKg: 37.5, reps: 9 }, last)).toBe('2.5 kg less, 1 rep more than last time');
  expect(describeDifference({ weightKg: 40, reps: 6 }, last)).toBe('2 reps fewer than last time');
  expect(describeDifference(last, last)).toBe('Same as last time');
});
