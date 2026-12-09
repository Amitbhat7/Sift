from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app
from app.services.pipeline import run_analysis_pipeline


def test_hinglish_kyc_and_upi_scams_detected():
    msg_kyc = "Aapka SBI khata aaj raat band ho jayega. Apna KYC update karwaye at http://sbi-kyc-help.xyz"
    res_kyc = run_analysis_pipeline("sms", msg_kyc, perform_network_checks=False)
    assert res_kyc.risk_assessment.risk_category == "HIGH_RISK"

    msg_upi = "Cashback paise lene ke liye apna UPI PIN daalo turant."
    res_upi = run_analysis_pipeline("whatsapp", msg_upi, perform_network_checks=False)
    assert res_upi.risk_assessment.risk_category == "HIGH_RISK"
    assert "UPI" in (res_upi.detected_scam_category or "")


def test_obfuscated_dotted_and_unicode_keywords_caught():
    msg = "Verify your K.Y.C and enter O-T-P immediately so your HDFC 𝐚𝐜𝐜𝐨𝐮𝐧𝐭 is not suspended."
    res = run_analysis_pipeline("sms", msg, perform_network_checks=False)
    assert res.risk_assessment.risk_category in {"HIGH_RISK", "MEDIUM_RISK"}
    assert any("Obfuscated keywords" in item.indicator for item in res.risk_assessment.supporting_evidence)


def test_upi_deep_link_forensic_parsing():
    msg = "Scan or click to claim cashback: upi://pay?pa=helpdesk@okicici&pn=Reward%20Claim&am=2500&cu=INR&tn=VerifyClaim"
    res = run_analysis_pipeline("whatsapp", msg, perform_network_checks=False)
    assert len(res.url_inspections) == 1
    upi = res.url_inspections[0]
    assert upi.is_upi_deep_link is True
    assert upi.upi_details is not None
    assert upi.upi_details.payee_vpa == "helpdesk@okicici"
    assert upi.upi_details.amount == "2500"
    assert upi.upi_details.is_payment_outflow_link is True
    assert res.risk_assessment.risk_category == "HIGH_RISK"


def test_email_header_from_reply_to_and_spf_failure():
    headers = (
        "From: SBI Security <support@sbi.co.in>\n"
        "Reply-To: claim-desk@gmail.com\n"
        "Authentication-Results: mx.example; spf=fail dkim=fail dmarc=fail"
    )
    msg = "Kindly review the attached notice regarding your banking profile."
    res = run_analysis_pipeline(
        "email",
        msg,
        sender_claim="SBI",
        email_subject="Notice from SBI Security",
        email_headers=headers,
        perform_network_checks=False,
    )
    assert res.email_header_finding is not None
    assert res.email_header_finding.from_domain == "sbi.co.in"
    assert res.email_header_finding.reply_to_domain == "gmail.com"
    assert len(res.email_header_finding.mismatch_warnings) >= 2
    assert res.part1_entity_vs_destination.verification_status == "OBSERVED_MISMATCH"
    assert res.risk_assessment.risk_category == "HIGH_RISK"


def test_hybrid_semantic_classifier_on_paraphrased_scam():
    msg = (
        "Officer from Mumbai cyber division called regarding an international parcel with suspicious "
        "items linked to your Aadhaar; stay on Skype video verification to avoid legal trouble or transfer clearance fine."
    )
    res = run_analysis_pipeline("whatsapp", msg, perform_network_checks=False)
    assert res.semantic_signal is not None
    assert res.semantic_signal.category == "Authority Impersonation & Digital Arrest"
    assert res.explanation_mode == "hybrid_semantic_rules"


def test_inline_highlight_spans_align_with_text():
    msg = "URGENT ACTION: Your SBI YONO account will be blocked within 2 hours at http://sbi-kyc.top!"
    res = run_analysis_pipeline("sms", msg, perform_network_checks=False)
    assert len(res.matched_spans) >= 1
    for sp in res.matched_spans:
        assert 0 <= sp.start < sp.end <= len(msg)
        assert msg[sp.start : sp.end] == sp.text


def test_client_token_history_isolation():
    client = TestClient(app)
    r_a = client.post(
        "/api/analyze",
        headers={"X-Client-Token": "client-alpha-test"},
        json={
            "input_type": "sms",
            "content": "Enter UPI PIN to receive Rs. 1500 refund.",
            "save_to_history": True,
        },
    )
    assert r_a.status_code == 200
    id_a = r_a.json()["report_id"]

    list_a = client.get("/api/history", headers={"X-Client-Token": "client-alpha-test"})
    assert any(item["id"] == id_a for item in list_a.json())

    list_b = client.get("/api/history", headers={"X-Client-Token": "client-beta-test"})
    assert all(item["id"] != id_a for item in list_b.json())

    del_a = client.delete(f"/api/history/{id_a}", headers={"X-Client-Token": "client-alpha-test"})
    assert del_a.status_code == 200
