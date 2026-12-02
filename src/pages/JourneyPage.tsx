import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Circle, Route } from 'lucide-react';
import { api } from '../lib/api';
import type { DashboardData } from '../types';
import { Badge, Button, Card, PageLoader } from '../components/ui/Primitives';

export function JourneyPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.dashboard
      .get()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) return <PageLoader label="Loading your 10-step career journey..." />;

  const { user, activeRole, widgets, readiness, nextBestAction } = data;
  const assessedCount = readiness.counts.proficient + readiness.counts.familiar + readiness.counts.learning;

  const steps = [
    {
      num: 1,
      title: 'Welcome to CareerPath AI',
      why: 'Start in Guided Mode so every screen focuses on your next best step rather than noisy dashboards.',
      done: true,
      path: '/help',
      cta: 'View Welcome Guide',
    },
    {
      num: 2,
      title: 'Tell us about yourself',
      why: 'Your academic year, branch, and weekly study hours calibrate realistic expectations.',
      done: Boolean(user.college && user.department),
      path: '/onboarding',
      cta: 'Update Onboarding Info',
    },
    {
      num: 3,
      title: 'Discover your interests',
      why: 'Narrow down broad tech areas (Web, AI/ML, Data, Cloud, Security, UI/UX) into concrete paths.',
      done: user.interests.length > 0 && user.onboardingCompleted,
      path: '/onboarding',
      cta: 'Refine Interests',
    },
    {
      num: 4,
      title: 'Explore technology careers',
      why: 'Read plain-English guides covering daily work, prerequisites, and beginner expectations.',
      done: user.onboardingCompleted,
      path: '/roles',
      cta: 'Open Career Explorer',
    },
    {
      num: 5,
      title: 'Select a target career',
      why: `Active target: ${activeRole.roleName}. Focusing on one path prevents tutorial hopping.`,
      done: Boolean(user.activeRoleId),
      path: `/roles/${activeRole.id}`,
      cta: 'Read Full Role Guide',
    },
    {
      num: 6,
      title: 'Complete a skill assessment',
      why: 'Identify what you already know vs what is missing so you never waste weeks re-learning basics.',
      done: assessedCount >= 3,
      path: '/assessment',
      cta: 'Open Skill Assessment',
    },
    {
      num: 7,
      title: 'Understand your skill gaps',
      why: `Current weighted readiness: ${widgets.readinessScore}% (${widgets.readinessLevel}). Focus first on Critical Essential skills.`,
      done: readiness.counts.assessmentVerified >= 1 || readiness.overallScore >= 25,
      path: '/skills',
      cta: 'Explore Skill Library',
    },
    {
      num: 8,
      title: 'Generate a personalized roadmap',
      why: 'Follow a 5-phase educational roadmap adapted to your skill gaps and weekly hours.',
      done: widgets.roadmapCompletion > 0 || assessedCount >= 1,
      path: '/roadmap',
      cta: 'Open My Roadmap',
    },
    {
      num: 9,
      title: 'Start the first learning milestone',
      why: 'Read lesson topics, check your knowledge with quizzes, and schedule tasks in your Weekly Planner.',
      done: widgets.roadmapCompletion >= 20 || widgets.skillsCompleted >= 1,
      path: nextBestAction.targetPath,
      cta: nextBestAction.ctaLabel,
    },
    {
      num: 10,
      title: 'Track progress and prepare for internships',
      why: 'Ship skill-matched projects and complete your ATS resume, GitHub portfolio, and interview prep.',
      done: widgets.readinessScore >= 71,
      path: '/internship',
      cta: 'Open Internship Readiness',
    },
  ];

  const firstIncompleteIdx = steps.findIndex((s) => !s.done);
  const completedCount = steps.filter((s) => s.done).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Badge variant="violet">
            <Route className="h-3.5 w-3.5" /> 10-Step Guided Mentor Map
          </Badge>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-primary">My Career Journey</h1>
          <p className="text-sm text-secondary mt-1">
            Always see where you are, why each step matters, and what happens next.
          </p>
        </div>

        <Badge variant="cyan" className="px-3 py-1.5 text-xs">
          {completedCount} of 10 steps completed
        </Badge>
      </div>

      <div className="space-y-3">
        {steps.map((st, idx) => {
          const isCurrent = idx === firstIncompleteIdx;
          return (
            <Card
              key={st.num}
              className={`p-4 sm:p-5 ${
                isCurrent
                  ? 'border-violet-500/50 bg-gradient-to-r from-violet-600/15 via-surface to-cyan-500/10'
                  : st.done
                    ? 'border-emerald-500/30'
                    : ''
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="mt-0.5 shrink-0">
                    {st.done ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    ) : (
                      <Circle className={`h-5 w-5 ${isCurrent ? 'text-violet-400' : 'text-muted'}`} />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-cyan-400">STEP {st.num}</span>
                      <h2 className="text-base font-bold text-primary">{st.title}</h2>
                      {isCurrent && <Badge variant="violet">You Are Here</Badge>}
                      {st.done && <Badge variant="emerald">Completed</Badge>}
                    </div>
                    <p className="text-xs sm:text-sm text-secondary mt-1">{st.why}</p>
                  </div>
                </div>

                <Link to={st.path} className="shrink-0">
                  <Button size="sm" variant={isCurrent ? 'primary' : 'outline'}>
                    {st.cta} <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
