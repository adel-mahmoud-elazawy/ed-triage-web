/** Request body of POST /api/predict (mirrors backend `PatientInput`). */
export interface PatientPayload {
  site_id: string;
  arrival_mode: string;
  transport_origin: string;
  arrival_day: string;
  arrival_hour: number;
  arrival_month: number;

  age: number;
  sex: string;
  language: string;
  insurance_type: string;
  weight_kg: number;
  height_cm: number;

  chief_complaint_system: string;
  mental_status_triage: string;
  pain_location: string;
  pain_score: number | null;

  num_prior_ed_visits_12m: number;
  num_prior_admissions_12m: number;
  num_active_medications: number;
  num_comorbidities: number;

  heart_rate: number;
  spo2: number;
  gcs_total: number;
  news2_score: number;
  systolic_bp: number | null;
  diastolic_bp: number | null;
  respiratory_rate: number | null;
  temperature_c: number | null;
}

export interface LevelProbability {
  level: number;
  label: string;
  probability: number;
}

export interface ClinicalFlag {
  key: string;
  label: string;
}

export interface DerivedValues {
  age_group: string;
  shift: string;
  season: string;
  bmi: number;
  mean_arterial_pressure: number | null;
  pulse_pressure: number | null;
  shock_index: number | null;
  missing_measurements: number;
}

export interface PredictionResult {
  predicted_level: number;
  predicted_label: string;
  confidence: number;
  high_acuity_probability: number;
  probabilities: LevelProbability[];
  flags: ClinicalFlag[];
  derived: DerivedValues;
}

export interface Health {
  status: string;
  model_loaded: boolean;
  model_source?: string | null;
  detail?: string | null;
}
