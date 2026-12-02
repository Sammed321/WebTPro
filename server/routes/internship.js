import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { db } from '../db/sqlite.js';
import { requireAuth, logUserActivity } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { computeReadiness } from '../services/readinessEngine.js';

const router = express.Router();

const INTERNSHIP_SECTIONS = [
  {
    id: 'resume',
    title: 'Resume Readiness Checklist',
    description: 'Ensure recruiters can scan your projects, tech stack, and impact in under 15 seconds.',
    items: [
      { key: 'resume_1page', label: 'Single-page ATS-friendly layout (clean PDF, no decorative tables)' },
      { key: 'resume_edu_cgpa', label: 'Education section with college, degree, year, and current GPA' },
      { key: 'resume_action_verbs', label: 'Project bullets start with action verbs + measurable outcomes' },
      { key: 'resume_links', label: 'Working GitHub, LinkedIn, and live project demo links included' },
      { key: 'resume_skills_grouped', label: 'Skills grouped clearly (Languages, Frameworks, Databases, Tools)' },
    ],
  },
  {
    id: 'github',
    title: 'GitHub Portfolio Checklist',
    description: 'Turn your GitHub profile into proof of consistent engineering habits.',
    items: [
      { key: 'gh_profile_readme', label: 'Clean GitHub profile README introducing your target role & focus' },
      { key: 'gh_pinned_repos', label: 'At least 2–3 pinned role-aligned repositories (no empty starter repos)' },
      { key: 'gh_repo_readmes', label: 'Each pinned project has setup instructions, tech stack, and screenshots' },
      { key: 'gh_commit_hygiene', label: 'Meaningful commit messages and zero committed .env files or API secrets' },
    ],
  },
  {
    id: 'dsa',
    title: 'DSA Preparation Tracker',
    description: 'Build reliable problem-solving fluency for online assessments and technical rounds.',
    items: [
      { key: 'dsa_arrays_strings', label: 'Arrays, Strings, Sliding Window & Two Pointers (15+ problems)' },
      { key: 'dsa_hashing', label: 'Hash Maps, Sets & Frequency Counting (12+ problems)' },
      { key: 'dsa_stacks_queues', label: 'Stacks, Queues, Linked Lists & Recursion (10+ problems)' },
      { key: 'dsa_trees_graphs', label: 'Binary Trees, BST, BFS & DFS Traversals (12+ problems)' },
      { key: 'dsa_dp_greedy', label: 'Greedy, Binary Search & Foundational Dynamic Programming (10+ problems)' },
    ],
  },
  {
    id: 'cs',
    title: 'Core CS Subjects',
    description: 'Review university CS fundamentals commonly tested in internship technical interviews.',
    items: [
      { key: 'cs_oop', label: 'Object-Oriented Programming (SOLID, polymorphism, composition vs inheritance)' },
      { key: 'cs_dbms', label: 'DBMS & SQL (normalization, ACID transactions, joins, indexing)' },
      { key: 'cs_os', label: 'Operating Systems (processes vs threads, deadlocks, memory paging)' },
      { key: 'cs_cn', label: 'Computer Networks (HTTP/HTTPS, TCP vs UDP, DNS, REST basics)' },
    ],
  },
  {
    id: 'interview',
    title: 'Technical Interview Preparation',
    description: 'Prepare clear explanations of your own code, architecture trade-offs, and debugging steps.',
    items: [
      { key: 'int_project_pitch', label: 'Prepared 2-minute architecture pitch for each flagship project' },
      { key: 'int_tradeoffs', label: 'Can explain database choice, auth flow, and bug-fix stories clearly' },
      { key: 'int_complexity', label: 'Habit of stating Time & Space complexity before coding solutions' },
    ],
  },
  {
    id: 'mock',
    title: 'Mock Interview Preparation',
    description: 'Simulate interview pressure before real company screens.',
    items: [
      { key: 'mock_peer_coding', label: 'Completed 2+ timed 45-minute peer or mentor coding mock interviews' },
      { key: 'mock_behavioral', label: 'Practiced STAR stories (teamwork, conflict, tight deadlines, learning fast)' },
      { key: 'mock_think_aloud', label: 'Practiced thinking out loud while clarifying edge cases first' },
    ],
  },
  {
    id: 'applications',
    title: 'Application Preparation Checklist',
    description: 'Stay organized when applying across campus placements, referrals, and off-campus openings.',
    items: [
      { key: 'app_tracker', label: 'Created a structured application tracker (Company, Role, Date, Status)' },
      { key: 'app_linkedin', label: 'Updated LinkedIn headline, coursework, and featured projects' },
      { key: 'app_cold_outreach', label: 'Drafted concise referral/cold-outreach message referencing shared work' },
      { key: 'app_target_list', label: 'Shortlisted 15+ target startups and product companies matching your stack' },
    ],
  },
];

const toggleItemSchema = z.object({
  section: z.string().min(1),
  itemKey: z.string().min(1),
  completed: z.boolean(),
  notes: z.string().optional(),
});

