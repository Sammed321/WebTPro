import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { db } from '../db/adapter.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth, logUserActivity, isSafeHttpUrl } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { computeReadiness } from '../services/readinessEngine.js';

const router = express.Router();

export const INTERNSHIP_SECTIONS = [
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

export function getTotalChecklistItems() {
  return INTERNSHIP_SECTIONS.reduce((sum, sec) => sum + sec.items.length, 0);
}

const toggleItemSchema = z.object({
  section: z.string().min(1),
  itemKey: z.string().min(1),
  completed: z.boolean(),
  notes: z.string().max(400).optional(),
  evidenceUrl: z
    .string()
    .trim()
    .refine(isSafeHttpUrl, 'Enter a valid http(s) evidence URL or leave blank')
    .optional(),
});

const jdCompareSchema = z.object({
  jobTitle: z.string().trim().max(120).optional().default('Target Software / Tech Intern'),
  description: z.string().trim().min(15, 'Paste at least a short internship description (15+ characters)').max(6000),
});

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const roleId = req.user.active_role_id || 'fullstack-web-developer';
    const role = await db.get('SELECT * FROM career_roles WHERE id = ?', roleId);
    const skills = await db.all('SELECT * FROM skills WHERE role_id = ?', roleId);
    const userSkillRows = await db.all('SELECT * FROM user_skills WHERE user_id = ?', req.user.id);
    const userSkillMap = {};
    const userEvidenceMap = {};
    for (const r of userSkillRows) {
      userSkillMap[r.skill_id] = r.status;
      userEvidenceMap[r.skill_id] = {
        validationTier: r.validation_tier || 'self_reported',
        quizScore: r.quiz_score ?? null,
        practicalDone: Boolean(r.practical_done),
        miniProjectDone: Boolean(r.mini_project_done),
      };
    }

    const readiness = computeReadiness(skills, userSkillMap, userEvidenceMap);

    const savedRows = await db.all(
      'SELECT section, item_key, completed, notes, evidence_url FROM internship_prep_items WHERE user_id = ?',
      req.user.id
    );
    const savedMap = new Map(savedRows.map((r) => [`${r.section}:${r.item_key}`, r]));

    let totalItems = 0;
    let completedItems = 0;
    let verifiedEvidenceLinks = 0;

    const sections = INTERNSHIP_SECTIONS.map((sec) => {
      const items = sec.items.map((item) => {
        totalItems += 1;
        const saved = savedMap.get(`${sec.id}:${item.key}`);
        const done = Boolean(saved?.completed);
        const evUrl = saved?.evidence_url || '';
        if (done) completedItems += 1;
        if (evUrl) verifiedEvidenceLinks += 1;
        return {
          ...item,
          completed: done,
          notes: saved?.notes || '',
          evidenceUrl: evUrl,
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

    const roleProjects = await db.all('SELECT id, title, difficulty FROM projects WHERE role_id = ?', roleId);
    const trackedRows = await db.all(
      `SELECT up.project_id, up.status, up.repo_url, up.live_url, up.readme_verified, p.title, p.difficulty
       FROM user_projects up
       JOIN projects p ON p.id = up.project_id
       WHERE up.user_id = ?`,
      req.user.id
    );

    const trackedMap = new Map(trackedRows.map((t) => [t.project_id, t]));
    const projectTracker = roleProjects.map((p) => {
      const t = trackedMap.get(p.id);
      return {
        id: p.id,
        title: p.title,
        difficulty: p.difficulty,
        status: t?.status || 'Not Started',
        repoUrl: t?.repo_url || '',
        liveUrl: t?.live_url || '',
        readmeVerified: Boolean(t?.readme_verified),
      };
    });

    const completedProjectsCount = trackedRows.filter((t) => t.status === 'Completed').length;
    const reposWithUrlCount = trackedRows.filter((t) => t.status === 'Completed' && Boolean(t.repo_url)).length;
    const overallPrepPercent = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

    const personalizedActions = [];
    if (readiness.overallScore < 55) {
      personalizedActions.push({
        priority: 'High',
        title: `Close & verify foundational ${role?.role_name || 'role'} skills first`,
        detail: `Your evidence-adjusted skill readiness is ${readiness.overallScore}%. Prioritize ${readiness.criticalMissingSkills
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
        detail: `At ${readiness.overallScore}% readiness, back up resume bullets with live demo links and timed mock explanations.`,
        actionPath: '/roadmap',
        actionLabel: 'Review Roadmap',
      });
    }

    if (completedProjectsCount < 2) {
      personalizedActions.push({
        priority: 'High',
        title: `Ship ${2 - completedProjectsCount} more deployed portfolio project(s) with repo links`,
        detail: `You have ${completedProjectsCount} completed project(s) (${reposWithUrlCount} with verified GitHub link). Ship 2 complete projects for stronger shortlisting.`,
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

    const categoryBreakdown = [
      { category: 'Technical Skills (Verified)', score: readiness.overallScore },
      { category: 'Portfolio Projects', score: Math.min(100, Math.round((completedProjectsCount / 2) * 100)) },
      ...sections.map((s) => ({ category: s.title.replace(' Checklist', '').replace(' Tracker', ''), score: s.progressPercent })),
    ];

    res.json({
      roleName: role?.role_name || 'Target Role',
      readinessScore: readiness.overallScore,
      readinessLevel: readiness.readinessLevel,
      overallPrepPercent,
      completedItems,
      totalItems,
      verifiedEvidenceLinks,
      reposWithUrlCount,
      categoryBreakdown,
      sections,
      projectTracker,
      completedProjectsCount,
      personalizedActions,
    });
  })
);

router.put(
  '/item',
  requireAuth,
  validateBody(toggleItemSchema),
  asyncHandler(async (req, res) => {
    const { section, itemKey, completed, notes = '', evidenceUrl = '' } = req.validatedBody;
    await db.run(
      `INSERT INTO internship_prep_items (id, user_id, section, item_key, completed, notes, evidence_url, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(user_id, section, item_key) DO UPDATE SET
         completed = excluded.completed,
         notes = excluded.notes,
         evidence_url = excluded.evidence_url,
         updated_at = CURRENT_TIMESTAMP`,
      crypto.randomUUID(),
      req.user.id,
      section,
      itemKey,
      db.bool(completed),
      notes,
      evidenceUrl
    );

    if (completed) {
      await logUserActivity(req.user.id, 'internship_prep', `Completed internship prep item (${section})`, 15);
    }

    res.json({ ok: true, section, itemKey, completed, notes, evidenceUrl });
  })
);

router.post(
  '/compare-jd',
  requireAuth,
  validateBody(jdCompareSchema),
  asyncHandler(async (req, res) => {
    const { jobTitle, description } = req.validatedBody;
    const textLower = description.toLowerCase();

    const allSkills = await db.all('SELECT * FROM skills ORDER BY sequence_order ASC');
    const userSkillRows = await db.all('SELECT * FROM user_skills WHERE user_id = ?', req.user.id);
    const userMap = new Map(userSkillRows.map((u) => [u.skill_id, u]));

    // Deduplicate skills by lowercase canonical skill_name, preferring active role skills if duplicate
    const activeRoleId = req.user.active_role_id || 'fullstack-web-developer';
    const sorted = [...allSkills].sort((a, b) =>
      a.role_id === activeRoleId && b.role_id !== activeRoleId ? -1 : b.role_id === activeRoleId && a.role_id !== activeRoleId ? 1 : 0
    );

    const matchedByName = new Map();
    const matchedConcepts = new Set();
    const SYNONYMS = {
      javascript: ['javascript', 'es6', 'js'],
      typescript: ['typescript', 'ts'],
      react: ['react', 'reactjs', 'react.js'],
      'node.js': ['node.js', 'nodejs', 'node'],
      'express.js': ['express', 'expressjs', 'express.js'],
      postgresql: ['postgres', 'postgresql'],
      sql: ['sql', 'mysql', 'sqlite'],
      python: ['python'],
      git: ['git', 'github'],
      docker: ['docker', 'container'],
      kubernetes: ['kubernetes', 'k8s'],
      'rest apis': ['rest', 'restful'],
      html: ['html', 'html5'],
      css: ['css', 'css3', 'tailwind'],
      'data structures and algorithms': ['dsa', 'data structures', 'algorithms', 'leetcode'],
    };

    for (const sk of sorted) {
      const nameLower = sk.skill_name.toLowerCase();
      if (matchedByName.has(nameLower)) continue;

      let matchedConcept = null;
      if (new RegExp(`\\b${nameLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(textLower)) {
        matchedConcept = nameLower;
      } else {
        for (const [concept, list] of Object.entries(SYNONYMS)) {
          const skillRelatesToConcept =
            nameLower === concept ||
            nameLower.startsWith(`${concept} `) ||
            nameLower.includes(`(${concept})`) ||
            (concept === 'git' && nameLower.startsWith('git'));
          if (
            skillRelatesToConcept &&
            list.some((term) => new RegExp(`\\b${term.replace('.', '\\.')}\\b`, 'i').test(textLower))
          ) {
            matchedConcept = concept;
            break;
          }
        }
      }

      if (matchedConcept && !matchedConcepts.has(matchedConcept)) {
        matchedConcepts.add(matchedConcept);
        const userEntry = userMap.get(sk.id);
        matchedByName.set(nameLower, {
          skillId: sk.id,
          skillName: sk.skill_name,
          status: userEntry?.status || 'Not Started',
          validationTier: userEntry?.validation_tier || 'self_reported',
          importanceLevel: sk.importance_level,
        });
      }
    }

    const extracted = Array.from(matchedByName.values());
    const covered = extracted.filter((s) => s.status === 'Proficient' || s.status === 'Familiar');
    const unverifiedCovered = covered.filter((s) => s.validationTier === 'self_reported');
    const missing = extracted.filter((s) => s.status === 'Not Started' || s.status === 'Currently Learning');

    const fitPercent = extracted.length > 0 ? Math.round((covered.length / extracted.length) * 100) : 0;

    res.json({
      jobTitle,
      extractedCount: extracted.length,
      estimatedFitPercent: fitPercent,
      coveredSkills: covered,
      unverifiedSkills: unverifiedCovered,
      missingSkills: missing,
      guidance:
        extracted.length === 0
          ? 'No recognizable technical keywords were matched in this paste. Include languages, frameworks, databases, or tools from the job posting.'
          : missing.length === 0 && unverifiedCovered.length === 0
            ? `Strong match (${fitPercent}%): every matched requirement is backed by your assessed/verified skills.`
            : `You cover ${covered.length} of ${extracted.length} extracted requirements. Next steps: close ${missing.slice(0, 3).map((m) => m.skillName).join(', ') || 'none'} and verify self-reported skills with quizzes or projects.`,
    });
  })
);

export default router;
