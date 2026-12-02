import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { db, safeJsonParse } from '../db/adapter.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth, logUserActivity, isSafeHttpUrl } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { awardXpEvent, XP_REWARDS } from '../services/gamificationService.js';
import { scoreProjectsForUser } from '../services/recommendationEngine.js';

const router = express.Router();

// =========================================================================
// FEATURE 7: ENHANCED JOB DESCRIPTION SKILL-GAP SCANNER
// =========================================================================
const jdScanSchema = z.object({
  jobTitle: z.string().trim().min(2).max(120).default('Target Tech Intern'),
  description: z.string().trim().min(20, 'Paste full job description text (20+ chars)').max(10000),
});

function parseJobDescriptionText(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const experienceExpectations = [];
  const responsibilities = [];
  const requiredLines = [];
  const preferredLines = [];

  let currentSection = 'required';
  for (const line of lines) {
    const lower = line.toLowerCase();
    if (lower.includes('preferred') || lower.includes('nice to have') || lower.includes('bonus')) {
      currentSection = 'preferred';
    } else if (lower.includes('responsibilit') || lower.includes('what you will do') || lower.includes('duties')) {
      currentSection = 'responsibilities';
    } else if (lower.includes('require') || lower.includes('qualification') || lower.includes('must have')) {
      currentSection = 'required';
    }

    if (/\b(\d+\+?\s*(?:years?|yrs?)|b\.?tech|b\.?s\.?|bachelor|computer science|fresher|undergraduate|intern)\b/i.test(line)) {
      experienceExpectations.push(line.replace(/^[-*•]\s*/, ''));
    }

    if (currentSection === 'responsibilities' && (line.startsWith('-') || line.startsWith('•') || line.startsWith('*') || line.length > 35)) {
      responsibilities.push(line.replace(/^[-*•]\s*/, ''));
    } else if (currentSection === 'preferred') {
      preferredLines.push(line);
    } else {
      requiredLines.push(line);
    }
  }

  return {
    requiredText: requiredLines.join(' \n ').toLowerCase(),
    preferredText: preferredLines.join(' \n ').toLowerCase(),
    fullLower: text.toLowerCase(),
    experienceExpectations: experienceExpectations.slice(0, 5),
    responsibilities: responsibilities.slice(0, 6),
  };
}

