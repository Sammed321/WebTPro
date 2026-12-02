import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { db } from '../db/adapter.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth, logUserActivity } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { computeReadiness } from '../services/readinessEngine.js';
import { buildNextSkillRecommendations } from '../services/recommendationEngine.js';
import { awardXpEvent } from '../services/gamificationService.js';

const router = express.Router();

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const createTaskSchema = z.object({
  dayOfWeek: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']),
  title: z.string().trim().min(2, 'Task title is required').max(140),
  skillName: z.string().trim().max(80).optional().default(''),
  durationMinutes: z.coerce.number().int().min(10).max(300).default(45),
  actualMinutes: z.coerce.number().int().min(0).max(600).optional().default(0),
  deadline: z.string().trim().max(30).optional().default(''),
  taskType: z.enum(['study', 'practice', 'project', 'review']).default('study'),
});

const patchTaskSchema = z.object({
  dayOfWeek: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']).optional(),
  title: z.string().trim().min(2).max(140).optional(),
  durationMinutes: z.coerce.number().int().min(10).max(300).optional(),
  actualMinutes: z.coerce.number().int().min(0).max(600).optional(),
  deadline: z.string().trim().max(30).optional(),
  completed: z.boolean().optional(),
  status: z.enum(['planned', 'completed', 'missed', 'rescheduled']).optional(),
  rescheduleNote: z.string().trim().max(240).optional(),
});

const autoGenSchema = z.object({
  mode: z.enum(['rebalance', 'fresh']).optional().default('rebalance'),
});

function formatTasks(rows, weeklyHoursTarget = 10, adaptationNotes = []) {
  const dayIndex = new Map(DAYS.map((d, i) => [d, i]));
  const tasks = rows
    .map((r) => ({
      id: r.id,
      dayOfWeek: r.day_of_week,
      title: r.title,
      skillName: r.skill_name,
      durationMinutes: r.duration_minutes,
      actualMinutes: Number(r.actual_minutes || 0),
      deadline: r.deadline,
      completed: Boolean(r.completed),
      status: r.status || (r.completed ? 'completed' : 'planned'),
      rescheduleNote: r.reschedule_note || '',
      taskType: r.task_type,
      sequenceOrder: r.sequence_order,
    }))
    .sort((a, b) => (dayIndex.get(a.dayOfWeek) ?? 0) - (dayIndex.get(b.dayOfWeek) ?? 0) || a.sequenceOrder - b.sequenceOrder);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.completed).length;
  const missedTasks = tasks.filter((t) => t.status === 'missed').length;
  const rescheduledTasks = tasks.filter((t) => t.status === 'rescheduled').length;
  const totalPlannedMinutes = tasks.reduce((s, t) => s + t.durationMinutes, 0);
  const completedMinutes = tasks.filter((t) => t.completed).reduce((s, t) => s + t.durationMinutes, 0);
  const actualLoggedMinutes = tasks.reduce((s, t) => s + (t.actualMinutes || (t.completed ? t.durationMinutes : 0)), 0);

  const minutesByDay = {};
  for (const d of DAYS) minutesByDay[d] = 0;
  for (const t of tasks) minutesByDay[t.dayOfWeek] = (minutesByDay[t.dayOfWeek] || 0) + t.durationMinutes;

  const dailyCapMinutes = Math.max(90, Math.round(((weeklyHoursTarget || 10) * 60) / 5));

  return {
    days: DAYS,
    tasks,
    summary: {
      totalTasks,
      completedTasks,
      missedTasks,
      rescheduledTasks,
      completionPercent: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      totalPlannedHours: Number((totalPlannedMinutes / 60).toFixed(1)),
      completedHours: Number((completedMinutes / 60).toFixed(1)),
      actualHours: Number((actualLoggedMinutes / 60).toFixed(1)),
      dailyCapMinutes,
      minutesByDay,
    },
    adaptationNotes,
  };
}

