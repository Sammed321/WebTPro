# CareerPath AI (WebTPro) — Technical Codebase Audit Report (Phase 1)

This audit reflects direct inspection of the CareerPath AI backend (`server/`), SQL schemas (`database/`), and frontend (`src/`). Every finding below cites observed files, line behavior, reproduction steps, and expected production behavior.

---

## 1. Confirmed Logical Errors

1. **Readiness Score Ignores Evidence Verification Tiers (`server/services/readinessEngine.js:32-55`)**
   - **Problem:** `computeReadiness()` computes `weightedSum += weight * PROFICIENCY_WEIGHTS[status]` exclusively from self-reported `status` (`Proficient = 1.0`, `Familiar = 0.65`, `Currently Learning = 0.35`). `assessment_verified` and `project_demonstrated` are counted for display, not weighted or separated in readiness scoring.
   - **Repro:** A student marks all 14 skills `'Proficient'` in `PUT /api/assessment/bulk` with 0 quizzes passed and 0 projects built → `overallScore` is `100%` ("Strongly Prepared").
   - **Expected:** Readiness separates **Self-Assessed Progress**, **Evidence-Verified Readiness**, and **Evidence Coverage %** (or applies explicit confidence multipliers/caps to unverified self-reports) and explains top drivers and gaps transparently.

2. **Project Matching Relies on Exact Technology Name String Comparison (`server/services/recommendationEngine.js:750-775`)**
   - **Problem:** `scoreProjectsForUser()` builds `skillStatusByName` from `skillsByRole` and performs exact `.toLowerCase()` equality against `proj.technologies`. Any mismatch in naming (`'HTML'` vs `'HTML5'`, `'Authentication'` vs `'JWT'`, `'FastAPI'` vs `'Model Serving'`) marks known skills as missing, and prerequisite/difficulty/evidence tiers are ignored.
   - **Repro:** A `fullstack-web-developer` user marks `fs-auth` Proficient (`JWT Authentication & Sessions`), while a project lists `'JWT'` or `'Auth'` → matched score is `0` for that item.
   - **Expected:** Explicit project-to-skill mapping (`requiredSkillIds`, `optionalSkillIds`), prerequisite/experience difficulty gating, and awareness of verified skill evidence.

3. **Weekly Planner Auto-Generate Wipes All User Progress & Tasks (`server/routes/planner.js:96`)**
   - **Problem:** `generateBalancedWeeklyTasks()` executes `DELETE FROM weekly_planner_tasks WHERE user_id = ?`, erasing all completed tasks, custom tasks, and incomplete carry-overs. No actual time spent (`actual_minutes`) or completion-rate adaptation exists.
   - **Repro:** User completes 3 tasks and adds 1 custom task on `WeeklyPlannerPage`, clicks "Auto-Generate Week Plan" → all completed checkmarks and custom tasks disappear.
   - **Expected:** Preserve custom/completed or missed tasks, avoid overloading individual days, support rescheduling and `planned` vs `actual_minutes`.

4. **Hardcoded Internship Divisor (`server/routes/dashboard.js:84`)**
   - **Problem:** `const prepPercent = Math.min(100, Math.round((prepCompletedCount / 28) * 100));` hardcodes `28` instead of importing the true total item count from `INTERNSHIP_SECTIONS`.
   - **Repro:** Adding or modifying an item in `server/routes/internship.js:INTERNSHIP_SECTIONS` immediately causes Dashboard prep % to diverge from `InternshipCenterPage`.
   - **Expected:** Shared helper calculating total checklist items dynamically from a single source of truth.

5. **Skill Manual Evidence Endpoint Allows Bypassing Assessment (`server/routes/skills.js:219`)**
   - **Problem:** `PUT /api/skills/:skillId/evidence` accepts arbitrary `status: 'Proficient'` even if `quizScore === null` and `practicalDone === false`.
   - **Repro:** `PUT /api/skills/fs-react/evidence` with `{ "status": "Proficient" }` sets Proficient without any quiz or project evidence.
   - **Expected:** Keep self-reported `status` explicitly tagged as `validationTier = 'self_reported'`, never auto-promote to `project_demonstrated` from quiz alone, and expose validation requirements clearly.

