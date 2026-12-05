# Changelog

All notable changes documented in this repository's Git history are listed below in reverse chronological order.

---

## Unreleased (Repository Documentation & Organization Upgrade)

- Added comprehensive root `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `LICENSE` (ISC), root `.env.example`, `docs/ARCHITECTURE.md`, and `docs/API.md`.
- Added `.github/workflows/ci.yml` (automated backend tests + frontend build), issue templates, and pull request template.
- Updated `backend/README.md` and `frontend/README.md` to match current environment variables, LLM providers, and scripts.
- Added `npm test` runner script to `backend/package.json`.
- Expanded `.gitignore` exclusions for environment files, logs, local overrides, and uploaded temporary files.

---

## `a8762f1` (2026-12-04) — Google OAuth 2.0 Authentication

- Added Google Identity Services signup (`Sign up with Google`) on `Register.jsx` and login (`Continue with Google`) on `Login.jsx` via `GoogleAuthButton.jsx`.
- Added `POST /api/auth/google` backend verification using `google-auth-library` (`OAuth2Client.verifyIdToken`) with verified-email enforcement, safe local-account linking (`authProvider: 'both'`), and duplicate protection.
- Updated `User` model (`googleId`, `profilePicture`, `authProvider`, optional `password`), `Navbar.jsx`, and `Profile.jsx`.
- Added `backend/.env.example`, `frontend/.env.example`, and `backend/tests/testGoogleAuth.js`.

---

## `9f18d28` (2026-12-03) — Dynamic Domain-Aware Job Role Recommendations

- Added personalized, evidence-based `candidateProfile` and ranked `jobRecommendations` (`Resume Skill-Match Score`) to `aiService.js`, `Resume.js`, `resumeController.js`, `AnalysisReport.jsx` (`G. Job Role Match`), and `pdfExportService.js`.
- Added seniority alignment and evidence-consistency guards, exclusivity-weighted domain detection in `keywordService.js`, and `backend/tests/testJobRecommendations.js`.

---

## `96a49c2` (2026-12-03) — Footer Developer Attribution

- Updated `Footer.jsx` and `index.css` with bottom-bar creator attribution.

---

## `ff6e723`..`7561380` (2026-11-21) — Benchmark UI & Pro Tip Refinements

- Added **Resume Competitiveness Levels** section to `LandingPage.jsx` and streamlined **Pro Tip** + `AtsCompetitivenessReference.jsx` on `ResumeAnalyzer.jsx`.
- Updated hero preview mockup skill tags to CSE-focused keywords (`JavaScript`, `SQL`).

---

## `2ed2af6`..`2dc047e` (2026-11-20) — ATS Competitiveness Benchmark Scale

- Added `AtsCompetitivenessReference` component across report, analyzer, and landing views and aligned LLM scoring prompts with the 3 competitiveness tiers (`80–99`, `50–79`, `20–49`).

---

## `8f48ba7`..`d5bd275` (2026-11-19) — Black + Golden Yellow Theme & 8-Domain Keyword Engine

- Redesigned frontend theme to Black (`#0B0B0B`) + Golden Yellow (`#FACC15`) across CSS and charts.
- Added 8-domain keyword dictionary (`backend/data/keywordDatabase.js`), matching/filtering service (`backend/services/keywordService.js`), and `backend/tests/testKeywords.js`.
- Removed artificial score bracket clustering in `aiService.js` for unconstrained 0–100 ATS grading.

---

## `fd89100`..`cba3485` (2026-11-19) — Full SaaS Upgrade & Documentation

- Implemented JWT authentication, registration/login/reset flows, 6-pillar analysis reports, dashboard KPI stats, searchable history archive, multi-page `jsPDF` export, and project documentation.

---

## `a4206d2`..`add8236` (2026-05-20 – 2026-05-21) — Initial Core Application

- Initial Express/MongoDB backend, `pdf-parse` text extraction, Hugging Face resume grading, React + Vite frontend, deployment routing (`_redirects` / `vercel.json`), and dynamic scoring fix.
