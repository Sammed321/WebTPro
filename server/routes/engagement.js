import express from 'express';
import { z } from 'zod';
import { db } from '../db/adapter.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth, logUserActivity } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  awardXpEvent,
  computeLevelFromXp,
  ensureDailyMissions,
  evaluateAndUnlockAchievements,
  getStreakSummary,
} from '../services/gamificationService.js';

const router = express.Router();

const tzSchema = z.object({
  timezone: z.string().trim().min(2).max(80),
});

router.get(
  '/summary',
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const [streak, missions, xpHistory, achievementsEval] = await Promise.all([
      getStreakSummary(userId),
      ensureDailyMissions(req.user),
      db.all(
        'SELECT id, event_key, source_type, xp_amount, summary, created_at FROM xp_ledger WHERE user_id = ? ORDER BY created_at DESC LIMIT 20',
        userId
      ),
      evaluateAndUnlockAchievements(userId),
    ]);

    const refreshedUser = await db.get('SELECT xp_total, level FROM users WHERE id = ?', userId);
    const levelInfo = computeLevelFromXp(Number(refreshedUser?.xp_total || 0));

    res.json({
      streak,
      levelInfo,
      xpHistory,
      achievements: achievementsEval.badges || [],
      missions: missions.map((m) => ({
        id: m.id,
        missionDate: String(m.mission_date).slice(0, 10),
        slotIndex: m.slot_index,
        missionKey: m.mission_key,
        missionType: m.mission_type,
        title: m.title,
        objective: m.objective,
        targetPath: m.target_path,
        relatedSkillId: m.related_skill_id,
        difficulty: m.difficulty,
        durationMinutes: m.duration_minutes,
        xpReward: m.xp_reward,
        completed: Boolean(m.completed),
        completedAt: m.completed_at,
      })),
    });
  })
);

router.post(
  '/missions/:missionId/complete',
  requireAuth,
  asyncHandler(async (req, res) => {
    const mission = await db.get(
      'SELECT * FROM daily_missions WHERE id = ? AND user_id = ?',
      req.params.missionId,
      req.user.id
    );
    if (!mission) {
      return res.status(404).json({ error: 'Daily mission not found.' });
    }

    if (mission.completed) {
      return res.json({
        alreadyCompleted: true,
        xpAwarded: 0,
        mission: { id: mission.id, completed: true },
      });
    }

    await db.run(
      'UPDATE daily_missions SET completed = ?, completed_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?',
      db.bool(true),
      mission.id,
      req.user.id
    );

    const eventKey = `mission:${String(mission.mission_date).slice(0, 10)}:${mission.mission_key}`;
    const xpRes = await awardXpEvent(
      req.user.id,
      eventKey,
      'daily_mission',
      mission.xp_reward,
      `Completed mission: ${mission.title}`
    );

    await logUserActivity(req.user.id, 'mission_completed', `Completed daily mission: ${mission.title}`, mission.duration_minutes);

    res.json({
      alreadyCompleted: false,
      xpAwarded: xpRes.xpAdded,
      xpTotal: xpRes.xpTotal,
      levelInfo: xpRes.levelInfo,
      mission: { id: mission.id, completed: true },
    });
  })
);

router.post(
  '/timezone',
  requireAuth,
  validateBody(tzSchema),
  asyncHandler(async (req, res) => {
    const { timezone } = req.validatedBody;
    try {
      new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date());
    } catch {
      return res.status(400).json({ error: 'Invalid IANA timezone identifier (e.g. Asia/Kolkata, America/New_York).' });
    }

    await db.run(
      'UPDATE users SET timezone = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      timezone,
      req.user.id
    );
    res.json({ ok: true, timezone });
  })
);

export default router;