router.get('/', requireAuth, (req, res) => {
  const roleId = req.user.active_role_id || 'fullstack-web-developer';
  const role = db.prepare('SELECT * FROM career_roles WHERE id = ?').get(roleId);
  const skills = db.prepare('SELECT * FROM skills WHERE role_id = ?').all(roleId);
  const userSkillRows = db.prepare('SELECT skill_id, status FROM user_skills WHERE user_id = ?').all(req.user.id);
  const userSkillMap = {};
  for (const r of userSkillRows) userSkillMap[r.skill_id] = r.status;

  const readiness = computeReadiness(skills, userSkillMap);

  const savedRows = db
    .prepare('SELECT section, item_key, completed, notes FROM internship_prep_items WHERE user_id = ?')
    .all(req.user.id);
  const savedMap = new Map(savedRows.map((r) => [`${r.section}:${r.item_key}`, r]));

  let totalItems = 0;
  let completedItems = 0;

  const sections = INTERNSHIP_SECTIONS.map((sec) => {
    const items = sec.items.map((item) => {
      totalItems += 1;
      const saved = savedMap.get(`${sec.id}:${item.key}`);
      const done = Boolean(saved?.completed);
      if (done) completedItems += 1;
      return {
        ...item,
        completed: done,
        notes: saved?.notes || '',
      };
    });
    const secDone = items.filter((i) => i.completed).length;
    return {
      ...sec,
      items,
      completedCount: secDone,
      totalCount: items.length,
      progressPercent: items.length > 0 ? Math.round((secDone / items.length) * 100) : 0,
    };
  });

  // Live project completion tracker from user_projects + role projects
  const roleProjects = db.prepare('SELECT id, title, difficulty FROM projects WHERE role_id = ?').all(roleId);
  const trackedRows = db
    .prepare(
      `SELECT up.project_id, up.status, up.repo_url, p.title, p.difficulty
       FROM user_projects up
       JOIN projects p ON p.id = up.project_id
       WHERE up.user_id = ?`
    )
    .all(req.user.id);

  const trackedMap = new Map(trackedRows.map((t) => [t.project_id, t]));
  const projectTracker = roleProjects.map((p) => {
    const t = trackedMap.get(p.id);
    return {
      id: p.id,
      title: p.title,
      difficulty: p.difficulty,
      status: t?.status || 'Not Started',
      repoUrl: t?.repo_url || '',
    };
  });

  const completedProjectsCount = trackedRows.filter((t) => t.status === 'Completed').length;

  // Personalized recommendations grounded in actual readiness score + checklist state
  const personalizedActions = [];
  if (readiness.overallScore < 50) {
    personalizedActions.push({
      priority: 'High',
      title: `Close foundational ${role?.role_name || 'role'} skill gaps first`,
      detail: `Your skill readiness is ${readiness.overallScore}% (${readiness.readinessLevel}). Prioritize ${readiness.criticalMissingSkills
        .slice(0, 2)
        .map((s) => s.skillName)
        .join(' and ')} before mass-applying.`,
      actionPath: '/assessment',
      actionLabel: 'Open Skill Assessment',
    });
  } else {
    personalizedActions.push({
      priority: 'Medium',
      title: 'Convert technical readiness into interview proof',
      detail: `At ${readiness.overallScore}% readiness (${readiness.readinessLevel}), strengthen your resume bullets and run mock interviews explaining your system choices.`,
      actionPath: '/roadmap',
      actionLabel: 'Review Roadmap',
    });
  }

  if (completedProjectsCount < 2) {
    personalizedActions.push({
      priority: 'High',
      title: `Ship ${2 - completedProjectsCount} more deployed portfolio project(s)`,
      detail: `You currently have ${completedProjectsCount} completed tracked project(s). Having 2 live projects with clean GitHub READMEs significantly improves internship shortlisting.`,
      actionPath: '/projects',
      actionLabel: 'Browse Recommended Projects',
    });
  }

  const dsaSection = sections.find((s) => s.id === 'dsa');
  if (dsaSection && dsaSection.progressPercent < 60) {
    personalizedActions.push({
      priority: 'Medium',
      title: 'Advance core DSA topics for online assessments',
      detail: `DSA tracker is at ${dsaSection.progressPercent}%. Focus next on Arrays/Hashing and Trees/Graphs fundamentals.`,
      actionPath: '/resources',
      actionLabel: 'Open DSA Resources',
    });
  }

  const overallPrepPercent = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  res.json({
    roleName: role?.role_name || 'Target Role',
    readinessScore: readiness.overallScore,
    readinessLevel: readiness.readinessLevel,
    overallPrepPercent,
    completedItems,
    totalItems,
    sections,
    projectTracker,
    completedProjectsCount,
    personalizedActions,
  });
});

router.put('/item', requireAuth, validateBody(toggleItemSchema), (req, res) => {
  const { section, itemKey, completed, notes = '' } = req.validatedBody;
  db.prepare(`
    INSERT INTO internship_prep_items (id, user_id, section, item_key, completed, notes, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(user_id, section, item_key) DO UPDATE SET
      completed = excluded.completed,
      notes = excluded.notes,
      updated_at = datetime('now')
  `).run(crypto.randomUUID(), req.user.id, section, itemKey, completed ? 1 : 0, notes);

  if (completed) {
    logUserActivity(req.user.id, 'internship_prep', `Completed internship prep item (${section})`, 15);
  }

  res.json({ ok: true, section, itemKey, completed });
});

export default router;
