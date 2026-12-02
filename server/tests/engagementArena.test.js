import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.SQLITE_PATH = ':memory:';
process.env.DISABLE_AUTO_LISTEN = '1';

const { app, ensureInitialized } = await import('../index.js');
const { db } = await import('../db/adapter.js');
const { resetRateLimitBuckets } = await import('../middleware/rateLimit.js');
const {
  awardXpEvent,
  getLocalDateStr,
  recordMeaningfulActivity,
} = await import('../services/gamificationService.js');
const { executeInIsolatedSandbox, validateCodeSyntaxBasic } = await import('../services/codeExecutionService.js');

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
      baseUrl = `http://127.0.0.1:${server.address().port}/api`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

describe('Gamification Engine Security, Streaks & Timezones', () => {
  it('handles UTC midnight vs Asia/Kolkata & America/Los_Angeles boundaries accurately', () => {
    const utcLate = new Date('2026-05-10T22:30:00Z');
    assert.equal(getLocalDateStr(utcLate, 'UTC'), '2026-05-10');
    assert.equal(getLocalDateStr(utcLate, 'Asia/Kolkata'), '2026-05-11');
    assert.equal(getLocalDateStr(utcLate, 'America/Los_Angeles'), '2026-05-10');
  });

  it('prevents duplicate XP claims via idempotent eventKey ledger', async () => {
    resetRateLimitBuckets();
    const signup = await req('/auth/signup', {
      method: 'POST',
      body: { name: 'XP Tester', email: 'xptest@college.edu', password: 'Password123' },
    });
    const userId = signup.data.user.id;

    const first = await awardXpEvent(userId, 'quiz_pass:fs-html', 'skill_quiz', 50, 'HTML quiz passed');
    assert.equal(first.awarded, true);
    assert.equal(first.xpAdded, 50);

    const dup = await awardXpEvent(userId, 'quiz_pass:fs-html', 'skill_quiz', 50, 'Duplicate claim attempt');
    assert.equal(dup.awarded, false);
    assert.equal(dup.duplicate, true);
    assert.equal(dup.xpAdded, 0);
    assert.equal(dup.xpTotal, 50);
  });

  it('ignores non-meaningful actions, prevents same-day duplicate streak bumps, and applies streak freeze on 1 missed day', async () => {
    const signup = await req('/auth/signup', {
      method: 'POST',
      body: { name: 'Streak User', email: 'streak@college.edu', password: 'Password123' },
    });
    const userId = signup.data.user.id;

    // Reset baseline from signup to test exact day sequence deterministically
    await db.run('UPDATE users SET streak_count = 0, longest_streak = 0, streak_freezes = 1, last_active_date = NULL WHERE id = ?', userId);

    const passive = await recordMeaningfulActivity(userId, 'page_view', 5, { nowDate: new Date('2026-06-01T10:00:00Z') });
    assert.equal(passive.updated, false);

    const d1 = await recordMeaningfulActivity(userId, 'skill_quiz', 15, { nowDate: new Date('2026-06-01T10:00:00Z') });
    assert.equal(d1.streakCount, 1);

    // Same-day duplicate activity must NOT turn streak into 2
    const d1Dup = await recordMeaningfulActivity(userId, 'coding_submission', 20, { nowDate: new Date('2026-06-01T18:00:00Z') });
    assert.equal(d1Dup.updated, false);
    assert.equal(d1Dup.streakCount, 1);

    // Missed June 2 (gap=2 on June 3) -> consumes freeze token instead of wiping streak!
    const d3Freeze = await recordMeaningfulActivity(userId, 'skill_evidence', 20, { nowDate: new Date('2026-06-03T12:00:00Z') });
    assert.equal(d3Freeze.freezeUsed, true);
    assert.equal(d3Freeze.streakCount, 2);
    assert.equal(d3Freeze.freezes, 0);
  });
});

