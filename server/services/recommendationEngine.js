import crypto from 'node:crypto';
import { db, safeJsonParse } from '../db/sqlite.js';
import { PROFICIENCY_WEIGHTS, computeReadiness } from './readinessEngine.js';

function formatDurationWeeks(hours, weeklyHours) {
  const safeWeekly = Math.max(3, Number(weeklyHours) || 10);
  const weeks = Math.max(1, Math.ceil(hours / safeWeekly));
  return weeks === 1 ? '1 week' : `${weeks} weeks`;
}

// Explicit prerequisite skill graph so advanced frameworks are never recommended before fundamentals
const SKILL_PREREQUISITES = {
  'fs-css': ['fs-html'],
  'fs-js': ['fs-html', 'fs-css'],
  'fs-ts': ['fs-js'],
  'fs-react': ['fs-js'],
  'fs-node': ['fs-js'],
  'fs-express': ['fs-node'],
  'fs-rest': ['fs-express'],
  'fs-auth': ['fs-express'],
  'fs-dbint': ['fs-sql', 'fs-express'],
  'fs-pg': ['fs-sql'],
  'fs-github': ['fs-git'],
  'fs-deploy': ['fs-react', 'fs-git'],

  'fe-css': ['fe-html'],
  'fe-tw': ['fe-css'],
  'fe-js': ['fe-html', 'fe-css'],
  'fe-ts': ['fe-js'],
  'fe-react': ['fe-js'],
  'fe-router': ['fe-react'],
  'fe-api': ['fe-react'],

  'be-exp': ['be-lang'],
  'be-val': ['be-exp'],
  'be-pg': ['be-sql'],
  'be-auth': ['be-exp'],

  'ml-np': ['ml-py'],
  'ml-sk': ['ml-py', 'ml-np'],
  'ml-eval': ['ml-sk'],
  'ml-pt': ['ml-sk', 'ml-math'],
  'ml-nlp': ['ml-pt'],
  'ml-rag': ['ml-nlp'],
  'ml-api': ['ml-sk'],

  'da-win': ['da-sql'],
  'da-pd': ['da-py'],
  'da-bi': ['da-viz'],

  'ds-pd': ['ds-py'],
  'ds-ab': ['ds-stats'],
  'ds-ml': ['ds-pd', 'ds-stats'],
  'ds-ts': ['ds-ml'],

  'sec-owasp': ['sec-net'],
  'sec-burp': ['sec-owasp'],
  'sec-siem': ['sec-linux', 'sec-net'],

  'ux-ia': ['ux-res'],
  'ux-wire': ['ux-ia'],
  'ux-figma': ['ux-wire'],
  'ux-ds': ['ux-figma'],

  'cl-net': ['cl-linux'],
  'cl-comp': ['cl-iam', 'cl-net'],
  'cl-iac': ['cl-comp'],

  'do-net': ['do-linux'],
  'do-cicd': ['do-git'],
  'do-doc': ['do-linux'],
  'do-k8s': ['do-doc', 'do-net'],
  'do-iac': ['do-cloud'],

  'an-comp': ['an-kt', 'an-studio'],
  'an-nav': ['an-comp'],
  'an-coro': ['an-kt'],
  'an-net': ['an-coro'],
  'an-room': ['an-coro'],

  'sde-oop': ['sde-lang'],
  'sde-dsa1': ['sde-lang'],
  'sde-dsa2': ['sde-dsa1'],
  'sde-sys': ['sde-dbms', 'sde-cn'],
};

function isSkillMasteredOrFamiliar(status) {
  return status === 'Familiar' || status === 'Proficient';
}

function getUnmetPrerequisites(skill, skillById) {
  const explicit = SKILL_PREREQUISITES[skill.id] || [];
  const unmet = [];
  for (const preId of explicit) {
    const preSkill = skillById.get(preId);
    if (preSkill && !isSkillMasteredOrFamiliar(preSkill.status)) {
      unmet.push(preSkill);
    }
  }
  return unmet;
}

