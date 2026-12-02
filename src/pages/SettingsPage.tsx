import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Download, GraduationCap, LogOut, Moon, Sliders, Sparkles, Sun, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Badge, Button, Card } from '../components/ui/Primitives';

export function SettingsPage() {
  const { user, setLearningMode, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [exporting, setExporting] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState('');
  const [deleting, setDeleting] = useState(false);

  const handleMode = async (mode: 'guided' | 'advanced') => {
    try {
      await setLearningMode(mode);
      toast.success(`Switched to ${mode === 'guided' ? 'Guided' : 'Advanced'} Mode`);
    } catch {
      toast.error('Could not update learning mode');
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const data = await api.auth.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `careerpath-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Exported your complete CareerPath AI progress JSON.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const handleLogoutAll = async () => {
    try {
      const res = await api.auth.logoutAll();
      toast.success(res.message);
      logout();
      navigate('/auth');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to revoke sessions');
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmEmail) return;
    setDeleting(true);
    try {
      const res = await api.auth.deleteAccount(confirmEmail);
      toast.success(res.message);
      logout();
      navigate('/');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete account');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <Badge variant="violet">Workspace Preferences</Badge>
        <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-primary">Settings</h1>
        <p className="text-sm text-secondary mt-1">
          Customize your learning experience, security sessions, data export, and guided mentoring preferences.
        </p>
      </div>

      <Card className="space-y-4">
        <h2 className="text-base font-bold text-primary">Learning Mode</h2>
        <p className="text-xs sm:text-sm text-secondary">
          Choose how much detail CareerPath AI displays across your dashboard and learning workflows.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleMode('guided')}
            className={`rounded-xl border p-4 text-left transition ${
              user?.learningMode !== 'advanced'
                ? 'border-emerald-500 bg-emerald-500/15'
                : 'border-borderc bg-elevated/50 hover:border-violet-500/40'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-primary text-sm">
              <GraduationCap className="h-4 w-4 text-emerald-400" /> Guided Mode (Default)
            </div>
            <p className="text-xs text-secondary mt-1.5">
              Simple explanations, step-by-step instructions, fewer distractions, and one clear Next Action.
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleMode('advanced')}
            className={`rounded-xl border p-4 text-left transition ${
              user?.learningMode === 'advanced'
                ? 'border-violet-500 bg-violet-500/15'
                : 'border-borderc bg-elevated/50 hover:border-violet-500/40'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-primary text-sm">
              <Sliders className="h-4 w-4 text-violet-400" /> Advanced Mode
            </div>
            <p className="text-xs text-secondary mt-1.5">
              Detailed category charts, validation-tier breakdowns, and technical interview focus.
            </p>
          </button>
        </div>
      </Card>

      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-primary">Appearance Theme</h2>
          <p className="text-xs text-secondary mt-0.5">
            Currently using <strong>{theme === 'dark' ? 'Dark Theme' : 'Light Theme'}</strong>.
          </p>
        </div>
        <Button variant="outline" onClick={toggleTheme}>
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode
        </Button>
      </Card>

      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-primary">Re-run Guided Onboarding</h2>
          <p className="text-xs text-secondary mt-0.5">
            Update your experience level, tech interests, weekly study hours, and starting recommendation.
          </p>
        </div>
        <Link to="/onboarding">
          <Button variant="secondary">
            <Sparkles className="h-4 w-4" /> Open 7-Step Wizard
          </Button>
        </Link>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-base font-bold text-primary">Privacy, Data Export & Session Security</h2>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={handleExport} disabled={exporting}>
            <Download className="h-4 w-4" /> {exporting ? 'Preparing JSON...' : 'Export My Data (JSON)'}
          </Button>
          <Button variant="outline" onClick={handleLogoutAll}>
            <LogOut className="h-4 w-4" /> Revoke All Active Sessions
          </Button>
        </div>

        {!user?.isDemo && (
          <form onSubmit={handleDeleteAccount} className="pt-4 border-t border-borderc space-y-3">
            <p className="text-xs font-semibold text-rose-500">Danger Zone — Permanently Delete Account</p>
            <p className="text-xs text-secondary">
              Type your email (<strong>{user?.email}</strong>) to permanently erase all personal progress records.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="email"
                required
                value={confirmEmail}
                onChange={(e) => setConfirmEmail(e.target.value)}
                placeholder={user?.email || 'confirm@email.com'}
                className="flex-1 rounded-xl border border-borderc bg-canvas px-3.5 py-2 text-sm text-primary"
              />
              <Button type="submit" variant="outline" className="border-rose-500/40 text-rose-600" disabled={deleting}>
                <Trash2 className="h-4 w-4" /> {deleting ? 'Deleting...' : 'Delete Account'}
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
