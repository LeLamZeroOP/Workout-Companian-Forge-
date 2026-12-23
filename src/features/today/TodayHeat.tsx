import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { MuscleMap } from '../../components/MuscleMap';
import type { MuscleContribution, MuscleGroup } from '../../domain/models';
import { formatSets, heatLevel, sideFor, type BodySide } from '../../domain/muscleHeat';
import { muscleLabels } from '../../domain/muscleSets';

export function TodayHeat({ headline, muscles, sets }: { headline: [string, string?]; muscles: MuscleGroup[]; sets: MuscleContribution }) {
  const [chosenSide, setChosenSide] = useState<BodySide | null>(null);
  const side = chosenSide ?? sideFor(muscles[0]);
  const shown = muscles.slice(0, 6);
  const most = Math.max(...shown.map(muscle => sets[muscle] ?? 0), 10);
  return <section className="today-heat" aria-labelledby="today-headline">
    <h2 id="today-headline">{headline[0]}{headline[1] && <> <span>{headline[1]}</span></>}</h2>
    <div className="today-heat-body">
      <div className="today-heat-figure" data-side={side}>
        <MuscleMap sets={sets} side="front" /><MuscleMap sets={sets} side="back" />
        <button type="button" className="text-action" onClick={() => setChosenSide(side === 'front' ? 'back' : 'front')}><RefreshCw size={14} aria-hidden="true" />{side === 'front' ? 'Show back' : 'Show front'}</button>
      </div>
      {shown.length > 0 && <div className="heat-bars"><h3>Sets this week</h3><ul>{shown.map(muscle => {
        const value = sets[muscle] ?? 0;
        return <li key={muscle}><span>{muscleLabels[muscle]}</span><strong>{formatSets(value)}</strong><i aria-hidden="true"><b className={`heat-bg heat-${heatLevel(value)}`} style={{ width: `${value / most * 100}%` }} /></i></li>;
      })}</ul></div>}
    </div>
  </section>;
}
