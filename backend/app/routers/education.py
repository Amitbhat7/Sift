from __future__ import annotations

import json
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import CyberTip, QuizAttempt, QuizQuestion, ScamArticle, ScamCategory, ScamScenario
from app.schemas import (
    CategoryScoreBreakdown,
    CyberTipOut,
    QuizQuestionFeedback,
    QuizQuestionOut,
    QuizSubmissionItem,
    QuizSubmitRequest,
    QuizSubmitResponse,
    QuizTrackOut,
    ScamArticleDetailOut,
    ScamArticleSummaryOut,
    ScamCategoryOut,
    ScamScenarioOut,
)

router = APIRouter(prefix="/api", tags=["Cyber Awareness"])

QUIZ_TRACK_META = [
    ("all", "Full Mastery Challenge", "Complete assessment across banking, UPI, domains, impersonation, and incident response."),
    ("banking_upi", "Banking & UPI Defense", "Focuses on KYC threats, UPI PIN traps, fake refund SMS, and legitimate bank alert recognition."),
    ("phishing_domains", "Domain, URL & Email Forensics", "Practise spotting lookalike domains, subdomain spoofing, shorteners, and email impersonation."),
    ("impersonation_social", "Impersonation, Jobs & Social Engineering", "Covers digital arrest calls, task scams, electricity cutoff lures, and voice-clone traps."),
    ("incident_response", "Incident Response & Reporting Drill", "Tests immediate containment actions when an OTP, remote-access app, or payment was exposed."),
]


@router.get("/scams/categories", response_model=list[ScamCategoryOut])
def list_scam_categories(db: Session = Depends(get_db)) -> list[ScamCategoryOut]:
    categories = db.query(ScamCategory).order_by(ScamCategory.sort_order.asc()).all()
    counts = dict(
        db.query(ScamArticle.category_id, func.count(ScamArticle.id))
        .group_by(ScamArticle.category_id)
        .all()
    )
    return [
        ScamCategoryOut(
            id=cat.id,
            name=cat.name,
            description=cat.description,
            article_count=int(counts.get(cat.id, 0)),
        )
        for cat in categories
    ]