router.post(
  '/jd-scan',
  requireAuth,
  validateBody(jdScanSchema),
  asyncHandler(async (req, res) => {
    const { jobTitle, description } = req.validatedBody;
    const parsed = parseJobDescriptionText(description);

    const activeRoleId = req.user.active_role_id || 'fullstack-web-developer';
    const allSkills = await db.all('SELECT * FROM skills ORDER BY sequence_order ASC');
    const sorted = [...allSkills].sort((a, b) =>
      a.role_id === activeRoleId && b.role_id !== activeRoleId ? -1 : b.role_id === activeRoleId && a.role_id !== activeRoleId ? 1 : 0
    );

    const userSkills = await db.all('SELECT * FROM user_skills WHERE user_id = ?', req.user.id);
    const userSkillMap = {};
    const userEvidenceMap = {};
    const uRowMap = new Map();
    for (const r of userSkills) {
      userSkillMap[r.skill_id] = r.status;
      userEvidenceMap[r.skill_id] = { validationTier: r.validation_tier || 'self_reported' };
      uRowMap.set(r.skill_id, r);
    }

    const SYNONYMS = {
      javascript: ['javascript', 'es6', 'js'],
      typescript: ['typescript', 'ts'],
      react: ['react', 'reactjs', 'react.js'],
      'node.js': ['node.js', 'nodejs', 'node'],
      'express.js': ['express', 'expressjs'],
      postgresql: ['postgres', 'postgresql'],
      sql: ['sql', 'mysql', 'sqlite'],
      python: ['python'],
      git: ['git', 'github'],
      docker: ['docker', 'containers'],
      kubernetes: ['kubernetes', 'k8s'],
      'rest apis': ['rest', 'restful', 'rest api'],
      html: ['html', 'html5'],
      css: ['css', 'css3', 'tailwind'],
      'data structures and algorithms': ['dsa', 'data structures', 'algorithms'],
    };

    const requiredMatchedConcepts = new Set();
    const requiredSkills = [];
    const preferredSkills = [];
    const extractedTechnologies = [];

    for (const sk of sorted) {
      const nameLower = sk.skill_name.toLowerCase();
      let conceptKey = null;

      if (new RegExp(`\\b${nameLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(parsed.fullLower)) {
        conceptKey = nameLower;
      } else {
        for (const [key, terms] of Object.entries(SYNONYMS)) {
          const relates = nameLower === key || nameLower.startsWith(`${key} `) || nameLower.includes(`(${key})`);
          if (relates && terms.some((t) => new RegExp(`\\b${t.replace('.', '\\.')}\\b`, 'i').test(parsed.fullLower))) {
            conceptKey = key;
            break;
          }
        }
      }

      if (!conceptKey || requiredMatchedConcepts.has(conceptKey)) continue;
      requiredMatchedConcepts.add(conceptKey);
      extractedTechnologies.push(sk.skill_name);

      const uEntry = uRowMap.get(sk.id);
      const status = uEntry?.status || 'Not Started';
      const tier = uEntry?.validation_tier || 'self_reported';
      const item = {
        skillId: sk.id,
        skillName: sk.skill_name,
        category: sk.category,
        status,
        validationTier: tier,
        isVerified: tier === 'assessment_verified' || tier === 'project_demonstrated',
      };

      const inPrefSection =
        parsed.preferredText.includes(conceptKey) && !parsed.requiredText.includes(conceptKey);
      if (inPrefSection) preferredSkills.push(item);
      else requiredSkills.push(item);
    }

    const allMentioned = [...requiredSkills, ...preferredSkills];
    const verifiedMatches = allMentioned.filter((s) => (s.status === 'Familiar' || s.status === 'Proficient') && s.isVerified);
    const selfReportedMatches = allMentioned.filter((s) => (s.status === 'Familiar' || s.status === 'Proficient') && !s.isVerified);
    const missingRequirements = allMentioned.filter((s) => s.status === 'Not Started' || s.status === 'Currently Learning');

    const fitPercent =
      requiredSkills.length > 0
        ? Math.round((requiredSkills.filter((s) => s.status === 'Familiar' || s.status === 'Proficient').length / requiredSkills.length) * 100)
        : allMentioned.length > 0
          ? Math.round(((verifiedMatches.length + selfReportedMatches.length) / allMentioned.length) * 100)
          : 0;

    // Recommend projects aligned to missing/mentioned skills
    const roleProjects = await db.all('SELECT * FROM projects WHERE role_id = ?', activeRoleId);
    const userProjectsRows = await db.all('SELECT project_id, status, repo_url FROM user_projects WHERE user_id = ?', req.user.id);
    const userProjMap = {};
    for (const p of userProjectsRows) userProjMap[p.project_id] = { status: p.status, repoUrl: p.repo_url };

    const scoredProjects = scoreProjectsForUser(
      roleProjects,
      userSkillMap,
      sorted.filter((s) => s.role_id === activeRoleId),
      userProjMap,
      userEvidenceMap,
      req.user.experience_level
    );

    const recommendedPrepTasks = [
      ...selfReportedMatches.slice(0, 3).map((s) => `Verify self-reported ${s.skillName} via quiz or mini-project`),
      ...missingRequirements.slice(0, 3).map((s) => `Study & practice missing requirement: ${s.skillName}`),
    ];

    const analysisResult = {
      jobTitle,
      extracted: {
        requiredSkills,
        preferredSkills,
        technologies: extractedTechnologies,
        experienceExpectations: parsed.experienceExpectations,
        responsibilities: parsed.responsibilities,
      },
      comparison: {
        fitPercent,
        verifiedMatches,
        selfReportedMatches,
        missingRequirements,
      },
      recommendedProjects: scoredProjects.slice(0, 2).map((p) => ({ id: p.id, title: p.title, difficulty: p.difficulty, matchPercentage: p.matchPercentage })),
      recommendedPrepTasks,
    };

    await db.run(
      'INSERT INTO jd_analyses (id, user_id, job_title, raw_description, extracted_data, fit_percent) VALUES (?, ?, ?, ?, ?, ?)',
      crypto.randomUUID(),
      req.user.id,
      jobTitle,
      description,
      JSON.stringify(analysisResult),
      fitPercent
    );

    res.status(201).json(analysisResult);
  })
);

router.get(
  '/jd-history',
  requireAuth,
  asyncHandler(async (req, res) => {
    const rows = await db.all(
      'SELECT id, job_title, fit_percent, extracted_data, created_at FROM jd_analyses WHERE user_id = ? ORDER BY created_at DESC LIMIT 10',
      req.user.id
    );
    res.json({
      history: rows.map((r) => ({
        id: r.id,
        jobTitle: r.job_title,
        fitPercent: r.fit_percent,
        extracted: safeJsonParse(r.extracted_data, {}),
        createdAt: r.created_at,
      })),
    });
  })
);

// =========================================================================
// FEATURE 8: SHAREABLE SKILL PASSPORT (Privacy-Controlled)
// =========================================================================
const passportSettingsSchema = z.object({
  passportPublic: z.boolean(),
  passportShowProjects: z.boolean().optional(),
  passportShowScores: z.boolean().optional(),
  passportSlug: z
    .string()
    .trim()
    .min(3)
    .max(48)
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens')
    .optional(),
});

async function buildPassportPayload(user, { includePrivate = false } = {}) {
  const role = await db.get('SELECT role_name FROM career_roles WHERE id = ?', user.active_role_id || 'fullstack-web-developer');
  const [skills, projects, achievements, codingCountRow, debugCountRow, reviewsCountRow] = await Promise.all([
    db.all(
      `SELECT us.*, s.skill_name, s.category, s.importance_level
       FROM user_skills us JOIN skills s ON s.id = us.skill_id
       WHERE us.user_id = ? AND us.status != 'Not Started'
       ORDER BY us.validation_tier DESC, us.updated_at DESC`,
      user.id
    ),
    db.all(
      `SELECT up.*, p.title, p.difficulty, p.technologies
       FROM user_projects up JOIN projects p ON p.id = up.project_id
       WHERE up.user_id = ? AND up.status = 'Completed'`,
      user.id
    ),
    db.all('SELECT badge_key, title, description, tier, unlocked_at FROM user_achievements WHERE user_id = ? ORDER BY unlocked_at DESC', user.id),
    db.get("SELECT COUNT(*) AS cnt FROM coding_submissions WHERE user_id = ? AND execution_status = 'accepted'", user.id),
    db.get('SELECT COUNT(*) AS cnt FROM debugging_submissions WHERE user_id = ? AND code_correct = ?', user.id, db.bool(true)),
    db.get('SELECT COUNT(*) AS cnt FROM project_reviews WHERE user_id = ?', user.id),
  ]);

  const showProjects = includePrivate || user.passport_show_projects === undefined || Boolean(user.passport_show_projects);
  const showScores = includePrivate || user.passport_show_scores === undefined || Boolean(user.passport_show_scores);

  return {
    owner: {
      name: user.name,
      academicYear: user.academic_year,
      department: user.department,
      college: includePrivate ? user.college : undefined,
      targetRole: role?.role_name || 'Technology Track',
      level: Number(user.level || 1),
      xpTotal: showScores ? Number(user.xp_total || 0) : undefined,
      streakCount: Number(user.streak_count || 0),
    },
    privacy: {
      passportSlug: user.passport_slug || null,
      passportPublic: Boolean(user.passport_public),
      passportShowProjects: user.passport_show_projects === undefined ? true : Boolean(user.passport_show_projects),
      passportShowScores: user.passport_show_scores === undefined ? true : Boolean(user.passport_show_scores),
    },
    verifiedSkills: skills.map((s) => ({
      skillId: s.skill_id,
      skillName: s.skill_name,
      category: s.category,
      status: s.status,
      validationTier: s.validation_tier || 'self_reported',
      verificationMethod:
        s.validation_tier === 'project_demonstrated'
          ? 'Practical Exercise + Project Evidence'
          : s.validation_tier === 'assessment_verified'
            ? 'Server-Graded Knowledge Check'
            : 'Self-Reported',
      quizScore: showScores ? s.quiz_score : null,
      verifiedAt: s.updated_at,
    })),
    demonstratedProjects: showProjects
      ? projects.map((p) => ({
          id: p.project_id,
          title: p.title,
          difficulty: p.difficulty,
          technologies: safeJsonParse(p.technologies, []),
          repoUrl: p.repo_url,
          liveUrl: p.live_url || '',
          completedAt: p.updated_at,
        }))
      : [],
    achievements,
    codingPerformance: {
      acceptedCodingSolutions: Number(codingCountRow?.cnt || 0),
      debuggingChallengesSolved: Number(debugCountRow?.cnt || 0),
      projectReviewsCompleted: Number(reviewsCountRow?.cnt || 0),
    },
  };
}

router.get(
  '/passport/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const payload = await buildPassportPayload(req.user, { includePrivate: true });
    res.json(payload);
  })
);

router.patch(
  '/passport/settings',
  requireAuth,
  validateBody(passportSettingsSchema),
  asyncHandler(async (req, res) => {
    const { passportPublic, passportShowProjects, passportShowScores, passportSlug } = req.validatedBody;
    let slug = passportSlug || req.user.passport_slug;
    if (!slug) {
      const cleanName = req.user.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 20);
      slug = `${cleanName || 'student'}-${req.user.id.slice(0, 6)}`;
    }

    const conflict = await db.get(
      'SELECT id FROM users WHERE passport_slug = ? AND id != ?',
      slug,
      req.user.id
    );
    if (conflict) {
      return res.status(409).json({ error: 'That public Skill Passport slug is already taken.' });
    }

    await db.run(
      `UPDATE users SET
        passport_slug = ?,
        passport_public = ?,
        passport_show_projects = ?,
        passport_show_scores = ?,
        updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      slug,
      db.bool(passportPublic),
      db.bool(passportShowProjects ?? (req.user.passport_show_projects === undefined ? true : Boolean(req.user.passport_show_projects))),
      db.bool(passportShowScores ?? (req.user.passport_show_scores === undefined ? true : Boolean(req.user.passport_show_scores))),
      req.user.id
    );

    const updated = await db.get('SELECT * FROM users WHERE id = ?', req.user.id);
    const payload = await buildPassportPayload(updated, { includePrivate: true });
    res.json(payload);
  })
);

router.get(
  '/passport/public/:slug',
  asyncHandler(async (req, res) => {
    const user = await db.get('SELECT * FROM users WHERE passport_slug = ?', req.params.slug);
    if (!user || !user.passport_public) {
      return res.status(404).json({ error: 'Skill Passport not found or set to private by its owner.' });
    }
    const payload = await buildPassportPayload(user, { includePrivate: false });
    res.json(payload);
  })
);

// =========================================================================
// FEATURE 9: TRANSPARENT PROJECT REVIEWER
// =========================================================================
const projectReviewSchema = z.object({
  projectId: z.string().optional(),
  title: z.string().trim().min(3).max(120),
  repoUrl: z.string().trim().min(8).refine(isSafeHttpUrl, 'Valid http(s) GitHub/repo URL required'),
  liveUrl: z.string().trim().refine(isSafeHttpUrl, 'Valid http(s) deployment URL required').optional().default(''),
  screenshotUrl: z.string().trim().refine(isSafeHttpUrl, 'Valid http(s) screenshot URL required').optional().default(''),
  description: z.string().trim().min(20, 'Describe architecture, features, and error handling (20+ chars)').max(4000),
});

router.get(
  '/reviews',
  requireAuth,
  asyncHandler(async (req, res) => {
    const rows = await db.all(
      'SELECT * FROM project_reviews WHERE user_id = ? ORDER BY created_at DESC LIMIT 15',
      req.user.id
    );
    res.json({
      reviews: rows.map((r) => ({
        id: r.id,
        projectId: r.project_id,
        title: r.title,
        repoUrl: r.repo_url,
        liveUrl: r.live_url,
        screenshotUrl: r.screenshot_url,
        rubricScores: safeJsonParse(r.rubric_scores, {}),
        overallScore: r.overall_rubric_score,
        inspectionStatus: r.inspection_status,
        feedbackItems: safeJsonParse(r.feedback_items, []),
        improvementTasks: safeJsonParse(r.improvement_tasks, []),
        createdAt: r.created_at,
      })),
    });
  })
);

router.post(
  '/reviews',
  requireAuth,
  validateBody(projectReviewSchema),
  asyncHandler(async (req, res) => {
    const { projectId = null, title, repoUrl, liveUrl = '', screenshotUrl = '', description } = req.validatedBody;
    const descLower = description.toLowerCase();

    const rubric = {
      functionality: descLower.length >= 60 ? 80 : 60,
      codeStructure: /\b(modular|route|component|service|schema|database|api|controller)\b/i.test(descLower) ? 85 : 65,
      documentation: /\b(readme|setup|install|env|usage|docs)\b/i.test(descLower) ? 85 : 55,
      errorHandling: /\b(error|validation|zod|try|catch|400|401|edge case|fallback)\b/i.test(descLower) ? 85 : 50,
      readability: /\b(typescript|lint|test|clean|typed)\b/i.test(descLower) ? 80 : 65,
      completeness: (liveUrl ? 20 : 0) + (screenshotUrl ? 15 : 0) + 55,
    };

    const feedbackItems = [];
    const improvementTasks = [];

    if (!liveUrl) {
      feedbackItems.push('No live deployment URL provided.');
      improvementTasks.push('Deploy to Vercel/Render/Netlify and attach the live link.');
    } else {
      feedbackItems.push('Includes live deployment URL for direct reviewer testing.');
    }

    if (!screenshotUrl) {
      improvementTasks.push('Add UI screenshots showing core user workflows.');
    }

    if (rubric.errorHandling < 70) {
      feedbackItems.push('Description does not specify input validation or error-handling strategy.');
      improvementTasks.push('Document validation rules, loading states, and failure fallbacks cleanly.');
    }
    if (rubric.documentation < 70) {
      improvementTasks.push('Include clear README setup steps, required environment variables, and architecture diagram.');
    }

    feedbackItems.push(
      'Transparency Notice: Rubric scores reflect submitted metadata and description analysis (`rubric_self_check`); full repository source code was not executed or audited.'
    );

    const overallScore = Math.round(
      Object.values(rubric).reduce((sum, v) => sum + v, 0) / Object.keys(rubric).length
    );

    const revId = crypto.randomUUID();
    await db.run(
      `INSERT INTO project_reviews (
        id, user_id, project_id, title, repo_url, live_url, screenshot_url, description,
        rubric_scores, overall_rubric_score, inspection_status, feedback_items, improvement_tasks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'rubric_self_check', ?, ?)`,
      revId,
      req.user.id,
      projectId,
      title,
      repoUrl,
      liveUrl,
      screenshotUrl,
      description,
      JSON.stringify(rubric),
      overallScore,
      JSON.stringify(feedbackItems),
      JSON.stringify(improvementTasks)
    );

    await logUserActivity(req.user.id, 'project_review', `Submitted project review for ${title}`, 20);
    const xpGrant = await awardXpEvent(
      req.user.id,
      `proj_review:${title.toLowerCase().slice(0, 40)}`,
      'project_review',
      XP_REWARDS.PROJECT_REVIEW,
      `Submitted project rubric review: ${title}`
    );

    res.status(201).json({
      id: revId,
      title,
      rubricScores: rubric,
      overallScore,
      inspectionStatus: 'rubric_self_check',
      feedbackItems,
      improvementTasks,
      xpAwarded: xpGrant.xpAdded,
    });
  })
);

// =========================================================================
// FEATURE 10: AI MOCK INTERVIEW SESSIONS
// =========================================================================
const interviewStartSchema = z.object({
  mode: z.enum(['standard', 'timed']).default('standard'),
  durationMinutes: z.coerce.number().int().min(10).max(60).default(20),
});

const interviewSubmitSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string(),
        answerText: z.string().trim().max(3000),
      })
    )
    .min(1),
});

