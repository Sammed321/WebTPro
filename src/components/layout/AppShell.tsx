import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Briefcase,
  Compass,
  FolderGit2,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Map,
  Menu,
  Moon,
  Sparkles,
  Sun,
  UserCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../lib/cn';
import { Badge, Button } from '../ui/Primitives';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, protected: true },
  { to: '/roles', label: 'Career Roles', icon: Compass, protected: false },
  { to: '/assessment', label: 'Skill Assessment', icon: ListChecks, protected: true },
  { to: '/roadmap', label: 'Learning Roadmap', icon: Map, protected: true },
  { to: '/resources', label: 'Resource Library', icon: BookOpen, protected: false },
  { to: '/projects', label: 'Project Engine', icon: FolderGit2, protected: true },
  { to: '/internship', label: 'Internship Center', icon: Briefcase, protected: true },
  { to: '/profile', label: 'Student Profile', icon: UserCircle, protected: true },
];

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

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout, loginDemo } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleDemoSwitch = async () => {
    await loginDemo();
    navigate('/dashboard');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="px-2 py-2 mb-5">
          <BrandMark />
        </div>

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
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
                      ? 'bg-gradient-to-r from-violet-600/20 to-indigo-600/15 text-primary border border-violet-500/35 shadow-sm'
                      : 'text-secondary hover:bg-elevated hover:text-primary border border-transparent'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0 text-violet-400" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-borderc pt-4">
        {user ? (
          <div className="rounded-xl bg-elevated/80 p-3 border border-borderc">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-semibold text-primary">{user.name}</p>
              {user.isDemo && <Badge variant="amber">Sample</Badge>}
            </div>
            <p className="truncate text-xs text-secondary mt-0.5">
              {user.academicYear} · {user.department || 'Student'}
            </p>
            <div className="mt-3 flex items-center gap-2">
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
              <Award className="h-3.5 w-3.5" /> Try Demo Account
            </Button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-primary flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-borderc bg-surface/60 backdrop-blur-xl sticky top-0 h-screen">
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
        <header className="sticky top-0 z-30 border-b border-borderc bg-canvas/80 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-4 px-4 sm:px-6 h-14">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden rounded-lg p-2 text-secondary hover:bg-elevated hover:text-primary"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="lg:hidden">
                <BrandMark />
              </div>
              {user && (
                <div className="hidden sm:flex items-center gap-2 text-xs text-secondary">
                  <span>Active Goal:</span>
                  <Badge variant="violet">{user.activeRoleId.replace(/-/g, ' ')}</Badge>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                className="rounded-xl border border-borderc bg-surface p-2 text-secondary hover:text-primary hover:border-violet-500/40 transition"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              {user ? (
                <Link to="/profile">
                  <Button variant="secondary" size="sm">
                    <UserCircle className="h-4 w-4 text-violet-400" />
                    <span className="hidden sm:inline">{user.name.split(' ')[0]}</span>
                  </Button>
                </Link>
              ) : (
                <Link to="/auth">
                  <Button size="sm">Get Started</Button>
                </Link>
              )}
            </div>
          </div>

          {user?.isDemo && (
            <div className="border-t border-amber-500/25 bg-amber-500/10 px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-amber-700 dark:text-amber-300 font-medium">
                Sample Demo Mode: You are exploring illustrative student data. Create a personal account to keep your own private progress.
              </span>
              <Link to="/auth?mode=signup" className="font-semibold text-amber-600 dark:text-amber-200 underline">
                Create Personal Account
              </Link>
            </div>
          )}
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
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
            Career Roles
          </Link>
          <Link to="/resources" className="hover:text-primary transition">
            Resources
          </Link>
          <a href="#how-it-works" className="hover:text-primary transition">
            How It Works
          </a>
          <a href="#faq" className="hover:text-primary transition">
            FAQ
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
    <footer className="border-t border-borderc bg-surface/50 mt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <BrandMark />
            <p className="max-w-md text-sm text-secondary">
              Interactive career roadmap, weighted skill-gap analysis, and internship readiness workspace designed for
              1st-year and 2nd-year engineering and MCA students.
            </p>
            <p className="text-xs text-muted">
              Note: Readiness scores are indicative learning-progress metrics, not guarantees of internship placement.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-primary mb-3">Platform</h4>
            <ul className="space-y-2 text-sm text-secondary">
              <li>
                <Link to="/roles" className="hover:text-primary">
                  Career Role Explorer
                </Link>
              </li>
              <li>
                <Link to="/assessment" className="hover:text-primary">
                  Skill Assessment
                </Link>
              </li>
              <li>
                <Link to="/roadmap" className="hover:text-primary">
                  Personalized Roadmap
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
            <h4 className="text-sm font-semibold text-primary mb-3">Learning Hub</h4>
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
                <Link to="/auth?mode=signup" className="hover:text-primary">
                  Create Student Profile
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-10 border-t border-borderc pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted">
          <span>CareerPath AI — Built for PROMPT2WEB (Avalanche 2026)</span>
          <span>Local Rule-Based Skill Graph Engine · React + TypeScript + Express + SQLite</span>
        </div>
      </div>
    </footer>
  );
}
