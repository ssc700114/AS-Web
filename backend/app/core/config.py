"""
Configuration settings for the Smart Factory AI System
"""
from pydantic_settings import BaseSettings
from typing import Optional
import os

class Settings(BaseSettings):
    APP_NAME: str = "Smart Factory AI - 스마트 공장 AI 시스템"
    VERSION: str = "1.0.0"
    DEBUG: bool = True
    
    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    
    # LLM Settings (Ollama)
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "llama3.1"  # Default model
    OPENAI_API_KEY: Optional[str] = None
    OPENAI_MODEL: str = "gpt-4o-mini"
    
    # LM Studio
    LM_STUDIO_URL: str = "http://localhost:1234/v1"
    
    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./data/factory.db"
    
    # Data paths
    DATA_DIR: str = "./data"
    SAMPLE_DATA_DIR: str = "./data/samples"
    REPORTS_DIR: str = "./data/reports"
    
    # CORS
    ALLOWED_ORIGINS: list = ["*"]
    
    # LLM Provider: "ollama", "lmstudio", "openai", "mock"
    LLM_PROVIDER: str = "mock"
    
    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()

# Create necessary directories
os.makedirs(settings.DATA_DIR, exist_ok=True)
os.makedirs(settings.SAMPLE_DATA_DIR, exist_ok=True)
os.makedirs(settings.REPORTS_DIR, exist_ok=True)
