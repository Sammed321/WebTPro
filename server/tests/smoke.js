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

async function run() {
  // 1. Health
  const health = await apiCall('/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.status, 'ok');

  // 2. All 12 Roles + Compare
  const roles = await apiCall('/roles');
  assert.equal(roles.status, 200);
  assert.equal(roles.data.roles.length, 12);

  const cmp = await apiCall('/roles/compare?roleA=fullstack-web-developer&roleB=frontend-developer');
  assert.equal(cmp.status, 200);
  assert.ok(cmp.data.comparison.sharedSkills.length >= 1);

  // 3. Protected route guard
  const unauth = await apiCall('/dashboard');
  assert.equal(unauth.status, 401);

  // 4. Signup fresh student
  const email = `smoke_${Date.now()}@college.edu`;
  const signup = await apiCall('/auth/signup', {
    method: 'POST',
    body: {
      name: 'Smoke Test Student',
      email,
      password: 'Password123',
      college: 'Test Institute',
      academicYear: '1st Year',
      department: 'MCA',
      preferredDomain: 'Full Stack Web Development',
      weeklyHours: 10,
    },
  });
  assert.equal(signup.status, 201);
  const token = signup.data.token;
  assert.ok(token);

  // 5. Initial readiness = 0%
  const initAssess = await apiCall('/assessment', { token });
  assert.equal(initAssess.status, 200);
  assert.equal(initAssess.data.readiness.overallScore, 0);
  assert.equal(initAssess.data.readiness.readinessLevel, 'Just Getting Started');

  // 6. Update skill -> readiness increases immediately
  const updSkill = await apiCall('/assessment/skill', {
    method: 'PUT',
    token,
    body: { skillId: 'fs-html', status: 'Proficient' },
  });
  assert.equal(updSkill.status, 200);
  assert.ok(updSkill.data.readiness.overallScore > 0);
  assert.equal(updSkill.data.readiness.counts.proficient, 1);

  // 7. Roadmap adapts to 5 phases + hours update
  const roadmap = await apiCall('/roadmap', { token });
  assert.equal(roadmap.status, 200);
  assert.equal(roadmap.data.roadmap.milestones.length, 5);
  const m1 = roadmap.data.roadmap.milestones[0];
  const mUpd = await apiCall(`/roadmap/milestones/${m1.id}`, {
    method: 'PATCH',
    token,
    body: { status: 'completed' },
  });
  assert.equal(mUpd.status, 200);
  assert.equal(mUpd.data.roadmap.completionPercentage, 20);

  // 8. Resources + Bookmark
  const resList = await apiCall('/resources', { token });
  assert.equal(resList.status, 200);
  assert.ok(resList.data.resources.length >= 40);
  const bm = await apiCall(`/resources/${resList.data.resources[0].id}/bookmark`, {
    method: 'POST',
    token,
  });
  assert.equal(bm.status, 200);
  assert.equal(bm.data.bookmarked, true);

  // 9. Projects + Status update
  const proj = await apiCall('/projects', { token });
  assert.equal(proj.status, 200);
  assert.ok(proj.data.projects.length >= 3);
  const projUpd = await apiCall(`/projects/${proj.data.projects[0].id}/status`, {
    method: 'PUT',
    token,
    body: { status: 'Completed', repoUrl: 'https://github.com/test/demo' },
  });
  assert.equal(projUpd.status, 200);

  // 10. Internship readiness center
  const intern = await apiCall('/internship', { token });
  assert.equal(intern.status, 200);
  assert.equal(intern.data.completedProjectsCount, 1);
  const chk = await apiCall('/internship/item', {
    method: 'PUT',
    token,
    body: { section: 'resume', itemKey: 'resume_1page', completed: true },
  });
  assert.equal(chk.status, 200);

  // 11. Dashboard aggregates real persisted data
  const dash = await apiCall('/dashboard', { token });
  assert.equal(dash.status, 200);
  assert.equal(dash.data.widgets.skillsCompleted, 1);
  assert.equal(dash.data.widgets.roadmapCompletion, 20);

  console.log('All CareerPath AI API smoke assertions passed!');
}

run().catch((err) => {
  console.error('Smoke test failed:', err);
  process.exit(1);
});
