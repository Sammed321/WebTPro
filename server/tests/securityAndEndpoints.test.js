import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.SQLITE_PATH = ':memory:';
process.env.DISABLE_AUTO_LISTEN = '1';

const { app, ensureInitialized } = await import('../index.js');
const { resetRateLimitBuckets } = await import('../middleware/rateLimit.js');

let server = null;
let baseUrl = '';

async function req(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

before(async () => {
  await ensureInitialized();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}/api`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

describe('Full Endpoint Sweep & Security Hardening', () => {
  it('covers assessment, roadmap, resources, internship, mentor context, profile, logout-all, and planner CRUD', async () => {
    resetRateLimitBuckets();
    const signup = await req('/auth/signup', {
      method: 'POST',
      body: {
        name: 'Endpoint Sweep User',
        email: 'sweep@college.edu',
        password: 'Password123',
        weeklyHours: 10,
      },
    });
    assert.equal(signup.status, 201);
    const token = signup.data.token;

    // Role & Skills listing + shuffle
    const rDetail = await req('/roles/backend-developer');
    assert.equal(rDetail.status, 200);
    const skList = await req('/skills?roleId=backend-developer', { token });
    assert.equal(skList.status, 200);
    assert.ok(skList.data.skills.length >= 10);

    const skDetail = await req('/skills/be-exp?shuffle=1', { token });
    assert.equal(skDetail.status, 200);
    assert.ok(skDetail.data.curriculum.quiz.length >= 3);

    // Assessment GET + single skill update
    const assess = await req('/assessment?roleId=backend-developer', { token });
    assert.equal(assess.status, 200);
    const putSk = await req('/assessment/skill', {
      method: 'PUT',
      token,
      body: { skillId: 'be-lang', status: 'Familiar' },
    });
    assert.equal(putSk.status, 200);

    // Profile & Mode
    const patchProf = await req('/auth/profile', {
      method: 'PATCH',
      token,
      body: { activeRoleId: 'backend-developer', onboardingCompleted: true },
    });
    assert.equal(patchProf.status, 200);

    const patchMode = await req('/auth/mode', {
      method: 'PATCH',
      token,
      body: { learningMode: 'advanced' },
    });
    assert.equal(patchMode.status, 200);
    assert.equal(patchMode.data.user.learningMode, 'advanced');

    // Roadmap GET, PATCH milestone, PATCH hours
    const rm = await req('/roadmap', { token });
    assert.equal(rm.status, 200);
    const m0 = rm.data.roadmap.milestones[0];
    const mPatch = await req(`/roadmap/milestones/${m0.id}`, {
      method: 'PATCH',
      token,
      body: { status: 'in_progress' },
    });
    assert.equal(mPatch.status, 200);
    const hPatch = await req('/roadmap/hours', {
      method: 'PATCH',
      token,
      body: { weeklyHours: 14 },
    });
    assert.equal(hPatch.status, 200);
    assert.equal(hPatch.data.weeklyHours, 14);

    // Resources GET + Bookmark
    const resList = await req('/resources?roleId=backend-developer', { token });
    assert.equal(resList.status, 200);
    assert.ok(resList.data.resources.length >= 1);
    const bm = await req(`/resources/${resList.data.resources[0].id}/bookmark`, { method: 'POST', token });
    assert.equal(bm.status, 200);
    assert.equal(bm.data.bookmarked, true);

    // Internship GET + item toggle
    const intern = await req('/internship', { token });
    assert.equal(intern.status, 200);
    assert.ok(intern.data.totalItems >= 28);
    const iToggle = await req('/internship/item', {
      method: 'PUT',
      token,
      body: {
        section: 'github',
        itemKey: 'gh_profile_readme',
        completed: true,
        evidenceUrl: 'https://github.com/example',
      },
    });
    assert.equal(iToggle.status, 200);

    // Planner create + delete + IDOR guard against another user
    const createTask = await req('/planner/tasks', {
      method: 'POST',
      token,
      body: { dayOfWeek: 'Wednesday', title: 'Write Postgres indexing notes', durationMinutes: 45, taskType: 'study' },
    });
    assert.equal(createTask.status, 201);
    const createdTask = createTask.data.tasks.find((t) => t.title.includes('Postgres indexing'));
    assert.ok(createdTask);

    // Second user cannot patch first user's task (404)
    const user2 = await req('/auth/signup', {
      method: 'POST',
      body: { name: 'Other', email: 'other@college.edu', password: 'Password123' },
    });
    const idorAttempt = await req(`/planner/tasks/${createdTask.id}`, {
      method: 'PATCH',
      token: user2.data.token,
      body: { completed: true },
    });
    assert.equal(idorAttempt.status, 404);

    const delTask = await req(`/planner/tasks/${createdTask.id}`, { method: 'DELETE', token });
    assert.equal(delTask.status, 200);

    // Mentor context & Dashboard action feedback
    const mCtx = await req('/mentor/context', { token });
    assert.equal(mCtx.status, 200);
    assert.equal(mCtx.data.suggestedQuestions.length, 7);

    const fb = await req('/dashboard/action-feedback', {
      method: 'POST',
      token,
      body: { actionKey: 'skill:be-exp', actionType: 'skill_learn', outcome: 'helpful' },
    });
    assert.equal(fb.status, 201);

    // Logout-all revokes current JWT immediately
    const lo = await req('/auth/logout-all', { method: 'POST', token });
    assert.equal(lo.status, 200);
    const afterLo = await req('/auth/me', { token });
    assert.equal(afterLo.status, 401);
  });

  it('never leaks sandboxResetCode when NODE_ENV=production and blocks google-demo in prod', async () => {
    resetRateLimitBuckets();
    const prevEnv = process.env.NODE_ENV;
    const prevSecret = process.env.AUTH_SECRET;
    process.env.NODE_ENV = 'production';
    process.env.AUTH_SECRET = 'prod-verification-secret-with-32-chars-minimum';

    try {
      const forgotProd = await req('/auth/forgot-password', {
        method: 'POST',
        body: { email: 'sweep@college.edu' },
      });
      assert.equal(forgotProd.status, 200);
      assert.equal(forgotProd.data.sandboxResetCode, undefined);

      const googleDemoProd = await req('/auth/google-demo', {
        method: 'POST',
        body: { email: 'g@gmail.com', name: 'Google Blocked' },
      });
      assert.equal(googleDemoProd.status, 403);
    } finally {
      process.env.NODE_ENV = prevEnv;
      process.env.AUTH_SECRET = prevSecret;
    }
  });

  it('enforces rate limiting (429) on repeated login attempts', async () => {
    resetRateLimitBuckets();
    let hit429 = false;
    for (let i = 0; i < 18; i++) {
      const res = await req('/auth/login', {
        method: 'POST',
        body: { email: 'nobody@college.edu', password: 'wrong' },
      });
      if (res.status === 429) {
        hit429 = true;
        break;
      }
    }
    assert.equal(hit429, true, 'Expected HTTP 429 after exceeding login attempt limit');
  });
});
