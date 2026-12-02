import crypto from 'node:crypto';
import { db, initDatabaseSchema, hashPassword } from './adapter.js';
import { CAREER_ROLES, SKILLS } from './seedRoles.js';
import { RESOURCES, PROJECTS } from './seedResourcesProjects.js';
import { CODING_PROBLEMS, DEBUGGING_PROBLEMS } from './seedArenaData.js';

export const DEMO_PERSONAS = {
  beginner: {
    id: '00000000-0000-4000-8000-000000000011',
    persona: 'beginner',
    name: 'Diya Verma (Beginner Demo)',
    email: 'demo-beginner@careerpath.ai',
    college: 'Sample Institute of Technology',
    academicYear: '1st Year',
    graduationYear: '2029',
    department: 'Computer Science',
    preferredDomain: 'Frontend Development',
    experienceLevel: 'Complete beginner',
    interests: ['Web Development', 'UI/UX Design'],
    careerGoal: 'Explore different technology domains',
    learningMode: 'guided',
    weeklyHours: 8,
    activeRoleId: 'frontend-developer',
    streakCount: 1,
    skills: [],
    projects: [],
    planner: [
      ['Monday', 'Semantic HTML5 structure & headings practice', 'Semantic HTML5', 45, 0, 'planned', 'study'],
      ['Tuesday', 'Accessible HTML forms lab', 'Semantic HTML5', 45, 0, 'planned', 'practice'],
      ['Wednesday', 'CSS Box Model & spacing basics', 'Modern CSS & Layouts', 45, 0, 'planned', 'study'],
      ['Thursday', 'Flexbox navbar layout exercise', 'Modern CSS & Layouts', 45, 0, 'planned', 'practice'],
      ['Friday', 'Git setup & first commit workflow', 'Git & GitHub', 40, 0, 'planned', 'practice'],
      ['Saturday', 'Build personal bio page with semantic HTML & CSS', 'Semantic HTML5', 60, 0, 'planned', 'project'],
      ['Sunday', 'HTML knowledge check & review notes', 'Semantic HTML5', 30, 0, 'planned', 'review'],
    ],
    activity: [[0, 'onboarding_complete', 'Completed guided onboarding as Beginner Explorer', 15]],
    prep: [],
  },
  intermediate: {
    id: '00000000-0000-4000-8000-000000000001',
    persona: 'intermediate',
    name: 'Aarav Sharma (Intermediate Demo)',
    email: 'demo@careerpath.ai',
    college: 'Sample Institute of Technology',
    academicYear: '2nd Year',
    graduationYear: '2028',
    department: 'Computer Science & Engineering',
    preferredDomain: 'Full Stack Web Development',
    experienceLevel: 'Have built small projects',
    interests: ['Web Development', 'Cloud Computing'],
    careerGoal: 'Get my first internship',
    learningMode: 'guided',
    weeklyHours: 12,
    activeRoleId: 'fullstack-web-developer',
    streakCount: 4,
    skills: [
      ['fs-html', 'Proficient', 'project_demonstrated', 100, true, true],
      ['fs-css', 'Proficient', 'assessment_verified', 100, true, false],
      ['fs-js', 'Familiar', 'assessment_verified', 67, true, false],
      ['fs-ts', 'Currently Learning', 'self_reported', null, false, false],
      ['fs-react', 'Currently Learning', 'self_reported', null, false, false],
      ['fs-rwd', 'Familiar', 'self_reported', null, false, false],
      ['fs-node', 'Currently Learning', 'self_reported', null, false, false],
      ['fs-express', 'Not Started', 'self_reported', null, false, false],
      ['fs-rest', 'Currently Learning', 'self_reported', null, false, false],
      ['fs-auth', 'Not Started', 'self_reported', null, false, false],
      ['fs-dbint', 'Not Started', 'self_reported', null, false, false],
      ['fs-sql', 'Familiar', 'assessment_verified', 100, true, false],
      ['fs-pg', 'Not Started', 'self_reported', null, false, false],
      ['fs-git', 'Proficient', 'project_demonstrated', 100, true, true],
      ['fs-github', 'Familiar', 'self_reported', null, false, false],
      ['fs-vscode', 'Proficient', 'self_reported', null, false, false],
      ['fs-debug', 'Familiar', 'self_reported', null, false, false],
      ['fs-dsa', 'Currently Learning', 'self_reported', null, false, false],
      ['fs-oop', 'Familiar', 'self_reported', null, false, false],
      ['fs-ps', 'Familiar', 'self_reported', null, false, false],
    ],
    projects: [['proj-fs-1', 'In Progress', 'https://github.com/sample/campus-events']],
    planner: [
      ['Monday', 'JavaScript Promises & Async/Await review', 'JavaScript', 60, 1, 'completed', 'study'],
      ['Tuesday', 'React components & useState practice', 'React', 60, 0, 'planned', 'study'],
      ['Wednesday', 'Node.js & Express REST endpoint drill', 'Node.js', 60, 0, 'planned', 'practice'],
      ['Thursday', 'Build RSVP form validation for Campus Portal', 'React', 90, 0, 'planned', 'project'],
      ['Friday', 'Solve 3 array & hashing DSA exercises', 'Data Structures and Algorithms', 45, 0, 'planned', 'practice'],
      ['Saturday', 'Complete Campus Event Portal card grid', 'Responsive Design', 90, 0, 'planned', 'project'],
      ['Sunday', 'Weekly quiz verification & skill review', 'JavaScript', 30, 0, 'planned', 'review'],
    ],
    activity: [
      [6, 'skill_update', 'Practiced JavaScript async/await patterns', 45],
      [5, 'skill_update', 'Completed SQLBolt joins exercises', 60],
      [4, 'milestone_progress', 'Reviewed React component props & state', 50],
      [3, 'skill_update', 'Built responsive Flexbox navbar layout', 40],
      [2, 'project_update', 'Started Campus Event & Club RSVP Portal', 75],
      [1, 'skill_update', 'Solved 3 array hashing DSA exercises', 55],
      [0, 'assessment', 'Updated TypeScript & Node.js skill assessment', 35],
    ],
    prep: [
      ['resume', 'resume_1page', true],
      ['resume', 'resume_edu_cgpa', true],
      ['github', 'gh_profile_readme', true],
      ['github', 'gh_pinned_repos', true],
      ['dsa', 'dsa_arrays_strings', true],
      ['dsa', 'dsa_hashing', true],
      ['cs', 'cs_oop', true],
    ],
  },
  advanced: {
    id: '00000000-0000-4000-8000-000000000012',
    persona: 'advanced',
    name: 'Rohan Kulkarni (Advanced Demo)',
    email: 'demo-advanced@careerpath.ai',
    college: 'National Institute of Engineering',
    academicYear: '3rd Year',
    graduationYear: '2027',
    department: 'Computer Science & Engineering',
    preferredDomain: 'Full Stack Web Development',
    experienceLevel: 'Already have development experience',
    interests: ['Web Development', 'Cloud Computing', 'DevOps'],
    careerGoal: 'Prepare for campus placements',
    learningMode: 'advanced',
    weeklyHours: 16,
    activeRoleId: 'fullstack-web-developer',
    streakCount: 9,
    skills: [
      ['fs-html', 'Proficient', 'project_demonstrated', 100, true, true],
      ['fs-css', 'Proficient', 'project_demonstrated', 100, true, true],
      ['fs-js', 'Proficient', 'project_demonstrated', 100, true, true],
      ['fs-ts', 'Proficient', 'assessment_verified', 100, true, false],
      ['fs-react', 'Proficient', 'project_demonstrated', 100, true, true],
      ['fs-rwd', 'Proficient', 'assessment_verified', 100, true, false],
      ['fs-node', 'Proficient', 'project_demonstrated', 100, true, true],
      ['fs-express', 'Proficient', 'project_demonstrated', 100, true, true],
      ['fs-rest', 'Proficient', 'assessment_verified', 100, true, false],
      ['fs-auth', 'Proficient', 'project_demonstrated', 100, true, true],
      ['fs-dbint', 'Proficient', 'assessment_verified', 100, true, false],
      ['fs-sql', 'Proficient', 'assessment_verified', 100, true, false],
      ['fs-pg', 'Familiar', 'assessment_verified', 80, true, false],
      ['fs-git', 'Proficient', 'project_demonstrated', 100, true, true],
      ['fs-github', 'Proficient', 'assessment_verified', 100, true, false],
      ['fs-vscode', 'Proficient', 'self_reported', null, false, false],
      ['fs-deploy', 'Proficient', 'project_demonstrated', 100, true, true],
      ['fs-debug', 'Proficient', 'assessment_verified', 100, true, false],
      ['fs-dsa', 'Familiar', 'assessment_verified', 80, true, false],
      ['fs-oop', 'Proficient', 'assessment_verified', 100, true, false],
    ],
    projects: [
      ['proj-fs-1', 'Completed', 'https://github.com/sample/campus-event-portal'],
      ['proj-fs-2', 'Completed', 'https://github.com/sample/internship-tracker-api'],
    ],
    planner: [
      ['Monday', 'PostgreSQL query plan indexing optimization', 'PostgreSQL', 60, 1, 'completed', 'study'],
      ['Tuesday', 'Trees, BFS & DFS mock timed drill', 'Data Structures and Algorithms', 75, 1, 'completed', 'practice'],
      ['Wednesday', 'Refactor Kanban tracker API pagination', 'REST APIs', 90, 0, 'planned', 'project'],
      ['Thursday', 'STAR behavioral story rehearsal', 'Problem Solving', 45, 0, 'planned', 'review'],
      ['Friday', 'System design pitch for internship interviews', 'Authentication', 60, 0, 'planned', 'review'],
      ['Saturday', 'Timed 45-minute peer coding mock interview', 'Data Structures and Algorithms', 90, 0, 'planned', 'practice'],
      ['Sunday', 'Application outreach & resume bullet audit', 'Deployment', 45, 0, 'planned', 'review'],
    ],
    activity: [
      [6, 'project_update', 'Deployed Internship Kanban API to cloud staging', 90],
      [5, 'skill_quiz', 'Passed PostgreSQL & Authentication verification quizzes', 50],
      [4, 'internship_prep', 'Completed ATS Resume & GitHub README audit', 45],
      [3, 'planner_task', 'Solved Trees & Graph traversal interview set', 75],
      [2, 'skill_evidence', 'Verified Authentication mini-project evidence', 60],
      [1, 'internship_prep', 'Practiced 2-minute architecture pitch', 40],
      [0, 'planner_task', 'Reviewed SQL indexing & query plans', 55],
    ],
    prep: [
      ['resume', 'resume_1page', true],
      ['resume', 'resume_edu_cgpa', true],
      ['resume', 'resume_action_verbs', true],
      ['resume', 'resume_links', true],
      ['resume', 'resume_skills_grouped', true],
      ['github', 'gh_profile_readme', true],
      ['github', 'gh_pinned_repos', true],
      ['github', 'gh_repo_readmes', true],
      ['github', 'gh_commit_hygiene', true],
      ['dsa', 'dsa_arrays_strings', true],
      ['dsa', 'dsa_hashing', true],
      ['dsa', 'dsa_stacks_queues', true],
      ['dsa', 'dsa_trees_graphs', true],
      ['cs', 'cs_oop', true],
      ['cs', 'cs_dbms', true],
      ['cs', 'cs_os', true],
      ['cs', 'cs_cn', true],
      ['interview', 'int_project_pitch', true],
      ['interview', 'int_tradeoffs', true],
      ['mock', 'mock_peer_coding', true],
      ['applications', 'app_tracker', true],
      ['applications', 'app_linkedin', true],
    ],
  },
};

