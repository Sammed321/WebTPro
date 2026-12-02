import crypto from 'node:crypto';
import { db, safeJsonParse } from '../db/sqlite.js';
import { PROFICIENCY_WEIGHTS, computeReadiness } from './readinessEngine.js';

function formatDurationWeeks(hours, weeklyHours) {
  const safeWeekly = Math.max(3, Number(weeklyHours) || 10);
  const weeks = Math.max(1, Math.ceil(hours / safeWeekly));
  return weeks === 1 ? '1 week' : `${weeks} weeks`;
}

export function buildNextSkillRecommendations(readiness, user = {}) {
  const missingOrIncomplete = readiness.skills
    .filter((s) => s.status !== 'Proficient')
    .map((s) => {
      const currentFactor = PROFICIENCY_WEIGHTS[s.status] ?? 0;
      const levelBonus = s.proficiencyLevel === 'Beginner' ? 1.25 : s.proficiencyLevel === 'Intermediate' ? 1.0 : 0.85;
      const momentumBonus = s.status === 'Currently Learning' ? 1.15 : 1.0;
      const priorityScore = s.importanceWeight * (1 - currentFactor) * levelBonus * momentumBonus;

      return {
        ...s,
        priorityScore,
      };
    })
    .sort((a, b) => b.priorityScore - a.priorityScore || a.sequenceOrder - b.sequenceOrder);

  const topThree = missingOrIncomplete.slice(0, 3).map((sk) => {
    const whyImportant =
      sk.importanceLevel === 'Essential'
        ? `${sk.skillName} carries the highest core weight (3x) for this role and is expected in most internship evaluations.`
        : sk.importanceLevel === 'Important'
          ? `${sk.skillName} (2x weight) strengthens your ${sk.category} foundation and unlocks intermediate projects.`
          : `${sk.skillName} adds valuable versatility to your ${sk.category} toolkit.`;

    const whyNow =
      sk.status === 'Currently Learning'
        ? `You are already learning ${sk.skillName} (35% credit) — pushing to Familiar/Proficient yields fast readiness gains.`
        : sk.proficiencyLevel === 'Beginner'
          ? `As a ${sk.proficiencyLevel.toLowerCase()}-friendly gap in ${sk.category}, closing it quickly stabilizes your core foundation.`
          : `Closing this ${sk.category} gap directly lifts one of your key role pillars (~${sk.estimatedHours} hrs estimated).`;

    return {
      id: sk.id,
      skillName: sk.skillName,
      category: sk.category,
      importanceLevel: sk.importanceLevel,
      proficiencyLevel: sk.proficiencyLevel,
      currentStatus: sk.status,
      estimatedHours: sk.estimatedHours,
      estimatedDuration: formatDurationWeeks(sk.estimatedHours, user.weeklyHours || 10),
      resourceUrl: sk.resourceUrl,
      resourceLabel: sk.resourceLabel,
      whyImportant,
      whyNow,
    };
  });

  const weeklyHours = Number(user.weeklyHours) || 10;
  const weeksToTarget = Math.max(1, Math.ceil(readiness.remainingHours / Math.max(3, weeklyHours)));

  return {
    engineLabel: 'CareerPath Rule-Based Skill Graph Engine (Local Deterministic Analysis)',
    nextSkills: topThree,
    studyPlanSummary: {
      weeklyHours,
      remainingHours: readiness.remainingHours,
      estimatedWeeksToFullReadiness: weeksToTarget,
      academicYearTip:
        user.academicYear === '1st Year'
          ? 'As a 1st-year student, focus first on Beginner Essential skills and build 1–2 small projects before heavy interview prep.'
          : user.academicYear === '2nd Year'
            ? 'As a 2nd-year student, pair core technical skills with 2 deployed portfolio projects and steady DSA practice for summer internships.'
            : 'Prioritize closing remaining Essential gaps, shipping deployed projects, and running timed mock interviews.',
    },
  };
}

