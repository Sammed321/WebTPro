-- CareerPath AI – PostgreSQL / Supabase Production Schema
-- Includes all core entities, foreign keys, indexes, and Row Level Security (RLS) policies.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users (linked to auth.users when deployed with Supabase Auth)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  auth_provider TEXT NOT NULL DEFAULT 'email',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  college TEXT NOT NULL DEFAULT '',
  academic_year TEXT NOT NULL DEFAULT '1st Year',
  graduation_year TEXT NOT NULL DEFAULT '2028',
  department TEXT NOT NULL DEFAULT '',
  preferred_domain TEXT NOT NULL DEFAULT '',
  experience_level TEXT NOT NULL DEFAULT 'Complete beginner',
  interests JSONB NOT NULL DEFAULT '[]'::jsonb,
  career_goal TEXT NOT NULL DEFAULT 'Get my first internship',
  learning_mode TEXT NOT NULL DEFAULT 'guided' CHECK (learning_mode IN ('guided', 'advanced')),
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  weekly_hours INTEGER NOT NULL DEFAULT 10 CHECK (weekly_hours >= 1 AND weekly_hours <= 60),
  active_role_id TEXT,
  streak_count INTEGER NOT NULL DEFAULT 0,
  last_active_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Career_Roles
CREATE TABLE IF NOT EXISTS public.career_roles (
  id TEXT PRIMARY KEY,
  role_name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('Beginner-Friendly', 'Intermediate', 'Advanced')),
  estimated_duration TEXT NOT NULL,
  estimated_hours INTEGER NOT NULL DEFAULT 180,
  internship_responsibilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  suggested_beginner_projects JSONB NOT NULL DEFAULT '[]'::jsonb,
  career_opportunities JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Skills
CREATE TABLE IF NOT EXISTS public.skills (
  id TEXT PRIMARY KEY,
  role_id TEXT NOT NULL REFERENCES public.career_roles(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  importance_level TEXT NOT NULL CHECK (importance_level IN ('Essential', 'Important', 'Optional')),
  importance_weight INTEGER NOT NULL CHECK (importance_weight IN (1, 2, 3)),
  proficiency_level TEXT NOT NULL CHECK (proficiency_level IN ('Beginner', 'Intermediate', 'Advanced')),
  estimated_hours INTEGER NOT NULL DEFAULT 10,
  resource_url TEXT NOT NULL,
  resource_label TEXT NOT NULL DEFAULT 'Official Documentation',
  sequence_order INTEGER NOT NULL DEFAULT 1
);

-- 4. User_Skills
CREATE TABLE IF NOT EXISTS public.user_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'Not Started'
    CHECK (status IN ('Not Started', 'Currently Learning', 'Familiar', 'Proficient')),
  validation_tier TEXT NOT NULL DEFAULT 'self_reported'
    CHECK (validation_tier IN ('self_reported', 'assessment_verified', 'project_demonstrated')),
  quiz_score INTEGER,
  practical_done BOOLEAN NOT NULL DEFAULT FALSE,
  mini_project_done BOOLEAN NOT NULL DEFAULT FALSE,
  evidence_note TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, skill_id)
);

-- 5. Roadmaps
CREATE TABLE IF NOT EXISTS public.roadmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role_id TEXT NOT NULL REFERENCES public.career_roles(id) ON DELETE CASCADE,
  completion_percentage NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  weekly_hours INTEGER NOT NULL DEFAULT 10,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role_id)
);

-- 6. Milestones
CREATE TABLE IF NOT EXISTS public.milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id UUID NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE,
  milestone_key TEXT NOT NULL,
  phase TEXT NOT NULL CHECK (phase IN (
    'Phase 1: Foundation',
    'Phase 2: Core Technical Skills',
    'Phase 3: Advanced Skills',
    'Phase 4: Practical Projects',
    'Phase 5: Internship Preparation'
  )),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  duration TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  checklist_state JSONB NOT NULL DEFAULT '[]'::jsonb,
  sequence INTEGER NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (roadmap_id, milestone_key)
);

-- 7. Resources
CREATE TABLE IF NOT EXISTS public.resources (
  id TEXT PRIMARY KEY,
  skill_id TEXT REFERENCES public.skills(id) ON DELETE SET NULL,
  skill_tag TEXT NOT NULL,
  role_id TEXT REFERENCES public.career_roles(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  url TEXT NOT NULL,
  platform TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN (
    'Official Documentation',
    'YouTube Tutorials',
    'Free Online Courses',
    'Interactive Coding Platforms',
    'Practice Websites',
    'Project Repositories'
  )),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
  pricing TEXT NOT NULL DEFAULT 'Free' CHECK (pricing IN ('Free', 'Freemium', 'Paid'))
);

