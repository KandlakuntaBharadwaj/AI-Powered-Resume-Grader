# REST API Reference

Base URL:
- **Local Development**: `http://localhost:5000/api`
- **Production (Render)**: `https://ai-powered-resume-grader.onrender.com/api`

All private endpoints require a Bearer JWT in the `Authorization` header:

```http
Authorization: Bearer <jwt_token>
```

---

## 1. Health Check

### `GET /`

Checks whether the Express API server is running.

- **Auth**: Public
- **Response (`200 OK`)**: `AI Resume Grader API is running...`

---

## 2. Authentication Endpoints (`/api/auth`)

### `POST /api/auth/register`

Creates a new email/password user account.

- **Auth**: Public
- **Request Body (`application/json`)**:
  ```json
  {
    "name": "Alex Johnson",
    "email": "alex@example.com",
    "password": "password123",
    "confirmPassword": "password123"
  }
  ```
- **Validation Rules**:
  - All fields required (`400`)
  - Valid email format (`400`)
  - Password length $\ge 6$ characters (`400`)
  - `password === confirmPassword` (`400`)
  - Rejects duplicate email (`400`)
- **Success Response (`201 Created`)**:
  ```json
  {
    "success": true,
    "message": "Registration successful.",
    "token": "<jwt>",
    "user": {
      "id": "665...",
      "name": "Alex Johnson",
      "email": "alex@example.com",
      "profilePicture": "",
      "authProvider": "local"
    }
  }
  ```

---

### `POST /api/auth/login`

Authenticates an existing email/password user.

- **Auth**: Public
- **Request Body (`application/json`)**:
  ```json
  {
    "email": "alex@example.com",
    "password": "password123"
  }
  ```
- **Success Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Login successful.",
    "token": "<jwt>",
    "user": {
      "id": "665...",
      "name": "Alex Johnson",
      "email": "alex@example.com",
      "profilePicture": "",
      "authProvider": "local"
    }
  }
  ```
- **Error Responses**:
  - `400`: Missing email or password
  - `401`: Invalid credentials, or Google-only account without a local password set

---

### `POST /api/auth/google`

Verifies a Google Identity Services ID token, handles new/existing/linked accounts, and issues a standard application JWT.

- **Auth**: Public
- **Request Body (`application/json`)**:
  ```json
  {
    "idToken": "<google_id_token>"
  }
  ```
  *(Also accepts `{ "credential": "<google_id_token>" }`.)*
- **Verification & Account Handling**:
  - Validates `idToken` against `process.env.GOOGLE_CLIENT_ID` via `OAuth2Client.verifyIdToken`.
  - Requires `payload.email_verified === true`.
  - Looks up by `googleId`, then by verified `email` (linking local accounts cleanly with `authProvider: "both"`), or creates a new user (`authProvider: "google"`).
- **Success Response (`200 OK` for existing/linked user, `201 Created` for new user)**:
  ```json
  {
    "success": true,
    "message": "Account created successfully with Google.",
    "isNewUser": true,
    "token": "<jwt>",
    "user": {
      "id": "665...",
      "name": "Alex Johnson",
      "email": "alex@gmail.com",
      "profilePicture": "https://lh3.googleusercontent.com/...",
      "authProvider": "google"
    }
  }
  ```
- **Error Responses**:
  - `400`: Missing token
  - `401`: Invalid, expired, or audience-mismatched ID token
  - `403`: Unverified Google email address
  - `409`: Account conflict (`googleId` mismatch) or duplicate race condition
  - `503`: `GOOGLE_CLIENT_ID` missing or placeholder on server

---

### `GET /api/auth/profile`

Returns the authenticated user's profile details and analysis count.

- **Auth**: Private (`Bearer JWT`)
- **Success Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "data": {
      "id": "665...",
      "name": "Alex Johnson",
      "email": "alex@example.com",
      "profilePicture": "",
      "authProvider": "local",
      "createdAt": "2026-12-04T10:00:00.000Z",
      "totalAnalyses": 4
    }
  }
  ```

---

### `POST /api/auth/forgot-password`

Generates a 6-digit password reset PIN (10-minute expiration) and logs it to server console.

