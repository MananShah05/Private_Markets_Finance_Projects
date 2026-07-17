from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg2://dashboard:dashboard@localhost:5432/alt_dashboard"
    upload_dir: str = "./uploads"
    port: int = 4000
    max_upload_size_bytes: int = 50 * 1024 * 1024


settings = Settings()
