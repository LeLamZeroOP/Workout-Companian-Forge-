import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SettingsPage } from '../../src/features/settings/SettingsPage';
import { DataManagement } from '../../src/features/settings/DataManagement';
import { WorkoutPreferencesForm } from '../../src/features/settings/WorkoutPreferencesForm';
import { AppUpdate } from '../../src/components/AppUpdate';
import { createDefaultData } from '../../src/data/defaults';

const originalMatchMedia = window.matchMedia;
function usePhone() {
  Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }) });
}
afterEach(() => { Object.defineProperty(window, 'matchMedia', { configurable: true, value: originalMatchMedia }); });

const panels = { workout: <p>Workout panel</p>, appearance: <p>Appearance panel</p>, account: <label>Draft<input /></label>, about: <p>About panel</p> };
const list = () => screen.getByRole('navigation', { name: 'Setting groups' });

describe('Settings page', () => {
  it('shows the group list beside one group on wide screens', async () => {
    render(<SettingsPage {...panels} danger={<p>Danger panel</p>} />);
    expect(screen.getByText('Workout panel')).toBeVisible();
    expect(screen.getByText('Danger panel')).not.toBeVisible();
    await userEvent.click(within(list()).getByRole('button', { name: /Appearance/ }));
    expect(screen.getByText('Appearance panel')).toBeVisible();
    expect(screen.getByText('Workout panel')).not.toBeVisible();
    expect(within(list()).getByRole('button', { name: /Appearance/ })).toHaveAttribute('aria-current', 'true');
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
  });

  it('opens one sub-view at a time on phones, moving focus in and back out', async () => {
    usePhone();
    const user = userEvent.setup();
    render(<SettingsPage {...panels} />);
    expect(screen.getByText('Workout panel')).not.toBeVisible();
    const row = within(list()).getByRole('button', { name: /Account and data/ });
    await user.click(row);
    expect(screen.getByRole('heading', { name: 'Account and data' })).toHaveFocus();
    expect(screen.queryByRole('navigation', { name: 'Setting groups' })).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('Draft'), 'kept');
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(row).toHaveFocus();
    await user.click(row);
    expect(screen.getByLabelText('Draft')).toHaveValue('kept');
  });

  it('lists a danger zone only when there are resets', () => {
    render(<SettingsPage {...panels} />);
    expect(within(list()).queryByRole('button', { name: /Danger zone/ })).not.toBeInTheDocument();
  });

  it('opens Account and data with pending conflicts and keeps announcing them', async () => {
    usePhone();
    const user = userEvent.setup();
    render(<SettingsPage {...panels} conflictCount={2} />);
    expect(screen.getByLabelText('Draft')).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('2 changes conflict with a newer edit');
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(within(list()).getByRole('button', { name: /Account and data.*Needs review/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Open Account and data' }));
    expect(screen.getByLabelText('Draft')).toBeVisible();
  });

  it('separates backups from resets', () => {
    const data = createDefaultData();
    const { rerender } = render(<DataManagement data={data} onImport={vi.fn()} onReset={vi.fn()} section="data" />);
    expect(screen.getByRole('button', { name: 'Download backup' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reset all data' })).not.toBeInTheDocument();
    rerender(<DataManagement data={data} onImport={vi.fn()} onReset={vi.fn()} section="reset" />);
    expect(screen.queryByRole('button', { name: 'Download backup' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset all data' })).toBeInTheDocument();
  });

  it('explains vibration where unsupported without changing the saved value', async () => {
    const onSave = vi.fn();
    render(<WorkoutPreferencesForm settings={{ restAlertSound: true, restAlertVibration: true, keepScreenAwake: true }} onSave={onSave} />);
    expect(screen.getByRole('switch', { name: /Vibrate when rest ends.*cannot vibrate/ })).toBeChecked();
    await userEvent.click(screen.getByRole('switch', { name: /Sound when rest ends/ }));
    expect(onSave).toHaveBeenCalledWith({ restAlertSound: false, restAlertVibration: true, keepScreenAwake: true });
  });

  it('offers an update check without its own apply button', () => {
    render(<AppUpdate checkOnly />);
    expect(screen.getByRole('button', { name: 'Check for updates' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Update and reload' })).not.toBeInTheDocument();
  });
});