export function buildAndSyncRoadmap(user, role, skills, userSkillMap, projects) {
  const weeklyHours = Math.max(3, Number(user.weekly_hours ?? user.weeklyHours) || 10);
  const readiness = computeReadiness(skills, userSkillMap);

  // Partition role skills cleanly into Phases 1-3
  const beginnerEssential = readiness.skills.filter(
    (s) => s.proficiencyLevel === 'Beginner' || (s.sequenceOrder <= 6 && s.proficiencyLevel !== 'Advanced')
  );
  const intermediateCore = readiness.skills.filter(
    (s) =>
      !beginnerEssential.some((b) => b.id === s.id) &&
      (s.proficiencyLevel === 'Intermediate' || s.importanceLevel !== 'Optional')
  );
  const advancedOrSpecialized = readiness.skills.filter(
    (s) =>
      !beginnerEssential.some((b) => b.id === s.id) &&
      !intermediateCore.some((c) => c.id === s.id)
  );

  // Ensure Phase 2 and Phase 3 always have meaningful topics even for concise role trees
  const phase1Skills = beginnerEssential.slice(0, Math.max(3, beginnerEssential.length));
  const phase2Skills =
    intermediateCore.length > 0
      ? intermediateCore
      : readiness.skills.slice(Math.ceil(readiness.skills.length * 0.4), Math.ceil(readiness.skills.length * 0.75));
  const phase3Skills =
    advancedOrSpecialized.length > 0
      ? advancedOrSpecialized
      : readiness.skills.slice(Math.ceil(readiness.skills.length * 0.75));

  const calcHoursRemaining = (arr) =>
    Math.max(
      6,
      arr.reduce((sum, s) => sum + Math.round(s.estimatedHours * (1 - (PROFICIENCY_WEIGHTS[s.status] ?? 0))), 0)
    );

  const p1Hours = calcHoursRemaining(phase1Skills);
  const p2Hours = calcHoursRemaining(phase2Skills);
  const p3Hours = calcHoursRemaining(phase3Skills);
  const p4Hours = 36;
  const p5Hours = 24;

  const blueprint = [
    {
      milestoneKey: 'phase-1-foundation',
      phase: 'Phase 1: Foundation',
      title: `${role.role_name || role.roleName} Foundations & Tooling`,
      description:
        'Establish rock-solid syntax, core workflows, Git/GitHub version control, and beginner essentials so higher-level frameworks click naturally.',
      duration: formatDurationWeeks(p1Hours, weeklyHours),
      estimatedHours: p1Hours,
      skillsCovered: phase1Skills.map((s) => ({
        id: s.id,
        skillName: s.skillName,
        status: s.status,
        resourceUrl: s.resourceUrl,
      })),
      objectives: [
        'Complete foundational concepts for all Beginner-level role skills',
        'Set up clean local editor, Git, and GitHub repository habits',
        'Build mini exercises verifying each core concept without copy-pasting',
      ],
      assignments: [
        'Push at least 3 small focused practice exercises to GitHub with clear READMEs',
        'Reach Familiar or Proficient status on Phase 1 essential skills',
      ],
      resources: phase1Skills.slice(0, 3).map((s) => ({ label: s.resourceLabel, url: s.resourceUrl })),
      defaultChecklist: [
        'Environment, Git, and GitHub workflow configured',
        'Completed foundational tutorials for core beginner skills',
        'Built and pushed a small hands-on starter exercise',
      ],
      sequence: 1,
    },
    {
      milestoneKey: 'phase-2-core',
      phase: 'Phase 2: Core Technical Skills',
      title: `Core ${role.role_name || role.roleName} Stack & Problem Solving`,
      description:
        'Bridge fundamentals into production-grade libraries, structured problem solving, data handling, and intermediate role capabilities.',
      duration: formatDurationWeeks(p2Hours, weeklyHours),
      estimatedHours: p2Hours,
      skillsCovered: phase2Skills.map((s) => ({
        id: s.id,
        skillName: s.skillName,
        status: s.status,
        resourceUrl: s.resourceUrl,
      })),
      objectives: [
        'Develop fluency across core intermediate frameworks and data flows',
        'Debug errors systematically using logs, DevTools, and documentation',
        'Practice clean modular code organization and error handling',
      ],
      assignments: [
        `Complete the beginner-tier project: ${projects[0]?.title || 'Starter Role Application'}`,
        'Document architecture trade-offs and setup steps in your repo README',
      ],
      resources: phase2Skills.slice(0, 3).map((s) => ({ label: s.resourceLabel, url: s.resourceUrl })),
      defaultChecklist: [
        'Built a working feature integrating core tools/APIs end-to-end',
        'Solved core practice problems in the role domain',
        'Completed beginner portfolio project with clean code',
      ],
      sequence: 2,
    },
    {
      milestoneKey: 'phase-3-advanced',
      phase: 'Phase 3: Advanced Skills',
      title: 'Architecture, Optimization & Production Standards',
      description:
        'Level up into performance, security, automated testing, deployment hygiene, and deeper system thinking that distinguish top interns.',
      duration: formatDurationWeeks(p3Hours, weeklyHours),
      estimatedHours: p3Hours,
      skillsCovered: phase3Skills.map((s) => ({
        id: s.id,
        skillName: s.skillName,
        status: s.status,
        resourceUrl: s.resourceUrl,
      })),
      objectives: [
        'Apply testing, validation, security, or performance practices',
        'Understand how production environments, deployments, and scale work',
        'Eliminate remaining critical gaps identified by the Readiness Engine',
      ],
      assignments: [
        'Add validation, error states, and automated checks to your intermediate work',
        'Deploy one working project publicly and verify responsiveness across screens',
      ],
      resources: phase3Skills.slice(0, 3).map((s) => ({ label: s.resourceLabel, url: s.resourceUrl })),
      defaultChecklist: [
        'Applied testing, security, or performance optimization patterns',
        'Deployed an application or published an interactive case study/notebook',
        'Reviewed all Critical Missing Skills in Skill Assessment',
      ],
      sequence: 3,
    },
    {
      milestoneKey: 'phase-4-projects',
      phase: 'Phase 4: Practical Projects',
      title: 'Portfolio Capstone & Real-World Problem Solving',
      description:
        'Ship 1–2 portfolio-grade projects solving concrete student or industry problems, complete with live demos and architecture writeups.',
      duration: formatDurationWeeks(p4Hours, weeklyHours),
      estimatedHours: p4Hours,
      skillsCovered: (projects || []).slice(0, 3).map((p) => ({
        id: p.id,
        skillName: p.title,
        status: p.difficulty,
        resourceUrl: '/projects',
      })),
      objectives: [
        'Scope a real problem statement and design a maintainable solution',
        'Demonstrate multiple Essential skills working together seamlessly',
        'Write recruiter-ready READMEs with demo links, screenshots, and tech choices',
      ],
      assignments: [
        `Build and ship: ${projects[1]?.title || projects[0]?.title || 'Intermediate Role Capstone'}`,
        'Get peer feedback on UX, edge cases, and code clarity',
      ],
      resources: [
        { label: 'Project Recommendation Engine', url: '/projects' },
        { label: 'GitHub Skills', url: 'https://skills.github.com/' },
      ],
      defaultChecklist: [
        'Scoped features and repository structure for primary portfolio project',
        'Implemented core interactive features and verified edge cases',
        'Published clean GitHub repo with live link or demo walkthrough',
      ],
      sequence: 4,
    },
    {
      milestoneKey: 'phase-5-internship',
      phase: 'Phase 5: Internship Preparation',
      title: 'Interview Readiness, Resume & Applications',
      description:
        'Polish your 1-page technical resume, GitHub profile, core CS/DSA fundamentals, and mock interviews to apply with confidence.',
      duration: formatDurationWeeks(p5Hours, weeklyHours),
      estimatedHours: p5Hours,
      skillsCovered: [
        { id: 'prep-resume', skillName: '1-Page ATS Resume', status: 'Checklist', resourceUrl: '/internship' },
        { id: 'prep-dsa', skillName: 'DSA & Problem Solving', status: 'Checklist', resourceUrl: '/internship' },
        { id: 'prep-mock', skillName: 'Mock Interviews', status: 'Checklist', resourceUrl: '/internship' },
      ],
      objectives: [
        'Distill project impact into crisp 1-line quantified resume bullets',
        'Revise core CS subjects (OOP, DBMS, Networks, OS) and domain fundamentals',
        'Complete timed mock interviews and apply systematically to internships',
      ],
      assignments: [
        'Complete all sections inside the Internship Readiness Center',
        'Conduct at least 2 timed mock interviews explaining your capstone projects',
      ],
      resources: [
        { label: 'Internship Readiness Center', url: '/internship' },
        { label: 'NeetCode Practice Roadmap', url: 'https://neetcode.io/' },
      ],
      defaultChecklist: [
        'Resume reviewed and pinned GitHub projects polished',
        'Core CS & role-specific interview topics revised',
        'Completed mock interview practice and application tracker setup',
      ],
      sequence: 5,
    },
  ];

  // Upsert roadmap row
  let roadmapRow = db
    .prepare('SELECT * FROM roadmaps WHERE user_id = ? AND role_id = ?')
    .get(user.id, role.id);

  if (!roadmapRow) {
    const roadmapId = crypto.randomUUID();
    db.prepare(
      'INSERT INTO roadmaps (id, user_id, role_id, completion_percentage, weekly_hours) VALUES (?, ?, ?, 0, ?)'
    ).run(roadmapId, user.id, role.id, weeklyHours);
    roadmapRow = db.prepare('SELECT * FROM roadmaps WHERE id = ?').get(roadmapId);
  } else if (roadmapRow.weekly_hours !== weeklyHours) {
    db.prepare('UPDATE roadmaps SET weekly_hours = ?, updated_at = datetime(\'now\') WHERE id = ?').run(
      weeklyHours,
      roadmapRow.id
    );
  }

  // Ensure milestones exist in DB and preserve saved user statuses/checklists
  const existingMilestones = db
    .prepare('SELECT * FROM milestones WHERE roadmap_id = ? ORDER BY sequence ASC')
    .all(roadmapRow.id);
  const existingMap = new Map(existingMilestones.map((m) => [m.milestone_key, m]));

  const upsertMilestone = db.prepare(`
    INSERT INTO milestones (
      id, roadmap_id, milestone_key, phase, title, description, duration, status, checklist_state, sequence
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(roadmap_id, milestone_key) DO UPDATE SET
      phase = excluded.phase,
      title = excluded.title,
      description = excluded.description,
      duration = excluded.duration,
      sequence = excluded.sequence
  `);

  const mergedMilestones = [];
  for (const item of blueprint) {
    const saved = existingMap.get(item.milestoneKey);
    const initialChecklist = item.defaultChecklist.map((text, idx) => ({
      id: `${item.milestoneKey}-chk-${idx}`,
      label: text,
      done: false,
    }));

    const checklistState = saved ? safeJsonParse(saved.checklist_state, initialChecklist) : initialChecklist;

    // Auto-complete Phase 1 if all Phase 1 skills are Proficient and user hasn't explicitly touched it
    let status = saved ? saved.status : 'pending';
    const allSkillsProficient =
      item.sequence <= 3 &&
      item.skillsCovered.length > 0 &&
      item.skillsCovered.every((sk) => sk.status === 'Proficient');

    if (!saved && allSkillsProficient) {
      status = 'completed';
    }

    upsertMilestone.run(
      saved ? saved.id : crypto.randomUUID(),
      roadmapRow.id,
      item.milestoneKey,
      item.phase,
      item.title,
      item.description,
      item.duration,
      status,
      JSON.stringify(checklistState),
      item.sequence
    );

    mergedMilestones.push({
      id: saved ? saved.id : undefined,
      milestoneKey: item.milestoneKey,
      phase: item.phase,
      title: item.title,
      description: item.description,
      duration: item.duration,
      estimatedHours: item.estimatedHours,
      status,
      checklist: checklistState,
      skillsCovered: item.skillsCovered,
      objectives: item.objectives,
      assignments: item.assignments,
      resources: item.resources,
      sequence: item.sequence,
    });
  }

  // Re-fetch persisted IDs cleanly & compute lock state + completion %
  const persisted = db
    .prepare('SELECT * FROM milestones WHERE roadmap_id = ? ORDER BY sequence ASC')
    .all(roadmapRow.id);
  const idByKey = new Map(persisted.map((p) => [p.milestone_key, p.id]));

  let completedMilestones = 0;
  let remainingTotalHours = 0;

  const finalMilestones = mergedMilestones.map((m, idx) => {
    const prev = idx > 0 ? mergedMilestones[idx - 1] : null;
    const prevSkillMatch =
      m.sequence <= 3 &&
      m.skillsCovered.some((sk) => sk.status === 'Familiar' || sk.status === 'Proficient' || sk.status === 'Currently Learning');
    const prevChecklistStarted = prev && prev.checklist.some((c) => c.done);
    const unlocked =
      idx === 0 ||
      m.status !== 'pending' ||
      (prev && (prev.status === 'completed' || prev.status === 'in_progress' || prevChecklistStarted)) ||
      prevSkillMatch;

    if (m.status === 'completed') completedMilestones += 1;
    else remainingTotalHours += m.estimatedHours;

    return {
      ...m,
      id: idByKey.get(m.milestoneKey),
      unlocked,
      lockReason: unlocked
        ? null
        : `Complete or start "${prev?.phase}" (or advance a skill in this phase) to unlock.`,
    };
  });

  const completionPercentage =
    finalMilestones.length > 0 ? Math.round((completedMilestones / finalMilestones.length) * 100) : 0;

  db.prepare("UPDATE roadmaps SET completion_percentage = ?, updated_at = datetime('now') WHERE id = ?").run(
    completionPercentage,
    roadmapRow.id
  );

  const estimatedCompletionDate = new Date();
  const totalWeeksRemaining = Math.max(0, Math.ceil(remainingTotalHours / weeklyHours));
  estimatedCompletionDate.setDate(estimatedCompletionDate.getDate() + totalWeeksRemaining * 7);

  return {
    roadmapId: roadmapRow.id,
    roleId: role.id,
    roleName: role.role_name || role.roleName,
    weeklyHours,
    completionPercentage,
    completedMilestones,
    totalMilestones: finalMilestones.length,
    remainingHours: remainingTotalHours,
    estimatedWeeksRemaining: totalWeeksRemaining,
    estimatedCompletionDate: estimatedCompletionDate.toISOString().slice(0, 10),
    milestones: finalMilestones,
  };
}