export async function generateBalancedWeeklyTasks(user, { mode = 'rebalance' } = {}) {
  const roleId = user.active_role_id || 'fullstack-web-developer';
  const skills = await db.all('SELECT * FROM skills WHERE role_id = ? ORDER BY sequence_order ASC', roleId);
  const uRows = await db.all('SELECT skill_id, status, validation_tier FROM user_skills WHERE user_id = ?', user.id);
  const userSkillMap = {};
  const userEvidenceMap = {};
  for (const r of uRows) {
    userSkillMap[r.skill_id] = r.status;
    userEvidenceMap[r.skill_id] = { validationTier: r.validation_tier || 'self_reported' };
  }

  const readiness = computeReadiness(skills, userSkillMap, userEvidenceMap);
  const recs = buildNextSkillRecommendations(readiness, {
    weeklyHours: user.weekly_hours,
    academicYear: user.academic_year,
  });

  const top1 = recs.nextSkills[0]?.skillName || skills[0]?.skill_name || 'Core Fundamentals';
  const top2 = recs.nextSkills[1]?.skillName || skills[1]?.skill_name || 'Applied Practice';
  const top3 = recs.nextSkills[2]?.skillName || skills[2]?.skill_name || 'Problem Solving';

  const weeklyHours = Math.max(3, Number(user.weekly_hours) || 10);
  const weeklyMinutes = weeklyHours * 60;
  const existingRows = await db.all('SELECT * FROM weekly_planner_tasks WHERE user_id = ? ORDER BY sequence_order ASC', user.id);
  const adaptationNotes = [];

  if (mode === 'rebalance' && existingRows.length > 0) {
    const completedRows = existingRows.filter((r) => Boolean(r.completed));
    const missedOrOpenRows = existingRows.filter((r) => !r.completed);
    const completionRate = existingRows.length > 0 ? completedRows.length / existingRows.length : 1;

    // Adaptive slot scaling if student has low completion rate (<50%), lighten slots slightly to avoid burnout
    const paceFactor = completionRate < 0.5 && existingRows.length >= 4 ? 0.85 : 1.0;
    const dailyCapMinutes = Math.max(75, Math.round((weeklyMinutes / 5) * paceFactor));

    const loadByDay = new Map(DAYS.map((d) => [d, 0]));
    for (const c of completedRows) {
      loadByDay.set(c.day_of_week, (loadByDay.get(c.day_of_week) || 0) + Number(c.duration_minutes || 45));
    }

    await db.transaction(async (tx) => {
      let movedCount = 0;
      for (const task of missedOrOpenRows) {
        const currentDayLoad = loadByDay.get(task.day_of_week) || 0;
        const needsRebalance = task.status === 'missed' || currentDayLoad + task.duration_minutes > dailyCapMinutes;

        if (needsRebalance) {
          // Pick least-loaded day without exceeding dailyCapMinutes where possible
          const bestDay = [...DAYS].sort((a, b) => (loadByDay.get(a) || 0) - (loadByDay.get(b) || 0))[0];
          const adjustedDur =
            paceFactor < 1 ? Math.max(25, Math.round((task.duration_minutes * paceFactor) / 5) * 5) : task.duration_minutes;
          loadByDay.set(bestDay, (loadByDay.get(bestDay) || 0) + adjustedDur);

          const note =
            task.status === 'missed'
              ? `Carrying forward from ${task.day_of_week} to ${bestDay} to keep weekly load <= ${dailyCapMinutes} mins/day.`
              : `Rebalanced from ${task.day_of_week} to ${bestDay} to prevent daily overload.`;

          await tx.run(
            `UPDATE weekly_planner_tasks
             SET day_of_week = ?, duration_minutes = ?, status = 'rescheduled', reschedule_note = ?, updated_at = CURRENT_TIMESTAMP
             WHERE id = ? AND user_id = ?`,
            bestDay,
            adjustedDur,
            note,
            task.id,
            user.id
          );
          movedCount += 1;
        } else {
          loadByDay.set(task.day_of_week, currentDayLoad + task.duration_minutes);
        }
      }

      // If no open tasks remain at all, append up to 3 focused next-skill blocks into lightest days without removing completed history
      if (missedOrOpenRows.length === 0) {
        const refill = [
          [`${top1} mastery & verification quiz`, top1, Math.min(60, Math.round(weeklyMinutes * 0.14)), 'study'],
          [`${top2} practical implementation drill`, top2, Math.min(60, Math.round(weeklyMinutes * 0.14)), 'practice'],
          [`Build portfolio feature using ${top1}`, top1, Math.min(90, Math.round(weeklyMinutes * 0.2)), 'project'],
        ];
        let seq = existingRows.length + 1;
        for (const [title, skillName, dur, type] of refill) {
          const targetDay = [...DAYS].sort((a, b) => (loadByDay.get(a) || 0) - (loadByDay.get(b) || 0))[0];
          loadByDay.set(targetDay, (loadByDay.get(targetDay) || 0) + dur);
          await tx.run(
            `INSERT INTO weekly_planner_tasks (
              id, user_id, day_of_week, title, skill_name, duration_minutes, actual_minutes, deadline, completed, status, task_type, sequence_order
            ) VALUES (?, ?, ?, ?, ?, ?, 0, '', ?, 'planned', ?, ?)`,
            crypto.randomUUID(),
            user.id,
            targetDay,
            title,
            skillName,
            dur,
            tx.bool(false),
            type,
            seq++
          );
        }
        adaptationNotes.push(`Preserved ${completedRows.length} completed task(s) and scheduled 3 fresh next-priority blocks.`);
      } else {
        adaptationNotes.push(
          `Preserved ${completedRows.length} completed task(s) and rebalanced ${movedCount} unfinished/missed task(s) within a ${dailyCapMinutes} min/day cap.`
        );
      }
    });

    return adaptationNotes;
  }

  // Fresh week template (only when student explicitly chooses 'fresh' or has 0 tasks)
  const studySlot = Math.max(30, Math.round((weeklyMinutes * 0.14) / 5) * 5);
  const projectSlot = Math.max(45, Math.round((weeklyMinutes * 0.22) / 5) * 5);

  const plan = [
    ['Monday', `${top1} fundamentals & concept notes`, top1, studySlot, 'study'],
    ['Tuesday', `${top1} hands-on exercises & examples`, top1, studySlot, 'practice'],
    ['Wednesday', `${top2} core concepts & walkthrough`, top2, studySlot, 'study'],
    ['Thursday', `${top2} applied practice drill`, top2, studySlot, 'practice'],
    ['Friday', `${top3} foundations & problem exercises`, top3, studySlot, 'practice'],
    ['Saturday', `Build mini-project integrating ${top1} & ${top2}`, top1, projectSlot, 'project'],
    ['Sunday', `Knowledge check quiz & weekly progress review`, top1, 30, 'review'],
  ];

  await db.transaction(async (tx) => {
    await tx.run('DELETE FROM weekly_planner_tasks WHERE user_id = ?', user.id);
    for (let idx = 0; idx < plan.length; idx++) {
      const [day, title, skillName, mins, type] = plan[idx];
      await tx.run(
        `INSERT INTO weekly_planner_tasks (
          id, user_id, day_of_week, title, skill_name, duration_minutes, actual_minutes, deadline, completed, status, task_type, sequence_order
        ) VALUES (?, ?, ?, ?, ?, ?, 0, '', ?, 'planned', ?, ?)`,
        crypto.randomUUID(),
        user.id,
        day,
        title,
        skillName,
        mins,
        tx.bool(false),
        type,
        idx + 1
      );
    }
  });

  adaptationNotes.push(`Created fresh balanced 7-day study schedule aligned to ${weeklyHours} hrs/week.`);
  return adaptationNotes;
}

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    let rows = await db.all('SELECT * FROM weekly_planner_tasks WHERE user_id = ?', req.user.id);
    let notes = [];
    if (rows.length === 0) {
      notes = await generateBalancedWeeklyTasks(req.user, { mode: 'fresh' });
      rows = await db.all('SELECT * FROM weekly_planner_tasks WHERE user_id = ?', req.user.id);
    }
    res.json({
      weeklyHoursTarget: req.user.weekly_hours || 10,
      ...formatTasks(rows, req.user.weekly_hours || 10, notes),
    });
  })
);

