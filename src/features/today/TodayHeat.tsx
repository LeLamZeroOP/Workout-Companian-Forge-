import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { HeatBars } from '../../components/HeatBars';
import { MuscleMap } from '../../components/MuscleMap';
import type { MuscleContribution, MuscleGroup } from '../../domain/models';
import { sideFor, type BodySide } from '../../domain/muscleHeat';

export function TodayHeat({ headline, muscles, sets }: { headline: [string, string?]; muscles: MuscleGroup[]; sets: MuscleContribution }) {
  const [chosenSide, setChosenSide] = useState<BodySide | null>(null);
  const side = chosenSide ?? sideFor(muscles[0]);
  return <section className="today-heat" aria-labelledby="today-headline">
    <h2 id="today-headline">{headline[0]}{headline[1] && <> <span>{headline[1]}</span></>}</h2>
    <div className="today-heat-body">
      <div className="today-heat-figure" data-side={side}>
        <MuscleMap sets={sets} side="front" /><MuscleMap sets={sets} side="back" />
        <button type="button" className="text-action" onClick={() => setChosenSide(side === 'front' ? 'back' : 'front')}><RefreshCw size={14} aria-hidden="true" />{side === 'front' ? 'Show back' : 'Show front'}</button>
      </div>
      <HeatBars title="Sets this week" muscles={muscles.slice(0, 6)} sets={sets} />
    </div>
  </section>;
}
