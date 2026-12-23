import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HistoryPage } from '../../src/features/history/HistoryPage';
import type { WorkoutSession } from '../../src/domain/models';
import { vi } from 'vitest';

const completed: WorkoutSession = {
  id: 'done', programId: 'program', programName: 'Strength', workoutTemplateId: 'push', workoutName: 'Push day',
  startedAt: '2026-09-22T09:00:00.000Z', completedAt: '2026-09-22T10:00:00.000Z', notes: '',
  guide: { currentExerciseId: null, currentSetId: null, restTimer: null },
  exercises: [{ id: 'press', exerciseId: 'db-press', exerciseName: 'Chest Press', muscleContribution: { chest: 1 }, restSeconds: 90, notes: '', sets: [{ id: 'set', weightKg: 30, reps: 10, kind: 'working', completed: true }] }],
};

describe('History page', () => {
  it('shows an empty state when no workouts have been completed', () => {
    render(<HistoryPage sessions={[]} />);
    expect(screen.getByText(/complete your first workout/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start a workout' })).not.toBeInTheDocument();
  });

  it('offers to start a workout from the empty state', () => {
    const openWorkout = vi.fn();
    render(<HistoryPage sessions={[]} onOpenWorkout={openWorkout} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start a workout' }));
    expect(openWorkout).toHaveBeenCalledOnce();
  });

  it('opens a completed workout with its set and summary details', async () => {
    render(<HistoryPage sessions={[completed]} />);
    await userEvent.click(screen.getByRole('button', { name: /push day/i }));
    expect(screen.getByText('Chest Press')).toBeInTheDocument();
    expect(screen.getByText('300 kg')).toBeInTheDocument();
  });

  it('searches saved notes and clears all filters together', async () => {
    const user = userEvent.setup();
    render(<HistoryPage sessions={[{ ...completed, notes: 'Deload week' }]} />);
    await user.type(screen.getByLabelText('Search history'), '  deload  ');
    expect(screen.getByRole('button', { name: /Open Push day/ })).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Search history'));
    await user.type(screen.getByLabelText('Search history'), 'unknown');
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByLabelText('Search history')).toHaveValue('');
    expect(screen.getByRole('button', { name: /Open Push day/ })).toBeInTheDocument();
  });

  it('retains session and exercise notes in the detail view and rounds duration correctly', async () => {
    render(<HistoryPage sessions={[{ ...completed, completedAt: '2026-09-22T09:59:45.000Z', notes: 'Felt strong', exercises: [{ ...completed.exercises[0]!, notes: 'Slow eccentric' }] }]} />);
    await userEvent.click(screen.getByRole('button', { name: /Open Push day/ }));
    expect(screen.getByText('Felt strong')).toBeInTheDocument();
    expect(screen.getByText('Slow eccentric')).toBeInTheDocument();
    expect(screen.getByText('1h 0m')).toBeInTheDocument();
  });

  it('requires confirmation to delete a completed workout', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    render(<HistoryPage sessions={[completed]} onDelete={onDelete} />);
    await user.click(screen.getByRole('button', { name: /Open Push day/ }));
    await user.click(screen.getByRole('button', { name: 'Delete workout' }));
    expect(onDelete).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('Chest Press')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete workout' }));
    await user.click(screen.getByRole('button', { name: 'Delete from history' }));
    expect(onDelete).toHaveBeenCalledWith(completed.id);
  });

  it('does not transfer a removed session confirmation to another workout', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    const other = { ...completed, id: 'other', workoutName: 'Pull day' };
    const view = render(<HistoryPage sessions={[completed, other]} onDelete={onDelete} />);
    await user.click(screen.getByRole('button', { name: /Open Push day/ }));
    await user.click(screen.getByRole('button', { name: 'Delete workout' }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    view.rerender(<HistoryPage sessions={[other]} onDelete={onDelete} />);
    await user.click(screen.getByRole('button', { name: /Open Pull day/ }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Delete workout' }));
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Delete Pull day?');
  });

  it('explains reversed date filters and disables the CSV export until corrected', async () => {
    render(<HistoryPage sessions={[completed]} />);
    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-09-23' } });
    fireEvent.change(screen.getByLabelText('Through'), { target: { value: '2026-09-22' } });
    expect(screen.getByRole('alert')).toHaveTextContent('Choose valid dates with the start on or before the end');
    expect(screen.queryByRole('button', { name: 'More history actions' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Open Push day/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'More history actions' }));
    expect(screen.getByRole('menuitem', { name: 'Export history CSV' })).toBeInTheDocument();
  });

  it('marks heaviest-load records from earlier sessions only', async () => {
    const heavier = { ...completed, id: 'heavier', workoutName: 'Heavy day', completedAt: '2026-09-24T10:00:00.000Z', exercises: [{ ...completed.exercises[0]!, sets: [{ ...completed.exercises[0]!.sets[0]!, weightKg: 35 }] }] };
    render(<HistoryPage sessions={[heavier, completed]} />);
    expect(screen.getByRole('button', { name: /Open Push day/ })).not.toHaveTextContent('Record');
    await userEvent.click(screen.getByRole('button', { name: 'Open Heavy day from Strength, heaviest-load record: Chest Press' }));
    expect(screen.getByText('Heaviest load so far')).toBeInTheDocument();
  });

  it('shows a month of sessions and opens a chosen day with the keyboard', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 9, 1, 12));
    const user = userEvent.setup();
    render(<HistoryPage sessions={[{ ...completed, completedAt: new Date(2026, 8, 30, 12).toISOString() }]} />);
    await user.click(screen.getByRole('button', { name: 'Calendar' }));
    expect(screen.getByRole('grid', { name: 'October 2026' })).toBeInTheDocument();
    const first = screen.getByRole('button', { name: /October 1, 2026: no sessions, today/ });
    expect(first).toHaveAttribute('tabindex', '0');
    first.focus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('grid', { name: 'September 2026' })).toBeInTheDocument();
    const day = screen.getByRole('button', { name: /September 30, 2026: 1 completed session$/ });
    expect(day).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(day.closest('td')).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('button', { name: /Open Push day/ }));
    await user.click(screen.getByRole('button', { name: 'All workouts' }));
    expect(screen.getByRole('grid', { name: 'September 2026' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('grid', { name: 'October 2026' })).toBeInTheDocument();
    expect(screen.getByText('Choose a day to see its sessions.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Previous month' }));
    await user.click(screen.getByRole('button', { name: /September 29, 2026: no sessions/ }));
    expect(screen.getByText('No completed sessions on this day.')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('offers to repeat a workout only when a handler is given and nothing is running', async () => {
    const user = userEvent.setup();
    const onRepeat = vi.fn();
    const view = render(<HistoryPage sessions={[completed]} />);
    await user.click(screen.getByRole('button', { name: /Open Push day/ }));
    expect(screen.queryByRole('button', { name: 'Repeat this workout' })).not.toBeInTheDocument();
    view.rerender(<HistoryPage sessions={[completed]} onRepeat={onRepeat} />);
    await user.click(screen.getByRole('button', { name: 'Repeat this workout' }));
    expect(onRepeat).toHaveBeenCalledWith(completed);
    view.rerender(<HistoryPage sessions={[completed, { ...completed, id: 'now', completedAt: null }]} onRepeat={onRepeat} />);
    expect(screen.getByRole('button', { name: 'Repeat this workout' })).toBeDisabled();
  });
});
