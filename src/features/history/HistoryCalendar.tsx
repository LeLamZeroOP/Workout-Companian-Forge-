import { useLayoutEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { dayHeatLevel } from '../../domain/muscleHeat';
import { getSessionSummary } from '../../domain/progress';
import type { WorkoutSession } from '../../domain/models';
import { addDays, addMonths, monthWeeks, sessionsByLocalDate } from '../../domain/monthCalendar';

const asDate = (date: string) => new Date(`${date}T12:00:00`);

/** A month of completed sessions. One day is in the tab order; arrows move by day and week, Page Up/Down by month. */
export function HistoryCalendar({ sessions, records, focusDate, selectedDate, today, onFocusDate, onSelectDate }: {
  sessions: WorkoutSession[];
  records: ReadonlyMap<string, unknown>;
  focusDate: string;
  selectedDate: string | null;
  today: string;
  onFocusDate: (date: string) => void;
  onSelectDate: (date: string) => void;
}) {
  const grid = useRef<HTMLTableElement>(null);
  const moveFocus = useRef(false);
  const days = sessionsByLocalDate(sessions);
  const month = asDate(focusDate);
  const title = month.toLocaleDateString([], { month: 'long', year: 'numeric' });
  const weeks = monthWeeks(month.getFullYear(), month.getMonth());

  useLayoutEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-date="${focusDate}"]`)?.focus();
  }, [focusDate]);

  function onKeyDown(event: React.KeyboardEvent, date: string) {
    const weekday = (asDate(date).getDay() + 6) % 7;
    const next = event.key === 'ArrowLeft' ? addDays(date, -1)
      : event.key === 'ArrowRight' ? addDays(date, 1)
      : event.key === 'ArrowUp' ? addDays(date, -7)
      : event.key === 'ArrowDown' ? addDays(date, 7)
      : event.key === 'Home' ? addDays(date, -weekday)
      : event.key === 'End' ? addDays(date, 6 - weekday)
      : event.key === 'PageUp' ? addMonths(date, -1)
      : event.key === 'PageDown' ? addMonths(date, 1)
      : null;
    if (!next) return;
    event.preventDefault();
    moveFocus.current = next !== date;
    onFocusDate(next);
  }

  return <div className="history-calendar">
    <div className="history-calendar-header">
      <button type="button" className="icon-button" aria-label="Previous month" onClick={() => onFocusDate(addMonths(focusDate, -1))}><ChevronLeft size={18} aria-hidden="true" /></button>
      <h3 aria-live="polite">{title}</h3>
      <button type="button" className="icon-button" aria-label="Next month" onClick={() => onFocusDate(addMonths(focusDate, 1))}><ChevronRight size={18} aria-hidden="true" /></button>
    </div>
    <table ref={grid} role="grid" aria-label={title}>
      <thead><tr>{Array.from({ length: 7 }, (_, index) => { const day = new Date(2024, 0, 1 + index, 12); return <th key={index} scope="col" abbr={day.toLocaleDateString([], { weekday: 'long' })}>{day.toLocaleDateString([], { weekday: 'short' })}</th>; })}</tr></thead>
      <tbody>{weeks.map((week, weekIndex) => <tr key={weekIndex}>{week.map((date, index) => {
        if (!date) return <td key={index} />;
        const entries = days.get(date) ?? [];
        const hasRecord = entries.some(session => records.has(session.id));
        const label = `${asDate(date).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}: ${entries.length ? `${entries.length} completed ${entries.length === 1 ? 'session' : 'sessions'}` : 'no sessions'}${hasRecord ? ', heaviest-load record' : ''}${date === today ? ', today' : ''}`;
        return <td key={date} aria-selected={date === selectedDate}>
          <button type="button" data-date={date} className={`${entries.length ? `has-workout heat-bg heat-${dayHeatLevel(entries.reduce((sum, session) => sum + getSessionSummary(session).completedSets, 0))} ` : ''}${date === today ? 'is-today' : ''}`} aria-label={label} aria-current={date === today ? 'date' : undefined} tabIndex={date === focusDate ? 0 : -1} onClick={() => { onFocusDate(date); onSelectDate(date); }} onKeyDown={event => onKeyDown(event, date)}>
            <span aria-hidden="true">{asDate(date).getDate()}</span>
            {entries.length > 0 && <i aria-hidden="true" className={hasRecord ? 'is-record' : undefined}>{entries.length > 1 ? entries.length : ''}</i>}
          </button>
        </td>;
      })}</tr>)}</tbody>
    </table>
    <p className="field-help">Hotter days have more working sets. A ring marks a heaviest-load record.</p>
  </div>;
}
