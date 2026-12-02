import React, { useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Award,
  Bot,
  Briefcase,
  CalendarDays,
  ChevronRight,
  Code2,
  Compass,
  Flame,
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
  Settings,
  ShieldCheck,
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
    group: 'MAIN',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/growth', label: 'Daily Growth & XP', icon: Flame },
      { to: '/journey', label: 'My Career Journey', icon: Route },
    ],
  },
  {
    group: 'EXPLORE',
    items: [
      { to: '/roles', label: 'Explore Careers', icon: Compass },
      { to: '/assessment', label: 'Skill Assessment', icon: Sparkles },
    ],
  },
  {
    group: 'LEARN',
    items: [
      { to: '/skills', label: 'Learning Hub', icon: Library },
      { to: '/arena', label: 'Practice Arena', icon: Code2 },
      { to: '/roadmap', label: 'My Roadmap', icon: Map },
      { to: '/weekly-planner', label: 'Weekly Planner', icon: CalendarDays },
      { to: '/mentor', label: 'AI Career Mentor', icon: Bot },
    ],
  },
  {
    group: 'PREPARE',
    items: [
      { to: '/projects', label: 'Projects', icon: FolderGit2 },
      { to: '/career-studio', label: 'Career Studio', icon: ShieldCheck },
      { to: '/internship', label: 'Internship Readiness', icon: Briefcase },
      { to: '/interview-prep', label: 'Interview Preparation', icon: MessageSquareCode },
    ],
  },
  {
    group: 'ACCOUNT',
    items: [
      { to: '/profile', label: 'Profile', icon: UserCircle },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const MOBILE_BOTTOM_NAV = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/roles', label: 'Careers', icon: Compass },
  { to: '/assessment', label: 'Assess', icon: Sparkles },
  { to: '/roadmap', label: 'Roadmap', icon: Map },
  { to: '/internship', label: 'Prepare', icon: Briefcase },
];

const ROUTE_TITLES: Record<string, string> = {
  dashboard: 'Dashboard',
  growth: 'Daily Growth & XP',
  journey: 'My Career Journey',
  roles: 'Explore Careers',
  skills: 'Learning Hub',
  arena: 'Practice & Revision Arena',
  'career-studio': 'Career Studio',
  assessment: 'Skill Assessment',
  resources: 'Learning Resources',
  roadmap: 'My Roadmap',
  mentor: 'AI Career Mentor',
  planner: 'Weekly Planner',
  'weekly-planner': 'Weekly Planner',
  projects: 'Projects',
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
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F9D83D] text-[#171717] shadow-sm">
        <Sparkles className="h-4.5 w-4.5" />
      </div>
      <div className="leading-tight font-display font-extrabold">
        <span className="text-base tracking-tight text-primary">CareerPath</span>
        <span className="ml-1 text-xs font-bold text-[#7766D8]">AI</span>
      </div>
    </Link>
  );
}