export function scoreProjectsForUser(projects, userSkillMap, skillsByRole, userProjectsMap) {
  const skillStatusByName = new Map();
  for (const sk of skillsByRole) {
    skillStatusByName.set((sk.skill_name || sk.skillName).toLowerCase(), userSkillMap[sk.id] || 'Not Started');
  }

  const tierOrder = { Beginner: 1, Intermediate: 2, Advanced: 3 };

  return projects
    .map((proj) => {
      const technologies = safeJsonParse(proj.technologies, []);
      const matchedSkills = [];
      const missingSkills = [];

      for (const tech of technologies) {
        const st = skillStatusByName.get(tech.toLowerCase()) || 'Not Started';
        if (st === 'Proficient' || st === 'Familiar') {
          matchedSkills.push({ name: tech, status: st });
        } else {
          missingSkills.push({ name: tech, status: st });
        }
      }

      const overlapRatio = technologies.length > 0 ? matchedSkills.length / technologies.length : 0;
      const tracking = userProjectsMap[proj.id] || { status: 'Not Started', repoUrl: '' };

      let recommendationReason = 'Great stretch project to learn core role technologies hands-on.';
      if (overlapRatio >= 0.65) {
        recommendationReason = `Strong match: you already know ${matchedSkills.length} of ${technologies.length} core technologies.`;
      } else if (overlapRatio >= 0.35) {
        recommendationReason = `Balanced growth pick: builds directly on ${matchedSkills.map((m) => m.name).join(', ')} while closing ${missingSkills.length} gaps.`;
      }

      return {
        id: proj.id,
        roleId: proj.role_id,
        title: proj.title,
        description: proj.description,
        problemStatement: proj.problem_statement,
        features: safeJsonParse(proj.features, []),
        difficulty: proj.difficulty,
        estimatedTime: proj.estimated_time,
        technologies,
        skillsDemonstrated: safeJsonParse(proj.skills_demonstrated, []),
        implementationSteps: safeJsonParse(proj.implementation_steps, []),
        matchedSkills,
        missingSkills,
        matchPercentage: Math.round(overlapRatio * 100),
        recommendationReason,
        userStatus: tracking.status,
        repoUrl: tracking.repoUrl,
      };
    })
    .sort((a, b) => b.matchPercentage - a.matchPercentage || tierOrder[a.difficulty] - tierOrder[b.difficulty]);
}
