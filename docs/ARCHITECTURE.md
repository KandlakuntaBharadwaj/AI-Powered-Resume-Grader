# System Architecture

This document describes the runtime architecture, request lifecycles, data models, and security boundaries of **ResumeGrader.AI** based on the implemented codebase.

---

## 1. High-Level Component Architecture

```mermaid
flowchart TB
    subgraph Client ["Frontend SPA (React 19 + Vite)"]
        UI["Pages & Components<br/>Landing, Register, Login, Dashboard, Analyzer, Report, History, Profile"]
        CTX["AuthContext<br/>JWT State + localStorage"]
        GIS["Google Identity Services SDK<br/>accounts.google.com/gsi/client"]
        API_CLIENT["Axios Client (src/apis/api.js)<br/>Bearer Token Interceptor"]
        PDF_GEN["PDF Export Service<br/>jsPDF Vector Builder"]
    end

    subgraph Server ["Backend REST API (Node.js + Express 5)"]
        MW_CORS["CORS + express.json()"]
        R_AUTH["Auth Routes (/api/auth/*)"]
        R_RES["Resume Routes (/api/resume/*)"]
        MW_AUTH["JWT Protect Middleware"]
        MW_UP["Multer Upload Middleware<br/>PDF Only, 5 MB Limit"]
        C_AUTH["Auth Controller"]
        C_RES["Resume Controller"]
        S_PDF["PDF Service (pdf-parse)"]
        S_KW["Keyword Service<br/>Domain Detection & Alias Filter"]
        S_AI["AI Service<br/>Prompt Builder & Normalizer"]
        DB_CFG["MongoDB Config (db.js)<br/>Google/Cloudflare DNS Override"]
    end

    subgraph External ["External Cloud Services"]
        MONGO[("MongoDB Atlas<br/>Users & Resumes Collections")]
        GOOGLE["Google Auth Verification<br/>OAuth2Client.verifyIdToken"]
        LLM["LLM Inference Providers<br/>Groq / Gemini / OpenRouter / OpenAI / HF"]
    end

    UI --> CTX
    UI --> GIS
    UI --> API_CLIENT
    UI --> PDF_GEN
    CTX --> API_CLIENT

    API_CLIENT -->|HTTPS / JSON or Multipart| MW_CORS
    MW_CORS --> R_AUTH
    MW_CORS --> R_RES

    R_AUTH --> C_AUTH
    R_RES --> MW_AUTH --> MW_UP --> C_RES

    C_AUTH -->|Verify ID Token| GOOGLE
    C_AUTH --> MONGO
    C_RES --> S_PDF
    C_RES --> S_AI
    S_AI --> S_KW
    S_AI --> LLM
    C_RES --> MONGO
    DB_CFG --> MONGO
```

---

## 2. End-to-End Workflows

### A. Authentication Flow (Email/Password & Google OAuth 2.0)

```mermaid
sequenceDiagram
    actor User
    participant FE as React Frontend (Register / Login)
    participant GIS as Google Identity Services
    participant BE as Express /api/auth/google
    participant GA as google-auth-library
    participant DB as MongoDB Atlas (Users)

    User->>FE: Click "Sign up with Google" or "Continue with Google"
    FE->>GIS: Render GIS popup overlay (VITE_GOOGLE_CLIENT_ID)
    User->>GIS: Select Google account
    GIS-->>FE: Return signed Google ID Token (credential)
    FE->>BE: POST /api/auth/google { idToken }
    BE->>GA: verifyIdToken({ idToken, audience: GOOGLE_CLIENT_ID })
    GA-->>BE: Verified payload (sub, email, email_verified, name, picture)
    BE->>BE: Reject if email_verified !== true
    BE->>DB: Lookup by googleId -> fallback lookup by verified email
    alt Existing Google User
        DB-->>BE: Return existing user
    else Existing Local User (Matching Verified Email)
        BE->>DB: Link googleId, set authProvider = 'both' (preserve password)
    else New Google User
        BE->>DB: Create user with authProvider = 'google'
    end
    BE-->>FE: 200/201 { success, token (7d JWT), user }
    FE->>FE: Store JWT in localStorage & update AuthContext
```

### B. Resume Analysis & PDF Report Flow

```mermaid
sequenceDiagram
    actor User
    participant FE as ResumeAnalyzer.jsx
    participant BE as POST /api/resume/upload
    participant PDF as pdfService.js (pdf-parse)
    participant KW as keywordService.js
    participant AI as aiService.js + LLM
    participant DB as MongoDB Atlas (Resumes)

    User->>FE: Upload PDF (<= 5 MB) + optional Job Description
    FE->>BE: Multipart FormData with Authorization: Bearer <JWT>
    BE->>BE: protect middleware verifies JWT -> sets req.user
    BE->>BE: Multer validates application/pdf & saves temp file
    BE->>PDF: Extract text from temporary PDF
    PDF-->>BE: Extracted resume text
    BE->>KW: detectDomains() + extractKeywordsFromText()
    BE->>AI: Send resume text + JD + detected domain context to active LLM
    LLM-->>AI: Structured JSON (score, pillars, skills, jobRecommendations)
    AI->>KW: processDomainKeywords() (branch boundaries + alias matching)
    AI->>AI: normalizeJobRecommendations() (seniority guard + evidence check)
    AI-->>BE: Normalized analysis payload
    BE->>DB: Resume.create({ user: req.user.id, ...aiAnalysis })
    BE->>BE: Unlink temporary PDF from uploads/
    BE-->>FE: 200 OK { success: true, data }
    FE->>FE: Navigate to /results & optionally export multi-page PDF via jsPDF
```

