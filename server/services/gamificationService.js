import crypto from 'node:crypto';
import { db } from '../db/adapter.js';
import { computeReadiness } from './readinessEngine.js';
import { buildNextSkillRecommendations } from './recommendationEngine.js';

export const MEANINGFUL_ACTIONS = new Set([
  'skill_update',
  'skill_quiz',
  'skill_evidence',
  'project_update',
  'planner_task',
  'milestone_progress',
  'coding_submission',
  'debugging_submission',
  'revision_review',
  'mock_interview',
  'project_review',
  'mission_completed',
]);

export const LEVEL_TABLE = [
  { level: 1, minXp: 0, title: 'Tech Explorer' },
  { level: 2, minXp: 150, title: 'Foundation Builder' },
  { level: 3, minXp: 350, title: 'Applied Learner' },
  { level: 4, minXp: 650, title: 'Problem Solver' },
  { level: 5, minXp: 1050, title: 'Portfolio Architect' },
  { level: 6, minXp: 1600, title: 'Internship Contender' },
  { level: 7, minXp: 2300, title: 'Production Engineer' },
];

export const XP_REWARDS = {
  LESSON_PRACTICAL: 40,
  QUIZ_PASSED: 50,
  PROJECT_COMPLETED: 150,
  CODING_EASY: 50,
  CODING_MEDIUM: 80,
  CODING_HARD: 120,
  DEBUG_SOLVED: 60,
  REVISION_SESSION: 25,
  MOCK_INTERVIEW: 60,
  PROJECT_REVIEW: 45,
};

export function computeLevelFromXp(xpTotal = 0) {
  let current = LEVEL_TABLE[0];
  for (const row of LEVEL_TABLE) {
    if (xpTotal >= row.minXp) current = row;
  }
  const next = LEVEL_TABLE.find((r) => r.level === current.level + 1) || null;
  return {
    level: current.level,
    title: current.title,
    xpTotal,
    currentLevelMinXp: current.minXp,
    nextLevelXp: next ? next.minXp : null,
    progressToNextPercent: next
      ? Math.min(100, Math.round(((xpTotal - current.minXp) / (next.minXp - current.minXp)) * 100))
      : 100,
  };
}