@router.get("/scams", response_model=list[ScamArticleSummaryOut])
def list_scam_articles(
    category: str | None = Query(default=None),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[ScamArticleSummaryOut]:
    query = db.query(ScamArticle, ScamCategory.name).join(ScamCategory, ScamArticle.category_id == ScamCategory.id)
    if category and category != "all":
        query = query.filter(ScamArticle.category_id == category)
    rows = query.all()

    results: list[ScamArticleSummaryOut] = []
    search_lower = search.strip().lower() if search else ""
    for article, cat_name in rows:
        if search_lower:
            haystack = (
                f"{article.title} {article.summary} {article.description} "
                f"{article.attack_channel} {article.warning_signs_json} {cat_name}"
            ).lower()
            if search_lower not in haystack:
                continue
        results.append(
            ScamArticleSummaryOut(
                id=article.id,
                category_id=article.category_id,
                category_name=cat_name,
                title=article.title,
                summary=article.summary,
                target_region=article.target_region,
                attack_channel=article.attack_channel or "SMS / WhatsApp / Web",
            )
        )
    return results


@router.get("/scams/{slug}", response_model=ScamArticleDetailOut)
def get_scam_article(slug: str, db: Session = Depends(get_db)) -> ScamArticleDetailOut:
    row = (
        db.query(ScamArticle, ScamCategory.name)
        .join(ScamCategory, ScamArticle.category_id == ScamCategory.id)
        .filter(ScamArticle.id == slug)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Scam article not found.")
    article, cat_name = row
    return ScamArticleDetailOut(
        id=article.id,
        category_id=article.category_id,
        category_name=cat_name,
        title=article.title,
        summary=article.summary,
        target_region=article.target_region,
        attack_channel=article.attack_channel or "SMS / WhatsApp / Web",
        description=article.description,
        how_it_works=json.loads(article.how_it_works_json),
        warning_signs=json.loads(article.warning_signs_json),
        example_message=article.example_message,
        example_label=article.example_label,
        protection_advice=json.loads(article.protection_advice_json),
        recommended_actions=json.loads(article.recommended_actions_json),
    )


@router.get("/quiz/tracks", response_model=list[QuizTrackOut])
def get_quiz_tracks(db: Session = Depends(get_db)) -> list[QuizTrackOut]:
    total = db.query(QuizQuestion).count()
    counts = dict(
        db.query(QuizQuestion.track, func.count(QuizQuestion.id))
        .group_by(QuizQuestion.track)
        .all()
    )
    out: list[QuizTrackOut] = []
    for track_id, name, desc in QUIZ_TRACK_META:
        q_count = total if track_id == "all" else int(counts.get(track_id, 0))
        out.append(QuizTrackOut(id=track_id, name=name, description=desc, question_count=q_count))
    return out


@router.get("/quiz/questions", response_model=list[QuizQuestionOut])
def get_quiz_questions(
    track: str | None = Query(default=None),
    question_type: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[QuizQuestionOut]:
    query = db.query(QuizQuestion)
    if track and track != "all":
        query = query.filter(QuizQuestion.track == track)
    if question_type and question_type != "all":
        query = query.filter(QuizQuestion.question_type == question_type)
    rows = query.all()
    return [
        QuizQuestionOut(
            id=q.id,
            category=q.category,
            track=q.track or "banking_upi",
            question_type=q.question_type or "scenario_assessment",
            difficulty=q.difficulty or "Intermediate",
            scenario_type=q.scenario_type,
            prompt=q.prompt,
            message_excerpt=q.message_excerpt,
            options=json.loads(q.options_json),
            related_scam_slug=q.related_scam_slug,
        )
        for q in rows
    ]


@router.post("/quiz/check", response_model=QuizQuestionFeedback)
def check_single_question(payload: QuizSubmissionItem, db: Session = Depends(get_db)) -> QuizQuestionFeedback:
    q = db.query(QuizQuestion).filter(QuizQuestion.id == payload.question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail=f"Unknown question id: {payload.question_id}")
    return QuizQuestionFeedback(
        question_id=q.id,
        category=q.category,
        is_correct=payload.selected_option_index == q.correct_option_index,
        selected_option_index=payload.selected_option_index,
        correct_option_index=q.correct_option_index,
        explanation=q.explanation,
        warning_signs=json.loads(q.warning_signs_json),
        related_scam_slug=q.related_scam_slug,
    )


@router.post("/quiz/submit", response_model=QuizSubmitResponse)
def submit_quiz(payload: QuizSubmitRequest, db: Session = Depends(get_db)) -> QuizSubmitResponse:
    questions = {q.id: q for q in db.query(QuizQuestion).all()}
    if not payload.answers:
        raise HTTPException(status_code=400, detail="At least one answer is required.")

    feedback: list[QuizQuestionFeedback] = []
    cat_stats: dict[str, dict[str, int]] = {}
    score = 0

    for item in payload.answers:
        q = questions.get(item.question_id)
        if not q:
            raise HTTPException(status_code=404, detail=f"Unknown question id: {item.question_id}")
        is_correct = item.selected_option_index == q.correct_option_index
        if is_correct:
            score += 1

        stat = cat_stats.setdefault(q.category, {"correct": 0, "total": 0})
        stat["total"] += 1
        if is_correct:
            stat["correct"] += 1

        feedback.append(
            QuizQuestionFeedback(
                question_id=q.id,
                category=q.category,
                is_correct=is_correct,
                selected_option_index=item.selected_option_index,
                correct_option_index=q.correct_option_index,
                explanation=q.explanation,
                warning_signs=json.loads(q.warning_signs_json),
                related_scam_slug=q.related_scam_slug,
            )
        )

    breakdown = [
        CategoryScoreBreakdown(
            category=cat,
            correct=vals["correct"],
            total=vals["total"],
            needs_review=vals["correct"] < vals["total"],
        )
        for cat, vals in cat_stats.items()
    ]
    improvement_areas = [b.category for b in breakdown if b.needs_review]

    if payload.save_attempt:
        db.add(
            QuizAttempt(
                id=str(uuid.uuid4()),
                score=score,
                total_questions=len(payload.answers),
                category_breakdown_json=json.dumps([b.model_dump() for b in breakdown]),
            )
        )
        db.commit()

    return QuizSubmitResponse(
        score=score,
        total_questions=len(payload.answers),
        feedback=feedback,
        category_breakdown=breakdown,
        improvement_areas=improvement_areas,
        attempt_saved=payload.save_attempt,
    )


@router.get("/tips", response_model=list[CyberTipOut])
def list_cyber_tips(
    category: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[CyberTipOut]:
    query = db.query(CyberTip)
    if category and category != "all":
        query = query.filter(CyberTip.category == category)
    rows = query.all()
    return [
        CyberTipOut(
            id=t.id,
            title=t.title,
            content=t.content,
            category=t.category,
            action_step=t.action_step,
            priority_level=t.priority_level,
        )
        for t in rows
    ]


@router.get("/scenarios", response_model=list[ScamScenarioOut])
def list_scenarios(
    category: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[ScamScenarioOut]:
    query = db.query(ScamScenario)
    if category and category != "all":
        query = query.filter(ScamScenario.category == category)
    rows = query.all()
    return [
        ScamScenarioOut(
            id=s.id,
            title=s.title,
            category=s.category,
            victim_profile=s.victim_profile,
            lure_channel=s.lure_channel or "SMS / Call",
            turning_point=s.turning_point or "",
            what_happened=s.what_happened,
            warning_signs=json.loads(s.warning_signs_json),
            what_to_check=json.loads(s.what_to_check_json),
            safe_response=json.loads(s.safe_response_json),
            related_scam_slug=s.related_scam_slug,
        )
        for s in rows
    ]
