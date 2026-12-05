# ResumeGrader.AI — Frontend

Single-page web application for **ResumeGrader.AI**, built with React 19, Vite 8, React Router 7, Axios, Lucide Icons, and jsPDF.

## Stack & Key Packages

- **React 19 & Vite 8**: Component architecture and production bundling
- **react-router-dom 7**: Public and JWT-protected client routes
- **axios**: HTTP client with Bearer JWT request interceptor (`src/apis/api.js`)
- **jspdf**: Client-side multi-page executive PDF report generator (`src/services/pdfExportService.js`)
- **Google Identity Services SDK**: Loaded in `index.html` and wrapped in `src/components/GoogleAuthButton.jsx`

## Local Setup

1. Install dependencies:
   ```bash
   cd frontend
   npm install
   ```
2. Create `frontend/.env.local` from `frontend/.env.example`:
   ```bash
   cp .env.example .env.local
   ```
3. Set `VITE_GOOGLE_CLIENT_ID` to your Google OAuth 2.0 Web Client ID.
   *(Leave `VITE_API_URL` unset or set to `http://localhost:5000/api` for local dev; production builds automatically target `https://ai-powered-resume-grader.onrender.com/api` when `VITE_API_URL` is omitted.)*

## Scripts

```bash
npm run dev      # Start Vite dev server (http://localhost:5173)
npm run build    # Build optimized production bundle into dist/
npm run lint     # Run ESLint across the frontend
npm run preview  # Preview production dist/ locally
```

## Documentation

- [Main Repository README](../README.md)
- [System Architecture](../docs/ARCHITECTURE.md)
