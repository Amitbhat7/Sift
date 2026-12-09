from __future__ import annotations

from datetime import datetime, timezone
from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class AnalysisReport(Base):
    """Opt-in persisted analysis report (never created unless user opts in)."""

    __tablename__ = "analysis_reports"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    input_type: Mapped[str] = mapped_column(String(32), nullable=False)
    redacted_preview: Mapped[str] = mapped_column(String(220), nullable=False)
    risk_category: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    evidence_strength: Mapped[str] = mapped_column(String(32), nullable=False)
    indicator_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    claimed_entity: Mapped[str | None] = mapped_column(String(120), nullable=True)
    client_token: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    report_payload_json: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, index=True)


class ScamCategory(Base):
    __tablename__ = "scam_categories"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0)

    articles: Mapped[list["ScamArticle"]] = relationship(back_populates="category")


class ScamArticle(Base):
    __tablename__ = "scam_articles"

    id: Mapped[str] = mapped_column(String(96), primary_key=True)
    category_id: Mapped[str] = mapped_column(ForeignKey("scam_categories.id"), index=True)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    how_it_works_json: Mapped[str] = mapped_column(Text, nullable=False)
    warning_signs_json: Mapped[str] = mapped_column(Text, nullable=False)
    example_message: Mapped[str] = mapped_column(Text, nullable=False)
    example_label: Mapped[str] = mapped_column(String(120), nullable=False)
    protection_advice_json: Mapped[str] = mapped_column(Text, nullable=False)
    recommended_actions_json: Mapped[str] = mapped_column(Text, nullable=False)
    target_region: Mapped[str] = mapped_column(String(64), default="India & International")
    attack_channel: Mapped[str] = mapped_column(String(96), default="SMS / WhatsApp / Web")

    category: Mapped[ScamCategory] = relationship(back_populates="articles")


class QuizQuestion(Base):
    __tablename__ = "quiz_questions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    category: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    track: Mapped[str] = mapped_column(String(64), nullable=False, default="banking_upi", index=True)
    question_type: Mapped[str] = mapped_column(String(48), nullable=False, default="scenario_assessment")
    difficulty: Mapped[str] = mapped_column(String(32), nullable=False, default="Intermediate")
    scenario_type: Mapped[str] = mapped_column(String(32), nullable=False)
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    message_excerpt: Mapped[str] = mapped_column(Text, nullable=False)
    options_json: Mapped[str] = mapped_column(Text, nullable=False)
    correct_option_index: Mapped[int] = mapped_column(Integer, nullable=False)
    explanation: Mapped[str] = mapped_column(Text, nullable=False)
    warning_signs_json: Mapped[str] = mapped_column(Text, nullable=False)
    related_scam_slug: Mapped[str | None] = mapped_column(String(96), nullable=True)


class QuizAttempt(Base):
    __tablename__ = "quiz_attempts"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    total_questions: Mapped[int] = mapped_column(Integer, nullable=False)
    category_breakdown_json: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class CyberTip(Base):
    __tablename__ = "cyber_tips"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    action_step: Mapped[str] = mapped_column(Text, nullable=False)
    priority_level: Mapped[str] = mapped_column(String(32), default="Essential")


class ScamScenario(Base):
    __tablename__ = "scam_scenarios"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    category: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    victim_profile: Mapped[str] = mapped_column(String(120), nullable=False)
    lure_channel: Mapped[str] = mapped_column(String(64), nullable=False, default="SMS / Call")
    turning_point: Mapped[str] = mapped_column(Text, nullable=False, default="")
    what_happened: Mapped[str] = mapped_column(Text, nullable=False)
    warning_signs_json: Mapped[str] = mapped_column(Text, nullable=False)
    what_to_check_json: Mapped[str] = mapped_column(Text, nullable=False)
    safe_response_json: Mapped[str] = mapped_column(Text, nullable=False)
    related_scam_slug: Mapped[str | None] = mapped_column(String(96), nullable=True)
