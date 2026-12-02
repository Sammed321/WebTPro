import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const defaultDbPath = process.env.VERCEL
  ? '/tmp/careerpath.sqlite'
  : path.resolve(process.cwd(), 'server', 'data', 'careerpath.sqlite');
const dbPath = process.env.SQLITE_PATH ? path.resolve(process.cwd(), process.env.SQLITE_PATH) : defaultDbPath;

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);

export function initSchema() {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      auth_provider TEXT NOT NULL DEFAULT 'email',
      is_demo INTEGER NOT NULL DEFAULT 0,
      college TEXT NOT NULL DEFAULT '',
      academic_year TEXT NOT NULL DEFAULT '1st Year',
      department TEXT NOT NULL DEFAULT '',
      preferred_domain TEXT NOT NULL DEFAULT '',
      weekly_hours INTEGER NOT NULL DEFAULT 10,
      active_role_id TEXT NOT NULL DEFAULT 'fullstack-web-developer',
      streak_count INTEGER NOT NULL DEFAULT 1,
      last_active_date TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reset_code TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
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
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, skill_id)
    );

    CREATE TABLE IF NOT EXISTS roadmaps (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role_id TEXT NOT NULL REFERENCES career_roles(id) ON DELETE CASCADE,
      completion_percentage REAL NOT NULL DEFAULT 0,
      weekly_hours INTEGER NOT NULL DEFAULT 10,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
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
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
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
      skills_demonstrated TEXT NOT NULL DEFAULT '[]',
      implementation_steps TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS user_projects (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'Not Started',
      repo_url TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, project_id)
    );

    CREATE TABLE IF NOT EXISTS user_resource_bookmarks (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      resource_id TEXT NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, resource_id)
    );

    CREATE TABLE IF NOT EXISTS internship_prep_items (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      section TEXT NOT NULL,
      item_key TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, section, item_key)
    );

    CREATE TABLE IF NOT EXISTS user_activity (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      activity_date TEXT NOT NULL,
      action_type TEXT NOT NULL,
      summary TEXT NOT NULL,
      minutes_logged INTEGER NOT NULL DEFAULT 15,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS weekly_planner_tasks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      day_of_week TEXT NOT NULL,
      title TEXT NOT NULL,
      skill_name TEXT NOT NULL DEFAULT '',
      duration_minutes INTEGER NOT NULL DEFAULT 45,
      deadline TEXT NOT NULL DEFAULT '',
      completed INTEGER NOT NULL DEFAULT 0,
      task_type TEXT NOT NULL DEFAULT 'study',
      sequence_order INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_skills_role ON skills(role_id);
    CREATE INDEX IF NOT EXISTS idx_user_skills_user ON user_skills(user_id);
    CREATE INDEX IF NOT EXISTS idx_roadmaps_user_role ON roadmaps(user_id, role_id);
    CREATE INDEX IF NOT EXISTS idx_milestones_roadmap ON milestones(roadmap_id, sequence);
    CREATE INDEX IF NOT EXISTS idx_resources_role ON resources(role_id, category);
    CREATE INDEX IF NOT EXISTS idx_projects_role ON projects(role_id, difficulty);
    CREATE INDEX IF NOT EXISTS idx_activity_user_date ON user_activity(user_id, activity_date);
    CREATE INDEX IF NOT EXISTS idx_planner_user_day ON weekly_planner_tasks(user_id, day_of_week);
  `);

  ensureColumn('users', 'graduation_year', "TEXT NOT NULL DEFAULT '2028'");
  ensureColumn('users', 'experience_level', "TEXT NOT NULL DEFAULT 'Complete beginner'");
  ensureColumn('users', 'interests', "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn('users', 'career_goal', "TEXT NOT NULL DEFAULT 'Get my first internship'");
  ensureColumn('users', 'learning_mode', "TEXT NOT NULL DEFAULT 'guided'");
  ensureColumn('users', 'onboarding_completed', 'INTEGER NOT NULL DEFAULT 0');

  ensureColumn('user_skills', 'validation_tier', "TEXT NOT NULL DEFAULT 'self_reported'");
  ensureColumn('user_skills', 'quiz_score', 'INTEGER');
  ensureColumn('user_skills', 'practical_done', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn('user_skills', 'mini_project_done', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn('user_skills', 'evidence_note', "TEXT NOT NULL DEFAULT ''");
}

function ensureColumn(table, column, definition) {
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

export function safeJsonParse(str, fallback = []) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}
