"""FastAPI service for ED triage acuity prediction.

Local run:   uvicorn main:app --reload --port 8000
Vercel:      detected automatically (entrypoint `main.py`, variable `app`).
"""

from __future__ import annotations

import logging
import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from triage.predictor import ModelNotAvailable, load_model, predict
from triage.schema import HealthResponse, PatientInput, PredictionResponse

logger = logging.getLogger("ed-triage")

app = FastAPI(
    title="ED Triage Acuity API",
    version="1.0.0",
    description="Predicts emergency department triage acuity (1 = most severe, 5 = least severe).",
)

# The Next.js app proxies /api/* to this service, so CORS is only needed when
# the browser calls the API directly. Comma-separated list in CORS_ORIGINS.
_origins = [o.strip() for o in os.environ.get("CORS_ORIGINS", "http://localhost:3000").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.get("/", include_in_schema=False)
def root() -> dict:
    return {"service": "ed-triage-api", "docs": "/docs", "health": "/api/health"}


@app.get("/api/health", response_model=HealthResponse)
def health() -> HealthResponse:
    """Reports whether the model file can be loaded."""
    try:
        _, source = load_model()
        return HealthResponse(status="ok", model_loaded=True, model_source=source)
    except ModelNotAvailable as exc:
        return HealthResponse(status="ok", model_loaded=False, detail=str(exc))


@app.post("/api/predict", response_model=PredictionResponse)
def predict_acuity(patient: PatientInput) -> PredictionResponse:
    try:
        return predict(patient)
    except ModelNotAvailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception:
        # Never log the request body: it is patient data.
        logger.exception("Prediction failed")
        raise HTTPException(
            status_code=500,
            detail="Prediction failed. Check that the installed scikit-learn version "
            "matches the one used to train the model.",
        )
