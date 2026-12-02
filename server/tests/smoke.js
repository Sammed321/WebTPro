import assert from 'node:assert/strict';

const BASE = process.env.API_BASE || 'http://127.0.0.1:5000/api';

async function apiCall(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function createStudent(name, year, domain) {
  const email = `smoke_${Date.now()}_${Math.random().toString(36).slice(2, 6)}@college.edu`;
  const signup = await apiCall('/auth/signup', {
    method: 'POST',
    body: {
      name,
      email,
      password: 'Password123',
      college: 'Acceptance Test College',
      academicYear: year,
      department: 'CSE',
      preferredDomain: domain,
      weeklyHours: 10,
    },
  });
  assert.equal(signup.status, 201);
  return signup.data.token;
}

async function run() {
  // 0. Health, Roles & Deep Career Guides, Skill Library
  const health = await apiCall('/health');
  assert.equal(health.status, 200);

  const roles = await apiCall('/roles');
  assert.equal(roles.status, 200);
  assert.equal(roles.data.roles.length, 12);

  const roleGuide = await apiCall('/roles/fullstack-web-developer');
  assert.equal(roleGuide.status, 200);
  assert.ok(roleGuide.data.guide.overview.whatIsJob);
  assert.ok(roleGuide.data.guide.faqs.length >= 1);

  const cmp = await apiCall('/roles/compare?roleA=fullstack-web-developer&roleB=frontend-developer');
  assert.equal(cmp.status, 200);
  assert.ok(cmp.data.comparison.sharedSkills.length >= 1);

  const unauth = await apiCall('/dashboard');
  assert.equal(unauth.status, 401);

  // =========================================================================
  // STUDENT A: First-year student with NO programming knowledge
  // =========================================================================
  const tokenA = await createStudent('Student A (Beginner)', '1st Year', 'Web Development');

  // Guided onboarding flow
  const onbA = await apiCall('/auth/onboarding', {
    method: 'PATCH',
    token: tokenA,
    body: {
      experienceLevel: 'Complete beginner',
      interests: ['Web Development'],
      weeklyHours: 8,
      careerGoal: 'Explore different technology domains',
      complete: true,
    },
  });
  assert.equal(onbA.status, 200);
  assert.equal(onbA.data.user.onboardingCompleted, true);
  assert.equal(onbA.data.user.learningMode, 'guided');
  assert.equal(onbA.data.recommendation.roleId, 'frontend-developer');

  const dashA = await apiCall('/dashboard', { token: tokenA });
  assert.equal(dashA.status, 200);
  assert.equal(dashA.data.widgets.readinessScore, 0);
  // Must recommend HTML first, never React before JS!
  assert.ok(dashA.data.nextBestAction.title.toLowerCase().includes('html'));
  assert.ok(dashA.data.weeklyPlanPreview.length === 7);

  // Educational roadmap + Weekly planner reschedule
  const roadmapA = await apiCall('/roadmap', { token: tokenA });
  assert.equal(roadmapA.status, 200);
  assert.equal(roadmapA.data.roadmap.milestones.length, 5);
  assert.ok(roadmapA.data.roadmap.milestones[0].whatYouWillLearn);
  assert.ok(roadmapA.data.roadmap.milestones[0].completionCriteria.length >= 2);

  const plannerA = await apiCall('/planner', { token: tokenA });
  assert.equal(plannerA.status, 200);
  assert.equal(plannerA.data.tasks.length, 7);
  const resched = await apiCall(`/planner/tasks/${plannerA.data.tasks[0].id}`, {
    method: 'PATCH',
    token: tokenA,
    body: { dayOfWeek: 'Sunday', completed: true },
  });
  assert.equal(resched.status, 200);

  // =========================================================================
  // STUDENT B: Second-year student who knows HTML & CSS (needs JS before React)
  // =========================================================================
  const tokenB = await createStudent('Student B (2nd Year)', '2nd Year', 'Full Stack Web Development');
  await apiCall('/auth/onboarding', {
    method: 'PATCH',
    token: tokenB,
    body: {
      experienceLevel: 'Know basic programming',
      interests: ['Web Development'],
      weeklyHours: 12,
      careerGoal: 'Build industry-ready skills',
      activeRoleId: 'fullstack-web-developer',
      complete: true,
    },
  });

  // Mark HTML & CSS Proficient
  await apiCall('/assessment/bulk', {
    method: 'PUT',
    token: tokenB,
    body: {
      updates: [
        { skillId: 'fs-html', status: 'Proficient' },
        { skillId: 'fs-css', status: 'Proficient' },
      ],
    },
  });

  const dashB = await apiCall('/dashboard', { token: tokenB });
  assert.equal(dashB.status, 200);
  // Must recommend JavaScript or Responsive Design, NEVER React before JavaScript!
  assert.ok(!dashB.data.nextBestAction.title.toLowerCase().includes('react'));

  // Open JavaScript Skill Learning Page & verify via quiz (Evidence-Based Validation)
  const jsSkill = await apiCall('/skills/fs-js', { token: tokenB });
  assert.equal(jsSkill.status, 200);
  assert.ok(jsSkill.data.curriculum.topics.length >= 5);
  const quizRes = await apiCall('/skills/fs-js/verify-quiz', {
    method: 'POST',
    token: tokenB,
    body: { answers: [1, 0, 0] },
  });
  assert.equal(quizRes.status, 200);
  assert.equal(quizRes.data.passed, true);
  assert.equal(quizRes.data.validationTier, 'assessment_verified');

  // =========================================================================
  // STUDENT C: Strong technical skills + completed projects -> Internship Prep
  // =========================================================================
  const tokenC = await createStudent('Student C (Intern Ready)', '2nd Year', 'Full Stack Web Development');
  await apiCall('/auth/onboarding', {
    method: 'PATCH',
    token: tokenC,
    body: {
      experienceLevel: 'Already have development experience',
      interests: ['Web Development'],
      weeklyHours: 15,
      careerGoal: 'Get my first internship',
      activeRoleId: 'fullstack-web-developer',
      complete: true,
    },
  });

  // Mark core skills proficient to reach >= 75% readiness
  const fsSkills = (await apiCall('/roles/fullstack-web-developer')).data.role.requiredSkills;
  await apiCall('/assessment/bulk', {
    method: 'PUT',
    token: tokenC,
    body: {
      updates: fsSkills.slice(0, 18).map((s) => ({ skillId: s.id, status: 'Proficient' })),
    },
  });

  // Complete a project
  const projsC = await apiCall('/projects', { token: tokenC });
  await apiCall(`/projects/${projsC.data.projects[0].id}/status`, {
    method: 'PUT',
    token: tokenC,
    body: { status: 'Completed', repoUrl: 'https://github.com/studentc/app' },
  });

  const dashC = await apiCall('/dashboard', { token: tokenC });
  assert.equal(dashC.status, 200);
  assert.ok(dashC.data.widgets.readinessScore >= 75);
  assert.equal(dashC.data.nextBestAction.actionType, 'internship');

  console.log('All Student A, B, and C acceptance tests passed!');
}

run().catch((err) => {
  console.error('Smoke test failed:', err);
  process.exit(1);
});
