from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import Optional


class Settings(BaseSettings):
    APP_NAME: str = "PersonaPlex Live Talking AI"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/personaplex"
    DATABASE_SYNC_URL: str = "postgresql://postgres:postgres@localhost:5432/personaplex"

    SECRET_KEY: str = "your-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    HUGGINGFACE_TOKEN: Optional[str] = None
    PERSONAPLEX_MODEL_ID: str = "nvidia/personaplex-7b-v1"
    DEVICE: str = "cuda"
    AUDIO_SAMPLE_RATE: int = 24000
    AUDIO_CHANNELS: int = 1

    CORS_ORIGINS: list[str] = ["http://localhost:3000", "http://localhost:5173"]

    REDIS_URL: str = "redis://localhost:6379"

    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
