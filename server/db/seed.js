import crypto from 'node:crypto';
import { db, initSchema, hashPassword } from './sqlite.js';
import { CAREER_ROLES, SKILLS } from './seedRoles.js';
import { RESOURCES, PROJECTS } from './seedResourcesProjects.js';

export function seedDatabase() {
  initSchema();

  const insertRole = db.prepare(`
    INSERT INTO career_roles (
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
      career_opportunities = excluded.career_opportunities
  `);

  for (const r of CAREER_ROLES) {
    insertRole.run(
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

  const insertSkill = db.prepare(`
    INSERT INTO skills (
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
      sequence_order = excluded.sequence_order
  `);

  for (const sk of SKILLS) {
    insertSkill.run(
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

  const insertResource = db.prepare(`
    INSERT INTO resources (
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
      pricing = excluded.pricing
  `);

  for (const res of RESOURCES) {
    insertResource.run(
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

  const insertProject = db.prepare(`
    INSERT INTO projects (
      id, role_id, title, description, problem_statement, features, difficulty,
      estimated_time, technologies, skills_demonstrated, implementation_steps
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      role_id = excluded.role_id,
      title = excluded.title,
      description = excluded.description,
      problem_statement = excluded.problem_statement,
      features = excluded.features,
      difficulty = excluded.difficulty,
      estimated_time = excluded.estimated_time,
      technologies = excluded.technologies,
      skills_demonstrated = excluded.skills_demonstrated,
      implementation_steps = excluded.implementation_steps
  `);

  for (const proj of PROJECTS) {
    insertProject.run(
      proj.id,
      proj.roleId,
      proj.title,
      proj.description,
      proj.problemStatement,
      JSON.stringify(proj.features),
      proj.difficulty,
      proj.estimatedTime,
      JSON.stringify(proj.technologies),
      JSON.stringify(proj.skillsDemonstrated),
      JSON.stringify(proj.implementationSteps)
    );
  }

  seedSampleDemoUser();
}

function seedSampleDemoUser() {
  const demoId = '00000000-0000-4000-8000-000000000001';
  const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(demoId);
  if (existing) {
    db.prepare(`
      UPDATE users SET
        onboarding_completed = 1,
        experience_level = CASE WHEN experience_level = '' THEN 'Have built small projects' ELSE experience_level END,
        interests = CASE WHEN interests = '[]' THEN '["Web Development","Cloud Computing"]' ELSE interests END
      WHERE id = ?
    `).run(demoId);
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  db.prepare(`
    INSERT INTO users (
      id, name, email, password_hash, auth_provider, is_demo,
      college, academic_year, graduation_year, department, preferred_domain,
      experience_level, interests, career_goal, learning_mode, onboarding_completed,
      weekly_hours, active_role_id, streak_count, last_active_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    demoId,
    'Aarav Sharma (Sample Profile)',
    'demo@careerpath.ai',
    hashPassword('DemoStudent#2026'),
    'demo',
    1,
    'Sample Institute of Technology',
    '2nd Year',
    '2028',
    'Computer Science & Engineering',
    'Full Stack Web Development',
    'Have built small projects',
    JSON.stringify(['Web Development', 'Cloud Computing']),
    'Get my first internship',
    'guided',
    1,
    12,
    'fullstack-web-developer',
    4,
    today
  );

  // Realistic mid-progress sample skills with varied evidence tiers
  const sampleSkills = [
    ['fs-html', 'Proficient', 'project_demonstrated', 100, 1, 1],
    ['fs-css', 'Proficient', 'assessment_verified', 100, 1, 0],
    ['fs-js', 'Familiar', 'assessment_verified', 67, 1, 0],
    ['fs-ts', 'Currently Learning', 'self_reported', null, 0, 0],
    ['fs-react', 'Currently Learning', 'self_reported', null, 0, 0],
    ['fs-rwd', 'Familiar', 'self_reported', null, 0, 0],
    ['fs-node', 'Currently Learning', 'self_reported', null, 0, 0],
    ['fs-express', 'Not Started', 'self_reported', null, 0, 0],
    ['fs-rest', 'Currently Learning', 'self_reported', null, 0, 0],
    ['fs-auth', 'Not Started', 'self_reported', null, 0, 0],
    ['fs-dbint', 'Not Started', 'self_reported', null, 0, 0],
    ['fs-sql', 'Familiar', 'assessment_verified', 100, 1, 0],
    ['fs-pg', 'Not Started', 'self_reported', null, 0, 0],
    ['fs-git', 'Proficient', 'project_demonstrated', 100, 1, 1],
    ['fs-github', 'Familiar', 'self_reported', null, 0, 0],
    ['fs-vscode', 'Proficient', 'self_reported', null, 0, 0],
    ['fs-debug', 'Familiar', 'self_reported', null, 0, 0],
    ['fs-dsa', 'Currently Learning', 'self_reported', null, 0, 0],
    ['fs-oop', 'Familiar', 'self_reported', null, 0, 0],
    ['fs-ps', 'Familiar', 'self_reported', null, 0, 0],
  ];

  const insertUserSkill = db.prepare(`
    INSERT INTO user_skills (id, user_id, skill_id, status, validation_tier, quiz_score, practical_done, mini_project_done)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const [skillId, status, tier, qScore, pDone, mDone] of sampleSkills) {
    insertUserSkill.run(crypto.randomUUID(), demoId, skillId, status, tier, qScore, pDone, mDone);
  }

  // Sample weekly planner schedule
  const plannerSeed = [
    ['Monday', 'JavaScript Promises & Async/Await review', 'JavaScript', 60, 1, 'study'],
    ['Tuesday', 'React components & useState practice', 'React', 60, 0, 'study'],
    ['Wednesday', 'Node.js & Express REST endpoint drill', 'Node.js', 60, 0, 'practice'],
    ['Thursday', 'Build RSVP form validation for Campus Portal', 'React', 90, 0, 'project'],
    ['Friday', 'Solve 3 array & hashing DSA exercises', 'Data Structures and Algorithms', 45, 0, 'practice'],
    ['Saturday', 'Complete Campus Event Portal card grid', 'Responsive Design', 90, 0, 'project'],
    ['Sunday', 'Weekly quiz verification & skill review', 'JavaScript', 30, 0, 'review'],
  ];
  const insertPlanner = db.prepare(`
    INSERT INTO weekly_planner_tasks (id, user_id, day_of_week, title, skill_name, duration_minutes, completed, task_type, sequence_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  plannerSeed.forEach(([day, title, skillName, mins, done, type], idx) => {
    insertPlanner.run(crypto.randomUUID(), demoId, day, title, skillName, mins, done, type, idx + 1);
  });

  // Sample project tracking
  db.prepare(`
    INSERT INTO user_projects (id, user_id, project_id, status, repo_url) VALUES (?, ?, ?, ?, ?)
  `).run(crypto.randomUUID(), demoId, 'proj-fs-1', 'In Progress', '');

  // Sample weekly activity for the last 7 days
  const insertActivity = db.prepare(`
    INSERT INTO user_activity (id, user_id, activity_date, action_type, summary, minutes_logged)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const sampleActivity = [
    [6, 'skill_update', 'Practiced JavaScript async/await patterns', 45],
    [5, 'skill_update', 'Completed SQLBolt joins exercises', 60],
    [4, 'milestone_progress', 'Reviewed React component props & state', 50],
    [3, 'skill_update', 'Built responsive Flexbox navbar layout', 40],
    [2, 'project_update', 'Started Campus Event & Club RSVP Portal', 75],
    [1, 'skill_update', 'Solved 3 array hashing DSA exercises', 55],
    [0, 'assessment', 'Updated TypeScript & Node.js skill assessment', 35],
  ];

  for (const [daysAgo, actionType, summary, mins] of sampleActivity) {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    insertActivity.run(crypto.randomUUID(), demoId, d.toISOString().slice(0, 10), actionType, summary, mins);
  }

  // Sample internship prep items
  const prepItems = [
    ['resume', 'resume_1page', 1],
    ['resume', 'resume_edu_cgpa', 1],
    ['github', 'gh_profile_readme', 1],
    ['github', 'gh_pinned_repos', 1],
    ['dsa', 'dsa_arrays_strings', 1],
    ['dsa', 'dsa_hashing', 1],
    ['cs', 'cs_oop', 1],
  ];
  const insertPrep = db.prepare(`
    INSERT INTO internship_prep_items (id, user_id, section, item_key, completed) VALUES (?, ?, ?, ?, ?)
  `);
  for (const [sec, key, done] of prepItems) {
    insertPrep.run(crypto.randomUUID(), demoId, sec, key, done);
  }
}
