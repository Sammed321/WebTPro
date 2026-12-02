import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { db, hashPassword, verifyPassword, safeJsonParse } from '../db/adapter.js';
import { DEMO_PERSONAS, seedDemoPersona } from '../db/seed.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validateBody } from '../middleware/validate.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { requireAuth, sanitizeUser, issueTokenForUser, logUserActivity } from '../middleware/auth.js';
import { generateBalancedWeeklyTasks } from './planner.js';

const router = express.Router();

const loginLimiter = createRateLimiter({
  keyPrefix: 'auth-login',
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many login attempts from this IP. Please try again in 15 minutes.',
});

const signupLimiter = createRateLimiter({
  keyPrefix: 'auth-signup',
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Too many signup requests from this IP. Please wait before creating more accounts.',
});

const resetLimiter = createRateLimiter({
  keyPrefix: 'auth-reset',
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many password reset requests. Please try again later.',
});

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

const demoSchema = z.object({
  persona: z.enum(['beginner', 'intermediate', 'advanced']).optional().default('intermediate'),
});

const googleDemoSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  name: z.string().trim().min(2),
});

const googleTokenSchema = z.object({
  idToken: z.string().min(20),
});

const forgotSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').toLowerCase(),
});

const resetSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  code: z.string().trim().min(4),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

