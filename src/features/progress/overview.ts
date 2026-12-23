import type { MuscleGroup, Program, WorkoutSession, WorkoutSet } from '../../domain/models';
import { summarizeCompletedMuscleVolume } from '../../domain/muscleSets';
import { compareMuscleTarget } from '../../domain/programMuscleVolume';
import { getExercisePersonalBest } from '../../domain/progress';
import { countedSet } from '../../domain/trainingMetrics';

/** Completed sessions from the start of the given day up to now. */
function since(sessions: WorkoutSession[], start: Date, now: Date) {
  return sessions.filter(session => session.completedAt && Date.parse(session.completedAt) >= start.getTime() && Date.parse(session.completedAt) <= now.getTime());
}

function daysAgo(now: Date, days: number) {
  const start = new Date(now);
  start.setDate(start.getDate() - days);
  start.setHours(0, 0, 0, 0);
  return start;
}

/** Sessions and working sets since Monday. */
export function weekTotals(sessions: WorkoutSession[], now: Date) {
  const week = since(sessions, daysAgo(now, (now.getDay() + 6) % 7), now);
  return { sessions: week.length, sets: week.flatMap(session => session.exercises.flatMap(exercise => exercise.sets)).filter(set => countedSet(set)).length };
}

/** Each exercise's heaviest working load, newest record first. Bodyweight work logged at 0 kg has no load record. */
export function recentLoadRecords(sessions: WorkoutSession[], limit = 3) {
  const names = new Map<string, string>();
  for (const session of sessions) if (session.completedAt) for (const exercise of session.exercises) names.set(exercise.exerciseId, exercise.exerciseName);
  const records: Array<{ exerciseId: string; name: string; set: WorkoutSet; achievedAt: string }> = [];
  for (const [exerciseId, name] of names) {
    const set = getExercisePersonalBest(sessions, exerciseId);
    if (!set?.weightKg) continue;
    const session = sessions.find(item => item.completedAt && item.exercises.some(exercise => exercise.exerciseId === exerciseId && exercise.sets.some(entry => entry.id === set.id)));
    if (session?.completedAt) records.push({ exerciseId, name, set, achievedAt: session.completedAt });
  }
  return records.sort((a, b) => b.achievedAt.localeCompare(a.achievedAt)).slice(0, limit);
}

/**
 * Muscles under the lower bound of targets the user set, from the program trained most recently that
 * has any (otherwise the first that has). A seven-day target looks at the last seven days; a cycle
 * target looks at as many days as the cycle is long. Returns null when no program has targets.
 */
export function musclesBelowTarget(sessions: WorkoutSession[], programs: Program[], now: Date) {
  const withTargets = programs.filter(program => program.volumePlan?.targets.length);
  const latest = [...since(sessions, new Date(0), now)].sort((a, b) => b.completedAt!.localeCompare(a.completedAt!));
  const program = latest.map(session => withTargets.find(item => item.id === session.programId)).find(Boolean) ?? withTargets[0];
  if (!program?.volumePlan) return null;
  const cycleDays = program.volumePlan.cycle?.slots.length || 7;
  const below: Array<{ muscle: MuscleGroup; value: number; lower: number; days: number }> = [];
  let unknown = 0;
  for (const target of program.volumePlan.targets) {
    const days = target.period === 'cycle' ? cycleDays : 7;
    const row = summarizeCompletedMuscleVolume(since(sessions, daysAgo(now, days - 1), now)).rows.find(item => item.muscle === target.muscle)!;
    const value = target.basis === 'direct' ? row.directSets : row.weightedSets;
    const result = compareMuscleTarget(value, target);
    if (result === 'unknown') unknown += 1;
    if (result === 'below') below.push({ muscle: target.muscle, value: value!, lower: target.lower, days });
  }
  return { programName: program.name, below, unknown };
}
