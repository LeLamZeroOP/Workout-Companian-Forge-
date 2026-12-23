import { useLayoutEffect, useRef } from 'react';
import { ArrowRight, Check, Clock3, Layers3, Weight } from 'lucide-react';
import { MuscleFigure } from '../../components/MuscleMap';
import { getSessionMuscleSets } from '../../domain/muscleSets';
import type { WorkoutSession } from '../../domain/models';
import { getSessionSummary } from '../../domain/progress';

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
function change(current: number, before: number, format: (amount: number) => string) {
  const difference = Math.round((current - before) * 100) / 100;
  return difference === 0 ? 'Same as last time' : `${difference > 0 ? '+' : '−'}${format(Math.abs(difference))} vs last time`;
}
/** The latest earlier finish of this program workout, or of a custom workout with the same name. */
function lastSameWorkout(session: WorkoutSession, history: WorkoutSession[]) {
  const started = Date.parse(session.startedAt);
  return history.filter(item => item.id !== session.id && item.completedAt && Date.parse(item.completedAt) <= started
    && (session.workoutTemplateId ? item.workoutTemplateId === session.workoutTemplateId && item.programId === session.programId : !item.workoutTemplateId && item.workoutName === session.workoutName))
    .sort((a, b) => Date.parse(b.completedAt!) - Date.parse(a.completedAt!))[0];
}

export function WorkoutCompletion({ session, history = [], saveStatus, onNext }: { history?: WorkoutSession[]; session: WorkoutSession; saveStatus: string; onNext: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  const summary = getSessionSummary(session);
  const warmups = getSessionSummary(session, true).completedSets - summary.completedSets;
  const last = lastSameWorkout(session, history);
  const before = last && getSessionSummary(last);
  return <section className="workout-completion analytics-card" aria-label="Finished workout">
    <div className="completion-figure"><MuscleFigure sets={getSessionMuscleSets(session)} /></div>
    <p className="completion-done"><Check size={18} strokeWidth={2.6} aria-hidden="true" />Workout complete</p><h2 ref={heading} tabIndex={-1}>{session.workoutName}</h2>
    <p className="muted">{session.programName} · {new Date(session.completedAt!).toLocaleDateString([], { month: 'short', day: 'numeric' })}</p>
    <div className="completion-metrics" aria-label="Completion summary">
      <div><Layers3 size={19} aria-hidden="true" /><strong>{summary.completedSets}</strong><span>Working {summary.completedSets === 1 ? 'set' : 'sets'}</span>{before && <small>{change(summary.completedSets, before.completedSets, String)}</small>}</div>
      <div><Clock3 size={19} aria-hidden="true" /><strong>{clock(summary.durationSeconds)}</strong><span>Duration</span>{before && <small>{change(summary.durationSeconds, before.durationSeconds, clock)}</small>}</div>
      <div><Weight size={19} aria-hidden="true" /><strong>{summary.volumeKg.toLocaleString()} <small>kg</small></strong><span>Recorded volume</span>{before && <small>{change(summary.volumeKg, before.volumeKg, amount => `${amount.toLocaleString()} kg`)}</small>}</div>
    </div>
    <p className="completion-comparison">{last ? `Compared with ${session.workoutName} on ${new Date(last.completedAt!).toLocaleDateString([], { month: 'short', day: 'numeric' })}.` : `No earlier ${session.workoutName} session to compare yet.`}</p>
    <p className="field-help">Valid completed working sets only. Volume is recorded load × reps.{warmups > 0 && ` ${warmups} completed warm-up ${warmups === 1 ? 'set is' : 'sets are'} also retained in history.`}</p>
    <p className="completion-save-status" role="status">{saveStatus}</p>
    <div className="form-actions"><a className="primary-action" href="#history">View history<ArrowRight size={17} aria-hidden="true" /></a><button className="secondary-action" type="button" onClick={onNext}>Choose next workout</button><a className="text-action" href="#today">Back to Today</a></div>
  </section>;
}
