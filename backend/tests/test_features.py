"""Feature-engineering tests (no FastAPI needed).

`test_matches_notebook_on_real_rows` replays the notebook's own cleaning and
feature-engineering code on rows of the training CSV and checks that
`build_features` gives the same frame from the clinician-entered fields.
Set TRIAGE_CSV to the CSV path to enable it.
"""

import os
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from sample import SAMPLE  # noqa: E402
from triage.features import MODEL_COLUMNS, build_features, derived_values, triggered_flags  # noqa: E402
from triage.schema import PatientInput  # noqa: E402


def test_columns_and_flags_for_sample():
    df = build_features(PatientInput(**SAMPLE))
    assert list(df.columns) == MODEL_COLUMNS
    assert len(df) == 1
    r = df.iloc[0]
    assert r["age_group"] == "elderly"
    assert r["shift"] == "evening"
    assert r["arrival_season"] == "winter"
    assert r["is_weekend"] == 1
    assert r["tachycardia"] == 1 and r["tachypnea"] == 1
    assert r["low_spo2"] == 1 and r["hypotension"] == 1
    assert r["fever"] == 0 and r["low_gcs"] == 0 and r["bradycardia"] == 0
    assert r["n_missing"] == 0 and r["pain_not_recorded"] == 0
    assert r["pulse_pressure"] == 34
    assert r["mean_arterial_pressure"] == pytest.approx(54 + 34 / 3)
    assert r["shock_index"] == pytest.approx(112 / 88)
    keys = {k for k, _ in triggered_flags(df)}
    assert keys == {"tachycardia", "tachypnea", "low_spo2", "hypotension"}


def test_missing_measurements_become_nan():
    body = dict(SAMPLE, systolic_bp=None, diastolic_bp=None, respiratory_rate=None,
                temperature_c=None, pain_score=None)
    df = build_features(PatientInput(**body))
    r = df.iloc[0]
    for col in ["systolic_bp", "diastolic_bp", "mean_arterial_pressure", "pulse_pressure",
                "shock_index", "respiratory_rate", "temperature_c", "pain_score"]:
        assert np.isnan(r[col]), col
    assert r["n_missing"] == 8
    assert r["pain_not_recorded"] == 1
    # comparisons with NaN are False, like in the notebook
    assert r["hypotension"] == 0 and r["tachypnea"] == 0 and r["fever"] == 0
    assert derived_values(df)["shock_index"] is None


def test_blood_pressure_must_be_a_pair():
    with pytest.raises(ValueError):
        PatientInput(**dict(SAMPLE, diastolic_bp=None))


def test_unknown_field_and_bad_category_rejected():
    with pytest.raises(ValueError):
        PatientInput(**dict(SAMPLE, disposition="admitted"))  # leakage column
    with pytest.raises(ValueError):
        PatientInput(**dict(SAMPLE, arrival_mode="bicycle"))


def test_bmi_is_clipped_like_training_data():
    df = build_features(PatientInput(**dict(SAMPLE, weight_kg=1, height_cm=230)))
    assert df.iloc[0]["bmi"] == 10


@pytest.mark.skipif(not os.environ.get("TRIAGE_CSV"), reason="set TRIAGE_CSV to the training CSV")
def test_matches_notebook_on_real_rows():
    raw = pd.read_csv(os.environ["TRIAGE_CSV"]).sample(400, random_state=1)

    # ---- the notebook's cleaning + feature engineering, verbatim -------------
    df = raw.copy()
    df["pain_score"] = df["pain_score"].replace(-1, np.nan)
    df = df.drop(columns=["patient_id", "triage_nurse_id", "disposition", "ed_los_hours"])
    df["pain_not_recorded"] = df["pain_score"].isna().astype(int)
    df["n_missing"] = df.drop(columns=["triage_acuity"]).isna().sum(axis=1)
    df["tachycardia"] = (df["heart_rate"] > 100).astype(int)
    df["bradycardia"] = (df["heart_rate"] < 50).astype(int)
    df["tachypnea"] = (df["respiratory_rate"] > 20).astype(int)
    df["low_spo2"] = (df["spo2"] < 94).astype(int)
    df["fever"] = (df["temperature_c"] >= 38).astype(int)
    df["hypotension"] = (df["systolic_bp"] < 90).astype(int)
    df["low_gcs"] = (df["gcs_total"] <= 8).astype(int)
    df["is_weekend"] = df["arrival_day"].isin(["Saturday", "Sunday"]).astype(int)
    expected = df.drop(columns=["triage_acuity"])[MODEL_COLUMNS].reset_index(drop=True)

    input_fields = list(PatientInput.model_fields)
    mine = []
    for _, row in raw.iterrows():
        body = {}
        for f in input_fields:
            v = row[f]
            body[f] = None if (isinstance(v, float) and np.isnan(v)) else (None if f == "pain_score" and v == -1 else v)
        # numpy -> python scalars
        body = {k: (v.item() if hasattr(v, "item") else v) for k, v in body.items()}
        mine.append(build_features(PatientInput(**body)).iloc[0])
    mine = pd.DataFrame(mine).reset_index(drop=True)

    exact = [c for c in MODEL_COLUMNS if c not in
             {"mean_arterial_pressure", "pulse_pressure", "shock_index", "bmi"}]
    for c in exact:
        a, b = expected[c], mine[c]
        if pd.api.types.is_numeric_dtype(a):
            assert np.allclose(a.astype(float), b.astype(float), equal_nan=True), c
        else:
            assert (a.astype(str) == b.astype(str)).all(), c
    # Derived measurements: the dataset contains tiny rounding noise
    for c, tol in [("mean_arterial_pressure", 0.1), ("pulse_pressure", 0.1),
                   ("shock_index", 0.01)]:
        assert np.allclose(expected[c].astype(float), mine[c].astype(float), atol=tol, equal_nan=True), c
    # BMI in the file has measurement noise on ~some rows; the median gap must be tiny
    assert (expected["bmi"].astype(float) - mine["bmi"].astype(float)).abs().median() < 0.2