router.get(
  '/interviews',
  requireAuth,
  asyncHandler(async (req, res) => {
    const rows = await db.all(
      'SELECT * FROM mock_interview_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 10',
      req.user.id
    );
    res.json({
      sessions: rows.map((r) => ({
        id: r.id,
        roleId: r.role_id,
        mode: r.mode,
        durationMinutes: r.duration_minutes,
        questions: safeJsonParse(r.questions, []),
        answers: safeJsonParse(r.answers, []),
        feedbackSummary: safeJsonParse(r.feedback_summary, {}),
        weakTopics: safeJsonParse(r.weak_topics, []),
        createdAt: r.created_at,
      })),
    });
  })
);

router.post(
  '/interviews/start',
  requireAuth,
  validateBody(interviewStartSchema),
  asyncHandler(async (req, res) => {
    const roleId = req.user.active_role_id || 'fullstack-web-developer';
    const role = await db.get('SELECT role_name FROM career_roles WHERE id = ?', roleId);
    const skills = await db.all(
      'SELECT id, skill_name, category FROM skills WHERE role_id = ? ORDER BY importance_weight DESC, sequence_order ASC LIMIT 3',
      roleId
    );
    const roleName = role?.role_name || 'Software Engineering';

    const questions = [
      {
        id: 'iv-tech-1',
        type: 'Technical',
        topic: skills[0]?.skill_name || 'Core Architecture',
        prompt: `Explain how ${skills[0]?.skill_name || 'your primary framework'} works in a real ${roleName} project and describe one common pitfall you avoid.`,
        expectedSignals: ['trade-off', 'error', 'example', 'performance', 'state', 'security'],
      },
      {
        id: 'iv-code-1',
        type: 'Coding & Complexity',
        topic: 'Algorithms & Complexity',
        prompt: `How would you optimize an O(n^2) lookup loop using a hash map or index, and what are the time/space trade-offs?`,
        expectedSignals: ['O(n)', 'space', 'hash', 'map', 'lookup', 'trade-off'],
      },
      {
        id: 'iv-hr-1',
        type: 'HR / Behavioral (STAR)',
        topic: 'Communication & Ownership',
        prompt: `Tell me about a tough bug or tight deadline you faced in a student project. What action did you take and what changed afterward?`,
        expectedSignals: ['situation', 'task', 'action', 'result', 'test', 'learned'],
      },
    ];

    const sessionId = crypto.randomUUID();
    await db.run(
      `INSERT INTO mock_interview_sessions (id, user_id, role_id, mode, duration_minutes, questions)
       VALUES (?, ?, ?, ?, ?, ?)`,
      sessionId,
      req.user.id,
      roleId,
      req.validatedBody.mode,
      req.validatedBody.durationMinutes,
      JSON.stringify(questions)
    );

    res.status(201).json({
      sessionId,
      roleName,
      mode: req.validatedBody.mode,
      durationMinutes: req.validatedBody.durationMinutes,
      disclaimer: 'Practice Feedback Only: Responses are evaluated by a structured rubric heuristic, not an official objective test.',
      questions,
    });
  })
);

