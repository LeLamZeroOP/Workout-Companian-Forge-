import type { ExerciseDefinition, WorkoutSession, WorkoutTemplate } from './models';

const within = (value: number, low: number, high: number) => Math.min(high, Math.max(low, Math.round(value)));

/**
 * A custom-workout template that repeats a saved session: same exercises, order, working-set counts,
 * rep targets and rest. Exercises no longer in the catalog are left out; null when none remain.
 */
export function repeatWorkoutTemplate(session: WorkoutSession, catalog: ExerciseDefinition[]): WorkoutTemplate | null {
  const definitions = new Map(catalog.map(exercise => [exercise.id, exercise]));
  const exercises = session.exercises.filter(item => definitions.has(item.exerciseId)).slice(0, 20).map((item, index) => {
    const working = item.sets.filter(set => set.kind === 'working');
    const reps = working.flatMap(set => set.completed && set.reps !== null && set.reps > 0 ? [set.reps] : []);
    const low = within(item.targetRepMin ?? (reps.length ? Math.min(...reps) : 8), 1, 100);
    const high = within(item.targetRepMax ?? (reps.length ? Math.max(...reps) : 12), low, 100);
    // Starting a session adds the exercise's setup notes again, so drop the saved copy.
    const setup = definitions.get(item.exerciseId)!.setupNotes;
    const notes = setup && item.notes.startsWith(setup) ? item.notes.slice(setup.length).replace(/^\n/, '') : item.notes;
    return { id: `repeat-${index}`, exerciseId: item.exerciseId, targetSets: within(working.length || item.sets.length, 1, 10), targetRepMin: low, targetRepMax: high, restSeconds: within(item.restSeconds, 0, 600), notes };
  });
  return exercises.length ? { id: 'repeat', name: session.workoutName.trim().slice(0, 60) || 'Repeated workout', notes: '', exercises } : null;
}