export function getLocalDateStr(date = new Date(), timeZone = 'UTC') {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: timeZone || 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return fmt.format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function daysBetweenIso(earlierIso, laterIso) {
  if (!earlierIso || !laterIso) return 0;
  const a = new Date(`${earlierIso.slice(0, 10)}T00:00:00Z`).getTime();
  const b = new Date(`${laterIso.slice(0, 10)}T00:00:00Z`).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

/**
 * Records a meaningful learning event and updates streaks safely across timezones, midnight boundaries,
 * freeze tokens, and recovery-day grace rules without letting duplicate daily events inflate streaks.
 */
export async function recordMeaningfulActivity(
  userId,
  actionType,
  minutesLogged = 15,
  { nowDate = new Date(), tzOverride } = {}
) {
  const user = await db.get('SELECT * FROM users WHERE id = ?', userId);
  if (!user) return null;

  const tz = tzOverride || user.timezone || 'UTC';
  const todayLocal = getLocalDateStr(nowDate, tz);
  const meaningful = MEANINGFUL_ACTIONS.has(actionType);
  if (!meaningful) {
    return { updated: false, streakCount: Number(user.streak_count || 0), todayLocal };
  }

  return db.transaction(async (tx) => {
    const existingRollup = await tx.get(
      'SELECT * FROM user_daily_activity_rollup WHERE user_id = ? AND activity_date = ?',
      userId,
      todayLocal
    );

    const newMinutes = Number(existingRollup?.meaningful_minutes || 0) + Math.max(1, Number(minutesLogged) || 10);
    const newActions = Number(existingRollup?.actions_count || 0) + 1;
    const alreadyQualifiedToday = Boolean(existingRollup?.qualifies_for_streak);

    await tx.run(
      `INSERT INTO user_daily_activity_rollup (id, user_id, activity_date, meaningful_minutes, actions_count, qualifies_for_streak, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(user_id, activity_date) DO UPDATE SET
         meaningful_minutes = excluded.meaningful_minutes,
         actions_count = excluded.actions_count,
         qualifies_for_streak = excluded.qualifies_for_streak,
         updated_at = CURRENT_TIMESTAMP`,
      crypto.randomUUID(),
      userId,
      todayLocal,
      newMinutes,
      newActions,
      tx.bool(true)
    );

    if (alreadyQualifiedToday) {
      return { updated: false, streakCount: Number(user.streak_count || 1), todayLocal, freezeUsed: false, recoveryUsed: false };
    }

    const lastDate = user.last_active_date ? String(user.last_active_date).slice(0, 10) : null;
    let currentStreak = Number(user.streak_count || 0);
    let longestStreak = Number(user.longest_streak || currentStreak || 0);
    let freezes = Number(user.streak_freezes ?? 1);
    let lastFreezeDate = user.last_freeze_used_date;
    let freezeUsed = false;
    let recoveryUsed = false;

    if (!lastDate) {
      currentStreak = 1;
    } else {
      const gap = daysBetweenIso(lastDate, todayLocal);
      if (gap <= 0) {
        currentStreak = Math.max(1, currentStreak);
      } else if (gap === 1) {
        currentStreak = Math.max(1, currentStreak) + 1;
      } else if (gap === 2) {
        // Missed 1 calendar day: consume a streak freeze if available, OR recover if doing deep recovery (>=20m) within grace window
        const missedIso = getLocalDateStr(new Date(nowDate.getTime() - 86400000), tz);
        if (freezes > 0) {
          freezes -= 1;
          freezeUsed = true;
          lastFreezeDate = missedIso;
          currentStreak = Math.max(1, currentStreak) + 1;
          await tx.run(
            `INSERT INTO user_daily_activity_rollup (id, user_id, activity_date, meaningful_minutes, actions_count, qualifies_for_streak, freeze_used, updated_at)
             VALUES (?, ?, ?, 0, 0, ?, ?, CURRENT_TIMESTAMP)
             ON CONFLICT(user_id, activity_date) DO UPDATE SET freeze_used = ?, qualifies_for_streak = ?`,
            crypto.randomUUID(),
            userId,
            missedIso,
            tx.bool(true),
            tx.bool(true),
            tx.bool(true),
            tx.bool(true)
          );
        } else if (newMinutes >= 20) {
          recoveryUsed = true;
          currentStreak = Math.max(1, currentStreak) + 1;
          await tx.run(
            'UPDATE user_daily_activity_rollup SET recovery_used = ? WHERE user_id = ? AND activity_date = ?',
            tx.bool(true),
            userId,
            todayLocal
          );
        } else {
          currentStreak = 1;
        }
      } else {
        currentStreak = 1;
      }
    }

    if (currentStreak > longestStreak) longestStreak = currentStreak;

    // Grant +1 streak freeze whenever reaching every 7-day milestone (capped at 3)
    if (currentStreak > 0 && currentStreak % 7 === 0 && freezes < 3 && !freezeUsed) {
      freezes += 1;
    }

    await tx.run(
      `UPDATE users SET
        streak_count = ?, longest_streak = ?, streak_freezes = ?, last_freeze_used_date = ?, last_active_date = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      currentStreak,
      longestStreak,
      freezes,
      lastFreezeDate,
      todayLocal,
      userId
    );

    return { updated: true, streakCount: currentStreak, longestStreak, freezes, todayLocal, freezeUsed, recoveryUsed };
  });
}

/**
 * Deterministically awards XP with strict idempotency (UNIQUE(user_id, event_key)) so duplicate claims yield zero extra XP.
 */
export async function awardXpEvent(userId, eventKey, sourceType, xpAmount, summary) {
  const safeXp = Math.max(1, Math.min(500, Math.round(Number(xpAmount) || 0)));
  if (!eventKey) throw new Error('eventKey is required for XP ledger.');

  return db.transaction(async (tx) => {
    const existing = await tx.get(
      'SELECT id FROM xp_ledger WHERE user_id = ? AND event_key = ?',
      userId,
      eventKey
    );
    if (existing) {
      const user = await tx.get('SELECT xp_total, level FROM users WHERE id = ?', userId);
      return {
        awarded: false,
        duplicate: true,
        xpAdded: 0,
        xpTotal: Number(user?.xp_total || 0),
        levelInfo: computeLevelFromXp(Number(user?.xp_total || 0)),
      };
    }

    await tx.run(
      'INSERT INTO xp_ledger (id, user_id, event_key, source_type, xp_amount, summary) VALUES (?, ?, ?, ?, ?, ?)',
      crypto.randomUUID(),
      userId,
      eventKey,
      sourceType,
      safeXp,
      summary
    );

    const u = await tx.get('SELECT xp_total FROM users WHERE id = ?', userId);
    const nextTotal = Number(u?.xp_total || 0) + safeXp;
    const levelInfo = computeLevelFromXp(nextTotal);

    await tx.run(
      'UPDATE users SET xp_total = ?, level = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      nextTotal,
      levelInfo.level,
      userId
    );

    return {
      awarded: true,
      duplicate: false,
      xpAdded: safeXp,
      xpTotal: nextTotal,
      levelInfo,
    };
  });
}

const BADGE_CATALOG = [
  { key: 'first_quiz', title: 'Knowledge Verified', description: 'Pass your first skill verification quiz.', tier: 'bronze', xpBonus: 40 },
  { key: 'streak_3', title: '3-Day Momentum', description: 'Maintain a 3-day meaningful learning streak.', tier: 'bronze', xpBonus: 40 },
  { key: 'streak_7', title: '7-Day Consistency', description: 'Reach a 7-day learning streak.', tier: 'silver', xpBonus: 90 },
  { key: 'verified_5', title: 'Verified Core Five', description: 'Earn assessment/project verification on 5+ skills.', tier: 'silver', xpBonus: 100 },
  { key: 'first_code', title: 'Arena Challenger', description: 'Submit or solve your first coding challenge.', tier: 'bronze', xpBonus: 35 },
  { key: 'bug_hunter', title: 'Bug Hunter', description: 'Diagnose and fix a debugging challenge.', tier: 'silver', xpBonus: 60 },
  { key: 'project_shipped', title: 'Portfolio Builder', description: 'Mark a portfolio project Completed with a repository link.', tier: 'gold', xpBonus: 120 },
  { key: 'xp_500', title: '500 XP Scholar', description: 'Accumulate 500+ XP in the CareerPath Ledger.', tier: 'gold', xpBonus: 50 },
];

export async function evaluateAndUnlockAchievements(userId) {
  const user = await db.get('SELECT * FROM users WHERE id = ?', userId);
  if (!user) return [];

  const [quizCountRow, verifiedSkillsRow, codingCountRow, debugSolvedRow, projDoneRow] = await Promise.all([
    db.get('SELECT COUNT(*) AS cnt FROM skill_quiz_attempts WHERE user_id = ? AND passed = ?', userId, db.bool(true)),
    db.get("SELECT COUNT(*) AS cnt FROM user_skills WHERE user_id = ? AND validation_tier != 'self_reported'", userId),
    db.get('SELECT COUNT(*) AS cnt FROM coding_submissions WHERE user_id = ?', userId),
    db.get('SELECT COUNT(*) AS cnt FROM debugging_submissions WHERE user_id = ? AND code_correct = ?', userId, db.bool(true)),
    db.get("SELECT COUNT(*) AS cnt FROM user_projects WHERE user_id = ? AND status = 'Completed' AND repo_url != ''", userId),
  ]);

  const unlockedChecks = {
    first_quiz: Number(quizCountRow?.cnt || 0) >= 1,
    streak_3: Number(user.longest_streak || user.streak_count || 0) >= 3,
    streak_7: Number(user.longest_streak || user.streak_count || 0) >= 7,
    verified_5: Number(verifiedSkillsRow?.cnt || 0) >= 5,
    first_code: Number(codingCountRow?.cnt || 0) >= 1,
    bug_hunter: Number(debugSolvedRow?.cnt || 0) >= 1,
    project_shipped: Number(projDoneRow?.cnt || 0) >= 1,
    xp_500: Number(user.xp_total || 0) >= 500,
  };

  const newlyUnlocked = [];
  for (const badge of BADGE_CATALOG) {
    if (!unlockedChecks[badge.key]) continue;
    const exists = await db.get(
      'SELECT id FROM user_achievements WHERE user_id = ? AND badge_key = ?',
      userId,
      badge.key
    );
    if (!exists) {
      await db.run(
        `INSERT INTO user_achievements (id, user_id, badge_key, title, description, tier, xp_bonus)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        crypto.randomUUID(),
        userId,
        badge.key,
        badge.title,
        badge.description,
        badge.tier,
        badge.xpBonus
      );
      await awardXpEvent(userId, `badge:${badge.key}`, 'achievement', badge.xpBonus, `Unlocked badge: ${badge.title}`);
      newlyUnlocked.push(badge);
    }
  }

  const allBadges = await db.all(
    'SELECT badge_key, title, description, tier, xp_bonus, unlocked_at FROM user_achievements WHERE user_id = ? ORDER BY unlocked_at DESC',
    userId
  );
  return { newlyUnlocked, badges: allBadges };
}

export async function getStreakSummary(userId) {
  const user = await db.get('SELECT * FROM users WHERE id = ?', userId);
  if (!user) return null;

  const tz = user.timezone || 'UTC';
  const todayLocal = getLocalDateStr(new Date(), tz);

  // Build 30-day calendar matrix
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 29);
  const cutoffIso = getLocalDateStr(cutoff, tz);

  const rollups = await db.all(
    'SELECT activity_date, meaningful_minutes, actions_count, qualifies_for_streak, freeze_used, recovery_used FROM user_daily_activity_rollup WHERE user_id = ? AND activity_date >= ? ORDER BY activity_date ASC',
    userId,
    cutoffIso
  );
  const byDate = new Map(rollups.map((r) => [String(r.activity_date).slice(0, 10), r]));

  const calendar = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = getLocalDateStr(d, tz);
    const r = byDate.get(iso);
    calendar.push({
      date: iso,
      meaningfulMinutes: Number(r?.meaningful_minutes || 0),
      actionsCount: Number(r?.actions_count || 0),
      active: Boolean(r?.qualifies_for_streak),
      freezeUsed: Boolean(r?.freeze_used),
      recoveryUsed: Boolean(r?.recovery_used),
    });
  }

  const last7ActiveDays = calendar.slice(-7).filter((c) => c.active).length;
  const totalMinutesLast7 = calendar.slice(-7).reduce((s, c) => s + c.meaningfulMinutes, 0);

  return {
    currentStreak: Number(user.streak_count || 0),
    longestStreak: Number(user.longest_streak || user.streak_count || 0),
    streakFreezesRemaining: Number(user.streak_freezes ?? 1),
    timezone: tz,
    todayLocal,
    streakMilestones: [3, 7, 14, 30].map((m) => ({
      days: m,
      reached: Number(user.longest_streak || user.streak_count || 0) >= m,
    })),
    weeklyConsistency: {
      activeDays: last7ActiveDays,
      totalDays: 7,
      totalMeaningfulMinutes: totalMinutesLast7,
      consistencyPercent: Math.round((last7ActiveDays / 7) * 100),
    },
    calendar,
  };
}

