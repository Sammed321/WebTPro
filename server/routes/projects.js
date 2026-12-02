import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { db } from '../db/sqlite.js';
import { requireAuth, logUserActivity } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { scoreProjectsForUser } from '../services/recommendationEngine.js';

const router = express.Router();

const projectUpdateSchema = z.object({
  status: z.enum(['Not Started', 'In Progress', 'Completed']),
  repoUrl: z
    .string()
    .trim()
    .refine((val) => val === '' || /^https?:\/\/.+/.test(val), 'Enter a valid http(s) URL or leave blank')
    .optional(),
});

router.get('/', requireAuth, (req, res) => {
  const roleId = req.query.roleId ? String(req.query.roleId) : req.user.active_role_id || 'fullstack-web-developer';
  const showAll = req.query.scope === 'all';

  const projects = showAll
    ? db.prepare('SELECT * FROM projects').all()
    : db.prepare('SELECT * FROM projects WHERE role_id = ?').all(roleId);

  const skills = showAll
    ? db.prepare('SELECT * FROM skills').all()
    : db.prepare('SELECT * FROM skills WHERE role_id = ?').all(roleId);

  const userSkillRows = db.prepare('SELECT skill_id, status FROM user_skills WHERE user_id = ?').all(req.user.id);
  const userSkillMap = {};
  for (const r of userSkillRows) userSkillMap[r.skill_id] = r.status;

  const userProjRows = db
    .prepare('SELECT project_id, status, repo_url FROM user_projects WHERE user_id = ?')
    .all(req.user.id);
  const userProjectsMap = {};
  for (const p of userProjRows) {
    userProjectsMap[p.project_id] = { status: p.status, repoUrl: p.repo_url };
  }

  const scored = scoreProjectsForUser(projects, userSkillMap, skills, userProjectsMap);
  res.json({
    activeRoleId: roleId,
    projects: scored,
  });
});

router.put('/:projectId/status', requireAuth, validateBody(projectUpdateSchema), (req, res) => {
  const { projectId } = req.params;
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
  if (!project) {
    return res.status(404).json({ error: 'Project not found.' });
  }

  const { status, repoUrl = '' } = req.validatedBody;
  db.prepare(`
    INSERT INTO user_projects (id, user_id, project_id, status, repo_url, updated_at)
    VALUES (?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(user_id, project_id) DO UPDATE SET
      status = excluded.status,
      repo_url = excluded.repo_url,
      updated_at = datetime('now')
  `).run(crypto.randomUUID(), req.user.id, projectId, status, repoUrl);

  logUserActivity(req.user.id, 'project_update', `Updated project "${project.title}" to ${status}`, 30);

  res.json({
    projectId,
    status,
    repoUrl,
  });
});

export default router;
