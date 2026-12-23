import { describe, expect, it } from 'vitest';
import { estimateWorkoutMinutes } from '../../src/domain/workoutEstimate';

describe('workout length estimate', () => {
  it('counts time per set and rest, without rest after the last set', () => {
    // 3 × (45 + 90) + 2 × (45 + 60) - 60 = 555 seconds
    expect(estimateWorkoutMinutes([{ targetSets: 3, restSeconds: 90 }, { targetSets: 2, restSeconds: 60 }])).toBe(9);
  });

  it('is zero with no sets and tolerates half-typed values', () => {
    expect(estimateWorkoutMinutes([])).toBe(0);
    expect(estimateWorkoutMinutes([{ targetSets: Number.NaN, restSeconds: -5 }])).toBe(0);
    expect(estimateWorkoutMinutes([{ targetSets: 1, restSeconds: 600 }])).toBe(1);
  });
});
