import express from 'express';
import { z } from 'zod';
import { db } from '../db/adapter.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { computeReadiness } from '../services/readinessEngine.js';
import {
  buildNextSkillRecommendations,
  computeNextBestAction,
  scoreProjectsForUser,
} from '../services/recommendationEngine.js';
import { getTotalChecklistItems } from './internship.js';

const router = express.Router();

const askSchema = z.object({
  question: z.string().trim().min(2, 'Enter a question for your CareerPath Mentor').max(400),
});

export const MENTOR_SUGGESTED_QUESTIONS = [
  'Where should I start?',
  'Why am I not internship ready?',
  'What should I study next?',
  'Why did my readiness score change?',
  'Which project should I build next?',
  'How long will it take at my current weekly hours?',
  'What am I missing for internships?',
];

function classifyMentorIntent(q) {
  const s = q.toLowerCase();
  if (s.includes('where') && (s.includes('start') || s.includes('begin'))) return 'where_start';
  if (s.includes('why') && (s.includes('not') || s.includes('internship') || s.includes('ready'))) return 'why_not_ready';
  if (s.includes('study next') || s.includes('learn next') || s.includes('next skill')) return 'study_next';
  if (s.includes('score') || s.includes('readiness')) return 'score_explained';
  if (s.includes('project') || s.includes('build')) return 'which_project';
  if (s.includes('long') || s.includes('time') || s.includes('week') || s.includes('hour')) return 'timeline';
  if (s.includes('missing') || s.includes('gap') || s.includes('internship')) return 'internship_gaps';
  return 'general_next';
}

router.get(
  '/context',
  requireAuth,
  asyncHandler(async (req, res) => {
    const hasLlmKey = Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY);
    res.json({
      mode: 'deterministic-db-grounded',
      llmConfigured: hasLlmKey,
      suggestedQuestions: MENTOR_SUGGESTED_QUESTIONS,
      transparencyNote:
        'Responses are generated deterministically from your saved database records (skills, quiz attempts, projects, planner hours, and internship checklist). No unverified claims or external chat models are fabricated.',
    });
  })
);