export function computeNextBestAction({ user, role, readiness, roadmap, completedProjectsCount = 0, prepPercent = 0 }) {
  const skillById = new Map(readiness.skills.map((s) => [s.id, s]));
  const roleName = role.role_name || role.roleName || 'your target role';
  const weeklyHours = Number(user.weekly_hours ?? user.weeklyHours) || 10;

  // 1. Check if student is completely unassessed yet
  const touchedSkills =
    readiness.counts.proficient + readiness.counts.familiar + readiness.counts.learning;

  if (!user.onboarding_completed && !user.onboardingCompleted) {
    return {
      actionType: 'onboarding',
      title: 'Complete your 2-minute guided onboarding',
      whyItMatters:
        'Sharing your academic year, interests, and weekly hours lets CareerPath AI pick the right starting track and pace.',
      estimatedTime: '2 minutes',
      expectedOutcome: 'Receive a tailored target role and step-by-step beginner roadmap.',
      whereYouAre: 'Step 1 of 10 · Getting Started',
      whatHappensAfter: 'You will enter your personalized Career Discovery & Skill Assessment workflow.',
      targetPath: '/onboarding',
      ctaLabel: 'Start Guided Onboarding',
      skillId: null,
    };
  }

  // 2. If technical readiness is strong (>= 60%) and no completed practical project yet -> recommend building a project
  if (readiness.overallScore >= 60 && completedProjectsCount < 1) {
    return {
      actionType: 'project',
      title: `Build your first practical ${roleName} project`,
      whyItMatters:
        `Your skill readiness is already ${readiness.overallScore}% (${readiness.readinessLevel}), so applying those skills in a real project is now more valuable than passive tutorials.`,
      estimatedTime: '1–2 weeks',
      expectedOutcome: 'Demonstrate your skills with working code, GitHub README, and project-verified proficiency.',
      whereYouAre: `Readiness ${readiness.overallScore}% · 0 completed portfolio projects`,
      whatHappensAfter: 'Completed projects unlock Internship Readiness preparation and interview stories.',
      targetPath: '/projects',
      ctaLabel: 'Explore Recommended Projects',
      skillId: null,
    };
  }

  // 3. If skills & projects are strong -> recommend Internship Preparation
  if (readiness.overallScore >= 75 && completedProjectsCount >= 1 && prepPercent < 80) {
    return {
      actionType: 'internship',
      title: 'Prepare your Resume, GitHub & DSA for internships',
      whyItMatters:
        `With ${readiness.overallScore}% technical readiness and ${completedProjectsCount} completed project(s), polishing your resume, GitHub portfolio, and DSA patterns turns skill into interview calls.`,
      estimatedTime: '1–2 weeks',
      expectedOutcome: 'Complete ATS resume, pinned repositories, and core interview prep checklists.',
      whereYouAre: `Internship Prep Checklist at ${prepPercent}%`,
      whatHappensAfter: 'You will be ready to start structured internship applications and mock interviews.',
      targetPath: '/internship',
      ctaLabel: 'Open Internship Center',
      skillId: null,
    };
  }

  // 4. Pick the highest-priority prerequisite-unlocked skill not yet Proficient
  const candidates = readiness.skills
    .filter((s) => s.status !== 'Proficient')
    .map((s) => {
      const unmet = getUnmetPrerequisites(s, skillById);
      const currentFactor = PROFICIENCY_WEIGHTS[s.status] ?? 0;
      const levelScore = s.proficiencyLevel === 'Beginner' ? 1.4 : s.proficiencyLevel === 'Intermediate' ? 1.0 : 0.75;
      const momentum = s.status === 'Currently Learning' ? 1.25 : 1.0;
      const score = s.importanceWeight * (1 - currentFactor) * levelScore * momentum;
      return { skill: s, unmet, score };
    })
    .sort((a, b) => {
      const aUnlocked = a.unmet.length === 0 ? 1 : 0;
      const bUnlocked = b.unmet.length === 0 ? 1 : 0;
      return bUnlocked - aUnlocked || b.score - a.score || a.skill.sequenceOrder - b.skill.sequenceOrder;
    });

  const best = candidates[0];

  // If zero skills assessed at all, prompt either assessment OR first Beginner Essential skill cleanly
  if (touchedSkills === 0 && best) {
    return {
      actionType: 'skill_learn',
      title: `Start learning ${best.skill.skillName} (or rate skills you already know)`,
      whyItMatters: `${best.skill.skillName} is the #1 prerequisite foundation for ${roleName}. If you already know some basics, update your Skill Assessment first.`,
      estimatedTime: `${best.skill.estimatedHours} hrs (~${formatDurationWeeks(best.skill.estimatedHours, weeklyHours)})`,
      expectedOutcome: `Understand core ${best.skill.skillName} concepts, try hands-on exercises, and unlock downstream skills.`,
      whereYouAre: `Just starting ${roleName} (0% assessed)`,
      whatHappensAfter: `Mastering ${best.skill.skillName} unlocks the next ${roleName} milestone and updates your roadmap automatically.`,
      targetPath: `/skills/${best.skill.id}`,
      secondaryPath: '/assessment',
      secondaryLabel: 'Update Skill Assessment',
      ctaLabel: `Start Learning ${best.skill.skillName}`,
      skillId: best.skill.id,
    };
  }

  if (best) {
    const sk = best.skill;
    const actionVerb = sk.status === 'Currently Learning' ? 'Continue mastering' : sk.status === 'Familiar' ? 'Verify & complete' : 'Start learning';
    return {
      actionType: 'skill_learn',
      title: `${actionVerb} ${sk.skillName}`,
      whyItMatters:
        sk.importanceLevel === 'Essential'
          ? `${sk.skillName} is an Essential foundation for ${roleName}, and all of its prerequisites are already met.`
          : `${sk.skillName} strengthens your ${sk.category} skill pillar and directly raises your readiness score.`,
      estimatedTime: `${sk.estimatedHours} hrs (~${formatDurationWeeks(sk.estimatedHours, weeklyHours)})`,
      expectedOutcome: `Complete topics, pass the ${sk.skillName} knowledge check, and finish a practical mini-exercise.`,
      whereYouAre: `${roleName} Readiness: ${readiness.overallScore}% (${readiness.readinessLevel})`,
      whatHappensAfter: `Advances your ${sk.category} mastery and moves you closer to practical projects.`,
      targetPath: `/skills/${sk.id}`,
      secondaryPath: '/assessment',
      secondaryLabel: 'Rate Skill Status',
      ctaLabel: `Open ${sk.skillName} Lesson`,
      skillId: sk.id,
    };
  }

  // Fallback if all skills are Proficient
  const nextMilestone = roadmap?.milestones?.find((m) => m.status !== 'completed');
  return {
    actionType: 'milestone',
    title: nextMilestone ? `Complete ${nextMilestone.phase}: ${nextMilestone.title}` : 'Continue Internship Applications & Mock Interviews',
    whyItMatters: 'All mapped role skills are Proficient—now convert knowledge into verified projects and interview readiness.',
    estimatedTime: nextMilestone ? nextMilestone.duration : '1 week',
    expectedOutcome: 'Finish remaining roadmap tasks and validate readiness.',
    whereYouAre: `${roleName} Readiness: ${readiness.overallScore}%`,
    whatHappensAfter: 'You will complete your CareerPath AI roadmap.',
    targetPath: nextMilestone ? '/roadmap' : '/internship',
    ctaLabel: nextMilestone ? 'Continue Roadmap' : 'Go to Internship Center',
    skillId: null,
  };
}

