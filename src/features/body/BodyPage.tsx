import { OverlayPresence } from '../../components/OverlayPresence';
import { formatDisplayDate } from '../../domain/calendar';
import { canonical } from '../../domain/canonical';
import { useState } from 'react';
import { Plus, Scale } from 'lucide-react';
import type { BodyMeasurement, BodyProfile, NutritionTarget } from '../../domain/models';
import { getLatestMeasurement, getRecentWeightChange, getWeightChange, nextMeasurementOrder, sortMeasurements } from '../../domain/bodyMeasurements';
import { calculateMacroGrams, estimateNutritionTarget } from '../../domain/energyEstimate';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { MeasurementForm } from './MeasurementForm';
import { BodyProfileForm } from './BodyProfileForm';
import { WeightTrendChart } from './WeightTrendChart';
import { MeasurementHistory } from './MeasurementHistory';
import { useIsPhone } from '../settings/useIsPhone';

export interface BodyPageProps {
  profile: BodyProfile | null;
  measurements: BodyMeasurement[];
  onSaveProfile: (profile: BodyProfile) => boolean | void;
  onSaveMeasurement: (entry: BodyMeasurement) => boolean | void;
  onDeleteMeasurement: (id: string) => boolean | void;
  onSaveNutritionTarget?: (target: NutritionTarget) => boolean | void;
  now?: Date;
}

function ageOnDate(birthDate: string, now: Date): number {
  const birth = new Date(`${birthDate}T00:00:00`);
  let age = now.getFullYear() - birth.getFullYear();
  if (now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())) age -= 1;
  return age;
}

const signedKg = (change: number) => `${change > 0 ? '+' : change < 0 ? '−' : ''}${Math.abs(change).toFixed(1)} kg`;

