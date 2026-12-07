'use client';

import type { ReactNode } from 'react';
import type { Option } from '@/lib/options';

interface FieldShellProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}

export function Field({ id, label, error, hint, className, children }: FieldShellProps) {
  const cls = ['field', error ? 'field--error' : '', className ?? ''].filter(Boolean).join(' ');
  return (
    <div className={cls}>
      <label htmlFor={id} className="field__label">
        {label}
      </label>
      {children}
      {error ? (
        <p className="field__msg field__msg--error" id={`${id}-msg`} role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="field__msg" id={`${id}-msg`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

interface SelectFieldProps {
  id: string;
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  className?: string;
}

export function SelectField({
  id,
  label,
  value,
  options,
  onChange,
  error,
  placeholder = 'Select',
  className,
}: SelectFieldProps) {
  return (
    <Field id={id} label={label} error={error} className={className}>
      <select
        id={id}
        name={id}
        className="control control--select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-msg` : undefined}
        data-empty={value === '' ? 'true' : 'false'}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

interface NumberFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  unit?: string;
  step?: string;
  min?: number;
  max?: number;
  placeholder?: string;
  disabled?: boolean;
  /** Renders a "not recorded" checkbox under the input. */
  notRecorded?: { checked: boolean; label: string; onChange: (checked: boolean) => void };
  className?: string;
}

export function NumberField({
  id,
  label,
  value,
  onChange,
  error,
  unit,
  step,
  min,
  max,
  placeholder,
  disabled,
  notRecorded,
  className,
}: NumberFieldProps) {
  const isOff = disabled || notRecorded?.checked;
  return (
    <Field id={id} label={label} error={error} className={className}>
      <div className="input-wrap">
        <input
          id={id}
          name={id}
          type="number"
          inputMode="decimal"
          className={`control${unit ? ' control--with-unit' : ''}`}
          value={isOff ? '' : value}
          onChange={(e) => onChange(e.target.value)}
          onWheel={(e) => e.currentTarget.blur()}
          step={step}
          min={min}
          max={max}
          placeholder={isOff ? 'Not recorded' : placeholder}
          disabled={isOff}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-msg` : undefined}
        />
        {unit ? <span className="input-wrap__unit">{unit}</span> : null}
      </div>
      {notRecorded ? (
        <Checkbox
          id={`${id}-na`}
          label={notRecorded.label}
          checked={notRecorded.checked}
          onChange={notRecorded.onChange}
        />
      ) : null}
    </Field>
  );
}

interface CheckboxProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function Checkbox({ id, label, checked, onChange }: CheckboxProps) {
  return (
    <label className="check" htmlFor={id}>
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="check__box" aria-hidden="true" />
      <span className="check__label">{label}</span>
    </label>
  );
}

interface SegmentedProps {
  id: string;
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  error?: string;
}

/** Compact radio group for short option lists. */
export function Segmented({ id, label, value, options, onChange, error }: SegmentedProps) {
  return (
    <div className={`field${error ? ' field--error' : ''}`}>
      <span className="field__label" id={`${id}-label`}>
        {label}
      </span>
      <div className="segmented" role="radiogroup" aria-labelledby={`${id}-label`}>
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={active}
              className={`segmented__item${active ? ' is-active' : ''}`}
              onClick={() => onChange(o.value)}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      {error ? (
        <p className="field__msg field__msg--error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
