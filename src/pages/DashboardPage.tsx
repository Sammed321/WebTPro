import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Clock,
  Code2,
  Compass,
  Flame,
  Info,
  Layers,
  Map,
  Play,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { DashboardData } from '../types';
import { Badge, Button, Card, PageLoader } from '../components/ui/Primitives';

function getGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

const TOOL_CATEGORIES = [
  {
    title: 'Career Discovery',
    desc: 'Explore 12 tech paths, read full guides, and compare roles side-by-side.',
    icon: Compass,
    color: 'bg-[#FFF3A6] text-[#171717]',
    links: [
      { label: 'Explore Careers', to: '/roles' },
      { label: 'Career Journey', to: '/journey' },
    ],
  },
  {
    title: 'Skill Development',
    desc: 'Assess current knowledge, identify gaps, and learn through verified lessons.',
    icon: Layers,
    color: 'bg-[#7766D8]/15 text-[#5B48C8] dark:text-[#A598F5]',
    links: [
      { label: 'Skill Assessment', to: '/assessment' },
      { label: 'Learning Hub', to: '/skills' },
      { label: 'Resources', to: '/resources' },
    ],
  },
  {
    title: 'Career Planning',
    desc: 'Follow your 5-phase sequence and schedule balanced weekly study sessions.',
    icon: Map,
    color: 'bg-[#39B8A5]/15 text-[#1D8C7B] dark:text-[#5FD4C3]',
    links: [
      { label: 'My Roadmap', to: '/roadmap' },
      { label: 'Weekly Planner', to: '/weekly-planner' },
    ],
  },
  {
    title: 'Career Preparation',
    desc: 'Build skill-matched projects and complete internship & interview checklists.',
    icon: Briefcase,
    color: 'bg-[#16A34A]/15 text-[#15803D] dark:text-[#4ADE80]',
    links: [
      { label: 'Projects', to: '/projects' },
      { label: 'Internship Readiness', to: '/internship' },
      { label: 'Interview Prep', to: '/interview-prep' },
    ],
  },
];

