'use client';

import type { FormEvent, ReactNode } from 'react';
import { Checkbox, NumberField, Segmented, SelectField } from '@/components/fields';
import {
  IconArrival,
  IconClipboard,
  IconClock,
  IconFile,
  IconHistory,
  IconPulse,
  IconReset,
  IconUser,
} from '@/components/icons';
import type { FormErrors, FormKey, FormState, NumericKey } from '@/lib/form';
import { RULES } from '@/lib/form';
import {
  ARRIVAL_MODES,
  COMPLAINT_SYSTEMS,
  DAYS,
  INSURANCE_TYPES,
  LANGUAGES,
  MENTAL_STATUSES,
  MONTHS,
  PAIN_LOCATIONS,
  SEXES,
  SITES,
  TRANSPORT_ORIGINS,
} from '@/lib/options';

interface TriageFormProps {
  form: FormState;
  errors: FormErrors;
  loading: boolean;
  onChange: <K extends FormKey>(key: K, value: FormState[K]) => void;
  onSubmit: () => void;
  onReset: () => void;
  onSample: () => void;
  onNow: () => void;
}

function Section({
  step,
  icon,
  title,
  description,
  action,
  children,
}: {
  step: number;
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="card" aria-labelledby={`sec-${step}`}>
      <header className="card__header">
        <span className="card__icon">{icon}</span>
        <div className="card__titles">
          <h2 className="card__title" id={`sec-${step}`}>
            <span className="card__step">{step}</span>
            {title}
          </h2>
          <p className="card__desc">{description}</p>
        </div>
        {action}
      </header>
      <div className="grid">{children}</div>
    </section>
  );
}

