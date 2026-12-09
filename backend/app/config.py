from __future__ import annotations

from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


ROOT_DIR = Path(__file__).resolve().parents[2]
BACKEND_DIR = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    app_name: str = "Sift API"
    app_version: str = "1.0.0"
    environment: str = "development"

    database_url: str = f"sqlite:///{(BACKEND_DIR / 'sift.db').as_posix()}"
    cors_origins: str = (
        "http://localhost:5173,http://127.0.0.1:5173,"
        "http://localhost:5179,http://127.0.0.1:5179"
    )

    # External threat intelligence API keys (optional; graceful fallback when unset)
    google_safe_browsing_api_key: str = ""
    virustotal_api_key: str = ""

    # Optional grounded LLM explanation synthesis
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    llm_explanations_enabled: bool = False

    # Security and SSRF protection limits
    rate_limit_requests_per_minute: int = 40
    url_fetch_timeout_seconds: float = 4.0
    url_max_redirects: int = 3
    url_max_response_bytes: int = 65536
    enable_live_url_redirect_check: bool = True

    model_config = SettingsConfigDict(
        env_file=[str(ROOT_DIR / ".env"), str(BACKEND_DIR / ".env")],
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> List[str]:
        origins = [item.strip() for item in self.cors_origins.split(",") if item.strip()]
        return origins or ["http://localhost:5173"]


settings = Settings()
