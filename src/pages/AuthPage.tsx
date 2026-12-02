import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  ArrowLeft,
  CheckCircle2,
  Chrome,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Badge, Button, Card, Modal } from '../components/ui/Primitives';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const signupSchema = z
  .object({
    name: z.string().min(2, 'Enter your full name'),
    email: z.string().email('Enter a valid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(6, 'Confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type LoginValues = z.infer<typeof loginSchema>;
type SignupValues = z.infer<typeof signupSchema>;

export function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'login';
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>(initialMode);
  const [submitting, setSubmitting] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [googleOpen, setGoogleOpen] = useState(false);
  const [googleName, setGoogleName] = useState('');
  const [googleEmail, setGoogleEmail] = useState('');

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
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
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
      await signup({
        name: values.name,
        email: values.email,
        password: values.password,
      });
      toast.success('Account created! Let us personalize your roadmap.');
      navigate('/onboarding');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Signup failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (persona: 'beginner' | 'intermediate' | 'advanced' = 'intermediate') => {
    setSubmitting(true);
    try {
      await loginDemo(persona);
      toast.success(`Entered ${persona} Demo Persona.`);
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
    'w-full rounded-xl border border-borderc bg-canvas/70 px-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus:border-[#F9D83D] focus:outline-none focus:ring-2 focus:ring-[#F9D83D]/40';

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4 sm:p-6 lg:p-10">
      <div className="w-full max-w-5xl browser-panel overflow-hidden grid lg:grid-cols-12">
        {/* Left Column: Clean Form */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-6">
              <Link to="/" className="flex items-center gap-2 font-display font-extrabold text-lg text-primary">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F9D83D] text-[#171717]">
                  <Sparkles className="h-4 w-4" />
                </span>
                CareerPath AI
              </Link>
              <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
                <ArrowLeft className="h-4 w-4" /> Home
              </Button>
            </div>

            {mode !== 'forgot' && (
              <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-elevated p-1 mb-6 border border-borderc">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`rounded-xl py-2 text-sm font-semibold transition ${
                    mode === 'login' ? 'bg-surface text-primary shadow-sm' : 'text-secondary hover:text-primary'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className={`rounded-xl py-2 text-sm font-semibold transition ${
                    mode === 'signup' ? 'bg-surface text-primary shadow-sm' : 'text-secondary hover:text-primary'
                  }`}
                >
                  Sign Up
                </button>
              </div>
            )}

            {mode === 'login' && (
              <form onSubmit={loginForm.handleSubmit(handleLoginSubmit)} className="space-y-4">
                <div>
                  <h1 className="text-2xl font-extrabold text-primary">Welcome back</h1>
                  <p className="text-sm text-secondary mt-1">Sign in to continue your roadmap and skill progress.</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1.5">Email Address</label>
                  <input type="email" placeholder="you@college.edu" {...loginForm.register('email')} className={inputCls} />
                  {loginForm.formState.errors.email && (
                    <p className="text-xs text-rose-500 mt-1">{loginForm.formState.errors.email.message}</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-secondary">Password</label>
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-semibold text-[#7766D8] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      {...loginForm.register('password')}
                      className={`${inputCls} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label="Toggle password visibility"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-primary"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {loginForm.formState.errors.password && (
                    <p className="text-xs text-rose-500 mt-1">{loginForm.formState.errors.password.message}</p>
                  )}
                </div>

                <Button type="submit" className="w-full" size="lg" disabled={submitting}>
                  <Mail className="h-4 w-4" /> {submitting ? 'Signing in...' : 'Sign In'}
                </Button>
              </form>
            )}

            {mode === 'signup' && (
              <form onSubmit={signupForm.handleSubmit(handleSignupSubmit)} className="space-y-4">
                <div>
                  <h1 className="text-2xl font-extrabold text-primary">Create your student account</h1>
                  <p className="text-sm text-secondary mt-1">
                    After sign-up, a quick 6-step onboarding personalizes your career roadmap.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1.5">Full Name</label>
                  <input placeholder="e.g. Arya Netalkar" {...signupForm.register('name')} className={inputCls} />
                  {signupForm.formState.errors.name && (
                    <p className="text-xs text-rose-500 mt-1">{signupForm.formState.errors.name.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1.5">Email Address</label>
                  <input
                    type="email"
                    placeholder="arya@college.edu"
                    {...signupForm.register('email')}
                    className={inputCls}
                  />
                  {signupForm.formState.errors.email && (
                    <p className="text-xs text-rose-500 mt-1">{signupForm.formState.errors.email.message}</p>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-secondary mb-1.5">Password (6+ chars)</label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Create password"
                        {...signupForm.register('password')}
                        className={`${inputCls} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label="Toggle password visibility"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-primary"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {signupForm.formState.errors.password && (
                      <p className="text-xs text-rose-500 mt-1">{signupForm.formState.errors.password.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-secondary mb-1.5">Confirm Password</label>
                    <div className="relative">
                      <input
                        type={showConfirm ? 'text' : 'password'}
                        placeholder="Repeat password"
                        {...signupForm.register('confirmPassword')}
                        className={`${inputCls} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((v) => !v)}
                        aria-label="Toggle confirm password visibility"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-primary"
                      >
                        {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {signupForm.formState.errors.confirmPassword && (
                      <p className="text-xs text-rose-500 mt-1">
                        {signupForm.formState.errors.confirmPassword.message}
                      </p>
                    )}
                  </div>
                </div>

                <Button type="submit" className="w-full" size="lg" disabled={submitting}>
                  <UserPlus className="h-4 w-4" /> {submitting ? 'Creating Account...' : 'Create Account & Continue'}
                </Button>
              </form>
            )}

            {mode === 'forgot' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h1 className="text-2xl font-extrabold text-primary">Reset Password</h1>
                  <button onClick={() => switchMode('login')} className="text-xs font-semibold text-[#7766D8] hover:underline">
                    Back to Login
                  </button>
                </div>
                <p className="text-sm text-secondary">
                  Enter your registered email to generate a verification reset code.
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
                    <KeyRound className="h-4 w-4" /> Send Reset Code
                  </Button>
                </form>

                {sandboxCode && (
                  <form onSubmit={handleResetPassword} className="space-y-3 pt-4 border-t border-borderc">
                    <div className="rounded-xl border border-[#F9D83D] bg-[#FFFBEA] dark:bg-elevated p-3 text-xs text-primary">
                      Local Sandbox Verification Code:{' '}
                      <span className="font-mono font-bold text-[#7766D8]">{sandboxCode}</span>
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
                      Confirm New Password
                    </Button>
                  </form>
                )}
              </div>
            )}
          </div>

          {mode !== 'forgot' && (
            <div className="mt-6 pt-5 border-t border-borderc space-y-3">
              <div className="grid sm:grid-cols-2 gap-2.5">
                <Button type="button" variant="outline" onClick={() => setGoogleOpen(true)}>
                  <Chrome className="h-4 w-4 text-[#7766D8]" /> Continue with Google
                </Button>
                <Button type="button" variant="secondary" onClick={() => handleDemoLogin('intermediate')} disabled={submitting}>
                  <Sparkles className="h-4 w-4 text-[#F9D83D]" /> Try Sample Demo
                </Button>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 text-[11px]">
                <span className="text-muted">Demo Personas:</span>
                {(['beginner', 'intermediate', 'advanced'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDemoLogin(p)}
                    className="rounded-full border border-borderc bg-canvas px-2.5 py-0.5 font-semibold capitalize text-secondary hover:text-primary hover:border-[#F9D83D] transition"
                  >
                    {p}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-center text-muted">
                Google sandbox preview is local development only unless live OAuth credentials are configured.
              </p>
            </div>
          )}
        </div>

        {/* Right Column: Warm Yellow Editorial Illustration Panel */}
        <div className="lg:col-span-5 bg-[#F9D83D] text-[#171717] p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-[#FFF3A6]/70" />
          <div className="pointer-events-none absolute -bottom-12 -left-12 h-40 w-40 rounded-full bg-[#FFD928]" />

          <div className="relative z-10 space-y-4">
            <span className="inline-block rounded-full bg-[#171717] text-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
              PERSONAL CAREER MENTOR
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
              Know what to learn next — every single week.
            </h2>
            <p className="text-sm text-[#171717]/80 leading-relaxed">
              From your first HTML page to shipped portfolio projects and internship readiness checklists.
            </p>
          </div>

          <Card className="relative z-10 bg-white text-[#171717] border-none shadow-lg space-y-3 my-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#666666]">What You Unlock</span>
              <span className="rounded-full bg-[#FFF3A6] px-2.5 py-0.5 text-xs font-bold">Free</span>
            </div>
            <ul className="space-y-2 text-xs font-medium text-[#171717]">
              {[
                '12 comprehensive tech career guides',
                'Weighted skill-gap readiness engine',
                'Interactive 5-phase learning roadmap',
                'Monday–Sunday study planner & projects',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>

          <p className="relative z-10 text-xs font-semibold text-[#171717]/75">
            Designed for 1st & 2nd year college students.
          </p>
        </div>
      </div>

      <Modal
        open={googleOpen}
        onClose={() => setGoogleOpen(false)}
        title="Google Sign-In (Local Preview)"
        subtitle="Creates or signs into a local student account without external OAuth secrets."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleGoogleDemoSubmit} className="space-y-4">
          <Badge variant="cyan">
            <ShieldCheck className="h-3.5 w-3.5" /> Local OAuth Sandbox Preview
          </Badge>
          <div>
            <label className="block text-xs font-semibold text-secondary mb-1.5">Google Account Name</label>
            <input
              required
              value={googleName}
              onChange={(e) => setGoogleName(e.target.value)}
              placeholder="Sammed Patil"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-secondary mb-1.5">Google Email</label>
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
