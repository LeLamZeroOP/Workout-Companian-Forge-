import { useState } from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createDefaultData } from '../../src/data/defaults';
import { createSession } from '../../src/domain/workout';
import { adjustRest, completeGuidedSet } from '../../src/domain/guidedWorkout';
import { GuidedWorkout } from '../../src/features/workout/GuidedWorkout';
import { WorkoutPage } from '../../src/features/workout/WorkoutPage';
import type { WorkoutSession } from '../../src/domain/models';

const startedAt = '2026-12-22T10:00:00.000Z';

function fixture() {
  const data = createDefaultData(); const program = data.programs[0]!;
  const session = createSession(program, program.workouts[0]!, data.exercises, startedAt);
  const previous = createSession(program, program.workouts[0]!, data.exercises, '2026-12-15T10:00:00.000Z');
  previous.completedAt = '2026-12-15T10:20:00.000Z';
  Object.assign(previous.exercises[0]!.sets[0]!, { completed: true, weightKg: 30, reps: 10 });
  Object.assign(previous.exercises[0]!.sets[1]!, { completed: true, weightKg: 32.5, reps: 8 });
  return { data, program, session, previous };
}

function Live({ initial, history, save = () => true }: { initial: WorkoutSession; history: WorkoutSession[]; save?: (session: WorkoutSession) => boolean }) {
  const [session, setSession] = useState(initial);
  return <GuidedWorkout session={session} history={history} onChange={next => { const ok = save(next); if (ok) setSession(next); return ok; }} onFinish={vi.fn()} onDiscard={vi.fn()} now={() => startedAt} />;
}

const weight = () => screen.getByLabelText('Weight in kilograms');
const reps = () => screen.getByLabelText('Repetitions');
const complete = () => screen.getByRole('button', { name: 'Complete set' });
const firstSet = (session: WorkoutSession) => session.exercises[0]!.sets[0]!;

beforeEach(() => localStorage.clear());

describe('prefill from the previous session', () => {
  it('suggests without saving or counting, then logs the suggestion in one tap', async () => {
    const { session, previous } = fixture(); const save = vi.fn<(session: WorkoutSession) => boolean>(() => true);
    render(<Live initial={session} history={[previous]} save={save} />);
    expect(weight()).toHaveValue('');
    expect(weight()).toHaveAttribute('placeholder', '30');
    expect(reps()).toHaveAttribute('placeholder', '10');
    expect(weight()).toHaveAccessibleDescription(/Suggested from last session: 30/);
    await userEvent.click(weight());
    await userEvent.tab();
    expect(save).not.toHaveBeenCalled();
    expect(screen.getByRole('progressbar', { name: 'Workout completion' })).toHaveAttribute('value', '0');
    await userEvent.click(complete());
    expect(firstSet(save.mock.lastCall![0])).toMatchObject({ weightKg: 30, reps: 10, completed: true });
  });

  it('logs a typed value in place of the suggestion', async () => {
    const { session, previous } = fixture(); const save = vi.fn<(session: WorkoutSession) => boolean>(() => true);
    render(<Live initial={session} history={[previous]} save={save} />);
    await userEvent.type(weight(), '35');
    expect(weight()).toHaveValue('35');
    await userEvent.click(complete());
    expect(firstSet(save.mock.lastCall![0])).toMatchObject({ weightKg: 35, reps: 10 });
  });

  it('never logs a suggestion into a field the user cleared, even after reopening', async () => {
    const { session, previous } = fixture(); const save = vi.fn<(session: WorkoutSession) => boolean>(() => true);
    const view = render(<Live initial={session} history={[previous]} save={save} />);
    await userEvent.type(weight(), '3');
    await userEvent.clear(weight());
    await userEvent.tab();
    expect(weight()).toHaveAttribute('placeholder', '—');
    expect(complete()).toBeDisabled();
    view.unmount();
    render(<Live initial={session} history={[previous]} save={save} />);
    expect(weight()).toHaveAttribute('placeholder', '—');
    expect(reps()).toHaveAttribute('placeholder', '10');
    expect(complete()).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Use previous set' }));
    expect(weight()).toHaveValue('30');
    expect(complete()).toBeEnabled();
  });

  it('suggests nothing without a matching previous set', () => {
    const { session } = fixture();
    render(<Live initial={session} history={[]} />);
    expect(weight()).toHaveAttribute('placeholder', '—');
    expect(reps()).toHaveAttribute('placeholder', '—');
    expect(complete()).toBeDisabled();
  });

  it('keeps the draft empty when saving the completed suggestion fails', async () => {
    const { session, previous } = fixture();
    render(<Live initial={session} history={[previous]} save={() => false} />);
    await userEvent.click(complete());
    expect(weight()).toHaveValue('');
    expect(screen.queryByRole('region', { name: 'Rest timer' })).not.toBeInTheDocument();
  });
});

