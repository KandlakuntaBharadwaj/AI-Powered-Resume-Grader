# Contributing to ResumeGrader.AI

Thank you for your interest in contributing to **ResumeGrader.AI**! Please follow these guidelines to keep the codebase reliable, secure, and easy to maintain.

---

## Getting Started

1. Fork the repository and clone your fork locally:
   ```bash
   git clone https://github.com/KandlakuntaBharadwaj/AI-Powered-Resume-Grader.git
   cd AI-Powered-Resume-Grader
   ```
2. Create a dedicated feature or fix branch from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
3. Install dependencies and configure local environment files:
   - Copy `backend/.env.example` to `backend/.env`
   - Copy `frontend/.env.example` to `frontend/.env.local`
   - Never commit `.env` or `.env.local` files or any real API keys, MongoDB credentials, or JWT secrets.

---

## Development Guidelines

- **Preserve Existing Behavior**: Avoid breaking existing REST API contracts, database schemas, or authentication flows (email/password + Google OAuth 2.0).
- **Domain Keyword Integrity**: When adding keywords to `backend/data/keywordDatabase.js`, specify accurate `domains`, canonical naming, `type` (`technical`, `tool`, or `soft`), and regex `variations` so aliases do not trigger false missing-keyword alerts.
- **UI Consistency**: Follow the existing Black (`#0B0B0B` / `#141414` / `#1A1A1A`) + Golden Yellow (`#FACC15`) design system defined in `frontend/src/index.css`.
- **Clean Commits**: Keep commits focused with descriptive messages.

---

## Verification Checklist Before Opening a PR

Run the following checks before submitting changes:

```bash
# Backend tests & syntax
cd backend
npm test

# Frontend lint & production build
cd ../frontend
npm run lint
npm run build
```

Include a clear summary of your changes, how they were tested, and any new environment variables (documented with placeholders in `.env.example`) in your pull request description.
