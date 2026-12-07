"""Model loading and prediction."""

from __future__ import annotations

import os
import pickle
from functools import lru_cache
from pathlib import Path

import joblib
import numpy as np

from .features import build_features, derived_values, triggered_flags
from .schema import (
    ClinicalFlag,
    DerivedValues,
    LevelProbability,
    PatientInput,
    PredictionResponse,
)

BACKEND_DIR = Path(__file__).resolve().parent.parent

# Order of preference. MODEL_PATH wins when set. The notebook's last cell saves
# `best_triage_acuity_model.pkl`, so that name is accepted as a fallback.
CANDIDATE_FILES = ["best_model.joblib", "best_triage_acuity_model.pkl"]

# Label for each acuity level (1 = most severe). Change here if your hospital
# uses different wording; the UI reads the label from the API response.
LEVEL_LABELS = {
    1: "Critical",
    2: "Emergent",
    3: "Urgent",
    4: "Less urgent",
    5: "Non-urgent",
}


class ModelNotAvailable(RuntimeError):
    """Raised when no model file can be found or loaded."""


def _find_model_path() -> Path:
    env = os.environ.get("MODEL_PATH")
    if env:
        p = Path(env)
        if not p.is_absolute():
            p = BACKEND_DIR / p
        if p.exists():
            return p
        raise ModelNotAvailable(f"MODEL_PATH is set to '{env}' but the file does not exist.")
    for name in CANDIDATE_FILES:
        p = BACKEND_DIR / name
        if p.exists():
            return p
    raise ModelNotAvailable(
        "Model file not found. Place 'best_model.joblib' in the backend folder "
        "(or set MODEL_PATH)."
    )


@lru_cache(maxsize=1)
def load_model():
    """Load the trained pipeline once per process (cached across requests).

    Only load model files you created yourself: joblib/pickle can run arbitrary
    code when loading.
    """
    path = _find_model_path()
    try:
        model = joblib.load(path)
    except Exception:
        try:
            with open(path, "rb") as f:
                model = pickle.load(f)
        except Exception as exc:  # pragma: no cover - depends on the file
            raise ModelNotAvailable(f"Could not load '{path.name}': {exc}") from exc
    if not hasattr(model, "predict_proba") or not hasattr(model, "classes_"):
        raise ModelNotAvailable(f"'{path.name}' is not a fitted classifier pipeline.")
    return model, path.name


def predict(patient: PatientInput) -> PredictionResponse:
    model, _ = load_model()
    frame = build_features(patient)

    proba = np.asarray(model.predict_proba(frame))[0]
    classes = [int(c) for c in model.classes_]

    by_level = {lvl: float(p) for lvl, p in zip(classes, proba)}
    best_level = max(by_level, key=by_level.get)

    return PredictionResponse(
        predicted_level=best_level,
        predicted_label=LEVEL_LABELS.get(best_level, f"Level {best_level}"),
        confidence=round(by_level[best_level], 4),
        high_acuity_probability=round(by_level.get(1, 0.0) + by_level.get(2, 0.0), 4),
        probabilities=[
            LevelProbability(
                level=lvl,
                label=LEVEL_LABELS.get(lvl, f"Level {lvl}"),
                probability=round(by_level[lvl], 4),
            )
            for lvl in sorted(by_level)
        ],
        flags=[ClinicalFlag(key=k, label=lbl) for k, lbl in triggered_flags(frame)],
        derived=DerivedValues(**derived_values(frame)),
    )
