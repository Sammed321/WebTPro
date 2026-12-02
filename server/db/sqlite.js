import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

let sqliteDb = null;

export function getSqliteDb() {
  if (sqliteDb) return sqliteDb;

  const isVercel = Boolean(process.env.VERCEL);
  const configuredPath = process.env.SQLITE_PATH;
  const resolvedPath =
    configuredPath === ':memory:'
      ? ':memory:'
      : configuredPath
        ? path.resolve(process.cwd(), configuredPath)
        : isVercel
          ? '/tmp/careerpath.sqlite'
          : path.resolve(process.cwd(), 'server/data/careerpath.sqlite');

  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  sqliteDb = new DatabaseSync(resolvedPath);
  if (resolvedPath !== ':memory:') {
    sqliteDb.exec(`
      PRAGMA foreign_keys = ON;
      PRAGMA journal_mode = WAL;
    `);
  } else {
    sqliteDb.exec('PRAGMA foreign_keys = ON;');
  }
  return sqliteDb;
}

export function initSqliteSchema() {
  const db = getSqliteDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT,
      auth_provider TEXT NOT NULL DEFAULT 'email',
      is_demo INTEGER NOT NULL DEFAULT 0,
      demo_persona TEXT,
      token_version INTEGER NOT NULL DEFAULT 1,
      college TEXT NOT NULL DEFAULT '',
      academic_year TEXT NOT NULL DEFAULT '1st Year',
      graduation_year TEXT NOT NULL DEFAULT '2028',
      department TEXT NOT NULL DEFAULT '',
      preferred_domain TEXT NOT NULL DEFAULT '',
      experience_level TEXT NOT NULL DEFAULT 'Complete beginner',
      interests TEXT NOT NULL DEFAULT '[]',
      career_goal TEXT NOT NULL DEFAULT 'Get my first internship',
      learning_mode TEXT NOT NULL DEFAULT 'guided',
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      weekly_hours INTEGER NOT NULL DEFAULT 10,
      active_role_id TEXT,
      streak_count INTEGER NOT NULL DEFAULT 0,
      last_active_date TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reset_code TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS career_roles (
      id TEXT PRIMARY KEY,
      role_name TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      estimated_duration TEXT NOT NULL,
      estimated_hours INTEGER NOT NULL DEFAULT 180,
      internship_responsibilities TEXT NOT NULL DEFAULT '[]',
      suggested_beginner_projects TEXT NOT NULL DEFAULT '[]',
      career_opportunities TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS skills (
      id TEXT PRIMARY KEY,
      role_id TEXT NOT NULL REFERENCES career_roles(id) ON DELETE CASCADE,
      skill_name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      importance_level TEXT NOT NULL,
      importance_weight INTEGER NOT NULL,
      proficiency_level TEXT NOT NULL,
      estimated_hours INTEGER NOT NULL DEFAULT 10,
      resource_url TEXT NOT NULL,
      resource_label TEXT NOT NULL DEFAULT 'Official Docs',
      sequence_order INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS user_skills (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'Not Started',
      validation_tier TEXT NOT NULL DEFAULT 'self_reported',
      quiz_score INTEGER,
      practical_done INTEGER NOT NULL DEFAULT 0,
      mini_project_done INTEGER NOT NULL DEFAULT 0,
      evidence_note TEXT NOT NULL DEFAULT '',
      evidence_url TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (user_id, skill_id)
    );

    CREATE TABLE IF NOT EXISTS skill_quiz_attempts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      score_percent INTEGER NOT NULL,
      correct_count INTEGER NOT NULL,
      total_questions INTEGER NOT NULL,
      passed INTEGER NOT NULL DEFAULT 0,
      question_ids TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS user_skill_bookmarks (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, skill_id)
    );

    CREATE TABLE IF NOT EXISTS roadmaps (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role_id TEXT NOT NULL REFERENCES career_roles(id) ON DELETE CASCADE,
      completion_percentage REAL NOT NULL DEFAULT 0,
      weekly_hours INTEGER NOT NULL DEFAULT 10,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (user_id, role_id)
    );

    CREATE TABLE IF NOT EXISTS milestones (
      id TEXT PRIMARY KEY,
      roadmap_id TEXT NOT NULL REFERENCES roadmaps(id) ON DELETE CASCADE,
      milestone_key TEXT NOT NULL,
      phase TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      duration TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      checklist_state TEXT NOT NULL DEFAULT '[]',
      sequence INTEGER NOT NULL,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (roadmap_id, milestone_key)
    );

    CREATE TABLE IF NOT EXISTS resources (
      id TEXT PRIMARY KEY,
      skill_id TEXT REFERENCES skills(id) ON DELETE SET NULL,
      skill_tag TEXT NOT NULL,
      role_id TEXT REFERENCES career_roles(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      url TEXT NOT NULL,
      platform TEXT NOT NULL,
      category TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      pricing TEXT NOT NULL DEFAULT 'Free'
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      role_id TEXT NOT NULL REFERENCES career_roles(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      problem_statement TEXT NOT NULL,
      features TEXT NOT NULL DEFAULT '[]',
      difficulty TEXT NOT NULL,
      estimated_time TEXT NOT NULL,
      technologies TEXT NOT NULL DEFAULT '[]',
      required_skill_ids TEXT NOT NULL DEFAULT '[]',
      optional_skill_ids TEXT NOT NULL DEFAULT '[]',
      skills_demonstrated TEXT NOT NULL DEFAULT '[]',
      implementation_steps TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS user_projects (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'Not Started',
      repo_url TEXT NOT NULL DEFAULT '',
      live_url TEXT NOT NULL DEFAULT '',
      readme_verified INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (user_id, project_id)
    );

    CREATE TABLE IF NOT EXISTS user_resource_bookmarks (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      resource_id TEXT NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, resource_id)
    );

    CREATE TABLE IF NOT EXISTS internship_prep_items (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      section TEXT NOT NULL,
      item_key TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      evidence_url TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (user_id, section, item_key)
    );

    CREATE TABLE IF NOT EXISTS user_activity (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      activity_date TEXT NOT NULL,
      action_type TEXT NOT NULL,
      summary TEXT NOT NULL,
      minutes_logged INTEGER NOT NULL DEFAULT 15,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS weekly_planner_tasks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      day_of_week TEXT NOT NULL,
      title TEXT NOT NULL,
      skill_name TEXT NOT NULL DEFAULT '',
      duration_minutes INTEGER NOT NULL DEFAULT 45,
      actual_minutes INTEGER NOT NULL DEFAULT 0,
      deadline TEXT NOT NULL DEFAULT '',
      completed INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'planned',
      reschedule_note TEXT NOT NULL DEFAULT '',
      task_type TEXT NOT NULL DEFAULT 'study',
      sequence_order INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS user_action_feedback (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      action_key TEXT NOT NULL,
      action_type TEXT NOT NULL,
      outcome TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS user_daily_activity_rollup (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      activity_date TEXT NOT NULL,
      meaningful_minutes INTEGER NOT NULL DEFAULT 0,
      actions_count INTEGER NOT NULL DEFAULT 0,
      qualifies_for_streak INTEGER NOT NULL DEFAULT 0,
      freeze_used INTEGER NOT NULL DEFAULT 0,
      recovery_used INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (user_id, activity_date)
    );

    CREATE TABLE IF NOT EXISTS xp_ledger (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      event_key TEXT NOT NULL,
      source_type TEXT NOT NULL,
      xp_amount INTEGER NOT NULL,
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (user_id, event_key)
    );

    CREATE TABLE IF NOT EXISTS user_achievements (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      badge_key TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      tier TEXT NOT NULL DEFAULT 'bronze',
      xp_bonus INTEGER NOT NULL DEFAULT 0,
      unlocked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (user_id, badge_key)
    );

    CREATE TABLE IF NOT EXISTS daily_missions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      mission_date TEXT NOT NULL,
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
      completed INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (user_id, mission_date, mission_key)
    );

    CREATE TABLE IF NOT EXISTS coding_problems (
      id TEXT PRIMARY KEY,
      role_id TEXT NOT NULL REFERENCES career_roles(id) ON DELETE CASCADE,
      category TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      title TEXT NOT NULL,
      statement TEXT NOT NULL,
      examples TEXT NOT NULL DEFAULT '[]',
      constraints TEXT NOT NULL DEFAULT '[]',
      starter_code TEXT NOT NULL DEFAULT '{}',
      visible_tests TEXT NOT NULL DEFAULT '[]',
      hidden_tests TEXT NOT NULL DEFAULT '[]',
      hints TEXT NOT NULL DEFAULT '[]',
      expected_output TEXT NOT NULL DEFAULT '',
      editorial TEXT NOT NULL DEFAULT '',
      related_skill_ids TEXT NOT NULL DEFAULT '[]',
      milestone_key TEXT NOT NULL DEFAULT 'phase-2-core'
    );

    CREATE TABLE IF NOT EXISTS coding_submissions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      problem_id TEXT NOT NULL REFERENCES coding_problems(id) ON DELETE CASCADE,
      language TEXT NOT NULL,
      code TEXT NOT NULL,
      execution_status TEXT NOT NULL,
      passed_tests INTEGER NOT NULL DEFAULT 0,
      total_tests INTEGER NOT NULL DEFAULT 0,
      failed_case_summary TEXT NOT NULL DEFAULT '',
      time_taken_seconds INTEGER NOT NULL DEFAULT 0,
      attempt_number INTEGER NOT NULL DEFAULT 1,
      sandbox_provider TEXT NOT NULL DEFAULT 'pending-sandbox-config',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS debugging_problems (
      id TEXT PRIMARY KEY,
      role_id TEXT NOT NULL REFERENCES career_roles(id) ON DELETE CASCADE,
      language TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      title TEXT NOT NULL,
      buggy_code TEXT NOT NULL,
      broken_behavior TEXT NOT NULL,
      hints TEXT NOT NULL DEFAULT '[]',
      cause_keywords TEXT NOT NULL DEFAULT '[]',
      expected_fix_patterns TEXT NOT NULL DEFAULT '[]',
      reference_explanation TEXT NOT NULL,
      reference_patch TEXT NOT NULL,
      related_skill_ids TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS debugging_submissions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      problem_id TEXT NOT NULL REFERENCES debugging_problems(id) ON DELETE CASCADE,
      submitted_code TEXT NOT NULL,
      explanation_text TEXT NOT NULL,
      code_correct INTEGER NOT NULL DEFAULT 0,
      explanation_score INTEGER NOT NULL DEFAULT 0,
      feedback TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS revision_items (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      source_type TEXT NOT NULL,
      item_key TEXT NOT NULL,
      skill_id TEXT,
      prompt TEXT NOT NULL,
      answer_key TEXT NOT NULL,
      hint TEXT NOT NULL DEFAULT '',
      interval_days INTEGER NOT NULL DEFAULT 1,
      ease_factor REAL NOT NULL DEFAULT 2.5,
      repetitions INTEGER NOT NULL DEFAULT 0,
      last_accuracy INTEGER NOT NULL DEFAULT 0,
      next_review_date TEXT NOT NULL,
      last_reviewed_at TEXT,
      UNIQUE (user_id, item_key)
    );

    CREATE TABLE IF NOT EXISTS revision_attempts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      revision_item_id TEXT NOT NULL REFERENCES revision_items(id) ON DELETE CASCADE,
      is_correct INTEGER NOT NULL DEFAULT 0,
      confidence_rating INTEGER NOT NULL DEFAULT 3,
      reviewed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS jd_analyses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      job_title TEXT NOT NULL,
      raw_description TEXT NOT NULL,
      extracted_data TEXT NOT NULL DEFAULT '{}',
      fit_percent INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS project_reviews (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id TEXT,
      title TEXT NOT NULL,
      repo_url TEXT NOT NULL,
      live_url TEXT NOT NULL DEFAULT '',
      screenshot_url TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL,
      rubric_scores TEXT NOT NULL DEFAULT '{}',
      overall_rubric_score INTEGER NOT NULL DEFAULT 0,
      inspection_status TEXT NOT NULL DEFAULT 'rubric_self_check',
      feedback_items TEXT NOT NULL DEFAULT '[]',
      improvement_tasks TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS mock_interview_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role_id TEXT NOT NULL,
      mode TEXT NOT NULL DEFAULT 'standard',
      duration_minutes INTEGER NOT NULL DEFAULT 20,
      questions TEXT NOT NULL DEFAULT '[]',
      answers TEXT NOT NULL DEFAULT '[]',
      feedback_summary TEXT NOT NULL DEFAULT '{}',
      weak_topics TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_skills_role ON skills(role_id);
    CREATE INDEX IF NOT EXISTS idx_user_skills_user ON user_skills(user_id);
    CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_skill ON skill_quiz_attempts(user_id, skill_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_roadmaps_user_role ON roadmaps(user_id, role_id);
    CREATE INDEX IF NOT EXISTS idx_milestones_roadmap ON milestones(roadmap_id, sequence);
    CREATE INDEX IF NOT EXISTS idx_resources_role ON resources(role_id, category);
    CREATE INDEX IF NOT EXISTS idx_projects_role ON projects(role_id, difficulty);
    CREATE INDEX IF NOT EXISTS idx_activity_user_date ON user_activity(user_id, activity_date);
    CREATE INDEX IF NOT EXISTS idx_planner_user_day ON weekly_planner_tasks(user_id, day_of_week);
    CREATE INDEX IF NOT EXISTS idx_action_feedback_user ON user_action_feedback(user_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_daily_rollup_user_date ON user_daily_activity_rollup(user_id, activity_date);
    CREATE INDEX IF NOT EXISTS idx_xp_ledger_user ON xp_ledger(user_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_daily_missions_user_date ON daily_missions(user_id, mission_date);
    CREATE INDEX IF NOT EXISTS idx_coding_subs_user_prob ON coding_submissions(user_id, problem_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_revision_items_user_due ON revision_items(user_id, next_review_date);
    CREATE INDEX IF NOT EXISTS idx_jd_analyses_user ON jd_analyses(user_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_project_reviews_user ON project_reviews(user_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_mock_interviews_user ON mock_interview_sessions(user_id, created_at);
  `);

  ensureColumn(db, 'users', 'xp_total', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'users', 'level', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn(db, 'users', 'longest_streak', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'users', 'streak_freezes', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn(db, 'users', 'last_freeze_used_date', 'TEXT');
  ensureColumn(db, 'users', 'timezone', "TEXT NOT NULL DEFAULT 'UTC'");
  ensureColumn(db, 'users', 'passport_slug', 'TEXT');
  ensureColumn(db, 'users', 'passport_public', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'users', 'passport_show_projects', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn(db, 'users', 'passport_show_scores', 'INTEGER NOT NULL DEFAULT 1');

  ensureColumn(db, 'users', 'demo_persona', 'TEXT');
  ensureColumn(db, 'users', 'token_version', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn(db, 'users', 'graduation_year', "TEXT NOT NULL DEFAULT '2028'");
  ensureColumn(db, 'users', 'experience_level', "TEXT NOT NULL DEFAULT 'Complete beginner'");
  ensureColumn(db, 'users', 'interests', "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn(db, 'users', 'career_goal', "TEXT NOT NULL DEFAULT 'Get my first internship'");
  ensureColumn(db, 'users', 'learning_mode', "TEXT NOT NULL DEFAULT 'guided'");
  ensureColumn(db, 'users', 'onboarding_completed', 'INTEGER NOT NULL DEFAULT 0');

  ensureColumn(db, 'user_skills', 'validation_tier', "TEXT NOT NULL DEFAULT 'self_reported'");
  ensureColumn(db, 'user_skills', 'quiz_score', 'INTEGER');
  ensureColumn(db, 'user_skills', 'practical_done', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'user_skills', 'mini_project_done', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'user_skills', 'evidence_note', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'user_skills', 'evidence_url', "TEXT NOT NULL DEFAULT ''");

  ensureColumn(db, 'projects', 'required_skill_ids', "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn(db, 'projects', 'optional_skill_ids', "TEXT NOT NULL DEFAULT '[]'");

  ensureColumn(db, 'user_projects', 'live_url', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'user_projects', 'readme_verified', 'INTEGER NOT NULL DEFAULT 0');

  ensureColumn(db, 'internship_prep_items', 'evidence_url', "TEXT NOT NULL DEFAULT ''");

  ensureColumn(db, 'weekly_planner_tasks', 'actual_minutes', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'weekly_planner_tasks', 'status', "TEXT NOT NULL DEFAULT 'planned'");
  ensureColumn(db, 'weekly_planner_tasks', 'reschedule_note', "TEXT NOT NULL DEFAULT ''");
}

function ensureColumn(db, table, column, definition) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const keyBuf = Buffer.from(key, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function safeJsonParse(val, fallback = []) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}