export function DashboardPage() {
  const { user: authUser } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api.dashboard
      .get()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, [authUser?.id]);

  if (loading) return <PageLoader label="Loading your career mentor dashboard..." />;
  if (error || !data) {
    return (
      <Card className="p-8 text-center">
        <p className="text-rose-500 font-medium">{error || 'Unable to load dashboard'}</p>
      </Card>
    );
  }

  const {
    user,
    dailyGrowth,
    activeRole,
    nextBestAction,
    continueLearning,
    upcomingMilestones,
    recommendations,
    widgets,
    readiness,
    weeklyActivity,
  } = data;

  const handleCompleteMission = async (missionId: string) => {
    try {
      const res = await api.engagement.completeMission(missionId);
      toast.success(res.alreadyCompleted ? 'Already completed today.' : `Mission completed! +${res.xpAwarded} XP`);
      const fresh = await api.dashboard.get();
      setData(fresh);
    } catch {
      toast.error('Could not complete mission');
    }
  };

  const firstName = user.name.replace(' (Sample Profile)', '').split(' ')[0];

  return (
    <div className="space-y-10">
      {/* SECTION 1 — WELCOME */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="yellow">{activeRole.roleName}</Badge>
            <span className="text-xs text-muted font-medium">{user.weeklyHours} hrs/week goal</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-primary">
            {getGreeting()}, {firstName}!
          </h1>
          <p className="text-sm sm:text-base text-secondary">
            Let's make progress toward your dream career.
          </p>
        </div>

        <Link to={nextBestAction.targetPath} className="shrink-0">
          <Button size="lg">
            <Play className="h-4 w-4" /> {nextBestAction.ctaLabel}
          </Button>
        </Link>
      </section>

      {/* SECTION 2 — PROGRESS OVERVIEW (4 Equal Cards) */}
      <section aria-label="Progress Overview" className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted">
              <span>Readiness Score</span>
              <TrendingUp className="h-4 w-4 text-[#39B8A5]" />
            </div>
            <div className="mt-4">
              <p className="text-3xl font-extrabold text-primary">{widgets.readinessScore}%</p>
              <p className="text-xs font-medium text-[#39B8A5] mt-1">{widgets.readinessLevel}</p>
              {typeof widgets.evidenceCoveragePercent === 'number' && (
                <p className="text-[11px] text-muted mt-0.5">
                  {widgets.evidenceCoveragePercent}% verified · {widgets.selfAssessedScore ?? widgets.readinessScore}% self-rated
                </p>
              )}
            </div>
          </Card>

          <Card className="flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted">
              <span>Skills Completed</span>
              <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
            </div>
            <div className="mt-4">
              <p className="text-3xl font-extrabold text-primary">
                {widgets.skillsCompleted}{' '}
                <span className="text-lg font-semibold text-muted">/ {widgets.totalSkills}</span>
              </p>
              <p className="text-xs text-secondary mt-1">{widgets.skillsRemaining} skills remaining</p>
            </div>
          </Card>

          <Card className="flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted">
              <span>Roadmap Progress</span>
              <Map className="h-4 w-4 text-[#7766D8]" />
            </div>
            <div className="mt-4">
              <p className="text-3xl font-extrabold text-primary">{widgets.roadmapCompletion}%</p>
              <p className="text-xs text-secondary mt-1">5-phase learning plan</p>
            </div>
          </Card>

          <Card className="flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted">
              <span>Learning Streak</span>
              <Flame className="h-4 w-4 text-[#F9D83D]" />
            </div>
            <div className="mt-4">
              <p className="text-3xl font-extrabold text-primary">{widgets.learningStreak} days</p>
              <p className="text-xs text-secondary mt-1">Consistent weekly habit</p>
            </div>
          </Card>
        </div>

        <p className="flex items-center gap-2 text-xs text-muted pt-1">
          <Info className="h-3.5 w-3.5 text-[#39B8A5] shrink-0" />
          <span>{readiness.disclaimer}</span>
        </p>

        {readiness.explanations && readiness.explanations.length > 0 && (
          <Card className="bg-canvas/70 border border-borderc p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                Why Your Readiness Score Looks Like This
              </span>
              {readiness.biggestGap && (
                <Badge variant="amber">
                  Biggest Gap: {readiness.biggestGap.skillName}
                </Badge>
              )}
            </div>
            <ul className="space-y-1 text-xs text-secondary list-disc pl-4">
              {readiness.explanations.map((ex, i) => (
                <li key={i}>{ex}</li>
              ))}
            </ul>
          </Card>
        )}
      </section>

      {/* SECTION 3 — CONTINUE LEARNING (Single Focused Next Step Card) */}
      <section aria-label="Continue Learning">
        <div className="rounded-3xl bg-[#F9D83D] text-[#171717] p-6 sm:p-8 shadow-glow relative overflow-hidden">
          <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-[#FFF3A6]/70" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#171717] text-white px-3 py-1 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5 text-[#F9D83D]" /> Continue Learning · Your Next Step
              </span>

              <h2 className="text-2xl sm:text-3xl font-extrabold">{nextBestAction.title}</h2>
              <p className="text-sm sm:text-base text-[#171717]/85 leading-relaxed">
                {nextBestAction.whyItMatters}
              </p>

              <div className="flex flex-wrap items-center gap-6 pt-1 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4" /> Est. {nextBestAction.estimatedTime}
                </span>
                {continueLearning && (
                  <span>
                    Current milestone: {continueLearning.phase} ({widgets.roadmapCompletion}% done)
                  </span>
                )}
              </div>
            </div>

            <Link to={nextBestAction.targetPath} className="shrink-0">
              <Button variant="secondary" size="lg">
                Continue Learning <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 4 — MY DAILY GROWTH (Progressive Disclosure) */}
      {dailyGrowth && (
        <section aria-label="My Daily Growth" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-primary">My Daily Growth</h2>
              <p className="text-sm text-secondary mt-0.5">
                Level {dailyGrowth.levelInfo.level} ({dailyGrowth.levelInfo.title}) · {dailyGrowth.weeklyConsistencyPercent}% weekly consistency
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/arena">
                <Button variant="outline" size="sm">
                  <Code2 className="h-3.5 w-3.5" /> Open Arena
                </Button>
              </Link>
              <Link to="/growth">
                <Button variant="outline" size="sm">
                  Full Streak & XP Log <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-canvas border border-borderc p-3">
                  <span className="text-[11px] font-bold uppercase text-muted flex items-center gap-1">
                    <Flame className="h-3.5 w-3.5 text-[#F9D83D]" /> Streak
                  </span>
                  <p className="text-xl font-extrabold text-primary mt-1">{dailyGrowth.currentStreak}d</p>
                </div>
                <div className="rounded-xl bg-canvas border border-borderc p-3">
                  <span className="text-[11px] font-bold uppercase text-muted flex items-center gap-1">
                    <Zap className="h-3.5 w-3.5 text-[#7766D8]" /> Total XP
                  </span>
                  <p className="text-xl font-extrabold text-primary mt-1">{dailyGrowth.xpTotal}</p>
                </div>
                <div className="rounded-xl bg-canvas border border-borderc p-3">
                  <span className="text-[11px] font-bold uppercase text-muted">Coding Solved</span>
                  <p className="text-xl font-extrabold text-primary mt-1">{dailyGrowth.codingSolvedCount}</p>
                </div>
                <div className="rounded-xl bg-canvas border border-borderc p-3">
                  <span className="text-[11px] font-bold uppercase text-muted">Active Days</span>
                  <p className="text-xl font-extrabold text-primary mt-1">{dailyGrowth.weeklyActiveDays}/7</p>
                </div>
              </div>

              {dailyGrowth.nextCodingChallenge && (
                <div className="rounded-xl border border-borderc bg-canvas p-3 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="text-[11px] font-bold uppercase text-muted">Next Coding Challenge</p>
                    <p className="font-bold text-primary">{dailyGrowth.nextCodingChallenge.title}</p>
                  </div>
                  <Link to="/arena" className="font-bold text-[#7766D8] hover:underline shrink-0">
                    Solve →
                  </Link>
                </div>
              )}

              {dailyGrowth.recentAchievements.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {dailyGrowth.recentAchievements.map((b) => (
                    <Badge key={b.badge_key} variant="yellow">
                      <Award className="h-3 w-3" /> {b.title}
                    </Badge>
                  ))}
                </div>
              )}
            </Card>

            <Card className="lg:col-span-8 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-primary">Today’s 3 Daily Missions</h3>
                <Badge variant="violet">
                  {dailyGrowth.missions.filter((m) => m.completed).length}/3 Done
                </Badge>
              </div>
              <div className="space-y-2.5">
                {dailyGrowth.missions.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      m.completed ? 'border-[#16A34A]/35 bg-[#16A34A]/10' : 'border-borderc bg-canvas/60'
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="neutral">{m.missionType}</Badge>
                        <Badge variant="yellow">+{m.xpReward} XP</Badge>
                        <span className="text-[11px] text-muted">{m.durationMinutes} min</span>
                      </div>
                      <p className={`text-sm font-bold mt-1 ${m.completed ? 'line-through text-secondary' : 'text-primary'}`}>
                        {m.title}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link to={m.targetPath}>
                        <Button size="sm" variant="outline">Open</Button>
                      </Link>
                      <Button
                        size="sm"
                        variant={m.completed ? 'outline' : 'primary'}
                        disabled={m.completed}
                        onClick={() => handleCompleteMission(m.id)}
                      >
                        {m.completed ? 'Done' : 'Complete'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </section>
      )}

      {/* SECTION 5 — YOUR CAREER ROADMAP (Next 3 Milestones Only) */}
      <section aria-label="Your Career Roadmap" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-primary">Your Career Roadmap</h2>
            <p className="text-sm text-secondary mt-0.5">Next upcoming milestones for {activeRole.roleName}</p>
          </div>
          <Link to="/roadmap">
            <Button variant="outline" size="sm">
              View Full Roadmap <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>

        {upcomingMilestones.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-3">
            {upcomingMilestones.slice(0, 3).map((m) => (
              <Card key={m.id} interactive className="flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="violet">{m.phase}</Badge>
                    <span className="text-xs text-muted">{m.duration}</span>
                  </div>
                  <h3 className="text-base font-bold text-primary pt-1">{m.title}</h3>
                  <p className="text-xs sm:text-sm text-secondary line-clamp-2">{m.whatYouWillLearn}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-borderc flex items-center justify-between">
                  <span className="text-xs font-medium text-muted">
                    {m.unlocked ? 'Ready to learn' : 'Unlocks after prior phase'}
                  </span>
                  <Link to="/roadmap" className="text-xs font-bold text-[#7766D8] hover:underline">
                    Open →
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Award className="h-6 w-6 text-[#16A34A]" />
              <div>
                <p className="text-base font-bold text-primary">All 5 roadmap phases completed!</p>
                <p className="text-xs text-secondary">Move to Internship Readiness for applications & mock interviews.</p>
              </div>
            </div>
            <Link to="/internship">
              <Button size="sm">Open Internship Center</Button>
            </Link>
          </Card>
        )}
      </section>

      {/* SECTION 5 — RECOMMENDED ACTIONS (2–3 Priorities) & ORGANIZED TOOL CATEGORIES */}
      <section aria-label="Recommended Actions" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-primary">Recommended Actions</h2>
            <p className="text-sm text-secondary mt-0.5">Top skill priorities based on your current gaps</p>
          </div>
          <Link to="/assessment">
            <Button variant="outline" size="sm">
              View All Skills <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {recommendations.nextSkills.slice(0, 3).map((rec) => (
            <Card key={rec.id} interactive className="flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={rec.importanceLevel === 'Essential' ? 'rose' : 'yellow'}>
                    {rec.importanceLevel}
                  </Badge>
                  <span className="text-xs text-muted">{rec.estimatedDuration}</span>
                </div>
                <h3 className="text-base font-bold text-primary pt-1">{rec.skillName}</h3>
                <p className="text-xs sm:text-sm text-secondary line-clamp-2">{rec.whyNow}</p>
              </div>

              <div className="mt-5 pt-4 border-t border-borderc flex items-center justify-between">
                <span className="text-xs text-muted">{rec.category}</span>
                <Link to={`/skills/${rec.id}`} className="text-xs font-bold text-[#7766D8] hover:underline">
                  Start Lesson →
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Organized Tool Categories (Clean 4-Group Directory) */}
      <section aria-label="Career Tools Directory" className="space-y-4">
        <div>
          <h2 className="text-xl font-extrabold text-primary">Explore Workspace Tools</h2>
          <p className="text-sm text-secondary mt-0.5">Every tool organized by what you want to accomplish</p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {TOOL_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Card key={cat.title} className="flex flex-col justify-between">
                <div className="flex items-start gap-4">
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${cat.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-primary">{cat.title}</h3>
                    <p className="text-xs sm:text-sm text-secondary mt-1">{cat.desc}</p>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-borderc flex flex-wrap gap-3">
                  {cat.links.map((lnk) => (
                    <Link
                      key={lnk.to}
                      to={lnk.to}
                      className="text-xs font-bold text-primary hover:text-[#7766D8] inline-flex items-center gap-1"
                    >
                      {lnk.label} <ArrowRight className="h-3 w-3" />
                    </Link>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* SECTION 6 — WEEKLY ACTIVITY */}
      <section aria-label="Weekly Activity">
        <Card className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl font-extrabold text-primary">Weekly Activity</h2>
              <p className="text-sm text-secondary mt-0.5">Study minutes logged across the last 7 days</p>
            </div>
            <Link to="/weekly-planner">
              <Button variant="outline" size="sm">
                Open Weekly Planner <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyActivity} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="weeklyWarmFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F9D83D" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#F9D83D" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(102,102,102,0.14)" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#666666' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#666666' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="minutes"
                  name="Minutes Studied"
                  stroke="#171717"
                  strokeWidth={2.5}
                  fill="url(#weeklyWarmFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </section>
    </div>
  );
}
