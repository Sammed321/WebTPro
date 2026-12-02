import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  Layers,
  Lock,
  Map,
  Menu,
  Moon,
  Play,
  Search,
  Sparkles,
  Sun,
  Target,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { CareerRole } from '../types';
import { CareerJourneyHero } from '../components/landing/CareerJourneyHero';
import { AnimatedCounter, Badge, Button, Card } from '../components/ui/Primitives';

const ROADMAP_PREVIEW_NODES = [
  {
    id: 'prog',
    title: 'Programming Fundamentals',
    state: 'completed',
    duration: '2 weeks',
    desc: 'Learn variables, conditionals, loops, functions, and structured problem solving without overwhelm.',
    skills: ['Logic & Loops', 'Functions', 'Debugging Basics'],
  },
  {
    id: 'web',
    title: 'HTML, CSS and JavaScript',
    state: 'completed',
    duration: '4 weeks',
    desc: 'Build semantic web pages, responsive Flexbox/Grid layouts, DOM interactions, and async Fetch API calls.',
    skills: ['Semantic HTML5', 'CSS Grid & Flexbox', 'ES6+ JavaScript'],
  },
  {
    id: 'react',
    title: 'Frontend Framework',
    state: 'current',
    duration: '3 weeks',
    desc: 'Master React components, hooks, client-side routing, and type-safe interfaces with TypeScript.',
    skills: ['React Hooks', 'TypeScript', 'Component State'],
  },
  {
    id: 'backend',
    title: 'Backend Development',
    state: 'locked',
    duration: '3 weeks',
    desc: 'Design clean REST APIs with Node.js, Express, schema validation, and password-hashed authentication.',
    skills: ['Node.js', 'Express.js', 'REST APIs & Auth'],
  },
  {
    id: 'db',
    title: 'Database',
    state: 'locked',
    duration: '2 weeks',
    desc: 'Model relational tables with foreign keys, joins, and indexes in SQL & PostgreSQL.',
    skills: ['SQL Joins', 'PostgreSQL', 'Schema Design'],
  },
  {
    id: 'proj',
    title: 'Full Stack Projects',
    state: 'locked',
    duration: '3 weeks',
    desc: 'Combine frontend, API, and database into real student-focused projects with clean Git history.',
    skills: ['End-to-End Integration', 'Deployment', 'Testing'],
  },
  {
    id: 'port',
    title: 'Portfolio',
    state: 'locked',
    duration: '1 week',
    desc: 'Polish GitHub pinned repos, screenshots, live links, and concise architecture READMEs.',
    skills: ['GitHub READMEs', 'Live Demos', 'Case Notes'],
  },
  {
    id: 'intern',
    title: 'Internship Preparation',
    state: 'locked',
    duration: '2 weeks',
    desc: 'Complete 1-page ATS resume checklists, DSA patterns, Core CS revision, and mock interviews.',
    skills: ['ATS Resume', 'DSA Patterns', 'Mock Interviews'],
  },
];

const CURATED_LANDING_RESOURCES = [
  {
    name: 'MDN Web Docs',
    platform: 'Mozilla MDN',
    category: 'Web Development',
    difficulty: 'Beginner',
    duration: 'Self-paced reference',
    desc: 'Authoritative guides for HTML, CSS, JavaScript, HTTP, and browser APIs.',
    url: 'https://developer.mozilla.org/',
  },
  {
    name: 'CS50x Introduction to CS',
    platform: 'Harvard CS50',
    category: 'Programming',
    difficulty: 'Beginner',
    duration: '8–10 weeks',
    desc: 'Foundational programming, memory, algorithms, Python, and SQL from first principles.',
    url: 'https://cs50.harvard.edu/',
  },
  {
    name: 'NeetCode Practice Roadmap',
    platform: 'NeetCode',
    category: 'Data Structures and Algorithms',
    difficulty: 'Intermediate',
    duration: '6–8 weeks',
    desc: 'Pattern-driven arrays, hashing, trees, graphs, and dynamic programming practice.',
    url: 'https://neetcode.io/',
  },
  {
    name: 'Kaggle Learn Micro-Courses',
    platform: 'Kaggle',
    category: 'Artificial Intelligence',
    difficulty: 'Beginner',
    duration: '4–6 hours each',
    desc: 'Interactive Python, Pandas, Data Visualization, and Intro to Machine Learning notebooks.',
    url: 'https://www.kaggle.com/learn',
  },
  {
    name: 'TryHackMe Security Paths',
    platform: 'TryHackMe',
    category: 'Cybersecurity',
    difficulty: 'Beginner',
    duration: 'Self-paced labs',
    desc: 'Hands-on browser labs covering networking, Linux CLI, SOC logs, and web security.',
    url: 'https://tryhackme.com/',
  },
  {
    name: 'Figma Learn & Help Center',
    platform: 'Figma',
    category: 'UI/UX Design',
    difficulty: 'Beginner',
    duration: '2–3 weeks',
    desc: 'Official tutorials on Auto Layout, components, design systems, and prototyping.',
    url: 'https://help.figma.com/',
  },
  {
    name: 'AWS Skill Builder & Training',
    platform: 'AWS Training',
    category: 'Cloud Computing',
    difficulty: 'Intermediate',
    duration: '4–6 weeks',
    desc: 'Core cloud architecture modules covering IAM, VPC networking, compute, and storage.',
    url: 'https://aws.amazon.com/training/',
  },
];

