import express from 'express';
import { z } from 'zod';
import { db, safeJsonParse } from '../db/sqlite.js';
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

function loadRoadmapForUser(user, roleId) {
  const targetRoleId = roleId || user.active_role_id || 'fullstack-web-developer';
  const role = db.prepare('SELECT * FROM career_roles WHERE id = ?').get(targetRoleId);
  if (!role) return null;

  const skills = db.prepare('SELECT * FROM skills WHERE role_id = ? ORDER BY sequence_order ASC').all(role.id);
  const projects = db.prepare('SELECT * FROM projects WHERE role_id = ?').all(role.id);
  const userSkillRows = db.prepare('SELECT skill_id, status FROM user_skills WHERE user_id = ?').all(user.id);
  const userSkillMap = {};
  for (const r of userSkillRows) {
    userSkillMap[r.skill_id] = r.status;
  }

  return buildAndSyncRoadmap(user, role, skills, userSkillMap, projects);
}

router.get('/', requireAuth, (req, res) => {
  const roleId = req.query.roleId ? String(req.query.roleId) : undefined;
  const roadmap = loadRoadmapForUser(req.user, roleId);
  if (!roadmap) {
    return res.status(404).json({ error: 'Career role not found.' });
  }
  res.json({ roadmap });
});

router.patch('/milestones/:milestoneId', requireAuth, validateBody(milestonePatchSchema), (req, res) => {
  const { milestoneId } = req.params;
  const milestone = db
    .prepare(
      `SELECT m.*, r.user_id, r.role_id FROM milestones m
       JOIN roadmaps r ON r.id = m.roadmap_id
       WHERE m.id = ? AND r.user_id = ?`
    )
    .get(milestoneId, req.user.id);

  if (!milestone) {
    return res.status(404).json({ error: 'Roadmap milestone not found.' });
  }

  const nextChecklist = req.validatedBody.checklist ?? safeJsonParse(milestone.checklist_state, []);
  let nextStatus = req.validatedBody.status ?? milestone.status;

  // Auto-promote to in_progress if user checks off items while pending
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

  db.prepare(
    "UPDATE milestones SET status = ?, checklist_state = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(nextStatus, JSON.stringify(nextChecklist), milestone.id);

  logUserActivity(
    req.user.id,
    'milestone_progress',
    `${nextStatus === 'completed' ? 'Completed' : 'Updated'} milestone: ${milestone.phase}`,
    30
  );

  const roadmap = loadRoadmapForUser(req.user, milestone.role_id);
  res.json({ roadmap });
});

router.patch('/hours', requireAuth, validateBody(hoursPatchSchema), (req, res) => {
  const { weeklyHours, roleId } = req.validatedBody;
  db.prepare("UPDATE users SET weekly_hours = ?, updated_at = datetime('now') WHERE id = ?").run(
    weeklyHours,
    req.user.id
  );
  const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const roadmap = loadRoadmapForUser(updatedUser, roleId);
  res.json({ roadmap, weeklyHours });
});

export default router;
