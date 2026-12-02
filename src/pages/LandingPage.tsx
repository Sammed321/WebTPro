import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Compass,
  FolderGit2,
  GitCompare,
  Layers,
  Map,
  Sparkles,
  Target,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { CareerRole } from '../types';
import { Footer, PublicNavbar } from '../components/layout/AppShell';
import { CareerJourneyHero } from '../components/landing/CareerJourneyHero';
import { Badge, Button, Card } from '../components/ui/Primitives';

const SAMPLE_TESTIMONIALS = [
  {
    name: 'Riya Deshmukh',
    meta: '2nd Year B.Tech CSE · Sample Student Story',
    quote:
      'I kept jumping between random YouTube playlists. Seeing my weighted readiness at 38% and focusing only on SQL, Express, and Git helped me ship two real projects.',
  },
  {
    name: 'Karan Mehta',
    meta: '1st Year MCA · Sample Student Story',
    quote:
      'Comparing Data Analyst vs AI/ML Engineer side-by-side made it obvious where to start first. Having verified official docs in one place saved hours.',
  },
  {
    name: 'Sneha Kulkarni',
    meta: '2nd Year IT · Sample Student Story',
    quote:
      'The Internship Readiness Center broke down my resume, GitHub repos, and DSA topics into small weekly checkboxes instead of feeling overwhelming.',
  },
];

const FAQS = [
  {
    q: 'How is the Readiness Score calculated?',
    a: 'Every role skill carries an importance weight (Essential = 3, Important = 2, Optional = 1) and your self-assessed proficiency maps to 0% (Not Started), 35% (Currently Learning), 65% (Familiar), or 100% (Proficient). Your score equals Sum(Weight × Proficiency) / Sum(Weights).',
  },
  {
    q: 'Does a high Readiness Score guarantee an internship?',
    a: 'No. The Readiness Score is an indicative learning-progress metric designed to highlight missing skills and guide study priorities — not a guarantee of placement or a formal measure of competence.',
  },
  {
    q: 'Is this useful for 1st-year students with zero experience?',
    a: 'Yes! You can filter Beginner-Friendly roles like Frontend Developer, Data Analyst, or UI/UX Designer, start at 0%, and follow Phase 1 Foundations tailored to your weekly available study hours.',
  },
  {
    q: 'How do personalized recommendations work?',
    a: 'CareerPath AI uses a transparent deterministic rule-based skill-graph engine that ranks unmastered skills by importance weight, difficulty tier, and current momentum—plus aligns projects by tech stack overlap.',
  },
];

