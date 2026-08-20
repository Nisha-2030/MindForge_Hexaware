import os
from typing import Dict, Any
from fastapi import APIRouter
from app.config import settings
from app.database import db_manager
from app.models.schemas import SettingsSchema

router = APIRouter()

DEFAULT_SETTINGS = {
    "duplicate_similarity_threshold": 0.85,
    "anomaly_threshold": 70.0,
    "fast_completion_threshold_seconds": 60.0,
    "straight_line_threshold": 0.80,
    "contamination_rate": 0.05,
    "weight_rule_violation": 0.20,
    "weight_ml_anomaly": 0.25,
    "weight_duplicate": 0.20,
    "weight_pattern": 0.15,
    "weight_completion_time": 0.20,
    "trusted_max_risk": 30.0,
    "review_max_risk": 70.0,
    "enable_gemini_explanations": True
}

@router.get("/settings", response_model=Dict[str, Any])
async def get_settings():
    """Gets current validation thresholds, scoring weights, and API statuses."""
    stored = db_manager.settings_coll.find_one({"key": "global_config"})
    config = dict(DEFAULT_SETTINGS)
    if stored:
        config.update({k: v for k, v in stored.items() if k not in ["_id", "key"]})

    api_key_set = bool(settings.GEMINI_API_KEY or os.environ.get("GEMINI_API_KEY"))
    config["gemini_api_key_configured"] = api_key_set
    config["database_connected"] = db_manager.is_connected_to_mongo
    return config

@router.put("/settings", response_model=Dict[str, Any])
async def update_settings(new_settings: Dict[str, Any]):
    """Updates validation thresholds and weights."""
    valid_keys = set(DEFAULT_SETTINGS.keys())
    clean_update = {k: v for k, v in new_settings.items() if k in valid_keys}

    db_manager.settings_coll.update_one(
        {"key": "global_config"},
        {"$set": clean_update},
        upsert=True
    )

    # Sync memory settings
    if "weight_rule_violation" in clean_update:
        settings.WEIGHT_RULE_VIOLATION = float(clean_update["weight_rule_violation"])
    if "weight_ml_anomaly" in clean_update:
        settings.WEIGHT_ML_ANOMALY = float(clean_update["weight_ml_anomaly"])
    if "weight_duplicate" in clean_update:
        settings.WEIGHT_DUPLICATE = float(clean_update["weight_duplicate"])
    if "weight_pattern" in clean_update:
        settings.WEIGHT_PATTERN = float(clean_update["weight_pattern"])
    if "weight_completion_time" in clean_update:
        settings.WEIGHT_COMPLETION_TIME = float(clean_update["weight_completion_time"])

    return {"status": "success", "message": "Settings updated successfully.", "settings": clean_update}

@router.post("/settings/reset", response_model=Dict[str, Any])
async def reset_settings():
    """Resets settings back to factory defaults."""
    db_manager.settings_coll.update_one(
        {"key": "global_config"},
        {"$set": DEFAULT_SETTINGS},
        upsert=True
    )
    return {"status": "success", "message": "Settings reset to defaults.", "settings": DEFAULT_SETTINGS}
