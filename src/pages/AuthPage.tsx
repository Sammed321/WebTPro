import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { ArrowLeft, Chrome, KeyRound, Mail, ShieldCheck, Sparkles, UserPlus } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Badge, Button, Card, Modal } from '../components/ui/Primitives';
import { BrandMark } from '../components/layout/AppShell';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const signupSchema = z.object({
  name: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  college: z.string().min(2, 'College name is required'),
  academicYear: z.enum(['1st Year', '2nd Year', '3rd Year', '4th Year']),
  department: z.string().min(2, 'Branch / department is required'),
  preferredDomain: z.string().min(2, 'Select a preferred technology domain'),
  weeklyHours: z.coerce.number().min(3, 'Minimum 3 hrs/week').max(60, 'Maximum 60 hrs/week'),
});

type LoginValues = z.infer<typeof loginSchema>;
type SignupValues = z.infer<typeof signupSchema>;

const DOMAINS = [
  'Full Stack Web Development',
  'Frontend Development',
  'Backend Development',
  'AI / Machine Learning',
  'Data Analytics',
  'Data Science',
  'Cybersecurity',
  'UI/UX Design',
  'Cloud Engineering',
  'DevOps Engineering',
  'Android Development',
  'Software Development Engineer (SDE)',
];

export function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'login';
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>(initialMode);
  const [submitting, setSubmitting] = useState(false);

  // Google Local Demo Modal state
  const [googleOpen, setGoogleOpen] = useState(false);
  const [googleName, setGoogleName] = useState('');
  const [googleEmail, setGoogleEmail] = useState('');

  // Forgot / Reset Password state
  const [forgotEmail, setForgotEmail] = useState('');
  const [sandboxCode, setSandboxCode] = useState<string | null>(null);
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const { login, signup, loginDemo, loginGoogleDemo } = useAuth();
  const navigate = useNavigate();

  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const signupForm = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      college: '',
      academicYear: '1st Year',
      department: 'Computer Science & Engineering',
      preferredDomain: 'Full Stack Web Development',
      weeklyHours: 10,
    },
  });

  const switchMode = (next: 'login' | 'signup' | 'forgot') => {
    setMode(next);
    if (next === 'signup') setSearchParams({ mode: 'signup' });
    else setSearchParams({});
  };

  const handleLoginSubmit = async (values: LoginValues) => {
    setSubmitting(true);
    try {
      const loggedInUser = await login(values.email, values.password);
      toast.success('Welcome back to CareerPath AI!');
      navigate(loggedInUser.onboardingCompleted ? '/dashboard' : '/onboarding');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignupSubmit = async (values: SignupValues) => {
    setSubmitting(true);
    try {
      await signup(values);
      toast.success('Account created! Let us customize your learning path.');
      navigate('/onboarding');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Signup failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setSubmitting(true);
    try {
      await loginDemo();
      toast.success('Entered Sample Student Demo Mode.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not start demo');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleDemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!googleEmail || !googleName) {
      toast.error('Enter your name and Gmail address to continue.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await loginGoogleDemo(googleEmail, googleName);
      setGoogleOpen(false);
      toast.success(res.notice || 'Signed in with Google preview');
      navigate(res.user.onboardingCompleted ? '/dashboard' : '/onboarding');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Google preview sign-in failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.auth.forgotPassword(forgotEmail);
      setSandboxCode(res.sandboxResetCode || null);
      toast.success(res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not request reset code');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.auth.resetPassword({ email: forgotEmail, code: resetCode, newPassword });
      toast.success(res.message);
      setSandboxCode(null);
      setResetCode('');
      setNewPassword('');
      switchMode('login');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    'w-full rounded-xl border border-borderc bg-elevated/70 px-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25';

  return (
    <div className="min-h-screen bg-canvas grid-backdrop flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-xl">
        <div className="flex items-center justify-between mb-6">
          <BrandMark />
          <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
            <ArrowLeft className="h-4 w-4" /> Back to Home
          </Button>
        </div>

        <Card className="p-6 sm:p-8 shadow-2xl">
          {/* Tabs */}
          {mode !== 'forgot' && (
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-elevated p-1 mb-6 border border-borderc">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`rounded-lg py-2 text-sm font-medium transition ${
                  mode === 'login' ? 'bg-surface text-primary shadow-sm' : 'text-secondary hover:text-primary'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`rounded-lg py-2 text-sm font-medium transition ${
                  mode === 'signup' ? 'bg-surface text-primary shadow-sm' : 'text-secondary hover:text-primary'
                }`}
              >
                Create Student Account
              </button>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={loginForm.handleSubmit(handleLoginSubmit)} className="space-y-4">
              <div>
                <h1 className="text-xl font-bold text-primary">Welcome back</h1>
                <p className="text-sm text-secondary mt-1">Sign in to access your skill assessments and roadmap.</p>
              </div>

              <div>
                <label className="block text-xs font-medium text-secondary mb-1.5">Email Address</label>
                <input type="email" placeholder="you@college.edu" {...loginForm.register('email')} className={inputCls} />
                {loginForm.formState.errors.email && (
                  <p className="text-xs text-rose-400 mt-1">{loginForm.formState.errors.email.message}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-secondary">Password</label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs text-violet-400 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  placeholder="••••••••"
                  {...loginForm.register('password')}
                  className={inputCls}
                />
                {loginForm.formState.errors.password && (
                  <p className="text-xs text-rose-400 mt-1">{loginForm.formState.errors.password.message}</p>
                )}
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={submitting}>
                <Mail className="h-4 w-4" /> {submitting ? 'Signing in...' : 'Sign In with Email'}
              </Button>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={signupForm.handleSubmit(handleSignupSubmit)} className="space-y-4">
              <div>
                <h1 className="text-xl font-bold text-primary">Create Student Profile</h1>
                <p className="text-sm text-secondary mt-1">
                  Tell us your academic stage and target domain to tailor your roadmap.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-secondary mb-1.5">Student Name</label>
                  <input placeholder="e.g. Arya Netalkar" {...signupForm.register('name')} className={inputCls} />
                  {signupForm.formState.errors.name && (
                    <p className="text-xs text-rose-400 mt-1">{signupForm.formState.errors.name.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary mb-1.5">Email Address</label>
                  <input
                    type="email"
                    placeholder="arya@college.edu"
                    {...signupForm.register('email')}
                    className={inputCls}
                  />
                  {signupForm.formState.errors.email && (
                    <p className="text-xs text-rose-400 mt-1">{signupForm.formState.errors.email.message}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-secondary mb-1.5">Password (6+ chars)</label>
                  <input
                    type="password"
                    placeholder="Create password"
                    {...signupForm.register('password')}
                    className={inputCls}
                  />
                  {signupForm.formState.errors.password && (
                    <p className="text-xs text-rose-400 mt-1">{signupForm.formState.errors.password.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary mb-1.5">College Name</label>
                  <input placeholder="e.g. KLS Gogte Institute" {...signupForm.register('college')} className={inputCls} />
                  {signupForm.formState.errors.college && (
                    <p className="text-xs text-rose-400 mt-1">{signupForm.formState.errors.college.message}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-secondary mb-1.5">Current Academic Year</label>
                  <select {...signupForm.register('academicYear')} className={inputCls}>
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary mb-1.5">Branch / Department</label>
                  <input placeholder="e.g. MCA / CSE / IT" {...signupForm.register('department')} className={inputCls} />
                  {signupForm.formState.errors.department && (
                    <p className="text-xs text-rose-400 mt-1">{signupForm.formState.errors.department.message}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-secondary mb-1.5">Preferred Technology Domain</label>
                  <select {...signupForm.register('preferredDomain')} className={inputCls}>
                    {DOMAINS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary mb-1.5">Weekly Study Hrs</label>
                  <input type="number" min={3} max={60} {...signupForm.register('weeklyHours')} className={inputCls} />
                </div>
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={submitting}>
                <UserPlus className="h-4 w-4" /> {submitting ? 'Creating Account...' : 'Create Account & Build Roadmap'}
              </Button>
            </form>
          )}

          {mode === 'forgot' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h1 className="text-xl font-bold text-primary">Reset Password</h1>
                <button onClick={() => switchMode('login')} className="text-xs text-violet-400 hover:underline">
                  Back to Login
                </button>
              </div>
              <p className="text-sm text-secondary">
                Enter your registered account email to generate a reset verification code.
              </p>

              <form onSubmit={handleRequestReset} className="space-y-3">
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="you@college.edu"
                  className={inputCls}
                />
                <Button type="submit" variant="secondary" className="w-full" disabled={submitting}>
                  <KeyRound className="h-4 w-4" /> Generate Reset Code
                </Button>
              </form>

              {sandboxCode && (
                <form onSubmit={handleResetPassword} className="space-y-3 pt-4 border-t border-borderc">
                  <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3 text-xs text-cyan-700 dark:text-cyan-300">
                    Local Sandbox Mode (no external email provider): your 6-digit verification code is{' '}
                    <span className="font-mono font-bold text-primary">{sandboxCode}</span>
                  </div>
                  <input
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className={inputCls}
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (min 6 chars)"
                    className={inputCls}
                  />
                  <Button type="submit" className="w-full" disabled={submitting}>
                    Confirm Password Reset
                  </Button>
                </form>
              )}
            </div>
          )}

          {/* OAuth & Demo Divider */}
          {mode !== 'forgot' && (
            <div className="mt-6 pt-6 border-t border-borderc space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <Button type="button" variant="outline" onClick={() => setGoogleOpen(true)}>
                  <Chrome className="h-4 w-4 text-cyan-400" /> Continue with Google
                </Button>
                <Button type="button" variant="secondary" onClick={handleDemoLogin} disabled={submitting}>
                  <Sparkles className="h-4 w-4 text-amber-400" /> Sample Student Demo
                </Button>
              </div>
              <p className="text-[11px] text-center text-muted">
                Google login runs in local preview mode unless live Supabase OAuth credentials are configured.
              </p>
            </div>
          )}
        </Card>
      </div>

      <Modal
        open={googleOpen}
        onClose={() => setGoogleOpen(false)}
        title="Google Sign-In (Local Preview)"
        subtitle="Connects a local student account without external OAuth secrets."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleGoogleDemoSubmit} className="space-y-4">
          <Badge variant="cyan">
            <ShieldCheck className="h-3.5 w-3.5" /> Local OAuth Sandbox Preview
          </Badge>
          <div>
            <label className="block text-xs font-medium text-secondary mb-1.5">Google Account Name</label>
            <input
              required
              value={googleName}
              onChange={(e) => setGoogleName(e.target.value)}
              placeholder="Sammed Patil"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-secondary mb-1.5">Google Email</label>
            <input
              type="email"
              required
              value={googleEmail}
              onChange={(e) => setGoogleEmail(e.target.value)}
              placeholder="student@gmail.com"
              className={inputCls}
            />
          </div>
          <Button type="submit" className="w-full" disabled={submitting}>
            Continue as Google User
          </Button>
        </form>
      </Modal>
    </div>
  );
}
