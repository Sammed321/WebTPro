-- Migration 001: Production Readiness & Persistence Upgrade (Idempotent PostgreSQL UP)
-- Safe to run multiple times against an existing CareerPath AI PostgreSQL database.

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS demo_persona TEXT;

CREATE TABLE IF NOT EXISTS public.password_resets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reset_code TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.user_skills
  ADD COLUMN IF NOT EXISTS evidence_url TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS public.skill_quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  score_percent INTEGER NOT NULL CHECK (score_percent >= 0 AND score_percent <= 100),
  correct_count INTEGER NOT NULL CHECK (correct_count >= 0),
  total_questions INTEGER NOT NULL CHECK (total_questions >= 1),
  passed BOOLEAN NOT NULL DEFAULT FALSE,
  question_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_skill_bookmarks (
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, skill_id)
);

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS required_skill_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS optional_skill_ids JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.user_projects
  ADD COLUMN IF NOT EXISTS live_url TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS readme_verified BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.internship_prep_items
  ADD COLUMN IF NOT EXISTS evidence_url TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS public.weekly_planner_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  day_of_week TEXT NOT NULL CHECK (day_of_week IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday')),
  title TEXT NOT NULL,
  skill_name TEXT NOT NULL DEFAULT '',
  duration_minutes INTEGER NOT NULL DEFAULT 45 CHECK (duration_minutes >= 10 AND duration_minutes <= 300),
  actual_minutes INTEGER NOT NULL DEFAULT 0 CHECK (actual_minutes >= 0 AND actual_minutes <= 600),
  deadline TEXT NOT NULL DEFAULT '',
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'completed', 'missed', 'rescheduled')),
  reschedule_note TEXT NOT NULL DEFAULT '',
  task_type TEXT NOT NULL DEFAULT 'study' CHECK (task_type IN ('study', 'practice', 'project', 'review')),
  sequence_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.weekly_planner_tasks
  ADD COLUMN IF NOT EXISTS actual_minutes INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'planned',
  ADD COLUMN IF NOT EXISTS reschedule_note TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS public.user_action_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  action_key TEXT NOT NULL,
  action_type TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('started', 'completed', 'dismissed', 'helpful', 'not_relevant')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_skill ON public.skill_quiz_attempts(user_id, skill_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_planner_user_day ON public.weekly_planner_tasks(user_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_action_feedback_user ON public.user_action_feedback(user_id, created_at DESC);
