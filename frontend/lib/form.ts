import type { PatientPayload } from './types';

/** All inputs are kept as strings while typing; they are converted on submit. */
export interface FormState {
  // Arrival
  site_id: string;
  arrival_mode: string;
  transport_origin: string;
  arrival_day: string;
  arrival_hour: string;
  arrival_month: string;
  // Patient
  age: string;
  sex: string;
  language: string;
  insurance_type: string;
  weight_kg: string;
  height_cm: string;
  // Presenting complaint
  chief_complaint_system: string;
  mental_status_triage: string;
  pain_location: string;
  pain_score: string;
  pain_not_recorded: boolean;
  // History
  num_prior_ed_visits_12m: string;
  num_prior_admissions_12m: string;
  num_active_medications: string;
  num_comorbidities: string;
  // Vital signs
  heart_rate: string;
  spo2: string;
  gcs_total: string;
  news2_score: string;
  systolic_bp: string;
  diastolic_bp: string;
  bp_not_measured: boolean;
  respiratory_rate: string;
  rr_not_measured: boolean;
  temperature_c: string;
  temp_not_measured: boolean;
}

export type FormKey = keyof FormState;
export type FormErrors = Partial<Record<FormKey, string>>;

export const EMPTY_FORM: FormState = {
  site_id: '',
  arrival_mode: '',
  transport_origin: '',
  arrival_day: '',
  arrival_hour: '',
  arrival_month: '',
  age: '',
  sex: '',
  language: '',
  insurance_type: '',
  weight_kg: '',
  height_cm: '',
  chief_complaint_system: '',
  mental_status_triage: '',
  pain_location: '',
  pain_score: '',
  pain_not_recorded: false,
  num_prior_ed_visits_12m: '',
  num_prior_admissions_12m: '',
  num_active_medications: '',
  num_comorbidities: '',
  heart_rate: '',
  spo2: '',
  gcs_total: '',
  news2_score: '',
  systolic_bp: '',
  diastolic_bp: '',
  bp_not_measured: false,
  respiratory_rate: '',
  rr_not_measured: false,
  temperature_c: '',
  temp_not_measured: false,
};

/** Example patient used by the "Load sample" button. */
export const SAMPLE_FORM: Omit<FormState, 'arrival_day' | 'arrival_hour' | 'arrival_month'> = {
  site_id: 'SITE-HEL-01',
  arrival_mode: 'ambulance',
  transport_origin: 'home',
  age: '67',
  sex: 'M',
  language: 'Finnish',
  insurance_type: 'public',
  weight_kg: '84',
  height_cm: '176',
  chief_complaint_system: 'cardiovascular',
  mental_status_triage: 'alert',
  pain_location: 'chest',
  pain_score: '8',
  pain_not_recorded: false,
  num_prior_ed_visits_12m: '2',
  num_prior_admissions_12m: '1',
  num_active_medications: '6',
  num_comorbidities: '4',
  heart_rate: '112',
  spo2: '92',
  gcs_total: '15',
  news2_score: '6',
  systolic_bp: '88',
  diastolic_bp: '54',
  bp_not_measured: false,
  respiratory_rate: '24',
  rr_not_measured: false,
  temperature_c: '37.2',
  temp_not_measured: false,
};

// --------------------------------------------------------------------------- //
// Numeric rules (same limits as the API, so errors are caught before sending)
// --------------------------------------------------------------------------- //
export interface NumberRule {
  label: string;
  min: number;
  max: number;
  integer: boolean;
  step: string;
  unit?: string;
  placeholder: string;
}

export const RULES = {
  arrival_hour: { label: 'Hour of arrival', min: 0, max: 23, integer: true, step: '1', unit: 'h', placeholder: '0 to 23' },
  age: { label: 'Age', min: 0, max: 120, integer: true, step: '1', unit: 'years', placeholder: 'e.g. 54' },
  weight_kg: { label: 'Weight', min: 1, max: 300, integer: false, step: '0.1', unit: 'kg', placeholder: 'e.g. 75' },
  height_cm: { label: 'Height', min: 30, max: 230, integer: false, step: '0.1', unit: 'cm', placeholder: 'e.g. 170' },
  pain_score: { label: 'Pain score', min: 0, max: 10, integer: true, step: '1', unit: '/ 10', placeholder: '0 to 10' },
  num_prior_ed_visits_12m: { label: 'Prior ED visits', min: 0, max: 50, integer: true, step: '1', placeholder: 'Last 12 months' },
  num_prior_admissions_12m: { label: 'Prior admissions', min: 0, max: 50, integer: true, step: '1', placeholder: 'Last 12 months' },
  num_active_medications: { label: 'Active medications', min: 0, max: 60, integer: true, step: '1', placeholder: 'Count' },
  num_comorbidities: { label: 'Comorbidities', min: 0, max: 40, integer: true, step: '1', placeholder: 'Count' },
  heart_rate: { label: 'Heart rate', min: 20, max: 260, integer: false, step: '1', unit: 'bpm', placeholder: 'e.g. 80' },
  spo2: { label: 'Oxygen saturation (SpO2)', min: 50, max: 100, integer: false, step: '1', unit: '%', placeholder: 'e.g. 97' },
  gcs_total: { label: 'Glasgow Coma Scale', min: 3, max: 15, integer: true, step: '1', unit: '3 to 15', placeholder: 'e.g. 15' },
  news2_score: { label: 'NEWS2 score', min: 0, max: 20, integer: true, step: '1', placeholder: '0 to 20' },
  systolic_bp: { label: 'Systolic BP', min: 40, max: 300, integer: false, step: '1', unit: 'mmHg', placeholder: 'e.g. 120' },
  diastolic_bp: { label: 'Diastolic BP', min: 20, max: 200, integer: false, step: '1', unit: 'mmHg', placeholder: 'e.g. 80' },
  respiratory_rate: { label: 'Respiratory rate', min: 4, max: 70, integer: false, step: '1', unit: '/min', placeholder: 'e.g. 16' },
  temperature_c: { label: 'Temperature', min: 30, max: 44, integer: false, step: '0.1', unit: '°C', placeholder: 'e.g. 36.8' },
} satisfies Record<string, NumberRule>;

