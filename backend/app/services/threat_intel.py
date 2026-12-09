from __future__ import annotations

import base64
from abc import ABC, abstractmethod
import httpx

from app.config import settings
from app.schemas import ThreatIntelResult


class ThreatIntelProvider(ABC):
    """Modular interface for URL reputation services."""

    name: str

    @abstractmethod
    def check_url(self, url: str) -> ThreatIntelResult:
        raise NotImplementedError


class GoogleSafeBrowsingProvider(ThreatIntelProvider):
    name = "Google Safe Browsing"

    def check_url(self, url: str) -> ThreatIntelResult:
        api_key = settings.google_safe_browsing_api_key.strip()
        if not api_key:
            return ThreatIntelResult(
                provider=self.name,
                status="unavailable",
                detail="Reputation check not configured (no Google Safe Browsing API key supplied).",
                checked_url=url,
            )

        endpoint = f"https://safebrowsing.googleapis.com/v4/threatMatches:find?key={api_key}"
        payload = {
            "client": {"clientId": "sift", "clientVersion": "1.0.0"},
            "threatInfo": {
                "threatTypes": [
                    "MALWARE",
                    "SOCIAL_ENGINEERING",
                    "UNWANTED_SOFTWARE",
                    "POTENTIALLY_HARMFUL_APPLICATION",
                ],
                "platformTypes": ["ANY_PLATFORM"],
                "threatEntryTypes": ["URL"],
                "threatEntries": [{"url": url}],
            },
        }
        try:
            with httpx.Client(timeout=httpx.Timeout(4.0)) as client:
                resp = client.post(endpoint, json=payload)
                resp.raise_for_status()
                data = resp.json()
        except httpx.TimeoutException:
            return ThreatIntelResult(
                provider=self.name,
                status="error",
                detail="Reputation check timed out; no verdict could be obtained.",
                checked_url=url,
            )
        except httpx.HTTPError:
            return ThreatIntelResult(
                provider=self.name,
                status="error",
                detail="External reputation service could not be reached.",
                checked_url=url,
            )

        matches = data.get("matches", [])
        if matches:
            threat_types = sorted({m.get("threatType", "THREAT") for m in matches})
            return ThreatIntelResult(
                provider=self.name,
                status="malicious",
                detail=f"Matched threat list categories: {', '.join(threat_types)}.",
                checked_url=url,
            )

        return ThreatIntelResult(
            provider=self.name,
            status="clean",
            detail="No threat match returned at lookup time (absence of a listing does not guarantee safety).",
            checked_url=url,
        )


class VirusTotalProvider(ThreatIntelProvider):
    name = "VirusTotal"

    def check_url(self, url: str) -> ThreatIntelResult:
        api_key = settings.virustotal_api_key.strip()
        if not api_key:
            return ThreatIntelResult(
                provider=self.name,
                status="unavailable",
                detail="Reputation check not configured (no VirusTotal API key supplied).",
                checked_url=url,
            )

        url_id = base64.urlsafe_b64encode(url.encode("utf-8")).decode("ascii").rstrip("=")
        endpoint = f"https://www.virustotal.com/api/v3/urls/{url_id}"
        try:
            with httpx.Client(timeout=httpx.Timeout(4.0)) as client:
                resp = client.get(endpoint, headers={"x-apikey": api_key})
                if resp.status_code == 404:
                    return ThreatIntelResult(
                        provider=self.name,
                        status="unavailable",
                        detail="URL has no prior VirusTotal report on record.",
                        checked_url=url,
                    )
                resp.raise_for_status()
                data = resp.json()
        except httpx.TimeoutException:
            return ThreatIntelResult(
                provider=self.name,
                status="error",
                detail="VirusTotal lookup timed out.",
                checked_url=url,
            )
        except httpx.HTTPError:
            return ThreatIntelResult(
                provider=self.name,
                status="error",
                detail="VirusTotal service could not be reached.",
                checked_url=url,
            )

        stats = (
            data.get("data", {})
            .get("attributes", {})
            .get("last_analysis_stats", {})
        )
        malicious = int(stats.get("malicious", 0))
        suspicious = int(stats.get("suspicious", 0))
        if malicious > 0:
            return ThreatIntelResult(
                provider=self.name,
                status="malicious",
                detail=f"{malicious} security vendor(s) flagged this URL as malicious.",
                checked_url=url,
            )
        if suspicious > 0:
            return ThreatIntelResult(
                provider=self.name,
                status="suspicious",
                detail=f"{suspicious} security vendor(s) flagged this URL as suspicious.",
                checked_url=url,
            )

        return ThreatIntelResult(
            provider=self.name,
            status="clean",
            detail="No VirusTotal vendors currently flag this URL (not a guarantee of safety).",
            checked_url=url,
        )


DEFAULT_PROVIDERS: tuple[ThreatIntelProvider, ...] = (
    GoogleSafeBrowsingProvider(),
    VirusTotalProvider(),
)


def check_url_reputation(url: str, providers: tuple[ThreatIntelProvider, ...] = DEFAULT_PROVIDERS) -> list[ThreatIntelResult]:
    """Query configured threat intelligence providers without exposing message text."""
    return [provider.check_url(url) for provider in providers]
