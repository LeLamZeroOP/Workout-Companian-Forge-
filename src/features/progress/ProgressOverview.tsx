import { useMemo } from 'react';
import type { Program, WorkoutSession } from '../../domain/models';
import { formatDisplayDate } from '../../domain/calendar';
import { muscleLabels } from '../../domain/muscleSets';
import { formatSets, leastTrainedLastWeek, muscleWeeks } from '../../domain/muscleHeat';
import { MuscleHeatGrid } from './MuscleHeatGrid';
import { musclesBelowTarget, recentLoadRecords, weekTotals } from './overview';

/** A summary of everything recorded; the date range below only filters the charts. */
export function ProgressOverview({ sessions, programs, now }: { sessions: WorkoutSession[]; programs: Program[]; now: Date }) {
  const week = weekTotals(sessions, now);
  const records = useMemo(() => recentLoadRecords(sessions), [sessions]);
  const targets = musclesBelowTarget(sessions, programs, now);
  const weeks = useMemo(() => muscleWeeks(sessions, now), [sessions, now]);
  const least = leastTrainedLastWeek(weeks);
  return <section className="analytics-card progress-overview" aria-labelledby="progress-overview-title">
    <h2 id="progress-overview-title">{least ? `${muscleLabels[least.muscle]} had the least work last week.` : 'This week'}</h2>
    <div className="overview-columns"><MuscleHeatGrid weeks={weeks} />
    <div>{least && <h3>This week</h3>}
    <dl className="overview-totals">
      <div><dt>{week.sessions === 1 ? 'session' : 'sessions'}</dt><dd>{week.sessions}</dd></div>
      <div><dt>{week.sets === 1 ? 'working set' : 'working sets'}</dt><dd>{week.sets}</dd></div>
    </dl>
    {records.length > 0 && <><h3>Recent heaviest loads</h3><ul className="overview-list">{records.map(record => <li key={record.exerciseId}><strong>{record.name}</strong><span>{`${record.set.weightKg} kg × ${record.set.reps} · ${formatDisplayDate(new Date(record.achievedAt))}`}</span></li>)}</ul></>}
    {targets && <><h3>Below your targets</h3><p className="field-help">Targets from {targets.programName}.</p>
      {targets.below.length > 0 ? <ul className="overview-list">{targets.below.map(row => <li key={row.muscle}><strong>{muscleLabels[row.muscle]}</strong><span>{`${formatSets(row.value)} of at least ${formatSets(row.lower)} sets · last ${row.days} days`}</span></li>)}</ul> : <p>{targets.unknown ? 'No muscle with known counts is below its target.' : 'Every target is met.'}</p>}
      {targets.unknown > 0 && <p className="field-help">{targets.unknown === 1 ? '1 target' : `${targets.unknown} targets`} cannot be checked: some exercises have no reviewed muscle roles.</p>}</>}
    </div></div>
  </section>;
}