router.post(
  '/ask',
  requireAuth,
  validateBody(askSchema),
  asyncHandler(async (req, res) => {
    const { question } = req.validatedBody;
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
      };
    }

    const userProjRows = await db.all(
      'SELECT project_id, status, repo_url, live_url, readme_verified FROM user_projects WHERE user_id = ?',
      user.id
    );
    const userProjectsMap = {};
    for (const p of userProjRows) {
      userProjectsMap[p.project_id] = {
        status: p.status,
        repoUrl: p.repo_url,
        liveUrl: p.live_url || '',
        readmeVerified: Boolean(p.readme_verified),
      };
    }

    const completedProjCount = userProjRows.filter((p) => p.status === 'Completed').length;
    const prepCompletedRow = await db.get(
      'SELECT COUNT(*) AS cnt FROM internship_prep_items WHERE user_id = ? AND completed = ?',
      user.id,
      db.bool(true)
    );
    const totalPrepItems = getTotalChecklistItems();
    const prepPercent = Math.min(100, Math.round((Number(prepCompletedRow?.cnt || 0) / totalPrepItems) * 100));

    const readiness = computeReadiness(skills, userSkillMap, userEvidenceMap);
    const recs = buildNextSkillRecommendations(readiness, {
      weeklyHours: user.weekly_hours,
      academicYear: user.academic_year,
    });
    const nextAction = computeNextBestAction({
      user,
      role,
      readiness,
      completedProjectsCount: completedProjCount,
      prepPercent,
      projects,
    });
    const scoredProjects = scoreProjectsForUser(
      projects,
      userSkillMap,
      skills,
      userProjectsMap,
      userEvidenceMap,
      user.experience_level
    );

    const intent = classifyMentorIntent(question);
    const roleName = role?.role_name || 'your target role';
    const topSkill = recs.nextSkills[0];
    const bestProj = scoredProjects.find((p) => p.userStatus !== 'Completed') || scoredProjects[0];

    let answer = '';
    const reasoningFactors = [];
    const actions = [];

    if (intent === 'where_start') {
      answer = `You are targeting ${roleName} (${user.academic_year}, ${user.weekly_hours} hrs/week). ${
        !user.onboarding_completed
          ? 'Start by finishing the 2-minute Guided Onboarding so your pace and role are calibrated.'
          : topSkill
            ? `Start directly with "${topSkill.skillName}" (${topSkill.proficiencyLevel}, ${topSkill.importanceLevel}). It has zero unmet prerequisites and will build your core base in ~${topSkill.estimatedHours} hours.`
            : 'All role skills are assessed! Focus on shipping portfolio projects and internship checklists.'
      }`;
      reasoningFactors.push(
        `Active target role: ${roleName}`,
        `Assessed skills: ${readiness.counts.proficient + readiness.counts.familiar + readiness.counts.learning}/${readiness.counts.total}`,
        topSkill ? `Highest unlocked foundational skill: ${topSkill.skillName}` : 'All skills assessed'
      );
      actions.push({ label: nextAction.ctaLabel, path: nextAction.targetPath });
    } else if (intent === 'why_not_ready' || intent === 'internship_gaps') {
      const blockers = [];
      if (readiness.overallScore < 70) {
        blockers.push(`Evidence-adjusted readiness is ${readiness.overallScore}% (target >= 70%).`);
      }
      if (readiness.counts.unverifiedClaims > 0) {
        blockers.push(`${readiness.counts.unverifiedClaims} skill(s) are self-reported only (65% confidence cap) and need quiz/project verification.`);
      }
      if (completedProjCount < 2) {
        blockers.push(`Only ${completedProjCount} of 2 recommended portfolio projects completed.`);
      }
      if (prepPercent < 75) {
        blockers.push(`Internship readiness checklists (Resume/GitHub/DSA/Mock) are at ${prepPercent}%.`);
      }

      answer =
        blockers.length === 0
          ? `You already meet core readiness thresholds (${readiness.overallScore}% technical readiness, ${completedProjCount} completed projects, ${prepPercent}% prep). Keep applying consistently and practicing timed mock interviews.`
          : `Here are the specific database gaps keeping you below strong internship readiness for ${roleName}: ${blockers.join(' ')}`;

      reasoningFactors.push(...blockers);
      if (readiness.biggestGap) {
        reasoningFactors.push(`Single biggest skill gap: ${readiness.biggestGap.skillName} (${readiness.biggestGap.importanceLevel})`);
      }
      actions.push(
        { label: 'Review Skill Assessment', path: '/assessment' },
        { label: 'Open Internship Center', path: '/internship' }
      );
    } else if (intent === 'study_next') {
      const list = recs.nextSkills.slice(0, 3);
      answer =
        list.length > 0
          ? `Your top prerequisite-unlocked priorities are: ${list
              .map((s, i) => `${i + 1}) ${s.skillName} (${s.whyNow})`)
              .join(' ')}`
          : 'You have completed and verified every skill in this role! Move straight to capstone projects and mock interviews.';
      reasoningFactors.push(...list.map((s) => `${s.skillName}: ${s.importanceLevel}, status=${s.currentStatus}, tier=${s.validationTier}`));
      if (list[0]) actions.push({ label: `Open ${list[0].skillName} Lesson`, path: `/skills/${list[0].id}` });
    } else if (intent === 'score_explained') {
      answer = `${readiness.explanations.join(' ')} Top positive drivers right now: ${
        readiness.topDrivers.length > 0
          ? readiness.topDrivers.map((d) => `${d.skillName} (+${d.earnedPoints}/${d.maxPoints} pts, ${d.validationTier.replace('_', ' ')})`).join(', ')
          : 'none recorded yet'
      }.`;
      reasoningFactors.push(
        `Self-assessed coverage: ${readiness.selfAssessedScore}%`,
        `Evidence-adjusted score: ${readiness.overallScore}%`,
        `Evidence coverage: ${readiness.evidenceCoveragePercent}%`
      );
      actions.push({ label: 'Verify Skills in Learning Hub', path: '/library' });
    } else if (intent === 'which_project') {
      answer = bestProj
        ? `Recommended next build: "${bestProj.title}" (${bestProj.difficulty}, ${bestProj.matchPercentage}% weighted match · ${bestProj.readinessFitLabel}). ${bestProj.recommendationReason}`
        : 'Browse the Project Recommendation Engine to pick your next capstone build.';
      if (bestProj) {
        reasoningFactors.push(
          `Matched required skills: ${bestProj.requiredMatchedSkills.length}/${bestProj.requiredSkillIds.length}`,
          `Estimated time: ${bestProj.estimatedTime}`,
          `Fit label: ${bestProj.readinessFitLabel}`
        );
      }
      actions.push({ label: 'Open Project Engine', path: '/projects' });
    } else if (intent === 'timeline') {
      const weeks = recs.studyPlanSummary.estimatedWeeksToFullReadiness;
      answer = `At your configured pace of ${user.weekly_hours} hours/week, you have ~${readiness.remainingHours} effective study hours left in ${roleName} — approximately ${weeks} week(s) of consistent progress.`;
      reasoningFactors.push(
        `Weekly commitment: ${user.weekly_hours} hrs/week`,
        `Remaining weighted study hours: ${readiness.remainingHours} hrs`,
        recs.studyPlanSummary.academicYearTip
      );
      actions.push(
        { label: 'Adjust Weekly Planner', path: '/planner' },
        { label: 'View Roadmap Timeline', path: '/roadmap' }
      );
    } else {
      answer = `For your ${roleName} journey (${readiness.overallScore}% readiness): ${nextAction.title}. ${nextAction.whyItMatters}`;
      reasoningFactors.push(...(nextAction.reasoningFactors || []));
      actions.push({ label: nextAction.ctaLabel, path: nextAction.targetPath });
    }

    res.json({
      question,
      mode: 'deterministic-db-grounded',
      llmActive: false,
      answer,
      reasoningFactors,
      evidenceSummary: {
        roleName,
        overallScore: readiness.overallScore,
        selfAssessedScore: readiness.selfAssessedScore,
        evidenceCoveragePercent: readiness.evidenceCoveragePercent,
        completedProjectsCount: completedProjCount,
        prepPercent,
      },
      recommendedActions: actions,
      limitationsNotice:
        'Grounded purely in your stored CareerPath AI profile, skills, quiz results, projects, and checklists. If a question asks about external company salaries or unlogged personal notes, this deterministic mentor cannot inspect outside data.',
    });
  })
);

export default router;
