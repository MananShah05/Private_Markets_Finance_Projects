import os

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg2://dashboard:dashboard@localhost:5432/alt_dashboard"
    upload_dir: str = "/tmp/uploads" if os.environ.get("VERCEL") else "./uploads"
    port: int = 4000
    max_upload_size_bytes: int = 50 * 1024 * 1024

    # Feature flags
    sse_enabled: bool = not bool(os.environ.get("VERCEL"))          # Use Server-Sent Events for ingestion job streaming
    default_page_size: int = 200      # Server-side pagination default

    @field_validator("upload_dir", mode="before")
    @classmethod
    def _normalize_upload_dir(cls, value: str) -> str:
        if os.environ.get("VERCEL") and isinstance(value, str) and not value.startswith("/tmp"):
            return "/tmp/uploads"
        return value

    @field_validator("database_url", mode="before")
    @classmethod
    def _normalize_database_url(cls, value: str) -> str:
        if isinstance(value, str):
            if value.startswith("postgres://"):
                return "postgresql+psycopg2://" + value[len("postgres://"):]
            if value.startswith("postgresql://"):
                return "postgresql+psycopg2://" + value[len("postgresql://"):]
        return value


settings = Settings()