describe('steppers', () => {
  it('steps from the suggestion by 2.5 kg and 1 rep', async () => {
    const { session, previous } = fixture(); const save = vi.fn<(session: WorkoutSession) => boolean>(() => true);
    render(<Live initial={session} history={[previous]} save={save} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add 2.5 kg' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove 1 rep' }));
    expect(weight()).toHaveValue('32.5');
    expect(reps()).toHaveValue('9');
    expect(firstSet(save.mock.lastCall![0])).toMatchObject({ weightKg: 32.5, reps: 9, completed: false });
  });

  it('never goes below zero load or one rep', async () => {
    const { session } = fixture();
    render(<Live initial={session} history={[]} />);
    expect(screen.getByRole('button', { name: 'Remove 2.5 kg' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Remove 1 rep' })).toBeDisabled();
    await userEvent.type(weight(), '1');
    await userEvent.click(screen.getByRole('button', { name: 'Remove 2.5 kg' }));
    expect(weight()).toHaveValue('0');
    expect(screen.getByRole('button', { name: 'Remove 2.5 kg' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Add 1 rep' }));
    expect(reps()).toHaveValue('1');
    expect(screen.getByRole('button', { name: 'Remove 1 rep' })).toBeDisabled();
  });
});

describe('rest adjustment', () => {
  function resting() {
    const { session } = fixture();
    Object.assign(firstSet(session), { weightKg: 30, reps: 10 });
    session.exercises[0]!.restSeconds = 30;
    return completeGuidedSet(session, session.exercises[0]!.id, firstSet(session).id, startedAt);
  }

  it('shortens, and ends the rest when the cut covers what is left', () => {
    const rest = resting();
    expect(adjustRest(rest, -15, startedAt).guide.restTimer).toMatchObject({ endsAt: '2026-12-22T10:00:15.000Z', durationSeconds: 15 });
    const ended = adjustRest(rest, -15, '2026-12-22T10:00:20.000Z');
    expect(ended.guide).toEqual({ currentExerciseId: rest.exercises[0]!.id, currentSetId: rest.exercises[0]!.sets[1]!.id, restTimer: null });
  });

  it('saves one end of rest and moves to the next set', async () => {
    const save = vi.fn<(session: WorkoutSession) => boolean>(() => true);
    render(<Live initial={resting()} history={[]} save={save} />);
    await userEvent.click(screen.getByRole('button', { name: 'Rest 15 seconds less' }));
    expect(screen.getByRole('progressbar', { name: 'Rest remaining' })).toHaveAttribute('value', '15');
    await userEvent.click(screen.getByRole('button', { name: 'Rest 15 seconds less' }));
    await act(async () => {});
    expect(screen.queryByRole('region', { name: 'Rest timer' })).not.toBeInTheDocument();
    expect(save.mock.calls.filter(call => call[0].guide.restTimer === null)).toHaveLength(1);
    expect(weight()).toHaveFocus();
  });
});

describe('set log', () => {
  it('opens a tapped completed set for editing and returns to the next set', async () => {
    const { session } = fixture(); const save = vi.fn<(session: WorkoutSession) => boolean>(() => true);
    Object.assign(firstSet(session), { weightKg: 30, reps: 10, completed: true });
    session.guide.currentSetId = session.exercises[0]!.sets[1]!.id;
    render(<Live initial={session} history={[]} save={save} />);
    const table = screen.getByRole('table', { name: `Sets for ${session.exercises[0]!.exerciseName}` });
    await userEvent.click(within(table).getByRole('cell', { name: '30 × 10' }));
    expect(screen.getByText('Editing completed set 1')).toBeInTheDocument();
    await userEvent.clear(weight());
    await userEvent.type(weight(), '40');
    await userEvent.click(screen.getByRole('button', { name: 'Done editing' }));
    expect(firstSet(save.mock.lastCall![0])).toMatchObject({ weightKg: 40, completed: true });
    expect(save.mock.lastCall![0].guide.currentSetId).toBe(session.exercises[0]!.sets[1]!.id);
    expect(screen.getByRole('button', { name: 'Undo set 1' })).toBeInTheDocument();
  });

  it('reopens a completed set whose values were cleared instead of keeping a blank result', async () => {
    const { session, previous } = fixture(); const save = vi.fn<(session: WorkoutSession) => boolean>(() => true);
    Object.assign(firstSet(session), { weightKg: 30, reps: 10, completed: true });
    session.guide.currentSetId = session.exercises[0]!.sets[1]!.id;
    render(<Live initial={session} history={[previous]} save={save} />);
    await userEvent.click(screen.getByRole('button', { name: 'Edit set 1' }));
    await userEvent.clear(reps());
    await userEvent.tab();
    expect(firstSet(save.mock.lastCall![0])).toMatchObject({ weightKg: 30, reps: null, completed: false });
    expect(screen.queryByRole('button', { name: 'Undo set 1' })).not.toBeInTheDocument();
    expect(complete()).toBeDisabled();
    await userEvent.type(reps(), '9');
    await userEvent.click(complete());
    expect(firstSet(save.mock.lastCall![0])).toMatchObject({ weightKg: 30, reps: 9, completed: true });
  });
});

describe('leaving and finishing', () => {
  function page(sessions: WorkoutSession[], onFinish = () => true) {
    const { data } = fixture();
    return <WorkoutPage programs={data.programs} catalog={data.exercises} sessions={sessions} lastSelectedProgramId={null} keepScreenAwake={false} onStart={vi.fn()} onChange={() => true} onDiscard={vi.fn()} onFinish={onFinish} />;
  }

  it('offers a labelled way back to Today', () => {
    const { session } = fixture();
    render(page([session]));
    expect(screen.getByRole('link', { name: 'Minimise workout' })).toHaveAttribute('href', '#today');
  });

  it('compares the finish summary with the last session of the same workout', async () => {
    const { session, previous } = fixture();
    Object.assign(firstSet(session), { weightKg: 35, reps: 10, completed: true });
    function Finishing() {
      const [sessions, setSessions] = useState([session, previous]);
      return page(sessions, () => { setSessions([{ ...session, completedAt: '2026-12-22T10:25:00.000Z' }, previous]); return true; });
    }
    render(<Finishing />);
    await userEvent.click(screen.getByRole('button', { name: 'Finish early' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save and finish' }));
    const summary = screen.getByRole('region', { name: 'Finished workout' });
    expect(summary).toHaveTextContent(`Compared with ${session.workoutName} on`);
    expect(within(summary).getByText('Working set').parentElement).toHaveTextContent('−1 vs last time');
    expect(within(summary).getByText('Duration').parentElement).toHaveTextContent('+5:00 vs last time');
    expect(within(summary).getByText('Recorded volume').parentElement).toHaveTextContent('−210 kg vs last time');
  });
});
