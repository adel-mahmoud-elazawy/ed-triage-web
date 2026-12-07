"""Feature engineering: turns a `PatientInput` into the one-row DataFrame that the
trained pipeline expects.

This file is the API-side copy of the notebook's cleaning + feature-engineering
steps (sections 4 and 5 of `ED_Triage_Acuity_Classifier.ipynb`). If you change
either, change both. The scikit-learn Pipeline inside the saved model already
does imputation, scaling, one-hot encoding and feature selection, so none of
that is repeated here.
"""

from __future__ import annotations

import numpy as np
import pandas as pd

from .schema import PatientInput

# Column order of X in the notebook (minus the dropped columns), then the
# engineered columns in the order they were added. The ColumnTransformer selects
# columns by name, so order is not strictly required, but matching it keeps the
# frame identical to the training data.
RAW_COLUMNS = [
    "site_id", "arrival_mode", "arrival_hour", "arrival_day", "arrival_month",
    "arrival_season", "shift", "age", "age_group", "sex", "language",
    "insurance_type", "transport_origin", "pain_location", "mental_status_triage",
    "chief_complaint_system", "num_prior_ed_visits_12m", "num_prior_admissions_12m",
    "num_active_medications", "num_comorbidities", "systolic_bp", "diastolic_bp",
    "mean_arterial_pressure", "pulse_pressure", "heart_rate", "respiratory_rate",
    "temperature_c", "spo2", "gcs_total", "pain_score", "weight_kg", "height_cm",
    "bmi", "shock_index", "news2_score",
]
ENGINEERED_COLUMNS = [
    "pain_not_recorded", "n_missing", "tachycardia", "bradycardia", "tachypnea",
    "low_spo2", "fever", "hypotension", "low_gcs", "is_weekend",
]
MODEL_COLUMNS = RAW_COLUMNS + ENGINEERED_COLUMNS

# Human-readable names for the engineered flags (shown in the UI when triggered).
FLAG_LABELS = {
    "tachycardia": "Tachycardia (heart rate > 100 bpm)",
    "bradycardia": "Bradycardia (heart rate < 50 bpm)",
    "tachypnea": "Tachypnea (respiratory rate > 20 /min)",
    "low_spo2": "Low oxygen saturation (SpO2 < 94 %)",
    "fever": "Fever (temperature >= 38.0 C)",
    "hypotension": "Hypotension (systolic BP < 90 mmHg)",
    "low_gcs": "Severely reduced consciousness (GCS <= 8)",
}


# --------------------------------------------------------------------------- #
# Derived categorical values (thresholds verified against the training data)
# --------------------------------------------------------------------------- #
def age_group(age: int) -> str:
    if age < 16:
        return "pediatric"
    if age < 40:
        return "young_adult"
    if age < 65:
        return "middle_aged"
    return "elderly"


def shift_of(hour: int) -> str:
    if hour < 6:
        return "night"
    if hour < 14:
        return "morning"
    if hour < 20:
        return "afternoon"
    return "evening"


def season_of(month: int) -> str:
    if month in (12, 1, 2):
        return "winter"
    if month in (3, 4, 5):
        return "spring"
    if month in (6, 7, 8):
        return "summer"
    return "autumn"


def _round(value: float | None, digits: int) -> float | None:
    if value is None or (isinstance(value, float) and np.isnan(value)):
        return None
    return round(float(value), digits)


# --------------------------------------------------------------------------- #
# Main entry point
# --------------------------------------------------------------------------- #
def build_features(p: PatientInput) -> pd.DataFrame:
    """Return a 1-row DataFrame with exactly the columns used for training."""
    sbp = np.nan if p.systolic_bp is None else p.systolic_bp
    dbp = np.nan if p.diastolic_bp is None else p.diastolic_bp

    bmi = float(np.clip(p.weight_kg / (p.height_cm / 100) ** 2, 10, 65))

    row = {
        "site_id": p.site_id,
        "arrival_mode": p.arrival_mode,
        "arrival_hour": p.arrival_hour,
        "arrival_day": p.arrival_day,
        "arrival_month": p.arrival_month,
        "arrival_season": season_of(p.arrival_month),
        "shift": shift_of(p.arrival_hour),
        "age": p.age,
        "age_group": age_group(p.age),
        "sex": p.sex,
        "language": p.language,
        "insurance_type": p.insurance_type,
        "transport_origin": p.transport_origin,
        "pain_location": p.pain_location,
        "mental_status_triage": p.mental_status_triage,
        "chief_complaint_system": p.chief_complaint_system,
        "num_prior_ed_visits_12m": p.num_prior_ed_visits_12m,
        "num_prior_admissions_12m": p.num_prior_admissions_12m,
        "num_active_medications": p.num_active_medications,
        "num_comorbidities": p.num_comorbidities,
        "systolic_bp": sbp,
        "diastolic_bp": dbp,
        # mean arterial pressure, pulse pressure and shock index are NaN when BP is missing
        "mean_arterial_pressure": dbp + (sbp - dbp) / 3,
        "pulse_pressure": sbp - dbp,
        "heart_rate": p.heart_rate,
        "respiratory_rate": np.nan if p.respiratory_rate is None else p.respiratory_rate,
        "temperature_c": np.nan if p.temperature_c is None else p.temperature_c,
        "spo2": p.spo2,
        "gcs_total": p.gcs_total,
        # notebook: pain_score == -1 means "not recorded" -> NaN
        "pain_score": np.nan if p.pain_score is None else float(p.pain_score),
        "weight_kg": p.weight_kg,
        "height_cm": p.height_cm,
        "bmi": bmi,
        "shock_index": p.heart_rate / sbp if p.systolic_bp is not None else np.nan,
        "news2_score": p.news2_score,
    }
    df = pd.DataFrame([row], columns=RAW_COLUMNS)

    # ---- Same engineered features as notebook section 5 ------------------- #
    df["pain_not_recorded"] = df["pain_score"].isna().astype(int)
    df["n_missing"] = df[RAW_COLUMNS].isna().sum(axis=1)

    df["tachycardia"] = (df["heart_rate"] > 100).astype(int)
    df["bradycardia"] = (df["heart_rate"] < 50).astype(int)
    df["tachypnea"] = (df["respiratory_rate"] > 20).astype(int)
    df["low_spo2"] = (df["spo2"] < 94).astype(int)
    df["fever"] = (df["temperature_c"] >= 38).astype(int)
    df["hypotension"] = (df["systolic_bp"] < 90).astype(int)
    df["low_gcs"] = (df["gcs_total"] <= 8).astype(int)
    df["is_weekend"] = df["arrival_day"].isin(["Saturday", "Sunday"]).astype(int)

    return df[MODEL_COLUMNS]


def triggered_flags(df: pd.DataFrame) -> list[tuple[str, str]]:
    """Clinical flags that fired for this patient, as (key, label) pairs."""
    return [(k, v) for k, v in FLAG_LABELS.items() if int(df.iloc[0][k]) == 1]


def derived_values(df: pd.DataFrame) -> dict:
    r = df.iloc[0]
    return {
        "age_group": str(r["age_group"]),
        "shift": str(r["shift"]),
        "season": str(r["arrival_season"]),
        "bmi": round(float(r["bmi"]), 1),
        "mean_arterial_pressure": _round(r["mean_arterial_pressure"], 1),
        "pulse_pressure": _round(r["pulse_pressure"], 1),
        "shock_index": _round(r["shock_index"], 2),
        "missing_measurements": int(r["n_missing"]),
    }