const LANDING_RESOURCE_CATS = [
  'All',
  'Programming',
  'Web Development',
  'Data Structures and Algorithms',
  'Artificial Intelligence',
  'Cybersecurity',
  'UI/UX Design',
  'Cloud Computing',
];

const DEMO_TESTIMONIALS = [
  {
    initials: 'RD',
    name: 'Riya Deshmukh',
    meta: '2nd Year B.Tech CSE · Demo Student Story',
    journey: 'Beginner → Frontend Developer Track',
    quote:
      'I used to switch tutorials every week. Having one clear Next Step card and seeing why JavaScript comes before React gave me real momentum.',
  },
  {
    initials: 'KM',
    name: 'Karan Mehta',
    meta: '1st Year MCA · Demo Student Story',
    journey: 'Undecided → Data Analyst Track',
    quote:
      'The 11-section career guides explained what analysts actually do every day in plain English—no hype, just clear skills and realistic projects.',
  },
  {
    initials: 'SK',
    name: 'Sneha Kulkarni',
    meta: '2nd Year IT · Demo Student Story',
    journey: 'Projects → Internship Readiness',
    quote:
      'Checking off the Weekly Planner and validating skills with mini-quizzes showed me exactly what to put on my GitHub before campus applications.',
  },
];

export function LandingPage() {
  const { user, loginDemo } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [roles, setRoles] = useState<CareerRole[]>([]);
  const [roleSearch, setRoleSearch] = useState('');
  const [roleCat, setRoleCat] = useState('All');
  const [selectedNodeId, setSelectedNodeId] = useState('react');
  const [resourceCat, setResourceCat] = useState('All');
  const [mobileMenu, setMobileMenu] = useState(false);

  useEffect(() => {
    api.roles
      .list()
      .then((res) => setRoles(res.roles))
      .catch(() => {});
  }, []);

  const filteredRoles = useMemo(() => {
    const q = roleSearch.trim().toLowerCase();
    return roles.filter((r) => {
      const catOk = roleCat === 'All' || r.category === roleCat;
      const qOk =
        !q ||
        r.roleName.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.requiredSkills.some((s) => s.skillName.toLowerCase().includes(q));
      return catOk && qOk;
    });
  }, [roles, roleSearch, roleCat]);

  const filteredResources = useMemo(() => {
    return CURATED_LANDING_RESOURCES.filter((r) => resourceCat === 'All' || r.category === resourceCat);
  }, [resourceCat]);

  const activeNode =
    ROADMAP_PREVIEW_NODES.find((n) => n.id === selectedNodeId) || ROADMAP_PREVIEW_NODES[2];

  const handleStartJourney = async () => {
    if (user) {
      navigate(user.onboardingCompleted ? '/dashboard' : '/onboarding');
    } else {
      navigate('/auth?mode=signup');
    }
  };

  const handleDemo = async () => {
    await loginDemo();
    navigate('/dashboard');
  };

  return (
    <div id="home" className="min-h-screen bg-canvas text-primary overflow-x-hidden">
      {/* KRUU-inspired Cream Canvas + Large Yellow Decorative Circle + Rounded Browser Panel */}
      <div className="relative pt-4 sm:pt-8 pb-16 px-3 sm:px-6 lg:px-10">
        {/* Large Decorative Yellow Circle behind top-left of browser frame */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 sm:h-96 sm:w-96 rounded-full bg-[#F9D83D]" />
        <div className="pointer-events-none absolute top-28 right-6 h-32 w-32 rounded-full bg-[#FFF3A6]/80 blur-xl" />

        {/* Main White Rounded Website Panel */}
        <div className="relative mx-auto max-w-7xl browser-panel overflow-hidden">
          {/* Decorative Bottom-Right Yellow Corner Accent */}
          <div className="pointer-events-none absolute -bottom-12 -right-12 h-40 w-72 -rotate-12 bg-[#F9D83D]/85 hidden md:block" />

          {/* Navigation Bar inside White Panel */}
          <header className="relative z-20 border-b border-borderc/80 px-4 sm:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <div className="hidden sm:flex items-center gap-1.5 mr-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#F9D83D]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#EAEAEA]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#EAEAEA]" />
              </div>
              <Link to="/" className="flex items-center gap-2 font-display font-extrabold text-base sm:text-lg tracking-tight whitespace-nowrap">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F9D83D] text-[#171717] shrink-0">
                  <Sparkles className="h-4 w-4" />
                </span>
                <span>CareerPath AI</span>
              </Link>
            </div>

            <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-secondary">
              <a href="#home" className="text-primary font-semibold border-b-2 border-[#F9D83D] pb-0.5">
                Home
              </a>
              <a href="#explore-careers" className="hover:text-primary transition">
                Explore Careers
              </a>
              <a href="#how-it-works" className="hover:text-primary transition">
                How It Works
              </a>
              <a href="#learning-resources" className="hover:text-primary transition">
                Learning Resources
              </a>
              <a href="#about" className="hover:text-primary transition">
                About
              </a>
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                className="rounded-xl border border-borderc p-2 text-secondary hover:text-primary transition"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              {user ? (
                <Button size="sm" onClick={() => navigate('/dashboard')} className="whitespace-nowrap">
                  Dashboard <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <>
                  <Link to="/auth" className="hidden sm:inline-block">
                    <Button variant="outline" size="sm" className="border-[#F9D83D] whitespace-nowrap">
                      Login
                    </Button>
                  </Link>
                  <Link to="/auth?mode=signup">
                    <Button size="sm" className="whitespace-nowrap">Get Started</Button>
                  </Link>
                </>
              )}

              <button
                onClick={() => setMobileMenu((v) => !v)}
                aria-label="Toggle mobile menu"
                className="lg:hidden rounded-xl border border-borderc p-2 text-secondary"
              >
                {mobileMenu ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </header>

          {mobileMenu && (
            <div className="lg:hidden border-b border-borderc bg-surface px-5 py-4 space-y-2 text-sm">
              <a href="#explore-careers" onClick={() => setMobileMenu(false)} className="block py-1.5 font-medium">
                Explore Careers
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenu(false)} className="block py-1.5 font-medium">
                How It Works
              </a>
              <a href="#learning-resources" onClick={() => setMobileMenu(false)} className="block py-1.5 font-medium">
                Learning Resources
              </a>
              <a href="#about" onClick={() => setMobileMenu(false)} className="block py-1.5 font-medium">
                About
              </a>
              {!user && (
                <Link to="/auth" className="block py-1.5 font-semibold text-[#7766D8]">
                  Login
                </Link>
              )}
            </div>
          )}

          {/* Hero Section */}
          <div className="relative z-10 px-6 sm:px-10 lg:px-14 py-12 lg:py-16">
            <div className="grid gap-10 lg:grid-cols-12 items-center">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="lg:col-span-7 space-y-6"
              >
                <span className="inline-flex items-center gap-2 rounded-full bg-[#FFF3A6] px-3.5 py-1 text-xs font-bold tracking-wider uppercase text-[#171717]">
                  YOUR FUTURE STARTS HERE
                </span>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.06] text-primary">
                  BUILD YOUR
                  <br />
                  <span className="relative inline-block">
                    <span className="highlight-yellow">CAREER PATH</span>
                  </span>
                  <br />
                  WITH CONFIDENCE.
                </h1>

                <p className="max-w-xl text-base sm:text-lg text-secondary leading-relaxed">
                  Discover the right tech career, understand your skill gaps, and follow a personalized roadmap to become
                  internship-ready. Your journey from beginner to professional starts here.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <Button size="lg" onClick={handleStartJourney}>
                    Explore My Career Path <ArrowRight className="h-4 w-4" />
                  </Button>

                  <a
                    href="#how-it-works"
                    className="inline-flex items-center gap-2.5 text-sm font-semibold text-primary hover:opacity-80 transition"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#F9D83D] bg-[#FFFBEA] text-[#171717]">
                      <Play className="h-4 w-4 fill-current ml-0.5" />
                    </span>
                    See How It Works
                  </a>

                  {!user && (
                    <button
                      type="button"
                      onClick={handleDemo}
                      className="text-xs font-semibold text-[#7766D8] hover:underline"
                    >
                      Try Sample Demo →
                    </button>
                  )}
                </div>

                <p className="text-xs font-medium text-muted pt-1">
                  Designed for students. Built for real-world careers.
                </p>
              </motion.div>

              <div className="lg:col-span-5">
                <CareerJourneyHero />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* B. Statistics Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-16">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          <Card className="text-center py-6">
            <div className="text-3xl font-extrabold text-primary font-display">
              <AnimatedCounter target={12} suffix="+" />
            </div>
            <p className="mt-1 text-sm font-semibold text-secondary">Career Paths</p>
          </Card>
          <Card className="text-center py-6">
            <div className="text-3xl font-extrabold text-[#7766D8] font-display">
              <AnimatedCounter target={140} suffix="+" />
            </div>
            <p className="mt-1 text-sm font-semibold text-secondary">Technical Skills</p>
          </Card>
          <Card className="text-center py-6">
            <div className="text-3xl font-extrabold text-[#39B8A5] font-display">
              <AnimatedCounter target={5} suffix=" Phases" />
            </div>
            <p className="mt-1 text-sm font-semibold text-secondary">Personalized Roadmaps</p>
          </Card>
          <Card className="text-center py-6">
            <div className="text-3xl font-extrabold text-[#16A34A] font-display">Live</div>
            <p className="mt-1 text-sm font-semibold text-secondary">Progress Tracking</p>
          </Card>
        </div>
      </section>

      {/* C. How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge variant="yellow">HOW IT WORKS</Badge>
          <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">
            Four Simple Steps From Zero Confusion to Action
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              num: '01',
              icon: Sparkles,
              title: 'Discover Your Interests',
              desc: 'Identify your interests, academic background, and career preferences in 2 minutes.',
            },
            {
              num: '02',
              icon: Compass,
              title: 'Choose Your Career',
              desc: 'Explore 12 detailed technology career guides with daily tasks and realistic expectations.',
            },
            {
              num: '03',
              icon: Layers,
              title: 'Analyze Your Skills',
              desc: 'Evaluate your current knowledge, verify with quizzes, and spot critical skill gaps.',
            },
            {
              num: '04',
              icon: Target,
              title: 'Follow Your Roadmap',
              desc: 'Learn step-by-step, practice, build projects, and prepare confidently for internships.',
            },
          ].map((st) => {
            const Icon = st.icon;
            return (
              <Card key={st.num} interactive className="relative">
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F9D83D] text-[#171717] font-bold">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-display text-2xl font-extrabold text-borderc">{st.num}</span>
                </div>
                <h3 className="text-base font-bold text-primary">{st.title}</h3>
                <p className="mt-1.5 text-sm text-secondary leading-relaxed">{st.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* D. Explore Career Paths */}
      <section id="explore-careers" className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <Badge variant="violet">12 TECH CAREERS</Badge>
            <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight">Explore Career Paths</h2>
            <p className="mt-1 text-secondary">
              Search or filter by domain to inspect required skills, duration, and beginner friendliness.
            </p>
          </div>
          <Link to="/roles">
            <Button variant="outline" size="sm">
              Compare Two Roles <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {/* Search + Category Pills */}
        <div className="flex flex-col md:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <input
              value={roleSearch}
              onChange={(e) => setRoleSearch(e.target.value)}
              placeholder="Search roles or skills (React, Python, SQL, Cybersecurity, UI/UX...)"
              className="w-full rounded-2xl border border-borderc bg-surface pl-10 pr-4 py-2.5 text-sm text-primary placeholder:text-muted focus:border-[#F9D83D] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Web & Mobile', 'AI & Data', 'Cloud & Security', 'Design & Core SWE'].map((cat) => (
              <button
                key={cat}
                onClick={() => setRoleCat(cat)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  roleCat === cat
                    ? 'bg-[#F9D83D] text-[#171717]'
                    : 'bg-surface text-secondary border border-borderc hover:text-primary'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredRoles.map((role) => (
            <Card key={role.id} interactive className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <Badge variant={role.difficulty === 'Beginner-Friendly' ? 'emerald' : 'yellow'}>
                    {role.difficulty}
                  </Badge>
                  <span className="text-xs text-muted inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {role.estimatedDuration}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-primary">{role.roleName}</h3>
                <p className="mt-1.5 text-sm text-secondary line-clamp-2">{role.description}</p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {role.requiredSkills.slice(0, 4).map((sk) => (
                    <span
                      key={sk.id}
                      className="rounded-lg bg-elevated px-2.5 py-0.5 text-xs font-medium text-primary border border-borderc"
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
                <span className="text-xs font-medium text-secondary">{role.category}</span>
                <Link to={`/roles/${role.id}`}>
                  <Button size="sm" variant="outline">
                    Explore Career <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* E. Interactive Roadmap Preview */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <Card className="p-6 sm:p-10 rounded-[28px]">
          <div className="max-w-2xl mb-8">
            <Badge variant="cyan">INTERACTIVE ROADMAP PREVIEW</Badge>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
              See How Skills Connect Into a Clear Sequence
            </h2>
            <p className="mt-1 text-sm text-secondary">
              Click any node below to inspect prerequisites, estimated duration, and what unlocks next.
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-12 items-start">
            <div className="lg:col-span-7 flex flex-wrap items-center gap-2.5">
              {ROADMAP_PREVIEW_NODES.map((node, idx) => {
                const selected = node.id === activeNode.id;
                return (
                  <div key={node.id} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedNodeId(node.id)}
                      className={`rounded-2xl border px-3.5 py-2.5 text-left transition flex items-center gap-2 text-xs sm:text-sm font-semibold ${
                        selected
                          ? 'border-[#171717] bg-[#F9D83D] text-[#171717] shadow-md'
                          : node.state === 'completed'
                            ? 'border-[#16A34A]/40 bg-[#16A34A]/10 text-primary'
                            : node.state === 'current'
                              ? 'border-[#7766D8] bg-[#7766D8]/12 text-primary'
                              : 'border-borderc bg-elevated/50 text-secondary hover:border-[#F9D83D]'
                      }`}
                    >
                      {node.state === 'completed' && <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />}
                      {node.state === 'current' && <Map className="h-4 w-4 text-[#7766D8] shrink-0" />}
                      {node.state === 'locked' && <Lock className="h-3.5 w-3.5 text-muted shrink-0" />}
                      <span>{node.title}</span>
                    </button>
                    {idx < ROADMAP_PREVIEW_NODES.length - 1 && (
                      <ArrowRight className="h-3.5 w-3.5 text-muted hidden sm:inline shrink-0" />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-borderc bg-canvas p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Badge
                  variant={
                    activeNode.state === 'completed'
                      ? 'emerald'
                      : activeNode.state === 'current'
                        ? 'violet'
                        : 'neutral'
                  }
                >
                  {activeNode.state === 'completed'
                    ? 'Completed Example'
                    : activeNode.state === 'current'
                      ? 'Current Focus'
                      : 'Unlocks Next'}
                </Badge>
                <span className="text-xs font-medium text-secondary">Est. {activeNode.duration}</span>
              </div>
              <h3 className="text-lg font-bold text-primary">{activeNode.title}</h3>
              <p className="text-sm text-secondary">{activeNode.desc}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activeNode.skills.map((s) => (
                  <Badge key={s} variant="yellow">
                    {s}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </section>

      {/* F. Learning Resources Section */}
      <section id="learning-resources" className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <Badge variant="yellow">VERIFIED FREE & OFFICIAL RESOURCES</Badge>
            <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight">Learning Resources</h2>
            <p className="mt-1 text-secondary">Trusted documentation, courses, and practice labs — zero fake links.</p>
          </div>
          <Link to="/resources">
            <Button variant="outline" size="sm">
              Open Full Resource Library <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        <div className="flex flex-wrap gap-1.5 mb-6">
          {LANDING_RESOURCE_CATS.map((cat) => (
            <button
              key={cat}
              onClick={() => setResourceCat(cat)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                resourceCat === cat
                  ? 'bg-[#171717] text-white dark:bg-[#F9D83D] dark:text-[#171717]'
                  : 'bg-surface text-secondary border border-borderc hover:text-primary'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredResources.map((res) => (
            <Card key={res.name} interactive className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <Badge variant="violet">{res.category}</Badge>
                  <Badge variant="emerald">{res.difficulty}</Badge>
                </div>
                <h3 className="text-base font-bold text-primary">{res.name}</h3>
                <p className="text-xs text-muted mt-0.5">
                  {res.platform} · {res.duration}
                </p>
                <p className="mt-2 text-sm text-secondary">{res.desc}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-borderc flex justify-end">
                <a href={res.url} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="outline">
                    <BookOpen className="h-3.5 w-3.5" /> Open Resource <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </a>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* G. Student Testimonials (Clearly marked as Demo Content) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <div>
            <Badge variant="amber">SAMPLE / DEMO STUDENT STORIES</Badge>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">How Students Use CareerPath AI</h2>
          </div>
          <span className="text-xs text-muted">
            Illustrative demo profiles showing typical student workflows.
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {DEMO_TESTIMONIALS.map((t) => (
            <Card key={t.name} className="flex flex-col justify-between">
              <div className="space-y-3">
                <Badge variant="yellow">{t.journey}</Badge>
                <p className="text-sm text-secondary leading-relaxed">"{t.quote}"</p>
              </div>
              <div className="mt-5 pt-4 border-t border-borderc flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F9D83D] text-[#171717] font-bold text-xs">
                  {t.initials}
                </div>
                <div>
                  <p className="text-sm font-bold text-primary">{t.name}</p>
                  <p className="text-xs text-muted">{t.meta}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* About & H. Final CTA */}
      <section id="about" className="mx-auto max-w-7xl px-4 sm:px-6 pb-20">
        <div className="rounded-[28px] bg-[#171717] text-white p-8 sm:p-14 relative overflow-hidden">
          <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[#F9D83D]/20" />
          <div className="pointer-events-none absolute -left-10 -bottom-14 h-44 w-44 rounded-full bg-[#39B8A5]/20" />

          <div className="relative z-10 max-w-2xl space-y-4">
            <Badge variant="yellow">READY TO START?</Badge>
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              YOUR DREAM CAREER IS CLOSER THAN YOU THINK.
            </h2>
            <p className="text-sm sm:text-base text-neutral-300">
              Stop wondering what to learn next. Start building the skills that move your career forward.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Button size="lg" onClick={handleStartJourney}>
                Start Your Journey <ArrowRight className="h-4 w-4" />
              </Button>
              {!user && (
                <Button
                  size="lg"
                  variant="outline"
                  className="bg-transparent text-white border-white/25 hover:bg-white/10"
                  onClick={handleDemo}
                >
                  Explore Sample Student Account
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-borderc bg-surface py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 font-display font-extrabold text-lg">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F9D83D] text-[#171717]">
                <Sparkles className="h-4 w-4" />
              </span>
              CareerPath AI
            </div>
            <p className="text-xs text-secondary mt-2 max-w-md">
              Guided career discovery, weighted skill-gap analysis, educational roadmaps, and internship preparation
              for college students.
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-xs font-medium text-secondary">
            <Link to="/roles" className="hover:text-primary">
              Career Explorer
            </Link>
            <Link to="/skills" className="hover:text-primary">
              Learning Hub
            </Link>
            <Link to="/resources" className="hover:text-primary">
              Resources
            </Link>
            <Link to="/help" className="hover:text-primary">
              Help Center
            </Link>
            <Link to="/auth" className="hover:text-primary">
              Login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
