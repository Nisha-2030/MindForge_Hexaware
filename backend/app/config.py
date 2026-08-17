import os
from pydantic_settings import BaseSettings
from typing import Optional, Dict

class Settings(BaseSettings):
    PROJECT_NAME: str = "SurveyTrust AI"
    API_V1_STR: str = "/api"
    GEMINI_API_KEY: Optional[str] = None
    MONGODB_URI: str = "mongodb://localhost:27017"
    DATABASE_NAME: str = "surveytrust"
    ENVIRONMENT: str = "development"
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    
    # Default Analysis Thresholds
    DUPLICATE_SIMILARITY_THRESHOLD: float = 0.85
    ANOMALY_CONTAMINATION: float = 0.05
    ANOMALY_THRESHOLD: float = 70.0
    FAST_COMPLETION_THRESHOLD_SECONDS: float = 60.0
    STRAIGHT_LINE_THRESHOLD: float = 0.80
    
    # Scoring Weights (must sum to 1.0)
    WEIGHT_RULE_VIOLATION: float = 0.20
    WEIGHT_ML_ANOMALY: float = 0.25
    WEIGHT_DUPLICATE: float = 0.20
    WEIGHT_PATTERN: float = 0.15
    WEIGHT_COMPLETION_TIME: float = 0.20
    
    # Risk Classification Boundaries
    TRUSTED_MAX_RISK: float = 30.0
    REVIEW_MAX_RISK: float = 70.0
    
    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
