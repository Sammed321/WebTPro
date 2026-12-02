# CareerPath AI (WebTPro) — Complete Architecture & AI Continuation Handoff

Use this document to onboard another engineer or AI assistant onto **CareerPath AI (`d:/WebTPro`)** with zero guesswork.

---

## 1. Project Identity & Tech Stack
- **Application:** CareerPath AI — Interactive Career Roadmap, Skill-Gap Explorer & Evidence-Driven Student Mentor.
- **Runtime / Package Type:** Node.js `22.x` (`"type": "module"`), Express `4.21.2`, Zod `3.24.1`, `pg` (PostgreSQL), `node:sqlite` (SQLite built-in).
- **Frontend:** React `18.3.1`, TypeScript `5.7.2`, Vite `6.0.6`, Tailwind CSS `3.4.17`, React Router `7.1.1`, React Hook Form, Recharts, Framer Motion, Lucide Icons, Sonner.
- **Deployment Target:** Vercel (`vercel.json` rewrites `/api/(.*)` -> `/api/index.js` and `/(.*)` -> `/index.html`, build output `dist/`). In standalone Node (`!process.env.VERCEL`), `server/index.js` serves both `/api/*` and static `dist/`.

---

## 2. Directory & Module Architecture

### Entrypoints & Config
- [package.json](file:///d:/WebTPro/package.json) — Scripts: `dev` (API + Vite), `build` (`tsc -b && vite build`), `start`, `test:unit`, `test:api`.
- [vercel.json](file:///d:/WebTPro/vercel.json) — Vercel SPA + API rewrite rules.
- [api/index.js](file:///d:/WebTPro/api/index.js) — Serverless Vercel entrypoint re-exporting `app` from [server/index.js](file:///d:/WebTPro/server/index.js).
- [server/index.js](file:///d:/WebTPro/server/index.js) — Express app factory, dynamic `CORS_ORIGIN` enforcement, lazy idempotent `ensureInitialized()` middleware for cold starts, route mounting (`/api/*`), static `dist/` fallback, and error handler.

### Persistence Layer (Dual SQLite + PostgreSQL/Supabase)
- [server/db/adapter.js](file:///d:/WebTPro/server/db/adapter.js) — Unified async DB interface (`db.get`, `db.all`, `db.run`, `db.transaction`, `db.bool`, `getPersistenceInfo`, `initDatabaseSchema`, `hashPassword`, `verifyPassword`, `safeJsonParse`). Switches automatically between PostgreSQL (`DATABASE_URL` present) and SQLite (`node:sqlite` fallback).
- [server/db/sqlite.js](file:///d:/WebTPro/server/db/sqlite.js) — SQLite (`:memory:`, `SQLITE_PATH`, local `server/data/careerpath.sqlite`, or Vercel `/tmp/careerpath.sqlite` fallback) DDL + safe `ALTER TABLE` column migrations.
- [server/db/postgres.js](file:///d:/WebTPro/server/db/postgres.js) — `pg.Pool` wrapper translating `?` parameters outside string literals to `$1, $2, ...`, normalizing `Date` fields to ISO strings, and running idempotent SQL schema bootstrapping.
- [database/schema.sql](file:///d:/WebTPro/database/schema.sql) & [database/migrations/001_production_upgrade.sql](file:///d:/WebTPro/database/migrations/001_production_upgrade.sql) (+ `.down.sql`) — PostgreSQL/Supabase tables, foreign keys, composite indexes, and RLS policies.
- [docs/DATABASE_MIGRATION.md](file:///d:/WebTPro/docs/DATABASE_MIGRATION.md) — Production migration, rollback, and Vercel env instructions.

### Seeded Reference Data & Demo Personas
- [server/db/seedRoles.js](file:///d:/WebTPro/server/db/seedRoles.js) — 12 career roles + 140 skills (`importanceWeight` 1–3, `proficiencyLevel`, `sequenceOrder`).
- [server/db/careerGuidesData.js](file:///d:/WebTPro/server/db/careerGuidesData.js) — Deep role guides & FAQs.
- [server/db/seedResourcesProjects.js](file:///d:/WebTPro/server/db/seedResourcesProjects.js) — 41 learning resources + 36 projects with resolved `requiredSkillIds` and `optionalSkillIds`.
- [server/db/skillLibraryData.js](file:///d:/WebTPro/server/db/skillLibraryData.js) & [server/db/expandedCurriculum.js](file:///d:/WebTPro/server/db/expandedCurriculum.js) — Deep `full_lesson` modules + difficulty-tagged scenario question banks (`Beginner | Intermediate | Scenario`, shuffled bank retrieval) and transparent `structured_guide` fallbacks.
- [server/db/seed.js](file:///d:/WebTPro/server/db/seed.js) — Transactional idempotent catalog seeding + `DEMO_PERSONAS` (`beginner`, `intermediate`, `advanced`) and `seedDemoPersona(persona, { reset })`.

### Middleware
- [server/middleware/auth.js](file:///d:/WebTPro/server/middleware/auth.js) — HMAC-SHA256 JWT (`signAuthToken`, `verifyAuthToken`), `getAuthSecret` (fail-closed in `NODE_ENV=production` or `VERCEL` unless >= 16 char non-placeholder `AUTH_SECRET`), `token_version` revocation enforcement (`requireAuth`, `optionalAuth`), `isSafeHttpUrl` XSS URL validator, `logUserActivity`.
- [server/middleware/rateLimit.js](file:///d:/WebTPro/server/middleware/rateLimit.js) — Sliding-window IP limiter (`429`) on sensitive auth endpoints (`/login`, `/signup`, `/forgot-password`, `/reset-password`).
- [server/middleware/asyncHandler.js](file:///d:/WebTPro/server/middleware/asyncHandler.js) — Promise wrapper forwarding async route errors cleanly in Express 4.
- [server/middleware/validate.js](file:///d:/WebTPro/server/middleware/validate.js) — Zod request body validator populating `req.validatedBody`.

### Deterministic Domain & Recommendation Engines
- [server/services/readinessEngine.js](file:///d:/WebTPro/server/services/readinessEngine.js) — Evidence-weighted readiness computation:
  - `overallScore`: uses `PROFICIENCY_WEIGHTS` (`Not Started: 0`, `Currently Learning: 0.35`, `Familiar: 0.65`, `Proficient: 1.0`) multiplied by `EVIDENCE_MULTIPLIERS` (`self_reported: 0.65`, `assessment_verified: 0.85`, `project_demonstrated: 1.00`). Self-reporting alone caps at `65%`.
  - Returns `selfAssessedScore`, `evidenceCoveragePercent`, `topDrivers`, `biggestGap`, `criticalMissingSkills`, and plain-English `explanations`.
- [server/services/recommendationEngine.js](file:///d:/WebTPro/server/services/recommendationEngine.js) —
  - `SKILL_PREREQUISITES` + implicit same-category `Beginner -> Intermediate -> Advanced` gating (`getUnmetPrerequisites`).
  - `computeNextBestAction` (8-step decision hierarchy factoring onboarding state, zero-skill baseline, unlocked fundamentals, self-reported verification gaps, projects, internship prep, and `user_action_feedback` history).
  - `buildAndSyncRoadmap` (transactional 5-phase milestone upsert and unlock calculation).
  - `scoreProjectsForUser` (70% `requiredSkillIds`, 15% `optionalSkillIds`, 15% experience/difficulty fit, verified tier awareness, `readinessFitLabel`).

### Backend API Routes (`/api/*`)
- `/api/health` (`server/index.js`) — Service status + active DB `persistence` diagnostics.
- `/api/auth` ([auth.js](file:///d:/WebTPro/server/routes/auth.js)) — `POST /signup`, `POST /login`, `POST /demo`, `POST /demo/reset`, `POST /google`, `POST /google-demo` (disabled in prod), `POST /forgot-password` (never leaks reset code in prod), `POST /reset-password` (increments `token_version`), `POST /logout-all`, `GET /export`, `DELETE /account`, `GET /me`, `PATCH /profile`, `PATCH /onboarding`, `PATCH /mode`.
- `/api/roles` ([roles.js](file:///d:/WebTPro/server/routes/roles.js)) — `GET /`, `GET /compare`, `GET /:id`.
- `/api/assessment` ([assessment.js](file:///d:/WebTPro/server/routes/assessment.js)) — `GET /`, `PUT /skill`, `PUT /bulk`.
- `/api/skills` ([skills.js](file:///d:/WebTPro/server/routes/skills.js)) — `GET /`, `POST /:skillId/bookmark`, `GET /:skillId` (`?shuffle=1`), `POST /:skillId/verify-quiz`, `PUT /:skillId/evidence`.
- `/api/roadmap` ([roadmap.js](file:///d:/WebTPro/server/routes/roadmap.js)) — `GET /`, `PATCH /milestones/:milestoneId`, `PATCH /hours`.
- `/api/projects` ([projects.js](file:///d:/WebTPro/server/routes/projects.js)) — `GET /` (`?scope=all`), `PUT /:projectId/status`.
- `/api/resources` ([resources.js](file:///d:/WebTPro/server/routes/resources.js)) — `GET /`, `POST /:resourceId/bookmark`.
- `/api/planner` ([planner.js](file:///d:/WebTPro/server/routes/planner.js)) — `GET /`, `POST /auto-generate` (`mode: 'rebalance' | 'fresh'`), `POST /tasks`, `PATCH /tasks/:taskId`, `DELETE /tasks/:taskId`.
- `/api/internship` ([internship.js](file:///d:/WebTPro/server/routes/internship.js)) — `GET /`, `PUT /item`, `POST /compare-jd`.
- `/api/dashboard` ([dashboard.js](file:///d:/WebTPro/server/routes/dashboard.js)) — `GET /`, `POST /action-feedback`.
- `/api/mentor` ([mentor.js](file:///d:/WebTPro/server/routes/mentor.js)) — `GET /context`, `POST /ask` (deterministic DB-grounded mentor Q&A).

### Frontend Architecture (`src/`)
- **State & API:** [src/types/index.ts](file:///d:/WebTPro/src/types/index.ts), [src/lib/api.ts](file:///d:/WebTPro/src/lib/api.ts), [src/context/AuthContext.tsx](file:///d:/WebTPro/src/context/AuthContext.tsx), [src/context/ThemeContext.tsx](file:///d:/WebTPro/src/context/ThemeContext.tsx).
- **Layout & UI Primitives:** [src/App.tsx](file:///d:/WebTPro/src/App.tsx), [src/components/layout/AppShell.tsx](file:///d:/WebTPro/src/components/layout/AppShell.tsx) (responsive sidebar, mobile bottom nav, Demo Mode 3-persona switcher + reset bar), [src/components/ui/Primitives.tsx](file:///d:/WebTPro/src/components/ui/Primitives.tsx).
- **Theme Tokens (`tailwind.config.js`):** Uses CSS variables via semantic Tailwind classes `bg-canvas`, `bg-surface`, `bg-elevated`, `border-borderc`, `text-primary`, `text-secondary`, `text-muted`, plus KRUU brand accents `#F9D83D` (primary yellow), `#FFF3A6`, `#FFFBEA`, `#7766D8`, `#39B8A5`, `#16A34A`.
- **Pages (`src/pages/`):** `LandingPage`, `AuthPage`, `OnboardingPage`, `DashboardPage`, `JourneyPage`, `RolesExplorerPage`, `RoleDetailPage`, `SkillAssessmentPage`, `SkillLibraryPage`, `SkillDetailPage`, `RoadmapPage`, `WeeklyPlannerPage`, `ProjectsPage`, `ResourcesPage`, `InternshipCenterPage`, `MentorPage`, `ProfilePage`, `SettingsPage`, `HelpCenterPage`.

---

## 4. Database Schema Overview (17 Tables)
`users`, `password_resets`, `career_roles`, `skills`, `user_skills`, `skill_quiz_attempts`, `user_skill_bookmarks`, `roadmaps`, `milestones`, `resources`, `projects`, `user_projects`, `user_resource_bookmarks`, `internship_prep_items`, `user_activity`, `weekly_planner_tasks`, `user_action_feedback`.

---

## 5. Conventions & Guardrails for Future AI Changes
1. **Express 4 Async Handling:** Always wrap async routes in `asyncHandler(...)` from [asyncHandler.js](file:///d:/WebTPro/server/middleware/asyncHandler.js).
2. **Cross-Dialect SQL (`SQLite` + `PostgreSQL`):**
   - Never call raw synchronous `sqlite.prepare(...)` in routes — always `await db.get/all/run/transaction(...)` from [adapter.js](file:///d:/WebTPro/server/db/adapter.js).
   - Pass all booleans through `db.bool(val)` (or `tx.bool(val)` inside transactions) rather than hardcoding `= 1` or `= 0` in SQL.
   - Use `CURRENT_TIMESTAMP` instead of `datetime('now')`, and compute date offsets in JS ISO `YYYY-MM-DD` strings passed as `?` parameters instead of SQLite `date('now', '-6 days')`.
3. **Authentication & URLs:** Scope every user query/mutation to `req.user.id`. Validate external URLs with `isSafeHttpUrl`. Never bypass `token_version` or production `AUTH_SECRET` checks.
4. **Verification Commands:**
   - Typecheck + production bundle: `npm run build`
   - Unit + security + endpoint sweep (`:memory:` SQLite): `npm run test:unit`
   - Full integration acceptance script against running API: `npm run test:api` (configured via `API_BASE`)
