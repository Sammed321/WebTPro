import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { db, safeJsonParse } from '../db/adapter.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth, logUserActivity } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { executeInIsolatedSandbox } from '../services/codeExecutionService.js';
import { awardXpEvent, getLocalDateStr, XP_REWARDS } from '../services/gamificationService.js';

const router = express.Router();

const codingSubmitSchema = z.object({
  language: z.enum(['javascript', 'python', 'java', 'cpp', 'sql']),
  code: z.string().min(1, 'Code submission cannot be empty').max(20000),
  timeTakenSeconds: z.coerce.number().int().min(0).max(7200).optional().default(0),
});

const debugSubmitSchema = z.object({
  submittedCode: z.string().min(5, 'Submitted fix cannot be empty').max(15000),
  explanationText: z.string().trim().min(10, 'Explain the root cause in at least 10 characters').max(1500),
});

const reviewSubmitSchema = z.object({
  isCorrect: z.boolean(),
  confidenceRating: z.coerce.number().int().min(1).max(5).default(3),
});

// =========================================================================
// CODING ARENA
// =========================================================================
router.get(
  '/problems',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { roleId, category, difficulty } = req.query;
    let problems = await db.all('SELECT * FROM coding_problems');
    const subs = await db.all(
      'SELECT problem_id, execution_status, attempt_number, created_at FROM coding_submissions WHERE user_id = ? ORDER BY created_at DESC',
      req.user.id
    );

    const subMap = new Map();
    for (const s of subs) {
      if (!subMap.has(s.problem_id)) {
        subMap.set(s.problem_id, {
          attempts: 0,
          accepted: false,
          lastStatus: s.execution_status,
        });
      }
      const entry = subMap.get(s.problem_id);
      entry.attempts += 1;
      if (s.execution_status === 'accepted') entry.accepted = true;
    }

    if (roleId && roleId !== 'All') {
      problems = problems.filter((p) => p.role_id === String(roleId));
    }
    if (category && category !== 'All') {
      problems = problems.filter((p) => p.category === String(category));
    }
    if (difficulty && difficulty !== 'All') {
      problems = problems.filter((p) => p.difficulty === String(difficulty));
    }

    const sandboxConfigured = Boolean(process.env.JUDGE0_API_URL || process.env.CODE_RUNNER_URL);

    res.json({
      sandboxConfigured,
      executionModeNotice: sandboxConfigured
        ? 'Connected to isolated external sandbox judge.'
        : 'External sandbox judge (JUDGE0_API_URL / CODE_RUNNER_URL) is pending configuration. Static syntax checks run safely without executing user code inside Express.',
      problems: problems.map((p) => {
        const st = subMap.get(p.id) || { attempts: 0, accepted: false, lastStatus: 'unattempted' };
        return {
          id: p.id,
          roleId: p.role_id,
          category: p.category,
          difficulty: p.difficulty,
          title: p.title,
          relatedSkillIds: safeJsonParse(p.related_skill_ids, []),
          milestoneKey: p.milestone_key,
          userProgress: st,
        };
      }),
    });
  })
);

router.get(
  '/problems/:problemId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const row = await db.get('SELECT * FROM coding_problems WHERE id = ?', req.params.problemId);
    if (!row) return res.status(404).json({ error: 'Coding problem not found.' });

    const history = await db.all(
      'SELECT id, language, execution_status, passed_tests, total_tests, failed_case_summary, time_taken_seconds, attempt_number, sandbox_provider, created_at FROM coding_submissions WHERE user_id = ? AND problem_id = ? ORDER BY created_at DESC LIMIT 10',
      req.user.id,
      row.id
    );

    const hiddenTests = safeJsonParse(row.hidden_tests, []);

    res.json({
      sandboxConfigured: Boolean(process.env.JUDGE0_API_URL || process.env.CODE_RUNNER_URL),
      problem: {
        id: row.id,
        roleId: row.role_id,
        category: row.category,
        difficulty: row.difficulty,
        title: row.title,
        statement: row.statement,
        examples: safeJsonParse(row.examples, []),
        constraints: safeJsonParse(row.constraints, []),
        starterCode: safeJsonParse(row.starter_code, {}),
        visibleTests: safeJsonParse(row.visible_tests, []),
        hiddenTestsCount: hiddenTests.length,
        hints: safeJsonParse(row.hints, []),
        expectedOutput: row.expected_output,
        editorial: row.editorial,
        relatedSkillIds: safeJsonParse(row.related_skill_ids, []),
        milestoneKey: row.milestone_key,
      },
      submissions: history,
    });
  })
);

