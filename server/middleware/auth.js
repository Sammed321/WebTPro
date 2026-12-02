import crypto from 'node:crypto';
import { db, safeJsonParse } from '../db/sqlite.js';

const AUTH_SECRET = process.env.AUTH_SECRET || 'careerpath-ai-local-dev-secret-change-in-prod';

function base64UrlEncode(data) {
  return Buffer.from(JSON.stringify(data)).toString('base64url');
}

function base64UrlDecode(str) {
  return JSON.parse(Buffer.from(str, 'base64url').toString('utf8'));
}

export function signAuthToken(payload) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7; // 7 days
  const body = { ...payload, exp };
  const encodedHeader = base64UrlEncode(header);
  const encodedBody = base64UrlEncode(body);
  const sig = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(`${encodedHeader}.${encodedBody}`)
    .digest('base64url');
  return `${encodedHeader}.${encodedBody}.${sig}`;
}

export function verifyAuthToken(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [encodedHeader, encodedBody, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', AUTH_SECRET)
      .update(`${encodedHeader}.${encodedBody}`)
      .digest('base64url');

    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const payload = base64UrlDecode(encodedBody);
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    authProvider: row.auth_provider,
    isDemo: Boolean(row.is_demo),
    college: row.college,
    academicYear: row.academic_year,
    graduationYear: row.graduation_year || '2028',
    department: row.department,
    preferredDomain: row.preferred_domain,
    experienceLevel: row.experience_level || 'Complete beginner',
    interests: safeJsonParse(row.interests, []),
    careerGoal: row.career_goal || 'Get my first internship',
    learningMode: row.learning_mode === 'advanced' ? 'advanced' : 'guided',
    onboardingCompleted: Boolean(row.onboarding_completed),
    weeklyHours: row.weekly_hours,
    activeRoleId: row.active_role_id,
    streakCount: row.streak_count,
    lastActiveDate: row.last_active_date,
    createdAt: row.created_at,
  };
}

export function issueTokenForUser(user) {
  return signAuthToken({
    userId: user.id,
    email: user.email,
    name: user.name,
    college: user.college,
    academicYear: user.academic_year,
    graduationYear: user.graduation_year || '2028',
    department: user.department,
    preferredDomain: user.preferred_domain,
    experienceLevel: user.experience_level || 'Complete beginner',
    interests: safeJsonParse(user.interests, []),
    careerGoal: user.career_goal || 'Get my first internship',
    learningMode: user.learning_mode || 'guided',
    onboardingCompleted: Boolean(user.onboarding_completed),
    weeklyHours: user.weekly_hours,
    activeRoleId: user.active_role_id,
    isDemo: Boolean(user.is_demo),
  });
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  const decoded = verifyAuthToken(token);
  if (!decoded || !decoded.userId) {
    return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }

  let user = db.prepare('SELECT * FROM users WHERE id = ?').get(decoded.userId);
  if (!user && process.env.VERCEL && decoded.email) {
    const today = new Date().toISOString().slice(0, 10);
    db.prepare(`
      INSERT OR IGNORE INTO users (
        id, name, email, password_hash, auth_provider, is_demo,
        college, academic_year, department, preferred_domain,
        weekly_hours, active_role_id, streak_count, last_active_date
      ) VALUES (?, ?, ?, ?, 'serverless-session', ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `).run(
      decoded.userId,
      decoded.name || 'Student',
      decoded.email,
      crypto.randomBytes(32).toString('hex'),
      decoded.isDemo ? 1 : 0,
      decoded.college || '',
      decoded.academicYear || '1st Year',
      decoded.department || '',
      decoded.preferredDomain || '',
      decoded.weeklyHours || 10,
      decoded.activeRoleId || 'fullstack-web-developer',
      today
    );
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(decoded.userId);
  }
  if (!user) {
    return res.status(401).json({ error: 'Account not found. Please sign in again.' });
  }

  req.user = user;
  next();
}

export function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
  if (token) {
    const decoded = verifyAuthToken(token);
    if (decoded?.userId) {
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(decoded.userId);
      if (user) req.user = user;
    }
  }
  next();
}

export function logUserActivity(userId, actionType, summary, minutesLogged = 15) {
  const today = new Date().toISOString().slice(0, 10);
  const user = db.prepare('SELECT streak_count, last_active_date FROM users WHERE id = ?').get(userId);
  if (user) {
    let nextStreak = user.streak_count || 1;
    if (user.last_active_date && user.last_active_date !== today) {
      const last = new Date(user.last_active_date);
      const now = new Date(today);
      const diffDays = Math.round((now - last) / (1000 * 60 * 60 * 24));
      nextStreak = diffDays === 1 ? nextStreak + 1 : 1;
    }
    db.prepare(
      "UPDATE users SET streak_count = ?, last_active_date = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(nextStreak, today, userId);
  }

  db.prepare(
    'INSERT INTO user_activity (id, user_id, activity_date, action_type, summary, minutes_logged) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(crypto.randomUUID(), userId, today, actionType, summary, minutesLogged);
}
