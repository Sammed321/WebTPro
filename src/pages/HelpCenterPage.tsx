import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Compass, HelpCircle, Layers, Map, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Badge, Button, Card } from '../components/ui/Primitives';

export function HelpCenterPage() {
  const { user, loginDemo } = useAuth();
  const navigate = useNavigate();

  const handleSampleJourney = async () => {
    await loginDemo();
    navigate('/dashboard');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <Badge variant="cyan">
          <HelpCircle className="h-3.5 w-3.5" /> Help & Guidance Center
        </Badge>
        <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-primary">How Do I Get Started?</h1>
        <p className="text-sm text-secondary mt-1">
          A clear beginner-friendly guide explaining how CareerPath AI works and what to do at every stage.
        </p>
      </div>

      {/* 5-Step Interactive Walkthrough */}
      <Card className="space-y-4">
        <h2 className="text-lg font-bold text-primary">5-Step Quick Walkthrough</h2>
        <div className="space-y-3">
          {[
            {
              step: '1',
              icon: Compass,
              title: 'Where to select a career',
              desc: 'Open Career Explorer to read plain-English guides for all 12 roles (what they do, daily tasks, prerequisites, beginner expectations) and click "Set as Target Career".',
              to: '/roles',
              cta: 'Go to Career Explorer',
            },
            {
              step: '2',
              icon: Layers,
              title: 'How to assess your skills',
              desc: 'Open Skill Assessment and honestly mark what you already know. Open any skill in Skill Library to study topics, take a quick Knowledge Check quiz, and log practical exercises.',
              to: '/assessment',
              cta: 'Go to Skill Assessment',
            },
            {
              step: '3',
              icon: Sparkles,
              title: 'How to understand your Readiness Score',
              desc: 'Essential skills carry 3x weight, Important carry 2x, Optional carry 1x. Your score is an indicative guide showing what to learn next—not a guarantee of internship placement.',
              to: '/dashboard',
              cta: 'View Dashboard',
            },
            {
              step: '4',
              icon: Map,
              title: 'How to follow your educational roadmap',
              desc: 'In My Roadmap, click "Start Learning" on any unlocked phase to view topics, recommended study order, exercises, and mini-projects, then schedule sessions in Weekly Planner.',
              to: '/roadmap',
              cta: 'Open My Roadmap',
            },
            {
              step: '5',
              icon: BookOpen,
              title: 'How to track progress & prepare for internships',
              desc: 'Build skill-matched projects in My Projects, then complete Resume, GitHub, and Interview checklists in Career Preparation.',
              to: '/internship',
              cta: 'Open Internship Readiness',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-borderc bg-elevated/55 p-4"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-primary">
                      {item.step}. {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-secondary mt-0.5">{item.desc}</p>
                  </div>
                </div>
                <Link to={item.to} className="shrink-0">
                  <Button variant="outline" size="sm">
                    {item.cta} <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Guided vs Advanced + Sample Student Journey */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <h3 className="text-base font-bold text-primary mb-2">Guided Mode vs Advanced Mode</h3>
          <p className="text-xs sm:text-sm text-secondary leading-relaxed">
            <strong>Guided Mode</strong> (default for new students) keeps the dashboard focused on one Next Action,
            step-by-step instructions, and plain terminology. Switch to <strong>Advanced Mode</strong> anytime from the
            top bar or Settings to unlock category analytics charts and validation breakdowns.
          </p>
        </Card>

        <Card className="flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-primary mb-2">Sample Student Journey & Onboarding</h3>
            <p className="text-xs sm:text-sm text-secondary leading-relaxed">
              Want to explore an illustrative 2nd-year student profile or re-run the 7-step setup wizard?
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {user ? (
              <Link to="/onboarding">
                <Button size="sm">Re-run 7-Step Onboarding</Button>
              </Link>
            ) : (
              <Button size="sm" onClick={handleSampleJourney}>
                Try Sample Student Journey
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