router.post(
  '/interviews/:sessionId/submit',
  requireAuth,
  validateBody(interviewSubmitSchema),
  asyncHandler(async (req, res) => {
    const session = await db.get(
      'SELECT * FROM mock_interview_sessions WHERE id = ? AND user_id = ?',
      req.params.sessionId,
      req.user.id
    );
    if (!session) return res.status(404).json({ error: 'Interview session not found.' });

    const questions = safeJsonParse(session.questions, []);
    const ansMap = new Map(req.validatedBody.answers.map((a) => [a.questionId, a.answerText]));

    const itemFeedback = [];
    const weakTopics = [];

    for (const q of questions) {
      const text = (ansMap.get(q.id) || '').trim();
      const lower = text.toLowerCase();
      const words = text.split(/\s+/).filter(Boolean).length;
      const signals = (q.expectedSignals || []).filter((sig) => lower.includes(sig.toLowerCase()));

      let quality = 'Needs Detail';
      let tip = `Elaborate further (~50+ words) covering concrete examples and ${q.expectedSignals?.slice(0, 3).join(', ')}.`;
      if (words >= 35 && signals.length >= 2) {
        quality = 'Strong Practice Answer';
        tip = 'Clear structure and relevant technical/STAR signals included.';
      } else if (words >= 15 && signals.length >= 1) {
        quality = 'Developing Answer';
        tip = `Good start; strengthen by explicitly discussing ${q.expectedSignals?.filter((s) => !signals.includes(s)).slice(0, 2).join(' and ')}.`;
      } else {
        weakTopics.push(q.topic);
      }

      itemFeedback.push({
        questionId: q.id,
        topic: q.topic,
        type: q.type,
        qualityLabel: quality,
        wordCount: words,
        matchedSignals: signals,
        coachingTip: tip,
      });
    }

    const summary = {
      evaluationType: 'Heuristic Practice Coaching (Not an Objective Exam Score)',
      strongCount: itemFeedback.filter((f) => f.qualityLabel === 'Strong Practice Answer').length,
      totalQuestions: questions.length,
      itemFeedback,
      recommendations:
        weakTopics.length > 0
          ? [`Revise weak interview topics: ${weakTopics.join(', ')}`]
          : ['Great baseline structure! Practice delivering these aloud under timed conditions.'],
    };

    await db.run(
      `UPDATE mock_interview_sessions SET answers = ?, feedback_summary = ?, weak_topics = ? WHERE id = ? AND user_id = ?`,
      JSON.stringify(req.validatedBody.answers),
      JSON.stringify(summary),
      JSON.stringify(weakTopics),
      session.id,
      req.user.id
    );

    await logUserActivity(req.user.id, 'mock_interview', `Completed mock interview session (${questions.length} prompts)`, session.duration_minutes);
    const xpGrant = await awardXpEvent(
      req.user.id,
      `interview:${session.id}`,
      'mock_interview',
      XP_REWARDS.MOCK_INTERVIEW,
      'Completed career mock interview practice'
    );

    res.json({
      sessionId: session.id,
      summary,
      weakTopics,
      xpAwarded: xpGrant.xpAdded,
    });
  })
);

export default router;
