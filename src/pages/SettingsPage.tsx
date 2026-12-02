import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { GraduationCap, Moon, Sliders, Sparkles, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Badge, Button, Card } from '../components/ui/Primitives';

export function SettingsPage() {
  const { user, setLearningMode } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const handleMode = async (mode: 'guided' | 'advanced') => {
    try {
      await setLearningMode(mode);
      toast.success(`Switched to ${mode === 'guided' ? 'Guided' : 'Advanced'} Mode`);
    } catch {
      toast.error('Could not update learning mode');
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <Badge variant="violet">Workspace Preferences</Badge>
        <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-primary">Settings</h1>
        <p className="text-sm text-secondary mt-1">
          Customize your learning experience, theme, and guided mentoring preferences.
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
    </div>
  );
}
