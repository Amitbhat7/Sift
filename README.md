# Sift — See Through the Scam

> **Clarity through scrutiny. Separating deception from truth.**

Sift helps everyday internet users check suspicious text messages, WhatsApp forwards, emails, payment links, and QR codes before taking action. Instead of giving a mysterious score with no explanation, Sift breaks down **why** something looks risky, **who** it actually leads to, and **what you should do next**—in plain, clear language.

---

## Preview

### Opening Experience (*The Ink Current*)
When you open Sift for the first time in a browser session, a short animated ink sequence introduces the brand—filtering scattered scam noise into clarity before landing softly on the main workspace.

![Sift Ink Current Opening Screen](docs/screenshots/splash.png)

### Light & Dark Themes
Sift supports both an editorial **Light Mode** (warm ivory & burgundy) and a high-contrast **Dark Mode** (midnight black, crisp white, and electric lime) that you can switch between at any time.

| Light Mode | Dark Mode |
| :---: | :---: |
| ![Sift Landing Page Light Mode](docs/screenshots/landing-light.png) | ![Sift Landing Page Dark Mode](docs/screenshots/landing-dark.png) |

---

## What Sift Does

### 1. Explainable Scam & Link Inspector (`/inspector`)
Paste an **SMS**, **WhatsApp message**, **Email** (with optional subject and claimed sender), **URL**, or upload a **QR code image** (`jsQR` decodes UPI & web QR payloads locally without opening them).

Every check produces a structured, easy-to-scan report:
- **Overall Risk Assessment:** Shows `HIGH RISK`, `MEDIUM RISK`, `LOW RISK`, or `INSUFFICIENT EVIDENCE` alongside how strong the evidence is (`STRONG`, `MODERATE`, or `LIMITED`).
- **Claimed Identity vs. Actual Destination:** Compares who the message *says* it is from (for example, SBI or India Post) against the real domain, email address, or UPI ID inside it.
- **Psychological Manipulation Tactics:** Highlights exact phrases trying to rush, scare, or pressure you—such as fake deadlines, account-suspension threats, arrest claims, or bogus rewards.
- **Supporting Technical Evidence & Next Steps:** Breaks down suspicious domain tricks, safe redirect hops, and clear safety actions—plus a one-click **Copy 1930 Brief** button if you need to report fraud.

![Sift Scam Inspector Report](docs/screenshots/inspector-report.png)

---

### 2. Learn & Spot Patterns (`/awareness`)
Sift includes four learning sections built around real scams seen in India and globally (UPI collect traps, fake bank KYC updates, parcel customs fees, prepaid task jobs, and digital arrest calls):

- **Scam Library (`/library`):** Browse and search **22 real-world scam guides** across **9 categories**, and test any example directly inside the Inspector with one click.
- **Awareness Quiz (`/quiz`):** Test yourself with **22 interactive questions** across **5 tracks** in either *Practice Mode* (instant feedback) or *Assessment Mode* (scored summary).
- **Daily Cyber Tips (`/tips`):** Explore **24 short, practical habits** sorted by topic and priority.
- **Real-World Scenarios (`/scenarios`):** Read **10 step-by-step walkthroughs** showing how a scam unfolds, the moment the trap happens, and how to stop it safely.

![Sift Scam Library](docs/screenshots/scam-library.png)

---

