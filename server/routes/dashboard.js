import express from 'express';
import { db } from '../db/sqlite.js';
import { requireAuth, sanitizeUser } from '../middleware/auth.js';
import { computeReadiness } from '../services/readinessEngine.js';
import {
  buildAndSyncRoadmap,
  buildNextSkillRecommendations,
  computeNextBestAction,
} from '../services/recommendationEngine.js';
import { generateBalancedWeeklyTasks } from './planner.js';

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const user = req.user;
  const roleId = user.active_role_id || 'fullstack-web-developer';
  const role = db.prepare('SELECT * FROM career_roles WHERE id = ?').get(roleId);

  const skills = db.prepare('SELECT * FROM skills WHERE role_id = ? ORDER BY sequence_order ASC').all(roleId);
  const projects = db.prepare('SELECT * FROM projects WHERE role_id = ?').all(roleId);
  const userSkillRows = db.prepare('SELECT * FROM user_skills WHERE user_id = ?').all(user.id);
  const userSkillMap = {};
  const userEvidenceMap = {};
  for (const r of userSkillRows) {
    userSkillMap[r.skill_id] = r.status;
    userEvidenceMap[r.skill_id] = {
      validationTier: r.validation_tier || 'self_reported',
      quizScore: r.quiz_score ?? null,
      practicalDone: Boolean(r.practical_done),
      miniProjectDone: Boolean(r.mini_project_done),
      evidenceNote: r.evidence_note || '',
    };
  }

  const readiness = computeReadiness(skills, userSkillMap, userEvidenceMap);
  const recommendations = buildNextSkillRecommendations(readiness, {
    weeklyHours: user.weekly_hours,
    academicYear: user.academic_year,
  });
  const roadmap = buildAndSyncRoadmap(user, role, skills, userSkillMap, projects);

  // Weekly activity (7 days)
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
    .prepare(
      'SELECT id, activity_date, action_type, summary, minutes_logged FROM user_activity WHERE user_id = ? ORDER BY created_at DESC LIMIT 6'
    )
    .all(user.id);

  const completedProjCount = db
    .prepare("SELECT COUNT(*) AS cnt FROM user_projects WHERE user_id = ? AND status = 'Completed'")
    .get(user.id).cnt;
  const activeProjCount = db
    .prepare("SELECT COUNT(*) AS cnt FROM user_projects WHERE user_id = ? AND status IN ('In Progress', 'Completed')")
    .get(user.id).cnt;

  const prepCompletedCount = db
    .prepare('SELECT COUNT(*) AS cnt FROM internship_prep_items WHERE user_id = ? AND completed = 1')
    .get(user.id).cnt;
  const prepPercent = Math.min(100, Math.round((prepCompletedCount / 28) * 100));

  const nextBestAction = computeNextBestAction({
    user,
    role,
    readiness,
    roadmap,
    completedProjectsCount: completedProjCount,
    prepPercent,
  });

  // 5-stage visual journey tracker
  const assessedCount =
    readiness.counts.proficient + readiness.counts.familiar + readiness.counts.learning;
  const journeyStages = [
    {
      id: 'discovery',
      label: 'Career Discovery',
      status: user.onboarding_completed ? 'completed' : 'active',
      detail: role.role_name,
      path: '/roles',
    },
    {
      id: 'assessment',
      label: 'Skill Assessment',
      status: assessedCount >= 3 ? 'completed' : user.onboarding_completed ? 'active' : 'upcoming',
      detail: `${assessedCount}/${readiness.counts.total} assessed`,
      path: '/assessment',
    },
    {
      id: 'roadmap',
      label: 'Learning Roadmap',
      status:
        roadmap.completionPercentage >= 60
          ? 'completed'
          : assessedCount >= 1
            ? 'active'
            : 'upcoming',
      detail: `${roadmap.completionPercentage}% complete`,
      path: '/roadmap',
    },
    {
      id: 'projects',
      label: 'Projects',
      status: completedProjCount >= 1 ? 'completed' : activeProjCount >= 1 ? 'active' : 'upcoming',
      detail: `${completedProjCount} shipped`,
      path: '/projects',
    },
    {
      id: 'internship',
      label: 'Internship Preparation',
      status: prepPercent >= 75 ? 'completed' : completedProjCount >= 1 ? 'active' : 'upcoming',
      detail: `${prepPercent}% prep done`,
      path: '/internship',
    },
  ];

  // Weekly planner preview
  let plannerRows = db
    .prepare('SELECT * FROM weekly_planner_tasks WHERE user_id = ? ORDER BY sequence_order ASC')
    .all(user.id);
  if (plannerRows.length === 0) {
    generateBalancedWeeklyTasks(user);
    plannerRows = db
      .prepare('SELECT * FROM weekly_planner_tasks WHERE user_id = ? ORDER BY sequence_order ASC')
      .all(user.id);
  }
  const weeklyPlanTasks = plannerRows.map((r) => ({
    id: r.id,
    dayOfWeek: r.day_of_week,
    title: r.title,
    skillName: r.skill_name,
    durationMinutes: r.duration_minutes,
    completed: Boolean(r.completed),
    taskType: r.task_type,
  }));

  const achievements = [
    {
      id: 'ach-first-skill',
      title: 'First Skill Mastered',
      description: 'Reach Proficient status on at least 1 role skill.',
      unlocked: readiness.counts.proficient >= 1,
    },
    {
      id: 'ach-verified',
      title: 'Assessment Verified',
      description: 'Pass a skill knowledge check quiz.',
      unlocked: readiness.counts.assessmentVerified >= 1 || readiness.counts.projectDemonstrated >= 1,
    },
    {
      id: 'ach-foundation-50',
      title: 'Halfway Readiness Milestone',
      description: 'Cross 50% weighted readiness in your active target role.',
      unlocked: readiness.overallScore >= 50,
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

  const continueLearning = roadmap.milestones.find((m) => m.status !== 'completed') || null;

  res.json({
    user: sanitizeUser(user),
    activeRole: {
      id: role.id,
      roleName: role.role_name,
      category: role.category,
      difficulty: role.difficulty,
      estimatedDuration: role.estimated_duration,
    },
    targetDate: roadmap.estimatedCompletionDate,
    nextBestAction,
    journeyStages,
    continueLearning,
    weeklyPlanPreview: weeklyPlanTasks,
    widgets: {
      readinessScore: readiness.overallScore,
      readinessLevel: readiness.readinessLevel,
      skillsCompleted: readiness.counts.proficient,
      skillsLearning: readiness.counts.learning + readiness.counts.familiar,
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
