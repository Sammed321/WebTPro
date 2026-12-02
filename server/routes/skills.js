import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { db, safeJsonParse } from '../db/adapter.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { optionalAuth, requireAuth, logUserActivity, isSafeHttpUrl } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { getSkillCurriculum } from '../db/skillLibraryData.js';
import { awardXpEvent, getLocalDateStr, XP_REWARDS } from '../services/gamificationService.js';

const router = express.Router();

const quizSubmitSchema = z.object({
  answers: z.array(z.number().int().min(0).max(5)).min(1),
  questionIds: z.array(z.string()).optional(),
});

const evidenceSchema = z.object({
  practicalDone: z.boolean().optional(),
  miniProjectDone: z.boolean().optional(),
  evidenceNote: z.string().max(400).optional(),
  evidenceUrl: z
    .string()
    .trim()
    .refine(isSafeHttpUrl, 'Enter a valid http(s) evidence URL or leave blank')
    .optional(),
  status: z.enum(['Not Started', 'Currently Learning', 'Familiar', 'Proficient']).optional(),
});

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { roleId, category, q } = req.query;
    const roles = await db.all('SELECT id, role_name FROM career_roles');
    const roleMap = new Map(roles.map((r) => [r.id, r.role_name]));

    let skills = await db.all('SELECT * FROM skills ORDER BY role_id ASC, sequence_order ASC');

    const userSkillMap = new Map();
    const bookmarkSet = new Set();
    if (req.user) {
      const uRows = await db.all('SELECT * FROM user_skills WHERE user_id = ?', req.user.id);
      for (const r of uRows) userSkillMap.set(r.skill_id, r);

      const bRows = await db.all('SELECT skill_id FROM user_skill_bookmarks WHERE user_id = ?', req.user.id);
      for (const b of bRows) bookmarkSet.add(b.skill_id);
    }

    if (roleId && roleId !== 'All') {
      skills = skills.filter((s) => s.role_id === String(roleId));
    }
    if (category && category !== 'All') {
      skills = skills.filter((s) => s.category === String(category));
    }
    if (q && String(q).trim()) {
      const query = String(q).trim().toLowerCase();
      skills = skills.filter(
        (s) =>
          s.skill_name.toLowerCase().includes(query) ||
          s.description.toLowerCase().includes(query) ||
          s.category.toLowerCase().includes(query)
      );
    }

    res.json({
      skills: skills.map((s) => {
        const us = userSkillMap.get(s.id);
        const curriculumMeta = getSkillCurriculum(s, { role_name: roleMap.get(s.role_id) || s.role_id });
        return {
          id: s.id,
          roleId: s.role_id,
          roleName: roleMap.get(s.role_id) || s.role_id,
          skillName: s.skill_name,
          category: s.category,
          description: s.description,
          importanceLevel: s.importance_level,
          proficiencyLevel: s.proficiency_level,
          estimatedHours: s.estimated_hours,
          resourceUrl: s.resource_url,
          resourceLabel: s.resource_label,
          contentDepth: curriculumMeta.contentDepth,
          status: us?.status || 'Not Started',
          validationTier: us?.validation_tier || 'self_reported',
          quizScore: us?.quiz_score ?? null,
          practicalDone: Boolean(us?.practical_done),
          miniProjectDone: Boolean(us?.mini_project_done),
          bookmarked: bookmarkSet.has(s.id),
        };
      }),
    });
  })
);

router.post(
  '/:skillId/bookmark',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { skillId } = req.params;
    const skill = await db.get('SELECT id FROM skills WHERE id = ?', skillId);
    if (!skill) return res.status(404).json({ error: 'Skill not found.' });

    const existing = await db.get(
      'SELECT 1 FROM user_skill_bookmarks WHERE user_id = ? AND skill_id = ?',
      req.user.id,
      skillId
    );
    if (existing) {
      await db.run(
        'DELETE FROM user_skill_bookmarks WHERE user_id = ? AND skill_id = ?',
        req.user.id,
        skillId
      );
      return res.json({ skillId, bookmarked: false });
    }

    await db.run(
      'INSERT INTO user_skill_bookmarks (user_id, skill_id) VALUES (?, ?)',
      req.user.id,
      skillId
    );
    return res.json({ skillId, bookmarked: true });
  })
);