router.post(
  '/problems/:problemId/submit',
  requireAuth,
  validateBody(codingSubmitSchema),
  asyncHandler(async (req, res) => {
    const row = await db.get('SELECT * FROM coding_problems WHERE id = ?', req.params.problemId);
    if (!row) return res.status(404).json({ error: 'Coding problem not found.' });

    const problem = {
      id: row.id,
      title: row.title,
      difficulty: row.difficulty,
      starterCode: safeJsonParse(row.starter_code, {}),
      visibleTests: safeJsonParse(row.visible_tests, []),
      hiddenTests: safeJsonParse(row.hidden_tests, []),
      expectedOutput: row.expected_output,
    };

    const { language, code, timeTakenSeconds } = req.validatedBody;
    const prevCountRow = await db.get(
      'SELECT COUNT(*) AS cnt FROM coding_submissions WHERE user_id = ? AND problem_id = ?',
      req.user.id,
      row.id
    );
    const attemptNumber = Number(prevCountRow?.cnt || 0) + 1;

    const execRes = await executeInIsolatedSandbox({ problem, language, code });

    if (execRes.executionStatus === 'invalid_input') {
      return res.status(400).json({
        error: execRes.message,
        executionStatus: execRes.executionStatus,
        sandboxConfigured: execRes.sandboxConfigured,
      });
    }

    const subId = crypto.randomUUID();
    await db.run(
      `INSERT INTO coding_submissions (
        id, user_id, problem_id, language, code, execution_status, passed_tests, total_tests,
        failed_case_summary, time_taken_seconds, attempt_number, sandbox_provider
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      subId,
      req.user.id,
      row.id,
      language,
      code,
      execRes.executionStatus,
      execRes.passedTests,
      execRes.totalTests,
      execRes.failedCaseSummary,
      timeTakenSeconds,
      attemptNumber,
      execRes.sandboxProvider
    );

    await logUserActivity(
      req.user.id,
      'coding_submission',
      `Submitted ${row.title} (${language}, ${execRes.executionStatus})`,
      Math.max(10, Math.round(timeTakenSeconds / 60) || 15)
    );

    let xpAwarded = 0;
    if (execRes.executionStatus === 'accepted') {
      const reward =
        row.difficulty === 'Hard'
          ? XP_REWARDS.CODING_HARD
          : row.difficulty === 'Medium'
            ? XP_REWARDS.CODING_MEDIUM
            : XP_REWARDS.CODING_EASY;
      const grant = await awardXpEvent(
        req.user.id,
        `coding_accept:${row.id}`,
        'coding_accepted',
        reward,
        `Solved ${row.title} (${row.difficulty})`
      );
      xpAwarded = grant.xpAdded;
    } else if (execRes.executionStatus === 'failed') {
      const todayLocal = getLocalDateStr(new Date(), req.user.timezone || 'UTC');
      await db.run(
        `INSERT INTO revision_items (id, user_id, source_type, item_key, prompt, answer_key, hint, next_review_date)
         VALUES (?, ?, 'coding_failed', ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, item_key) DO UPDATE SET next_review_date = excluded.next_review_date`,
        crypto.randomUUID(),
        req.user.id,
        `coding:${row.id}`,
        `[Coding Review] ${row.title} (${row.category})`,
        row.editorial,
        safeJsonParse(row.hints, [])[0] || '',
        todayLocal
      );
    }

    res.status(201).json({
      submissionId: subId,
      attemptNumber,
      xpAwarded,
      ...execRes,
    });
  })
);

// =========================================================================
// DEBUGGING ARENA
// =========================================================================
router.get(
  '/debug',
  requireAuth,
  asyncHandler(async (req, res) => {
    const problems = await db.all('SELECT * FROM debugging_problems');
    const subs = await db.all(
      'SELECT problem_id, code_correct, explanation_score, created_at FROM debugging_submissions WHERE user_id = ? ORDER BY created_at DESC',
      req.user.id
    );
    const byProb = new Map();
    for (const s of subs) {
      if (!byProb.has(s.problem_id)) byProb.set(s.problem_id, s);
    }

    res.json({
      problems: problems.map((p) => {
        const latest = byProb.get(p.id);
        return {
          id: p.id,
          roleId: p.role_id,
          language: p.language,
          difficulty: p.difficulty,
          title: p.title,
          buggyCode: p.buggy_code,
          brokenBehavior: p.broken_behavior,
          hints: safeJsonParse(p.hints, []),
          relatedSkillIds: safeJsonParse(p.related_skill_ids, []),
          userProgress: latest
            ? {
                solved: Boolean(latest.code_correct),
                explanationScore: latest.explanation_score,
              }
            : { solved: false, explanationScore: 0 },
        };
      }),
    });
  })
);

router.post(
  '/debug/:problemId/submit',
  requireAuth,
  validateBody(debugSubmitSchema),
  asyncHandler(async (req, res) => {
    const row = await db.get('SELECT * FROM debugging_problems WHERE id = ?', req.params.problemId);
    if (!row) return res.status(404).json({ error: 'Debugging challenge not found.' });

    const { submittedCode, explanationText } = req.validatedBody;
    const fixPatterns = safeJsonParse(row.expected_fix_patterns, []);
    const causeKeywords = safeJsonParse(row.cause_keywords, []);

    const codeMatches = fixPatterns.some((pat) => new RegExp(pat, 'i').test(submittedCode));
    const differsFromBuggy = submittedCode.trim() !== row.buggy_code.trim();
    const codeCorrect = Boolean(codeMatches && differsFromBuggy);

    const expLower = explanationText.toLowerCase();
    const matchedKeywords = causeKeywords.filter((kw) => expLower.includes(kw.toLowerCase()));
    const explanationScore =
      causeKeywords.length > 0
        ? Math.min(100, Math.round((matchedKeywords.length / Math.min(3, causeKeywords.length)) * 100))
        : 50;

    const feedback =
      `Code Fix Check: ${codeCorrect ? 'Looks accurate! Matches expected fix pattern.' : 'Patch still misses the expected fix pattern.'} ` +
      `Cause Explanation: ${explanationScore}% key-concept coverage (${matchedKeywords.length} matched concept(s)).`;

    await db.run(
      `INSERT INTO debugging_submissions (
        id, user_id, problem_id, submitted_code, explanation_text, code_correct, explanation_score, feedback
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      crypto.randomUUID(),
      req.user.id,
      row.id,
      submittedCode,
      explanationText,
      db.bool(codeCorrect),
      explanationScore,
      feedback
    );

    await logUserActivity(req.user.id, 'debugging_submission', `Attempted debugging challenge: ${row.title}`, 15);

    let xpAwarded = 0;
    if (codeCorrect) {
      const grant = await awardXpEvent(
        req.user.id,
        `debug_solve:${row.id}`,
        'debugging_solved',
        XP_REWARDS.DEBUG_SOLVED,
        `Fixed debugging challenge: ${row.title}`
      );
      xpAwarded = grant.xpAdded;
    }

    res.json({
      codeCorrect,
      explanationScore,
      matchedConcepts: matchedKeywords,
      feedback,
      referenceExplanation: row.reference_explanation,
      referencePatch: codeCorrect ? row.reference_patch : null,
      xpAwarded,
    });
  })
);

// =========================================================================
// SMART REVISION ENGINE (Spaced Repetition SM-2)
// =========================================================================
async function syncRevisionQueueForUser(user) {
  const todayLocal = getLocalDateStr(new Date(), user.timezone || 'UTC');
  const weakSkills = await db.all(
    `SELECT us.skill_id, us.status, us.quiz_score, s.skill_name, s.description
     FROM user_skills us
     JOIN skills s ON s.id = us.skill_id
     WHERE us.user_id = ? AND (us.status IN ('Currently Learning', 'Familiar') OR (us.quiz_score IS NOT NULL AND us.quiz_score < 80))`,
    user.id
  );

  for (const ws of weakSkills.slice(0, 6)) {
    await db.run(
      `INSERT INTO revision_items (id, user_id, source_type, item_key, skill_id, prompt, answer_key, hint, next_review_date)
       VALUES (?, ?, 'weak_skill', ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, item_key) DO NOTHING`,
      crypto.randomUUID(),
      user.id,
      `weak:${ws.skill_id}`,
      ws.skill_id,
      `[${ws.skill_name}] Summarize the core purpose & common pitfalls of ${ws.skill_name}.`,
      ws.description,
      `Status: ${ws.status}${ws.quiz_score !== null ? ` · Last Quiz: ${ws.quiz_score}%` : ''}`,
      todayLocal
    );
  }
}

router.get(
  '/revision',
  requireAuth,
  asyncHandler(async (req, res) => {
    await syncRevisionQueueForUser(req.user);
    const todayLocal = getLocalDateStr(new Date(), req.user.timezone || 'UTC');

    const items = await db.all(
      'SELECT * FROM revision_items WHERE user_id = ? ORDER BY next_review_date ASC',
      req.user.id
    );
    const attempts = await db.all(
      'SELECT ra.*, ri.prompt FROM revision_attempts ra JOIN revision_items ri ON ri.id = ra.revision_item_id WHERE ra.user_id = ? ORDER BY ra.reviewed_at DESC LIMIT 20',
      req.user.id
    );

    const dueItems = items.filter((i) => String(i.next_review_date).slice(0, 10) <= todayLocal);
    const totalAttempts = attempts.length;
    const correctAttempts = attempts.filter((a) => Boolean(a.is_correct)).length;

    res.json({
      todayLocal,
      dueCount: dueItems.length,
      totalCards: items.length,
      accuracyPercent: totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0,
      items: items.map((i) => ({
        id: i.id,
        sourceType: i.source_type,
        skillId: i.skill_id,
        prompt: i.prompt,
        answerKey: i.answer_key,
        hint: i.hint,
        intervalDays: i.interval_days,
        repetitions: i.repetitions,
        lastAccuracy: i.last_accuracy,
        nextReviewDate: String(i.next_review_date).slice(0, 10),
        isDue: String(i.next_review_date).slice(0, 10) <= todayLocal,
      })),
      recentAttempts: attempts,
    });
  })
);

router.post(
  '/revision/:itemId/review',
  requireAuth,
  validateBody(reviewSubmitSchema),
  asyncHandler(async (req, res) => {
    const item = await db.get(
      'SELECT * FROM revision_items WHERE id = ? AND user_id = ?',
      req.params.itemId,
      req.user.id
    );
    if (!item) return res.status(404).json({ error: 'Revision card not found.' });

    const { isCorrect, confidenceRating } = req.validatedBody;
    const prevReps = Number(item.repetitions || 0);
    const prevInterval = Number(item.interval_days || 1);
    const prevEase = Number(item.ease_factor || 2.5);

    // SM-2 spaced repetition interval update
    let nextReps = isCorrect ? prevReps + 1 : 0;
    let nextInterval = 1;
    if (isCorrect) {
      if (nextReps === 1) nextInterval = 1;
      else if (nextReps === 2) nextInterval = 3;
      else nextInterval = Math.round(prevInterval * prevEase);
    }
    const nextEase = Math.max(1.3, Number((prevEase + (0.1 - (5 - confidenceRating) * 0.08)).toFixed(2)));

    const tz = req.user.timezone || 'UTC';
    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + nextInterval);
    const nextReviewIso = getLocalDateStr(nextDate, tz);
    const todayLocal = getLocalDateStr(new Date(), tz);

    await db.transaction(async (tx) => {
      await tx.run(
        `UPDATE revision_items SET
          interval_days = ?, ease_factor = ?, repetitions = ?, last_accuracy = ?, next_review_date = ?, last_reviewed_at = CURRENT_TIMESTAMP
         WHERE id = ? AND user_id = ?`,
        nextInterval,
        nextEase,
        nextReps,
        isCorrect ? 100 : 0,
        nextReviewIso,
        item.id,
        req.user.id
      );

      await tx.run(
        'INSERT INTO revision_attempts (id, user_id, revision_item_id, is_correct, confidence_rating) VALUES (?, ?, ?, ?, ?)',
        crypto.randomUUID(),
        req.user.id,
        item.id,
        tx.bool(isCorrect),
        confidenceRating
      );
    });

    await logUserActivity(req.user.id, 'revision_review', `Reviewed spaced repetition card (${isCorrect ? 'Recalled' : 'Needs Review'})`, 10);

    const xpGrant = await awardXpEvent(
      req.user.id,
      `revision:${todayLocal}:${item.id}`,
      'spaced_repetition',
      XP_REWARDS.REVISION_SESSION,
      'Completed spaced repetition revision card'
    );

    res.json({
      id: item.id,
      nextIntervalDays: nextInterval,
      nextReviewDate: nextReviewIso,
      xpAwarded: xpGrant.xpAdded,
    });
  })
);

export default router;
