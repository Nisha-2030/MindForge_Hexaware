import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Intelligent Survey Data Validation Platform"
    PROJECT_SUBTITLE: str = "AI-Powered Anomaly Detection and Validation for PLFS Survey Data (MoSPI / NSO)"
    VERSION: str = "1.0.0"
    API_PREFIX: str = "/api"
    
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./survey_intelligence.db")
    
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "mospi-plfs-nso-validation-secret-key-2026-secure")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 # 24 hours
    
    # Local LLM / Ollama
    OLLAMA_BASE_URL: str = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
    OLLAMA_MODEL: str = os.getenv("OLLAMA_MODEL", "llama3.1:latest")
    ENABLE_LOCAL_LLM: bool = True
    
    # Data Paths
    DATA_DIR: str = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../data"))
    REPORTS_DIR: str = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../reports"))
    
    class Config:
        env_file = ".env"

settings = Settings()
