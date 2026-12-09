from __future__ import annotations

from app.services.preprocessor import BRAND_REGISTRY
from app.services.url_inspector import inspect_url


def test_lookalike_typosquatted_domain():
    sbi = next(b for b in BRAND_REGISTRY if "SBI" in b.name)
    finding = inspect_url("https://sb1-kyc-portal.com/login", claimed_brand=sbi, perform_network_checks=False)
    assert finding.is_valid is True
    assert finding.brand_domain_mismatch is True
    assert finding.lookalike_brand is not None or finding.lookalike_reason is not None


def test_subdomain_spoofing_detection():
    finding = inspect_url("https://sbi.co.in.verify-account.xyz/auth", perform_network_checks=False)
    assert finding.is_valid is True
    assert finding.registered_domain == "verify-account.xyz"
    assert finding.unusual_tld is True
    assert finding.lookalike_brand == "State Bank of India (SBI)"


def test_url_shortener_flagged():
    finding = inspect_url("https://bit.ly/3claim-reward", perform_network_checks=False)
    assert finding.is_valid is True
    assert finding.is_shortener is True
    assert any("shortener" in s.lower() for s in finding.risk_signals)


def test_malformed_url_rejected_cleanly():
    finding = inspect_url("not_a_valid_url", perform_network_checks=False)
    assert finding.is_valid is False
    assert finding.validation_error is not None