- **Auth**: Public
- **Request Body (`application/json`)**:
  ```json
  {
    "email": "alex@example.com"
  }
  ```
- **Responses**: `200 OK`, `400` (missing email), `404` (email not found)

---

### `POST /api/auth/reset-password`

Resets a user's password using a valid unexpired PIN. Also sets `authProvider` to `"both"` if the user has a linked `googleId`.

- **Auth**: Public
- **Request Body (`application/json`)**:
  ```json
  {
    "email": "alex@example.com",
    "token": "123456",
    "newPassword": "newpassword123",
    "confirmPassword": "newpassword123"
  }
  ```
- **Responses**: `200 OK`, `400` (invalid/expired PIN, validation failure)

---

## 3. Resume Analysis Endpoints (`/api/resume`)

### `POST /api/resume/upload`

Uploads a PDF resume, extracts text, runs AI & domain keyword evaluation, saves the result to MongoDB, removes the temporary file, and returns the full report.

- **Auth**: Private (`Bearer JWT`)
- **Request Content-Type**: `multipart/form-data`
  - `resume` (File, **required**): PDF document (`application/pdf`, max 5 MB)
  - `jobDescription` (String, optional): Target role / job description text
- **Success Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Resume analyzed successfully",
    "data": {
      "id": "665...",
      "_id": "665...",
      "createdAt": "2026-12-04T12:00:00.000Z",
      "originalFilename": "Resume.pdf",
      "jobDescription": "...",
      "score": 88,
      "matchPercentage": 90,
      "summary": "...",
      "keywordsExtracted": ["React.js", "Node.js", "MongoDB"],
      "missingKeywords": ["TypeScript", "Docker"],
      "suggestions": ["..."],
      "overview": { "...": "..." },
      "contentAnalysis": { "...": "..." },
      "styleAnalysis": { "...": "..." },
      "skillsAnalysis": { "...": "..." },
      "candidateProfile": {
        "experienceLevel": "Entry-Level / Fresher",
        "primaryFocus": "...",
        "strongestSkillCombinations": ["React.js + Node.js + MongoDB"]
      },
      "jobRecommendations": [
        {
          "roleTitle": "Full Stack Developer",
          "experienceLevelFit": "Entry-Level",
          "skillMatchPercentage": 88,
          "reasoning": "...",
          "matchedEvidence": ["React.js", "Node.js", "MongoDB"],
          "missingSkills": ["TypeScript", "Docker"]
        }
      ],
      "formatAnalysis": { "...": "..." },
      "sectionFeedback": [ { "...": "..." } ]
    }
  }
  ```
- **Error Responses**:
  - `400`: Missing file, non-PDF MIME type, file > 5 MB, or unparsable/image-only PDF
  - `401`: Missing or invalid JWT
  - `500`: AI provider error or server failure

---

### `GET /api/resume/history`

Lists all resume analyses belonging to the authenticated user (sorted newest first, excluding `parsedText`).

- **Auth**: Private (`Bearer JWT`)
- **Success Response (`200 OK`)**: `{ "success": true, "data": [ ... ] }`

---

### `GET /api/resume/stats`

Returns aggregated statistics (`totalAnalyses`, `latestScore`, `averageScore`, `highestScore`) and up to 5 recent analyses for the authenticated user.

- **Auth**: Private (`Bearer JWT`)
- **Success Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "data": {
      "totalAnalyses": 5,
      "latestScore": 88,
      "averageScore": 79,
      "highestScore": 91,
      "recentAnalyses": [ ... ]
    }
  }
  ```

---

### `GET /api/resume/:id`

Retrieves a specific saved analysis report owned by the authenticated user.

- **Auth**: Private (`Bearer JWT`)
- **Responses**: `200 OK` `{ "success": true, "data": { ... } }`, `404` if not found or unauthorized

---

### `DELETE /api/resume/:id`

Deletes a specific saved analysis report owned by the authenticated user.

- **Auth**: Private (`Bearer JWT`)
- **Responses**: `200 OK` `{ "success": true, "message": "Resume analysis deleted successfully." }`, `404` if not found or unauthorized
