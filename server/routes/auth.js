import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { db, hashPassword, verifyPassword, safeJsonParse } from '../db/sqlite.js';
import { validateBody } from '../middleware/validate.js';
import { requireAuth, sanitizeUser, issueTokenForUser, logUserActivity } from '../middleware/auth.js';
import { generateBalancedWeeklyTasks } from './planner.js';

const router = express.Router();

const signupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  college: z.string().trim().optional().default(''),
  academicYear: z.enum(['1st Year', '2nd Year', '3rd Year', '4th Year']).optional().default('1st Year'),
  department: z.string().trim().optional().default('Computer Science'),
  preferredDomain: z.string().trim().optional().default('Full Stack Web Development'),
  weeklyHours: z.coerce.number().int().min(3).max(60).optional().default(10),
  activeRoleId: z.string().trim().optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const googleDemoSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  name: z.string().trim().min(2),
});

const forgotSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').toLowerCase(),
});

const resetSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  code: z.string().trim().min(4),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).optional(),
  college: z.string().trim().min(1).optional(),
  academicYear: z.enum(['1st Year', '2nd Year', '3rd Year', '4th Year']).optional(),
  graduationYear: z.string().trim().min(4).max(10).optional(),
  department: z.string().trim().min(1).optional(),
  preferredDomain: z.string().trim().min(1).optional(),
  experienceLevel: z.string().trim().optional(),
  interests: z.array(z.string()).optional(),
  careerGoal: z.string().trim().optional(),
  learningMode: z.enum(['guided', 'advanced']).optional(),
  onboardingCompleted: z.boolean().optional(),
  weeklyHours: z.coerce.number().int().min(3).max(60).optional(),
  activeRoleId: z.string().trim().min(1).optional(),
});

const onboardingSchema = z.object({
  name: z.string().trim().min(2).optional(),
  college: z.string().trim().optional(),
  academicYear: z.enum(['1st Year', '2nd Year', '3rd Year', '4th Year']).optional(),
  graduationYear: z.string().trim().optional(),
  department: z.string().trim().optional(),
  experienceLevel: z.string().trim().optional(),
  interests: z.array(z.string()).optional(),
  weeklyHours: z.coerce.number().int().min(3).max(60).optional(),
  careerGoal: z.string().trim().optional(),
  activeRoleId: z.string().trim().optional(),
  complete: z.boolean().optional(),
});

const modeSchema = z.object({
  learningMode: z.enum(['guided', 'advanced']),
});

function recommendRoleFromOnboarding({ interests = [], experienceLevel = '', careerGoal = '' }) {
  const ints = interests.map((i) => i.toLowerCase());
  const isCompleteBeginner = experienceLevel.toLowerCase().includes('beginner');

  if (ints.includes('ui/ux design')) {
    return {
      roleId: 'ui-ux-designer',
      reason: 'Selected based on your interest in UI/UX Design — beginner-friendly entry with clear Figma & case study steps.',
    };
  }
  if (ints.includes('cybersecurity')) {
    return {
      roleId: 'cybersecurity-analyst',
      reason: 'Aligned with your Cybersecurity interest, starting with TCP/IP networking, Linux, and OWASP labs.',
    };
  }
  if (ints.includes('app development')) {
    return {
      roleId: 'android-developer',
      reason: 'Matched to App Development using modern Kotlin and Jetpack Compose.',
    };
  }
  if (ints.includes('devops')) {
    return {
      roleId: 'devops-engineer',
      reason: 'Matched to DevOps Engineering starting from Linux, Git workflows, Docker, and CI/CD.',
    };
  }
  if (ints.includes('cloud computing')) {
    return {
      roleId: 'cloud-engineer',
      reason: 'Matched to Cloud Engineering covering Linux, VPC networking, IAM, and containers.',
    };
  }
  if (ints.includes('artificial intelligence') || ints.includes('machine learning') || ints.includes('data science')) {
    if (isCompleteBeginner && ints.includes('data science')) {
      return {
        roleId: 'data-analyst',
        reason: 'Since you selected Data Science as a beginner, starting with Data Analyst (SQL, Python, Statistics) gives you an internship-ready foundation faster.',
      };
    }
    return {
      roleId: ints.includes('data science') && !ints.includes('artificial intelligence') ? 'data-scientist' : 'ai-ml-engineer',
      reason: 'Matched to your AI/ML & Data interests, starting cleanly with Python, NumPy/Pandas, and Math foundations.',
    };
  }
  if (ints.includes('web development')) {
    if (isCompleteBeginner) {
      return {
        roleId: 'frontend-developer',
        reason: 'For complete beginners interested in Web Development, Frontend Developer starts cleanly with HTML, CSS, and JavaScript before backend complexity.',
      };
    }
    return {
      roleId: 'fullstack-web-developer',
      reason: 'Great match for your Web Development interest and existing programming comfort.',
    };
  }
  if (careerGoal.toLowerCase().includes('placement')) {
    return {
      roleId: 'software-development-engineer',
      reason: 'Aligned with placement preparation — combining DSA, OOP, DBMS, and core engineering.',
    };
  }
  return {
    roleId: 'fullstack-web-developer',
    reason: 'Versatile all-around path covering frontend, backend, databases, and core CS fundamentals.',
  };
}

