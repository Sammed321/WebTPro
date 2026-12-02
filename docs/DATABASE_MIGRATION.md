# Database & Persistence Guide

CareerPath AI supports two storage backends through a unified database repository (`server/db/adapter.js`):

1. **PostgreSQL / Supabase (Production & Persistent Serverless)** — activated automatically whenever `DATABASE_URL` is configured.
2. **SQLite (`node:sqlite`, Local Development & CI)** — used automatically when `DATABASE_URL` is unset.

> **Important Serverless Warning (Vercel):**  
> Without `DATABASE_URL` set, Vercel serverless functions fall back to ephemeral `/tmp/careerpath.sqlite`, which resets across cold starts. Do **not** rely on `/tmp` SQLite for production student accounts. Always provision a managed PostgreSQL database (Supabase, Neon, or Vercel Postgres) and set `DATABASE_URL` in Vercel Project Environment Variables.

---

## Required Environment Variables (Production)

```env
NODE_ENV=production
AUTH_SECRET=<minimum-32-char-random-secret>
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DB_NAME?sslmode=require
CORS_ORIGIN=https://your-production-domain.vercel.app
```

Optional integrations:
- `GOOGLE_CLIENT_ID`: Enables real Google ID token verification (`POST /api/auth/google`). Without it, only local development Google preview is active (`NODE_ENV !== 'production'`).
- `GEMINI_API_KEY` or `OPENAI_API_KEY`: Optional LLM enhancement for CareerPath Mentor explanations (deterministic DB-grounded mentor works with zero external API keys).

---

## Applying Migrations to PostgreSQL / Supabase

### Option A — Automatic Schema Bootstrapping
On startup when `DATABASE_URL` is present, `server/db/adapter.js` executes `database/schema.sql` and `database/migrations/001_production_upgrade.sql` idempotently (`CREATE TABLE IF NOT EXISTS` / `ADD COLUMN IF NOT EXISTS`) and seeds roles, skills, resources, projects, and the 3 demo personas.

### Option B — Manual SQL Execution (`psql` or Supabase SQL Editor)
1. Run `database/schema.sql` first on a fresh database.
2. On existing deployments upgrading from v1–v3, run:
   ```bash
   psql "$DATABASE_URL" -f database/migrations/001_production_upgrade.sql
   ```

### Rollback Strategy
To revert the `001` upgrade columns/tables without dropping existing user profiles, skills, roadmaps, or projects:
```bash
psql "$DATABASE_URL" -f database/migrations/001_production_upgrade.down.sql
```
Before running any rollback in production, export a database backup or snapshot first.

---

## Verification Steps
1. Hit `GET /api/health` and inspect `persistence.engine` (`postgres` vs `sqlite`) and `persistence.persistent` (`true` when PostgreSQL or non-serverless local disk; `false` if running on Vercel without `DATABASE_URL`).
2. Create an account, update a skill status, wait/re-hit `/api/assessment` or `/api/dashboard`, and confirm changes persist cleanly.
