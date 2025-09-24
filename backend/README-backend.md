# Backend — AI Shopping Companion

## Setup
1. `cd backend`
2. `npm install`
3. Copy `.env.example` to `.env` and set `MONGO_URI` and `JWT_SECRET`.
4. `npm run dev`

## Where to replace AI
- File: `controllers/summaryController.js`
- Function: `mockSummarize(text)` — replace with your OpenAI or HuggingFace call and return the same structure.

## Notes
- Simple sanitization with `sanitize-html` is used.
- JWT auth middleware is at `utils/authMiddleware.js`.
