import type { MuscleContribution, MuscleGroup } from '../domain/models';
import { formatSets, heatLevel } from '../domain/muscleHeat';
import { muscleLabels } from '../domain/muscleSets';

/** Weighted sets per muscle as text, with a bar in the matching heat colour. */
export function HeatBars({ title, titleId, muscles, sets, scale = 10 }: { title: string; titleId?: string; muscles: MuscleGroup[]; sets: MuscleContribution; scale?: number }) {
  if (!muscles.length) return null;
  const most = Math.max(...muscles.map(muscle => sets[muscle] ?? 0), scale);
  return <div className="heat-bars"><h3 id={titleId}>{title}</h3><ul>{muscles.map(muscle => {
    const value = sets[muscle] ?? 0;
    return <li key={muscle}><span>{muscleLabels[muscle]}</span><strong>{formatSets(value)}</strong><i aria-hidden="true"><b className={`heat-bg heat-${heatLevel(value)}`} style={{ width: `${value / most * 100}%` }} /></i></li>;
  })}</ul></div>;
}