---

## 3. Domain-Aware Keyword & Job Recommendation Engine

Implemented in `backend/data/keywordDatabase.js`, `backend/services/keywordService.js`, and `backend/services/aiService.js`:

1. **Supported Engineering Domains**:
   - `CSE` (Computer Science & Software Engineering)
   - `AI_ML` (Artificial Intelligence & Machine Learning)
   - `DATA_SCIENCE` (Data Science & Data Analytics)
   - `CYBERSECURITY` (Cybersecurity & Information Security)
   - `ECE` (Electronics & Communication Engineering)
   - `EEE` (Electrical & Electronics Engineering)
   - `MECHANICAL` (Mechanical Engineering)
   - `CIVIL` (Civil Engineering)
2. **Exclusivity-Weighted Domain Detection (`detectDomains`)**:
   - Domain-exclusive tools (e.g., `Verilog`, `SolidWorks`, `STAAD Pro`, `Wireshark`, `Power BI`) carry `3` points, dual-domain skills `1.5` points, and cross-cutting basics (`Python`, `C`, `Linux`, `Git`, `SQL`) `0.5` points.
   - Broad academic degree labels (`computer science`, `cse`) carry reduced weight (`1`) so Data Science, AI/ML, or Cybersecurity candidates with CSE degrees are not misclassified into generic web development.
3. **Alias & Equivalency Resolution (`isEquivalentPresentInResume`)**:
   - Recognizes canonical equivalents (e.g., `ReactJS` $\leftrightarrow$ `React.js`, `K8s` $\leftrightarrow$ `Kubernetes`, `Postgres` $\leftrightarrow$ `PostgreSQL`, `DSA` $\leftrightarrow$ `Data Structures and Algorithms`) so already-present skills are never flagged as missing.
4. **Job Role Recommendation Guards (`normalizeJobRecommendations`)**:
   - Enforces **zero static fallback roles** (returns `[]` if resume text lacks sufficient evidence).
   - Applies an **Experience-Level / Seniority Guard** (`inferBeginnerOrEntryLevel`) to drop executive/senior-only titles (`CTO`, `Director`, `Principal`, `Staff Engineer`, `Engineering Manager`, `Tech Lead`) and strip senior prefixes (`Senior`, `Sr.`, `Lead`) for student, fresher, or entry-level resumes.
   - Applies an **Evidence Consistency Guard** rejecting ungrounded `Java Developer`, `Frontend Developer`, `Backend Developer`, or `Full Stack` suggestions if supporting technologies do not appear in the resume.

---

## 4. Database Schemas

### `User` (`backend/models/User.js`)

| Field | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `name` | `String` | Required | Display name |
| `email` | `String` | Required, Unique, Lowercase, Trim | Primary email identifier |
| `password` | `String` | Optional | Bcrypt hash (empty for Google-only accounts) |
| `googleId` | `String` | Optional, Unique, Sparse | Verified Google `sub` claim |
| `profilePicture` | `String` | Default `""` | Google avatar URL when available |
| `authProvider` | `String` | Enum `local \| google \| both` | Tracks linked login methods |
| `resetPasswordToken` | `String` | Optional | 6-digit PIN string |
| `resetPasswordExpires` | `Date` | Optional | 10-minute expiration timestamp |
| `createdAt` / `updatedAt` | `Date` | Auto (`timestamps: true`) | Account creation & update dates |

### `Resume` (`backend/models/Resume.js`)

| Field | Type | Notes |
| :--- | :--- | :--- |
| `user` | `ObjectId` (ref `User`) | Owner of the analysis |
| `originalFilename` | `String` | Uploaded PDF filename |
| `parsedText` | `String` | Raw extracted PDF text (omitted in `/history` list projection) |
| `score` / `matchPercentage` | `Number` | Dynamic 0–100 ATS score and job alignment score |
| `summary` | `String` | Executive summary text |
| `keywordsExtracted` / `missingKeywords` | `[String]` | Combined found and missing keywords |
| `suggestions` | `[String]` | 6 actionable improvement items |
| `overview` | Subdocument | Counts (`strengthsCount`, `criticalIssuesCount`, `matchingKeywordsCount`, `missingKeywordsCount`) & `keyTakeaway` |
| `contentAnalysis` | Subdocument | 5 section evaluations (`score` + `feedback`), `strengths`, `weaknesses` |
| `styleAnalysis` | Subdocument | Writing quality, clarity, grammar, tone, and `actionVerbUsage` |
| `skillsAnalysis` | Subdocument | `matchingTechnicalSkills`, `missingTechnicalSkills`, `matchingSoftSkills`, `missingSoftSkills`, `recommendedSkills` |
| `candidateProfile` | Subdocument | `experienceLevel`, `primaryFocus`, `strongestSkillCombinations` |
| `jobRecommendations` | `[Subdocument]` | `roleTitle`, `experienceLevelFit`, `skillMatchPercentage`, `reasoning`, `matchedEvidence`, `missingSkills` |
| `formatAnalysis` | Subdocument | Structure, organization, headings, readability score, rating, formatting issues |
| `sectionFeedback` | `[Subdocument]` | Per-section diagnostics (`status`, `currentAssessment`, `identifiedIssues`, `actionableRecommendations`, `suggestedImprovements`) |
| `jobDescription` | `String` | Optional target job description submitted with the resume |
| `createdAt` / `updatedAt` | `Date` | Auto (`timestamps: true`) |
