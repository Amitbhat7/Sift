from __future__ import annotations

from app.services.url_inspector import inspect_url, is_ip_blocked_for_ssrf, validate_host_ssrf


def test_ssrf_blocks_loopback_and_private_ips():
    for ip in ("127.0.0.1", "::1", "10.0.0.5", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1"):
        blocked, reason = is_ip_blocked_for_ssrf(ip)
        assert blocked is True, f"Expected {ip} to be blocked, got {reason}"


def test_ssrf_blocks_localhost_and_internal_hostnames():
    for host in ("localhost", "metadata.internal", "printer.local"):
        blocked, _ = validate_host_ssrf(host)
        assert blocked is True


def test_url_inspector_blocks_javascript_and_private_ip_urls():
    js_finding = inspect_url("javascript:alert(1)", perform_network_checks=False)
    assert js_finding.is_valid is False

    local_finding = inspect_url("http://127.0.0.1:8080/admin", perform_network_checks=True)
    assert local_finding.ssrf_blocked is True
    assert local_finding.redirect_check_status == "blocked_ssrf"
