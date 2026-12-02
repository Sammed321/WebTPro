import express from 'express';
import { db } from '../db/sqlite.js';
import { requireAuth, sanitizeUser } from '../middleware/auth.js';
import { computeReadiness } from '../services/readinessEngine.js';
import { buildAndSyncRoadmap, buildNextSkillRecommendations } from '../services/recommendationEngine.js';

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const user = req.user;
  const roleId = user.active_role_id || 'fullstack-web-developer';
  const role = db.prepare('SELECT * FROM career_roles WHERE id = ?').get(roleId);

  const skills = db.prepare('SELECT * FROM skills WHERE role_id = ? ORDER BY sequence_order ASC').all(roleId);
  const projects = db.prepare('SELECT * FROM projects WHERE role_id = ?').all(roleId);
  const userSkillRows = db.prepare('SELECT skill_id, status FROM user_skills WHERE user_id = ?').all(user.id);
  const userSkillMap = {};
  for (const r of userSkillRows) userSkillMap[r.skill_id] = r.status;

  const readiness = computeReadiness(skills, userSkillMap);
  const recommendations = buildNextSkillRecommendations(readiness, {
    weeklyHours: user.weekly_hours,
    academicYear: user.academic_year,
  });
  const roadmap = buildAndSyncRoadmap(user, role, skills, userSkillMap, projects);

  // Build 7-day weekly activity chart from real user_activity records
  const activityRows = db
    .prepare(
      `SELECT activity_date, SUM(minutes_logged) AS minutes, COUNT(*) AS actions
       FROM user_activity
       WHERE user_id = ? AND activity_date >= date('now', '-6 days')
       GROUP BY activity_date`
    )
    .all(user.id);
  const activityByDate = new Map(activityRows.map((a) => [a.activity_date, a]));

  const weeklyActivity = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    const row = activityByDate.get(iso);
    weeklyActivity.push({
      date: iso,
      day: label,
      minutes: row ? Number(row.minutes) : 0,
      actions: row ? Number(row.actions) : 0,
    });
  }

  const recentLogs = db
    .prepare('SELECT id, activity_date, action_type, summary, minutes_logged FROM user_activity WHERE user_id = ? ORDER BY created_at DESC LIMIT 6')
    .all(user.id);

  // Dynamic achievements derived from real progress
  const completedProjCount = db
    .prepare("SELECT COUNT(*) AS cnt FROM user_projects WHERE user_id = ? AND status = 'Completed'")
    .get(user.id).cnt;
  const activeProjCount = db
    .prepare("SELECT COUNT(*) AS cnt FROM user_projects WHERE user_id = ? AND status IN ('In Progress', 'Completed')")
    .get(user.id).cnt;

  const achievements = [
    {
      id: 'ach-first-skill',
      title: 'First Skill Mastered',
      description: 'Reach Proficient status on at least 1 role skill.',
      unlocked: readiness.counts.proficient >= 1,
    },
    {
      id: 'ach-foundation-50',
      title: 'Halfway Readiness Milestone',
      description: 'Cross 50% weighted readiness in your active target role.',
      unlocked: readiness.overallScore >= 50,
    },
    {
      id: 'ach-streak',
      title: 'Consistent Learner',
      description: 'Maintain an active 3+ day learning streak.',
      unlocked: (user.streak_count || 0) >= 3,
    },
    {
      id: 'ach-project',
      title: 'Builder Mindset',
      description: 'Start or complete a recommended role portfolio project.',
      unlocked: activeProjCount >= 1,
    },
    {
      id: 'ach-internship-ready',
      title: 'Almost Internship Ready',
      description: 'Reach 71%+ weighted readiness with a completed project.',
      unlocked: readiness.overallScore >= 71 && completedProjCount >= 1,
    },
  ];

  res.json({
    user: sanitizeUser(user),
    activeRole: {
      id: role.id,
      roleName: role.role_name,
      category: role.category,
      difficulty: role.difficulty,
      estimatedDuration: role.estimated_duration,
    },
    widgets: {
      readinessScore: readiness.overallScore,
      readinessLevel: readiness.readinessLevel,
      skillsCompleted: readiness.counts.proficient,
      skillsRemaining: readiness.counts.remaining,
      totalSkills: readiness.counts.total,
      learningStreak: user.streak_count || 1,
      roadmapCompletion: roadmap.completionPercentage,
      recommendedNextSkill: recommendations.nextSkills[0] || null,
    },
    readiness,
    recommendations,
    upcomingMilestones: roadmap.milestones.filter((m) => m.status !== 'completed').slice(0, 3),
    weeklyActivity,
    recentLogs,
    achievements,
  });
});

export default router;
