import { describe, expect, it } from 'vitest';
import type { WorkoutSession, WorkoutSet } from '../../src/domain/models';
import { heaviestLoadRecords } from '../../src/domain/sessionRecords';

const set = (weightKg: number, extra: Partial<WorkoutSet> = {}): WorkoutSet => ({ id: `set-${weightKg}`, weightKg, reps: 5, kind: 'working', completed: true, ...extra });
const session = (id: string, completedAt: string | null, sets: WorkoutSet[], exerciseId = 'bench'): WorkoutSession => ({
  id, programId: null, programName: 'Plan', workoutTemplateId: null, workoutName: id, startedAt: '2026-01-01T00:00:00Z', completedAt, notes: '',
  guide: { currentExerciseId: null, currentSetId: null, restTimer: null },
  exercises: [{ id: `${id}-e`, exerciseId, exerciseName: exerciseId, muscleContribution: {}, restSeconds: 60, notes: '', sets }],
});
const marked = (sessions: WorkoutSession[]) => [...heaviestLoadRecords(sessions).keys()];

describe('heaviest-load records', () => {
  it('does not count the first session, ties or lighter loads', () => {
    expect(marked([session('a', '2026-01-01T10:00:00Z', [set(50)]), session('b', '2026-01-02T10:00:00Z', [set(50)]), session('c', '2026-01-03T10:00:00Z', [set(40)])])).toEqual([]);
  });

  it('uses only earlier sessions, whatever order they are given in', () => {
    const sessions = [session('c', '2026-01-03T10:00:00Z', [set(70)]), session('b', '2026-01-02T10:00:00Z', [set(60)]), session('a', '2026-01-01T10:00:00Z', [set(50)])];
    expect(marked(sessions)).toEqual(['b', 'c']);
  });

  it('ignores warm-ups, unfinished sets, active sessions and other exercises', () => {
    expect(marked([
      session('a', '2026-01-01T10:00:00Z', [set(50)]),
      session('other', '2026-01-02T10:00:00Z', [set(200)], 'squat'),
      session('b', '2026-01-03T10:00:00Z', [set(90, { kind: 'warmup' }), set(80, { completed: false }), set(45)]),
      session('active', null, [set(300)]),
    ])).toEqual([]);
  });

  it('compares instants, not timestamp text', () => {
    // 09:00+02:00 is earlier than 08:00Z.
    expect(marked([session('later', '2026-01-01T08:00:00Z', [set(60)]), session('earlier', '2026-01-01T09:00:00+02:00', [set(50)])])).toEqual(['later']);
  });
});
