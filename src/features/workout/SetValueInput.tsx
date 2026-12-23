import { useEffect, useId, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

const steps = {
  weightKg: { amount: 2.5, min: 0, decrease: 'Remove 2.5 kg', increase: 'Add 2.5 kg' },
  reps: { amount: 1, min: 1, decrease: 'Remove 1 rep', increase: 'Add 1 rep' },
};

export function SetValueInput({ label, displayLabel = label, unit, value, suggestion, field, onChange, onBlur }: {
  label: string;
  displayLabel?: string;
  unit?: string;
  value: number | null;
  /** Shown while the field is empty. It is not a value until the set is completed, stepped or typed over. */
  suggestion?: number;
  field: 'weightKg' | 'reps';
  onChange: (field: 'weightKg' | 'reps', value: string) => void;
  onBlur: () => void;
}) {
  const [text, setText] = useState(value === null ? '' : String(value));
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  useEffect(() => {
    if (document.activeElement !== input.current) setText(value === null ? '' : String(value));
  }, [value]);
  const suggested = value === null && text === '' && suggestion !== undefined;
  const step = steps[field];
  const base = value ?? (suggested ? suggestion! : null);
  function stepBy(direction: 1 | -1) {
    const next = String(Math.min(1000, Math.max(step.min, Math.round(((base ?? 0) + direction * step.amount) * 100) / 100)));
    setText(next);
    onChange(field, next);
    onBlur();
  }
  return <div className="set-field" data-suggested={suggested || undefined}>
    <label htmlFor={id}><span>{displayLabel}{unit && <small>{unit}</small>}</span>{suggested && <small className="set-suggestion-tag" aria-hidden="true">Last time</small>}</label>
    <div className="set-stepper">
      <button className="icon-button" type="button" aria-label={step.decrease} disabled={base === null || base <= step.min} onClick={() => stepBy(-1)}><Minus size={20} aria-hidden="true" /></button>
      <input id={id} data-set-entry={field} ref={input} aria-label={label} aria-describedby={suggested ? `${id}-hint` : undefined} placeholder={suggested ? String(suggestion) : '—'} autoComplete="off" inputMode={field === 'reps' ? 'numeric' : 'decimal'} type="text" value={text} onChange={event => {
        const next = event.target.value.replace(/^0+(?=\d)/, '');
        setText(next);
        onChange(field, next);
      }} onFocus={event => { if (value === 0) event.currentTarget.select(); }} onBlur={onBlur} />
      <button className="icon-button" type="button" aria-label={step.increase} disabled={base !== null && base >= 1000} onClick={() => stepBy(1)}><Plus size={20} aria-hidden="true" /></button>
    </div>
    {suggested && <span className="sr-only" id={`${id}-hint`}>Suggested from last session: {suggestion}. Complete set to log it.</span>}
  </div>;
}
