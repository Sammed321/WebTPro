-- Migration 001 Rollback (DOWN)
-- Reverts tables and columns added in 001_production_upgrade.sql while preserving core user & role data.

DROP TABLE IF EXISTS public.user_action_feedback;
DROP TABLE IF EXISTS public.user_skill_bookmarks;
DROP TABLE IF EXISTS public.skill_quiz_attempts;

ALTER TABLE IF EXISTS public.weekly_planner_tasks
  DROP COLUMN IF EXISTS actual_minutes,
  DROP COLUMN IF EXISTS status,
  DROP COLUMN IF EXISTS reschedule_note;

ALTER TABLE IF EXISTS public.internship_prep_items
  DROP COLUMN IF EXISTS evidence_url;

ALTER TABLE IF EXISTS public.user_projects
  DROP COLUMN IF EXISTS live_url,
  DROP COLUMN IF EXISTS readme_verified;

ALTER TABLE IF EXISTS public.projects
  DROP COLUMN IF EXISTS required_skill_ids,
  DROP COLUMN IF EXISTS optional_skill_ids;

ALTER TABLE IF EXISTS public.user_skills
  DROP COLUMN IF EXISTS evidence_url;

ALTER TABLE IF EXISTS public.users
  DROP COLUMN IF EXISTS token_version,
  DROP COLUMN IF EXISTS demo_persona;
