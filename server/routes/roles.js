import express from 'express';
import { db, safeJsonParse } from '../db/adapter.js';
import { CAREER_GUIDES } from '../db/careerGuidesData.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = express.Router();

function formatRole(row, skills = []) {
  return {
    id: row.id,
    roleName: row.role_name,
    category: row.category,
    description: row.description,
    difficulty: row.difficulty,
    estimatedDuration: row.estimated_duration,
    estimatedHours: row.estimated_hours,
    internshipResponsibilities: safeJsonParse(row.internship_responsibilities, []),
    suggestedBeginnerProjects: safeJsonParse(row.suggested_beginner_projects, []),
    careerOpportunities: safeJsonParse(row.career_opportunities, []),
    skillCount: skills.length,
    requiredSkills: skills.map((s) => ({
      id: s.id,
      skillName: s.skill_name,
      category: s.category,
      importanceLevel: s.importance_level,
      importanceWeight: s.importance_weight,
      proficiencyLevel: s.proficiency_level,
    })),
  };
}

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const roles = await db.all('SELECT * FROM career_roles ORDER BY role_name ASC');
    const allSkills = await db.all('SELECT * FROM skills ORDER BY sequence_order ASC');

    const skillsByRole = new Map();
    for (const sk of allSkills) {
      if (!skillsByRole.has(sk.role_id)) skillsByRole.set(sk.role_id, []);
      skillsByRole.get(sk.role_id).push(sk);
    }

    res.json({
      roles: roles.map((r) => formatRole(r, skillsByRole.get(r.id) || [])),
    });
  })
);

router.get(
  '/compare',
  asyncHandler(async (req, res) => {
    const { roleA, roleB } = req.query;
    if (!roleA || !roleB) {
      return res.status(400).json({ error: 'Both roleA and roleB query parameters are required.' });
    }

    const rA = await db.get('SELECT * FROM career_roles WHERE id = ?', String(roleA));
    const rB = await db.get('SELECT * FROM career_roles WHERE id = ?', String(roleB));

    if (!rA || !rB) {
      return res.status(404).json({ error: 'One or both career roles could not be found.' });
    }

    const skillsA = await db.all('SELECT * FROM skills WHERE role_id = ? ORDER BY sequence_order ASC', rA.id);
    const skillsB = await db.all('SELECT * FROM skills WHERE role_id = ? ORDER BY sequence_order ASC', rB.id);

    const namesA = new Set(skillsA.map((s) => s.skill_name.toLowerCase()));
    const namesB = new Set(skillsB.map((s) => s.skill_name.toLowerCase()));

    const sharedSkillNames = skillsA
      .filter((s) => namesB.has(s.skill_name.toLowerCase()))
      .map((s) => s.skill_name);
    const uniqueToA = skillsA
      .filter((s) => !namesB.has(s.skill_name.toLowerCase()))
      .map((s) => s.skill_name);
    const uniqueToB = skillsB
      .filter((s) => !namesA.has(s.skill_name.toLowerCase()))
      .map((s) => s.skill_name);

    res.json({
      roleA: formatRole(rA, skillsA),
      roleB: formatRole(rB, skillsB),
      comparison: {
        sharedSkills: sharedSkillNames,
        uniqueToRoleA: uniqueToA,
        uniqueToRoleB: uniqueToB,
        essentialCountA: skillsA.filter((s) => s.importance_level === 'Essential').length,
        essentialCountB: skillsB.filter((s) => s.importance_level === 'Essential').length,
      },
    });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const role = await db.get('SELECT * FROM career_roles WHERE id = ?', req.params.id);
    if (!role) {
      return res.status(404).json({ error: 'Career role not found.' });
    }
    const skills = await db.all('SELECT * FROM skills WHERE role_id = ? ORDER BY sequence_order ASC', role.id);
    const projects = await db.all('SELECT * FROM projects WHERE role_id = ?', role.id);

    res.json({
      role: formatRole(role, skills),
      guide: CAREER_GUIDES[role.id] || null,
      projects: projects.map((p) => ({
        id: p.id,
        title: p.title,
        difficulty: p.difficulty,
        estimatedTime: p.estimated_time,
        description: p.description,
        technologies: safeJsonParse(p.technologies, []),
      })),
    });
  })
);

export default router;