export async function seedDemoPersona(personaKey = 'intermediate', { reset = false } = {}) {
  const cfg = DEMO_PERSONAS[personaKey] || DEMO_PERSONAS.intermediate;
  const existing = await db.get('SELECT id FROM users WHERE id = ?', cfg.id);

  if (existing && !reset) {
    return await db.get('SELECT * FROM users WHERE id = ?', cfg.id);
  }

  const today = new Date().toISOString().slice(0, 10);

  await db.transaction(async (tx) => {
    if (existing && reset) {
      await tx.run('DELETE FROM user_skills WHERE user_id = ?', cfg.id);
      await tx.run('DELETE FROM skill_quiz_attempts WHERE user_id = ?', cfg.id);
      await tx.run('DELETE FROM user_skill_bookmarks WHERE user_id = ?', cfg.id);
      await tx.run('DELETE FROM roadmaps WHERE user_id = ?', cfg.id);
      await tx.run('DELETE FROM user_projects WHERE user_id = ?', cfg.id);
      await tx.run('DELETE FROM user_resource_bookmarks WHERE user_id = ?', cfg.id);
      await tx.run('DELETE FROM internship_prep_items WHERE user_id = ?', cfg.id);
      await tx.run('DELETE FROM user_activity WHERE user_id = ?', cfg.id);
      await tx.run('DELETE FROM weekly_planner_tasks WHERE user_id = ?', cfg.id);
      await tx.run('DELETE FROM user_action_feedback WHERE user_id = ?', cfg.id);
      await tx.run('DELETE FROM user_daily_activity_rollup WHERE user_id = ?', cfg.id);
      await tx.run('DELETE FROM xp_ledger WHERE user_id = ?', cfg.id);
      await tx.run('DELETE FROM user_achievements WHERE user_id = ?', cfg.id);
      await tx.run('DELETE FROM daily_missions WHERE user_id = ?', cfg.id);
      await tx.run('DELETE FROM coding_submissions WHERE user_id = ?', cfg.id);
      await tx.run('DELETE FROM debugging_submissions WHERE user_id = ?', cfg.id);
      await tx.run('DELETE FROM revision_items WHERE user_id = ?', cfg.id);
      await tx.run('DELETE FROM jd_analyses WHERE user_id = ?', cfg.id);
      await tx.run('DELETE FROM project_reviews WHERE user_id = ?', cfg.id);
      await tx.run('DELETE FROM mock_interview_sessions WHERE user_id = ?', cfg.id);
      await tx.run(
        `UPDATE users SET
          name = ?, college = ?, academic_year = ?, graduation_year = ?, department = ?,
          preferred_domain = ?, experience_level = ?, interests = ?, career_goal = ?,
          learning_mode = ?, onboarding_completed = ?, weekly_hours = ?, active_role_id = ?,
          streak_count = ?, longest_streak = ?, streak_freezes = 1, xp_total = ?, level = ?,
          last_active_date = ?, demo_persona = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        cfg.name,
        cfg.college,
        cfg.academicYear,
        cfg.graduationYear,
        cfg.department,
        cfg.preferredDomain,
        cfg.experienceLevel,
        JSON.stringify(cfg.interests),
        cfg.careerGoal,
        cfg.learningMode,
        tx.bool(true),
        cfg.weeklyHours,
        cfg.activeRoleId,
        cfg.streakCount,
        cfg.streakCount,
        cfg.persona === 'advanced' ? 680 : cfg.persona === 'intermediate' ? 240 : 40,
        cfg.persona === 'advanced' ? 4 : cfg.persona === 'intermediate' ? 2 : 1,
        today,
        cfg.persona,
        cfg.id
      );
    } else {
      await tx.run(
        `INSERT INTO users (
          id, name, email, password_hash, auth_provider, is_demo, demo_persona,
          college, academic_year, graduation_year, department, preferred_domain,
          experience_level, interests, career_goal, learning_mode, onboarding_completed,
          weekly_hours, active_role_id, streak_count, longest_streak, streak_freezes, xp_total, level, last_active_date
        ) VALUES (?, ?, ?, ?, 'demo', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
        cfg.id,
        cfg.name,
        cfg.email,
        hashPassword('DemoStudent#2026'),
        tx.bool(true),
        cfg.persona,
        cfg.college,
        cfg.academicYear,
        cfg.graduationYear,
        cfg.department,
        cfg.preferredDomain,
        cfg.experienceLevel,
        JSON.stringify(cfg.interests),
        cfg.careerGoal,
        cfg.learningMode,
        tx.bool(true),
        cfg.weeklyHours,
        cfg.activeRoleId,
        cfg.streakCount,
        cfg.streakCount,
        cfg.persona === 'advanced' ? 680 : cfg.persona === 'intermediate' ? 240 : 40,
        cfg.persona === 'advanced' ? 4 : cfg.persona === 'intermediate' ? 2 : 1,
        today
      );
    }

    for (const [skillId, status, tier, qScore, pDone, mDone] of cfg.skills) {
      await tx.run(
        `INSERT INTO user_skills (id, user_id, skill_id, status, validation_tier, quiz_score, practical_done, mini_project_done)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        crypto.randomUUID(),
        cfg.id,
        skillId,
        status,
        tier,
        qScore,
        tx.bool(pDone),
        tx.bool(mDone)
      );
      if (qScore !== null) {
        await tx.run(
          `INSERT INTO skill_quiz_attempts (id, user_id, skill_id, score_percent, correct_count, total_questions, passed, question_ids)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          crypto.randomUUID(),
          cfg.id,
          skillId,
          qScore,
          qScore >= 67 ? 3 : 1,
          3,
          tx.bool(qScore >= 67),
          JSON.stringify(['seeded-q1', 'seeded-q2', 'seeded-q3'])
        );
      }
    }

    for (let idx = 0; idx < cfg.planner.length; idx++) {
      const [day, title, skillName, mins, done, status, type] = cfg.planner[idx];
      await tx.run(
        `INSERT INTO weekly_planner_tasks (
          id, user_id, day_of_week, title, skill_name, duration_minutes, actual_minutes, completed, status, task_type, sequence_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        crypto.randomUUID(),
        cfg.id,
        day,
        title,
        skillName,
        mins,
        done ? mins : 0,
        tx.bool(done),
        status,
        type,
        idx + 1
      );
    }

    for (const [projId, status, repoUrl] of cfg.projects) {
      await tx.run(
        `INSERT INTO user_projects (id, user_id, project_id, status, repo_url, readme_verified)
         VALUES (?, ?, ?, ?, ?, ?)`,
        crypto.randomUUID(),
        cfg.id,
        projId,
        status,
        repoUrl,
        tx.bool(status === 'Completed')
      );
    }

    for (const [daysAgo, actionType, summary, mins] of cfg.activity) {
      const d = new Date();
      d.setDate(d.getDate() - daysAgo);
      const iso = d.toISOString().slice(0, 10);
      await tx.run(
        `INSERT INTO user_activity (id, user_id, activity_date, action_type, summary, minutes_logged)
         VALUES (?, ?, ?, ?, ?, ?)`,
        crypto.randomUUID(),
        cfg.id,
        iso,
        actionType,
        summary,
        mins
      );
      await tx.run(
        `INSERT INTO user_daily_activity_rollup (id, user_id, activity_date, meaningful_minutes, actions_count, qualifies_for_streak)
         VALUES (?, ?, ?, ?, 1, ?)
         ON CONFLICT(user_id, activity_date) DO UPDATE SET
           meaningful_minutes = user_daily_activity_rollup.meaningful_minutes + excluded.meaningful_minutes`,
        crypto.randomUUID(),
        cfg.id,
        iso,
        mins,
        tx.bool(true)
      );
    }

    for (const [sec, key, done] of cfg.prep) {
      await tx.run(
        `INSERT INTO internship_prep_items (id, user_id, section, item_key, completed)
         VALUES (?, ?, ?, ?, ?)`,
        crypto.randomUUID(),
        cfg.id,
        sec,
        key,
        tx.bool(done)
      );
    }
  });

  return await db.get('SELECT * FROM users WHERE id = ?', cfg.id);
}

export async function seedDatabase() {
  await initDatabaseSchema();

  await db.transaction(async (tx) => {
    for (const r of CAREER_ROLES) {
      await tx.run(
        `INSERT INTO career_roles (
          id, role_name, category, description, difficulty, estimated_duration,
          estimated_hours, internship_responsibilities, suggested_beginner_projects, career_opportunities
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          role_name = excluded.role_name,
          category = excluded.category,
          description = excluded.description,
          difficulty = excluded.difficulty,
          estimated_duration = excluded.estimated_duration,
          estimated_hours = excluded.estimated_hours,
          internship_responsibilities = excluded.internship_responsibilities,
          suggested_beginner_projects = excluded.suggested_beginner_projects,
          career_opportunities = excluded.career_opportunities`,
        r.id,
        r.roleName,
        r.category,
        r.description,
        r.difficulty,
        r.estimatedDuration,
        r.estimatedHours,
        JSON.stringify(r.internshipResponsibilities),
        JSON.stringify(r.suggestedBeginnerProjects),
        JSON.stringify(r.careerOpportunities)
      );
    }

    for (const sk of SKILLS) {
      await tx.run(
        `INSERT INTO skills (
          id, role_id, skill_name, category, description, importance_level,
          importance_weight, proficiency_level, estimated_hours, resource_url, resource_label, sequence_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          role_id = excluded.role_id,
          skill_name = excluded.skill_name,
          category = excluded.category,
          description = excluded.description,
          importance_level = excluded.importance_level,
          importance_weight = excluded.importance_weight,
          proficiency_level = excluded.proficiency_level,
          estimated_hours = excluded.estimated_hours,
          resource_url = excluded.resource_url,
          resource_label = excluded.resource_label,
          sequence_order = excluded.sequence_order`,
        sk.id,
        sk.roleId,
        sk.skillName,
        sk.category,
        sk.description,
        sk.importanceLevel,
        sk.importanceWeight,
        sk.proficiencyLevel,
        sk.estimatedHours,
        sk.resourceUrl,
        sk.resourceLabel,
        sk.sequenceOrder
      );
    }

    for (const res of RESOURCES) {
      await tx.run(
        `INSERT INTO resources (
          id, skill_id, skill_tag, role_id, title, description, url, platform, category, difficulty, pricing
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          skill_id = excluded.skill_id,
          skill_tag = excluded.skill_tag,
          role_id = excluded.role_id,
          title = excluded.title,
          description = excluded.description,
          url = excluded.url,
          platform = excluded.platform,
          category = excluded.category,
          difficulty = excluded.difficulty,
          pricing = excluded.pricing`,
        res.id,
        res.skillId,
        res.skillTag,
        res.roleId,
        res.title,
        res.description,
        res.url,
        res.platform,
        res.category,
        res.difficulty,
        res.pricing
      );
    }

    for (const proj of PROJECTS) {
      await tx.run(
        `INSERT INTO projects (
          id, role_id, title, description, problem_statement, features, difficulty,
          estimated_time, technologies, required_skill_ids, optional_skill_ids, skills_demonstrated, implementation_steps
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          role_id = excluded.role_id,
          title = excluded.title,
          description = excluded.description,
          problem_statement = excluded.problem_statement,
          features = excluded.features,
          difficulty = excluded.difficulty,
          estimated_time = excluded.estimated_time,
          technologies = excluded.technologies,
          required_skill_ids = excluded.required_skill_ids,
          optional_skill_ids = excluded.optional_skill_ids,
          skills_demonstrated = excluded.skills_demonstrated,
          implementation_steps = excluded.implementation_steps`,
        proj.id,
        proj.roleId,
        proj.title,
        proj.description,
        proj.problemStatement,
        JSON.stringify(proj.features),
        proj.difficulty,
        proj.estimatedTime,
        JSON.stringify(proj.technologies),
        JSON.stringify(proj.requiredSkillIds || []),
        JSON.stringify(proj.optionalSkillIds || []),
        JSON.stringify(proj.skillsDemonstrated),
        JSON.stringify(proj.implementationSteps)
      );
    }

    for (const cp of CODING_PROBLEMS) {
      await tx.run(
        `INSERT INTO coding_problems (
          id, role_id, category, difficulty, title, statement, examples, constraints,
          starter_code, visible_tests, hidden_tests, hints, expected_output, editorial, related_skill_ids, milestone_key
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          role_id = excluded.role_id,
          category = excluded.category,
          difficulty = excluded.difficulty,
          title = excluded.title,
          statement = excluded.statement,
          examples = excluded.examples,
          constraints = excluded.constraints,
          starter_code = excluded.starter_code,
          visible_tests = excluded.visible_tests,
          hidden_tests = excluded.hidden_tests,
          hints = excluded.hints,
          expected_output = excluded.expected_output,
          editorial = excluded.editorial,
          related_skill_ids = excluded.related_skill_ids,
          milestone_key = excluded.milestone_key`,
        cp.id,
        cp.roleId,
        cp.category,
        cp.difficulty,
        cp.title,
        cp.statement,
        JSON.stringify(cp.examples),
        JSON.stringify(cp.constraints),
        JSON.stringify(cp.starterCode),
        JSON.stringify(cp.visibleTests),
        JSON.stringify(cp.hiddenTests),
        JSON.stringify(cp.hints),
        cp.expectedOutput,
        cp.editorial,
        JSON.stringify(cp.relatedSkillIds),
        cp.milestoneKey
      );
    }

    for (const dp of DEBUGGING_PROBLEMS) {
      await tx.run(
        `INSERT INTO debugging_problems (
          id, role_id, language, difficulty, title, buggy_code, broken_behavior, hints,
          cause_keywords, expected_fix_patterns, reference_explanation, reference_patch, related_skill_ids
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          role_id = excluded.role_id,
          language = excluded.language,
          difficulty = excluded.difficulty,
          title = excluded.title,
          buggy_code = excluded.buggy_code,
          broken_behavior = excluded.broken_behavior,
          hints = excluded.hints,
          cause_keywords = excluded.cause_keywords,
          expected_fix_patterns = excluded.expected_fix_patterns,
          reference_explanation = excluded.reference_explanation,
          reference_patch = excluded.reference_patch,
          related_skill_ids = excluded.related_skill_ids`,
        dp.id,
        dp.roleId,
        dp.language,
        dp.difficulty,
        dp.title,
        dp.buggyCode,
        dp.brokenBehavior,
        JSON.stringify(dp.hints),
        JSON.stringify(dp.causeKeywords),
        JSON.stringify(dp.expectedFixPatterns),
        dp.referenceExplanation,
        dp.referencePatch,
        JSON.stringify(dp.relatedSkillIds)
      );
    }
  });

  await seedDemoPersona('beginner', { reset: false });
  await seedDemoPersona('intermediate', { reset: false });
  await seedDemoPersona('advanced', { reset: false });
}
