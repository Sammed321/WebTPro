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
  const data = await res.json().catch(() => ({}));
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
  return { token: signup.data.token, email };
}

async function run() {
  // 0. Health, Persistence Status, Roles & Deep Career Guides
  const health = await apiCall('/health');
  assert.equal(health.status, 200);
  assert.ok(health.data.persistence?.engine);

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
  // STUDENT A: First-year beginner + Adaptive Planner + Mentor Q&A + Bookmarks
  // =========================================================================
  const { token: tokenA, email: emailA } = await createStudent('Student A (Beginner)', '1st Year', 'Web Development');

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
  assert.ok(dashA.data.nextBestAction.title.toLowerCase().includes('html'));
  assert.equal(dashA.data.weeklyPlanPreview.length, 7);

  // Adaptive Planner: mark task 0 completed + custom task, then rebalance (must NOT wipe completed task!)
  const plannerA = await apiCall('/planner', { token: tokenA });
  assert.equal(plannerA.status, 200);
  assert.equal(plannerA.data.tasks.length, 7);

  const doneRes = await apiCall(`/planner/tasks/${plannerA.data.tasks[0].id}`, {
    method: 'PATCH',
    token: tokenA,
    body: { dayOfWeek: 'Sunday', completed: true, actualMinutes: 50 },
  });
  assert.equal(doneRes.status, 200);
  assert.equal(doneRes.data.summary.completedTasks, 1);

  const rebalanceRes = await apiCall('/planner/auto-generate', {
    method: 'POST',
    token: tokenA,
    body: { mode: 'rebalance' },
  });
  assert.equal(rebalanceRes.status, 200);
  assert.equal(rebalanceRes.data.summary.completedTasks, 1, 'Adaptive rebalance must preserve completed tasks');
  assert.ok(rebalanceRes.data.adaptationNotes.length >= 1);

  // Skill Bookmarks persisted in DB + Mentor Q&A
  const bmRes = await apiCall('/skills/fe-html/bookmark', { method: 'POST', token: tokenA });
  assert.equal(bmRes.status, 200);
  assert.equal(bmRes.data.bookmarked, true);

  const mentorRes = await apiCall('/mentor/ask', {
    method: 'POST',
    token: tokenA,
    body: { question: 'Why am I not internship ready?' },
  });
  assert.equal(mentorRes.status, 200);
  assert.equal(mentorRes.data.mode, 'deterministic-db-grounded');
  assert.ok(mentorRes.data.reasoningFactors.length >= 1);

  // Export & Delete Account & Token Invalidated check
  const expRes = await apiCall('/auth/export', { token: tokenA });
  assert.equal(expRes.status, 200);
  assert.equal(expRes.data.profile.email, emailA);

  const delRes = await apiCall('/auth/account', {
    method: 'DELETE',
    token: tokenA,
    body: { confirmEmail: emailA },
  });
  assert.equal(delRes.status, 200);
  assert.equal(delRes.data.deleted, true);

  const afterDel = await apiCall('/auth/me', { token: tokenA });
  assert.equal(afterDel.status, 401);

  // =========================================================================
  // STUDENT B: Self-reporting Cap vs Quiz Verification + Attempt History + URL Security
  // =========================================================================
  const { token: tokenB } = await createStudent('Student B (2nd Year)', '2nd Year', 'Full Stack Web Development');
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
  assert.ok(!dashB.data.nextBestAction.title.toLowerCase().includes('react'));

  // JavaScript Skill Quiz + Bank Shuffle + Attempt History + Practical separation
  const jsSkill = await apiCall('/skills/fs-js', { token: tokenB });
  assert.equal(jsSkill.status, 200);
  assert.equal(jsSkill.data.curriculum.contentDepth, 'full_lesson');
  assert.ok((jsSkill.data.curriculum.questionBankSize || 0) >= 5);

  const quizRes = await apiCall('/skills/fs-js/verify-quiz', {
    method: 'POST',
    token: tokenB,
    body: { answers: [1, 0, 0] },
  });
  assert.equal(quizRes.status, 200);
  assert.equal(quizRes.data.passed, true);
  assert.equal(quizRes.data.validationTier, 'assessment_verified');
  assert.ok((quizRes.data.attemptHistory?.length || 0) >= 1);

  // Security guard: javascript: URI must fail with 400
  const projsB = await apiCall('/projects', { token: tokenB });
  const xssProj = await apiCall(`/projects/${projsB.data.projects[0].id}/status`, {
    method: 'PUT',
    token: tokenB,
    body: { status: 'In Progress', repoUrl: 'javascript:alert(1)' },
  });
  assert.equal(xssProj.status, 400);

  // =========================================================================
  // STUDENT C: Verified Skills + Completed Project -> Internship Center + JD Fit
  // =========================================================================
  const { token: tokenC } = await createStudent('Student C (Intern Ready)', '2nd Year', 'Full Stack Web Development');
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

  const fsSkills = (await apiCall('/roles/fullstack-web-developer')).data.role.requiredSkills;
  // Verify self-reported cap: marking all Proficient without evidence MUST stay <= 65%
  const allProfRes = await apiCall('/assessment/bulk', {
    method: 'PUT',
    token: tokenC,
    body: {
      updates: fsSkills.map((s) => ({ skillId: s.id, status: 'Proficient' })),
    },
  });
  assert.ok(allProfRes.data.readiness.overallScore <= 65, 'Unverified all-Proficient must cap at 65%');

  // Verify practical & mini-project evidence on core skills + ship a project to reach >= 75%
  for (const sk of fsSkills.slice(0, 12)) {
    await apiCall(`/skills/${sk.id}/evidence`, {
      method: 'PUT',
      token: tokenC,
      body: { practicalDone: true, miniProjectDone: true, status: 'Proficient' },
    });
  }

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

  const jdRes = await apiCall('/internship/compare-jd', {
    method: 'POST',
    token: tokenC,
    body: {
      jobTitle: 'Full Stack Intern',
      description: 'Required: HTML, CSS, JavaScript, React, Node.js, SQL, Git, Kubernetes.',
    },
  });
  assert.equal(jdRes.status, 200);
  assert.ok(jdRes.data.extractedCount >= 5);

  // =========================================================================
  // DEMO PERSONAS & TOKEN REVOCATION CHECK
  // =========================================================================
  for (const persona of ['beginner', 'intermediate', 'advanced']) {
    const demoRes = await apiCall('/auth/demo', { method: 'POST', body: { persona } });
    assert.equal(demoRes.status, 200);
    assert.equal(demoRes.data.user.isDemo, true);
    assert.equal(demoRes.data.user.demoPersona, persona);
  }

  const advDemo = await apiCall('/auth/demo', { method: 'POST', body: { persona: 'advanced' } });
  const resetDemoRes = await apiCall('/auth/demo/reset', {
    method: 'POST',
    token: advDemo.data.token,
    body: { persona: 'advanced' },
  });
  assert.equal(resetDemoRes.status, 200);
  assert.equal(resetDemoRes.data.reset, true);

  // Password reset + token revocation check
  const { token: pwToken, email: pwEmail } = await createStudent('Reset Test', '2nd Year', 'Backend Developer');
  const forgot = await apiCall('/auth/forgot-password', { method: 'POST', body: { email: pwEmail } });
  assert.equal(forgot.status, 200);
  assert.ok(forgot.data.sandboxResetCode);

  const doReset = await apiCall('/auth/reset-password', {
    method: 'POST',
    body: { email: pwEmail, code: forgot.data.sandboxResetCode, newPassword: 'NewPassword123' },
  });
  assert.equal(doReset.status, 200);

  const staleCheck = await apiCall('/auth/me', { token: pwToken });
  assert.equal(staleCheck.status, 401, 'Old JWT must be invalidated after password reset');

  console.log('All Student A/B/C, security, adaptive planner, mentor, JD, and 3-persona demo tests passed!');
}

run().catch((err) => {
  console.error('Smoke test failed:', err);
  process.exit(1);
});
