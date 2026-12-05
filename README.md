# ResumeGrader.AI – AI-Powered ATS Resume Evaluation & Career Intelligence Platform

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-FACC15?style=flat-square&logo=vercel&logoColor=0B0B0B)](https://ai-powered-resume-grader.vercel.app/)
[![CI](https://github.com/KandlakuntaBharadwaj/AI-Powered-Resume-Grader/actions/workflows/ci.yml/badge.svg)](https://github.com/KandlakuntaBharadwaj/AI-Powered-Resume-Grader/actions/workflows/ci.yml)
[![License: ISC](https://img.shields.io/badge/License-ISC-6366F1?style=flat-square)](./LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-Express%205-22C55E?style=flat-square&logo=node.js&logoColor=FFFFFF)](https://expressjs.com/)
[![React](https://img.shields.io/badge/React-19%20%7C%20Vite%208-0EA5E9?style=flat-square&logo=react&logoColor=FFFFFF)](https://react.dev/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%209-16A34A?style=flat-square&logo=mongodb&logoColor=FFFFFF)](https://www.mongodb.com/)
[![Google OAuth](https://img.shields.io/badge/Auth-JWT%20%2B%20Google%20OAuth%202.0-EA4335?style=flat-square&logo=google&logoColor=FFFFFF)](https://developers.google.com/identity)
[![GitHub Repo](https://img.shields.io/badge/GitHub-Repository-181717?style=flat-square&logo=github&logoColor=FFFFFF)](https://github.com/KandlakuntaBharadwaj/AI-Powered-Resume-Grader)

> **ResumeGrader.AI** is a full-stack Applicant Tracking System (ATS) resume evaluation and career intelligence web application. It extracts text from uploaded PDF resumes, evaluates alignment against optional job descriptions across multiple LLM providers, enforces branch-accurate keyword matching across eight engineering domains, generates evidence-backed job role recommendations, and exports multi-page vector PDF diagnostic reports.

---

## 📋 Table of Contents

- [Key Features](#-key-features)
- [Engineering Highlights](#-engineering-highlights)
- [Application Preview](#-application-preview)
- [Tech Stack](#️-tech-stack)
- [System Architecture & Workflow](#️-system-architecture--workflow)
- [Project Structure](#-project-structure)
- [Local Setup & Environment Configuration](#️-local-setup--environment-configuration)
- [API Overview](#-api-overview)
- [Deployment](#-deployment)
- [Roadmap](#-roadmap)
- [Contributing & Security](#-contributing--security)
- [License & Author](#-license--author)

---

## ✨ Key Features

### 1. 📊 Calibrated ATS Resume Evaluation

- **Unconstrained 0–100 Scoring**: Evaluates real keyword coverage, quantified accomplishments, structural formatting, and active verb usage without clustering outputs into narrow default score bands.
- **Six-Pillar Diagnostic Breakdown**: Produces structured scores and written evaluations across **Overview**, **Content Analysis** (Summary, Experience, Education, Projects, Achievements), **Style & Writing** (tone, grammar, clarity, action verbs), **Skills Breakdown**, **Format & ATS Integrity**, and **Section-by-Section Audits**.
- **Three Benchmark Tiers**: Calibrates resume competitiveness into **High (80–99)**, **Moderate (50–79)**, and **Low (20–49)** bands displayed in both the upload workspace and audit report.
- **Six Actionable Improvement Directives**: Generates concrete, prioritized fixes covering keyword integration, STAR-style metrics, leadership verbs, section ordering, and role tailoring.

### 2. 🎯 Domain-Aware Keyword Intelligence

- **Eight Engineering Disciplines**: Organizes curated canonical keywords and regex variations across **CSE / Software Engineering**, **AI / Machine Learning**, **Data Science / Analytics**, **Cybersecurity**, **ECE**, **EEE**, **Mechanical Engineering**, and **Civil Engineering**.
- **Technology Alias Resolution**: Maps equivalent skill formats (such as `ReactJS` $\leftrightarrow$ `React.js`, `K8s` $\leftrightarrow$ `Kubernetes`, `Postgres` $\leftrightarrow$ `PostgreSQL`, and `Data Structures and Algorithms` $\leftrightarrow$ `DSA`) so existing skills are never falsely flagged as missing.
- **Cross-Branch Anomaly Filtering**: Applies exclusivity-weighted domain detection (`detectDomains`) so specialized candidates (e.g., Cybersecurity, Data Science, or ECE resumes mentioning `Python`, `C`, or `Linux`) do not receive unrelated missing keywords from other branches unless required by the target job description.
- **Soft-Skill Separation**: Isolates workplace competencies (`Problem Solving`, `Agile Methodology`, `Scrum`, `Technical Documentation`, `Leadership`) from technical skill counts.

### 3. 💼 Dynamic Job Role Recommendations

- **Evidence-Grounded Role Identification**: Analyzes technical skills, frameworks, tools, projects, internships, work experience, and education together rather than relying on static role lists or degree titles alone.
- **Skill-Match Score Ranking**: Ranks recommendations from strongest to weakest relevance using a **Resume Skill-Match Score (0–100)** explicitly distinguished from hiring probability.
- **Transparent Justification & Skill Gaps**: Lists concrete matched evidence extracted from the resume alongside role-specific missing or complementary skills for each recommended role.
- **Seniority Alignment Safeguards**: Inspects experience indicators (`inferBeginnerOrEntryLevel`) to strip senior prefixes or exclude senior/management titles (`Senior`, `Staff`, `Principal`, `Lead`, `Engineering Manager`) when evaluating student, fresher, or entry-level resumes.

### 4. 🤖 Multi-Provider AI Orchestration

- **Multi-Provider Support**: Supports **Groq**, **Google Gemini**, **OpenRouter**, **OpenAI**, and **Hugging Face Inference** (`@huggingface/inference`) configurable through environment variables.
- **Automatic Model Candidate Fallback**: On Groq, automatically falls back across configured and candidate models (`qwen/qwen3.8-27b`, `openai/gpt-oss-120b`, `llama-3.3-70b-versatile`) when a model returns `404 model_not_found`.
- **Resilient Output Normalization**: Strips markdown code fences, validates JSON payloads, clamps numerical metrics, and applies deterministic keyword and job-role verification via `normalizeAnalysisOutput`.

### 5. 🔐 Dual Authentication System (Email/Password + Google OAuth 2.0)

- **Email & Password Flow**: Validates inputs, normalizes emails, hashes passwords with `bcryptjs` (`genSalt(10)`), and supports a 2-step 6-digit reset PIN flow (`10`-minute expiry).
- **Google Identity Services OAuth 2.0**: Integrates the Google GIS SDK in `GoogleAuthButton.jsx` and verifies submitted Google ID tokens server-side with `google-auth-library` (`OAuth2Client.verifyIdToken`), checking token signature, expiration, `audience === GOOGLE_CLIENT_ID`, and `email_verified === true`.
- **Safe Account Linking**: Supports new Google user creation (`authProvider: 'google'`), repeat Google sign-in without duplicates, and automatic linking (`authProvider: 'both'`) when a verified Google email matches an existing local account without overwriting its hashed password or name.
- **Unified JWT Sessions**: Issues identical 7-day Bearer JWTs (`jsonwebtoken`) across both authentication methods so `protect` middleware authorizes all dashboard, upload, history, and profile routes uniformly.

### 6. 📈 Interactive Dashboard & Analysis History

- **Candidate KPI Dashboard**: Aggregates `totalAnalyses`, `latestScore`, `averageScore`, `highestScore`, and the five most recent resume evaluations from MongoDB.
- **Searchable & Filterable Archive**: Allows filtering historical analyses by filename/job description search queries and competitiveness score tiers (`all`, `high`, `medium`, `low`), reopening full reports at `/results/:id`, or deleting records permanently.

### 7. 📄 Executive Multi-Page Vector PDF Reports

- **Client-Side `jsPDF` Engine**: Generates multi-page A4 diagnostic reports directly in the browser without additional server storage overhead.
- **Visual Charts & Complete Diagnostics**: Renders header score badges, KPI cards, horizontal ATS/keyword ratio bars, 4-category progress meters, categorized skill pills, section-by-section audit blocks, **Section G (Personalized Job Role Recommendations)**, and 6 priority fixes with automatic page-break handling and running page numbers.

### 8. 🛡️ Guarded PDF Upload & Extraction Pipeline

- **Strict Validation**: Enforces PDF MIME type (`application/pdf`) and a `5 MB` file-size limit on both the React dropzone (`FileUpload.jsx`) and Express `multer` middleware (`uploadMiddleware.js`).
- **Automated Temp Cleanup**: Extracts text via `pdf-parse`, rejects empty or image-only scanned PDFs with clear user guidance, and unlinks temporary disk uploads immediately after parsing or error handling.

---

## 🧠 Engineering Highlights

- **Exclusivity-Weighted Domain Classifier (`backend/services/keywordService.js`)**: Assigns `3` weight points to branch-exclusive tools (e.g., `Verilog`, `SolidWorks`, `STAAD Pro`, `Wireshark`, `Power BI`), `1.5` points to dual-domain skills, `0.5` points to cross-cutting tools (`Python`, `C`, `Linux`, `Git`), and reduced weight (`1`) to generic academic degree strings (`computer science`, `cse`) so multi-disciplinary CSE graduates are routed to their true technical focus.
- **Evidence Consistency & Zero-Template Guard (`backend/services/aiService.js`)**: Prevents hallucinated generic developer roles (`Java Developer`, `Frontend Developer`, `Backend Developer`, `Full Stack`) when supporting framework/language tokens are absent from the resume, grounds `matchedEvidence` against resume text, and returns `[]` rather than static fallback roles on sparse inputs.
- **Google GIS Single-Initialization Lifecycle (`frontend/src/components/GoogleAuthButton.jsx`)**: Tracks module-level `initializedClientId` and active callback references so React 19 `<StrictMode>` remounts and `/register` $\leftrightarrow$ `/login` route transitions do not re-initialize the Google SDK or trigger console warnings, while positioning a transparent GIS button overlay over a dark-themed accessible button to capture genuine popup ID tokens.
- **MongoDB Atlas SRV DNS Resilience (`backend/config/db.js`)**: Configures Node's `dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1'])` before connecting to `MONGODB_URI`, resolving `querySrv ECONNREFUSED` failures commonly triggered by local ISP/router DNS resolvers on Windows.
- **Automated Verification Suite (`backend/tests/`)**: Includes `67` passing automated assertions covering domain keyword filtering (`26/26`), dynamic job role validation & seniority guards (`16/16`), and Google OAuth verification/linking/conflict scenarios (`25/25`).

---

## 📸 Application Preview

> Screenshots below are captured directly from the live deployed application at [ai-powered-resume-grader.vercel.app](https://ai-powered-resume-grader.vercel.app/).

| Landing Page & Hero ATS Preview | Registration (Email + Google OAuth 2.0) | Login (Email + Continue with Google) |
| :---: | :---: | :---: |
| ![Landing Page](./docs/screenshots/landing.png) | ![Registration Page](./docs/screenshots/register.png) | ![Login Page](./docs/screenshots/login.png) |

### Implemented Routes & UI Modules

| Route | Access | Module | Responsibility |
| :--- | :--- | :--- | :--- |
| `/` | Public | `LandingPage.jsx` | Hero ATS preview card, feature highlights, competitiveness levels, and FAQ |
| `/register` | Public | `Register.jsx` | Full Name / Email / Password registration and **Sign up with Google** |
| `/login` | Public | `Login.jsx` | Email / Password sign-in, password recovery link, and **Continue with Google** |
| `/forgot-password` | Public | `ForgotPassword.jsx` | 2-step 6-digit PIN password reset flow |
| `/dashboard` | Protected | `Dashboard.jsx` | Aggregated user KPI stats and recent resume evaluations |
| `/analyze` | Protected | `ResumeAnalyzer.jsx` | Drag-and-drop PDF upload (`<= 5 MB`), job description input, 8-stage progress loader |
| `/results`, `/results/:id` | Protected | `AnalysisReport.jsx` | 7-tab audit report (`Overview` through `G. Job Role Match`), fixes, and PDF export |
| `/history` | Protected | `History.jsx` | Searchable, score-filtered archive of past analyses with delete confirmation |
| `/profile` | Protected | `Profile.jsx` | Account info, authentication provider status, total graded count, and logout |

---

## 🛠️ Tech Stack

| Category | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, React Router DOM 7, Axios, Lucide React, `jsPDF`, Custom CSS (`#0B0B0B` + `#FACC15` Theme) |
| **Backend** | Node.js, Express 5, Multer 2, `pdf-parse`, `cors`, `dotenv` |
| **Database** | MongoDB Atlas, Mongoose 9 |
| **Authentication** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Google Identity Services SDK, `google-auth-library` |
| **AI / LLM Providers** | Groq API, Google Gemini API, OpenRouter API, OpenAI API, Hugging Face Inference (`@huggingface/inference`) |
| **CI & Deployment** | GitHub Actions, Vercel (Frontend SPA), Render (Backend API), MongoDB Atlas |

---

## 🏗️ System Architecture & Workflow

### System Architecture

```mermaid
flowchart LR
    U["User Browser<br/>React 19 + Vite SPA"] -->|ID Token Credential| GIS["Google Identity Services<br/>accounts.google.com/gsi"]
    U -->|HTTPS + Bearer JWT / Multipart PDF| API["Express 5 REST API<br/>Node.js"]

    subgraph Backend ["Backend Layer (backend/)"]
        AUTH["Auth Controller & JWT Middleware<br/>bcryptjs + jsonwebtoken + OAuth2Client"]
        UP["Multer Upload + pdf-parse<br/>PDF Validation & Temp Cleanup"]
        KW["Domain Keyword Service<br/>8-Branch Dictionary & Alias Filter"]
        AI["AI Service Orchestrator<br/>Prompting & Role/Score Normalizer"]
    end

    API --> AUTH
    API --> UP
    UP --> AI
    KW --> AI
    AUTH -->|Verify Signature, Audience & Email| GIS
    AI -->|Structured JSON Inference| LLM["LLM Provider<br/>Groq / Gemini / OpenRouter / OpenAI / HF"]
    AUTH -->|Read / Write Users| DB[("MongoDB Atlas<br/>users & resumes")]
    API -->|Persist & Query Reports| DB
    U -->|Client-Side Vector Export| PDF["jsPDF Report Builder<br/>Multi-Page Executive PDF"]
```

### Application Workflow

1. **Authentication (`/register`, `/login`)**: Candidates sign up or log in using Email/Password (`bcryptjs`) or Google OAuth (`GoogleAuthButton.jsx`), receiving a 7-day Bearer JWT stored in `AuthContext` and `localStorage`.
2. **PDF Upload & Text Extraction (`/analyze` $\to$ `POST /api/resume/upload`)**: Multer validates PDF type and 5 MB size, `pdfService.js` extracts text with `pdf-parse`, and the temporary file in `backend/uploads/` is deleted right after extraction.
3. **Domain Detection & AI Evaluation**: `keywordService.js` identifies active engineering domains and pre-detected skills, injecting domain context into `aiService.js` while calling the active LLM provider (`GROQ_API_KEY` prioritized, with Gemini, OpenRouter, OpenAI, and Hugging Face fallbacks).
4. **Normalization, Role Matching & Persistence**: `normalizeAnalysisOutput` reconciles keyword aliases, enforces cross-branch filtering, runs `normalizeJobRecommendations` (seniority + evidence guards), saves the structured report under `req.user.id` in MongoDB Atlas, and returns the payload.
5. **Interactive Exploration & PDF Export (`/results/:id`, `/dashboard`, `/history`)**: Users inspect visual gauges, charts, ranked job role matches, and actionable fixes, export multi-page vector PDFs locally with `jsPDF`, and manage historical reports from `/history`.

> Deep-dive technical diagrams, schema definitions, and API contracts are available in [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) and [docs/API.md](./docs/API.md).

---

## 📁 Project Structure

```text
AI-Powered-Resume-Grader/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   └── feature_request.md
│   ├── pull_request_template.md
│   └── workflows/
│       └── ci.yml                     # Automated backend tests + frontend Vite build
├── .env.example
├── .gitignore
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE                            # ISC License
├── README.md
├── SECURITY.md
├── docs/
│   ├── API.md                         # REST endpoints, payloads & error codes
│   ├── ARCHITECTURE.md                # Diagrams, engine guards & MongoDB schemas
│   └── screenshots/                   # Live application UI captures
├── backend/
│   ├── .env.example
│   ├── .gitignore
│   ├── README.md
│   ├── package.json
│   ├── server.js                      # Express entry point, CORS, routes & uploads dir init
│   ├── config/
│   │   └── db.js                      # Mongoose Atlas connection with DNS SRV override
│   ├── controllers/
│   │   ├── authController.js          # Register, login, Google OAuth verify/link, profile, reset
│   │   └── resumeController.js        # PDF upload, AI analysis storage, history, stats, delete
│   ├── data/
│   │   └── keywordDatabase.js         # 8-domain engineering keyword & alias dictionary
│   ├── middlewares/
│   │   ├── authMiddleware.js          # Bearer JWT verification & req.user projection
│   │   └── uploadMiddleware.js        # Multer PDF disk upload & 5 MB size cap
│   ├── models/
│   │   ├── Resume.js                  # Resume scores, 6-pillar metrics & jobRecommendations schema
│   │   └── User.js                    # Local + Google OAuth user account schema
│   ├── routes/
│   │   ├── authRoutes.js              # /api/auth/* routes
│   │   └── resumeRoutes.js            # /api/resume/* protected routes
│   ├── services/
│   │   ├── aiService.js               # Multi-provider LLM client, normalizer & role guards
│   │   ├── keywordService.js          # Weighted domain detector, alias check & branch filter
│   │   └── pdfService.js              # PDF text extraction via pdf-parse
│   └── tests/
│       ├── testGoogleAuth.js          # Google OAuth scenarios & middleware tests (25 assertions)
│       ├── testJobRecommendations.js  # Domain purity & seniority guard tests (16 assertions)
│       └── testKeywords.js            # Cross-branch & alias matching tests (26 assertions)
└── frontend/
    ├── .env.example
    ├── .gitignore
    ├── README.md
    ├── eslint.config.js
    ├── index.html                     # Includes Google Identity Services script
    ├── package.json
    ├── vercel.json                    # Vercel SPA routing rewrites
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css                  # Black + Golden Yellow design tokens & responsive CSS
        ├── apis/api.js                # Axios client + Bearer JWT interceptor
        ├── components/                # GoogleAuthButton, ScoreGauge, KeywordsChart, etc.
        ├── context/AuthContext.jsx    # Auth state, login, register, loginWithGoogle & logout
        ├── pages/                     # Landing, Register, Login, Dashboard, Analyzer, Report, History, Profile
        └── services/pdfExportService.js
```

---

## ⚙️ Local Setup & Environment Configuration

### Prerequisites

- **Node.js** `v18+` (tested on `v24.13.1`) and **npm**
- **MongoDB Atlas** cluster (or local MongoDB URI)
- At least one AI provider API key (`GROQ_API_KEY` recommended as primary free-tier key, or `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `OPENAI_API_KEY`, `HUGGINGFACE_API_KEY`)
- *(Optional, for Google OAuth)* A **Google Cloud OAuth 2.0 Web Client ID** with `http://localhost:5173` added under **Authorized JavaScript origins**

### 1. Clone & Install

```bash
git clone https://github.com/KandlakuntaBharadwaj/AI-Powered-Resume-Grader.git
cd AI-Powered-Resume-Grader

# Backend dependencies
cd backend
npm install
cp .env.example .env

# Frontend dependencies
cd ../frontend
npm install
cp .env.example .env.local
```

### 2. Configure Environment Files

Never commit `.env` or `.env.local` files. Populate placeholders from [backend/.env.example](./backend/.env.example) and [frontend/.env.example](./frontend/.env.example):

#### `backend/.env`

| Variable | Required | Description |
| :--- | :--- | :--- |
| `PORT` | No | Express port (defaults to `5000`) |
| `MONGODB_URI` | Yes | MongoDB connection string (`mongodb+srv://...`) |
| `JWT_SECRET` | Yes | Signing secret for 7-day JWT sessions |
| `GROQ_API_KEY` | Recommended* | Primary LLM API key (`qwen/qwen3.8-27b` / `llama-3.3-70b-versatile`) |
| `GEMINI_API_KEY` | Optional* | Google Gemini OpenAI-compatible API key |
| `OPENROUTER_API_KEY` | Optional* | OpenRouter API key |
| `OPENAI_API_KEY` | Optional* | OpenAI API key |
| `HUGGINGFACE_API_KEY` | Fallback* | Hugging Face Inference API key |
| `AI_MODEL` | No | Override default model ID for the active provider |
| `GOOGLE_CLIENT_ID` | For Google Auth | Google Cloud OAuth 2.0 Web Client ID (must match frontend) |

*\*Configure at least one AI provider key.*

#### `frontend/.env.local`

| Variable | Required | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | No | Backend base URL (auto-selects `http://localhost:5000/api` on localhost and Render in production when omitted) |
| `VITE_GOOGLE_CLIENT_ID` | For Google Auth | Same Google Cloud OAuth 2.0 Web Client ID configured in `backend/.env` |

### 3. Run & Verify Locally

```bash
# Terminal 1 — Start backend (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Start frontend (http://localhost:5173)
cd frontend
npm run dev
```

```bash
# Run automated backend test suites (67 assertions)
cd backend
npm test

# Verify frontend production build
cd ../frontend
npm run build
```

---

## 📡 API Overview

Protected endpoints require `Authorization: Bearer <token>`. See [docs/API.md](./docs/API.md) for request/response schemas and error codes.

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register an email/password account and return a JWT |
| `POST` | `/api/auth/login` | Public | Authenticate email/password credentials and return a JWT |
| `POST` | `/api/auth/google` | Public | Verify Google ID token, register/link account, and return a JWT |
| `GET` | `/api/auth/profile` | Private | Fetch user identity, `authProvider`, and `totalAnalyses` |
| `POST` | `/api/auth/forgot-password` | Public | Generate a 10-minute 6-digit password reset PIN |
| `POST` | `/api/auth/reset-password` | Public | Reset password with valid email + PIN |
| `POST` | `/api/resume/upload` | Private | Parse PDF (`resume`, $\le 5\text{ MB}$), run AI & domain analysis, persist report |
| `GET` | `/api/resume/history` | Private | List saved user analyses sorted newest first |
| `GET` | `/api/resume/stats` | Private | Aggregate dashboard KPIs and 5 recent analyses |
| `GET` | `/api/resume/:id` | Private | Retrieve a full analysis report owned by the user |
| `DELETE` | `/api/resume/:id` | Private | Delete a specific analysis report owned by the user |

---

## 🚀 Deployment

| Component | Platform | Configuration Notes |
| :--- | :--- | :--- |
| **Frontend** | Vercel | Uses [frontend/vercel.json](./frontend/vercel.json) SPA rewrites; set `VITE_GOOGLE_CLIENT_ID` and `VITE_API_URL=https://ai-powered-resume-grader.onrender.com/api`, then redeploy without build cache |
| **Backend** | Render | Runs `node server.js`; set `MONGODB_URI`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, and at least one AI API key |
| **Database** | MongoDB Atlas | Stores `users` and `resumes` collections with ObjectId ownership |
| **OAuth Origins** | Google Cloud | Register both `http://localhost:5173` and `https://ai-powered-resume-grader.vercel.app` under **Authorized JavaScript origins** |

---

## 🗺️ Roadmap

- Deliver password reset PINs via transactional email (SMTP / Resend / SendGrid) instead of server logs
- Add configurable `CORS_ORIGIN` allowlists and HTTP rate-limiting middleware on auth and upload routes
- Add Playwright end-to-end UI tests and route-level React code splitting (`React.lazy`)

---

## 🤝 Contributing & Security

- **Contributing**: See [CONTRIBUTING.md](./CONTRIBUTING.md) for setup steps, domain keyword guidelines, and PR checks.
- **Security**: See [SECURITY.md](./SECURITY.md) for responsible disclosure instructions.
- **Changelog**: See [CHANGELOG.md](./CHANGELOG.md) for commit-backed release history.

---

## 📄 License & Author

Licensed under the **ISC License** — see [LICENSE](./LICENSE) for details.

**Bharadwaj Kandlakunta**
- GitHub: [@KandlakuntaBharadwaj](https://github.com/KandlakuntaBharadwaj)
- Live Application: [https://ai-powered-resume-grader.vercel.app/](https://ai-powered-resume-grader.vercel.app/)