router.post(
  '/auto-generate',
  requireAuth,
  validateBody(autoGenSchema),
  asyncHandler(async (req, res) => {
    const notes = await generateBalancedWeeklyTasks(req.user, { mode: req.validatedBody.mode });
    await logUserActivity(req.user.id, 'planner_generated', `Adaptive weekly schedule (${req.validatedBody.mode})`, 10);
    const rows = await db.all('SELECT * FROM weekly_planner_tasks WHERE user_id = ?', req.user.id);
    res.json({
      weeklyHoursTarget: req.user.weekly_hours || 10,
      ...formatTasks(rows, req.user.weekly_hours || 10, notes),
    });
  })
);

router.post(
  '/tasks',
  requireAuth,
  validateBody(createTaskSchema),
  asyncHandler(async (req, res) => {
    const { dayOfWeek, title, skillName, durationMinutes, actualMinutes, deadline, taskType } = req.validatedBody;
    const row = await db.get('SELECT COUNT(*) AS c FROM weekly_planner_tasks WHERE user_id = ?', req.user.id);
    const count = Number(row?.c || 0);

    await db.run(
      `INSERT INTO weekly_planner_tasks (
        id, user_id, day_of_week, title, skill_name, duration_minutes, actual_minutes, deadline, completed, status, task_type, sequence_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'planned', ?, ?)`,
      crypto.randomUUID(),
      req.user.id,
      dayOfWeek,
      title,
      skillName,
      durationMinutes,
      actualMinutes,
      deadline,
      db.bool(false),
      taskType,
      count + 1
    );

    const rows = await db.all('SELECT * FROM weekly_planner_tasks WHERE user_id = ?', req.user.id);
    res.status(201).json({
      weeklyHoursTarget: req.user.weekly_hours || 10,
      ...formatTasks(rows, req.user.weekly_hours || 10),
    });
  })
);

