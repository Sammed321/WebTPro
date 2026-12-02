-- Migration 002: Gamification, Coding/Debugging Arena, Revision, JD Scanner, Skill Passport & Reviews (PostgreSQL UP)

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS xp_total INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS level INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS longest_streak INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS streak_freezes INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS last_freeze_used_date DATE,
  ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'UTC',
  ADD COLUMN IF NOT EXISTS passport_slug TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS passport_public BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS passport_show_projects BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS passport_show_scores BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS public.user_daily_activity_rollup (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  activity_date DATE NOT NULL,
  meaningful_minutes INTEGER NOT NULL DEFAULT 0,
  actions_count INTEGER NOT NULL DEFAULT 0,
  qualifies_for_streak BOOLEAN NOT NULL DEFAULT FALSE,
  freeze_used BOOLEAN NOT NULL DEFAULT FALSE,
  recovery_used BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, activity_date)
);

CREATE TABLE IF NOT EXISTS public.xp_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  event_key TEXT NOT NULL,
  source_type TEXT NOT NULL,
  xp_amount INTEGER NOT NULL,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, event_key)
);

CREATE TABLE IF NOT EXISTS public.user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  badge_key TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  tier TEXT NOT NULL DEFAULT 'bronze',
  xp_bonus INTEGER NOT NULL DEFAULT 0,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, badge_key)
);

CREATE TABLE IF NOT EXISTS public.daily_missions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  mission_date DATE NOT NULL,
  slot_index INTEGER NOT NULL,
  mission_key TEXT NOT NULL,
  mission_type TEXT NOT NULL,
  title TEXT NOT NULL,
  objective TEXT NOT NULL,
  target_path TEXT NOT NULL,
  related_skill_id TEXT,
  difficulty TEXT NOT NULL DEFAULT 'Easy',
  duration_minutes INTEGER NOT NULL DEFAULT 20,
  xp_reward INTEGER NOT NULL DEFAULT 30,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, mission_date, mission_key)
);

CREATE TABLE IF NOT EXISTS public.coding_problems (
  id TEXT PRIMARY KEY,
  role_id TEXT NOT NULL REFERENCES public.career_roles(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  title TEXT NOT NULL,
  statement TEXT NOT NULL,
  examples JSONB NOT NULL DEFAULT '[]'::jsonb,
  constraints JSONB NOT NULL DEFAULT '[]'::jsonb,
  starter_code JSONB NOT NULL DEFAULT '{}'::jsonb,
  visible_tests JSONB NOT NULL DEFAULT '[]'::jsonb,
  hidden_tests JSONB NOT NULL DEFAULT '[]'::jsonb,
  hints JSONB NOT NULL DEFAULT '[]'::jsonb,
  expected_output TEXT NOT NULL DEFAULT '',
  editorial TEXT NOT NULL DEFAULT '',
  related_skill_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  milestone_key TEXT NOT NULL DEFAULT 'phase-2-core'
);

CREATE TABLE IF NOT EXISTS public.coding_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  problem_id TEXT NOT NULL REFERENCES public.coding_problems(id) ON DELETE CASCADE,
  language TEXT NOT NULL,
  code TEXT NOT NULL,
  execution_status TEXT NOT NULL,
  passed_tests INTEGER NOT NULL DEFAULT 0,
  total_tests INTEGER NOT NULL DEFAULT 0,
  failed_case_summary TEXT NOT NULL DEFAULT '',
  time_taken_seconds INTEGER NOT NULL DEFAULT 0,
  attempt_number INTEGER NOT NULL DEFAULT 1,
  sandbox_provider TEXT NOT NULL DEFAULT 'pending-sandbox-config',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.debugging_problems (
  id TEXT PRIMARY KEY,
  role_id TEXT NOT NULL REFERENCES public.career_roles(id) ON DELETE CASCADE,
  language TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  title TEXT NOT NULL,
  buggy_code TEXT NOT NULL,
  broken_behavior TEXT NOT NULL,
  hints JSONB NOT NULL DEFAULT '[]'::jsonb,
  cause_keywords JSONB NOT NULL DEFAULT '[]'::jsonb,
  expected_fix_patterns JSONB NOT NULL DEFAULT '[]'::jsonb,
  reference_explanation TEXT NOT NULL,
  reference_patch TEXT NOT NULL,
  related_skill_ids JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS public.debugging_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  problem_id TEXT NOT NULL REFERENCES public.debugging_problems(id) ON DELETE CASCADE,
  submitted_code TEXT NOT NULL,
  explanation_text TEXT NOT NULL,
  code_correct BOOLEAN NOT NULL DEFAULT FALSE,
  explanation_score INTEGER NOT NULL DEFAULT 0,
  feedback TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.revision_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL,
  item_key TEXT NOT NULL,
  skill_id TEXT,
  prompt TEXT NOT NULL,
  answer_key TEXT NOT NULL,
  hint TEXT NOT NULL DEFAULT '',
  interval_days INTEGER NOT NULL DEFAULT 1,
  ease_factor NUMERIC(4,2) NOT NULL DEFAULT 2.50,
  repetitions INTEGER NOT NULL DEFAULT 0,
  last_accuracy INTEGER NOT NULL DEFAULT 0,
  next_review_date DATE NOT NULL,
  last_reviewed_at TIMESTAMPTZ,
  UNIQUE (user_id, item_key)
);

CREATE TABLE IF NOT EXISTS public.revision_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  revision_item_id UUID NOT NULL REFERENCES public.revision_items(id) ON DELETE CASCADE,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  confidence_rating INTEGER NOT NULL DEFAULT 3,
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.jd_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  job_title TEXT NOT NULL,
  raw_description TEXT NOT NULL,
  extracted_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  fit_percent INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.project_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  project_id TEXT,
  title TEXT NOT NULL,
  repo_url TEXT NOT NULL,
  live_url TEXT NOT NULL DEFAULT '',
  screenshot_url TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  rubric_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  overall_rubric_score INTEGER NOT NULL DEFAULT 0,
  inspection_status TEXT NOT NULL DEFAULT 'rubric_self_check',
  feedback_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  improvement_tasks JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.mock_interview_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role_id TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'standard',
  duration_minutes INTEGER NOT NULL DEFAULT 20,
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  feedback_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  weak_topics JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_daily_rollup_user_date ON public.user_daily_activity_rollup(user_id, activity_date);
CREATE INDEX IF NOT EXISTS idx_xp_ledger_user ON public.xp_ledger(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_daily_missions_user_date ON public.daily_missions(user_id, mission_date);
CREATE INDEX IF NOT EXISTS idx_coding_subs_user_prob ON public.coding_submissions(user_id, problem_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_revision_items_user_due ON public.revision_items(user_id, next_review_date);
CREATE INDEX IF NOT EXISTS idx_jd_analyses_user ON public.jd_analyses(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_project_reviews_user ON public.project_reviews(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mock_interviews_user ON public.mock_interview_sessions(user_id, created_at DESC);
