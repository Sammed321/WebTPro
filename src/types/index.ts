export type SkillStatus = 'Not Started' | 'Currently Learning' | 'Familiar' | 'Proficient';
export type ValidationTier = 'self_reported' | 'assessment_verified' | 'project_demonstrated';
export type ImportanceLevel = 'Essential' | 'Important' | 'Optional';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type RoleDifficulty = 'Beginner-Friendly' | 'Intermediate' | 'Advanced';
export type AcademicYear = '1st Year' | '2nd Year' | '3rd Year' | '4th Year';
export type LearningMode = 'guided' | 'advanced';

export type DemoPersonaKey = 'beginner' | 'intermediate' | 'advanced';

export interface User {
  id: string;
  name: string;
  email: string;
  authProvider: string;
  isDemo: boolean;
  demoPersona?: DemoPersonaKey | null;
  college: string;
  academicYear: AcademicYear;
  graduationYear: string;
  department: string;
  preferredDomain: string;
  experienceLevel: string;
  interests: string[];
  careerGoal: string;
  learningMode: LearningMode;
  onboardingCompleted: boolean;
  weeklyHours: number;
  activeRoleId: string;
  streakCount: number;
  longestStreak?: number;
  streakFreezes?: number;
  xpTotal?: number;
  level?: number;
  timezone?: string;
  passportSlug?: string | null;
  passportPublic?: boolean;
  passportShowProjects?: boolean;
  passportShowScores?: boolean;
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

export interface CareerGuide {
  overview: {
    whatIsJob: string;
    whatTheyDo: string;
    whyItExists: string;
    problemsSolved: string;
  };
  dailyResponsibilities: string[];
  nonTechnicalSkills: Array<{ skill: string; detail: string }>;
  learningPrerequisites: string[];
  careerProgression: Array<{ stage: string; focus: string }>;
  internshipExpectations: string;
  portfolioExpectations: string;
  commonMistakes: Array<{ mistake: string; fix: string }>;
  industriesAndCompanies: string[];
  faqs: Array<{ q: string; a: string }>;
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
  validationTier: ValidationTier;
  quizScore: number | null;
  practicalDone: boolean;
  miniProjectDone: boolean;
  evidenceNote: string;
  evidenceUrl?: string;
}

export interface SkillLibrarySummary {
  id: string;
  roleId: string;
  roleName: string;
  skillName: string;
  category: string;
  description: string;
  importanceLevel: ImportanceLevel;
  proficiencyLevel: DifficultyLevel;
  estimatedHours: number;
  resourceUrl: string;
  resourceLabel: string;
  contentDepth?: 'full_lesson' | 'structured_guide';
  status: SkillStatus;
  validationTier: ValidationTier;
  quizScore: number | null;
  practicalDone: boolean;
  miniProjectDone: boolean;
  bookmarked?: boolean;
}

export interface SkillTopic {
  title: string;
  explanation: string;
  codeExample: string;
  realWorldApplication: string;
  practiceQuestion: string;
  expectedOutcome: string;
}

export interface QuizAttemptRecord {
  id: string;
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  createdAt: string;
}

export interface SkillCurriculum {
  skillId: string;
  skillName: string;
  category: string;
  roleName: string;
  contentDepth?: 'full_lesson' | 'structured_guide';
  contentDepthLabel?: string;
  importanceLevel: ImportanceLevel;
  proficiencyLevel: DifficultyLevel;
  estimatedDuration: string;
  whatIs: string;
  whyImportant: string;
  whereUsed: string;
  prerequisites: string[];
  topics: SkillTopic[];
  commonMistakes: string[];
  practiceExercises: string[];
  miniProjects: string[];
  interviewQuestions: string[];
  evaluationCriteria: string;
  recommendedResources: Array<{ label: string; url: string }>;
  questionBankSize?: number;
  quiz: Array<{
    index: number;
    id?: string;
    difficulty?: DifficultyLevel | 'Scenario';
    question: string;
    options: string[];
  }>;
}

export interface CategoryProgress {
  category: string;
  score: number;
  totalSkills: number;
  proficientSkills: number;
}

export interface ReadinessDriver {
  skillId: string;
  skillName: string;
  category: string;
  status: SkillStatus;
  validationTier: ValidationTier;
  importanceLevel: ImportanceLevel;
  importanceWeight: number;
  earnedPoints: number;
  maxPoints: number;
  unclaimedPoints: number;
}

export interface ReadinessResult {
  overallScore: number;
  selfAssessedScore?: number;
  evidenceCoveragePercent?: number;
  readinessLevel: string;
  disclaimer: string;
  formulaBreakdown: {
    weightedEarned: number;
    rawWeightedEarned?: number;
    totalWeight: number;
  };
  explanations?: string[];
  topDrivers?: ReadinessDriver[];
  biggestGap?: ReadinessDriver | null;
  counts: {
    total: number;
    proficient: number;
    familiar: number;
    learning: number;
    notStarted: number;
    remaining: number;
    selfReported?: number;
    assessmentVerified: number;
    projectDemonstrated: number;
    unverifiedClaims?: number;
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
    validationTier?: ValidationTier;
    importanceLevel: ImportanceLevel;
    importanceWeight: number;
    proficiencyLevel: DifficultyLevel;
    estimatedHours: number;
    resourceUrl: string;
    resourceLabel: string;
  }>;
  skills: AssessedSkill[];
}

export interface NextBestAction {
  actionKey?: string;
  actionType: string;
  decisionStep?: number;
  title: string;
  whyItMatters: string;
  estimatedTime: string;
  expectedOutcome: string;
  whereYouAre: string;
  whatHappensAfter: string;
  reasoningFactors?: string[];
  targetPath: string;
  secondaryPath?: string;
  secondaryLabel?: string;
  ctaLabel: string;
  skillId: string | null;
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
  unmetPrerequisites?: string[];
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
  whatYouWillLearn: string;
  whyYouNeedToLearnIt: string;
  prerequisites: string[];
  topicsCovered: string[];
  recommendedStudySequence: string[];
  duration: string;
  estimatedHours: number;
  primarySkillId: string | null;
  status: 'pending' | 'in_progress' | 'completed';
  checklist: MilestoneChecklistItem[];
  skillsCovered: Array<{
    id: string;
    skillName: string;
    status: string;
    resourceUrl: string;
  }>;
  objectives: string[];
  practicalExercises: string[];
  miniProject: string;
  completionCriteria: string[];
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
  requiredSkillIds?: string[];
  optionalSkillIds?: string[];
  requiredMatchedSkills?: Array<{ id: string; name: string; status: string; validationTier?: string }>;
  requiredMissingSkills?: Array<{ id: string; name: string; status: string; validationTier?: string }>;
  optionalMatchedSkills?: Array<{ id: string; name: string; status: string }>;
  unmetPrerequisites?: string[];
  readinessFitLabel?: 'Ideal Next Build' | 'Stretch Build' | 'Prerequisites Needed';
  skillsDemonstrated: string[];
  implementationSteps: string[];
  matchedSkills: Array<{ name: string; status: string }>;
  missingSkills: Array<{ name: string; status: string }>;
  matchPercentage: number;
  recommendationReason: string;
  userStatus: 'Not Started' | 'In Progress' | 'Completed';
  repoUrl: string;
  liveUrl?: string;
  readmeVerified?: boolean;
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
    evidenceUrl?: string;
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
  verifiedEvidenceLinks?: number;
  reposWithUrlCount?: number;
  categoryBreakdown?: Array<{ category: string; score: number }>;
  sections: InternshipChecklistSection[];
  projectTracker: Array<{
    id: string;
    title: string;
    difficulty: DifficultyLevel;
    status: 'Not Started' | 'In Progress' | 'Completed';
    repoUrl: string;
    liveUrl?: string;
    readmeVerified?: boolean;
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

export interface JdComparisonResult {
  jobTitle: string;
  extractedCount: number;
  estimatedFitPercent: number;
  coveredSkills: Array<{ skillId: string; skillName: string; status: SkillStatus; validationTier: ValidationTier; importanceLevel: ImportanceLevel }>;
  unverifiedSkills: Array<{ skillId: string; skillName: string; status: SkillStatus; validationTier: ValidationTier }>;
  missingSkills: Array<{ skillId: string; skillName: string; status: SkillStatus; importanceLevel: ImportanceLevel }>;
  guidance: string;
}

export interface WeeklyPlannerTask {
  id: string;
  dayOfWeek: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
  title: string;
  skillName: string;
  durationMinutes: number;
  actualMinutes?: number;
  deadline?: string;
  completed: boolean;
  status?: 'planned' | 'completed' | 'missed' | 'rescheduled';
  rescheduleNote?: string;
  taskType: 'study' | 'practice' | 'project' | 'review';
  sequenceOrder?: number;
}

export interface WeeklyPlannerData {
  weeklyHoursTarget: number;
  days: WeeklyPlannerTask['dayOfWeek'][];
  tasks: WeeklyPlannerTask[];
  summary: {
    totalTasks: number;
    completedTasks: number;
    missedTasks?: number;
    rescheduledTasks?: number;
    completionPercent: number;
    totalPlannedHours: number;
    completedHours: number;
    actualHours?: number;
    dailyCapMinutes?: number;
    minutesByDay?: Record<string, number>;
  };
  adaptationNotes?: string[];
}

export interface MentorResponse {
  question: string;
  mode: 'deterministic-db-grounded';
  llmActive: boolean;
  answer: string;
  reasoningFactors: string[];
  evidenceSummary: {
    roleName: string;
    overallScore: number;
    selfAssessedScore: number;
    evidenceCoveragePercent: number;
    completedProjectsCount: number;
    prepPercent: number;
  };
  recommendedActions: Array<{ label: string; path: string }>;
  limitationsNotice: string;
}

export interface JourneyStage {
  id: string;
  label: string;
  status: 'completed' | 'active' | 'upcoming';
  detail: string;
  path: string;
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
  targetDate: string;
  nextBestAction: NextBestAction;
  journeyStages: JourneyStage[];
  continueLearning: RoadmapMilestone | null;
  weeklyPlanPreview: WeeklyPlannerTask[];
  widgets: {
    readinessScore: number;
    selfAssessedScore?: number;
    evidenceCoveragePercent?: number;
    readinessLevel: string;
    skillsCompleted: number;
    skillsLearning: number;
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
  dailyGrowth?: {
    currentStreak: number;
    longestStreak: number;
    streakFreezes: number;
    xpTotal: number;
    levelInfo: {
      level: number;
      title: string;
      xpTotal: number;
      currentLevelMinXp: number;
      nextLevelXp: number | null;
      progressToNextPercent: number;
    };
    codingSolvedCount: number;
    weeklyConsistencyPercent: number;
    weeklyActiveDays: number;
    missions: Array<{
      id: string;
      title: string;
      missionType: string;
      durationMinutes: number;
      xpReward: number;
      targetPath: string;
      completed: boolean;
    }>;
    nextCodingChallenge: {
      id: string;
      title: string;
      difficulty: string;
      category: string;
    } | null;
    recentAchievements: Array<{
      badge_key: string;
      title: string;
      description: string;
      tier: string;
      xp_bonus: number;
    }>;
  };
}

export interface EngagementSummary {
  streak: {
    currentStreak: number;
    longestStreak: number;
    streakFreezesRemaining: number;
    timezone: string;
    todayLocal: string;
    streakMilestones: Array<{ days: number; reached: boolean }>;
    weeklyConsistency: {
      activeDays: number;
      totalDays: number;
      totalMeaningfulMinutes: number;
      consistencyPercent: number;
    };
    calendar: Array<{
      date: string;
      meaningfulMinutes: number;
      actionsCount: number;
      active: boolean;
      freezeUsed: boolean;
      recoveryUsed: boolean;
    }>;
  };
  levelInfo: {
    level: number;
    title: string;
    xpTotal: number;
    currentLevelMinXp: number;
    nextLevelXp: number | null;
    progressToNextPercent: number;
  };
  xpHistory: Array<{
    id: string;
    event_key: string;
    source_type: string;
    xp_amount: number;
    summary: string;
    created_at: string;
  }>;
  achievements: Array<{
    badge_key: string;
    title: string;
    description: string;
    tier: string;
    xp_bonus: number;
    unlocked_at: string;
  }>;
  missions: Array<{
    id: string;
    missionDate: string;
    slotIndex: number;
    missionKey: string;
    missionType: string;
    title: string;
    objective: string;
    targetPath: string;
    difficulty: string;
    durationMinutes: number;
    xpReward: number;
    completed: boolean;
  }>;
}

export interface CodingProblemSummary {
  id: string;
  roleId: string;
  category: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  title: string;
  relatedSkillIds: string[];
  milestoneKey: string;
  userProgress: {
    attempts: number;
    accepted: boolean;
    lastStatus: string;
  };
}

export interface CodingProblemDetail extends CodingProblemSummary {
  statement: string;
  examples: Array<{ input: string; output: string; explanation?: string }>;
  constraints: string[];
  starterCode: Record<string, string>;
  visibleTests: Array<{ input: unknown; expected: unknown }>;
  hiddenTestsCount: number;
  hints: string[];
  expectedOutput: string;
  editorial: string;
}

export interface DebuggingProblem {
  id: string;
  roleId: string;
  language: string;
  difficulty: string;
  title: string;
  buggyCode: string;
  brokenBehavior: string;
  hints: string[];
  userProgress: { solved: boolean; explanationScore: number };
}

export interface RevisionItem {
  id: string;
  sourceType: string;
  skillId: string | null;
  prompt: string;
  answerKey: string;
  hint: string;
  intervalDays: number;
  repetitions: number;
  lastAccuracy: number;
  nextReviewDate: string;
  isDue: boolean;
}

export interface SkillPassportData {
  owner: {
    name: string;
    academicYear: string;
    department: string;
    college?: string;
    targetRole: string;
    level: number;
    xpTotal?: number;
    streakCount: number;
  };
  privacy: {
    passportSlug: string | null;
    passportPublic: boolean;
    passportShowProjects: boolean;
    passportShowScores: boolean;
  };
  verifiedSkills: Array<{
    skillId: string;
    skillName: string;
    category: string;
    status: SkillStatus;
    validationTier: ValidationTier;
    verificationMethod: string;
    quizScore: number | null;
    verifiedAt: string;
  }>;
  demonstratedProjects: Array<{
    id: string;
    title: string;
    difficulty: string;
    technologies: string[];
    repoUrl: string;
    liveUrl?: string;
    completedAt: string;
  }>;
  achievements: Array<{
    badge_key: string;
    title: string;
    description: string;
    tier: string;
    unlocked_at: string;
  }>;
  codingPerformance: {
    acceptedCodingSolutions: number;
    debuggingChallengesSolved: number;
    projectReviewsCompleted: number;
  };
}
