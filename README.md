# AI Shopping Companion — Starter Implementation (MERN + Mock AI)
This repository is a **complete starter implementation** for the project you specified. It contains a backend (Node/Express/MongoDB) and a frontend (React + Vite). The AI integration is **mocked** (deterministic summarizer) so you can run locally without API keys; switching to OpenAI or another provider is documented.

## What you get
- Backend: auth (JWT), summary creation, listing, compare endpoint (simple scoring), MongoDB models.
- Frontend: login/register, paste product text/URL, fetch summary (mock AI), list saved summaries, compare selected summaries.
- README and env examples for local run.

## Quick start (run both backend and frontend)
1. Start MongoDB (local or Atlas). For local quickstart, run: `mongod --dbpath /data/db` or use Docker.
2. Backend:
   - `cd backend`
   - `npm install`
   - copy `.env.example` -> `.env` and set `MONGO_URI` and `JWT_SECRET`
   - `npm run dev`
3. Frontend:
   - `cd frontend`
   - `npm install`
   - `npm run dev`
4. Open the frontend URL shown by Vite (usually http://localhost:5173).

## Notes
- The summarization uses a mocked AI function (`mockSummarize`) in the backend; replace with OpenAI calls in `controllers/summaryController.js`.
- See `backend/README-backend.md` and `frontend/README-frontend.md` for details.