router.get(
  '/:skillId',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const skill = await db.get('SELECT * FROM skills WHERE id = ?', req.params.skillId);
    if (!skill) {
      return res.status(404).json({ error: 'Skill not found.' });
    }
    const role = await db.get('SELECT * FROM career_roles WHERE id = ?', skill.role_id);
    const shuffle = req.query.shuffle === '1' || req.query.shuffle === 'true';
    const curriculum = getSkillCurriculum(skill, role, { shuffle });

    let userProgress = {
      status: 'Not Started',
      validationTier: 'self_reported',
      quizScore: null,
      practicalDone: false,
      miniProjectDone: false,
      evidenceNote: '',
      evidenceUrl: '',
      bookmarked: false,
    };
    let attemptHistory = [];

    if (req.user) {
      const us = await db.get(
        'SELECT * FROM user_skills WHERE user_id = ? AND skill_id = ?',
        req.user.id,
        skill.id
      );
      const bm = await db.get(
        'SELECT 1 FROM user_skill_bookmarks WHERE user_id = ? AND skill_id = ?',
        req.user.id,
        skill.id
      );
      if (us) {
        userProgress = {
          status: us.status,
          validationTier: us.validation_tier || 'self_reported',
          quizScore: us.quiz_score ?? null,
          practicalDone: Boolean(us.practical_done),
          miniProjectDone: Boolean(us.mini_project_done),
          evidenceNote: us.evidence_note || '',
          evidenceUrl: us.evidence_url || '',
          bookmarked: Boolean(bm),
        };
      } else {
        userProgress.bookmarked = Boolean(bm);
      }

      const attempts = await db.all(
        'SELECT id, score_percent, correct_count, total_questions, passed, created_at FROM skill_quiz_attempts WHERE user_id = ? AND skill_id = ? ORDER BY created_at DESC LIMIT 8',
        req.user.id,
        skill.id
      );
      attemptHistory = attempts.map((a) => ({
        id: a.id,
        scorePercent: a.score_percent,
        correctCount: a.correct_count,
        totalQuestions: a.total_questions,
        passed: Boolean(a.passed),
        createdAt: a.created_at,
      }));
    }

    const safeQuiz = curriculum.quiz.map((q, idx) => ({
      index: idx,
      id: q.id || `q-${idx + 1}`,
      difficulty: q.difficulty || 'Beginner',
      question: q.question,
      options: q.options,
    }));

    res.json({
      curriculum: {
        ...curriculum,
        quiz: safeQuiz,
      },
      userProgress,
      attemptHistory,
    });
  })
);

