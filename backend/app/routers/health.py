from __future__ import annotations

from fastapi import APIRouter

from app.config import settings

router = APIRouter(prefix="/api", tags=["Health"])


@router.get("/health")
def health_check() -> dict[str, object]:
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "threat_intel_configured": {
            "google_safe_browsing": bool(settings.google_safe_browsing_api_key.strip()),
            "virustotal": bool(settings.virustotal_api_key.strip()),
        },
        "llm_explanations_enabled": settings.llm_explanations_enabled and bool(settings.openai_api_key.strip()),
    }
