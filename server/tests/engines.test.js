import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getAuthSecret, signAuthToken, verifyAuthToken, isSafeHttpUrl } from '../middleware/auth.js';
import { translatePlaceholders } from '../db/postgres.js';
import { computeReadiness } from '../services/readinessEngine.js';
import { computeNextBestAction, scoreProjectsForUser } from '../services/recommendationEngine.js';

describe('Security & URL Guards', () => {
  it('throws when NODE_ENV=production or VERCEL is set without strong AUTH_SECRET', () => {
    assert.throws(() => getAuthSecret({ NODE_ENV: 'production' }), /FATAL SECURITY CONFIG/);
    assert.throws(() => getAuthSecret({ VERCEL: '1', AUTH_SECRET: 'short' }), /FATAL SECURITY CONFIG/);
    assert.throws(
      () => getAuthSecret({ NODE_ENV: 'production', AUTH_SECRET: 'replace-with-a-long-random-secret-in-production' }),
      /FATAL SECURITY CONFIG/
    );
    const ok = getAuthSecret({ NODE_ENV: 'production', AUTH_SECRET: 'a-very-strong-random-prod-secret-key-2026' });
    assert.equal(ok, 'a-very-strong-random-prod-secret-key-2026');
  });

  it('signs and verifies JWTs and rejects tampered tokens', () => {
    const secret = 'test-secret-key-1234567890';
    const tok = signAuthToken({ userId: 'u1', tv: 2 }, secret);
    const decoded = verifyAuthToken(tok, secret);
    assert.equal(decoded.userId, 'u1');
    assert.equal(decoded.tv, 2);

    const tampered = tok.slice(0, -3) + 'xyz';
    assert.equal(verifyAuthToken(tampered, secret), null);
  });

  it('allows safe http(s) URLs and rejects javascript:/data: payloads', () => {
    assert.equal(isSafeHttpUrl(''), true);
    assert.equal(isSafeHttpUrl('https://github.com/user/repo'), true);
    assert.equal(isSafeHttpUrl('http://localhost:5000'), true);
    assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
    assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
    assert.equal(isSafeHttpUrl('not a url'), false);
  });
});

describe('PostgreSQL Placeholder Translator', () => {
  it('translates ? bound parameters while preserving ? inside single-quoted literals', () => {
    const sql = "SELECT * FROM users WHERE note = 'why?' AND email = ? AND id = ?";
    assert.equal(
      translatePlaceholders(sql),
      "SELECT * FROM users WHERE note = 'why?' AND email = $1 AND id = $2"
    );
  });
});

describe('Evidence-Weighted Readiness Engine', () => {
  const sampleSkills = [
    { id: 'fs-html', role_id: 'fullstack-web-developer', skill_name: 'HTML', category: 'Frontend', importance_level: 'Essential', importance_weight: 3, proficiency_level: 'Beginner', estimated_hours: 12, sequence_order: 1 },
    { id: 'fs-js', role_id: 'fullstack-web-developer', skill_name: 'JavaScript', category: 'Frontend', importance_level: 'Essential', importance_weight: 3, proficiency_level: 'Beginner', estimated_hours: 30, sequence_order: 2 },
    { id: 'fs-react', role_id: 'fullstack-web-developer', skill_name: 'React', category: 'Frontend', importance_level: 'Essential', importance_weight: 3, proficiency_level: 'Intermediate', estimated_hours: 35, sequence_order: 3 },
  ];

  it('caps unverified all-Proficient claims strictly at 65% instead of 100%', () => {
    const res = computeReadiness(sampleSkills, {
      'fs-html': 'Proficient',
      'fs-js': 'Proficient',
      'fs-react': 'Proficient',
    });
    assert.equal(res.selfAssessedScore, 100);
    assert.equal(res.overallScore, 65);
    assert.equal(res.evidenceCoveragePercent, 0);
    assert.ok(res.explanations.some((e) => e.includes('65%')));
  });

  it('increases readiness as assessment and project evidence are added', () => {
    const res = computeReadiness(
      sampleSkills,
      { 'fs-html': 'Proficient', 'fs-js': 'Proficient', 'fs-react': 'Proficient' },
      {
        'fs-html': { validationTier: 'project_demonstrated', quizScore: 100, practicalDone: true, miniProjectDone: true },
        'fs-js': { validationTier: 'assessment_verified', quizScore: 90, practicalDone: true, miniProjectDone: false },
        'fs-react': { validationTier: 'self_reported', quizScore: null, practicalDone: false, miniProjectDone: false },
      }
    );
    // (1.0 + 0.85 + 0.65) / 3 = 83%
    assert.equal(res.overallScore, 83);
    assert.equal(res.evidenceCoveragePercent, 67);
    assert.equal(res.topDrivers.length, 3);
    assert.equal(res.biggestGap.skillId, 'fs-react');
  });
});