-- 8. Projects
CREATE TABLE IF NOT EXISTS public.projects (
  id TEXT PRIMARY KEY,
  role_id TEXT NOT NULL REFERENCES public.career_roles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  problem_statement TEXT NOT NULL,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
  estimated_time TEXT NOT NULL,
  technologies JSONB NOT NULL DEFAULT '[]'::jsonb,
  skills_demonstrated JSONB NOT NULL DEFAULT '[]'::jsonb,
  implementation_steps JSONB NOT NULL DEFAULT '[]'::jsonb
);

-- 9. User_Projects (tracking recommended projects)
CREATE TABLE IF NOT EXISTS public.user_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'Not Started' CHECK (status IN ('Not Started', 'In Progress', 'Completed')),
  repo_url TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, project_id)
);

-- 10. User_Resource_Bookmarks
CREATE TABLE IF NOT EXISTS public.user_resource_bookmarks (
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  resource_id TEXT NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, resource_id)
);

-- 11. Internship_Prep_Items (checklists & DSA tracker)
CREATE TABLE IF NOT EXISTS public.internship_prep_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  section TEXT NOT NULL,
  item_key TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, section, item_key)
);

-- 12. User_Activity (learning telemetry for dashboard activity chart & streaks)
CREATE TABLE IF NOT EXISTS public.user_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  activity_date DATE NOT NULL DEFAULT CURRENT_DATE,
  action_type TEXT NOT NULL,
  summary TEXT NOT NULL,
  minutes_logged INTEGER NOT NULL DEFAULT 15,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for query performance
CREATE INDEX IF NOT EXISTS idx_skills_role_id ON public.skills(role_id);
CREATE INDEX IF NOT EXISTS idx_user_skills_user_id ON public.user_skills(user_id);
CREATE INDEX IF NOT EXISTS idx_user_skills_skill_id ON public.user_skills(skill_id);
CREATE INDEX IF NOT EXISTS idx_roadmaps_user_role ON public.roadmaps(user_id, role_id);
CREATE INDEX IF NOT EXISTS idx_milestones_roadmap_seq ON public.milestones(roadmap_id, sequence);
CREATE INDEX IF NOT EXISTS idx_resources_role_cat ON public.resources(role_id, category);
CREATE INDEX IF NOT EXISTS idx_projects_role_diff ON public.projects(role_id, difficulty);
CREATE INDEX IF NOT EXISTS idx_user_activity_user_date ON public.user_activity(user_id, activity_date);

-- Row Level Security (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_resource_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.internship_prep_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;

-- Public read access to reference catalogs
CREATE POLICY "Public read career_roles" ON public.career_roles FOR SELECT USING (TRUE);
CREATE POLICY "Public read skills" ON public.skills FOR SELECT USING (TRUE);
CREATE POLICY "Public read resources" ON public.resources FOR SELECT USING (TRUE);
CREATE POLICY "Public read projects" ON public.projects FOR SELECT USING (TRUE);

-- User-scoped policies (Supabase Auth: auth.uid() maps to users.auth_user_id)
CREATE POLICY "Users manage own profile" ON public.users
  FOR ALL USING (auth.uid() = auth_user_id) WITH CHECK (auth.uid() = auth_user_id);

CREATE POLICY "Users manage own user_skills" ON public.user_skills
  FOR ALL USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = auth.uid()))
  WITH CHECK (user_id IN (SELECT id FROM public.users WHERE auth_user_id = auth.uid()));

CREATE POLICY "Users manage own roadmaps" ON public.roadmaps
  FOR ALL USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = auth.uid()))
  WITH CHECK (user_id IN (SELECT id FROM public.users WHERE auth_user_id = auth.uid()));

CREATE POLICY "Users manage own milestones" ON public.milestones
  FOR ALL USING (roadmap_id IN (
    SELECT r.id FROM public.roadmaps r
    JOIN public.users u ON u.id = r.user_id
    WHERE u.auth_user_id = auth.uid()
  ));

CREATE POLICY "Users manage own projects" ON public.user_projects
  FOR ALL USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = auth.uid()))
  WITH CHECK (user_id IN (SELECT id FROM public.users WHERE auth_user_id = auth.uid()));

CREATE POLICY "Users manage own bookmarks" ON public.user_resource_bookmarks
  FOR ALL USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = auth.uid()))
  WITH CHECK (user_id IN (SELECT id FROM public.users WHERE auth_user_id = auth.uid()));

CREATE POLICY "Users manage own internship prep" ON public.internship_prep_items
  FOR ALL USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = auth.uid()))
  WITH CHECK (user_id IN (SELECT id FROM public.users WHERE auth_user_id = auth.uid()));

CREATE POLICY "Users manage own activity" ON public.user_activity
  FOR ALL USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = auth.uid()))
  WITH CHECK (user_id IN (SELECT id FROM public.users WHERE auth_user_id = auth.uid()));
