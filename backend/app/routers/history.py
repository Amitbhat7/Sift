from __future__ import annotations

import json
from fastapi import APIRouter, Depends, Header, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AnalysisReport
from app.schemas import AnalysisResponse, HistoryDetailResponse, HistorySummaryItem

router = APIRouter(prefix="/api/history", tags=["Analysis History"])


def _normalize_client_token(token: str | None) -> str | None:
    if not token:
        return None
    cleaned = token.strip()[:64]
    return cleaned or None


def _scoped_query(db: Session, client_token: str | None):
    query = db.query(AnalysisReport)
    if client_token:
        query = query.filter(AnalysisReport.client_token == client_token)
    return query


@router.get("", response_model=list[HistorySummaryItem])
def list_history(
    risk_category: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    x_client_token: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> list[HistorySummaryItem]:
    query = _scoped_query(db, _normalize_client_token(x_client_token))
    if risk_category:
        query = query.filter(AnalysisReport.risk_category == risk_category)
    rows = query.order_by(AnalysisReport.created_at.desc()).limit(limit).all()
    return [
        HistorySummaryItem(
            id=row.id,
            input_type=row.input_type,
            redacted_preview=row.redacted_preview,
            risk_category=row.risk_category,
            evidence_strength=row.evidence_strength,
            indicator_count=row.indicator_count,
            summary=row.summary,
            claimed_entity=row.claimed_entity,
            created_at=row.created_at,
        )
        for row in rows
    ]


@router.get("/{report_id}", response_model=HistoryDetailResponse)
def get_history_detail(
    report_id: str,
    x_client_token: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> HistoryDetailResponse:
    row = _scoped_query(db, _normalize_client_token(x_client_token)).filter(AnalysisReport.id == report_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Analysis report not found.")
    payload = AnalysisResponse.model_validate(json.loads(row.report_payload_json))
    return HistoryDetailResponse(
        id=row.id,
        input_type=row.input_type,
        redacted_preview=row.redacted_preview,
        risk_category=row.risk_category,
        evidence_strength=row.evidence_strength,
        indicator_count=row.indicator_count,
        summary=row.summary,
        claimed_entity=row.claimed_entity,
        created_at=row.created_at,
        report=payload,
    )


@router.delete("/{report_id}")
def delete_history_item(
    report_id: str,
    x_client_token: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    row = _scoped_query(db, _normalize_client_token(x_client_token)).filter(AnalysisReport.id == report_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Analysis report not found.")
    db.delete(row)
    db.commit()
    return {"status": "deleted", "id": report_id}


@router.delete("")
def clear_all_history(
    x_client_token: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    deleted = _scoped_query(db, _normalize_client_token(x_client_token)).delete()
    db.commit()
    return {"status": "cleared", "deleted_count": deleted}
