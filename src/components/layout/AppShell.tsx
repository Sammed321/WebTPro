import React, { useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Award,
  BookOpen,
  Briefcase,
  CalendarDays,
  ChevronRight,
  Compass,
  FileText,
  FolderGit2,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Library,
  LogOut,
  Map,
  Menu,
  MessageSquareCode,
  Moon,
  Route,
  Search,
  Settings,
  Sliders,
  Sparkles,
  Sun,
  UserCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../lib/cn';
import { Badge, Button, Modal } from '../ui/Primitives';

const NAV_GROUPS = [
  {
    group: 'HOME',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/journey', label: 'My Career Journey', icon: Route },
    ],
  },
  {
    group: 'EXPLORE',
    items: [
      { to: '/roles', label: 'Career Explorer', icon: Compass },
      { to: '/skills', label: 'Skill Library', icon: Library },
      { to: '/resources', label: 'Learning Resources', icon: BookOpen },
    ],
  },
  {
    group: 'MY LEARNING',
    items: [
      { to: '/roadmap', label: 'My Roadmap', icon: Map },
      { to: '/planner', label: 'Weekly Planner', icon: CalendarDays },
      { to: '/projects', label: 'My Projects', icon: FolderGit2 },
    ],
  },
  {
    group: 'CAREER PREPARATION',
    items: [
      { to: '/internship', label: 'Internship Readiness', icon: Briefcase },
      { to: '/interview-prep', label: 'Interview Preparation', icon: MessageSquareCode },
      { to: '/resume-portfolio', label: 'Resume & Portfolio', icon: FileText },
    ],
  },
  {
    group: 'ACCOUNT',
    items: [
      { to: '/profile', label: 'Profile', icon: UserCircle },
      { to: '/settings', label: 'Settings', icon: Settings },
      { to: '/help', label: 'Help Center', icon: HelpCircle },
    ],
  },
];

const ROUTE_TITLES: Record<string, string> = {
  dashboard: 'Dashboard',
  journey: 'My Career Journey',
  roles: 'Career Explorer',
  skills: 'Skill Library',
  assessment: 'Skill Assessment',
  resources: 'Learning Resources',
  roadmap: 'My Roadmap',
  planner: 'Weekly Planner',
  projects: 'My Projects',
  internship: 'Internship Readiness',
  'interview-prep': 'Interview Preparation',
  'resume-portfolio': 'Resume & Portfolio',
  profile: 'Profile',
  settings: 'Settings',
  help: 'Help Center',
  onboarding: 'Guided Onboarding',
};

export function BrandMark() {
  return (
    <Link to="/" className="flex items-center gap-2.5 group">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-indigo-600 to-cyan-500 text-white shadow-glow">
        <Sparkles className="h-4.5 w-4.5" />
      </div>
      <div className="leading-tight">
        <span className="text-base font-bold tracking-tight text-primary">CareerPath</span>
        <span className="ml-1 text-xs font-semibold text-cyan-400">AI</span>
      </div>
    </Link>
  );
}