function inferDefaultRoleFromDomain(domain = '') {
  const d = domain.toLowerCase();
  if (d.includes('front')) return 'frontend-developer';
  if (d.includes('back')) return 'backend-developer';
  if (d.includes('ai') || d.includes('ml')) return 'ai-ml-engineer';
  if (d.includes('analyst')) return 'data-analyst';
  if (d.includes('scien')) return 'data-scientist';
  if (d.includes('cyber') || d.includes('sec')) return 'cybersecurity-analyst';
  if (d.includes('ui') || d.includes('ux') || d.includes('design')) return 'ui-ux-designer';
  if (d.includes('cloud')) return 'cloud-engineer';
  if (d.includes('devops')) return 'devops-engineer';
  if (d.includes('android') || d.includes('mobile')) return 'android-developer';
  if (d.includes('sde') || d.includes('software')) return 'software-development-engineer';
  return 'fullstack-web-developer';
}

router.post('/signup', validateBody(signupSchema), (req, res) => {
  const data = req.validatedBody;
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(data.email);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const userId = crypto.randomUUID();
  const today = new Date().toISOString().slice(0, 10);
  const roleId = data.activeRoleId || inferDefaultRoleFromDomain(data.preferredDomain);
  const roleExists = db.prepare('SELECT id FROM career_roles WHERE id = ?').get(roleId);
  const validRoleId = roleExists ? roleId : 'fullstack-web-developer';

  db.prepare(`
    INSERT INTO users (
      id, name, email, password_hash, auth_provider, is_demo,
      college, academic_year, department, preferred_domain,
      weekly_hours, active_role_id, streak_count, last_active_date
    ) VALUES (?, ?, ?, ?, 'email', 0, ?, ?, ?, ?, ?, ?, 1, ?)
  `).run(
    userId,
    data.name,
    data.email,
    hashPassword(data.password),
    data.college,
    data.academicYear,
    data.department,
    data.preferredDomain,
    data.weeklyHours,
    validRoleId,
    today
  );

  logUserActivity(userId, 'account_created', 'Created CareerPath AI student profile', 15);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  const token = issueTokenForUser(user);

  res.status(201).json({
    token,
    user: sanitizeUser(user),
  });
});

router.post('/login', validateBody(loginSchema), (req, res) => {
  const { email, password } = req.validatedBody;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = issueTokenForUser(user);
  res.json({
    token,
    user: sanitizeUser(user),
  });
});

