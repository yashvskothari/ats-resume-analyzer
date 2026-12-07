# ATS-Lens – Handoff

## Done and verified (run in sandbox)
- ai-engine: 23 pytest pass (spaCy en_core_web_sm installed via `python -m spacy download`).
- backend: build OK; 25 Vitest + supertest tests pass (`npm test`): upload validation (PDF, DOCX incl. octet-stream MIME, renamed-file rejection, 10 MB), auth, per-user history privacy, save-failure fallback.
- frontend: eslint clean, build OK.
- Live flow through Node backend with real PDF and DOCX: both work.
- Browser (Playwright, 30 checks pass): dashboard, upload, analysis, results, history, settings, light/dark theme, PDF export (print CSS, rendered and inspected), sign-up/sign-in/out, server history across two browsers, delete, mobile drawer, no horizontal overflow at 390px.
- Redundant analyze buttons removed: dashboard has one "New Analysis" button; sidebar nav keeps the only other link.
- Results UI shows semantic_analysis, keyword_analysis, experience_entries, total_experience_years, additional_skills (types added first). Side-by-side resume vs JD highlighting.
- Auth: JWT + bcrypt, rate-limited auth routes, optional auth on /analyze (signed-in analyses saved server-side, `analysisId` returned; localStorage history is the signed-out/offline fallback). Sidebar placeholder replaced.
- Prisma schema + hand-written migration in backend/prisma; migration SQL applied successfully to a real PostgreSQL 16.

## NOT verified
- Prisma client path (`PrismaStore`): never executed. `binaries.prisma.sh` is blocked in the sandbox, so `prisma generate` failed. Run `npx prisma generate && npx prisma migrate deploy` with network and test. The migration SQL is hand-written; compare with `prisma migrate diff`.
- Real Sentence-Transformers backend: huggingface.co unreachable from sandbox. TF-IDF fallback unchanged; calibration in app/nlp/semantic.py untuned.
- Dockerfiles, docker-compose.yml and .github/workflows/ci.yml are written but NEVER built/run (no Docker or GitHub Actions in the sandbox). The backend image runs `prisma generate` and `prisma migrate deploy`, which are also unverified.

## Remaining
1. Build and run the Docker images / compose stack; confirm CI passes on GitHub.
2. Test Sentence-Transformers (SEMANTIC_BACKEND=transformer, all-MiniLM-L6-v2) with network access and tune calibration in app/nlp/semantic.py.
3. Run the Prisma store end to end (generate, migrate deploy, then register/analyze/list against Postgres).
4. Known issues: best/weakest aligned lists overlap for short JDs (de-duplicate); wrapped PDF bullet lines can lose their continuation in experience bullets; "AI replies" yields an "Artificial Intelligence" skill; header search box and bell are dead placeholders.

## README
README.md was updated (spaCy step, response fields, auth/history endpoints, Docker, roadmap).

## Run
Backend needs `JWT_SECRET` (see backend/.env.example). Leave DATABASE_URL empty for the non-persistent in-memory store.
ai-engine: `uvicorn main:app --reload` (:8000) · backend: `cp .env.example .env && npm i && npm run dev` (:5000) · frontend: `npm i && npm run dev` (:5173)
