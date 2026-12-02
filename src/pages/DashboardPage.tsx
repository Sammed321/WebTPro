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
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Flame,
  Info,
  Layers,
  Lock,
  Map,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { api } from '../lib/api';
import type { DashboardData } from '../types';
import { Badge, Button, Card, PageLoader, ProgressRing } from '../components/ui/Primitives';

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.dashboard
      .get()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader label="Calculating your readiness and roadmap..." />;
  if (error || !data) {
    return (
      <Card className="p-8 text-center">
        <p className="text-rose-400 font-medium">{error || 'Unable to load dashboard'}</p>
      </Card>
    );
  }

  const { user, activeRole, widgets, readiness, recommendations, upcomingMilestones, weeklyActivity, achievements } =
    data;

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Badge variant="violet">{activeRole.roleName}</Badge>
            <Badge variant="cyan">{user.academicYear}</Badge>
            {user.isDemo && <Badge variant="amber">Sample Demo Profile</Badge>}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-primary">
            Welcome back, {user.name.replace(' (Sample Profile)', '')}!
          </h1>
          <p className="text-sm text-secondary mt-1">
            {user.college || 'Student Workspace'} · {user.department || 'Tech Track'} · {user.weeklyHours} hrs/week plan
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/roles">
            <Button variant="outline" size="sm">
              <Compass className="h-4 w-4" /> Switch Role
            </Button>
          </Link>
          <Link to="/assessment">
            <Button size="sm">
              <Layers className="h-4 w-4" /> Update Skills
            </Button>
          </Link>
        </div>
      </div>

      {/* 6 Core KPI Widgets */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Card className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted">Overall Career Readiness</p>
            <p className="text-2xl font-bold text-primary mt-1">{widgets.readinessLevel}</p>
            <p className="text-xs text-secondary mt-1">
              Weighted score ({readiness.formulaBreakdown.weightedEarned} / {readiness.formulaBreakdown.totalWeight})
            </p>
          </div>
          <ProgressRing value={widgets.readinessScore} size={84} strokeWidth={8} />
        </Card>

        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">Skills Completed & Remaining</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-elevated/70 p-3 border border-borderc">
              <p className="text-xs text-secondary">Proficient</p>
              <p className="text-2xl font-bold text-emerald-400 mt-0.5">{widgets.skillsCompleted}</p>
            </div>
            <div className="rounded-xl bg-elevated/70 p-3 border border-borderc">
              <p className="text-xs text-secondary">Remaining</p>
              <p className="text-2xl font-bold text-amber-400 mt-0.5">{widgets.skillsRemaining}</p>
            </div>
          </div>
        </Card>

        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">Streak & Roadmap Progress</span>
            <Flame className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-elevated/70 p-3 border border-borderc">
              <p className="text-xs text-secondary">Learning Streak</p>
              <p className="text-2xl font-bold text-primary mt-0.5">
                {widgets.learningStreak} <span className="text-xs font-normal text-secondary">days</span>
              </p>
            </div>
            <div className="rounded-xl bg-elevated/70 p-3 border border-borderc">
              <p className="text-xs text-secondary">Roadmap Done</p>
              <p className="text-2xl font-bold text-cyan-400 mt-0.5">{widgets.roadmapCompletion}%</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Recommended Next Skill Spotlight + Disclaimer */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-8 bg-gradient-to-br from-violet-600/15 via-surface to-cyan-500/10 border-violet-500/30">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-violet-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-violet-400">
                  Recommended Next Skill
                </span>
              </div>
              {widgets.recommendedNextSkill ? (
                <>
                  <h2 className="text-xl font-bold text-primary">
                    {widgets.recommendedNextSkill.skillName}{' '}
                    <Badge variant="rose" className="ml-1 align-middle">
                      {widgets.recommendedNextSkill.importanceLevel}
                    </Badge>
                  </h2>
                  <p className="text-sm text-secondary">{widgets.recommendedNextSkill.whyNow}</p>
                </>
              ) : (
                <>
                  <h2 className="text-xl font-bold text-primary">All Role Skills Marked Proficient!</h2>
                  <p className="text-sm text-secondary">
                    Focus on shipping advanced portfolio projects and completing your Internship Readiness checklists.
                  </p>
                </>
              )}
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {widgets.recommendedNextSkill && (
                <a
                  href={widgets.recommendedNextSkill.resourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button size="sm">Start Learning</Button>
                </a>
              )}
              <Link to="/assessment">
                <Button variant="outline" size="sm">
                  Assess Now
                </Button>
              </Link>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-4 flex flex-col justify-center">
          <div className="flex items-start gap-2.5 text-xs text-secondary leading-relaxed">
            <Info className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-primary block mb-0.5">Readiness Metric Note</span>
              {readiness.disclaimer}
            </div>
          </div>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-primary">Career Progress by Category</h3>
              <p className="text-xs text-secondary">Weighted mastery across {activeRole.roleName} domains</p>
            </div>
            <TrendingUp className="h-4 w-4 text-violet-400" />
          </div>
          <div className="h-64 w-full">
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
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-primary">Weekly Learning Activity</h3>
              <p className="text-xs text-secondary">Minutes logged over the past 7 days</p>
            </div>
            <Target className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyActivity} margin={{ top: 8, right: 8, left: -18, bottom: 8 }}>
                <defs>
                  <linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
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
                  name="Minutes Logged"
                  stroke="#06B6D4"
                  strokeWidth={2.5}
                  fill="url(#activityFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Personalized Recommendations + Upcoming Milestones + Achievements */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Next 3 Skills AI Recommendations */}
        <Card className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-base font-semibold text-primary">Top 3 Skills to Learn Next</h3>
              <Badge variant="cyan">Rule-Based Engine</Badge>
            </div>
            <p className="text-xs text-muted mb-4">{recommendations.studyPlanSummary.academicYearTip}</p>

            <div className="space-y-3">
              {recommendations.nextSkills.length > 0 ? (
                recommendations.nextSkills.map((rec, idx) => (
                  <div key={rec.id} className="rounded-xl border border-borderc bg-elevated/60 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-primary">
                        {idx + 1}. {rec.skillName}
                      </span>
                      <Badge variant={rec.importanceLevel === 'Essential' ? 'rose' : 'violet'}>
                        {rec.importanceLevel}
                      </Badge>
                    </div>
                    <p className="text-xs text-secondary mt-1.5">{rec.whyImportant}</p>
                    <div className="mt-2 flex items-center justify-between text-xs text-muted">
                      <span>Est. {rec.estimatedDuration} ({rec.estimatedHours}h)</span>
                      <a
                        href={rec.resourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-cyan-400 hover:underline font-medium"
                      >
                        {rec.resourceLabel}
                      </a>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-secondary">No pending skill gaps! Move to Capstone Projects.</p>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-borderc flex items-center justify-between text-xs text-secondary">
            <span>Est. {recommendations.studyPlanSummary.estimatedWeeksToFullReadiness} wks remaining</span>
            <Link to="/roadmap" className="text-violet-400 font-semibold inline-flex items-center gap-1 hover:underline">
              Open Roadmap <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>

        {/* Upcoming Milestones */}
        <Card className="lg:col-span-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-primary">Upcoming Milestones</h3>
            <Map className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="space-y-3">
            {upcomingMilestones.length > 0 ? (
              upcomingMilestones.map((m) => (
                <Link
                  key={m.id}
                  to="/roadmap"
                  className="block rounded-xl border border-borderc bg-elevated/55 p-3.5 hover:border-violet-500/40 transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-cyan-400">{m.phase}</span>
                    {!m.unlocked && <Lock className="h-3.5 w-3.5 text-muted" />}
                  </div>
                  <p className="text-sm font-semibold text-primary mt-1">{m.title}</p>
                  <p className="text-xs text-secondary mt-1">Est. duration: {m.duration}</p>
                </Link>
              ))
            ) : (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                All 5 roadmap phases completed! Head to the Internship Readiness Center.
              </div>
            )}
          </div>
        </Card>

        {/* Recent Achievements */}
        <Card className="lg:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-primary">Achievements</h3>
            <Award className="h-4 w-4 text-amber-400" />
          </div>
          <div className="space-y-2.5">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`rounded-xl border p-3 transition ${
                  ach.unlocked
                    ? 'border-emerald-500/35 bg-emerald-500/10'
                    : 'border-borderc bg-elevated/40 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-primary">{ach.title}</span>
                  {ach.unlocked ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-muted shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-secondary mt-1">{ach.description}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