export default function TriageForm({
  form,
  errors,
  loading,
  onChange,
  onSubmit,
  onReset,
  onSample,
  onNow,
}: TriageFormProps) {
  const handle = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit();
  };

  /** Props shared by every plain numeric input. */
  const num = (key: NumericKey) => {
    const r = RULES[key];
    return {
      id: `f-${key}`,
      label: r.label,
      value: form[key],
      error: errors[key],
      unit: 'unit' in r ? r.unit : undefined,
      step: r.step,
      min: r.min,
      max: r.max,
      placeholder: r.placeholder,
      onChange: (v: string) => onChange(key, v),
    };
  };

  const errorCount = Object.keys(errors).length;

  return (
    <form onSubmit={handle} noValidate className="form" aria-label="Triage assessment form">
      {/* 1 ---- Arrival ---------------------------------------------------- */}
      <Section
        step={1}
        icon={<IconArrival />}
        title="Arrival"
        description="How and when the patient reached the department."
        action={
          <button type="button" className="btn btn--ghost btn--sm" onClick={onNow}>
            <IconClock width={16} height={16} />
            Use current time
          </button>
        }
      >
        <SelectField
          id="f-site_id"
          label="Site"
          value={form.site_id}
          options={SITES}
          onChange={(v) => onChange('site_id', v)}
          error={errors.site_id}
        />
        <SelectField
          id="f-arrival_mode"
          label="Arrival mode"
          value={form.arrival_mode}
          options={ARRIVAL_MODES}
          onChange={(v) => onChange('arrival_mode', v)}
          error={errors.arrival_mode}
        />
        <SelectField
          id="f-transport_origin"
          label="Transport origin"
          value={form.transport_origin}
          options={TRANSPORT_ORIGINS}
          onChange={(v) => onChange('transport_origin', v)}
          error={errors.transport_origin}
        />
        <SelectField
          id="f-arrival_day"
          label="Day of week"
          value={form.arrival_day}
          options={DAYS}
          onChange={(v) => onChange('arrival_day', v)}
          error={errors.arrival_day}
        />
        <NumberField {...num('arrival_hour')} />
        <SelectField
          id="f-arrival_month"
          label="Month"
          value={form.arrival_month}
          options={MONTHS}
          onChange={(v) => onChange('arrival_month', v)}
          error={errors.arrival_month}
        />
      </Section>

      {/* 2 ---- Patient ----------------------------------------------------- */}
      <Section
        step={2}
        icon={<IconUser />}
        title="Patient"
        description="Demographics and body measurements."
      >
        <NumberField {...num('age')} />
        <Segmented
          id="f-sex"
          label="Sex"
          value={form.sex}
          options={SEXES}
          onChange={(v) => onChange('sex', v)}
          error={errors.sex}
        />
        <SelectField
          id="f-language"
          label="Preferred language"
          value={form.language}
          options={LANGUAGES}
          onChange={(v) => onChange('language', v)}
          error={errors.language}
        />
        <SelectField
          id="f-insurance_type"
          label="Insurance"
          value={form.insurance_type}
          options={INSURANCE_TYPES}
          onChange={(v) => onChange('insurance_type', v)}
          error={errors.insurance_type}
        />
        <NumberField {...num('weight_kg')} />
        <NumberField {...num('height_cm')} />
      </Section>

      {/* 3 ---- Presenting complaint ---------------------------------------- */}
      <Section
        step={3}
        icon={<IconClipboard />}
        title="Presenting complaint"
        description="Main complaint, level of consciousness and pain."
      >
        <SelectField
          id="f-chief_complaint_system"
          label="Complaint, body system"
          value={form.chief_complaint_system}
          options={COMPLAINT_SYSTEMS}
          onChange={(v) => onChange('chief_complaint_system', v)}
          error={errors.chief_complaint_system}
        />
        <SelectField
          id="f-mental_status_triage"
          label="Mental status"
          value={form.mental_status_triage}
          options={MENTAL_STATUSES}
          onChange={(v) => onChange('mental_status_triage', v)}
          error={errors.mental_status_triage}
        />
        <SelectField
          id="f-pain_location"
          label="Pain location"
          value={form.pain_location}
          options={PAIN_LOCATIONS}
          onChange={(v) => onChange('pain_location', v)}
          error={errors.pain_location}
        />
        <NumberField
          {...num('pain_score')}
          notRecorded={{
            checked: form.pain_not_recorded,
            label: 'Pain score not recorded',
            onChange: (c) => onChange('pain_not_recorded', c),
          }}
        />
      </Section>

      {/* 4 ---- History ------------------------------------------------------ */}
      <Section
        step={4}
        icon={<IconHistory />}
        title="History"
        description="Healthcare use in the previous 12 months and current conditions."
      >
        <NumberField {...num('num_prior_ed_visits_12m')} />
        <NumberField {...num('num_prior_admissions_12m')} />
        <NumberField {...num('num_active_medications')} />
        <NumberField {...num('num_comorbidities')} />
      </Section>

      {/* 5 ---- Vital signs --------------------------------------------------- */}
      <Section
        step={5}
        icon={<IconPulse />}
        title="Vital signs"
        description="Measurements taken at triage. Mark anything that was not measured."
      >
        <NumberField {...num('heart_rate')} />
        <NumberField {...num('spo2')} />
        <NumberField {...num('gcs_total')} />
        <NumberField {...num('news2_score')} />

        <div className="bp-group">
          <div className="bp-group__fields">
            <NumberField {...num('systolic_bp')} disabled={form.bp_not_measured} />
            <NumberField {...num('diastolic_bp')} disabled={form.bp_not_measured} />
          </div>
          <Checkbox
            id="f-bp_not_measured"
            label="Blood pressure not measured"
            checked={form.bp_not_measured}
            onChange={(c) => onChange('bp_not_measured', c)}
          />
        </div>

        <NumberField
          {...num('respiratory_rate')}
          notRecorded={{
            checked: form.rr_not_measured,
            label: 'Not measured',
            onChange: (c) => onChange('rr_not_measured', c),
          }}
        />
        <NumberField
          {...num('temperature_c')}
          notRecorded={{
            checked: form.temp_not_measured,
            label: 'Not measured',
            onChange: (c) => onChange('temp_not_measured', c),
          }}
        />
      </Section>

      {/* ---- Actions --------------------------------------------------------- */}
      <div className="actions">
        {errorCount > 0 ? (
          <p className="actions__error" role="alert">
            {errorCount === 1 ? '1 field needs attention.' : `${errorCount} fields need attention.`}
          </p>
        ) : (
          <span />
        )}
        <div className="actions__buttons">
          <button type="button" className="btn btn--ghost" onClick={onSample} disabled={loading}>
            <IconFile width={16} height={16} />
            Load sample
          </button>
          <button type="button" className="btn btn--ghost" onClick={onReset} disabled={loading}>
            <IconReset width={16} height={16} />
            Clear form
          </button>
          <button type="submit" className="btn btn--primary" disabled={loading}>
            {loading ? 'Assessing…' : 'Assess acuity'}
          </button>
        </div>
      </div>
    </form>
  );
}
