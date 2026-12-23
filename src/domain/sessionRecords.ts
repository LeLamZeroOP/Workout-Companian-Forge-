import type { WorkoutSession } from './models';
import { countedSet } from './trainingMetrics';

/**
 * For each completed session, the exercises whose heaviest working set beat every earlier session.
 * Only sessions completed before it are compared, so a later, heavier lift never removes a mark.
 * The first session of an exercise sets the baseline and is not a record.
 */
export function heaviestLoadRecords(sessions: WorkoutSession[]): Map<string, Array<{ exerciseId: string; exerciseName: string }>> {
  const ordered = sessions.filter(session => session.completedAt)
    .sort((a, b) => Date.parse(a.completedAt!) - Date.parse(b.completedAt!) || a.id.localeCompare(b.id));
  const best = new Map<string, number>();
  const records = new Map<string, Array<{ exerciseId: string; exerciseName: string }>>();
  for (const session of ordered) {
    const loads = new Map<string, { load: number; name: string }>();
    for (const exercise of session.exercises) {
      for (const set of exercise.sets) {
        if (!countedSet(set)) continue;
        const current = loads.get(exercise.exerciseId);
        if (!current || set.weightKg > current.load) loads.set(exercise.exerciseId, { load: set.weightKg, name: exercise.exerciseName });
      }
    }
    for (const [exerciseId, { load, name }] of loads) {
      const previous = best.get(exerciseId);
      if (previous !== undefined && load > previous) records.set(session.id, [...records.get(session.id) ?? [], { exerciseId, exerciseName: name }]);
      if (previous === undefined || load > previous) best.set(exerciseId, load);
    }
  }
  return records;
}
