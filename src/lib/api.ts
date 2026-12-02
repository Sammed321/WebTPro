import type {
  CareerGuide,
  CareerRole,
  DashboardData,
  InternshipCenterData,
  LearningMode,
  LearningResource,
  NextBestAction,
  PersonalizedRoadmap,
  ReadinessResult,
  RecommendationBundle,
  RecommendedProject,
  SkillCurriculum,
  SkillLibrarySummary,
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
    demoLogin: () =>
      request<{ token: string; user: User }>('/auth/demo', {
        method: 'POST',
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
    get: (skillId: string) =>
      request<{
        curriculum: SkillCurriculum;
        userProgress: {
          status: SkillStatus;
          validationTier: ValidationTier;
          quizScore: number | null;
          practicalDone: boolean;
          miniProjectDone: boolean;
          evidenceNote: string;
        };
      }>(`/skills/${skillId}`),
    verifyQuiz: (skillId: string, answers: number[]) =>
      request<{
        passed: boolean;
        scorePercent: number;
        correctCount: number;
        totalQuestions: number;
        validationTier: ValidationTier;
        status: SkillStatus;
        results: Array<{
          index: number;
          selected: number;
          correctIndex: number;
          isCorrect: boolean;
          explanation: string;
        }>;
      }>(`/skills/${skillId}/verify-quiz`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      }),
    updateEvidence: (
      skillId: string,
      payload: { practicalDone?: boolean; miniProjectDone?: boolean; evidenceNote?: string; status?: SkillStatus }
    ) =>
      request<{
        status: SkillStatus;
        validationTier: ValidationTier;
        quizScore: number | null;
        practicalDone: boolean;
        miniProjectDone: boolean;
        evidenceNote: string;
      }>(`/skills/${skillId}/evidence`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
  },
  planner: {
    get: () => request<WeeklyPlannerData>('/planner'),
    autoGenerate: () => request<WeeklyPlannerData>('/planner/auto-generate', { method: 'POST' }),
    createTask: (payload: {
      dayOfWeek: WeeklyPlannerTask['dayOfWeek'];
      title: string;
      skillName?: string;
      durationMinutes: number;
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
        deadline: string;
        completed: boolean;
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
    updateStatus: (projectId: string, status: 'Not Started' | 'In Progress' | 'Completed', repoUrl?: string) =>
      request<{ projectId: string; status: string; repoUrl: string }>(`/projects/${projectId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status, repoUrl }),
      }),
  },
  internship: {
    get: () => request<InternshipCenterData>('/internship'),
    toggleItem: (section: string, itemKey: string, completed: boolean, notes?: string) =>
      request<{ ok: boolean }>('/internship/item', {
        method: 'PUT',
        body: JSON.stringify({ section, itemKey, completed, notes }),
      }),
  },
};
