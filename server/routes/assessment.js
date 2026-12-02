import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { db } from '../db/adapter.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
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

export async function getUserSkillData(userId) {
  const rows = await db.all('SELECT * FROM user_skills WHERE user_id = ?', userId);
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
      evidenceUrl: r.evidence_url || '',
    };
  }
  return { statusMap, evidenceMap };
}

async function getAssessmentPayload(user, requestedRoleId) {
  const roleId = requestedRoleId || user.active_role_id || 'fullstack-web-developer';
  const role = await db.get('SELECT * FROM career_roles WHERE id = ?', roleId);
  if (!role) return null;

  const skills = await db.all('SELECT * FROM skills WHERE role_id = ? ORDER BY sequence_order ASC', role.id);
  const projects = await db.all('SELECT * FROM projects WHERE role_id = ?', role.id);
  const { statusMap, evidenceMap } = await getUserSkillData(user.id);
  const readiness = computeReadiness(skills, statusMap, evidenceMap);
  const recommendations = buildNextSkillRecommendations(readiness, {
    weeklyHours: user.weekly_hours,
    academicYear: user.academic_year,
  });
  const nextBestAction = computeNextBestAction({ user, role, readiness, projects });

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

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const roleId = req.query.roleId ? String(req.query.roleId) : undefined;
    const payload = await getAssessmentPayload(req.user, roleId);
    if (!payload) {
      return res.status(404).json({ error: 'Career role not found.' });
    }
    res.json(payload);
  })
);

router.put(
  '/skill',
  requireAuth,
  validateBody(updateSkillSchema),
  asyncHandler(async (req, res) => {
    const { skillId, status } = req.validatedBody;
    const skill = await db.get('SELECT * FROM skills WHERE id = ?', skillId);
    if (!skill) {
      return res.status(404).json({ error: 'Skill not found.' });
    }

    await db.run(
      `INSERT INTO user_skills (id, user_id, skill_id, status, updated_at)
       VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(user_id, skill_id) DO UPDATE SET
         status = excluded.status,
         updated_at = CURRENT_TIMESTAMP`,
      crypto.randomUUID(),
      req.user.id,
      skillId,
      status
    );

    await logUserActivity(req.user.id, 'skill_update', `Updated ${skill.skill_name} to "${status}"`, 20);

    const payload = await getAssessmentPayload(req.user, skill.role_id);
    res.json(payload);
  })
);

router.put(
  '/bulk',
  requireAuth,
  validateBody(bulkUpdateSchema),
  asyncHandler(async (req, res) => {
    const { updates } = req.validatedBody;
    let lastRoleId = req.user.active_role_id;

    await db.transaction(async (tx) => {
      for (const item of updates) {
        const sk = await tx.get('SELECT id, role_id FROM skills WHERE id = ?', item.skillId);
        if (sk) {
          await tx.run(
            `INSERT INTO user_skills (id, user_id, skill_id, status, updated_at)
             VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
             ON CONFLICT(user_id, skill_id) DO UPDATE SET
               status = excluded.status,
               updated_at = CURRENT_TIMESTAMP`,
            crypto.randomUUID(),
            req.user.id,
            sk.id,
            item.status
          );
          lastRoleId = sk.role_id;
        }
      }
    });

    await logUserActivity(req.user.id, 'assessment', `Updated ${updates.length} skills in assessment`, 25);

    const payload = await getAssessmentPayload(req.user, lastRoleId);
    res.json(payload);
  })
);

export default router;