const WALKTHROUGH_STEPS = [
  {
    step: 1,
    title: 'Select or Confirm Your Target Career',
    desc: 'Visit Career Explorer to read plain-English guides for 12 tech roles, compare two roles side-by-side, and set your goal.',
    path: '/roles',
    cta: 'Open Career Explorer',
  },
  {
    step: 2,
    title: 'Assess Your Current Skills',
    desc: 'Mark skills you already know and take quick Knowledge Checks in Skill Library so your readiness score reflects real ability.',
    path: '/assessment',
    cta: 'Open Skill Assessment',
  },
  {
    step: 3,
    title: 'Understand Your Readiness & Gaps',
    desc: 'Your Dashboard highlights the single best Next Action based on prerequisites—never pushing React before JavaScript.',
    path: '/dashboard',
    cta: 'View Dashboard',
  },
  {
    step: 4,
    title: 'Follow Your Educational Roadmap & Weekly Planner',
    desc: 'Open each Milestone’s "Start Learning" drawer for explanations, exercises, and schedule tasks across Monday–Sunday.',
    path: '/roadmap',
    cta: 'Open My Roadmap',
  },
  {
    step: 5,
    title: 'Ship Projects & Prepare for Internships',
    desc: 'Build skill-matched projects in My Projects, then complete Resume, GitHub, and Interview checklists.',
    path: '/internship',
    cta: 'Open Internship Center',
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout, loginDemo, setLearningMode } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');

  const breadcrumbs = useMemo(() => {
    const parts = location.pathname.split('/').filter(Boolean);
    return parts.map((seg, idx) => ({
      label: ROUTE_TITLES[seg] || seg.replace(/-/g, ' '),
      path: '/' + parts.slice(0, idx + 1).join('/'),
      isLast: idx === parts.length - 1,
    }));
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleDemoSwitch = async () => {
    await loginDemo();
    navigate('/dashboard');
  };

  const handleToggleMode = async () => {
    if (!user) {
      toast.info('Sign in or try Demo Mode to switch between Guided and Advanced Mode.');
      return;
    }
    const next = user.learningMode === 'guided' ? 'advanced' : 'guided';
    try {
      await setLearningMode(next);
      toast.success(
        next === 'guided'
          ? 'Switched to Guided Mode (step-by-step beginner explanations)'
          : 'Switched to Advanced Mode (full technical breakdowns & metrics)'
      );
    } catch {
      toast.error('Could not update learning mode');
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickSearch.trim();
    if (!q) return;
    navigate(`/skills?q=${encodeURIComponent(q)}`);
    setQuickSearch('');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4 overflow-y-auto">
      <div>
        <div className="px-2 py-2 mb-4">
          <BrandMark />
        </div>

        <nav className="space-y-4">
          {NAV_GROUPS.map((grp) => (
            <div key={grp.group}>
              <p className="px-3 mb-1.5 text-[10px] font-bold tracking-wider uppercase text-muted">{grp.group}</p>
              <div className="space-y-0.5">
                {grp.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs sm:text-sm font-medium transition-all',
                          isActive
                            ? 'bg-gradient-to-r from-violet-600/20 to-indigo-600/15 text-primary border border-violet-500/35 shadow-sm'
                            : 'text-secondary hover:bg-elevated hover:text-primary border border-transparent'
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0 text-violet-400" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="space-y-3 border-t border-borderc pt-4 mt-4">
        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 transition"
        >
          <HelpCircle className="h-3.5 w-3.5" /> How do I get started?
        </button>

        {user ? (
          <div className="rounded-xl bg-elevated/80 p-3 border border-borderc">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-semibold text-primary">{user.name}</p>
              {user.isDemo && <Badge variant="amber">Sample</Badge>}
            </div>
            <p className="truncate text-xs text-secondary mt-0.5">
              {user.academicYear} · {user.department || 'Student'}
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={handleLogout} className="w-full justify-start text-rose-400">
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <Button size="sm" className="w-full" onClick={() => navigate('/auth')}>
              Sign In / Sign Up
            </Button>
            <Button variant="outline" size="sm" className="w-full" onClick={handleDemoSwitch}>
              <Award className="h-3.5 w-3.5" /> Sample Student Journey
            </Button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-primary flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-borderc bg-surface/65 backdrop-blur-xl sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-72 bg-surface border-r border-borderc h-full">
            <button
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-4 rounded-lg p-1.5 text-secondary hover:bg-elevated"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-borderc bg-canvas/85 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-3 px-4 sm:px-6 h-14">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden rounded-lg p-2 text-secondary hover:bg-elevated hover:text-primary"
              >
                <Menu className="h-5 w-5" />
              </button>

              {/* Breadcrumbs */}
              <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-xs text-secondary truncate">
                <Link to="/dashboard" className="hover:text-primary font-medium">
                  Home
                </Link>
                {breadcrumbs.map((bc) => (
                  <React.Fragment key={bc.path}>
                    <ChevronRight className="h-3.5 w-3.5 text-muted shrink-0" />
                    {bc.isLast ? (
                      <span className="font-semibold text-primary capitalize truncate">{bc.label}</span>
                    ) : (
                      <Link to={bc.path} className="hover:text-primary capitalize truncate">
                        {bc.label}
                      </Link>
                    )}
                  </React.Fragment>
                ))}
              </nav>
            </div>

            <div className="flex items-center gap-2">
              {/* Global Skill Search */}
              <form onSubmit={handleSearchSubmit} className="hidden md:block relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
                <input
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder="Search any skill..."
                  className="w-44 lg:w-56 rounded-xl border border-borderc bg-surface pl-8 pr-3 py-1.5 text-xs text-primary placeholder:text-muted focus:border-violet-500 focus:outline-none"
                />
              </form>

              {/* Guided / Advanced Mode Toggle */}
              {user && (
                <button
                  type="button"
                  onClick={handleToggleMode}
                  title={
                    user.learningMode === 'guided'
                      ? 'Guided Mode: Beginner-friendly explanations and focused next steps. Click to switch to Advanced Mode.'
                      : 'Advanced Mode: Full charts, detailed breakdowns, and interview prep. Click to switch to Guided Mode.'
                  }
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition',
                    user.learningMode === 'guided'
                      ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-violet-500/35 bg-violet-500/15 text-violet-700 dark:text-violet-300'
                  )}
                >
                  {user.learningMode === 'guided' ? (
                    <>
                      <GraduationCap className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Guided Mode</span>
                    </>
                  ) : (
                    <>
                      <Sliders className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Advanced Mode</span>
                    </>
                  )}
                </button>
              )}

              <button
                onClick={() => setHelpOpen(true)}
                aria-label="How do I get started"
                className="rounded-xl border border-borderc bg-surface p-2 text-secondary hover:text-primary hover:border-cyan-500/40 transition"
              >
                <HelpCircle className="h-4 w-4 text-cyan-400" />
              </button>

              <button
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                className="rounded-xl border border-borderc bg-surface p-2 text-secondary hover:text-primary hover:border-violet-500/40 transition"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {user?.isDemo && (
            <div className="border-t border-amber-500/25 bg-amber-500/10 px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-amber-700 dark:text-amber-300 font-medium">
                Sample Student Journey: Exploring illustrative demo data. Create a personal account to save your own progress.
              </span>
              <Link to="/auth?mode=signup" className="font-semibold text-amber-700 dark:text-amber-200 underline">
                Create Personal Account
              </Link>
            </div>
          )}
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      {/* Persistent Interactive "How Do I Get Started?" Walkthrough Modal */}
      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="How Do I Get Started with CareerPath AI?"
        subtitle="A simple 5-step mentor guide whenever you feel unsure what to do next"
      >
        <div className="space-y-3">
          {WALKTHROUGH_STEPS.map((st) => (
            <div
              key={st.step}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-borderc bg-elevated/60 p-4"
            >
              <div className="space-y-1">
                <span className="text-xs font-bold text-cyan-400">STEP {st.step}</span>
                <h4 className="text-sm font-semibold text-primary">{st.title}</h4>
                <p className="text-xs text-secondary">{st.desc}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="shrink-0"
                onClick={() => {
                  setHelpOpen(false);
                  navigate(st.path);
                }}
              >
                {st.cta}
              </Button>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}

export function PublicNavbar() {
  const { user, loginDemo } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleDemo = async () => {
    await loginDemo();
    navigate('/dashboard');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-borderc/70 bg-canvas/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <BrandMark />
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-secondary">
          <Link to="/roles" className="hover:text-primary transition">
            Career Explorer
          </Link>
          <Link to="/skills" className="hover:text-primary transition">
            Skill Library
          </Link>
          <Link to="/resources" className="hover:text-primary transition">
            Resources
          </Link>
          <a href="#how-it-works" className="hover:text-primary transition">
            How It Works
          </a>
        </nav>
        <div className="flex items-center gap-2.5">
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="rounded-xl border border-borderc bg-surface p-2 text-secondary hover:text-primary transition"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          {user ? (
            <Button size="sm" onClick={() => navigate('/dashboard')}>
              Open Dashboard
            </Button>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={handleDemo} className="hidden sm:inline-flex">
                Sample Journey
              </Button>
              <Button size="sm" onClick={() => navigate('/auth')}>
                Sign In
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-borderc bg-surface/50 mt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <BrandMark />
            <p className="max-w-md text-sm text-secondary">
              Your personal technology career mentor—guiding college students from curiosity to clear roadmaps,
              verified skills, and internship readiness.
            </p>
            <p className="text-xs text-muted">
              Note: Readiness scores are indicative learning-progress metrics, not guarantees of internship placement.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-primary mb-3">Guided Platform</h4>
            <ul className="space-y-2 text-sm text-secondary">
              <li>
                <Link to="/roles" className="hover:text-primary">
                  Career Explorer (12 Guides)
                </Link>
              </li>
              <li>
                <Link to="/skills" className="hover:text-primary">
                  Skill Library
                </Link>
              </li>
              <li>
                <Link to="/roadmap" className="hover:text-primary">
                  Educational Roadmap
                </Link>
              </li>
              <li>
                <Link to="/internship" className="hover:text-primary">
                  Internship Readiness Center
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-primary mb-3">Student Tools</h4>
            <ul className="space-y-2 text-sm text-secondary">
              <li>
                <Link to="/resources" className="hover:text-primary">
                  Resource Library
                </Link>
              </li>
              <li>
                <Link to="/projects" className="hover:text-primary">
                  Project Recommender
                </Link>
              </li>
              <li>
                <Link to="/help" className="hover:text-primary">
                  Help & Getting Started
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-10 border-t border-borderc pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted">
          <span>CareerPath AI — Built for PROMPT2WEB (Avalanche 2026)</span>
          <span>Prerequisite-Aware Rule Engine · React + TypeScript + Express + SQLite</span>
        </div>
      </div>
    </footer>
  );
}
