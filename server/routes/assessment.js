import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { db } from '../db/sqlite.js';
import { requireAuth, logUserActivity } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { computeReadiness } from '../services/readinessEngine.js';
import { buildNextSkillRecommendations, computeNextBestAction } from '../services/recommendationEngine.js';

const router = express.Router();

const skillStatusEnum = z.enum(['Not Started', 'Currently Learning', 'Familiar', 'Proficient']);

const updateSkillSchema = z.object({
  skillId: z.string().min(1),
  status: skillStatusEnum,
});

const bulkUpdateSchema = z.object({
  updates: z
    .array(
      z.object({
        skillId: z.string().min(1),
        status: skillStatusEnum,
      })
    )
    .min(1),
});

function getUserSkillData(userId) {
  const rows = db.prepare('SELECT * FROM user_skills WHERE user_id = ?').all(userId);
  const statusMap = {};
  const evidenceMap = {};
  for (const r of rows) {
    statusMap[r.skill_id] = r.status;
    evidenceMap[r.skill_id] = {
      validationTier: r.validation_tier || 'self_reported',
      quizScore: r.quiz_score ?? null,
      practicalDone: Boolean(r.practical_done),
      miniProjectDone: Boolean(r.mini_project_done),
      evidenceNote: r.evidence_note || '',
    };
  }
  return { statusMap, evidenceMap };
}

function getAssessmentPayload(user, requestedRoleId) {
  const roleId = requestedRoleId || user.active_role_id || 'fullstack-web-developer';
  const role = db.prepare('SELECT * FROM career_roles WHERE id = ?').get(roleId);
  if (!role) return null;

  const skills = db.prepare('SELECT * FROM skills WHERE role_id = ? ORDER BY sequence_order ASC').all(role.id);
  const { statusMap, evidenceMap } = getUserSkillData(user.id);
  const readiness = computeReadiness(skills, statusMap, evidenceMap);
  const recommendations = buildNextSkillRecommendations(readiness, {
    weeklyHours: user.weekly_hours,
    academicYear: user.academic_year,
  });
  const nextBestAction = computeNextBestAction({ user, role, readiness });

  return {
    role: {
      id: role.id,
      roleName: role.role_name,
      category: role.category,
      difficulty: role.difficulty,
      estimatedDuration: role.estimated_duration,
    },
    readiness,
    recommendations,
    nextBestAction,
  };
}

router.get('/', requireAuth, (req, res) => {
  const roleId = req.query.roleId ? String(req.query.roleId) : undefined;
  const payload = getAssessmentPayload(req.user, roleId);
  if (!payload) {
    return res.status(404).json({ error: 'Career role not found.' });
  }
  res.json(payload);
});

router.put('/skill', requireAuth, validateBody(updateSkillSchema), (req, res) => {
  const { skillId, status } = req.validatedBody;
  const skill = db.prepare('SELECT * FROM skills WHERE id = ?').get(skillId);
  if (!skill) {
    return res.status(404).json({ error: 'Skill not found.' });
  }

  db.prepare(`
    INSERT INTO user_skills (id, user_id, skill_id, status, updated_at)
    VALUES (?, ?, ?, ?, datetime('now'))
    ON CONFLICT(user_id, skill_id) DO UPDATE SET
      status = excluded.status,
      updated_at = datetime('now')
  `).run(crypto.randomUUID(), req.user.id, skillId, status);

  logUserActivity(req.user.id, 'skill_update', `Updated ${skill.skill_name} to "${status}"`, 20);

  const payload = getAssessmentPayload(req.user, skill.role_id);
  res.json(payload);
});

router.put('/bulk', requireAuth, validateBody(bulkUpdateSchema), (req, res) => {
  const { updates } = req.validatedBody;
  const upsert = db.prepare(`
    INSERT INTO user_skills (id, user_id, skill_id, status, updated_at)
    VALUES (?, ?, ?, ?, datetime('now'))
    ON CONFLICT(user_id, skill_id) DO UPDATE SET
      status = excluded.status,
      updated_at = datetime('now')
  `);

  let lastRoleId = req.user.active_role_id;
  for (const item of updates) {
    const sk = db.prepare('SELECT id, role_id FROM skills WHERE id = ?').get(item.skillId);
    if (sk) {
      upsert.run(crypto.randomUUID(), req.user.id, sk.id, item.status);
      lastRoleId = sk.role_id;
    }
  }

  logUserActivity(req.user.id, 'assessment', `Updated ${updates.length} skills in assessment`, 25);

  const payload = getAssessmentPayload(req.user, lastRoleId);
  res.json(payload);
});

export default router;
