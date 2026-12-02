import crypto from 'node:crypto';
import { db, safeJsonParse } from '../db/adapter.js';
import { evaluateAndUnlockAchievements, recordMeaningfulActivity } from '../services/gamificationService.js';

const DEV_FALLBACK_SECRET = 'careerpath-ai-local-dev-secret-change-in-prod';
const PLACEHOLDER_SECRETS = new Set([
  DEV_FALLBACK_SECRET,
  'replace-with-a-long-random-secret-in-production',
  'secret',
  'changeme',
]);

export function getAuthSecret(env = process.env) {
  const configured = (env.AUTH_SECRET || '').trim();
  const isProd = env.NODE_ENV === 'production' || Boolean(env.VERCEL);

  if (isProd) {
    if (!configured || configured.length < 16 || PLACEHOLDER_SECRETS.has(configured)) {
      throw new Error(
        'FATAL SECURITY CONFIG: AUTH_SECRET must be set to a strong secret (>= 16 characters) in production/Vercel.'
      );
    }
    return configured;
  }

  return configured || DEV_FALLBACK_SECRET;
}

export function isSafeHttpUrl(val) {
  if (!val || val === '') return true;
  try {
    const parsed = new URL(String(val));
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function base64UrlEncode(data) {
  return Buffer.from(JSON.stringify(data)).toString('base64url');
}

function base64UrlDecode(str) {
  return JSON.parse(Buffer.from(str, 'base64url').toString('utf8'));
}

export function signAuthToken(payload, secretOverride) {
  const secret = secretOverride || getAuthSecret();
  const header = { alg: 'HS256', typ: 'JWT' };
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7; // 7 days
  const body = { ...payload, exp };
  const encodedHeader = base64UrlEncode(header);
  const encodedBody = base64UrlEncode(body);
  const sig = crypto
    .createHmac('sha256', secret)
    .update(`${encodedHeader}.${encodedBody}`)
    .digest('base64url');
  return `${encodedHeader}.${encodedBody}.${sig}`;
}

export function verifyAuthToken(token, secretOverride) {
  try {
    const secret = secretOverride || getAuthSecret();
    const parts = String(token).split('.');
    if (parts.length !== 3) return null;
    const [encodedHeader, encodedBody, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', secret)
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
    demoPersona: row.demo_persona || null,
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
    longestStreak: Number(row.longest_streak || row.streak_count || 0),
    streakFreezes: Number(row.streak_freezes ?? 1),
    xpTotal: Number(row.xp_total || 0),
    level: Number(row.level || 1),
    timezone: row.timezone || 'UTC',
    passportSlug: row.passport_slug || null,
    passportPublic: Boolean(row.passport_public),
    passportShowProjects: row.passport_show_projects === undefined ? true : Boolean(row.passport_show_projects),
    passportShowScores: row.passport_show_scores === undefined ? true : Boolean(row.passport_show_scores),
    lastActiveDate: row.last_active_date,
    createdAt: row.created_at,
  };
}

export function issueTokenForUser(user) {
  return signAuthToken({
    userId: user.id,
    email: user.email,
    tv: Number(user.token_version ?? 1),
    isDemo: Boolean(user.is_demo),
  });
}

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }

    const decoded = verifyAuthToken(token);
    if (!decoded || !decoded.userId) {
      return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    }

    const user = await db.get('SELECT * FROM users WHERE id = ?', decoded.userId);
    if (!user) {
      return res.status(401).json({ error: 'Account not found or deleted. Please sign in again.' });
    }

    const currentVersion = Number(user.token_version ?? 1);
    const tokenVersion = Number(decoded.tv ?? 1);
    if (tokenVersion !== currentVersion) {
      return res.status(401).json({ error: 'Session was revoked after password reset or sign-out. Please sign in again.' });
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
    if (token) {
      const decoded = verifyAuthToken(token);
      if (decoded?.userId) {
        const user = await db.get('SELECT * FROM users WHERE id = ?', decoded.userId);
        if (user && Number(decoded.tv ?? 1) === Number(user.token_version ?? 1)) {
          req.user = user;
        }
      }
    }
    return next();
  } catch {
    return next();
  }
}

export async function logUserActivity(userId, actionType, summary, minutesLogged = 15) {
  const today = new Date().toISOString().slice(0, 10);
  await db.run(
    'INSERT INTO user_activity (id, user_id, activity_date, action_type, summary, minutes_logged) VALUES (?, ?, ?, ?, ?, ?)',
    crypto.randomUUID(),
    userId,
    today,
    actionType,
    summary,
    minutesLogged
  );

  await recordMeaningfulActivity(userId, actionType, minutesLogged);
  await evaluateAndUnlockAchievements(userId);
}
