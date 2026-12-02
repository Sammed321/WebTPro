import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { db } from '../db/sqlite.js';
import { requireAuth, logUserActivity } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { computeReadiness } from '../services/readinessEngine.js';
import { buildNextSkillRecommendations } from '../services/recommendationEngine.js';

const router = express.Router();

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const createTaskSchema = z.object({
  dayOfWeek: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']),
  title: z.string().trim().min(2, 'Task title is required').max(140),
  skillName: z.string().trim().max(80).optional().default(''),
  durationMinutes: z.coerce.number().int().min(10).max(300).default(45),
  deadline: z.string().trim().max(30).optional().default(''),
  taskType: z.enum(['study', 'practice', 'project', 'review']).default('study'),
});

const patchTaskSchema = z.object({
  dayOfWeek: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']).optional(),
  title: z.string().trim().min(2).max(140).optional(),
  durationMinutes: z.coerce.number().int().min(10).max(300).optional(),
  deadline: z.string().trim().max(30).optional(),
  completed: z.boolean().optional(),
});

function formatTasks(rows) {
  const dayIndex = new Map(DAYS.map((d, i) => [d, i]));
  const tasks = rows
    .map((r) => ({
      id: r.id,
      dayOfWeek: r.day_of_week,
      title: r.title,
      skillName: r.skill_name,
      durationMinutes: r.duration_minutes,
      deadline: r.deadline,
      completed: Boolean(r.completed),
      taskType: r.task_type,
      sequenceOrder: r.sequence_order,
    }))
    .sort((a, b) => (dayIndex.get(a.dayOfWeek) ?? 0) - (dayIndex.get(b.dayOfWeek) ?? 0) || a.sequenceOrder - b.sequenceOrder);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.completed).length;
  const totalPlannedMinutes = tasks.reduce((s, t) => s + t.durationMinutes, 0);
  const completedMinutes = tasks.filter((t) => t.completed).reduce((s, t) => s + t.durationMinutes, 0);

  return {
    days: DAYS,
    tasks,
    summary: {
      totalTasks,
      completedTasks,
      completionPercent: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      totalPlannedHours: Number((totalPlannedMinutes / 60).toFixed(1)),
      completedHours: Number((completedMinutes / 60).toFixed(1)),
    },
  };
}

export function generateBalancedWeeklyTasks(user) {
  const roleId = user.active_role_id || 'fullstack-web-developer';
  const skills = db.prepare('SELECT * FROM skills WHERE role_id = ? ORDER BY sequence_order ASC').all(roleId);
  const uRows = db.prepare('SELECT skill_id, status FROM user_skills WHERE user_id = ?').all(user.id);
  const userSkillMap = {};
  for (const r of uRows) userSkillMap[r.skill_id] = r.status;

  const readiness = computeReadiness(skills, userSkillMap);
  const recs = buildNextSkillRecommendations(readiness, {
    weeklyHours: user.weekly_hours,
    academicYear: user.academic_year,
  });

  const top1 = recs.nextSkills[0]?.skillName || skills[0]?.skill_name || 'Core Fundamentals';
  const top2 = recs.nextSkills[1]?.skillName || skills[1]?.skill_name || 'Applied Practice';
  const top3 = recs.nextSkills[2]?.skillName || skills[2]?.skill_name || 'Problem Solving';

  const weeklyMinutes = Math.max(180, (Number(user.weekly_hours) || 10) * 60);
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

  db.prepare('DELETE FROM weekly_planner_tasks WHERE user_id = ?').run(user.id);
  const insert = db.prepare(`
    INSERT INTO weekly_planner_tasks (
      id, user_id, day_of_week, title, skill_name, duration_minutes, deadline, completed, task_type, sequence_order
    ) VALUES (?, ?, ?, ?, ?, ?, '', 0, ?, ?)
  `);

  plan.forEach(([day, title, skillName, mins, type], idx) => {
    insert.run(crypto.randomUUID(), user.id, day, title, skillName, mins, type, idx + 1);
  });
}