describe('Prerequisite-Aware Next Best Action & Project Matcher', () => {
  const skills = [
    { id: 'fs-html', role_id: 'fullstack-web-developer', skill_name: 'HTML', category: 'Frontend', importance_level: 'Essential', importance_weight: 3, proficiency_level: 'Beginner', estimated_hours: 12, sequence_order: 1 },
    { id: 'fs-css', role_id: 'fullstack-web-developer', skill_name: 'CSS', category: 'Frontend', importance_level: 'Essential', importance_weight: 3, proficiency_level: 'Beginner', estimated_hours: 14, sequence_order: 2 },
    { id: 'fs-js', role_id: 'fullstack-web-developer', skill_name: 'JavaScript', category: 'Frontend', importance_level: 'Essential', importance_weight: 3, proficiency_level: 'Beginner', estimated_hours: 30, sequence_order: 3 },
    { id: 'fs-react', role_id: 'fullstack-web-developer', skill_name: 'React', category: 'Frontend', importance_level: 'Essential', importance_weight: 3, proficiency_level: 'Intermediate', estimated_hours: 35, sequence_order: 4 },
  ];

  it('never recommends React before JavaScript is at least Familiar', () => {
    const readiness = computeReadiness(skills, { 'fs-html': 'Proficient', 'fs-css': 'Proficient' });
    const nba = computeNextBestAction({
      user: { onboarding_completed: 1, weekly_hours: 10 },
      role: { role_name: 'Full Stack Web Developer' },
      readiness,
      completedProjectsCount: 0,
      prepPercent: 0,
    });
    assert.equal(nba.skillId, 'fs-js');
    assert.ok(!nba.title.toLowerCase().includes('react'));
  });

  it('scores projects using explicit requiredSkillIds, optionalSkillIds, and beginner experience gating', () => {
    const projects = [
      {
        id: 'p-adv',
        role_id: 'fullstack-web-developer',
        title: 'Advanced Distributed Clone',
        description: 'Complex',
        problem_statement: 'Complex',
        features: '[]',
        difficulty: 'Advanced',
        estimated_time: '4 weeks',
        technologies: '["React"]',
        required_skill_ids: '["fs-react"]',
        optional_skill_ids: '[]',
        skills_demonstrated: '[]',
        implementation_steps: '[]',
      },
      {
        id: 'p-beg',
        role_id: 'fullstack-web-developer',
        title: 'Starter Portfolio',
        description: 'Starter',
        problem_statement: 'Starter',
        features: '[]',
        difficulty: 'Beginner',
        estimated_time: '1 week',
        technologies: '["HTML", "CSS"]',
        required_skill_ids: '["fs-html"]',
        optional_skill_ids: '["fs-css"]',
        skills_demonstrated: '[]',
        implementation_steps: '[]',
      },
    ];

    const scored = scoreProjectsForUser(
      projects,
      { 'fs-html': 'Proficient', 'fs-css': 'Proficient' },
      skills,
      {},
      { 'fs-html': { validationTier: 'project_demonstrated' }, 'fs-css': { validationTier: 'assessment_verified' } },
      'Complete beginner'
    );

    assert.equal(scored[0].id, 'p-beg');
    assert.equal(scored[0].readinessFitLabel, 'Ideal Next Build');
    assert.equal(scored[1].readinessFitLabel, 'Prerequisites Needed');
  });
});
