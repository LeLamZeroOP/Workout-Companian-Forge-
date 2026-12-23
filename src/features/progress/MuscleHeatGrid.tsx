import type { muscleWeeks } from '../../domain/muscleHeat';
import { formatSets, heatLevel } from '../../domain/muscleHeat';
import { muscleGroups, muscleLabels } from '../../domain/muscleSets';

export function MuscleHeatGrid({ weeks }: { weeks: ReturnType<typeof muscleWeeks> }) {
  const trained = muscleGroups.filter(muscle => weeks.some(week => (week.sets[muscle] ?? 0) > 0));
  if (!trained.length) return null;
  const untouched = muscleGroups.filter(muscle => !trained.includes(muscle));
  return <div className="heat-grid"><table>
    <caption>Sets per muscle, by week</caption>
    <thead><tr><th scope="col"><span className="sr-only">Muscle</span></th>{weeks.map(week => <th scope="col" key={week.start.getTime()}>{week.isCurrent ? 'Now' : week.start.toLocaleDateString([], { month: 'short', day: 'numeric' })}</th>)}</tr></thead>
    <tbody>{trained.map(muscle => <tr key={muscle}><th scope="row">{muscleLabels[muscle]}</th>{weeks.map(week => {
      const sets = week.sets[muscle] ?? 0;
      return <td key={week.start.getTime()}><span className={`heat-bg heat-${heatLevel(sets)}`}>{formatSets(sets)}</span></td>;
    })}</tr>)}</tbody>
  </table>
  <p className="field-help">Weeks start on Monday. Sets are weighted by how much each exercise trains the muscle.{untouched.length > 0 && ` No sets recorded for ${untouched.map(muscle => muscleLabels[muscle].toLowerCase()).join(', ')}.`}</p></div>;
}
