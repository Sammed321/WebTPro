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
  if (existing) return;

  const today = new Date().toISOString().slice(0, 10);
  db.prepare(`
    INSERT INTO users (
      id, name, email, password_hash, auth_provider, is_demo,
      college, academic_year, department, preferred_domain,
      weekly_hours, active_role_id, streak_count, last_active_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    demoId,
    'Aarav Sharma (Sample Profile)',
    'demo@careerpath.ai',
    hashPassword('DemoStudent#2026'),
    'demo',
    1,
    'Sample Institute of Technology',
    '2nd Year',
    'Computer Science & Engineering',
    'Full Stack Web Development',
    12,
    'fullstack-web-developer',
    4,
    today
  );

  // Realistic mid-progress sample skills for Full Stack Web Developer
  const sampleSkills = [
    ['fs-html', 'Proficient'],
    ['fs-css', 'Proficient'],
    ['fs-js', 'Familiar'],
    ['fs-ts', 'Currently Learning'],
    ['fs-react', 'Currently Learning'],
    ['fs-rwd', 'Familiar'],
    ['fs-node', 'Currently Learning'],
    ['fs-express', 'Not Started'],
    ['fs-rest', 'Currently Learning'],
    ['fs-auth', 'Not Started'],
    ['fs-dbint', 'Not Started'],
    ['fs-sql', 'Familiar'],
    ['fs-pg', 'Not Started'],
    ['fs-git', 'Proficient'],
    ['fs-github', 'Familiar'],
    ['fs-vscode', 'Proficient'],
    ['fs-debug', 'Familiar'],
    ['fs-dsa', 'Currently Learning'],
    ['fs-oop', 'Familiar'],
    ['fs-ps', 'Familiar'],
  ];

  const insertUserSkill = db.prepare(`
    INSERT INTO user_skills (id, user_id, skill_id, status) VALUES (?, ?, ?, ?)
  `);
  for (const [skillId, status] of sampleSkills) {
    insertUserSkill.run(crypto.randomUUID(), demoId, skillId, status);
  }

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
