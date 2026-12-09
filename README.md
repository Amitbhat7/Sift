# Sift — Explainable Scam Inspector & Cyber Awareness Platform

**Tagline:** *Understand the threat. Recognise the signs. Stay protected.*

Sift is a full-stack cybersecurity inspection and education web application built to help everyday internet users—with a primary focus on Indian digital threats (UPI, KYC, banking impersonation, courier scams, task/job fraud, and digital arrest calls) alongside international phishing patterns—understand **why** a message or link is suspicious instead of displaying a black-box verdict.

---

## Key Features

### 1. Explainable Scam Inspector (`/inspector`)
Supports **SMS**, **WhatsApp messages**, **Email content** (with optional subject and claimed sender), **Suspicious URLs**, and **General text**. Every inspection returns:

- **Risk Assessment**: `HIGH RISK`, `MEDIUM RISK`, `LOW RISK`, or `INSUFFICIENT EVIDENCE`, paired with an independent **Evidence Strength** rating (`STRONG`, `MODERATE`, `LIMITED`) rather than arbitrary percentage probabilities.
- **Part 1 — Claimed Entity vs Actual Destination**: Compares claimed brands/organizations against extracted domains, email senders, and UPI handles while explicitly separating *Observed Evidence*, *Suspected Impersonation*, and *Could Not Be Verified* (never falsely claiming sender verification from raw message text).
- **Part 2 — Psychological Triggers**: Quotes exact phrases using manipulation techniques such as Artificial Urgency, Account Suspension Threats, Fear-Based Messaging, Fake Rewards, Unusual Payment Pressure, OTP/Credential Requests, Authority Impersonation, Suspicious Financial Promises, and Bypass Normal Procedures.
- **Part 3 — Actionable Safety Advice**: Contextual recommendations tied directly to detected findings, plus India-specific reporting instructions when relevant.

### 2. URL Inspection Engine
Inspects URLs passively without opening them in the user's browser or executing page scripts:
- Parses registered domain, subdomain, and TLD via `tldextract` (offline PSL).
- Detects brand typosquatting, subdomain spoofing, URL shorteners, raw IP hosts, `@` authority tricks, Punycode/non-ASCII homograph indicators, HTTP-only transport, high-abuse TLDs, and sensitive parameters (`otp`, `pin`, `kyc`, `pa`, etc.).
- Performs SSRF-protected redirect chain inspection (blocking loopback, private, link-local/metadata, multicast, CGNAT, and internal hostnames).
- Supports modular external threat intelligence (`GoogleSafeBrowsingProvider`, `VirusTotalProvider`) and transparently reports when external checks are unconfigured or unavailable.

### 3. Cyber Awareness Platform
- **Scam Library (`/library`, `/library/:slug`)**: Searchable and filterable across 9 categories and 22 real-life-inspired cases (Banking, UPI, Phishing, Job, Shopping, Delivery, Social Media, Identity Impersonation, Investment) with attack-channel tags, fictional educational examples, and one-click loading into the Scam Inspector.
- **Interactive Awareness Quiz (`/quiz`)**: 22 questions across 5 specialized study tracks and 4 question types (*Scenario Assessment*, *Legitimate vs Scam*, *Domain & URL Forensics*, and *Incident Response Drill*) supporting both *Practice Mode* (instant feedback) and *Assessment Mode* (graded summary).
- **Daily Cyber Tips (`/tips`)**: 24 practical digital hygiene habits organized into expandable accordions with search, topic chips, and priority filters.
- **Real-World Scam Scenarios (`/scenarios`)**: 10 detailed fictional walkthroughs examining what happened, the key turning point, warning signs present, what to check, and safe responses.
- **India Cybercrime Reporting Guide (`/reporting`)**: Clearly separates *Immediate Emergency Actions* (Helpline **1930**, `https://cybercrime.gov.in/`, bank/UPI freeze) from *Evidence Preservation* and *Preventive Reporting* (Sanchar Saathi Chakshu).
- **Opt-In Analysis History (`/history`)**: Disabled by default (`save_to_history: false`). When opted in, stores a numeric-redacted preview and allows inspecting or deleting individual/all saved reports.
- **About, Privacy Policy, and Terms of Service** (`/about`, `/privacy`, `/terms`).

