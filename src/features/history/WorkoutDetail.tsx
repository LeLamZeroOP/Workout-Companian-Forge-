import { useState } from 'react';
import { SessionCorrection } from './SessionCorrection';
import { ArrowLeft, RotateCcw, Trophy } from 'lucide-react';
import type { WorkoutSession } from '../../domain/models';
import { getSessionSummary } from '../../domain/progress';
import { HeatBars } from '../../components/HeatBars';
import { MuscleFigure } from '../../components/MuscleMap';
import { rankMuscles } from '../../domain/muscleHeat';
import { getSessionMuscleSets } from '../../domain/muscleSets';

function durationLabel(seconds: number) {
  const totalMinutes = Math.round(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
}

export function WorkoutDetail({ session, onBack, onSave, onRepeat, repeatBlocked = false, records = [] }: { onRepeat?: (session: WorkoutSession) => void; repeatBlocked?: boolean; records?: Array<{ exerciseId: string }>; onSave?: (session: WorkoutSession) => boolean | void; session: WorkoutSession; onBack: () => void }) {
  const [editing, setEditing] = useState(false);
  if (editing && onSave) return <SessionCorrection session={session} onSave={next => { if (onSave(next) !== false) setEditing(false); }} onCancel={() => setEditing(false)} />;
  const summary = getSessionSummary(session);
  const muscleSets = getSessionMuscleSets(session);
  const muscles = rankMuscles(muscleSets);
  return (
    <section className="detail-layout">
      <button className="text-action back-action" type="button" onClick={onBack}><ArrowLeft size={17} aria-hidden="true" />All workouts</button>
      <div className="detail-hero">
        <div className="detail-figure"><MuscleFigure sets={muscleSets} /></div>
        <div className="detail-copy"><h2>{session.workoutName}</h2><p>{new Date(session.completedAt!).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p><p className="muted">{session.programName}</p>
          <div className="summary-grid" aria-label="Workout summary">
            <div><strong>{summary.completedSets}</strong><span>{summary.completedSets === 1 ? 'set' : 'sets'}</span></div>
            <div><strong>{summary.volumeKg.toLocaleString()} kg</strong><span>volume</span></div>
            <div><strong>{durationLabel(summary.durationSeconds)}</strong><span>duration</span></div>
          </div>
          <div className="form-actions">{onRepeat && <button type="button" className="primary-action" disabled={repeatBlocked} onClick={() => onRepeat(session)}><RotateCcw size={16} aria-hidden="true" />Repeat this workout</button>}{onSave && <button type="button" className="secondary-action" onClick={() => setEditing(true)}>Correct recorded sets</button>}</div>
          {onRepeat && repeatBlocked && <p className="field-help">Finish or discard your active workout first.</p>}
        </div>
      </div>
      {session.notes && <section className="analytics-card"><h3>Session notes</h3><p className="saved-notes">{session.notes}</p></section>}
      {muscles.length > 0 && <section className="session-muscles" aria-labelledby="session-muscles-title"><HeatBars title="Muscles trained" titleId="session-muscles-title" muscles={muscles} sets={muscleSets} /></section>}
      <div className="exercise-history-list">
        {session.exercises.map((exercise) => (
          <article className="history-exercise" key={exercise.id}>
            <div className="section-heading"><h3>{exercise.exerciseName}</h3>{records.some(record => record.exerciseId === exercise.exerciseId) && <span className="record-badge"><Trophy size={13} aria-hidden="true" />Heaviest load so far</span>}<span className="muted">{exercise.sets.filter((set) => set.completed).length} completed</span></div>
            {exercise.notes && <p className="saved-notes exercise-guidance">{exercise.notes}</p>}
            {!exercise.sets.some(set => set.completed) && <p className="field-help">No completed sets for this movement.</p>}
            <div className="table-scroll"><table className="data-table"><thead><tr><th scope="col">Set</th><th scope="col">Type</th><th scope="col">Weight</th><th scope="col">Reps</th></tr></thead><tbody>
              {exercise.sets.map((set, index) => set.completed ? <tr key={set.id}><td>{index + 1}</td><td>{set.kind}</td><td>{set.weightKg === null ? '—' : `${set.weightKg} kg`}</td><td>{set.reps ?? '—'}</td></tr> : null)}
            </tbody></table></div>
          </article>
        ))}
      </div>
      <p className="field-help">Totals count valid completed working sets. The tables also keep warm-ups and the loads as you recorded them.</p>
    </section>
  );
}