describe('Coding Arena Isolation, Debugging, Revision, JD Scanner & Privacy Passport', () => {
  it('validates invalid code / destructive SQL safely and delegates accepted/failed isolation cleanly', async () => {
    const badBraces = validateCodeSyntaxBasic('javascript', 'function solve() { return 1;');
    assert.equal(badBraces.valid, false);

    const destructiveSql = validateCodeSyntaxBasic('sql', 'DROP TABLE users; SELECT * FROM users;');
    assert.equal(destructiveSql.valid, false);

    const prob = {
      id: 'test-prob',
      starterCode: { javascript: 'function f(){}' },
      visibleTests: [{ input: 1, expected: 2 }],
      hiddenTests: [],
      expectedOutput: '2',
    };

    const pendingRes = await executeInIsolatedSandbox({
      problem: prob,
      language: 'javascript',
      code: 'function f(x) { return x + 1; }',
    });
    assert.equal(pendingRes.sandboxConfigured, false);
    assert.equal(pendingRes.executionStatus, 'pending_sandbox');

    const mockedAccepted = await executeInIsolatedSandbox({
      problem: prob,
      language: 'javascript',
      code: 'function f(x) { return x + 1; }',
      runnerOverride: async () => ({
        sandboxConfigured: true,
        executionStatus: 'accepted',
        passedTests: 1,
        totalTests: 1,
        failedCaseSummary: '',
        sandboxProvider: 'mock-isolated-judge',
        message: 'Accepted',
      }),
    });
    assert.equal(mockedAccepted.executionStatus, 'accepted');
  });

  it('runs end-to-end APIs for missions, coding/debug/revision, JD scanner, private->public passport, reviewer & mock interview', async () => {
    resetRateLimitBuckets();
    const signup = await req('/auth/signup', {
      method: 'POST',
      body: { name: 'Arena Student', email: 'arena@college.edu', password: 'Password123' },
    });
    assert.equal(signup.status, 201);
    const token = signup.data.token;

    // 1. Engagement Summary & Duplicate Daily Mission protection
    const eng = await req('/engagement/summary', { token });
    assert.equal(eng.status, 200);
    assert.equal(eng.data.missions.length, 3);
    const m0 = eng.data.missions[0];

    const mComplete1 = await req(`/engagement/missions/${m0.id}/complete`, { method: 'POST', token });
    assert.equal(mComplete1.status, 200);
    assert.equal(mComplete1.data.alreadyCompleted, false);
    assert.ok(mComplete1.data.xpAwarded > 0);

    const mComplete2 = await req(`/engagement/missions/${m0.id}/complete`, { method: 'POST', token });
    assert.equal(mComplete2.status, 200);
    assert.equal(mComplete2.data.alreadyCompleted, true);
    assert.equal(mComplete2.data.xpAwarded, 0);

    // 2. Coding submission validation (reject invalid braces 400, accept valid non-stub safely)
    const invalidSub = await req('/arena/problems/code-two-sum/submit', {
      method: 'POST',
      token,
      body: { language: 'javascript', code: 'function solve() { broken' },
    });
    assert.equal(invalidSub.status, 400);

    const validPending = await req('/arena/problems/code-two-sum/submit', {
      method: 'POST',
      token,
      body: {
        language: 'javascript',
        code: 'function solve(nums, target) { const m = new Map(); for (let i = 0; i < nums.length; i++) { if (m.has(target - nums[i])) return [m.get(target - nums[i]), i]; m.set(nums[i], i); } }',
        timeTakenSeconds: 120,
      },
    });
    assert.equal(validPending.status, 201);
    assert.equal(validPending.data.executionStatus, 'pending_sandbox');

    // 3. Debugging Arena independent code & explanation grading
    const debugRes = await req('/arena/debug/debug-js-async-forEach/submit', {
      method: 'POST',
      token,
      body: {
        submittedCode: 'async function fetchAllSkillNames(ids) { const items = await Promise.all(ids.map((id) => fetchSkill(id))); return items.map(d => d.name); }',
        explanationText: 'forEach does not await returned async Promises, so out returns before promises resolve.',
      },
    });
    assert.equal(debugRes.status, 200);
    assert.equal(debugRes.data.codeCorrect, true);
    assert.ok(debugRes.data.explanationScore >= 60);
    assert.equal(debugRes.data.xpAwarded, 60);

    // 4. Failed quiz answer queues into Smart Revision & SM-2 review updates interval
    await req('/skills/fs-html/verify-quiz', {
      method: 'POST',
      token,
      body: { answers: [0, 0, 1] }, // wrong answers trigger revision items
    });
    const revList = await req('/arena/revision', { token });
    assert.equal(revList.status, 200);
    assert.ok(revList.data.items.length >= 1);
    const revAns = await req(`/arena/revision/${revList.data.items[0].id}/review`, {
      method: 'POST',
      token,
      body: { isCorrect: true, confidenceRating: 5 },
    });
    assert.equal(revAns.status, 200);
    assert.ok(revAns.data.nextIntervalDays >= 1);

    // 5. JD Scanner distinguishes Verified vs Self-Reported
    await req('/assessment/skill', {
      method: 'PUT',
      token,
      body: { skillId: 'fs-react', status: 'Proficient' }, // self_reported only!
    });
    const jdRes = await req('/career/jd-scan', {
      method: 'POST',
      token,
      body: {
        jobTitle: 'Full Stack Intern',
        description: 'Requirements:\n- React, TypeScript, Node.js, SQL\nResponsibilities:\n- Build accessible React features',
      },
    });
    assert.equal(jdRes.status, 201);
    assert.ok(jdRes.data.comparison.selfReportedMatches.some((s) => s.skillName === 'React'));
    assert.ok(!jdRes.data.comparison.verifiedMatches.some((s) => s.skillName === 'React'));

    // 6. Skill Passport privacy: private returns 404; public exposes verified data without email
    await req('/career/passport/settings', {
      method: 'PATCH',
      token,
      body: { passportPublic: false, passportSlug: 'arena-student-slug' },
    });
    const privCheck = await req('/career/passport/public/arena-student-slug');
    assert.equal(privCheck.status, 404);

    await req('/career/passport/settings', {
      method: 'PATCH',
      token,
      body: { passportPublic: true, passportSlug: 'arena-student-slug' },
    });
    const pubCheck = await req('/career/passport/public/arena-student-slug');
    assert.equal(pubCheck.status, 200);
    assert.equal(pubCheck.data.owner.name, 'Arena Student');
    assert.equal(pubCheck.data.owner.email, undefined);

    // 7. Project Reviewer & Mock Interview
    const reviewRes = await req('/career/reviews', {
      method: 'POST',
      token,
      body: {
        title: 'Campus Event Portal',
        repoUrl: 'https://github.com/student/campus-portal',
        liveUrl: 'https://campus-portal.vercel.app',
        description: 'Modular React + Express REST API using Zod validation, try/catch error handling, PostgreSQL schema, and README setup guide.',
      },
    });
    assert.equal(reviewRes.status, 201);
    assert.equal(reviewRes.data.inspectionStatus, 'rubric_self_check');

    const ivStart = await req('/career/interviews/start', {
      method: 'POST',
      token,
      body: { mode: 'timed', durationMinutes: 20 },
    });
    assert.equal(ivStart.status, 201);
    const ivSubmit = await req(`/career/interviews/${ivStart.data.sessionId}/submit`, {
      method: 'POST',
      token,
      body: {
        answers: ivStart.data.questions.map((q) => ({
          questionId: q.id,
          answerText:
            'In our project we chose a hash map to optimize O(n) lookup time vs space trade-offs, handled invalid error states cleanly, and wrote automated tests.',
        })),
      },
    });
    assert.equal(ivSubmit.status, 200);
    assert.ok(ivSubmit.data.summary.evaluationType.includes('Heuristic Practice Coaching'));
  });
});
