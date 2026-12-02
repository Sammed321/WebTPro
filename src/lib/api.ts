import type {
  CareerGuide,
  CareerRole,
  CodingProblemDetail,
  CodingProblemSummary,
  DashboardData,
  DebuggingProblem,
  DemoPersonaKey,
  EngagementSummary,
  InternshipCenterData,
  JdComparisonResult,
  LearningMode,
  LearningResource,
  MentorResponse,
  NextBestAction,
  PersonalizedRoadmap,
  QuizAttemptRecord,
  ReadinessResult,
  RecommendationBundle,
  RecommendedProject,
  RevisionItem,
  SkillCurriculum,
  SkillLibrarySummary,
  SkillPassportData,
  SkillStatus,
  User,
  ValidationTier,
  WeeklyPlannerData,
  WeeklyPlannerTask,
} from '../types';

const TOKEN_KEY = 'careerpath_auth_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  auth: {
    me: () => request<{ user: User }>('/auth/me'),
    login: (payload: { email: string; password: string }) =>
      request<{ token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    signup: (payload: {
      name: string;
      email: string;
      password: string;
      college?: string;
      academicYear?: string;
      department?: string;
      preferredDomain?: string;
      weeklyHours?: number;
      activeRoleId?: string;
    }) =>
      request<{ token: string; user: User }>('/auth/signup', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    demoLogin: (persona: DemoPersonaKey = 'intermediate') =>
      request<{
        persona: DemoPersonaKey;
        token: string;
        user: User;
        availablePersonas?: Array<{
          key: DemoPersonaKey;
          name: string;
          roleId: string;
          academicYear: string;
          experienceLevel: string;
        }>;
      }>('/auth/demo', {
        method: 'POST',
        body: JSON.stringify({ persona }),
      }),
    resetDemo: (persona?: DemoPersonaKey) =>
      request<{ reset: boolean; persona: DemoPersonaKey; token: string; user: User }>('/auth/demo/reset', {
        method: 'POST',
        body: JSON.stringify(persona ? { persona } : {}),
      }),
    logoutAll: () => request<{ ok: boolean; message: string }>('/auth/logout-all', { method: 'POST' }),
    exportData: () => request<Record<string, unknown>>('/auth/export'),
    deleteAccount: (confirmEmail: string) =>
      request<{ deleted: boolean; message: string }>('/auth/account', {
        method: 'DELETE',
        body: JSON.stringify({ confirmEmail }),
      }),
    googleDemo: (payload: { email: string; name: string }) =>
      request<{ token: string; user: User; notice?: string }>('/auth/google-demo', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    forgotPassword: (email: string) =>
      request<{ message: string; sandboxResetCode?: string; expiresInMinutes?: number }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }),
    resetPassword: (payload: { email: string; code: string; newPassword: string }) =>
      request<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    updateProfile: (payload: Partial<User>) =>
      request<{ user: User }>('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    saveOnboarding: (payload: {
      name?: string;
      college?: string;
      academicYear?: string;
      graduationYear?: string;
      department?: string;
      experienceLevel?: string;
      interests?: string[];
      weeklyHours?: number;
      careerGoal?: string;
      activeRoleId?: string;
      complete?: boolean;
    }) =>
      request<{
        user: User;
        recommendation: {
          roleId: string;
          roleName: string;
          difficulty: string;
          estimatedDuration: string;
          reason: string;
        };
      }>('/auth/onboarding', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    setLearningMode: (learningMode: LearningMode) =>
      request<{ user: User }>('/auth/mode', {
        method: 'PATCH',
        body: JSON.stringify({ learningMode }),
      }),
  },
  roles: {
    list: () => request<{ roles: CareerRole[] }>('/roles'),
    get: (id: string) =>
      request<{ role: CareerRole; guide: CareerGuide | null; projects: RecommendedProject[] }>(`/roles/${id}`),
    compare: (roleA: string, roleB: string) =>
      request<{
        roleA: CareerRole;
        roleB: CareerRole;
        comparison: {
          sharedSkills: string[];
          uniqueToRoleA: string[];
          uniqueToRoleB: string[];
          essentialCountA: number;
          essentialCountB: number;
        };
      }>(`/roles/compare?roleA=${encodeURIComponent(roleA)}&roleB=${encodeURIComponent(roleB)}`),
  },
  skills: {
    list: (params?: { roleId?: string; category?: string; q?: string }) => {
      const qs = new URLSearchParams();
      if (params?.roleId) qs.set('roleId', params.roleId);
      if (params?.category) qs.set('category', params.category);
      if (params?.q) qs.set('q', params.q);
      const qStr = qs.toString();
      return request<{ skills: SkillLibrarySummary[] }>(`/skills${qStr ? `?${qStr}` : ''}`);
    },
    get: (skillId: string, shuffle = false) =>
      request<{
        curriculum: SkillCurriculum;
        userProgress: {
          status: SkillStatus;
          validationTier: ValidationTier;
          quizScore: number | null;
          practicalDone: boolean;
          miniProjectDone: boolean;
          evidenceNote: string;
          evidenceUrl?: string;
          bookmarked?: boolean;
        };
        attemptHistory?: QuizAttemptRecord[];
      }>(`/skills/${skillId}${shuffle ? '?shuffle=1' : ''}`),
    toggleBookmark: (skillId: string) =>
      request<{ skillId: string; bookmarked: boolean }>(`/skills/${skillId}/bookmark`, { method: 'POST' }),
    verifyQuiz: (skillId: string, answers: number[], questionIds?: string[]) =>
      request<{
        passed: boolean;
        scorePercent: number;
        bestQuizScore?: number;
        correctCount: number;
        totalQuestions: number;
        validationTier: ValidationTier;
        status: SkillStatus;
        results: Array<{
          index: number;
          id?: string;
          selected: number;
          correctIndex: number;
          isCorrect: boolean;
          explanation: string;
        }>;
        attemptHistory?: QuizAttemptRecord[];
      }>(`/skills/${skillId}/verify-quiz`, {
        method: 'POST',
        body: JSON.stringify(questionIds ? { answers, questionIds } : { answers }),
      }),
    updateEvidence: (
      skillId: string,
      payload: {
        practicalDone?: boolean;
        miniProjectDone?: boolean;
        evidenceNote?: string;
        evidenceUrl?: string;
        status?: SkillStatus;
      }
    ) =>
      request<{
        status: SkillStatus;
        validationTier: ValidationTier;
        quizScore: number | null;
        practicalDone: boolean;
        miniProjectDone: boolean;
        evidenceNote: string;
        evidenceUrl?: string;
      }>(`/skills/${skillId}/evidence`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
  },
  planner: {
    get: () => request<WeeklyPlannerData>('/planner'),
    autoGenerate: (mode: 'rebalance' | 'fresh' = 'rebalance') =>
      request<WeeklyPlannerData>('/planner/auto-generate', {
        method: 'POST',
        body: JSON.stringify({ mode }),
      }),
    createTask: (payload: {
      dayOfWeek: WeeklyPlannerTask['dayOfWeek'];
      title: string;
      skillName?: string;
      durationMinutes: number;
      actualMinutes?: number;
      deadline?: string;
      taskType: WeeklyPlannerTask['taskType'];
    }) =>
      request<WeeklyPlannerData>('/planner/tasks', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    updateTask: (
      taskId: string,
      payload: Partial<{
        dayOfWeek: WeeklyPlannerTask['dayOfWeek'];
        title: string;
        durationMinutes: number;
        actualMinutes: number;
        deadline: string;
        completed: boolean;
        status: 'planned' | 'completed' | 'missed' | 'rescheduled';
        rescheduleNote: string;
      }>
    ) =>
      request<WeeklyPlannerData>(`/planner/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    deleteTask: (taskId: string) => request<WeeklyPlannerData>(`/planner/tasks/${taskId}`, { method: 'DELETE' }),
  },
  dashboard: {
    get: () => request<DashboardData>('/dashboard'),
    sendActionFeedback: (
      actionKey: string,
      actionType: string,
      outcome: 'started' | 'completed' | 'dismissed' | 'helpful' | 'not_relevant'
    ) =>
      request<{ ok: boolean }>('/dashboard/action-feedback', {
        method: 'POST',
        body: JSON.stringify({ actionKey, actionType, outcome }),
      }),
  },
  mentor: {
    getContext: () =>
      request<{
        mode: string;
        llmConfigured: boolean;
        suggestedQuestions: string[];
        transparencyNote: string;
      }>('/mentor/context'),
    ask: (question: string) =>
      request<MentorResponse>('/mentor/ask', {
        method: 'POST',
        body: JSON.stringify({ question }),
      }),
  },
  engagement: {
    summary: () => request<EngagementSummary>('/engagement/summary'),
    completeMission: (missionId: string) =>
      request<{ alreadyCompleted: boolean; xpAwarded: number; xpTotal?: number }>(`/engagement/missions/${missionId}/complete`, {
        method: 'POST',
      }),
    setTimezone: (timezone: string) =>
      request<{ ok: boolean; timezone: string }>('/engagement/timezone', {
        method: 'POST',
        body: JSON.stringify({ timezone }),
      }),
  },
  arena: {
    listProblems: (params?: { roleId?: string; category?: string; difficulty?: string }) => {
      const qs = new URLSearchParams();
      if (params?.roleId) qs.set('roleId', params.roleId);
      if (params?.category) qs.set('category', params.category);
      if (params?.difficulty) qs.set('difficulty', params.difficulty);
      const q = qs.toString();
      return request<{ sandboxConfigured: boolean; executionModeNotice: string; problems: CodingProblemSummary[] }>(
        `/arena/problems${q ? `?${q}` : ''}`
      );
    },
    getProblem: (problemId: string) =>
      request<{ sandboxConfigured: boolean; problem: CodingProblemDetail; submissions: Array<{ id: string; language: string; execution_status: string; attempt_number: number; passed_tests: number; total_tests: number; created_at: string }> }>(
        `/arena/problems/${problemId}`
      ),
    submitCode: (problemId: string, payload: { language: string; code: string; timeTakenSeconds?: number }) =>
      request<{
        submissionId: string;
        attemptNumber: number;
        xpAwarded: number;
        sandboxConfigured: boolean;
        executionStatus: string;
        passedTests: number;
        totalTests: number;
        failedCaseSummary: string;
        message: string;
      }>(`/arena/problems/${problemId}/submit`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    listDebug: () => request<{ problems: DebuggingProblem[] }>('/arena/debug'),
    submitDebug: (problemId: string, payload: { submittedCode: string; explanationText: string }) =>
      request<{
        codeCorrect: boolean;
        explanationScore: number;
        matchedConcepts: string[];
        feedback: string;
        referenceExplanation: string;
        referencePatch: string | null;
        xpAwarded: number;
      }>(`/arena/debug/${problemId}/submit`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    listRevision: () =>
      request<{ todayLocal: string; dueCount: number; totalCards: number; accuracyPercent: number; items: RevisionItem[] }>(
        '/arena/revision'
      ),
    submitRevision: (itemId: string, isCorrect: boolean, confidenceRating = 3) =>
      request<{ id: string; nextIntervalDays: number; nextReviewDate: string; xpAwarded: number }>(
        `/arena/revision/${itemId}/review`,
        {
          method: 'POST',
          body: JSON.stringify({ isCorrect, confidenceRating }),
        }
      ),
  },
  career: {
    scanJd: (jobTitle: string, description: string) =>
      request<{
        jobTitle: string;
        extracted: {
          requiredSkills: Array<{ skillId: string; skillName: string; category: string; status: string; validationTier: string; isVerified: boolean }>;
          preferredSkills: Array<{ skillId: string; skillName: string; category: string; status: string; validationTier: string; isVerified: boolean }>;
          technologies: string[];
          experienceExpectations: string[];
          responsibilities: string[];
        };
        comparison: {
          fitPercent: number;
          verifiedMatches: Array<{ skillId: string; skillName: string }>;
          selfReportedMatches: Array<{ skillId: string; skillName: string }>;
          missingRequirements: Array<{ skillId: string; skillName: string }>;
        };
        recommendedProjects: Array<{ id: string; title: string; difficulty: string; matchPercentage: number }>;
        recommendedPrepTasks: string[];
      }>('/career/jd-scan', {
        method: 'POST',
        body: JSON.stringify({ jobTitle, description }),
      }),
    jdHistory: () => request<{ history: Array<{ id: string; jobTitle: string; fitPercent: number; createdAt: string }> }>('/career/jd-history'),
    passportMe: () => request<SkillPassportData>('/career/passport/me'),
    updatePassportSettings: (payload: {
      passportPublic: boolean;
      passportShowProjects?: boolean;
      passportShowScores?: boolean;
      passportSlug?: string;
    }) =>
      request<SkillPassportData>('/career/passport/settings', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    passportPublic: (slug: string) => request<SkillPassportData>(`/career/passport/public/${encodeURIComponent(slug)}`),
    listReviews: () =>
      request<{
        reviews: Array<{
          id: string;
          title: string;
          repoUrl: string;
          liveUrl: string;
          overallScore: number;
          inspectionStatus: string;
          rubricScores: Record<string, number>;
          feedbackItems: string[];
          improvementTasks: string[];
          createdAt: string;
        }>;
      }>('/career/reviews'),
    submitReview: (payload: {
      projectId?: string;
      title: string;
      repoUrl: string;
      liveUrl?: string;
      screenshotUrl?: string;
      description: string;
    }) =>
      request<{
        id: string;
        title: string;
        rubricScores: Record<string, number>;
        overallScore: number;
        inspectionStatus: string;
        feedbackItems: string[];
        improvementTasks: string[];
        xpAwarded: number;
      }>('/career/reviews', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    listInterviews: () =>
      request<{
        sessions: Array<{
          id: string;
          mode: string;
          durationMinutes: number;
          weakTopics: string[];
          feedbackSummary: { evaluationType?: string; strongCount?: number; totalQuestions?: number; recommendations?: string[] };
          createdAt: string;
        }>;
      }>('/career/interviews'),
    startInterview: (mode: 'standard' | 'timed', durationMinutes = 20) =>
      request<{
        sessionId: string;
        roleName: string;
        mode: string;
        durationMinutes: number;
        disclaimer: string;
        questions: Array<{ id: string; type: string; topic: string; prompt: string }>;
      }>('/career/interviews/start', {
        method: 'POST',
        body: JSON.stringify({ mode, durationMinutes }),
      }),
    submitInterview: (sessionId: string, answers: Array<{ questionId: string; answerText: string }>) =>
      request<{
        sessionId: string;
        summary: {
          evaluationType: string;
          strongCount: number;
          totalQuestions: number;
          itemFeedback: Array<{
            questionId: string;
            topic: string;
            type: string;
            qualityLabel: string;
            wordCount: number;
            matchedSignals: string[];
            coachingTip: string;
          }>;
          recommendations: string[];
        };
        weakTopics: string[];
        xpAwarded: number;
      }>(`/career/interviews/${sessionId}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      }),
  },
  assessment: {
    get: (roleId?: string) =>
      request<{
        role: { id: string; roleName: string; category: string; difficulty: string; estimatedDuration: string };
        readiness: ReadinessResult;
        recommendations: RecommendationBundle;
        nextBestAction: NextBestAction;
      }>(roleId ? `/assessment?roleId=${encodeURIComponent(roleId)}` : '/assessment'),
    updateSkill: (skillId: string, status: SkillStatus) =>
      request<{
        role: { id: string; roleName: string };
        readiness: ReadinessResult;
        recommendations: RecommendationBundle;
        nextBestAction: NextBestAction;
      }>('/assessment/skill', {
        method: 'PUT',
        body: JSON.stringify({ skillId, status }),
      }),
    bulkUpdate: (updates: Array<{ skillId: string; status: SkillStatus }>) =>
      request<{
        role: { id: string; roleName: string };
        readiness: ReadinessResult;
        recommendations: RecommendationBundle;
        nextBestAction: NextBestAction;
      }>('/assessment/bulk', {
        method: 'PUT',
        body: JSON.stringify({ updates }),
      }),
  },
  roadmap: {
    get: (roleId?: string) =>
      request<{ roadmap: PersonalizedRoadmap }>(roleId ? `/roadmap?roleId=${encodeURIComponent(roleId)}` : '/roadmap'),
    updateMilestone: (
      milestoneId: string,
      payload: {
        status?: 'pending' | 'in_progress' | 'completed';
        checklist?: Array<{ id: string; label: string; done: boolean }>;
      }
    ) =>
      request<{ roadmap: PersonalizedRoadmap }>(`/roadmap/milestones/${milestoneId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    updateHours: (weeklyHours: number, roleId?: string) =>
      request<{ roadmap: PersonalizedRoadmap; weeklyHours: number }>('/roadmap/hours', {
        method: 'PATCH',
        body: JSON.stringify({ weeklyHours, roleId }),
      }),
  },
  resources: {
    list: (params?: { category?: string; difficulty?: string; roleId?: string; q?: string }) => {
      const qs = new URLSearchParams();
      if (params?.category) qs.set('category', params.category);
      if (params?.difficulty) qs.set('difficulty', params.difficulty);
      if (params?.roleId) qs.set('roleId', params.roleId);
      if (params?.q) qs.set('q', params.q);
      const query = qs.toString();
      return request<{ resources: LearningResource[] }>(`/resources${query ? `?${query}` : ''}`);
    },
    toggleBookmark: (resourceId: string) =>
      request<{ resourceId: string; bookmarked: boolean }>(`/resources/${resourceId}/bookmark`, {
        method: 'POST',
      }),
  },
  projects: {
    list: (params?: { roleId?: string; scope?: 'role' | 'all' }) => {
      const qs = new URLSearchParams();
      if (params?.roleId) qs.set('roleId', params.roleId);
      if (params?.scope) qs.set('scope', params.scope);
      const query = qs.toString();
      return request<{ activeRoleId: string; projects: RecommendedProject[] }>(`/projects${query ? `?${query}` : ''}`);
    },
    updateStatus: (
      projectId: string,
      status: 'Not Started' | 'In Progress' | 'Completed',
      repoUrl?: string,
      liveUrl?: string
    ) =>
      request<{ projectId: string; status: string; repoUrl: string; liveUrl?: string }>(`/projects/${projectId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status, repoUrl, liveUrl }),
      }),
  },
  internship: {
    get: () => request<InternshipCenterData>('/internship'),
    toggleItem: (section: string, itemKey: string, completed: boolean, notes?: string, evidenceUrl?: string) =>
      request<{ ok: boolean }>('/internship/item', {
        method: 'PUT',
        body: JSON.stringify({ section, itemKey, completed, notes, evidenceUrl }),
      }),
    compareJd: (jobTitle: string, description: string) =>
      request<JdComparisonResult>('/internship/compare-jd', {
        method: 'POST',
        body: JSON.stringify({ jobTitle, description }),
      }),
  },
};