/**
 * Deterministically builds 3 personalized daily missions tailored to role gaps, weekly hours, and due revision items.
 */
export async function ensureDailyMissions(user) {
  const tz = user.timezone || 'UTC';
  const todayLocal = getLocalDateStr(new Date(), tz);
  const existing = await db.all(
    'SELECT * FROM daily_missions WHERE user_id = ? AND mission_date = ? ORDER BY slot_index ASC',
    user.id,
    todayLocal
  );
  if (existing.length >= 3) {
    return existing;
  }

  const roleId = user.active_role_id || 'fullstack-web-developer';
  const skills = await db.all('SELECT * FROM skills WHERE role_id = ? ORDER BY sequence_order ASC', roleId);
  const userSkills = await db.all('SELECT * FROM user_skills WHERE user_id = ?', user.id);
  const statusMap = {};
  const evMap = {};
  for (const r of userSkills) {
    statusMap[r.skill_id] = r.status;
    evMap[r.skill_id] = { validationTier: r.validation_tier || 'self_reported' };
  }

  const readiness = computeReadiness(skills, statusMap, evMap);
  const recs = buildNextSkillRecommendations(readiness, {
    weeklyHours: user.weekly_hours,
    academicYear: user.academic_year,
  });

  const dueRev = await db.get(
    'SELECT * FROM revision_items WHERE user_id = ? AND next_review_date <= ? ORDER BY next_review_date ASC LIMIT 1',
    user.id,
    todayLocal
  );
  const nextCoding = await db.get(
    'SELECT * FROM coding_problems WHERE role_id = ? LIMIT 1',
    roleId
  );

  // Scale daily duration sensibly inside student's weekly commitment (~1/6 of weekly hours)
  const dailyBudget = Math.max(30, Math.min(90, Math.round(((Number(user.weekly_hours) || 10) * 60) / 6)));
  const topSkill = recs.nextSkills[0] || skills[0];
  const secondSkill = recs.nextSkills[1] || skills[1];

  const candidateMissions = [
    dueRev
      ? {
          slotIndex: 1,
          missionKey: `rev:${todayLocal}`,
          missionType: 'revision',
          title: `Complete 1 Spaced Repetition Revision Card`,
          objective: `Review due topic: ${dueRev.prompt.slice(0, 80)}`,
          targetPath: '/arena?tab=revision',
          relatedSkillId: dueRev.skill_id || null,
          difficulty: 'Easy',
          durationMinutes: Math.min(20, Math.round(dailyBudget * 0.3)),
          xpReward: 30,
        }
      : {
          slotIndex: 1,
          missionKey: `lesson:${topSkill?.id || 'general'}`,
          missionType: 'lesson',
          title: `Study ${topSkill?.skill_name || topSkill?.skillName || 'Core Foundation'}`,
          objective: `Read concepts and practice ${topSkill?.skill_name || topSkill?.skillName || 'role fundamentals'}`,
          targetPath: topSkill ? `/skills/${topSkill.id}` : '/skills',
          relatedSkillId: topSkill?.id || null,
          difficulty: topSkill?.proficiency_level || topSkill?.proficiencyLevel || 'Easy',
          durationMinutes: Math.min(30, Math.round(dailyBudget * 0.35)),
          xpReward: 35,
        },
    nextCoding
      ? {
          slotIndex: 2,
          missionKey: `code:${nextCoding.id}`,
          missionType: 'coding',
          title: `Solve / Practice: ${nextCoding.title}`,
          objective: `Work through ${nextCoding.category} problem (${nextCoding.difficulty}) in Coding Arena`,
          targetPath: '/arena',
          relatedSkillId: null,
          difficulty: nextCoding.difficulty || 'Easy',
          durationMinutes: Math.min(35, Math.round(dailyBudget * 0.4)),
          xpReward: 45,
        }
      : {
          slotIndex: 2,
          missionKey: `quiz:${secondSkill?.id || topSkill?.id || 'check'}`,
          missionType: 'quiz',
          title: `Pass Knowledge Check: ${secondSkill?.skillName || 'Core Skill'}`,
          objective: `Score >= 67% to upgrade skill to Assessment-Verified`,
          targetPath: `/skills/${secondSkill?.id || topSkill?.id || ''}`,
          relatedSkillId: secondSkill?.id || null,
          difficulty: 'Medium',
          durationMinutes: 20,
          xpReward: 40,
        },
    {
      slotIndex: 3,
      missionKey: `project-prep:${todayLocal}`,
      missionType: 'project',
      title: `Advance Portfolio Project or Interview Prep`,
      objective: `Complete a project milestone or run 1 career readiness check`,
      targetPath: readiness.overallScore >= 50 ? '/projects' : '/roadmap',
      relatedSkillId: null,
      difficulty: 'Medium',
      durationMinutes: Math.min(25, Math.round(dailyBudget * 0.25)),
      xpReward: 35,
    },
  ];

  for (const m of candidateMissions) {
    await db.run(
      `INSERT INTO daily_missions (
        id, user_id, mission_date, slot_index, mission_key, mission_type, title, objective,
        target_path, related_skill_id, difficulty, duration_minutes, xp_reward, completed
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, mission_date, mission_key) DO NOTHING`,
      crypto.randomUUID(),
      user.id,
      todayLocal,
      m.slotIndex,
      m.missionKey,
      m.missionType,
      m.title,
      m.objective,
      m.targetPath,
      m.relatedSkillId,
      m.difficulty,
      m.durationMinutes,
      m.xpReward,
      db.bool(false)
    );
  }

  return db.all(
    'SELECT * FROM daily_missions WHERE user_id = ? AND mission_date = ? ORDER BY slot_index ASC',
    user.id,
    todayLocal
  );
}