router.get('/', requireAuth, (req, res) => {
  let rows = db.prepare('SELECT * FROM weekly_planner_tasks WHERE user_id = ?').all(req.user.id);
  if (rows.length === 0) {
    generateBalancedWeeklyTasks(req.user);
    rows = db.prepare('SELECT * FROM weekly_planner_tasks WHERE user_id = ?').all(req.user.id);
  }
  res.json({
    weeklyHoursTarget: req.user.weekly_hours || 10,
    ...formatTasks(rows),
  });
});

router.post('/auto-generate', requireAuth, (req, res) => {
  generateBalancedWeeklyTasks(req.user);
  logUserActivity(req.user.id, 'planner_generated', 'Generated balanced weekly study schedule', 10);
  const rows = db.prepare('SELECT * FROM weekly_planner_tasks WHERE user_id = ?').all(req.user.id);
  res.json({
    weeklyHoursTarget: req.user.weekly_hours || 10,
    ...formatTasks(rows),
  });
});

router.post('/tasks', requireAuth, validateBody(createTaskSchema), (req, res) => {
  const { dayOfWeek, title, skillName, durationMinutes, deadline, taskType } = req.validatedBody;
  const count = db
    .prepare('SELECT COUNT(*) AS c FROM weekly_planner_tasks WHERE user_id = ?')
    .get(req.user.id).c;

  db.prepare(`
    INSERT INTO weekly_planner_tasks (
      id, user_id, day_of_week, title, skill_name, duration_minutes, deadline, completed, task_type, sequence_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
  `).run(crypto.randomUUID(), req.user.id, dayOfWeek, title, skillName, durationMinutes, deadline, taskType, count + 1);

  const rows = db.prepare('SELECT * FROM weekly_planner_tasks WHERE user_id = ?').all(req.user.id);
  res.status(201).json({
    weeklyHoursTarget: req.user.weekly_hours || 10,
    ...formatTasks(rows),
  });
});

router.patch('/tasks/:taskId', requireAuth, validateBody(patchTaskSchema), (req, res) => {
  const task = db
    .prepare('SELECT * FROM weekly_planner_tasks WHERE id = ? AND user_id = ?')
    .get(req.params.taskId, req.user.id);
  if (!task) return res.status(404).json({ error: 'Planner task not found.' });

  const data = req.validatedBody;
  const nextDone = data.completed ?? Boolean(task.completed);

  db.prepare(`
    UPDATE weekly_planner_tasks SET
      day_of_week = ?,
      title = ?,
      duration_minutes = ?,
      deadline = ?,
      completed = ?,
      updated_at = datetime('now')
    WHERE id = ? AND user_id = ?
  `).run(
    data.dayOfWeek ?? task.day_of_week,
    data.title ?? task.title,
    data.durationMinutes ?? task.duration_minutes,
    data.deadline ?? task.deadline,
    nextDone ? 1 : 0,
    task.id,
    req.user.id
  );

  if (data.completed && !task.completed) {
    logUserActivity(req.user.id, 'planner_task', `Completed weekly task: ${task.title}`, task.duration_minutes);
  }

  const rows = db.prepare('SELECT * FROM weekly_planner_tasks WHERE user_id = ?').all(req.user.id);
  res.json({
    weeklyHoursTarget: req.user.weekly_hours || 10,
    ...formatTasks(rows),
  });
});

router.delete('/tasks/:taskId', requireAuth, (req, res) => {
  db.prepare('DELETE FROM weekly_planner_tasks WHERE id = ? AND user_id = ?').run(req.params.taskId, req.user.id);
  const rows = db.prepare('SELECT * FROM weekly_planner_tasks WHERE user_id = ?').all(req.user.id);
  res.json({
    weeklyHoursTarget: req.user.weekly_hours || 10,
    ...formatTasks(rows),
  });
});

export default router;
