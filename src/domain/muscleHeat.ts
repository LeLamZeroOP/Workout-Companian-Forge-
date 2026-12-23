import type { ExerciseDefinition, MuscleContribution, MuscleGroup, WorkoutExercise, WorkoutSession, WorkoutTemplate } from './models';
import { getMuscleSetTotals, muscleGroups, muscleLabels } from './muscleSets';

/** 0 is untouched; 1 to 5 grow with the week's weighted sets. */
export type HeatLevel = 0 | 1 | 2 | 3 | 4 | 5;

export function heatLevel(sets: number): HeatLevel {
  if (sets <= 0) return 0;
  if (sets < 4) return 1;
  if (sets < 7) return 2;
  if (sets < 10) return 3;
  return sets < 14 ? 4 : 5;
}

/** A whole day's completed working sets, on the same cold-to-hot steps. */
export function dayHeatLevel(workingSets: number): HeatLevel {
  if (workingSets <= 0) return 0;
  if (workingSets < 8) return 1;
  if (workingSets < 14) return 2;
  if (workingSets < 20) return 3;
  return workingSets < 26 ? 4 : 5;
}

export function formatSets(sets: number) { return Number(sets.toFixed(1)).toString(); }

function startOfWeek(now: Date, weeksAgo = 0) {
  const start = new Date(now);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - weeksAgo * 7);
  start.setHours(0, 0, 0, 0);
  return start;
}

/** Weighted working sets per muscle since Monday. */
export function muscleSetsThisWeek(sessions: WorkoutSession[], now: Date): MuscleContribution {
  return getMuscleSetTotals(sessions, startOfWeek(now), now);
}

/** Calendar weeks, oldest first, ending with the current one. */
export function muscleWeeks(sessions: WorkoutSession[], now: Date, count = 4) {
  return Array.from({ length: count }, (_, index) => {
    const weeksAgo = count - 1 - index;
    const start = startOfWeek(now, weeksAgo);
    const end = weeksAgo ? new Date(startOfWeek(now, weeksAgo - 1).getTime() - 1) : now;
    return { start, isCurrent: weeksAgo === 0, sets: getMuscleSetTotals(sessions, start, end) };
  });
}

/** Trained muscles, most sets first. */
export function rankMuscles(totals: MuscleContribution) {
  return muscleGroups.filter(muscle => (totals[muscle] ?? 0) > 0).sort((a, b) => totals[b]! - totals[a]!);
}

/** Weighted sets per muscle that a template plans. */
export function plannedMuscleSets(workout: WorkoutTemplate | undefined, exercises: ExerciseDefinition[]): MuscleContribution {
  const totals: MuscleContribution = {};
  for (const item of workout?.exercises ?? []) {
    const contribution = exercises.find(exercise => exercise.id === item.exerciseId)?.muscleContribution ?? {};
    for (const muscle of muscleGroups) totals[muscle] = (totals[muscle] ?? 0) + (contribution[muscle] ?? 0) * item.targetSets;
  }
  return totals;
}

/** Muscles a template trains, most planned sets first. */
export function musclesInWorkout(workout: WorkoutTemplate | undefined, exercises: ExerciseDefinition[]): MuscleGroup[] {
  return rankMuscles(plannedMuscleSets(workout, exercises));
}

/** The same ranking for a session already under way. */
export function musclesInSession(exercises: WorkoutExercise[]): MuscleGroup[] {
  const totals: MuscleContribution = {};
  for (const item of exercises) for (const muscle of muscleGroups) totals[muscle] = (totals[muscle] ?? 0) + (item.muscleContribution[muscle] ?? 0) * item.sets.length;
  return rankMuscles(totals);
}

const singular: MuscleGroup[] = ['chest', 'upperBack'];

/** Says what the workout is for this week; "cold" means no recorded sets since Monday. */
export function workoutHeadline(name: string, muscles: MuscleGroup[], week: MuscleContribution): [string, string?] {
  const short = name.split(/\s+[—–-]\s+/)[0]!.trim() || name;
  const main = muscles[0];
  if (!main || (week[main] ?? 0) > 0) return [`${short} is up next.`];
  const one = singular.includes(main);
  return [`Your ${muscleLabels[main].toLowerCase()} ${one ? 'is' : 'are'} cold.`, `${short} warms ${one ? 'it' : 'them'} up.`];
}

/** The muscle with the fewest sets in the last full week, among those trained at all in the weeks shown. */
export function leastTrainedLastWeek(weeks: ReturnType<typeof muscleWeeks>): { muscle: MuscleGroup; sets: number } | null {
  const last = weeks.at(-2);
  if (!last || !Object.values(last.sets).some(value => value)) return null;
  const trained = muscleGroups.filter(muscle => weeks.some(week => (week.sets[muscle] ?? 0) > 0));
  if (trained.length < 2) return null;
  const ranked = trained.map(muscle => ({ muscle, sets: last.sets[muscle] ?? 0 })).sort((a, b) => a.sets - b.sets);
  return ranked[0]!.sets < ranked[1]!.sets ? ranked[0]! : null;
}

export type BodySide = 'front' | 'back';
const backMuscles: MuscleGroup[] = ['upperBack', 'rearDelts', 'lats', 'triceps', 'glutes', 'hamstrings'];

/** The side of the body map that shows this muscle. */
export function sideFor(muscle: MuscleGroup | undefined): BodySide {
  return muscle && backMuscles.includes(muscle) ? 'back' : 'front';
}