export function buildNextSkillRecommendations(readiness, user = {}) {
  const skillById = new Map(readiness.skills.map((s) => [s.id, s]));

  const missingOrIncomplete = readiness.skills
    .filter((s) => s.status !== 'Proficient')
    .map((s) => {
      const unmet = getUnmetPrerequisites(s, skillById);
      const currentFactor = PROFICIENCY_WEIGHTS[s.status] ?? 0;
      const levelBonus = s.proficiencyLevel === 'Beginner' ? 1.3 : s.proficiencyLevel === 'Intermediate' ? 1.0 : 0.85;
      const momentumBonus = s.status === 'Currently Learning' ? 1.15 : 1.0;
      const prereqPenalty = unmet.length === 0 ? 1.0 : 0.35;
      const priorityScore = s.importanceWeight * (1 - currentFactor) * levelBonus * momentumBonus * prereqPenalty;

      return {
        ...s,
        unmetPrerequisites: unmet.map((u) => u.skillName),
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
      sk.unmetPrerequisites.length > 0
        ? `Recommended after completing prerequisite(s): ${sk.unmetPrerequisites.join(', ')}.`
        : sk.status === 'Currently Learning'
          ? `You are already learning ${sk.skillName} (35% credit) — pushing to Familiar/Proficient yields fast readiness gains.`
          : `Prerequisites met! Closing this ${sk.category} gap directly lifts your core foundation (~${sk.estimatedHours} hrs estimated).`;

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
      unmetPrerequisites: sk.unmetPrerequisites,
      whyImportant,
      whyNow,
    };
  });

  const weeklyHours = Number(user.weeklyHours) || 10;
  const weeksToTarget = Math.max(1, Math.ceil(readiness.remainingHours / Math.max(3, weeklyHours)));

  return {
    engineLabel: 'CareerPath Prerequisite-Aware Rule Engine (Deterministic Analysis)',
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
  const roleName = role.role_name || role.roleName;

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
      title: `${roleName} Foundations & Essential Building Blocks`,
      description:
        'Establish core mental models, syntax, and Git/GitHub tooling so intermediate frameworks make sense naturally.',
      whatYouWillLearn: `How core building blocks of ${roleName} (${phase1Skills.map((s) => s.skillName).slice(0, 4).join(', ')}) work together in real software.`,
      whyYouNeedToLearnIt:
        'Beginners who skip foundations struggle to debug errors later. Mastering Phase 1 makes every Phase 2 framework 2x faster to learn.',
      prerequisites: ['No prior industry experience needed — just a computer, editor, and steady weekly practice.'],
      topicsCovered: phase1Skills.map((s) => `${s.skillName}: ${s.description}`),
      recommendedStudySequence: phase1Skills.map((s, idx) => `Step ${idx + 1}: Learn ${s.skillName} (~${s.estimatedHours} hrs) & pass its knowledge check`),
      duration: formatDurationWeeks(p1Hours, weeklyHours),
      estimatedHours: p1Hours,
      primarySkillId: phase1Skills[0]?.id || null,
      skillsCovered: phase1Skills.map((s) => ({
        id: s.id,
        skillName: s.skillName,
        status: s.status,
        resourceUrl: s.resourceUrl,
      })),
      objectives: [
        'Understand foundational concepts for all Beginner-level role skills',
        'Set up clean local editor, Git, and GitHub repository habits',
        'Build mini exercises verifying each core concept without copy-pasting',
      ],
      practicalExercises: [
        `Complete the hands-on starter exercises inside the ${phase1Skills[0]?.skillName || 'Phase 1'} Skill Library page`,
        'Push at least 3 small focused practice exercises to GitHub with clear READMEs',
      ],
      miniProject: projects[0]
        ? `Starter Practice: ${projects[0].title} (foundation prototype)`
        : `Build a small single-feature ${roleName} starter demo`,
      completionCriteria: [
        'Understand core concepts of every Phase 1 Essential skill',
        'Pass the knowledge check quiz for at least 2 Phase 1 skills',
        'Build and commit a working starter exercise to GitHub',
      ],
      assignments: [
        'Push at least 3 small focused practice exercises to GitHub with clear READMEs',
        'Reach Familiar or Proficient status on Phase 1 essential skills',
      ],
      resources: phase1Skills.slice(0, 3).map((s) => ({ label: s.resourceLabel, url: s.resourceUrl })),
      defaultChecklist: [
        'Environment, Git, and GitHub workflow configured',
        'Completed foundational lessons & knowledge checks for core beginner skills',
        'Built and pushed a small hands-on starter exercise',
      ],
      sequence: 1,
    },
    {
      milestoneKey: 'phase-2-core',
      phase: 'Phase 2: Core Technical Skills',
      title: `Core ${roleName} Stack & Applied Workflows`,
      description:
        'Connect fundamentals into real-world libraries, APIs, structured data handling, and intermediate problem solving.',
      whatYouWillLearn: `How to build functional features using ${phase2Skills.map((s) => s.skillName).slice(0, 4).join(', ')}.`,
      whyYouNeedToLearnIt:
        'These core technical skills form the bulk of daily internship tickets and project requirements.',
      prerequisites: ['Comfortable with Phase 1 Foundation skills (at least Familiar status recommended).'],
      topicsCovered: phase2Skills.map((s) => `${s.skillName}: ${s.description}`),
      recommendedStudySequence: phase2Skills.map((s, idx) => `Step ${idx + 1}: Study ${s.skillName} (~${s.estimatedHours} hrs) and test edge cases`),
      duration: formatDurationWeeks(p2Hours, weeklyHours),
      estimatedHours: p2Hours,
      primarySkillId: phase2Skills[0]?.id || null,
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
      practicalExercises: [
        `Complete the practical tasks for ${phase2Skills.slice(0, 2).map((s) => s.skillName).join(' and ')}`,
        'Build a multi-step feature handling valid, empty, and error inputs cleanly',
      ],
      miniProject: projects[0]?.title || `Core ${roleName} Application`,
      completionCriteria: [
        'Build a working feature integrating core tools/APIs end-to-end',
        'Pass knowledge checks on primary Phase 2 skills',
        'Complete the Beginner-tier recommended project with clean documentation',
      ],
      assignments: [
        `Complete the beginner-tier project: ${projects[0]?.title || 'Starter Role Application'}`,
        'Document architecture trade-offs and setup steps in your repo README',
      ],
      resources: phase2Skills.slice(0, 3).map((s) => ({ label: s.resourceLabel, url: s.resourceUrl })),
      defaultChecklist: [
        'Built a working feature integrating core tools/APIs end-to-end',
        'Solved core practice exercises in the role domain',
        'Completed beginner portfolio project with clean code',
      ],
      sequence: 2,
    },
    {
      milestoneKey: 'phase-3-advanced',
      phase: 'Phase 3: Advanced Skills',
      title: 'Architecture, Optimization & Production Standards',
      description:
        'Level up into testing, security, performance, deployment hygiene, and deeper system thinking that distinguish top interns.',
      whatYouWillLearn: `Production practices across ${phase3Skills.map((s) => s.skillName).slice(0, 4).join(', ')}.`,
      whyYouNeedToLearnIt:
        'Employers look for candidates who think beyond "it works on my laptop" to security, reliability, and maintainability.',
      prerequisites: ['Completed Phase 2 Core Technical Skills and built at least 1 starter project.'],
      topicsCovered: phase3Skills.map((s) => `${s.skillName}: ${s.description}`),
      recommendedStudySequence: phase3Skills.map((s, idx) => `Step ${idx + 1}: Master ${s.skillName} (~${s.estimatedHours} hrs) in a realistic scenario`),
      duration: formatDurationWeeks(p3Hours, weeklyHours),
      estimatedHours: p3Hours,
      primarySkillId: phase3Skills[0]?.id || null,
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
      practicalExercises: [
        'Add automated checks or validation guards to an existing project',
        'Deploy one project publicly and verify desktop + mobile layouts',
      ],
      miniProject: 'Production-hardened upgrade to your Phase 2 build (validation, error handling, deployment)',
      completionCriteria: [
        'Applied testing, security, or performance optimization patterns',
        'Zero unstarted Critical Essential skills remaining',
        'Deployed a working public build',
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
      whatYouWillLearn: 'End-to-end scoping, architecture decisions, testing, deployment, and project storytelling.',
      whyYouNeedToLearnIt:
        'Real working projects are the strongest evidence for first- and second-year students without prior job experience.',
      prerequisites: ['Solid Phase 1–2 fluency and readiness score around 60%+.'],
      topicsCovered: (projects || []).slice(0, 3).map((p) => `${p.title} (${p.difficulty}): ${p.description}`),
      recommendedStudySequence: [
        'Step 1: Choose an Intermediate project matched to your skills in Project Engine',
        'Step 2: Break features into weekly Weekly Planner milestones',
        'Step 3: Deploy, verify edge cases, and record a clean README walkthrough',
      ],
      duration: formatDurationWeeks(p4Hours, weeklyHours),
      estimatedHours: p4Hours,
      primarySkillId: null,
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
      practicalExercises: [
        `Implement ${projects[1]?.title || projects[0]?.title || 'your capstone project'} step-by-step`,
        'Ask a peer to test your deployed app and fix the top 3 usability bugs they find',
      ],
      miniProject: projects[1]?.title || projects[0]?.title || 'Intermediate Role Capstone',
      completionCriteria: [
        'At least 1 Intermediate/Advanced project marked Completed with a GitHub repo link',
        'README includes problem statement, architecture notes, and screenshots',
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
      whatYouWillLearn: 'ATS resume clarity, GitHub portfolio presentation, DSA patterns, Core CS revision, and behavioral storytelling.',
      whyYouNeedToLearnIt:
        'Even capable builders miss interviews when their resume hides their impact or they freeze during technical walkthroughs.',
      prerequisites: ['At least 1–2 completed projects and strong foundational skills.'],
      topicsCovered: [
        'Single-page ATS resume formatting & quantified project bullets',
        'GitHub profile README & pinned repository hygiene',
        'Core CS subjects (OOP, DBMS, OS, Networks) & DSA patterns',
        'Mock interviews & structured application tracking',
      ],
      recommendedStudySequence: [
        'Step 1: Complete Resume & GitHub Portfolio checklists',
        'Step 2: Revise DSA & Core CS topics in Interview Preparation',
        'Step 3: Practice 2+ timed mock interviews and launch targeted applications',
      ],
      duration: formatDurationWeeks(p5Hours, weeklyHours),
      estimatedHours: p5Hours,
      primarySkillId: null,
      skillsCovered: [
        { id: 'prep-resume', skillName: '1-Page ATS Resume', status: 'Checklist', resourceUrl: '/resume-portfolio' },
        { id: 'prep-dsa', skillName: 'DSA & Problem Solving', status: 'Checklist', resourceUrl: '/interview-prep' },
        { id: 'prep-mock', skillName: 'Mock Interviews', status: 'Checklist', resourceUrl: '/internship' },
      ],
      objectives: [
        'Distill project impact into crisp 1-line quantified resume bullets',
        'Revise core CS subjects (OOP, DBMS, Networks, OS) and domain fundamentals',
        'Complete timed mock interviews and apply systematically to internships',
      ],
      practicalExercises: [
        'Write 2-minute spoken walkthroughs for each pinned GitHub project',
        'Complete all sections inside Internship Readiness Center',
      ],
      miniProject: 'Recruiter-Ready Portfolio + 1-Page Resume + Application Tracker',
      completionCriteria: [
        'Resume and GitHub portfolio checklists at 100%',
        'Completed at least 2 mock interviews',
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
    db.prepare("UPDATE roadmaps SET weekly_hours = ?, updated_at = datetime('now') WHERE id = ?").run(
      weeklyHours,
      roadmapRow.id
    );
  }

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
      ...item,
      status,
      checklist: checklistState,
    });
  }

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
      m.skillsCovered.some(
        (sk) => sk.status === 'Familiar' || sk.status === 'Proficient' || sk.status === 'Currently Learning'
      );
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
    roleName,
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
