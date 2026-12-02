import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  FolderGit2,
  Info,
  Layers,
  Map,
  Play,
  Sparkles,
  Target,
} from 'lucide-react';
import { api } from '../lib/api';
import type { DashboardData } from '../types';
import { Badge, Button, Card, PageLoader, ProgressRing } from '../components/ui/Primitives';

function getGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = () => {
    api.dashboard
      .get()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleToggleWeeklyTask = async (taskId: string, currentDone: boolean) => {
    if (!data) return;
    setData((prev) =>
      prev
        ? {
            ...prev,
            weeklyPlanPreview: prev.weeklyPlanPreview.map((t) =>
              t.id === taskId ? { ...t, completed: !currentDone } : t
            ),
          }
        : prev
    );
    try {
      await api.planner.updateTask(taskId, { completed: !currentDone });
    } catch {
      toast.error('Could not update weekly task');
      loadDashboard();
    }
  };

  if (loading) return <PageLoader label="Preparing your personal career mentor..." />;
  if (error || !data) {
    return (
      <Card className="p-8 text-center">
        <p className="text-rose-400 font-medium">{error || 'Unable to load dashboard'}</p>
      </Card>
    );
  }

  const {
    user,
    activeRole,
    targetDate,
    nextBestAction,
    journeyStages,
    continueLearning,
    weeklyPlanPreview,
    widgets,
    readiness,
    weeklyActivity,
  } = data;

  const isGuided = user.learningMode !== 'advanced';
  const firstName = user.name.replace(' (Sample Profile)', '').split(' ')[0];

  return (
    <div className="space-y-6">
      {/* A. Welcome Section & B. Your Career Goal */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <Badge variant={isGuided ? 'emerald' : 'violet'}>
              {isGuided ? 'Guided Mode' : 'Advanced Mode'}
            </Badge>
            <Badge variant="cyan">{user.academicYear}</Badge>
            {user.isDemo && <Badge variant="amber">Sample Student Journey</Badge>}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-primary">
            {getGreeting()}, {firstName}. Let's make progress today.
          </h1>
        </div>

        {/* Career Goal Summary Pill */}
        <Card className="p-3.5 sm:px-5 flex flex-wrap items-center gap-4 bg-surface/90">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-muted font-semibold block">
              Your Career Goal
            </span>
            <Link
              to={`/roles/${activeRole.id}`}
              className="text-sm font-bold text-primary hover:text-violet-400 transition"
            >
              {activeRole.roleName} →
            </Link>
          </div>
          <div className="h-8 w-px bg-borderc hidden sm:block" />
          <div className="text-xs text-secondary space-y-0.5">
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-cyan-400" />
              <span>{user.weeklyHours} hrs / week</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-violet-400" />
              <span>Est. target: {targetDate}</span>
            </div>
          </div>
        </Card>
      </div>

      {/* C. YOUR NEXT ACTION (Hero Focus Card) */}
      <Card className="p-6 sm:p-7 bg-gradient-to-br from-violet-600/20 via-surface to-cyan-500/12 border-violet-500/40 shadow-glow">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="violet">
                <Sparkles className="h-3.5 w-3.5" /> What Should I Do Next?
              </Badge>
              <span className="text-xs text-secondary">{nextBestAction.whereYouAre}</span>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-primary">{nextBestAction.title}</h2>
            <p className="text-sm text-secondary leading-relaxed">{nextBestAction.whyItMatters}</p>

            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1 text-xs text-secondary">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-cyan-400" /> Est. time: <strong className="text-primary">{nextBestAction.estimatedTime}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Target className="h-3.5 w-3.5 text-emerald-400" /> Outcome: {nextBestAction.expectedOutcome}
              </span>
            </div>

            <p className="text-xs text-muted">
              Next after this: {nextBestAction.whatHappensAfter}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
            <Link to={nextBestAction.targetPath}>
              <Button size="lg" className="w-full">
                <Play className="h-4 w-4" /> {nextBestAction.ctaLabel}
              </Button>
            </Link>
            {nextBestAction.secondaryPath && (
              <Link to={nextBestAction.secondaryPath}>
                <Button variant="outline" size="md" className="w-full">
                  {nextBestAction.secondaryLabel}
                </Button>
              </Link>
            )}
          </div>
        </div>
      </Card>

      {/* D. YOUR JOURNEY (Visual 5-Step Progress Tracker) */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-primary">Your Journey</h3>
            <p className="text-xs text-secondary">
              Follow each stage in order—click any step to continue or review.
            </p>
          </div>
          <Link to="/journey" className="text-xs font-semibold text-violet-400 hover:underline">
            View Full 10-Step Guide →
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {journeyStages.map((st, idx) => (
            <Link
              key={st.id}
              to={st.path}
              className={`rounded-xl border p-3.5 transition ${
                st.status === 'completed'
                  ? 'border-emerald-500/35 bg-emerald-500/10'
                  : st.status === 'active'
                    ? 'border-violet-500/45 bg-violet-500/10'
                    : 'border-borderc bg-elevated/45 hover:border-violet-500/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-bold text-muted">STEP {idx + 1}</span>
                {st.status === 'completed' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Badge variant={st.status === 'active' ? 'violet' : 'neutral'}>
                    {st.status === 'active' ? 'Current' : 'Next'}
                  </Badge>
                )}
              </div>
              <p className="text-sm font-semibold text-primary">{st.label}</p>
              <p className="text-xs text-secondary mt-0.5">{st.detail}</p>
            </Link>
          ))}
        </div>
      </Card>

      {/* E. YOUR PROGRESS + F. CONTINUE LEARNING */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-5">
              <ProgressRing value={widgets.readinessScore} size={102} strokeWidth={9} label="Readiness" />
              <div className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">Your Progress</span>
                <p className="text-lg font-bold text-primary">{widgets.readinessLevel}</p>
                <p className="text-xs text-secondary">
                  Roadmap completion: <strong className="text-cyan-400">{widgets.roadmapCompletion}%</strong>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-elevated/70 p-2.5 border border-borderc">
                <p className="text-lg font-bold text-emerald-400">{widgets.skillsCompleted}</p>
                <p className="text-[11px] text-secondary">Mastered</p>
              </div>
              <div className="rounded-xl bg-elevated/70 p-2.5 border border-borderc">
                <p className="text-lg font-bold text-amber-400">{widgets.skillsLearning}</p>
                <p className="text-[11px] text-secondary">Learning</p>
              </div>
              <div className="rounded-xl bg-elevated/70 p-2.5 border border-borderc">
                <p className="text-lg font-bold text-primary">{widgets.skillsRemaining}</p>
                <p className="text-[11px] text-secondary">Remaining</p>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-borderc flex items-start gap-2 text-[11px] text-muted">
            <Info className="h-3.5 w-3.5 text-cyan-400 shrink-0 mt-0.5" />
            <span>{readiness.disclaimer}</span>
          </div>
        </Card>

        {/* Continue Learning */}
        <Card className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">Continue Learning</span>
            {continueLearning ? (
              <div className="mt-2 space-y-2">
                <p className="text-xs font-medium text-muted">{continueLearning.phase}</p>
                <h3 className="text-base font-bold text-primary">{continueLearning.title}</h3>
                <p className="text-xs text-secondary line-clamp-2">{continueLearning.whatYouWillLearn}</p>
                <p className="text-xs text-muted">Est. duration: {continueLearning.duration}</p>
              </div>
            ) : (
              <div className="mt-2">
                <h3 className="text-base font-bold text-emerald-400">All Roadmap Milestones Complete!</h3>
                <p className="text-xs text-secondary mt-1">
                  Head to the Internship Readiness Center to finalize applications and mock interviews.
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-borderc flex justify-end">
            <Link to={continueLearning ? '/roadmap' : '/internship'}>
              <Button size="sm" variant="outline">
                {continueLearning ? 'Continue Milestone' : 'Open Internship Prep'} <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </Card>
      </div>

      {/* G. WEEKLY PLAN + H. QUICK ACTIONS */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-base font-semibold text-primary flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-violet-400" /> This Week's Study Plan
              </h3>
              <p className="text-xs text-secondary">Small focused sessions balanced for {user.weeklyHours} hrs/week</p>
            </div>
            <Link to="/planner" className="text-xs font-semibold text-cyan-400 hover:underline">
              Open Weekly Planner →
            </Link>
          </div>

          <div className="space-y-2">
            {weeklyPlanPreview.slice(0, 4).map((task) => (
              <label
                key={task.id}
                className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-xs sm:text-sm cursor-pointer transition ${
                  task.completed
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-secondary line-through'
                    : 'border-borderc bg-elevated/50 text-primary hover:border-violet-500/40'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => handleToggleWeeklyTask(task.id, task.completed)}
                    className="h-4 w-4 rounded accent-violet-500 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="font-semibold text-cyan-400 mr-2">{task.dayOfWeek}:</span>
                    <span className="truncate">{task.title}</span>
                  </div>
                </div>
                <span className="text-xs text-muted shrink-0">{task.durationMinutes}m</span>
              </label>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-primary mb-3">Quick Actions</h3>
            <div className="grid gap-2.5">
              {[
                { to: '/roles', icon: Compass, label: 'Explore careers & full role guides' },
                { to: '/roadmap', icon: Map, label: 'Continue educational roadmap' },
                { to: '/assessment', icon: Layers, label: 'View skill gaps & assessment' },
                { to: '/resources', icon: BookOpen, label: 'Find verified learning resources' },
                { to: '/projects', icon: FolderGit2, label: 'Explore recommended projects' },
              ].map((qa) => {
                const Icon = qa.icon;
                return (
                  <Link
                    key={qa.to}
                    to={qa.to}
                    className="flex items-center justify-between rounded-xl border border-borderc bg-elevated/50 px-3.5 py-2.5 text-sm font-medium text-primary hover:border-violet-500/45 hover:bg-elevated transition"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-violet-400" /> {qa.label}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted" />
                  </Link>
                );
              })}
            </div>
          </div>
        </Card>
      </div>

      {/* Advanced Mode Analytics (hidden in Guided Mode so beginners aren't overwhelmed) */}
      {!isGuided && (
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-primary">Advanced Analytics & Verification Breakdown</h3>
            <div className="flex gap-2 text-xs">
              <Badge variant="cyan">Assessment-Verified: {readiness.counts.assessmentVerified}</Badge>
              <Badge variant="emerald">Project-Demonstrated: {readiness.counts.projectDemonstrated}</Badge>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <h4 className="text-sm font-semibold text-primary mb-3">Category Mastery (%)</h4>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={readiness.categories} margin={{ top: 8, right: 8, left: -18, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                    <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#94A3B8' }} interval={0} angle={-10} height={45} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0D1322',
                        borderColor: '#334155',
                        borderRadius: 12,
                        color: '#F8FAFC',
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="score" name="Mastery %" fill="#8B5CF6" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <h4 className="text-sm font-semibold text-primary mb-3">7-Day Study Minutes Logged</h4>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={weeklyActivity} margin={{ top: 8, right: 8, left: -18, bottom: 8 }}>
                    <defs>
                      <linearGradient id="activityFillAdv" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#06B6D4" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0D1322',
                        borderColor: '#334155',
                        borderRadius: 12,
                        color: '#F8FAFC',
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="minutes"
                      name="Minutes"
                      stroke="#06B6D4"
                      strokeWidth={2.5}
                      fill="url(#activityFillAdv)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
