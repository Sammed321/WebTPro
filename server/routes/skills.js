import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { db } from '../db/sqlite.js';
import { optionalAuth, requireAuth, logUserActivity } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { getSkillCurriculum } from '../db/skillLibraryData.js';

const router = express.Router();

const quizSubmitSchema = z.object({
  answers: z.array(z.number().int().min(0).max(5)).min(1),
});

const evidenceSchema = z.object({
  practicalDone: z.boolean().optional(),
  miniProjectDone: z.boolean().optional(),
  evidenceNote: z.string().max(400).optional(),
  status: z.enum(['Not Started', 'Currently Learning', 'Familiar', 'Proficient']).optional(),
});

router.get('/', optionalAuth, (req, res) => {
  const { roleId, category, q } = req.query;
  const roles = db.prepare('SELECT id, role_name FROM career_roles').all();
  const roleMap = new Map(roles.map((r) => [r.id, r.role_name]));

  let skills = db.prepare('SELECT * FROM skills ORDER BY role_id ASC, sequence_order ASC').all();

  const userSkillMap = new Map();
  if (req.user) {
    const uRows = db.prepare('SELECT * FROM user_skills WHERE user_id = ?').all(req.user.id);
    for (const r of uRows) userSkillMap.set(r.skill_id, r);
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
        status: us?.status || 'Not Started',
        validationTier: us?.validation_tier || 'self_reported',
        quizScore: us?.quiz_score ?? null,
        practicalDone: Boolean(us?.practical_done),
        miniProjectDone: Boolean(us?.mini_project_done),
      };
    }),
  });
});

router.get('/:skillId', optionalAuth, (req, res) => {
  const skill = db.prepare('SELECT * FROM skills WHERE id = ?').get(req.params.skillId);
  if (!skill) {
    return res.status(404).json({ error: 'Skill not found.' });
  }
  const role = db.prepare('SELECT * FROM career_roles WHERE id = ?').get(skill.role_id);
  const curriculum = getSkillCurriculum(skill, role);

  let userProgress = {
    status: 'Not Started',
    validationTier: 'self_reported',
    quizScore: null,
    practicalDone: false,
    miniProjectDone: false,
    evidenceNote: '',
  };

  if (req.user) {
    const us = db
      .prepare('SELECT * FROM user_skills WHERE user_id = ? AND skill_id = ?')
      .get(req.user.id, skill.id);
    if (us) {
      userProgress = {
        status: us.status,
        validationTier: us.validation_tier || 'self_reported',
        quizScore: us.quiz_score ?? null,
        practicalDone: Boolean(us.practical_done),
        miniProjectDone: Boolean(us.mini_project_done),
        evidenceNote: us.evidence_note || '',
      };
    }
  }

  // Strip correctIndex from public quiz payload until submitted? Actually returning explanations after submit is clean;
  // let's keep questions clean and grade server-side on POST /verify-quiz!
  const safeQuiz = curriculum.quiz.map((q, idx) => ({
    index: idx,
    question: q.question,
    options: q.options,
  }));

  res.json({
    curriculum: {
      ...curriculum,
      quiz: safeQuiz,
    },
    userProgress,
  });
});

router.post('/:skillId/verify-quiz', requireAuth, validateBody(quizSubmitSchema), (req, res) => {
  const skill = db.prepare('SELECT * FROM skills WHERE id = ?').get(req.params.skillId);
  if (!skill) return res.status(404).json({ error: 'Skill not found.' });

  const role = db.prepare('SELECT * FROM career_roles WHERE id = ?').get(skill.role_id);
  const curriculum = getSkillCurriculum(skill, role);
  const answers = req.validatedBody.answers;

  let correctCount = 0;
  const results = curriculum.quiz.map((q, i) => {
    const selected = answers[i] ?? -1;
    const isCorrect = selected === q.correctIndex;
    if (isCorrect) correctCount += 1;
    return {
      index: i,
      selected,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const scorePercent = Math.round((correctCount / curriculum.quiz.length) * 100);
  const passed = scorePercent >= 67;

  const existing = db
    .prepare('SELECT * FROM user_skills WHERE user_id = ? AND skill_id = ?')
    .get(req.user.id, skill.id);

  const practicalDone = Boolean(existing?.practical_done);
  const miniProjectDone = Boolean(existing?.mini_project_done);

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

  db.prepare(`
    INSERT INTO user_skills (id, user_id, skill_id, status, validation_tier, quiz_score, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(user_id, skill_id) DO UPDATE SET
      status = excluded.status,
      validation_tier = excluded.validation_tier,
      quiz_score = excluded.quiz_score,
      updated_at = datetime('now')
  `).run(crypto.randomUUID(), req.user.id, skill.id, nextStatus, nextTier, scorePercent);

  logUserActivity(
    req.user.id,
    'skill_quiz',
    `Completed ${skill.skill_name} knowledge check (${scorePercent}%)`,
    20
  );

  res.json({
    passed,
    scorePercent,
    correctCount,
    totalQuestions: curriculum.quiz.length,
    validationTier: nextTier,
    status: nextStatus,
    results,
  });
});

router.put('/:skillId/evidence', requireAuth, validateBody(evidenceSchema), (req, res) => {
  const skill = db.prepare('SELECT * FROM skills WHERE id = ?').get(req.params.skillId);
  if (!skill) return res.status(404).json({ error: 'Skill not found.' });

  const existing = db
    .prepare('SELECT * FROM user_skills WHERE user_id = ? AND skill_id = ?')
    .get(req.user.id, skill.id);

  const practicalDone = req.validatedBody.practicalDone ?? Boolean(existing?.practical_done);
  const miniProjectDone = req.validatedBody.miniProjectDone ?? Boolean(existing?.mini_project_done);
  const evidenceNote = req.validatedBody.evidenceNote ?? existing?.evidence_note ?? '';
  const quizScore = existing?.quiz_score ?? null;

  let validationTier = 'self_reported';
  if (practicalDone && miniProjectDone) {
    validationTier = 'project_demonstrated';
  } else if (quizScore !== null && quizScore >= 67) {
    validationTier = 'assessment_verified';
  }

  // Note: Do not auto-classify Proficient just because someone checked a lesson—require either explicit status OR verified+project evidence
  let nextStatus = req.validatedBody.status ?? existing?.status ?? 'Currently Learning';
  if (!req.validatedBody.status && practicalDone && miniProjectDone && quizScore !== null && quizScore >= 67) {
    nextStatus = 'Proficient';
  }

  db.prepare(`
    INSERT INTO user_skills (
      id, user_id, skill_id, status, validation_tier, quiz_score, practical_done, mini_project_done, evidence_note, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(user_id, skill_id) DO UPDATE SET
      status = excluded.status,
      validation_tier = excluded.validation_tier,
      practical_done = excluded.practical_done,
      mini_project_done = excluded.mini_project_done,
      evidence_note = excluded.evidence_note,
      updated_at = datetime('now')
  `).run(
    crypto.randomUUID(),
    req.user.id,
    skill.id,
    nextStatus,
    validationTier,
    quizScore,
    practicalDone ? 1 : 0,
    miniProjectDone ? 1 : 0,
    evidenceNote
  );

  logUserActivity(
    req.user.id,
    'skill_evidence',
    `Updated practical evidence for ${skill.skill_name} (${validationTier.replace('_', ' ')})`,
    25
  );

  res.json({
    status: nextStatus,
    validationTier,
    quizScore,
    practicalDone,
    miniProjectDone,
    evidenceNote,
  });
});

export default router;
