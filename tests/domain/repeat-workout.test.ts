import { describe, expect, it } from 'vitest';
import { createDefaultData } from '../../src/data/defaults';
import { createCustomSession, createSession } from '../../src/domain/workout';
import { repeatWorkoutTemplate } from '../../src/domain/repeatWorkout';

describe('repeat workout', () => {
  const data = createDefaultData();
  const plan = data.programs[0]!;
  const saved = () => createSession(plan, plan.workouts[0]!, data.exercises, '2026-10-01T10:00:00Z');

  it('rebuilds a startable workout with new ids and no recorded values', () => {
    const session = saved();
    Object.assign(session.exercises[0]!.sets[0]!, { completed: true, weightKg: 40, reps: 9 });
    session.exercises[0]!.sets.unshift({ id: 'warm', kind: 'warmup', weightKg: 20, reps: 10, completed: true });
    const template = repeatWorkoutTemplate(session, data.exercises)!;
    const next = createCustomSession(template, data.exercises, '2026-10-02T10:00:00Z');
    expect(next.workoutName).toBe(session.workoutName);
    expect(next.exercises.map(item => [item.exerciseId, item.sets.length])).toEqual(plan.workouts[0]!.exercises.map(item => [item.exerciseId, item.targetSets]));
    expect(next.exercises[0]!.sets.every(set => set.weightKg === null && !set.completed)).toBe(true);
    expect(next.exercises[0]!.id).not.toBe(session.exercises[0]!.id);
  });

  it('leaves out exercises that no longer exist', () => {
    const session = saved();
    session.exercises.push({ ...session.exercises[0]!, id: 'gone', exerciseId: 'removed' });
    expect(repeatWorkoutTemplate(session, data.exercises)!.exercises).toHaveLength(session.exercises.length - 1);
    expect(repeatWorkoutTemplate(session, [])).toBeNull();
  });

  it('does not repeat setup notes twice', () => {
    const catalog = data.exercises.map(item => ({ ...item, setupNotes: 'Seat at 4' }));
    const session = createSession(plan, plan.workouts[0]!, catalog, '2026-10-01T10:00:00Z');
    const next = createCustomSession(repeatWorkoutTemplate(session, catalog)!, catalog, '2026-10-02T10:00:00Z');
    expect(next.exercises[0]!.notes).toBe(session.exercises[0]!.notes);
  });
});