router.post('/demo', (_req, res) => {
  const demoUser = db.prepare('SELECT * FROM users WHERE is_demo = 1 LIMIT 1').get();
  if (!demoUser) {
    return res.status(404).json({ error: 'Sample demo account is unavailable.' });
  }
  const token = issueTokenForUser(demoUser);
  res.json({
    token,
    user: sanitizeUser(demoUser),
  });
});

router.post('/google-demo', validateBody(googleDemoSchema), (req, res) => {
  const { email, name } = req.validatedBody;
  let user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  const today = new Date().toISOString().slice(0, 10);

  if (!user) {
    const userId = crypto.randomUUID();
    db.prepare(`
      INSERT INTO users (
        id, name, email, password_hash, auth_provider, is_demo,
        college, academic_year, department, preferred_domain,
        weekly_hours, active_role_id, streak_count, last_active_date
      ) VALUES (?, ?, ?, ?, 'google-local-demo', 0, ?, ?, ?, ?, 10, 'fullstack-web-developer', 1, ?)
    `).run(
      userId,
      name,
      email,
      hashPassword(crypto.randomBytes(16).toString('hex')),
      'Update your college name',
      '1st Year',
      'Computer Science',
      'Full Stack Web Development',
      today
    );
    logUserActivity(userId, 'account_created', 'Signed in via local Google OAuth preview', 10);
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  }

  const token = issueTokenForUser(user);
  res.json({
    token,
    user: sanitizeUser(user),
    notice: 'Signed in via Local Google OAuth Preview (configure Supabase Google OAuth in production).',
  });
});

router.post('/forgot-password', validateBody(forgotSchema), (req, res) => {
  const { email } = req.validatedBody;
  const user = db.prepare('SELECT id, is_demo FROM users WHERE email = ?').get(email);

  if (!user) {
    return res.status(404).json({ error: 'No account found with that email address.' });
  }
  if (user.is_demo) {
    return res.status(400).json({ error: 'The shared sample demo account password cannot be reset.' });
  }

  const resetCode = String(crypto.randomInt(100000, 999999));
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  db.prepare(
    'INSERT INTO password_resets (id, user_id, reset_code, expires_at) VALUES (?, ?, ?, ?)'
  ).run(crypto.randomUUID(), user.id, resetCode, expiresAt);

  res.json({
    message: 'Reset code generated in local sandbox mode (no external email provider configured).',
    sandboxResetCode: resetCode,
    expiresInMinutes: 15,
  });
});