export function LandingPage() {
  const { user, loginDemo } = useAuth();
  const navigate = useNavigate();
  const [roles, setRoles] = useState<CareerRole[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    api.roles
      .list()
      .then((res) => setRoles(res.roles.slice(0, 6)))
      .catch(() => {});
  }, []);

  const handleBuildRoadmap = async () => {
    if (user) {
      navigate('/roadmap');
    } else {
      navigate('/auth?mode=signup');
    }
  };

  const handleTryDemo = async () => {
    await loginDemo();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-canvas text-primary">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden grid-backdrop border-b border-borderc/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-16 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7 space-y-6"
            >
              <Badge variant="violet" className="px-3 py-1">
                <Sparkles className="h-3.5 w-3.5" /> Built for 1st & 2nd Year Tech Students
              </Badge>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
                Your Tech Career Starts With a <span className="gradient-text">Clear Roadmap.</span>
              </h1>

              <p className="max-w-2xl text-base sm:text-lg text-secondary leading-relaxed">
                Discover your ideal tech role, identify your skill gaps, and build a personalized roadmap to become
                internship-ready.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to="/roles">
                  <Button size="lg">
                    <Compass className="h-4 w-4" /> Explore Career Paths
                  </Button>
                </Link>
                <Button variant="outline" size="lg" onClick={handleBuildRoadmap}>
                  Build My Roadmap <ArrowRight className="h-4 w-4" />
                </Button>
                {!user && (
                  <Button variant="ghost" size="lg" onClick={handleTryDemo}>
                    Try Sample Demo
                  </Button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Weighted Skill-Gap Math
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-cyan-400" /> Verified Official Docs Only
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-violet-400" /> Persisted Progress Tracking
                </span>
              </div>
            </motion.div>

            <div className="lg:col-span-5">
              <CareerJourneyHero />
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Statistics Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 -mt-8 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { value: '12', label: 'Curated Tech Career Paths', accent: 'text-violet-400' },
            { value: '140', label: 'Weighted Role Skills Mapped', accent: 'text-indigo-400' },
            { value: '5 Phases', label: 'Adaptive Roadmap Structure', accent: 'text-cyan-400' },
            { value: '41+', label: 'Verified Learning Resources', accent: 'text-emerald-400' },
          ].map((stat) => (
            <Card key={stat.label} className="text-center py-6 bg-surface/95 backdrop-blur-xl">
              <div className={`text-2xl sm:text-3xl font-extrabold ${stat.accent}`}>{stat.value}</div>
              <div className="mt-1 text-xs sm:text-sm text-secondary font-medium">{stat.label}</div>
            </Card>
          ))}
        </div>
      </section>

      {/* Popular Career Paths */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <Badge variant="cyan">12 Career Tracks</Badge>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight">Popular Career Paths</h2>
            <p className="mt-1 text-secondary">
              Explore structured skill expectations, internship tasks, and beginner projects across engineering & data.
            </p>
          </div>
          <Link to="/roles">
            <Button variant="outline" size="sm">
              View All 12 Roles <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {roles.map((role) => (
            <Card key={role.id} interactive className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <Badge variant="violet">{role.category}</Badge>
                  <span className="text-xs text-muted font-medium">{role.estimatedDuration}</span>
                </div>
                <h3 className="text-lg font-semibold text-primary">{role.roleName}</h3>
                <p className="mt-2 text-sm text-secondary line-clamp-2">{role.description}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {role.requiredSkills.slice(0, 4).map((sk) => (
                    <span
                      key={sk.id}
                      className="rounded-md bg-elevated px-2 py-0.5 text-xs text-secondary border border-borderc"
                    >
                      {sk.skillName}
                    </span>
                  ))}
                  {role.skillCount > 4 && (
                    <span className="text-xs text-muted px-1 py-0.5">+{role.skillCount - 4} more</span>
                  )}
                </div>
              </div>
              <div className="mt-5 pt-4 border-t border-borderc flex items-center justify-between">
                <Badge
                  variant={
                    role.difficulty === 'Beginner-Friendly'
                      ? 'emerald'
                      : role.difficulty === 'Intermediate'
                        ? 'cyan'
                        : 'amber'
                  }
                >
                  {role.difficulty}
                </Badge>
                <Link
                  to={`/roles?highlight=${role.id}`}
                  className="text-xs font-semibold text-violet-400 hover:text-violet-300 inline-flex items-center gap-1"
                >
                  Explore Role <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y border-borderc/70 bg-surface/40 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <Badge variant="violet">How It Works</Badge>
            <h2 className="mt-3 text-2xl sm:text-3xl font-bold">From Confusion to Structured Execution</h2>
            <p className="mt-2 text-secondary">
              Four connected steps turn vague career advice into a measurable weekly learning plan.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: '01',
                icon: Compass,
                title: 'Pick & Compare Roles',
                desc: 'Compare 12 real tech career paths side-by-side by overlap, difficulty, and preparation hours.',
              },
              {
                step: '02',
                icon: Layers,
                title: 'Assess Your Skills',
                desc: 'Mark each skill as Not Started, Currently Learning, Familiar, or Proficient with instant math.',
              },
              {
                step: '03',
                icon: Map,
                title: 'Follow Adaptive Roadmap',
                desc: 'Get a 5-phase timeline scaled to your available weekly hours and missing essential skills.',
              },
              {
                step: '04',
                icon: Briefcase,
                title: 'Ship & Prep Internships',
                desc: 'Build skill-matched projects and complete your resume, GitHub, and DSA checklists.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.step} className="relative">
                  <span className="text-xs font-mono font-bold text-cyan-400">{item.step}</span>
                  <div className="mt-3 mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-primary">{item.title}</h3>
                  <p className="mt-1.5 text-sm text-secondary leading-relaxed">{item.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Platform Features */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-20">
        <div className="max-w-2xl mb-10">
          <Badge variant="cyan">Platform Capabilities</Badge>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold">Everything Needed to Plan Early</h2>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: BarChart3,
              title: 'Transparent Readiness Engine',
              desc: 'Weighted scoring formula clearly exposes strongest/weakest categories and critical missing essentials.',
            },
            {
              icon: GitCompare,
              title: 'Side-by-Side Role Comparator',
              desc: 'Compare any two career paths to see shared foundational skills versus role-specific specializations.',
            },
            {
              icon: Map,
              title: '5-Phase Dynamic Roadmaps',
              desc: 'Phases adapt automatically when you update skill proficiencies or change weekly study hours.',
            },
            {
              icon: BookOpen,
              title: 'Verified Resource Library',
              desc: 'Curated official documentation, MDN, Kaggle, SQLBolt, TryHackMe, and Figma links with bookmarks.',
            },
            {
              icon: FolderGit2,
              title: 'Project Recommendation Engine',
              desc: 'Recommends Beginner, Intermediate, and Advanced projects scored against skills you already know.',
            },
            {
              icon: Target,
              title: 'Internship Readiness Center',
              desc: 'Persistent trackers for ATS resumes, GitHub portfolio polish, DSA patterns, and core CS subjects.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <Card key={feat.title} interactive>
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-primary">{feat.title}</h3>
                <p className="mt-1.5 text-sm text-secondary">{feat.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Sample Testimonials */}
      <section className="border-y border-borderc/70 bg-surface/40 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
            <div>
              <Badge variant="amber">Sample Content · Illustrative Stories</Badge>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold">How Students Use CareerPath AI</h2>
            </div>
            <span className="text-xs text-muted">
              Note: Testimonials below are illustrative sample stories for platform demonstration.
            </span>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {SAMPLE_TESTIMONIALS.map((t) => (
              <Card key={t.name} className="flex flex-col justify-between">
                <p className="text-sm text-secondary leading-relaxed">"{t.quote}"</p>
                <div className="mt-5 pt-4 border-t border-borderc">
                  <p className="text-sm font-semibold text-primary">{t.name}</p>
                  <p className="text-xs text-muted">{t.meta}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-4 sm:px-6 py-20">
        <div className="text-center mb-10">
          <Badge variant="violet">FAQ</Badge>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold">Frequently Asked Questions</h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="rounded-2xl border border-borderc bg-surface overflow-hidden">
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left font-medium text-primary hover:bg-elevated/40 transition"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`h-4 w-4 text-secondary transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && <div className="px-5 pb-4 text-sm text-secondary leading-relaxed">{item.a}</div>}
              </div>
            );
          })}
        </div>
      </section>

      <Footer />
    </div>
  );
}
