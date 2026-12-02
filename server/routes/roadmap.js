import express from 'express';
import { z } from 'zod';
import { db, safeJsonParse } from '../db/adapter.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth, logUserActivity } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { buildAndSyncRoadmap } from '../services/recommendationEngine.js';

const router = express.Router();

const milestonePatchSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'completed']).optional(),
  checklist: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        done: z.boolean(),
      })
    )
    .optional(),
});

const hoursPatchSchema = z.object({
  weeklyHours: z.coerce.number().int().min(3).max(60),
  roleId: z.string().optional(),
});

async function loadRoadmapForUser(user, roleId) {
  const targetRoleId = roleId || user.active_role_id || 'fullstack-web-developer';
  const role = await db.get('SELECT * FROM career_roles WHERE id = ?', targetRoleId);
  if (!role) return null;

  const skills = await db.all('SELECT * FROM skills WHERE role_id = ? ORDER BY sequence_order ASC', role.id);
  const projects = await db.all('SELECT * FROM projects WHERE role_id = ?', role.id);
  const userSkillRows = await db.all('SELECT skill_id, status FROM user_skills WHERE user_id = ?', user.id);
  const userSkillMap = {};
  for (const r of userSkillRows) {
    userSkillMap[r.skill_id] = r.status;
  }

  return buildAndSyncRoadmap(user, role, skills, userSkillMap, projects);
}

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const roleId = req.query.roleId ? String(req.query.roleId) : undefined;
    const roadmap = await loadRoadmapForUser(req.user, roleId);
    if (!roadmap) {
      return res.status(404).json({ error: 'Career role not found.' });
    }
    res.json({ roadmap });
  })
);

router.patch(
  '/milestones/:milestoneId',
  requireAuth,
  validateBody(milestonePatchSchema),
  asyncHandler(async (req, res) => {
    const { milestoneId } = req.params;
    const milestone = await db.get(
      `SELECT m.*, r.user_id, r.role_id FROM milestones m
       JOIN roadmaps r ON r.id = m.roadmap_id
       WHERE m.id = ? AND r.user_id = ?`,
      milestoneId,
      req.user.id
    );

    if (!milestone) {
      return res.status(404).json({ error: 'Roadmap milestone not found.' });
    }

    const nextChecklist = req.validatedBody.checklist ?? safeJsonParse(milestone.checklist_state, []);
    let nextStatus = req.validatedBody.status ?? milestone.status;

    if (!req.validatedBody.status && req.validatedBody.checklist) {
      const doneCount = nextChecklist.filter((c) => c.done).length;
      if (doneCount === nextChecklist.length && nextChecklist.length > 0) {
        nextStatus = 'completed';
      } else if (doneCount > 0 && nextStatus === 'pending') {
        nextStatus = 'in_progress';
      } else if (doneCount === 0 && nextStatus === 'completed') {
        nextStatus = 'in_progress';
      }
    }

    await db.run(
      'UPDATE milestones SET status = ?, checklist_state = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      nextStatus,
      JSON.stringify(nextChecklist),
      milestone.id
    );

    await logUserActivity(
      req.user.id,
      'milestone_progress',
      `${nextStatus === 'completed' ? 'Completed' : 'Updated'} milestone: ${milestone.phase}`,
      30
    );

    const roadmap = await loadRoadmapForUser(req.user, milestone.role_id);
    res.json({ roadmap });
  })
);

router.patch(
  '/hours',
  requireAuth,
  validateBody(hoursPatchSchema),
  asyncHandler(async (req, res) => {
    const { weeklyHours, roleId } = req.validatedBody;
    await db.run(
      'UPDATE users SET weekly_hours = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      weeklyHours,
      req.user.id
    );
    const updatedUser = await db.get('SELECT * FROM users WHERE id = ?', req.user.id);
    const roadmap = await loadRoadmapForUser(updatedUser, roleId);
    res.json({ roadmap, weeklyHours });
  })
);

export default router;
