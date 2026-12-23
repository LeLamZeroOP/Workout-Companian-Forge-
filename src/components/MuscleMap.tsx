import type { MuscleContribution, MuscleGroup } from '../domain/models';
import { heatLevel, rankMuscles, sideFor, type BodySide } from '../domain/muscleHeat';

type Shape = [MuscleGroup | null, string];

// Each path draws the left half of the body; the right half is its mirror image.
const forearm = 'M37 163c-6 14-9 32-9 50 3 4 8 4 11 0 7-15 12-32 14-49-4 4-11 4-16-1z';
const upperArm = 'M46 112c-7 12-10 30-8 46 6 5 13 3 16-3 4-14 6-28 5-41-4-5-9-6-13-2z';
const lowerLeg = 'M71 288c-6 20-4 42 4 64h12c6-22 8-44 5-65-6 5-15 5-21 1z';
const shapes: Record<BodySide, Shape[]> = {
  front: [
    ['chest', 'M98 72H76c-10 3-15 14-15 27 8 12 24 14 37 7z'],
    ['frontDelts', 'M72 70c-7 0-13 2-18 6 3 6 4 12 4 18 4-9 8-17 14-24z'],
    ['sideDelts', 'M52 78c-5 5-7 12-7 20 0 6 2 9 4 11 3-4 5-8 7-12 0-7-1-13-4-19z'],
    ['biceps', upperArm], [null, forearm],
    ['abs', 'M98 112c-11 4-21 3-30-2 0 28 3 50 6 70l24 14z'],
    ['quads', 'M73 187c-9 24-11 58-3 92 7 6 18 6 23 0 5-27 6-54 4-78z'],
    ['calves', lowerLeg],
  ],
  back: [
    ['upperBack', 'M98 64l-22 8c4 8 7 17 9 26l13 12z'],
    ['rearDelts', 'M72 72c-17 0-27 9-27 26 0 6 2 9 4 11 7-12 18-20 28-23-1-5-3-10-5-14z'],
    ['lats', 'M77 90c-6 2-11 6-16 11 1 24 7 45 18 60l19 7v-54l-15-12z'],
    ['triceps', upperArm], [null, forearm],
    ['glutes', 'M98 174l-22-8c-6 9-8 20-7 32 8 8 20 9 29 3z'],
    ['hamstrings', 'M68 204c-6 24-6 52 2 76 7 6 18 6 23 0 5-25 6-48 4-73-9 5-20 4-29-3z'],
    ['calves', lowerLeg],
  ],
};

/** Decorative: the same numbers are always listed as text beside it. */
export function MuscleMap({ sets, side }: { sets: MuscleContribution; side: BodySide }) {
  return <svg className="muscle-map" data-side={side} viewBox="24 0 152 356" aria-hidden="true">
    <path className="muscle-map-body" d="M100 2c-11 0-19 10-19 23 0 8 3 15 8 20v14l-14 8h50l-14-8V45c5-5 8-12 8-20 0-13-8-23-19-23z" />
    {shapes[side].map(([muscle, path], index) => {
      const className = muscle ? `heat-fill heat-${heatLevel(sets[muscle] ?? 0)}` : 'muscle-map-body';
      return <g key={index} className={className}><path d={path} /><path d={path} transform="translate(200 0) scale(-1 1)" /></g>;
    })}
  </svg>;
}

/** A small figure for lists and summaries: both sides, or only the side with the most-trained muscle. */
export function MuscleFigure({ sets, mainSideOnly = false }: { sets: MuscleContribution; mainSideOnly?: boolean }) {
  const sides: BodySide[] = mainSideOnly ? [sideFor(rankMuscles(sets)[0])] : ['front', 'back'];
  return <span className="muscle-figure" aria-hidden="true">{sides.map(side => <MuscleMap key={side} sets={sets} side={side} />)}</span>;
}