export type NumericKey = keyof typeof RULES;

const REQUIRED_CHOICES: [FormKey, string][] = [
  ['site_id', 'a site'],
  ['arrival_mode', 'an arrival mode'],
  ['transport_origin', 'a transport origin'],
  ['arrival_day', 'a day'],
  ['arrival_month', 'a month'],
  ['sex', 'a sex'],
  ['language', 'a language'],
  ['insurance_type', 'an insurance type'],
  ['chief_complaint_system', 'a body system'],
  ['mental_status_triage', 'a mental status'],
  ['pain_location', 'a pain location'],
];

export function validate(f: FormState): FormErrors {
  const errors: FormErrors = {};

  for (const [key, what] of REQUIRED_CHOICES) {
    if (!f[key]) errors[key] = `Select ${what}`;
  }

  const notRequired: Partial<Record<NumericKey, boolean>> = {
    pain_score: f.pain_not_recorded,
    systolic_bp: f.bp_not_measured,
    diastolic_bp: f.bp_not_measured,
    respiratory_rate: f.rr_not_measured,
    temperature_c: f.temp_not_measured,
  };

  for (const key of Object.keys(RULES) as NumericKey[]) {
    if (notRequired[key]) continue;
    const rule: NumberRule = RULES[key];
    const raw = f[key].trim();
    if (raw === '') {
      errors[key] = 'Required';
      continue;
    }
    const n = Number(raw);
    if (!Number.isFinite(n)) {
      errors[key] = 'Enter a number';
    } else if (rule.integer && !Number.isInteger(n)) {
      errors[key] = 'Whole number only';
    } else if (n < rule.min || n > rule.max) {
      errors[key] = `Between ${rule.min} and ${rule.max}`;
    }
  }

  if (!f.bp_not_measured && !errors.systolic_bp && !errors.diastolic_bp) {
    if (Number(f.diastolic_bp) >= Number(f.systolic_bp)) {
      errors.diastolic_bp = 'Must be lower than systolic';
    }
  }

  return errors;
}

/** Call only after `validate` returned no errors. */
export function toPayload(f: FormState): PatientPayload {
  const n = (s: string): number => Number(s);
  const opt = (s: string, notMeasured: boolean): number | null => (notMeasured ? null : Number(s));

  return {
    site_id: f.site_id,
    arrival_mode: f.arrival_mode,
    transport_origin: f.transport_origin,
    arrival_day: f.arrival_day,
    arrival_hour: n(f.arrival_hour),
    arrival_month: n(f.arrival_month),

    age: n(f.age),
    sex: f.sex,
    language: f.language,
    insurance_type: f.insurance_type,
    weight_kg: n(f.weight_kg),
    height_cm: n(f.height_cm),

    chief_complaint_system: f.chief_complaint_system,
    mental_status_triage: f.mental_status_triage,
    pain_location: f.pain_location,
    pain_score: opt(f.pain_score, f.pain_not_recorded),

    num_prior_ed_visits_12m: n(f.num_prior_ed_visits_12m),
    num_prior_admissions_12m: n(f.num_prior_admissions_12m),
    num_active_medications: n(f.num_active_medications),
    num_comorbidities: n(f.num_comorbidities),

    heart_rate: n(f.heart_rate),
    spo2: n(f.spo2),
    gcs_total: n(f.gcs_total),
    news2_score: n(f.news2_score),
    systolic_bp: opt(f.systolic_bp, f.bp_not_measured),
    diastolic_bp: opt(f.diastolic_bp, f.bp_not_measured),
    respiratory_rate: opt(f.respiratory_rate, f.rr_not_measured),
    temperature_c: opt(f.temperature_c, f.temp_not_measured),
  };
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Arrival fields for "right now" (browser local time). */
export function currentArrival(): Pick<FormState, 'arrival_day' | 'arrival_hour' | 'arrival_month'> {
  const d = new Date();
  return {
    arrival_day: DAY_NAMES[d.getDay()],
    arrival_hour: String(d.getHours()),
    arrival_month: String(d.getMonth() + 1),
  };
}