### 3. Emergency Reporting Guide (`/reporting`) & Privacy-First History (`/history`)
- **India Cybercrime Reporting (`/reporting`):** Direct access to the national fraud helpline (**1930**), **[cybercrime.gov.in](https://cybercrime.gov.in/)**, bank/UPI freeze steps, evidence checklists, and preventive reporting via Sanchar Saathi *Chakshu*—always accessible even without running a scan.
- **Opt-In History (`/history`):** Your messages are **not saved by default**. If you choose to turn saving on, phone numbers and sensitive digits are masked before storing, and you can delete individual reports or clear everything anytime.

---

## Tech Stack

| Layer | Built With |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 6, React Router v7, Motion for React, Lucide Icons, `jsQR` |
| **Backend** | Python, FastAPI, Pydantic v2, SQLAlchemy 2.0, HTTPX, `tldextract`, Pytest |
| **Database** | SQLite by default for local setup; PostgreSQL (`postgresql+psycopg://...`) ready for production |

---

## Quick Start (Run Locally)

### Option 1: One-Click Launcher (Windows)
Double-click [`Run-SIFT.bat`](Run-SIFT.bat) in the main project folder.

It will automatically:
1. Check/create the Python virtual environment (`backend/.venv`) and install backend packages.
2. Install frontend packages (`frontend/node_modules`) if missing.
3. Start the FastAPI backend (port `8040`) and Vite frontend (port `5179`).
4. Open Sift directly in your browser.

---

### Option 2: Manual Setup (Windows, macOS, or Linux)

#### 1. Start the Backend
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
Tables and all educational content (scam guides, quiz questions, cyber tips, and scenarios) are automatically created the first time the backend starts.

#### 2. Start the Frontend
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Then open `http://localhost:5173` in your browser.

---

## Optional Configuration (`.env`)

Sift works completely out of the box with zero API keys. If you want extra threat-intelligence lookups or optional AI summary phrasing, copy `.env.example` to `.env` and fill in any of these optional settings:

| Setting | Default | What It Controls |
| :--- | :--- | :--- |
| `DATABASE_URL` | `sqlite:///./sift.db` | Database connection string (switch to PostgreSQL in production) |
| `CORS_ORIGINS` | `http://localhost:5173,...` | Allowed frontend URLs |
| `GOOGLE_SAFE_BROWSING_API_KEY` | *(blank)* | Optional URL reputation check via Google Safe Browsing v4 |
| `VIRUSTOTAL_API_KEY` | *(blank)* | Optional URL reputation check via VirusTotal v3 |
| `OPENAI_API_KEY` | *(blank)* | Optional key for grounded natural-language report summaries |
| `LLM_EXPLANATIONS_ENABLED` | `false` | Set to `true` to use `OPENAI_API_KEY` for wording verified findings |
| `ENABLE_LIVE_URL_REDIRECT_CHECK` | `true` | Safely traces URL redirects with SSRF protection (blocks local/private IPs) |
| `RATE_LIMIT_REQUESTS_PER_MINUTE` | `40` | Per-IP rate limit on inspection endpoints |

---

## Project Layout

```text
CMP/
├── Run-SIFT.bat              # One-click Windows launcher
├── .env.example              # Sample environment configuration
├── docs/screenshots/         # Website screenshots used in this README
├── backend/
│   ├── app/
│   │   ├── main.py           # FastAPI entry point & rate limiter
│   │   ├── routers/          # API routes (/analyze, /history, /scams, /quiz, /tips, /scenarios)
│   │   └── services/         # Modular inspection engine (URL forensics, triggers, risk scoring)
│   └── tests/                # Pytest suite (analyzer, API, SSRF & security checks)
└── frontend/
    └── src/
        ├── App.tsx           # Routes, theme providers & session splash trigger
        ├── components/       # UI components, Inspector, QR/URL visuals & intro/ animation
        └── pages/            # Landing, Inspector, Awareness, Library, Quiz, Tips, Reporting, History
```

---

## Running Tests & Production Build

**Backend tests:**
```bash
cd backend
.\.venv\Scripts\pytest.exe -v
```

**Frontend typecheck & build:**
```bash
cd frontend
npm run build
```

---

## Safety & Honest Limitations

- **Links are never opened in your browser:** Sift inspects URLs and QR payloads passively; live redirect checks only inspect HTTP headers and block private, loopback, or cloud-metadata IP ranges.
- **No false guarantees:** A `LOW RISK` result means no strong scam patterns were found in the text or link provided—it can never guarantee that a sender is genuine.
- **Text-only scope:** Without raw email headers (SPF/DKIM/DMARC) or official carrier verification, Sift clearly marks unverified sender claims instead of guessing.
