import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "AI Battlefield Vehicle Recognition & Situational Awareness System"
    API_V1_STR: str = "/api/v1"
    
    # Database
    DATABASE_URL: str = "sqlite:///./battlefield.db"
    
    # Uploads & Demo
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "data/uploads")
    DEMO_DIR: str = os.getenv("DEMO_DIR", "data/demo")
    
    # AI Engine Settings
    DEFAULT_THRESHOLD: float = 0.50
    DEFAULT_TRACKING_SENSITIVITY: float = 0.60
    
    # Server Details
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    
    # CORS
    BACKEND_CORS_ORIGINS: list[str] = ["*"]

    class Config:
        case_sensitive = True

settings = Settings()

# Ensure directories exist
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(settings.DEMO_DIR, exist_ok=True)
