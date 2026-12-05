# ResumeGrader.AI — Backend

REST API server for **ResumeGrader.AI**, built with Node.js, Express 5, and MongoDB/Mongoose. Handles email/password and Google OAuth 2.0 authentication, PDF text extraction, 8-domain keyword intelligence, multi-provider LLM evaluation, and dynamic job role recommendations.

## Stack & Key Packages

- **Express 5 & CORS**: HTTP API routing and cross-origin middleware
- **Mongoose 9**: MongoDB Atlas persistence (`User` and `Resume` collections)
- **bcryptjs & jsonwebtoken**: Password hashing and 7-day Bearer JWT sessions
- **google-auth-library**: Server-side Google OAuth 2.0 ID token verification
- **multer & pdf-parse**: PDF-only uploads (5 MB cap) and text extraction
- **@huggingface/inference** & native `fetch`: Multi-provider LLM client (Groq, Gemini, OpenRouter, OpenAI, Hugging Face)

## Local Setup

1. Install dependencies:
   ```bash
   cd backend
   npm install
   ```
2. Create `backend/.env` from `backend/.env.example`:
   ```bash
   cp .env.example .env
   ```
3. Configure `MONGODB_URI`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, and at least one AI provider key (`GROQ_API_KEY` recommended).

## Scripts

```bash
npm run dev     # Start with nodemon
npm start       # Start production server (node server.js)
npm test        # Run keyword, job recommendation & Google Auth test suites
```

## Documentation

- [Main Repository README](../README.md)
- [REST API Reference](../docs/API.md)
- [System Architecture](../docs/ARCHITECTURE.md)
