import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { db } from '../db/adapter.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth, sanitizeUser } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { computeReadiness } from '../services/readinessEngine.js';
import {
  buildAndSyncRoadmap,
  buildNextSkillRecommendations,
  computeNextBestAction,
} from '../services/recommendationEngine.js';
import { generateBalancedWeeklyTasks } from './planner.js';
import { getTotalChecklistItems } from './internship.js';
import {
  computeLevelFromXp,
  ensureDailyMissions,
  evaluateAndUnlockAchievements,
  getStreakSummary,
} from '../services/gamificationService.js';

const router = express.Router();

const feedbackSchema = z.object({
  actionKey: z.string().min(1).max(120),
  actionType: z.string().min(1).max(60),
  outcome: z.enum(['started', 'completed', 'dismissed', 'helpful', 'not_relevant']),
});

router.post(
  '/action-feedback',
  requireAuth,
  validateBody(feedbackSchema),
  asyncHandler(async (req, res) => {
    const { actionKey, actionType, outcome } = req.validatedBody;
    await db.run(
      'INSERT INTO user_action_feedback (id, user_id, action_key, action_type, outcome) VALUES (?, ?, ?, ?, ?)',
      crypto.randomUUID(),
      req.user.id,
      actionKey,
      actionType,
      outcome
    );
    res.status(201).json({ ok: true });
  })
);

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = req.user;
    const roleId = user.active_role_id || 'fullstack-web-developer';
    const role = await db.get('SELECT * FROM career_roles WHERE id = ?', roleId);

    const skills = await db.all('SELECT * FROM skills WHERE role_id = ? ORDER BY sequence_order ASC', roleId);
    const projects = await db.all('SELECT * FROM projects WHERE role_id = ?', roleId);
    const userSkillRows = await db.all('SELECT * FROM user_skills WHERE user_id = ?', user.id);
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
        evidenceUrl: r.evidence_url || '',
      };
    }

    const readiness = computeReadiness(skills, userSkillMap, userEvidenceMap);
    const recommendations = buildNextSkillRecommendations(readiness, {
      weeklyHours: user.weekly_hours,
      academicYear: user.academic_year,
    });
    const roadmap = await buildAndSyncRoadmap(user, role, skills, userSkillMap, projects);

    // Portable 7-day date cutoff compatible with both SQLite and PostgreSQL
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 6);
    const cutoffIso = cutoff.toISOString().slice(0, 10);

    const activityRows = await db.all(
      `SELECT activity_date, SUM(minutes_logged) AS minutes, COUNT(*) AS actions
       FROM user_activity
       WHERE user_id = ? AND activity_date >= ?
       GROUP BY activity_date`,
      user.id,
      cutoffIso
    );
    const activityByDate = new Map(activityRows.map((a) => [String(a.activity_date).slice(0, 10), a]));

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

    const recentLogs = await db.all(
      'SELECT id, activity_date, action_type, summary, minutes_logged FROM user_activity WHERE user_id = ? ORDER BY created_at DESC LIMIT 6',
      user.id
    );

    const compProjRow = await db.get(
      "SELECT COUNT(*) AS cnt FROM user_projects WHERE user_id = ? AND status = 'Completed'",
      user.id
    );
    const actProjRow = await db.get(
      "SELECT COUNT(*) AS cnt FROM user_projects WHERE user_id = ? AND status IN ('In Progress', 'Completed')",
      user.id
    );
    const completedProjCount = Number(compProjRow?.cnt || 0);
    const activeProjCount = Number(actProjRow?.cnt || 0);

    const prepRow = await db.get(
      'SELECT COUNT(*) AS cnt FROM internship_prep_items WHERE user_id = ? AND completed = ?',
      user.id,
      db.bool(true)
    );
    const prepCompletedCount = Number(prepRow?.cnt || 0);
    const totalChecklistItems = getTotalChecklistItems();
    const prepPercent = totalChecklistItems > 0 ? Math.min(100, Math.round((prepCompletedCount / totalChecklistItems) * 100)) : 0;

    const recentFeedback = await db.all(
      'SELECT action_key, action_type, outcome FROM user_action_feedback WHERE user_id = ? ORDER BY created_at DESC LIMIT 15',
      user.id
    );

    const nextBestAction = computeNextBestAction({
      user,
      role,
      readiness,
      roadmap,
      completedProjectsCount: completedProjCount,
      prepPercent,
      recentFeedback,
      projects,
    });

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

    let plannerRows = await db.all(
      'SELECT * FROM weekly_planner_tasks WHERE user_id = ? ORDER BY sequence_order ASC',
      user.id
    );
    if (plannerRows.length === 0) {
      await generateBalancedWeeklyTasks(user, { mode: 'fresh' });
      plannerRows = await db.all(
        'SELECT * FROM weekly_planner_tasks WHERE user_id = ? ORDER BY sequence_order ASC',
        user.id
      );
    }
    const weeklyPlanTasks = plannerRows.map((r) => ({
      id: r.id,
      dayOfWeek: r.day_of_week,
      title: r.title,
      skillName: r.skill_name,
      durationMinutes: r.duration_minutes,
      actualMinutes: Number(r.actual_minutes || 0),
      completed: Boolean(r.completed),
      status: r.status || (r.completed ? 'completed' : 'planned'),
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
        description: 'Cross 50% evidence-adjusted readiness in your active target role.',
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
        description: 'Reach 71%+ evidence readiness with a completed project.',
        unlocked: readiness.overallScore >= 71 && completedProjCount >= 1,
      },
    ];

    const continueLearning = roadmap.milestones.find((m) => m.status !== 'completed') || null;

    // My Daily Growth (Phase 4 integration — concise progressive summary)
    const [streakSummary, missionsRows, solvedRow, badgesEval, nextChallengeRow] = await Promise.all([
      getStreakSummary(user.id),
      ensureDailyMissions(user),
      db.get("SELECT COUNT(DISTINCT problem_id) AS cnt FROM coding_submissions WHERE user_id = ? AND execution_status = 'accepted'", user.id),
      evaluateAndUnlockAchievements(user.id),
      db.get(
        `SELECT id, title, difficulty, category FROM coding_problems
         WHERE id NOT IN (SELECT problem_id FROM coding_submissions WHERE user_id = ? AND execution_status = 'accepted')
         ORDER BY CASE WHEN role_id = ? THEN 0 ELSE 1 END, difficulty ASC LIMIT 1`,
        user.id,
        roleId
      ),
    ]);

    const levelInfo = computeLevelFromXp(Number(user.xp_total || 0));
    const dailyGrowth = {
      currentStreak: streakSummary?.currentStreak || 0,
      longestStreak: streakSummary?.longestStreak || 0,
      streakFreezes: streakSummary?.streakFreezesRemaining ?? 1,
      xpTotal: levelInfo.xpTotal,
      levelInfo,
      codingSolvedCount: Number(solvedRow?.cnt || 0),
      weeklyConsistencyPercent: streakSummary?.weeklyConsistency?.consistencyPercent || 0,
      weeklyActiveDays: streakSummary?.weeklyConsistency?.activeDays || 0,
      missions: missionsRows.map((m) => ({
        id: m.id,
        title: m.title,
        missionType: m.mission_type,
        durationMinutes: m.duration_minutes,
        xpReward: m.xp_reward,
        targetPath: m.target_path,
        completed: Boolean(m.completed),
      })),
      nextCodingChallenge: nextChallengeRow || null,
      recentAchievements: (badgesEval?.badges || []).slice(0, 3),
    };

    res.json({
      user: sanitizeUser(user),
      dailyGrowth,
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
        selfAssessedScore: readiness.selfAssessedScore,
        evidenceCoveragePercent: readiness.evidenceCoveragePercent,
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
  })
);

export default router;
