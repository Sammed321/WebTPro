export type SkillStatus = 'Not Started' | 'Currently Learning' | 'Familiar' | 'Proficient';
export type ImportanceLevel = 'Essential' | 'Important' | 'Optional';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type RoleDifficulty = 'Beginner-Friendly' | 'Intermediate' | 'Advanced';
export type AcademicYear = '1st Year' | '2nd Year' | '3rd Year' | '4th Year';

export interface User {
  id: string;
  name: string;
  email: string;
  authProvider: string;
  isDemo: boolean;
  college: string;
  academicYear: AcademicYear;
  department: string;
  preferredDomain: string;
  weeklyHours: number;
  activeRoleId: string;
  streakCount: number;
  lastActiveDate?: string;
  createdAt?: string;
}

export interface RoleSkillSummary {
  id: string;
  skillName: string;
  category: string;
  importanceLevel: ImportanceLevel;
  importanceWeight: number;
  proficiencyLevel: DifficultyLevel;
}

export interface CareerRole {
  id: string;
  roleName: string;
  category: string;
  description: string;
  difficulty: RoleDifficulty;
  estimatedDuration: string;
  estimatedHours: number;
  internshipResponsibilities: string[];
  suggestedBeginnerProjects: string[];
  careerOpportunities: string[];
  skillCount: number;
  requiredSkills: RoleSkillSummary[];
}

export interface AssessedSkill {
  id: string;
  roleId: string;
  skillName: string;
  category: string;
  description: string;
  importanceLevel: ImportanceLevel;
  importanceWeight: number;
  proficiencyLevel: DifficultyLevel;
  estimatedHours: number;
  resourceUrl: string;
  resourceLabel: string;
  sequenceOrder: number;
  status: SkillStatus;
  proficiencyPercent: number;
}

export interface CategoryProgress {
  category: string;
  score: number;
  totalSkills: number;
  proficientSkills: number;
}

export interface ReadinessResult {
  overallScore: number;
  readinessLevel: string;
  disclaimer: string;
  formulaBreakdown: {
    weightedEarned: number;
    totalWeight: number;
  };
  counts: {
    total: number;
    proficient: number;
    familiar: number;
    learning: number;
    notStarted: number;
    remaining: number;
  };
  remainingHours: number;
  categories: CategoryProgress[];
  strongestCategory: CategoryProgress | null;
  weakestCategory: CategoryProgress | null;
  criticalMissingSkills: Array<{
    id: string;
    skillName: string;
    category: string;
    status: SkillStatus;
    importanceLevel: ImportanceLevel;
    importanceWeight: number;
    proficiencyLevel: DifficultyLevel;
    estimatedHours: number;
    resourceUrl: string;
    resourceLabel: string;
  }>;
  skills: AssessedSkill[];
}

export interface SkillRecommendation {
  id: string;
  skillName: string;
  category: string;
  importanceLevel: ImportanceLevel;
  proficiencyLevel: DifficultyLevel;
  currentStatus: SkillStatus;
  estimatedHours: number;
  estimatedDuration: string;
  resourceUrl: string;
  resourceLabel: string;
  whyImportant: string;
  whyNow: string;
}

export interface RecommendationBundle {
  engineLabel: string;
  nextSkills: SkillRecommendation[];
  studyPlanSummary: {
    weeklyHours: number;
    remainingHours: number;
    estimatedWeeksToFullReadiness: number;
    academicYearTip: string;
  };
}

export interface MilestoneChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface RoadmapMilestone {
  id: string;
  milestoneKey: string;
  phase: string;
  title: string;
  description: string;
  duration: string;
  estimatedHours: number;
  status: 'pending' | 'in_progress' | 'completed';
  checklist: MilestoneChecklistItem[];
  skillsCovered: Array<{
    id: string;
    skillName: string;
    status: string;
    resourceUrl: string;
  }>;
  objectives: string[];
  assignments: string[];
  resources: Array<{ label: string; url: string }>;
  sequence: number;
  unlocked: boolean;
  lockReason: string | null;
}

export interface PersonalizedRoadmap {
  roadmapId: string;
  roleId: string;
  roleName: string;
  weeklyHours: number;
  completionPercentage: number;
  completedMilestones: number;
  totalMilestones: number;
  remainingHours: number;
  estimatedWeeksRemaining: number;
  estimatedCompletionDate: string;
  milestones: RoadmapMilestone[];
}

export interface LearningResource {
  id: string;
  skillId: string | null;
  skillTag: string;
  roleId: string | null;
  title: string;
  description: string;
  url: string;
  platform: string;
  category:
    | 'Official Documentation'
    | 'YouTube Tutorials'
    | 'Free Online Courses'
    | 'Interactive Coding Platforms'
    | 'Practice Websites'
    | 'Project Repositories';
  difficulty: DifficultyLevel;
  pricing: 'Free' | 'Freemium' | 'Paid';
  bookmarked: boolean;
}

export interface RecommendedProject {
  id: string;
  roleId: string;
  title: string;
  description: string;
  problemStatement: string;
  features: string[];
  difficulty: DifficultyLevel;
  estimatedTime: string;
  technologies: string[];
  skillsDemonstrated: string[];
  implementationSteps: string[];
  matchedSkills: Array<{ name: string; status: string }>;
  missingSkills: Array<{ name: string; status: string }>;
  matchPercentage: number;
  recommendationReason: string;
  userStatus: 'Not Started' | 'In Progress' | 'Completed';
  repoUrl: string;
}

export interface InternshipChecklistSection {
  id: string;
  title: string;
  description: string;
  items: Array<{
    key: string;
    label: string;
    completed: boolean;
    notes: string;
  }>;
  completedCount: number;
  totalCount: number;
  progressPercent: number;
}

export interface InternshipCenterData {
  roleName: string;
  readinessScore: number;
  readinessLevel: string;
  overallPrepPercent: number;
  completedItems: number;
  totalItems: number;
  sections: InternshipChecklistSection[];
  projectTracker: Array<{
    id: string;
    title: string;
    difficulty: DifficultyLevel;
    status: 'Not Started' | 'In Progress' | 'Completed';
    repoUrl: string;
  }>;
  completedProjectsCount: number;
  personalizedActions: Array<{
    priority: 'High' | 'Medium';
    title: string;
    detail: string;
    actionPath: string;
    actionLabel: string;
  }>;
}

export interface DashboardData {
  user: User;
  activeRole: {
    id: string;
    roleName: string;
    category: string;
    difficulty: RoleDifficulty;
    estimatedDuration: string;
  };
  widgets: {
    readinessScore: number;
    readinessLevel: string;
    skillsCompleted: number;
    skillsRemaining: number;
    totalSkills: number;
    learningStreak: number;
    roadmapCompletion: number;
    recommendedNextSkill: SkillRecommendation | null;
  };
  readiness: ReadinessResult;
  recommendations: RecommendationBundle;
  upcomingMilestones: RoadmapMilestone[];
  weeklyActivity: Array<{
    date: string;
    day: string;
    minutes: number;
    actions: number;
  }>;
  recentLogs: Array<{
    id: string;
    activity_date: string;
    action_type: string;
    summary: string;
    minutes_logged: number;
  }>;
  achievements: Array<{
    id: string;
    title: string;
    description: string;
    unlocked: boolean;
  }>;
}