---

## Architecture & Important Decisions

### 11-Stage Modular Analysis Pipeline (`backend/app/services/`)
1. `validator.py` — Input validation, control-character sanitization, zero-width obfuscation detection, prompt-injection marker isolation, and history-preview digit redaction.
2. `preprocessor.py` — Extracts URLs, emails, UPI handles, phone numbers, and claimed entities against `BRAND_REGISTRY`.
3. `phrase_detector.py` — Rule-based scam pattern detection balanced with protective anti-fraud counter-indicators (so legitimate bank alerts stating *"Do not share OTP"* are not falsely flagged).
4. `psych_detector.py` — Extracts quoted social-engineering trigger phrases and explanations.
5. `url_inspector.py` — Domain structure, lookalike matching, SSRF validation, and safe redirect inspection.
6. `threat_intel.py` — Pluggable `ThreatIntelProvider` implementations (Google Safe Browsing v4, VirusTotal v3) transmitting only the URL—never message body text.
7. `risk_engine.py` — Aggregates weighted evidence into `HIGH_RISK` / `MEDIUM_RISK` / `LOW_RISK` / `INSUFFICIENT_EVIDENCE` and `STRONG` / `MODERATE` / `LIMITED` evidence strength.
8. `explainer.py` & `pipeline.py` — Produces deterministic three-part explanations, with an optional grounded LLM summary layer (`LLM_EXPLANATIONS_ENABLED=true`) that only summarizes verified structured findings.

### Architectural Note on Database
Sift uses **SQLAlchemy 2.0** (`backend/app/database.py`) configured for **PostgreSQL** in production (`DATABASE_URL=postgresql+psycopg://...`) with an automatic **SQLite** default (`sqlite:///./sift.db`) for zero-friction local development and automated testing when a local PostgreSQL server is not running.

---

## Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router v6, Lucide React
- **Backend:** Python, FastAPI, Pydantic v2, SQLAlchemy 2.0, HTTPX, `tldextract`, Pytest
- **Database:** PostgreSQL (production) / SQLite (local development)

---

## Project Structure

```text
CMP/
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── pytest.ini
│   ├── requirements.txt
│   ├── app/
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── main.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   ├── seed_data.py
│   │   ├── routers/
│   │   │   ├── analyze.py
│   │   │   ├── education.py
│   │   │   ├── health.py
│   │   │   └── history.py
│   │   └── services/
│   │       ├── explainer.py
│   │       ├── phrase_detector.py
│   │       ├── pipeline.py
│   │       ├── preprocessor.py
│   │       ├── psych_detector.py
│   │       ├── risk_engine.py
│   │       ├── threat_intel.py
│   │       ├── url_inspector.py
│   │       └── validator.py
│   └── tests/
│       ├── test_analyzer.py
│       ├── test_api.py
│       ├── test_ssrf_security.py
│       └── test_url_inspector.py
└── frontend/
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    ├── tsconfig.json
    ├── vite.config.ts
    └── src/
        ├── App.tsx
        ├── index.css
        ├── api/client.ts
        ├── components/
        ├── data/samples.ts
        ├── pages/
        └── types/index.ts
```

---

## Local Setup & Installation

### Quick Start (Windows One-Click Launcher)
Double-click [`Run-SIFT.bat`](./Run-SIFT.bat) in the project root folder. It automatically verifies dependencies, selects dedicated ports (`8040` for FastAPI and `5179` for Vite so it does not collide with other local projects on `8000`/`5173`), starts both services, and opens Sift in your default browser.