export function BodyPage({ profile, measurements, onSaveProfile, onSaveMeasurement, onDeleteMeasurement, onSaveNutritionTarget, now = new Date() }: BodyPageProps) {
  const [mode, setMode] = useState<'summary' | 'measurement' | 'profile'>('summary');
  const [editing, setEditing] = useState<BodyMeasurement | undefined>();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const phone = useIsPhone();
  const latest = getLatestMeasurement(measurements);
  const change = getWeightChange(measurements);
  const monthChange = getRecentWeightChange(measurements, now);
  const sorted = sortMeasurements(measurements);
  const estimate = profile?.targetMode === 'calculated' && latest ? estimateNutritionTarget({ age: ageOnDate(profile.birthDate, now), weightKg: latest.weightKg, heightCm: profile.heightCm, equationSex: profile.equationSex, activityLevel: profile.activityLevel, goal: profile.goal, eligibleAdult: profile.estimateEligibilityConfirmed === true }) : null;
  const macros = estimate?.status === 'estimated' ? calculateMacroGrams(estimate.midpointKcal, { protein: 25, carbs: 45, fat: 30 }) : null;

  const measurementConflict = editing !== undefined && canonical(measurements.find(item => item.id === editing.id) ?? null) !== canonical(editing);
  if (mode === 'measurement') return <>{measurementConflict && <p className="error-banner" role="alert">This measurement changed elsewhere. Your draft is still open. Cancel and reopen it before editing.</p>}<MeasurementForm saveDisabled={measurementConflict} initial={editing} now={now} entryOrder={editing ? editing.entryOrder ?? measurements.findIndex((entry) => entry.id === editing.id) : nextMeasurementOrder(measurements)} onSave={(entry) => { if (measurementConflict) return; if (onSaveMeasurement(entry) === false) return; setEditing(undefined); setMode('summary'); }} onCancel={() => { setEditing(undefined); setMode('summary'); }} /></>;
  if (mode === 'profile') return <BodyProfileForm initial={profile} onSave={(value) => { if (onSaveProfile(value) === false) return; setMode('summary'); }} onCancel={() => setMode('summary')} />;

  function useEstimate() {
    if (estimate?.status !== 'estimated' || !macros || !onSaveNutritionTarget) return;
    const effectiveFrom = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    onSaveNutritionTarget({ id: crypto.randomUUID(), effectiveFrom, mode: 'calculated', caloriesKcal: estimate.midpointKcal, proteinG: macros.proteinG, carbsG: macros.carbsG, fatG: macros.fatG, formulaVersion: estimate.formulaVersion });
  }

  const estimateTitle = estimate?.status === 'estimated' ? `${estimate.targetLowKcal.toLocaleString()} to ${estimate.targetHighKcal.toLocaleString()} kcal` : 'Profile needed';
  const estimateBody = <>{estimate?.status === 'estimated' && macros ? <><p>Estimated daily target range</p><div className="macro-inline"><span><strong>{macros.proteinG} g</strong>Protein</span><span><strong>{macros.carbsG} g</strong>Carbs</span><span><strong>{macros.fatG} g</strong>Fat</span></div><p className="estimate-note">Estimate based on Mifflin-St Jeor, your latest weight, profile activity and goal. Macro split: 25% protein, 45% carbs, 30% fat. Applying this target is optional.</p></> : <p className="muted">Review your profile and confirm eligibility to see an optional estimate, or choose manual targets.</p>}<div className="form-actions">{estimate?.status === 'estimated' && onSaveNutritionTarget && <button className="primary-action" type="button" onClick={useEstimate}>Use this target</button>}<button className="secondary-action" type="button" onClick={() => setMode('profile')}>{profile ? 'Edit profile' : 'Set up profile'}</button></div></>;

  return <section className="analytics-stack body-page">
    {!latest ? <section className="empty-stage body-empty"><p className="eyebrow">Body tracking</p><h2>Start with today's weight.</h2><p>Build a private trend over time, then add a profile if you want calorie and macro estimates.</p><div className="form-actions"><button className="primary-action" type="button" onClick={() => setMode('measurement')}><Scale size={18} aria-hidden="true" />Log weight</button><button className="secondary-action" type="button" onClick={() => setMode('profile')}>Set up profile</button></div></section> : <>
      <div className="body-overview-grid">
        <section className="body-weight-card"><div className="section-heading"><div><p className="eyebrow">Latest weight</p><h2>{latest.weightKg} kg</h2><p className="body-weight-date">Recorded <time dateTime={latest.localDate ?? latest.recordedAt}>{formatDisplayDate(latest.localDate ?? latest.recordedAt)}</time></p></div><Scale size={22} aria-hidden="true" /></div><ul className="weight-changes"><li>{change === null ? 'Add another entry to see change.' : `${signedKg(change)} from previous entry`}</li>{monthChange !== null && measurements.length > 2 && <li>{`${signedKg(monthChange)} in the last 30 days`}</li>}</ul><button className="primary-action" type="button" onClick={() => setMode('measurement')}><Plus size={17} aria-hidden="true" />Log measurement</button></section>
        <section className="body-target-card">{phone
          // One card with the weight above on phones, so the weight chart starts on the first screen.
          ? <details className="body-estimate"><summary><span><span className="eyebrow">Nutrition estimate</span><strong>{estimateTitle}</strong></span></summary>{estimateBody}</details>
          : <><div className="section-heading"><div><p className="eyebrow">Nutrition estimate</p><h2>{estimateTitle}</h2></div></div>{estimateBody}</>}</section>
      </div>
      <section className="analytics-card"><div className="section-heading"><h2>Weight trend</h2></div><WeightTrendChart measurements={measurements} now={now} /></section>
      <MeasurementHistory entries={sorted} onEdit={entry => { setEditing(entry); setMode('measurement'); }} onDelete={setDeleteId} />
    </>}
    <OverlayPresence>{deleteId && <ConfirmDialog title="Delete this measurement?" message="This body entry will be permanently removed from your local history." confirmLabel="Delete" onCancel={() => setDeleteId(null)} onConfirm={() => { if (onDeleteMeasurement(deleteId) !== false) setDeleteId(null); }} />}</OverlayPresence>
  </section>;
}