router.post('/reset-password', validateBody(resetSchema), (req, res) => {
  const { email, code, newPassword } = req.validatedBody;
  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (!user) {
    return res.status(404).json({ error: 'Account not found.' });
  }

  const resetRow = db
    .prepare(
      'SELECT * FROM password_resets WHERE user_id = ? AND reset_code = ? AND used = 0 ORDER BY created_at DESC LIMIT 1'
    )
    .get(user.id, code);

  if (!resetRow) {
    return res.status(400).json({ error: 'Invalid or already used reset code.' });
  }
  if (new Date(resetRow.expires_at).getTime() < Date.now()) {
    return res.status(400).json({ error: 'Reset code has expired. Request a new code.' });
  }

  db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(
    hashPassword(newPassword),
    user.id
  );
  db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(resetRow.id);

  res.json({ message: 'Password updated successfully. You can now log in.' });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

router.patch('/profile', requireAuth, validateBody(profileUpdateSchema), (req, res) => {
  const data = req.validatedBody;
  const current = req.user;

  if (data.activeRoleId) {
    const exists = db.prepare('SELECT id FROM career_roles WHERE id = ?').get(data.activeRoleId);
    if (!exists) {
      return res.status(400).json({ error: 'Selected career role was not found.' });
    }
  }

  db.prepare(`
    UPDATE users SET
      name = ?,
      college = ?,
      academic_year = ?,
      graduation_year = ?,
      department = ?,
      preferred_domain = ?,
      experience_level = ?,
      interests = ?,
      career_goal = ?,
      learning_mode = ?,
      onboarding_completed = ?,
      weekly_hours = ?,
      active_role_id = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(
    data.name ?? current.name,
    data.college ?? current.college,
    data.academicYear ?? current.academic_year,
    data.graduationYear ?? current.graduation_year ?? '2028',
    data.department ?? current.department,
    data.preferredDomain ?? current.preferred_domain,
    data.experienceLevel ?? current.experience_level ?? 'Complete beginner',
    data.interests ? JSON.stringify(data.interests) : current.interests ?? '[]',
    data.careerGoal ?? current.career_goal ?? 'Get my first internship',
    data.learningMode ?? current.learning_mode ?? 'guided',
    data.onboardingCompleted !== undefined ? (data.onboardingCompleted ? 1 : 0) : current.onboarding_completed,
    data.weeklyHours ?? current.weekly_hours,
    data.activeRoleId ?? current.active_role_id,
    current.id
  );

  if (data.activeRoleId && data.activeRoleId !== current.active_role_id) {
    const roleRow = db.prepare('SELECT role_name FROM career_roles WHERE id = ?').get(data.activeRoleId);
    logUserActivity(current.id, 'role_change', `Selected target role: ${roleRow?.role_name || data.activeRoleId}`, 10);
  }

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(current.id);
  res.json({ user: sanitizeUser(updated) });
});

router.patch('/onboarding', requireAuth, validateBody(onboardingSchema), (req, res) => {
  const data = req.validatedBody;
  const current = req.user;

  const nextInterests = data.interests ?? safeJsonParse(current.interests, []);
  const nextExp = data.experienceLevel ?? current.experience_level ?? 'Complete beginner';
  const nextGoal = data.careerGoal ?? current.career_goal ?? 'Get my first internship';
  const recommendation = recommendRoleFromOnboarding({
    interests: nextInterests,
    experienceLevel: nextExp,
    careerGoal: nextGoal,
  });

  const nextRoleId = data.activeRoleId || (data.complete ? recommendation.roleId : current.active_role_id);
  const nextOnboardingDone = data.complete ? 1 : current.onboarding_completed;

  db.prepare(`
    UPDATE users SET
      name = ?,
      college = ?,
      academic_year = ?,
      graduation_year = ?,
      department = ?,
      experience_level = ?,
      interests = ?,
      weekly_hours = ?,
      career_goal = ?,
      active_role_id = ?,
      preferred_domain = ?,
      onboarding_completed = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(
    data.name ?? current.name,
    data.college ?? current.college,
    data.academicYear ?? current.academic_year,
    data.graduationYear ?? current.graduation_year ?? '2028',
    data.department ?? current.department,
    nextExp,
    JSON.stringify(nextInterests),
    data.weeklyHours ?? current.weekly_hours,
    nextGoal,
    nextRoleId,
    nextInterests[0] || current.preferred_domain,
    nextOnboardingDone,
    current.id
  );

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(current.id);

  if (data.complete) {
    generateBalancedWeeklyTasks(updated);
    logUserActivity(current.id, 'onboarding_complete', `Completed guided onboarding (${nextRoleId})`, 15);
  }

  const recRole = db.prepare('SELECT id, role_name, difficulty, estimated_duration FROM career_roles WHERE id = ?').get(
    recommendation.roleId
  );

  res.json({
    user: sanitizeUser(updated),
    recommendation: {
      roleId: recRole?.id || recommendation.roleId,
      roleName: recRole?.role_name || 'Full Stack Web Developer',
      difficulty: recRole?.difficulty || 'Beginner-Friendly',
      estimatedDuration: recRole?.estimated_duration || '4–6 months',
      reason: recommendation.reason,
    },
  });
});

router.patch('/mode', requireAuth, validateBody(modeSchema), (req, res) => {
  db.prepare("UPDATE users SET learning_mode = ?, updated_at = datetime('now') WHERE id = ?").run(
    req.validatedBody.learningMode,
    req.user.id
  );
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: sanitizeUser(updated) });
});

export default router;