### 1. Environment Variables
Copy `.env.example` to `.env` in the repository root (or `backend/.env`) and customize as needed:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | `sqlite:///./sift.db` | SQLAlchemy connection string (`postgresql+psycopg://user:pass@host:5432/sift` for PostgreSQL) |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed frontend origins |
| `GOOGLE_SAFE_BROWSING_API_KEY` | *(empty)* | Optional Google Safe Browsing v4 API key |
| `VIRUSTOTAL_API_KEY` | *(empty)* | Optional VirusTotal v3 API key |
| `OPENAI_API_KEY` | *(empty)* | Optional OpenAI API key for grounded summary phrasing |
| `LLM_EXPLANATIONS_ENABLED` | `false` | Enables optional grounded LLM phrasing when `OPENAI_API_KEY` is set |
| `RATE_LIMIT_REQUESTS_PER_MINUTE` | `40` | Per-IP rate limit for `POST /api/analyze*` |
| `URL_FETCH_TIMEOUT_SECONDS` | `4.0` | Timeout for safe HTTP redirect checks |
| `URL_MAX_REDIRECTS` | `3` | Maximum redirect hops inspected |
| `ENABLE_LIVE_URL_REDIRECT_CHECK` | `true` | Toggle outbound SSRF-guarded redirect inspection |
| `VITE_API_BASE_URL` | *(empty — uses Vite proxy in dev)* | Backend base URL for production frontend builds (e.g., `https://api.example.com`) |

### 2. Backend Setup
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Tables and educational seed content (`ScamCategory`, `ScamArticle`, `QuizQuestion`, `CyberTip`, `ScamScenario`) are initialized automatically on startup.

For PostgreSQL in production, install `psycopg[binary]` (`pip install "psycopg[binary]"`) and set `DATABASE_URL=postgresql+psycopg://...`.

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api/*` requests to `http://127.0.0.1:8000` during development.

---

## API Reference

- `GET /api/health` — Service health and external provider configuration status
- `POST /api/analyze` — Analyze `sms`, `whatsapp`, `email`, `url`, or `text` submissions
- `POST /api/analyze/url` — Dedicated URL inspection endpoint
- `GET /api/history` — List opt-in saved analysis reports (filterable by `risk_category`)
- `GET /api/history/{report_id}` — Fetch full saved analysis report
- `DELETE /api/history/{report_id}` — Delete a saved report
- `DELETE /api/history` — Clear all saved reports
- `GET /api/scams/categories` — List all 9 scam categories
- `GET /api/scams?category=&search=` — Search and filter scam articles
- `GET /api/scams/{slug}` — Retrieve a detailed scam guide
- `GET /api/quiz/questions` — Retrieve quiz questions (answers omitted)
- `POST /api/quiz/submit` — Score quiz answers and return category feedback
- `GET /api/tips?category=` — Retrieve daily cyber tips
- `GET /api/scenarios` — Retrieve real-world educational scam scenarios

---

## Testing

### Backend Tests
```bash
cd backend
.\.venv\Scripts\pytest.exe -v
```
Covers scam detection accuracy, legitimate bank alert handling (avoiding false positives), insufficient-evidence handling, prompt-injection resilience, URL lookalike/subdomain spoofing, SSRF private/loopback/reserved IP blocking, opt-in history CRUD, and awareness API endpoints.

### Frontend Typecheck & Production Build
```bash
cd frontend
npm run build
```

---

## Security & Limitations

- **No Automatic Storage:** Submitted messages are not saved unless the user explicitly checks the opt-in history box.
- **No Browser Execution:** Submitted URLs are never rendered or executed; redirect checks use `HEAD` / capped header checks with strict SSRF IP validation on every hop.
- **Sender Verification Scope:** Text-only analysis cannot verify cryptographic SPF/DKIM headers or carrier sender IDs; Sift explicitly separates observed indicators from unverified sender claims.
- **Guidance Only:** A `LOW RISK` assessment never guarantees that a message or link is safe.
