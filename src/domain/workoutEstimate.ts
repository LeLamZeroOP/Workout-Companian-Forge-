import type { TemplateExercise } from './models';

/** Assumption: one working set, including getting into position, takes about 45 seconds. */
export const SECONDS_PER_SET = 45;

const count = (value: number) => Number.isFinite(value) && value > 0 ? value : 0;

/**
 * A rough length in minutes: time under each set plus each exercise's rest after every set
 * except the last set of the workout. Warm-ups and equipment changes are not included.
 */
export function estimateWorkoutMinutes(exercises: Array<Pick<TemplateExercise, 'targetSets' | 'restSeconds'>>): number {
  let seconds = 0;
  let finalRest = 0;
  for (const exercise of exercises) {
    const sets = Math.floor(count(exercise.targetSets));
    if (!sets) continue;
    seconds += sets * (SECONDS_PER_SET + count(exercise.restSeconds));
    finalRest = count(exercise.restSeconds);
  }
  return seconds ? Math.max(1, Math.round((seconds - finalRest) / 60)) : 0;
}
