import { SelectControl } from '../../components/SelectControl';
import { ChoiceGroup } from '../../components/ChoiceGroup';
import { MuscleFigure } from '../../components/MuscleMap';
import { plannedMuscleSets } from '../../domain/muscleHeat';
import { nextWorkoutInProgram } from '../../domain/trainingOverview';
import type { ExerciseDefinition, Program, WorkoutSession, WorkoutTemplate } from '../../domain/models';
import { useState } from 'react';
import { ArrowRight, Play } from 'lucide-react';

function describe(workout: WorkoutTemplate, lastDone?: string) {
  const sets = workout.exercises.reduce((total, exercise) => total + exercise.targetSets, 0);
  const plan = `${workout.exercises.length} ${workout.exercises.length === 1 ? 'exercise' : 'exercises'}, ${sets} ${sets === 1 ? 'set' : 'sets'}`;
  return lastDone ? `${plan}\nLast done ${new Date(lastDone).toLocaleDateString([], { month: 'short', day: 'numeric' })}` : plan;
}

export function StartWorkoutDialog({ programs, sessions = [], catalog = [], onStart, onCustomWorkout, initialProgramId = null }: { programs: Program[]; sessions?: WorkoutSession[]; catalog?: ExerciseDefinition[]; onStart: (programId: string, workoutId: string) => void; onCustomWorkout?: () => void; initialProgramId?: string | null }) {
  const [programId, setProgramId] = useState(() => programs.some((program) => program.id === initialProgramId) ? initialProgramId! : '');
  // The next workout in program order is ready to begin; any other is one tap away.
  const nextIn = (id: string) => nextWorkoutInProgram(programs.find(item => item.id === id), sessions, new Date())?.workout.id ?? '';
  const [workoutId, setWorkoutId] = useState(() => nextIn(programId));
  const lastDone = (id: string) => sessions.filter(session => session.completedAt && session.programId === programId && session.workoutTemplateId === id).map(session => session.completedAt!).sort().at(-1);
  const program = programs.find((item) => item.id === programId);
  const workout = program?.workouts.find(item => item.id === workoutId);
  if (!programs.length) return <section className="start-panel start-empty"><h2>Choose how to train.</h2><p>Build a custom workout for today, or create a program to follow over time.</p><div className="form-actions"><a className="primary-action" href="#programs">Create your first program<ArrowRight size={18} aria-hidden="true" /></a>{onCustomWorkout && <button className="secondary-action" type="button" onClick={onCustomWorkout}>Custom workout</button>}</div></section>;
  return <section className="start-panel"><h2 className="start-title">Choose today's workout</h2><div className="start-layout"><div className="start-selection">
    <SelectControl label="Program" value={programId} options={programs.map(item => ({ value: item.id, label: item.name, description: `${item.workouts.length} ${item.workouts.length === 1 ? 'workout' : 'workouts'}` }))} onChange={value => { setProgramId(value); setWorkoutId(nextIn(value)); }} />
    {program ? program.workouts.length ? <ChoiceGroup label="Workout" value={workoutId} options={program.workouts.map(item => ({ value: item.id, label: item.name, description: describe(item, lastDone(item.id)), figure: <MuscleFigure mainSideOnly sets={plannedMuscleSets(item, catalog)} /> }))} onChange={setWorkoutId} /> : <p className="selection-hint">This program has no workouts yet. Add one in Programs to begin.</p> : <p className="selection-hint">Choose a program to see your workouts.</p>}
    <button className="primary-action" type="button" disabled={!program || !workout} onClick={() => onStart(programId, workoutId)}><Play size={18} aria-hidden="true" />Begin guided workout</button>
    {onCustomWorkout && <div className="custom-workout-choice"><div><h3>Train without a program</h3><p className="muted">Choose your own exercises for this session.</p></div><button className="secondary-action" type="button" onClick={onCustomWorkout}>Custom workout</button></div>}
    </div><aside className="start-preview" aria-label="Workout preview">{workout ? <><div className="start-preview-heading"><div><h3>{workout.name}</h3><p className="muted">{describe(workout)}</p></div><MuscleFigure sets={plannedMuscleSets(workout, catalog)} /></div><ol>{workout.exercises.map((item, index) => <li key={item.id}><span>{index + 1}</span><div><strong>{catalog.find(exercise => exercise.id === item.exerciseId)?.name ?? 'Exercise'}</strong><small>{item.targetSets} × {item.targetRepMin}–{item.targetRepMax} reps, {item.restSeconds} s rest</small></div></li>)}</ol>{workout.notes && <p className="saved-notes muted">{workout.notes}</p>}</> : <div className="start-preview-empty"><h3>See your session before you start.</h3><p>Choose a workout to preview its exercises, sets and rest times.</p></div>}</aside></div>
  </section>;
}
