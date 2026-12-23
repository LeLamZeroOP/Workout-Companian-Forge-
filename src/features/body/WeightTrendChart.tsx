import { useState } from 'react';
import { TrendChart } from '../../components/TrendChart';
import { getWeightTrend } from '../../domain/bodyMeasurements';
import { localDateString } from '../../domain/calendar';
import type { BodyMeasurement } from '../../domain/models';
import { quickRanges, rangeStart, type QuickRange } from '../progress/ranges';

export function WeightTrendChart({ measurements, now }: { measurements: BodyMeasurement[]; now: Date }) {
  const [range, setRange] = useState<QuickRange>('all');
  // Averages use every entry, so a shorter range starts from the right value.
  const trend = getWeightTrend(measurements);
  if (!trend.length) return null;
  const from = range === 'all' ? '' : localDateString(rangeStart(range, now));
  const shown = trend.filter(point => point.date >= from);
  return <>
    {trend.length > 1 && <div className="quick-ranges" role="group" aria-label="Weight chart range">{quickRanges.map(item => <button type="button" key={item.value} aria-pressed={range === item.value} onClick={() => setRange(item.value)}>{item.label}</button>)}</div>}
    {shown.length ? <TrendChart data={shown} series={[{ key: 'weightKg', label: 'Weight', unit: 'kg' }, { key: 'movingAverageKg', label: '7-entry average', unit: 'kg' }]} tableLabel="Weight trend data" sharedAxis zeroBaseline={false} /> : <p className="muted">No weight entries in this range. Choose a longer one.</p>}
  </>;
}
