import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { db, safeJsonParse } from '../db/adapter.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth, logUserActivity, isSafeHttpUrl } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { scoreProjectsForUser } from '../services/recommendationEngine.js';
import { awardXpEvent, XP_REWARDS } from '../services/gamificationService.js';

const router = express.Router();

const projectUpdateSchema = z.object({
  status: z.enum(['Not Started', 'In Progress', 'Completed']),
  repoUrl: z
    .string()
    .trim()
    .refine(isSafeHttpUrl, 'Enter a valid http(s) repository URL or leave blank')
    .optional(),
  liveUrl: z
    .string()
    .trim()
    .refine(isSafeHttpUrl, 'Enter a valid http(s) live demo URL or leave blank')
    .optional(),
  readmeVerified: z.boolean().optional(),
});

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const roleId = req.query.roleId ? String(req.query.roleId) : req.user.active_role_id || 'fullstack-web-developer';
    const showAll = req.query.scope === 'all';

    const projects = showAll
      ? await db.all('SELECT * FROM projects')
      : await db.all('SELECT * FROM projects WHERE role_id = ?', roleId);

    const skills = showAll
      ? await db.all('SELECT * FROM skills')
      : await db.all('SELECT * FROM skills WHERE role_id = ?', roleId);

    const userSkillRows = await db.all(
      'SELECT skill_id, status, validation_tier FROM user_skills WHERE user_id = ?',
      req.user.id
    );
    const userSkillMap = {};
    const userEvidenceMap = {};
    for (const r of userSkillRows) {
      userSkillMap[r.skill_id] = r.status;
      userEvidenceMap[r.skill_id] = { validationTier: r.validation_tier || 'self_reported' };
    }

    const userProjRows = await db.all(
      'SELECT project_id, status, repo_url, live_url, readme_verified FROM user_projects WHERE user_id = ?',
      req.user.id
    );
    const userProjectsMap = {};
    for (const p of userProjRows) {
      userProjectsMap[p.project_id] = {
        status: p.status,
        repoUrl: p.repo_url,
        liveUrl: p.live_url || '',
        readmeVerified: Boolean(p.readme_verified),
      };
    }

    const scored = scoreProjectsForUser(
      projects,
      userSkillMap,
      skills,
      userProjectsMap,
      userEvidenceMap,
      req.user.experience_level
    );

    res.json({
      activeRoleId: roleId,
      projects: scored,
    });
  })
);

router.put(
  '/:projectId/status',
  requireAuth,
  validateBody(projectUpdateSchema),
  asyncHandler(async (req, res) => {
    const { projectId } = req.params;
    const project = await db.get('SELECT * FROM projects WHERE id = ?', projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const { status, repoUrl = '', liveUrl = '', readmeVerified = false } = req.validatedBody;
    const hasRepoProof = Boolean(repoUrl && repoUrl.trim().length > 0);
    const verifiedFlag = readmeVerified || (status === 'Completed' && hasRepoProof);

    await db.transaction(async (tx) => {
      await tx.run(
        `INSERT INTO user_projects (id, user_id, project_id, status, repo_url, live_url, readme_verified, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
         ON CONFLICT(user_id, project_id) DO UPDATE SET
           status = excluded.status,
           repo_url = excluded.repo_url,
           live_url = excluded.live_url,
           readme_verified = excluded.readme_verified,
           updated_at = CURRENT_TIMESTAMP`,
        crypto.randomUUID(),
        req.user.id,
        projectId,
        status,
        repoUrl,
        liveUrl,
        tx.bool(verifiedFlag)
      );

      // When a student ships a completed project with a valid repository URL, mark mini_project_done on matched required skills
      if (status === 'Completed' && hasRepoProof) {
        const reqSkillIds = safeJsonParse(project.required_skill_ids, []);
        for (const skId of reqSkillIds) {
          const us = await tx.get(
            'SELECT * FROM user_skills WHERE user_id = ? AND skill_id = ?',
            req.user.id,
            skId
          );
          if (us && (us.status === 'Proficient' || us.status === 'Familiar')) {
            const nextTier = us.practical_done ? 'project_demonstrated' : us.validation_tier;
            await tx.run(
              `UPDATE user_skills
               SET mini_project_done = ?, validation_tier = ?, evidence_url = CASE WHEN evidence_url = '' THEN ? ELSE evidence_url END, updated_at = CURRENT_TIMESTAMP
               WHERE user_id = ? AND skill_id = ?`,
              tx.bool(true),
              nextTier,
              repoUrl,
              req.user.id,
              skId
            );
          }
        }
      }
    });

    await logUserActivity(req.user.id, 'project_update', `Updated project "${project.title}" to ${status}`, 30);

    if (status === 'Completed' && hasRepoProof) {
      await awardXpEvent(
        req.user.id,
        `project_complete:${projectId}`,
        'project_completed',
        XP_REWARDS.PROJECT_COMPLETED,
        `Shipped project: ${project.title}`
      );
    }

    res.json({
      projectId,
      status,
      repoUrl,
      liveUrl,
      readmeVerified: verifiedFlag,
    });
  })
);

export default router;
