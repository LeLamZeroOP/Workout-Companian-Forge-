export const quickRanges = [
  { value: '4w', label: '4 weeks' },
  { value: '3m', label: '3 months' },
  { value: '1y', label: '1 year' },
  { value: 'all', label: 'All' },
] as const;

export type QuickRange = (typeof quickRanges)[number]['value'];

/** First day of a range that ends today, counting today. */
export function rangeStart(range: Exclude<QuickRange, 'all'>, now: Date): Date {
  const start = new Date(now);
  start.setHours(12, 0, 0, 0);
  if (range === '4w') start.setDate(start.getDate() - 27);
  else {
    const months = range === '3m' ? 3 : 12;
    // Clamp to the target month's end, so 31 May minus three months is not early March.
    const day = start.getDate();
    start.setDate(1);
    start.setMonth(start.getMonth() - months);
    start.setDate(Math.min(day, new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate()));
    start.setDate(start.getDate() + 1);
  }
  return start;
}
