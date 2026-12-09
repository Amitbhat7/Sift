from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app


def test_api_analyze_and_opt_in_history_lifecycle():
    with TestClient(app) as client:
        # 1. Default save_to_history=False should NOT persist
        resp = client.post(
            "/api/analyze",
            json={
                "input_type": "sms",
                "content": "India Post: Parcel held. Pay Rs. 15 at https://indiapost-help.xyz",
                "save_to_history": False,
            },
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["saved_to_history"] is False
        assert data["risk_assessment"]["risk_category"] == "HIGH_RISK"

        # 2. Opt-in save_to_history=True persists and can be listed, fetched, and deleted
        resp_save = client.post(
            "/api/analyze",
            json={
                "input_type": "url",
                "content": "https://bit.ly/example-test-link",
                "save_to_history": True,
            },
        )
        assert resp_save.status_code == 200
        saved = resp_save.json()
        assert saved["saved_to_history"] is True
        report_id = saved["report_id"]
        assert report_id

        hist = client.get("/api/history")
        assert hist.status_code == 200
        assert any(item["id"] == report_id for item in hist.json())

        detail = client.get(f"/api/history/{report_id}")
        assert detail.status_code == 200
        assert detail.json()["id"] == report_id

        deleted = client.delete(f"/api/history/{report_id}")
        assert deleted.status_code == 200

        after = client.get(f"/api/history/{report_id}")
        assert after.status_code == 404


def test_api_awareness_endpoints():
    with TestClient(app) as client:
        cats = client.get("/api/scams/categories")
        assert cats.status_code == 200
        assert len(cats.json()) == 9

        scams = client.get("/api/scams?search=UPI")
        assert scams.status_code == 200
        assert len(scams.json()) >= 3

        all_scams = client.get("/api/scams")
        assert all_scams.status_code == 200
        assert len(all_scams.json()) >= 20

        tracks = client.get("/api/quiz/tracks")
        assert tracks.status_code == 200
        assert len(tracks.json()) == 5

        quiz = client.get("/api/quiz/questions?track=phishing_domains")
        assert quiz.status_code == 200
        questions = quiz.json()
        assert len(questions) >= 5

        single_check = client.post(
            "/api/quiz/check",
            json={"question_id": questions[0]["id"], "selected_option_index": 0},
        )
        assert single_check.status_code == 200
        assert "explanation" in single_check.json()

        submit = client.post(
            "/api/quiz/submit",
            json={
                "answers": [
                    {"question_id": q["id"], "selected_option_index": 0}
                    for q in questions[:3]
                ]
            },
        )
        assert submit.status_code == 200
        assert submit.json()["total_questions"] == 3

        tips = client.get("/api/tips")
        assert tips.status_code == 200
        assert len(tips.json()) >= 20

        scenarios = client.get("/api/scenarios")
        assert scenarios.status_code == 200
        assert len(scenarios.json()) >= 8