router.post(
  '/:skillId/verify-quiz',
  requireAuth,
  validateBody(quizSubmitSchema),
  asyncHandler(async (req, res) => {
    const skill = await db.get('SELECT * FROM skills WHERE id = ?', req.params.skillId);
    if (!skill) return res.status(404).json({ error: 'Skill not found.' });

    const role = await db.get('SELECT * FROM career_roles WHERE id = ?', skill.role_id);
    const { answers, questionIds } = req.validatedBody;
    const curriculum = getSkillCurriculum(skill, role, { questionIds });

    let correctCount = 0;
    const usedIds = [];
    const results = curriculum.quiz.map((q, i) => {
      const selected = answers[i] ?? -1;
      const isCorrect = selected === q.correctIndex;
      if (isCorrect) correctCount += 1;
      usedIds.push(q.id || `q-${i + 1}`);
      return {
        index: i,
        id: q.id || `q-${i + 1}`,
        selected,
        correctIndex: q.correctIndex,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const scorePercent = Math.round((correctCount / curriculum.quiz.length) * 100);
    const passed = scorePercent >= 67;

    const existing = await db.get(
      'SELECT * FROM user_skills WHERE user_id = ? AND skill_id = ?',
      req.user.id,
      skill.id
    );

    const practicalDone = Boolean(existing?.practical_done);
    const miniProjectDone = Boolean(existing?.mini_project_done);

    // Passing a quiz verifies knowledge (assessment_verified); it NEVER auto-claims practical project work
    let nextTier = existing?.validation_tier || 'self_reported';
    if (passed && practicalDone && miniProjectDone) {
      nextTier = 'project_demonstrated';
    } else if (passed && nextTier === 'self_reported') {
      nextTier = 'assessment_verified';
    }

    let nextStatus = existing?.status || 'Currently Learning';
    if (passed && (nextStatus === 'Not Started' || nextStatus === 'Currently Learning')) {
      nextStatus = 'Familiar';
    }

    const bestQuizScore =
      existing?.quiz_score !== null && existing?.quiz_score !== undefined
        ? Math.max(Number(existing.quiz_score), scorePercent)
        : scorePercent;

    await db.transaction(async (tx) => {
      await tx.run(
        `INSERT INTO skill_quiz_attempts (id, user_id, skill_id, score_percent, correct_count, total_questions, passed, question_ids)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        crypto.randomUUID(),
        req.user.id,
        skill.id,
        scorePercent,
        correctCount,
        curriculum.quiz.length,
        tx.bool(passed),
        JSON.stringify(usedIds)
      );

      await tx.run(
        `INSERT INTO user_skills (id, user_id, skill_id, status, validation_tier, quiz_score, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
         ON CONFLICT(user_id, skill_id) DO UPDATE SET
           status = excluded.status,
           validation_tier = excluded.validation_tier,
           quiz_score = excluded.quiz_score,
           updated_at = CURRENT_TIMESTAMP`,
        crypto.randomUUID(),
        req.user.id,
        skill.id,
        nextStatus,
        nextTier,
        bestQuizScore
      );
    });

    await logUserActivity(
      req.user.id,
      'skill_quiz',
      `Completed ${skill.skill_name} knowledge check (${scorePercent}%)`,
      20
    );

    let xpGrant = null;
    if (passed) {
      xpGrant = await awardXpEvent(
        req.user.id,
        `quiz_pass:${skill.id}`,
        'skill_quiz',
        XP_REWARDS.QUIZ_PASSED,
        `Passed knowledge check for ${skill.skill_name}`
      );
    }

    // Queue incorrect quiz questions automatically into Smart Revision Engine
    const todayLocal = getLocalDateStr(new Date(), req.user.timezone || 'UTC');
    for (let idx = 0; idx < results.length; idx++) {
      if (!results[idx].isCorrect) {
        const qObj = curriculum.quiz[idx];
        await db.run(
          `INSERT INTO revision_items (id, user_id, source_type, item_key, skill_id, prompt, answer_key, hint, next_review_date)
           VALUES (?, ?, 'quiz_wrong', ?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id, item_key) DO UPDATE SET
             prompt = excluded.prompt,
             answer_key = excluded.answer_key,
             next_review_date = excluded.next_review_date`,
          crypto.randomUUID(),
          req.user.id,
          `quiz:${skill.id}:${qObj.id || idx}`,
          skill.id,
          `[${skill.skill_name}] ${qObj.question}`,
          qObj.options[qObj.correctIndex],
          qObj.explanation,
          todayLocal
        );
      }
    }

    const attemptHistoryRows = await db.all(
      'SELECT id, score_percent, correct_count, total_questions, passed, created_at FROM skill_quiz_attempts WHERE user_id = ? AND skill_id = ? ORDER BY created_at DESC LIMIT 8',
      req.user.id,
      skill.id
    );

    res.json({
      passed,
      scorePercent,
      bestQuizScore,
      correctCount,
      totalQuestions: curriculum.quiz.length,
      validationTier: nextTier,
      status: nextStatus,
      results,
      attemptHistory: attemptHistoryRows.map((a) => ({
        id: a.id,
        scorePercent: a.score_percent,
        correctCount: a.correct_count,
        totalQuestions: a.total_questions,
        passed: Boolean(a.passed),
        createdAt: a.created_at,
      })),
    });
  })
);

router.put(
  '/:skillId/evidence',
  requireAuth,
  validateBody(evidenceSchema),
  asyncHandler(async (req, res) => {
    const skill = await db.get('SELECT * FROM skills WHERE id = ?', req.params.skillId);
    if (!skill) return res.status(404).json({ error: 'Skill not found.' });

    const existing = await db.get(
      'SELECT * FROM user_skills WHERE user_id = ? AND skill_id = ?',
      req.user.id,
      skill.id
    );

    const practicalDone = req.validatedBody.practicalDone ?? Boolean(existing?.practical_done);
    const miniProjectDone = req.validatedBody.miniProjectDone ?? Boolean(existing?.mini_project_done);
    const evidenceNote = req.validatedBody.evidenceNote ?? existing?.evidence_note ?? '';
    const evidenceUrl = req.validatedBody.evidenceUrl ?? existing?.evidence_url ?? '';
    const quizScore = existing?.quiz_score ?? null;

    let validationTier = 'self_reported';
    if (practicalDone && miniProjectDone) {
      validationTier = 'project_demonstrated';
    } else if (quizScore !== null && quizScore >= 67) {
      validationTier = 'assessment_verified';
    }

    let nextStatus = req.validatedBody.status ?? existing?.status ?? 'Currently Learning';
    if (!req.validatedBody.status && practicalDone && miniProjectDone && quizScore !== null && quizScore >= 67) {
      nextStatus = 'Proficient';
    }

    await db.run(
      `INSERT INTO user_skills (
        id, user_id, skill_id, status, validation_tier, quiz_score, practical_done, mini_project_done, evidence_note, evidence_url, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(user_id, skill_id) DO UPDATE SET
        status = excluded.status,
        validation_tier = excluded.validation_tier,
        practical_done = excluded.practical_done,
        mini_project_done = excluded.mini_project_done,
        evidence_note = excluded.evidence_note,
        evidence_url = excluded.evidence_url,
        updated_at = CURRENT_TIMESTAMP`,
      crypto.randomUUID(),
      req.user.id,
      skill.id,
      nextStatus,
      validationTier,
      quizScore,
      db.bool(practicalDone),
      db.bool(miniProjectDone),
      evidenceNote,
      evidenceUrl
    );

    await logUserActivity(
      req.user.id,
      'skill_evidence',
      `Updated practical evidence for ${skill.skill_name} (${validationTier.replace('_', ' ')})`,
      25
    );

    if (practicalDone) {
      await awardXpEvent(
        req.user.id,
        `skill_practical:${skill.id}`,
        'skill_evidence',
        XP_REWARDS.LESSON_PRACTICAL,
        `Completed hands-on practice for ${skill.skill_name}`
      );
    }

    res.json({
      status: nextStatus,
      validationTier,
      quizScore,
      practicalDone,
      miniProjectDone,
      evidenceNote,
      evidenceUrl,
    });
  })
);

export default router;