router.patch(
  '/tasks/:taskId',
  requireAuth,
  validateBody(patchTaskSchema),
  asyncHandler(async (req, res) => {
    const task = await db.get(
      'SELECT * FROM weekly_planner_tasks WHERE id = ? AND user_id = ?',
      req.params.taskId,
      req.user.id
    );
    if (!task) return res.status(404).json({ error: 'Planner task not found.' });

    const data = req.validatedBody;
    const nextDone = data.completed ?? (data.status === 'completed' ? true : data.status === 'missed' ? false : Boolean(task.completed));
    let nextStatus = data.status ?? task.status ?? 'planned';
    if (data.completed === true && !data.status) nextStatus = 'completed';
    else if (data.completed === false && !data.status && nextStatus === 'completed') nextStatus = 'planned';
    else if (data.dayOfWeek && data.dayOfWeek !== task.day_of_week && !data.status && !nextDone) nextStatus = 'rescheduled';

    const nextActual =
      data.actualMinutes ?? (nextDone && Number(task.actual_minutes || 0) === 0 ? task.duration_minutes : Number(task.actual_minutes || 0));

    await db.run(
      `UPDATE weekly_planner_tasks SET
        day_of_week = ?,
        title = ?,
        duration_minutes = ?,
        actual_minutes = ?,
        deadline = ?,
        completed = ?,
        status = ?,
        reschedule_note = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?`,
      data.dayOfWeek ?? task.day_of_week,
      data.title ?? task.title,
      data.durationMinutes ?? task.duration_minutes,
      nextActual,
      data.deadline ?? task.deadline,
      db.bool(nextDone),
      nextStatus,
      data.rescheduleNote ?? task.reschedule_note ?? '',
      task.id,
      req.user.id
    );

    if (nextDone && !task.completed) {
      await logUserActivity(req.user.id, 'planner_task', `Completed weekly task: ${task.title}`, nextActual || task.duration_minutes);
      await awardXpEvent(
        req.user.id,
        `planner_task:${task.id}`,
        'weekly_goal',
        25,
        `Completed weekly task: ${task.title}`
      );
    }

    const rows = await db.all('SELECT * FROM weekly_planner_tasks WHERE user_id = ?', req.user.id);
    res.json({
      weeklyHoursTarget: req.user.weekly_hours || 10,
      ...formatTasks(rows, req.user.weekly_hours || 10),
    });
  })
);

router.delete(
  '/tasks/:taskId',
  requireAuth,
  asyncHandler(async (req, res) => {
    await db.run('DELETE FROM weekly_planner_tasks WHERE id = ? AND user_id = ?', req.params.taskId, req.user.id);
    const rows = await db.all('SELECT * FROM weekly_planner_tasks WHERE user_id = ?', req.user.id);
    res.json({
      weeklyHoursTarget: req.user.weekly_hours || 10,
      ...formatTasks(rows, req.user.weekly_hours || 10),
    });
  })
);

export default router;
