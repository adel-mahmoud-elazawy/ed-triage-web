"""API tests with a stub model (no model file required)."""

import sys
from pathlib import Path

import numpy as np
import pytest

pytest.importorskip("fastapi")
pytest.importorskip("httpx")

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from fastapi.testclient import TestClient  # noqa: E402

import main  # noqa: E402
from sample import SAMPLE  # noqa: E402
from triage import predictor  # noqa: E402


class StubModel:
    classes_ = np.array([1, 2, 3, 4, 5])

    def predict_proba(self, X):
        assert X.shape[0] == 1
        return np.array([[0.10, 0.55, 0.20, 0.10, 0.05]])


@pytest.fixture()
def client(monkeypatch):
    predictor.load_model.cache_clear()
    monkeypatch.setattr(predictor, "load_model", lambda: (StubModel(), "stub.joblib"))
    monkeypatch.setattr(main, "load_model", predictor.load_model)
    return TestClient(main.app)


def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "model_loaded": True, "model_source": "stub.joblib", "detail": None}


def test_predict(client):
    r = client.post("/api/predict", json=SAMPLE)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["predicted_level"] == 2
    assert body["predicted_label"] == "Emergent"
    assert body["confidence"] == pytest.approx(0.55)
    assert body["high_acuity_probability"] == pytest.approx(0.65)
    assert [p["level"] for p in body["probabilities"]] == [1, 2, 3, 4, 5]
    assert {f["key"] for f in body["flags"]} >= {"tachycardia", "hypotension"}


def test_validation_error_is_422(client):
    r = client.post("/api/predict", json=dict(SAMPLE, spo2=10))
    assert r.status_code == 422


def test_missing_model_gives_503(monkeypatch):
    def boom():
        raise predictor.ModelNotAvailable("no model")

    monkeypatch.setattr(predictor, "load_model", boom)
    c = TestClient(main.app)
    assert c.post("/api/predict", json=SAMPLE).status_code == 503