const WALKTHROUGH_STEPS = [
  {
    step: 1,
    title: 'Select or Confirm Your Target Career',
    desc: 'Open Explore Careers to read plain-English career guides, compare paths, and choose your focus role.',
    path: '/roles',
    cta: 'Explore Careers',
  },
  {
    step: 2,
    title: 'Assess Your Current Skills',
    desc: 'Rate what you already know in Skill Assessment so your readiness score and roadmap adapt accurately.',
    path: '/assessment',
    cta: 'Skill Assessment',
  },
  {
    step: 3,
    title: 'Learn & Follow Your Weekly Plan',
    desc: 'Open Learning Hub for lesson modules and My Roadmap for your 5-phase sequence.',
    path: '/roadmap',
    cta: 'My Roadmap',
  },
  {
    step: 4,
    title: 'Build Projects & Prepare for Internships',
    desc: 'Ship skill-matched projects and complete Resume, GitHub, and Interview checklists.',
    path: '/internship',
    cta: 'Internship Readiness',
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout, loginDemo, resetDemo, setLearningMode } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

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

  const handleDemoSwitch = async (persona: 'beginner' | 'intermediate' | 'advanced' = 'intermediate') => {
    await loginDemo(persona);
    toast.success(`Switched to ${persona} Demo Persona`);
    navigate('/dashboard');
  };

  const handleResetDemo = async () => {
    try {
      await resetDemo(user?.demoPersona || 'intermediate');
      toast.success('Demo state reset to clean predictable defaults.');
      navigate(0);
    } catch {
      toast.error('Could not reset demo');
    }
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
          ? 'Guided Mode active: focused beginner-friendly steps'
          : 'Advanced Mode active: detailed analytics & validation metrics'
      );
    } catch {
      toast.error('Could not update learning mode');
    }
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-5 overflow-y-auto">
      <div>
        <div className="px-2 pb-6">
          <BrandMark />
        </div>

        <nav className="space-y-6">
          {NAV_GROUPS.map((grp) => (
            <div key={grp.group}>
              <p className="px-3 mb-2 text-[11px] font-bold tracking-wider uppercase text-muted">{grp.group}</p>
              <div className="space-y-1">
                {grp.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                          isActive
                            ? 'bg-[#F9D83D] text-[#171717] font-semibold shadow-sm'
                            : 'text-secondary hover:bg-elevated hover:text-primary'
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="space-y-3 border-t border-borderc pt-5 mt-6">
        <Link
          to="/help"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-secondary hover:bg-elevated hover:text-primary transition"
        >
          <HelpCircle className="h-4 w-4 text-[#7766D8]" /> Help & Getting Started
        </Link>

        {user ? (
          <div className="rounded-2xl bg-canvas p-3.5 border border-borderc">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-bold text-primary">{user.name}</p>
              {user.isDemo && <Badge variant="amber">Demo</Badge>}
            </div>
            <p className="truncate text-xs text-secondary mt-0.5">{user.academicYear}</p>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="mt-2 w-full justify-start text-rose-500 px-2"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            <Button size="sm" className="w-full" onClick={() => navigate('/auth')}>
              Sign In / Sign Up
            </Button>
            <Button variant="outline" size="sm" className="w-full" onClick={() => handleDemoSwitch('intermediate')}>
              <Award className="h-3.5 w-3.5" /> Sample Demo
            </Button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-primary flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-borderc bg-surface sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-72 bg-surface border-r border-borderc h-full">
            <button
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="absolute right-4 top-5 rounded-xl p-1.5 text-secondary hover:bg-elevated"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        <header className="sticky top-0 z-30 border-b border-borderc bg-surface/90 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-4 px-4 sm:px-8 h-16">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden rounded-xl border border-borderc p-2 text-secondary hover:text-primary"
              >
                <Menu className="h-5 w-5" />
              </button>

              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm text-secondary truncate">
                <Link to="/dashboard" className="hover:text-primary font-medium hidden sm:inline">
                  CareerPath AI
                </Link>
                {breadcrumbs.map((bc) => (
                  <React.Fragment key={bc.path}>
                    <ChevronRight className="h-3.5 w-3.5 text-muted shrink-0 hidden sm:inline" />
                    {bc.isLast ? (
                      <span className="font-bold text-primary capitalize truncate">{bc.label}</span>
                    ) : (
                      <Link to={bc.path} className="hover:text-primary capitalize truncate">
                        {bc.label}
                      </Link>
                    )}
                  </React.Fragment>
                ))}
              </nav>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {user && (
                <button
                  type="button"
                  onClick={handleToggleMode}
                  title="Switch between Guided Mode and Advanced Mode"
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition',
                    user.learningMode === 'guided'
                      ? 'border-[#16A34A]/35 bg-[#16A34A]/10 text-[#15803D] dark:text-[#4ADE80]'
                      : 'border-[#7766D8]/35 bg-[#7766D8]/10 text-[#5B48C8] dark:text-[#A598F5]'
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
                className="rounded-xl border border-borderc bg-canvas p-2 text-secondary hover:text-primary transition"
              >
                <HelpCircle className="h-4 w-4" />
              </button>

              <button
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                className="rounded-xl border border-borderc bg-canvas p-2 text-secondary hover:text-primary transition"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {user?.isDemo && (
            <div className="border-t border-[#F9D83D]/50 bg-[#FFF3A6]/50 px-4 sm:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#171717]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">
                  Demo Mode ({user.demoPersona || 'intermediate'}):
                </span>
                {(['beginner', 'intermediate', 'advanced'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handleDemoSwitch(p)}
                    className={cn(
                      'rounded-full px-2.5 py-0.5 font-semibold capitalize border transition',
                      (user.demoPersona || 'intermediate') === p
                        ? 'bg-[#171717] text-white border-[#171717]'
                        : 'bg-white/70 text-[#171717] border-[#171717]/20 hover:bg-white'
                    )}
                  >
                    {p}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="rounded-full px-2.5 py-0.5 font-semibold bg-white/80 border border-[#171717]/20 hover:bg-white"
                >
                  Reset Demo
                </button>
              </div>
              <Link to="/auth?mode=signup" className="font-bold underline">
                Create Personal Account
              </Link>
            </div>
          )}
        </header>

        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8 pb-24 lg:pb-10 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Compact Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-borderc bg-surface/95 backdrop-blur-xl px-2 py-1.5 grid grid-cols-5 gap-1"
      >
        {MOBILE_BOTTOM_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-semibold transition',
                  isActive ? 'bg-[#F9D83D] text-[#171717]' : 'text-secondary'
                )
              }
            >
              <Icon className="h-4 w-4 mb-0.5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Help Walkthrough Modal */}
      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="How Do I Get Started?"
        subtitle="Follow these 4 clear steps to build your career roadmap"
      >
        <div className="space-y-3">
          {WALKTHROUGH_STEPS.map((st) => (
            <div
              key={st.step}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-borderc bg-canvas p-4"
            >
              <div className="space-y-1">
                <span className="text-xs font-bold text-[#7766D8]">STEP {st.step}</span>
                <h4 className="text-sm font-bold text-primary">{st.title}</h4>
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
    <header className="sticky top-0 z-40 border-b border-borderc bg-surface/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <BrandMark />
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-secondary">
          <Link to="/roles" className="hover:text-primary transition">
            Explore Careers
          </Link>
          <Link to="/skills" className="hover:text-primary transition">
            Learning Hub
          </Link>
          <Link to="/resources" className="hover:text-primary transition">
            Resources
          </Link>
        </nav>
        <div className="flex items-center gap-2.5">
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="rounded-xl border border-borderc bg-canvas p-2 text-secondary hover:text-primary transition"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          {user ? (
            <Button size="sm" onClick={() => navigate('/dashboard')}>
              Dashboard
            </Button>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={handleDemo} className="hidden sm:inline-flex">
                Sample Demo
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
    <footer className="border-t border-borderc bg-surface mt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-secondary">
        <div>
          <BrandMark />
          <p className="mt-2 text-muted">
            Readiness scores are indicative learning-progress metrics, not guarantees of placement.
          </p>
        </div>
        <div className="flex flex-wrap gap-5 font-medium">
          <Link to="/roles" className="hover:text-primary">
            Explore Careers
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
        </div>
      </div>
    </footer>
  );
}