---

## 2. Potential Logical Errors Requiring Verification

1. **Implicit Category Prerequisites Across Non-Web Roles (`server/services/recommendationEngine.js:12-101`)**
   - **Risk:** `SKILL_PREREQUISITES` explicitly lists ~55 edges across roles, leaving skills not in the map without prerequisite ordering other than `sequenceOrder`. Advanced skills outside explicit edges can surface before foundational ones if `importanceWeight` is high.
   - **Expected:** Combine explicit DAG edges with level-based fallback gating (`Beginner` before `Intermediate`/`Advanced` in same category when prerequisites aren't `Familiar`/`Proficient`).

2. **Roadmap Sync Inside Non-Transactional Loop (`server/services/recommendationEngine.js:647-729`)**
   - **Risk:** `buildAndSyncRoadmap` runs per-milestone upserts sequentially outside an explicit `BEGIN`/`COMMIT` transaction and only preserves `status` cleanly without recomputing skill coverage progress deltas cleanly if role switches.

---

## 3. Database Inconsistencies

1. **`database/schema.sql` Out of Sync With SQLite Runtime (`server/db/sqlite.js` vs `database/schema.sql`)**
   - `server/db/sqlite.js` includes `weekly_planner_tasks`, while `database/schema.sql` omits `weekly_planner_tasks`, quiz attempt history (`skill_quiz_attempts`), DB skill bookmarks (`user_skill_bookmarks`), token revocation/versioning (`token_version`), and planner `actual_minutes`.
2. **Ephemeral `/tmp` Persistence on Vercel (`server/db/sqlite.js:7-9`)**
   - In serverless Vercel functions (`process.env.VERCEL`), SQLite runs in `/tmp/careerpath.sqlite` which resets on cold starts unless backed by PostgreSQL (`DATABASE_URL`).
3. **Frontend/DB Split for Skill Bookmarks (`src/pages/SkillLibraryPage.tsx:21-27`)**
   - Skill bookmarks live only in `localStorage` (`careerpath_skill_bookmarks`), while resource bookmarks use SQL (`user_resource_bookmarks`). Switching browsers/devices loses skill bookmarks.

---

## 4. Security Vulnerabilities

1. **Hardcoded JWT Signing Secret Fallback (`server/middleware/auth.js:4`)**
   - `const AUTH_SECRET = process.env.AUTH_SECRET || 'careerpath-ai-local-dev-secret-change-in-prod';` silently signs/accepts tokens with a public hardcoded string in production if `AUTH_SECRET` env var is missing.
2. **Password Reset Code Returned in HTTP Response (`server/routes/auth.js:286-290`)**
   - `POST /api/auth/forgot-password` returns `sandboxResetCode: resetCode` in the JSON body unconditionally regardless of `NODE_ENV` or `VERCEL`. Anyone calling `/forgot-password` for a victim's email receives the reset code directly!
3. **Unrestricted CORS (`server/index.js:23`)**
   - `app.use(cors());` allows cross-origin credentialed/API calls from any domain without origin validation in production.
4. **No Rate Limiting on Sensitive Endpoints (`server/index.js`, `server/routes/auth.js`)**
   - `/api/auth/login`, `/api/auth/signup`, `/api/auth/forgot-password`, and `/api/auth/reset-password` have no brute-force throttling.
5. **No Token Revocation / Session Invalidation on Password Reset**
   - Existing 7-day JWTs remain valid even after password reset because there is no `token_version` or revocation check.
6. **Synthetic Serverless User Recreation Risk (`server/middleware/auth.js:55-68`)**
   - Recreating deleted or invalidated users purely from JWT claims would bypass account deletion once backed by persistent Postgres.

---

## 5. API Validation & Account Lifecycle Problems

1. Missing `GET /api/auth/export` (user data portability) and `DELETE /api/auth/account` (safe cascading deletion).
2. Missing `POST /api/auth/logout-all` (bump `token_version`).
3. External URL fields (`repoUrl`, evidence URLs) only validate `http(s)` on project updates; internship evidence & skill evidence links also need strict `http(s)` schema validation against `javascript:`/`data:` injection.
4. No rate limiting or password-reset expiration cleanup.

---

## 6. UI/UX & Guidance Problems

1. **Readiness Score Opacity:** Students see a percentage without seeing *why* it changed ("Your score is affected by...", "Your biggest gap is...").
2. **Quiz Quality & Replayability:** Skills currently expose 3 static questions with no bank variation, no difficulty tags, and no past attempt history shown to students.
3. **Curriculum Transparency:** Only 6 skills (`html`, `css`, `javascript`, `react`, `sql`, `git`) had bespoke deep lessons in `skillLibraryData.js`, while the rest used a generic role template without distinguishing full lessons vs structured study guides.
4. **No Explainable Mentor Q&A Workspace:** Students cannot ask direct mentor questions like *"Why am I not internship ready?"* or *"Which project should I build next?"* and get grounded answers referencing their live database state.

---

## 7. Missing Production Integrations

1. Runtime PostgreSQL/Supabase connection layer (`DATABASE_URL`) so Vercel serverless functions persist data durably across cold starts.
2. Versioned SQL migrations + rollback documentation (`database/migrations/` + `docs/DATABASE_MIGRATION.md`).
3. Optional real Google OAuth ID-token verification when `GOOGLE_CLIENT_ID` is configured (keeping demo preview cleanly separated and disabled/labeled appropriately).
4. Optional email webhook/SMTP hook for password reset (never leaking reset codes in production responses).

---

## 8. Performance Bottlenecks

1. `GET /api/dashboard` and `buildAndSyncRoadmap` execute repeated sequential queries/upserts per request rather than batching/transactions.
2. Missing composite indexes on `(user_id, action_type, activity_date)` and quiz attempts `(user_id, skill_id, created_at)` in SQLite & Postgres schemas.

---

## 9. Existing Features Working Correctly

1. Role catalog (`12` career roles, role comparison `GET /api/roles/compare`).
2. `140` seeded role skills, `41` curated resources, `36` projects (`seed.js`).
3. Zod request body validation (`validateBody`) and `scryptSync` password hashing (`hashPassword`/`verifyPassword`).
4. Resource search, filtering, and DB-backed bookmarking (`user_resource_bookmarks`).
5. Clean KRUU yellow/cream UI shell, responsive navigation, onboarding wizard, and core CRUD routes.
6. Passing baseline smoke test (`server/tests/smoke.js`) and Vite TypeScript build (`npm run build`).

---

## 10. Prioritized Remediation Plan

| Priority | Phase | Scope | Target Files |
|---|---|---|---|
| **P0** | Phase 3 | Auth secret guard, remove prod reset-code leak, rate limiters, CORS, token versioning, account export/delete | `server/middleware/auth.js`, `server/middleware/rateLimit.js`, `server/routes/auth.js`, `server/index.js` |
| **P0** | Phase 2 | Dual SQLite/PostgreSQL repository adapter (`DATABASE_URL`), updated `schema.sql`, migrations & rollback guide | `server/db/`, `database/schema.sql`, `database/migrations/`, `docs/DATABASE_MIGRATION.md` |
| **P1** | Phase 4–6 | Evidence-weighted Readiness + explanations, complete Prerequisite DAG + Next-Best-Action history, Project ID/skill-based matcher | `server/services/readinessEngine.js`, `server/services/recommendationEngine.js`, `server/db/seedResourcesProjects.js` |
| **P1** | Phase 7–11 | Expanded question banks & core lessons, attempt history, DB skill bookmarks, internship verification + JD comparator, adaptive weekly planner, explainable Mentor route & page | `server/db/skillLibraryData.js`, `server/routes/skills.js`, `server/routes/internship.js`, `server/routes/planner.js`, `server/routes/mentor.js`, `src/pages/` |
| **P1** | Phase 12–14 | Resettable 3-persona Demo Mode, UI polish, unit + comprehensive API + browser E2E verification | `server/tests/`, `src/pages/` |