const deleteAccountSchema = z.object({
  confirmEmail: z.string().trim().email().toLowerCase(),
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

router.post(
  '/signup',
  signupLimiter,
  validateBody(signupSchema),
  asyncHandler(async (req, res) => {
    const data = req.validatedBody;
    const existing = await db.get('SELECT id FROM users WHERE email = ?', data.email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const userId = crypto.randomUUID();
    const today = new Date().toISOString().slice(0, 10);
    const roleId = data.activeRoleId || inferDefaultRoleFromDomain(data.preferredDomain);
    const roleExists = await db.get('SELECT id FROM career_roles WHERE id = ?', roleId);
    const validRoleId = roleExists ? roleId : 'fullstack-web-developer';

    await db.run(
      `INSERT INTO users (
        id, name, email, password_hash, auth_provider, is_demo, token_version,
        college, academic_year, department, preferred_domain,
        onboarding_completed, weekly_hours, active_role_id, streak_count, last_active_date
      ) VALUES (?, ?, ?, ?, 'email', ?, 1, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      userId,
      data.name,
      data.email,
      hashPassword(data.password),
      db.bool(false),
      data.college,
      data.academicYear,
      data.department,
      data.preferredDomain,
      db.bool(false),
      data.weeklyHours,
      validRoleId,
      today
    );

    await logUserActivity(userId, 'account_created', 'Created CareerPath AI student profile', 15);
    const user = await db.get('SELECT * FROM users WHERE id = ?', userId);
    const token = issueTokenForUser(user);

    res.status(201).json({
      token,
      user: sanitizeUser(user),
    });
  })
);

router.post(
  '/login',
  loginLimiter,
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.validatedBody;
    const user = await db.get('SELECT * FROM users WHERE email = ?', email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = issueTokenForUser(user);
    res.json({
      token,
      user: sanitizeUser(user),
    });
  })
);

router.post(
  '/demo',
  asyncHandler(async (req, res) => {
    const parsed = demoSchema.safeParse(req.body || {});
    const persona = parsed.success ? parsed.data.persona : 'intermediate';
    const cfg = DEMO_PERSONAS[persona] || DEMO_PERSONAS.intermediate;

    let demoUser = await db.get('SELECT * FROM users WHERE id = ?', cfg.id);
    if (!demoUser) {
      demoUser = await seedDemoPersona(persona, { reset: false });
    }
    if (!demoUser) {
      return res.status(404).json({ error: 'Sample demo account is unavailable.' });
    }

    const token = issueTokenForUser(demoUser);
    res.json({
      persona,
      token,
      user: sanitizeUser(demoUser),
      availablePersonas: Object.values(DEMO_PERSONAS).map((p) => ({
        key: p.persona,
        name: p.name,
        roleId: p.activeRoleId,
        academicYear: p.academicYear,
        experienceLevel: p.experienceLevel,
      })),
    });
  })
);

router.post(
  '/demo/reset',
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = demoSchema.safeParse(req.body || {});
    const requestedPersona = parsed.success ? parsed.data.persona : req.user.demo_persona || 'intermediate';
    if (!req.user.is_demo) {
      return res.status(403).json({ error: 'Reset is restricted to sandbox demo personas; real accounts are never wiped.' });
    }

    const resetUser = await seedDemoPersona(requestedPersona, { reset: true });
    const token = issueTokenForUser(resetUser);
    res.json({
      reset: true,
      persona: requestedPersona,
      token,
      user: sanitizeUser(resetUser),
    });
  })
);

router.post(
  '/google',
  loginLimiter,
  validateBody(googleTokenSchema),
  asyncHandler(async (req, res) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      return res.status(501).json({
        error: 'Google OAuth is not configured on this server (missing GOOGLE_CLIENT_ID).',
      });
    }

    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(req.validatedBody.idToken)}`
    );
    if (!verifyRes.ok) {
      return res.status(401).json({ error: 'Invalid or expired Google ID token.' });
    }
    const claims = await verifyRes.json();
    if (claims.aud !== clientId || !claims.email || claims.email_verified !== 'true') {
      return res.status(401).json({ error: 'Google token failed audience or email verification.' });
    }

    const email = String(claims.email).toLowerCase();
    const name = String(claims.name || email.split('@')[0]);
    const today = new Date().toISOString().slice(0, 10);
    let user = await db.get('SELECT * FROM users WHERE email = ?', email);
    if (!user) {
      const userId = crypto.randomUUID();
      await db.run(
        `INSERT INTO users (
          id, name, email, password_hash, auth_provider, is_demo, token_version,
          college, academic_year, department, preferred_domain,
          onboarding_completed, weekly_hours, active_role_id, streak_count, last_active_date
        ) VALUES (?, ?, ?, ?, 'google', ?, 1, '', '1st Year', '', 'Full Stack Web Development', ?, 10, 'fullstack-web-developer', 1, ?)`,
        userId,
        name,
        email,
        hashPassword(crypto.randomBytes(32).toString('hex')),
        db.bool(false),
        db.bool(false),
        today
      );
      await logUserActivity(userId, 'account_created', 'Signed in via Google OAuth', 10);
      user = await db.get('SELECT * FROM users WHERE id = ?', userId);
    }

    const token = issueTokenForUser(user);
    res.json({ token, user: sanitizeUser(user) });
  })
);

router.post(
  '/google-demo',
  loginLimiter,
  validateBody(googleDemoSchema),
  asyncHandler(async (req, res) => {
    const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
    if (isProd && process.env.ENABLE_DEMO_OAUTH_PREVIEW !== '1') {
      return res.status(403).json({
        error: 'Local Google OAuth preview is disabled in production. Configure GOOGLE_CLIENT_ID for real OAuth sign-in.',
      });
    }

    const { email, name } = req.validatedBody;
    let user = await db.get('SELECT * FROM users WHERE email = ?', email);
    const today = new Date().toISOString().slice(0, 10);

    if (!user) {
      const userId = crypto.randomUUID();
      await db.run(
        `INSERT INTO users (
          id, name, email, password_hash, auth_provider, is_demo, token_version,
          college, academic_year, department, preferred_domain,
          onboarding_completed, weekly_hours, active_role_id, streak_count, last_active_date
        ) VALUES (?, ?, ?, ?, 'google-local-demo', ?, 1, ?, '1st Year', 'Computer Science', 'Full Stack Web Development', ?, 10, 'fullstack-web-developer', 1, ?)`,
        userId,
        name,
        email,
        hashPassword(crypto.randomBytes(16).toString('hex')),
        db.bool(false),
        'Update your college name',
        db.bool(false),
        today
      );
      await logUserActivity(userId, 'account_created', 'Signed in via local Google OAuth preview', 10);
      user = await db.get('SELECT * FROM users WHERE id = ?', userId);
    }

    const token = issueTokenForUser(user);
    res.json({
      token,
      user: sanitizeUser(user),
      notice: 'Signed in via Local Google OAuth Preview (configure GOOGLE_CLIENT_ID in production).',
    });
  })
);

router.post(
  '/forgot-password',
  resetLimiter,
  validateBody(forgotSchema),
  asyncHandler(async (req, res) => {
    const { email } = req.validatedBody;
    const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
    const user = await db.get('SELECT id, is_demo FROM users WHERE email = ?', email);

    if (!user) {
      if (isProd) {
        return res.json({
          message: 'If an account exists for that email, password reset handling was initiated.',
          expiresInMinutes: 15,
        });
      }
      return res.status(404).json({ error: 'No account found with that email address.' });
    }
    if (user.is_demo) {
      return res.status(400).json({ error: 'The shared sample demo account password cannot be reset.' });
    }

    const resetCode = String(crypto.randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    await db.run(
      'INSERT INTO password_resets (id, user_id, reset_code, expires_at, used) VALUES (?, ?, ?, ?, ?)',
      crypto.randomUUID(),
      user.id,
      resetCode,
      expiresAt,
      db.bool(false)
    );

    if (isProd) {
      // Never return reset secrets in production HTTP responses
      return res.json({
        message: 'If an account exists for that email, password reset handling was initiated. Configure an SMTP/email webhook to deliver codes.',
        expiresInMinutes: 15,
      });
    }

    return res.json({
      message: 'Reset code generated in local sandbox mode (no external email provider configured).',
      sandboxResetCode: resetCode,
      expiresInMinutes: 15,
    });
  })
);

router.post(
  '/reset-password',
  resetLimiter,
  validateBody(resetSchema),
  asyncHandler(async (req, res) => {
    const { email, code, newPassword } = req.validatedBody;
    const user = await db.get('SELECT id, is_demo FROM users WHERE email = ?', email);
    if (!user) {
      return res.status(404).json({ error: 'Account not found.' });
    }
    if (user.is_demo) {
      return res.status(400).json({ error: 'Shared demo account credentials cannot be modified.' });
    }

    const resetRow = await db.get(
      'SELECT * FROM password_resets WHERE user_id = ? AND reset_code = ? AND used = ? ORDER BY created_at DESC LIMIT 1',
      user.id,
      code,
      db.bool(false)
    );

    if (!resetRow) {
      return res.status(400).json({ error: 'Invalid or already used reset code.' });
    }
    if (new Date(resetRow.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ error: 'Reset code has expired. Request a new code.' });
    }

    await db.transaction(async (tx) => {
      await tx.run(
        'UPDATE users SET password_hash = ?, token_version = token_version + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        hashPassword(newPassword),
        user.id
      );
      await tx.run('UPDATE password_resets SET used = ? WHERE id = ?', tx.bool(true), resetRow.id);
    });

    res.json({ message: 'Password updated successfully and prior sessions revoked. You can now log in.' });
  })
);

router.post(
  '/logout-all',
  requireAuth,
  asyncHandler(async (req, res) => {
    await db.run(
      'UPDATE users SET token_version = token_version + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      req.user.id
    );
    res.json({ ok: true, message: 'All active sessions have been revoked.' });
  })
);

router.get(
  '/export',
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const [skills, quizAttempts, skillBookmarks, roadmaps, projects, resourceBookmarks, internshipPrep, plannerTasks, activity] =
      await Promise.all([
        db.all('SELECT * FROM user_skills WHERE user_id = ?', userId),
        db.all('SELECT * FROM skill_quiz_attempts WHERE user_id = ?', userId),
        db.all('SELECT * FROM user_skill_bookmarks WHERE user_id = ?', userId),
        db.all('SELECT * FROM roadmaps WHERE user_id = ?', userId),
        db.all('SELECT * FROM user_projects WHERE user_id = ?', userId),
        db.all('SELECT * FROM user_resource_bookmarks WHERE user_id = ?', userId),
        db.all('SELECT * FROM internship_prep_items WHERE user_id = ?', userId),
        db.all('SELECT * FROM weekly_planner_tasks WHERE user_id = ?', userId),
        db.all('SELECT * FROM user_activity WHERE user_id = ? ORDER BY created_at DESC LIMIT 200', userId),
      ]);

    res.json({
      exportedAt: new Date().toISOString(),
      profile: sanitizeUser(req.user),
      skills,
      quizAttempts,
      skillBookmarks,
      roadmaps,
      projects,
      resourceBookmarks,
      internshipPrep,
      plannerTasks,
      activity,
    });
  })
);

router.delete(
  '/account',
  requireAuth,
  validateBody(deleteAccountSchema),
  asyncHandler(async (req, res) => {
    if (req.user.is_demo) {
      return res.status(400).json({ error: 'Shared demo personas cannot be deleted; use demo reset instead.' });
    }
    if (req.validatedBody.confirmEmail !== req.user.email.toLowerCase()) {
      return res.status(400).json({ error: 'Confirmation email does not match your signed-in account.' });
    }

    await db.run('DELETE FROM users WHERE id = ?', req.user.id);
    res.json({ deleted: true, message: 'Your account and all personal progress records have been permanently deleted.' });
  })
);

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

router.patch(
  '/profile',
  requireAuth,
  validateBody(profileUpdateSchema),
  asyncHandler(async (req, res) => {
    const data = req.validatedBody;
    const current = req.user;

    if (data.activeRoleId) {
      const exists = await db.get('SELECT id FROM career_roles WHERE id = ?', data.activeRoleId);
      if (!exists) {
        return res.status(400).json({ error: 'Selected career role was not found.' });
      }
    }

    const nextOnboarding =
      data.onboardingCompleted !== undefined ? db.bool(data.onboardingCompleted) : db.bool(Boolean(current.onboarding_completed));

    await db.run(
      `UPDATE users SET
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
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?`,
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
      nextOnboarding,
      data.weeklyHours ?? current.weekly_hours,
      data.activeRoleId ?? current.active_role_id,
      current.id
    );

    if (data.activeRoleId && data.activeRoleId !== current.active_role_id) {
      const roleRow = await db.get('SELECT role_name FROM career_roles WHERE id = ?', data.activeRoleId);
      await logUserActivity(
        current.id,
        'role_change',
        `Selected target role: ${roleRow?.role_name || data.activeRoleId}`,
        10
      );
    }

    const updated = await db.get('SELECT * FROM users WHERE id = ?', current.id);
    res.json({ user: sanitizeUser(updated) });
  })
);

router.patch(
  '/onboarding',
  requireAuth,
  validateBody(onboardingSchema),
  asyncHandler(async (req, res) => {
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
    const nextOnboardingDone = data.complete ? db.bool(true) : db.bool(Boolean(current.onboarding_completed));

    await db.run(
      `UPDATE users SET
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
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?`,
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

    const updated = await db.get('SELECT * FROM users WHERE id = ?', current.id);

    if (data.complete) {
      await generateBalancedWeeklyTasks(updated, { mode: 'rebalance' });
      await logUserActivity(current.id, 'onboarding_complete', `Completed guided onboarding (${nextRoleId})`, 15);
    }

    const recRole = await db.get(
      'SELECT id, role_name, difficulty, estimated_duration FROM career_roles WHERE id = ?',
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
  })
);

router.patch(
  '/mode',
  requireAuth,
  validateBody(modeSchema),
  asyncHandler(async (req, res) => {
    await db.run(
      'UPDATE users SET learning_mode = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      req.validatedBody.learningMode,
      req.user.id
    );
    const updated = await db.get('SELECT * FROM users WHERE id = ?', req.user.id);
    res.json({ user: sanitizeUser(updated) });
  })
);

export default router;
