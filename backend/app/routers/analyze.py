from __future__ import annotations

import uuid
from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AnalysisReport
from app.schemas import AnalyzeRequest, AnalysisResponse, UrlAnalyzeRequest
from app.services.pipeline import run_analysis_pipeline
from app.services.validator import redact_for_history_preview

router = APIRouter(prefix="/api", tags=["Scam Inspector"])


def _normalize_client_token(token: str | None) -> str | None:
    if not token:
        return None
    cleaned = token.strip()[:64]
    return cleaned or None


def _persist_opt_in_report(
    db: Session,
    response: AnalysisResponse,
    raw_content: str,
    client_token: str | None = None,
) -> AnalysisResponse:
    report_id = str(uuid.uuid4())
    response.report_id = report_id
    response.saved_to_history = True

    record = AnalysisReport(
        id=report_id,
        input_type=response.input_type,
        redacted_preview=redact_for_history_preview(raw_content),
        risk_category=response.risk_assessment.risk_category,
        evidence_strength=response.risk_assessment.evidence_strength,
        indicator_count=response.risk_assessment.indicator_count,
        summary=response.risk_assessment.summary,
        claimed_entity=response.part1_entity_vs_destination.claimed_entity,
        client_token=client_token,
        report_payload_json=response.model_dump_json(),
        created_at=response.analyzed_at,
    )
    db.add(record)
    db.commit()
    return response


@router.post("/analyze", response_model=AnalysisResponse)
def analyze_content(
    payload: AnalyzeRequest,
    x_client_token: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> AnalysisResponse:
    try:
        result = run_analysis_pipeline(
            input_type=payload.input_type,
            content=payload.content,
            sender_claim=payload.sender_claim,
            email_subject=payload.email_subject,
            email_headers=payload.email_headers,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    if payload.save_to_history:
        result = _persist_opt_in_report(
            db, result, payload.content, client_token=_normalize_client_token(x_client_token)
        )

    return result


@router.post("/analyze/url", response_model=AnalysisResponse)
def analyze_url_endpoint(
    payload: UrlAnalyzeRequest,
    x_client_token: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> AnalysisResponse:
    try:
        result = run_analysis_pipeline(
            input_type="url",
            content=payload.url,
            sender_claim=payload.claimed_brand,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    if payload.save_to_history:
        result = _persist_opt_in_report(
            db, result, payload.url, client_token=_normalize_client_token(x_client_token)
        )

    return result
