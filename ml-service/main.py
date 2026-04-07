"""
ForenSight ML inference — hybrid LOF + meta-classifier (CICIDS-style flow features).

Loads joblib models from edit/models (path via MODELS_DIR).
"""

from __future__ import annotations

import os
from contextlib import asynccontextmanager
from typing import Any

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

# Aligned with training notebook (gemini hybrid optimization)
HYBRID_META_THRESHOLD = 0.35

MODELS_DIR = os.environ.get("MODELS_DIR", os.path.join(os.path.dirname(__file__), "..", "edit", "models"))

_lof_scaler = None
_lof_model = None
_meta_scaler = None
_meta_model = None
_lof_features: list[str] = []
_meta_features: list[str] = []


def _load_models() -> None:
    global _lof_scaler, _lof_model, _meta_scaler, _meta_model, _lof_features, _meta_features
    paths = {
        "lof_scaler": os.path.join(MODELS_DIR, "unsupervised_lof_feature_scaler.joblib"),
        "lof": os.path.join(MODELS_DIR, "final_unsupervised_lof_model.joblib"),
        "meta_scaler": os.path.join(MODELS_DIR, "final_hybrid_scaler.joblib"),
        "meta": os.path.join(MODELS_DIR, "final_hybrid_meta_classifier.joblib"),
    }
    for k, p in paths.items():
        if not os.path.isfile(p):
            raise FileNotFoundError(f"Missing model file: {p}")

    _lof_scaler = joblib.load(paths["lof_scaler"])
    _lof_model = joblib.load(paths["lof"])
    _meta_scaler = joblib.load(paths["meta_scaler"])
    _meta_model = joblib.load(paths["meta"])

    _lof_features = list(_lof_scaler.feature_names_in_)
    _meta_features = list(_meta_scaler.feature_names_in_)


@asynccontextmanager
async def lifespan(app: FastAPI):
    _load_models()
    yield


app = FastAPI(title="ForenSight ML Service", version="1.0.0", lifespan=lifespan)


class PredictRequest(BaseModel):
    """Flow feature dict using CICIDS column names (see /features). Missing keys → 0."""

    features: dict[str, float] = Field(default_factory=dict)


def _df_from_features(names: list[str], feat: dict[str, Any]) -> pd.DataFrame:
    row: dict[str, list[float]] = {}
    for name in names:
        v = 0.0
        if name in feat and feat[name] is not None:
            try:
                v = float(feat[name])
                if not np.isfinite(v):
                    v = 0.0
            except (TypeError, ValueError):
                v = 0.0
        row[name] = [v]
    return pd.DataFrame(row)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "models_loaded": _meta_model is not None,
        "models_dir": os.path.abspath(MODELS_DIR),
    }


@app.get("/features")
def feature_schema():
    return {
        "lof_feature_count": len(_lof_features),
        "meta_feature_count": len(_meta_features),
        "lof_features": _lof_features,
        "meta_features": _meta_features,
        "hybrid_meta_probability_threshold": HYBRID_META_THRESHOLD,
    }


@app.post("/predict")
def predict(req: PredictRequest):
    if _meta_model is None:
        raise HTTPException(503, "Models not loaded")

    feat = {k: float(v) for k, v in req.features.items() if v is not None}

    df70 = _df_from_features(_lof_features, feat)
    x70s = _lof_scaler.transform(df70)
    lof_raw = _lof_model.predict(x70s)[0]
    lof_anomaly = bool(lof_raw == -1)
    lof_binary = 1 if lof_anomaly else 0

    df15 = _df_from_features(_meta_features, feat)
    x15s = _meta_scaler.transform(df15)
    proba = _meta_model.predict_proba(x15s)[0]
    meta_prob_attack = float(proba[1]) if len(proba) > 1 else float(proba[0])

    hybrid_attack = bool((lof_binary == 1) and (meta_prob_attack >= HYBRID_META_THRESHOLD))

    risk = "low"
    if hybrid_attack:
        risk = "critical"
    elif lof_anomaly or meta_prob_attack >= 0.5:
        risk = "high"
    elif meta_prob_attack >= 0.2 or lof_binary:
        risk = "medium"

    return {
        "lof_raw_prediction": int(lof_raw),
        "lof_flags_anomaly": lof_anomaly,
        "meta_probability_attack": meta_prob_attack,
        "hybrid_attack": hybrid_attack,
        "hybrid_threshold": HYBRID_META_THRESHOLD,
        "risk_level": risk,
        "summary": (
            "Hybrid model: potential intrusion / anomaly."
            if hybrid_attack
            else "Hybrid model: no high-confidence attack pattern for this flow."
        ),
    }


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("ML_SERVICE_PORT", "8765"))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
