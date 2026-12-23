import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, vi } from 'vitest';
import { NutritionPage } from '../../src/features/nutrition/NutritionPage';
import { commonFoods } from '../../src/data/foods/catalog';

describe('NutritionPage', () => {
  it('adds a catalog food to the selected meal and shows updated totals', async () => {
    const onAddEntry = vi.fn();
    render(<NutritionPage foods={commonFoods} entries={[]} targets={[]} onAddEntry={onAddEntry} onDeleteEntry={vi.fn()} onSaveCustomFood={vi.fn()} date="2026-09-24" />);
    await userEvent.click(screen.getByRole('button', { name: /add breakfast/i }));
    await userEvent.type(screen.getByLabelText(/search foods/i), 'chicken breast');
    await userEvent.click(screen.getByRole('button', { name: /chicken breast/i }));
    const serving = screen.getByRole('button', { name: /1 breast/i });
    expect(serving).toHaveAttribute('aria-pressed', 'true');
    const amount = screen.getByLabelText(/amount in grams/i);
    await userEvent.clear(amount);
    await userEvent.type(amount, '150');
    expect(serving).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(screen.getByRole('button', { name: /add to breakfast/i }));
    expect(onAddEntry).toHaveBeenCalledWith(expect.objectContaining({ meal: 'breakfast', localDate: '2026-09-24', grams: 150, nutrients: expect.objectContaining({ proteinG: 46.5 }) }));
  });

  it('shows a saved target and food snapshot entries', () => {
    render(<NutritionPage foods={commonFoods} entries={[{ id: 'one', localDate: '2026-09-24', meal: 'lunch', foodId: null, foodName: 'My lunch', grams: 200, servingDescription: '1 bowl', nutrients: { caloriesKcal: 550, proteinG: 35, carbsG: 60, fatG: 18, fiberG: 8, sodiumMg: 500 }, source: 'custom', sourceId: null }]} targets={[{ id: 'target', effectiveFrom: '2026-09-01', mode: 'manual', caloriesKcal: 2200, proteinG: 150, carbsG: 250, fatG: 65, formulaVersion: null }]} onAddEntry={vi.fn()} onDeleteEntry={vi.fn()} onSaveCustomFood={vi.fn()} date="2026-09-24" />);
    expect(screen.getByText('550')).toBeInTheDocument();
    expect(screen.getByText(/of 2,200 kcal/i)).toBeInTheDocument();
    expect(screen.getByText('My lunch')).toBeInTheDocument();
  });

  it('closes the food dialog with Escape and returns focus to its opener', async () => {
    const user = userEvent.setup();
    render(<NutritionPage foods={commonFoods} entries={[]} targets={[]} onAddEntry={vi.fn()} onDeleteEntry={vi.fn()} onSaveCustomFood={vi.fn()} date="2026-09-24" />);
    const opener = screen.getByRole('button', { name: /add breakfast/i });

    await user.click(opener);
    expect(screen.getByRole('dialog', { name: /add food/i })).toBeInTheDocument();
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog', { name: /add food/i })).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it('opens manual target editing without requiring a body profile', async () => {
    const user = userEvent.setup();
    const onSaveNutritionTarget = vi.fn();
    render(<NutritionPage foods={commonFoods} entries={[]} targets={[]} onAddEntry={vi.fn()} onDeleteEntry={vi.fn()} onSaveCustomFood={vi.fn()} onSaveNutritionTarget={onSaveNutritionTarget} date="2026-09-24" />);

    await user.click(screen.getByRole('button', { name: 'Set manual target' }));
    expect(screen.getByRole('heading', { name: 'Daily target' })).toBeInTheDocument();
    await user.type(screen.getByLabelText('Calories per day'), '2200');
    await user.type(screen.getByLabelText('Protein in grams'), '150');
    await user.type(screen.getByLabelText('Carbs in grams'), '240');
    await user.type(screen.getByLabelText('Fat in grams'), '70');
    await user.click(screen.getByRole('button', { name: 'Save target' }));

    expect(onSaveNutritionTarget).toHaveBeenCalledWith(expect.objectContaining({ effectiveFrom: '2026-09-24', mode: 'manual', caloriesKcal: 2200 }));
  });
});

describe('NutritionPage calories and quick add', () => {
  const originalMatchMedia = window.matchMedia;
  afterEach(() => { Object.defineProperty(window, 'matchMedia', { configurable: true, value: originalMatchMedia }); });
  const target = { id: 'target', effectiveFrom: '2026-09-01', mode: 'manual' as const, caloriesKcal: 2000, proteinG: 150, carbsG: 250, fatG: 65, formulaVersion: null };
  const meal = (caloriesKcal: number) => ({ id: 'one', localDate: '2026-09-24', meal: 'lunch' as const, foodId: null, foodName: 'My lunch', grams: 200, servingDescription: '1 bowl', nutrients: { caloriesKcal, proteinG: null, carbsG: 60, fatG: 18, fiberG: null, sodiumMg: null }, source: 'custom' as const, sourceId: null });
  const page = (calories: number, targets = [target]) => <NutritionPage foods={commonFoods} entries={[meal(calories)]} targets={targets} onAddEntry={vi.fn()} onDeleteEntry={vi.fn()} onSaveCustomFood={vi.fn()} date="2026-09-24" />;

  it('leads with calories remaining, marks over target and keeps unknown macros incomplete', () => {
    const { rerender, container } = render(page(550));
    const calories = () => container.querySelector('.calorie-metric')!;
    expect(calories()).toHaveTextContent('1,450 kcal remaining');
    rerender(page(2300));
    expect(calories()).toHaveTextContent('300 kcal over target');
    expect(calories()).toHaveClass('is-over');
    expect(screen.getByText('Known total · incomplete data')).toBeInTheDocument();
    rerender(page(550, []));
    expect(calories()).toHaveTextContent('550 kcal eaten');
  });

  it('keeps an Add food button on phones that lets the meal be chosen', async () => {
    const user = userEvent.setup();
    render(page(550));
    expect(screen.queryByRole('button', { name: 'Add food' })).not.toBeInTheDocument();
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }) });
    render(page(550));
    await user.click(screen.getByRole('button', { name: 'Add food' }));
    const meals = screen.getByRole('group', { name: 'Meal' });
    await user.click(within(meals).getByRole('button', { name: 'Dinner' }));
    expect(within(meals).getByRole('button', { name: 'Dinner' })).toHaveAttribute('aria-pressed', 'true');
  });
});
