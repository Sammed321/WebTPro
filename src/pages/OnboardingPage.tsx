import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Compass,
  GraduationCap,
  SkipForward,
  Sparkles,
  Target,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { CareerRole } from '../types';
import { Badge, Button, Card } from '../components/ui/Primitives';
import { BrandMark } from '../components/layout/AppShell';

const EXPERIENCE_LEVELS = [
  {
    value: 'Complete beginner',
    desc: 'I have little or no programming experience yet and want step-by-step guidance.',
  },
  {
    value: 'Know basic programming',
    desc: 'I understand variables, loops, and functions in C, Python, Java, or JS.',
  },
  {
    value: 'Have built small projects',
    desc: 'I have built simple pages, scripts, or mini college assignments.',
  },
  {
    value: 'Already have development experience',
    desc: 'I know Git, frameworks, or APIs and want to target internships directly.',
  },
];

const INTEREST_OPTIONS = [
  'Web Development',
  'Artificial Intelligence',
  'Machine Learning',
  'Cybersecurity',
  'Data Science',
  'UI/UX Design',
  'Cloud Computing',
  'App Development',
  'DevOps',
];

const AVAILABILITY_OPTIONS = [
  { label: '3–5 hours per week', hours: 4, note: 'Light steady pace alongside heavy exams' },
  { label: '5–10 hours per week', hours: 8, note: 'Balanced college semester rhythm' },
  { label: '10–15 hours per week', hours: 12, note: 'Recommended for building projects steadily' },
  { label: '15–20 hours per week', hours: 18, note: 'Fast progress toward internship readiness' },
  { label: '20+ hours per week', hours: 24, note: 'Intensive break / bootcamp-level pace' },
];

const CAREER_GOALS = [
  'Get my first internship',
  'Build industry-ready skills',
  'Prepare for placements',
  'Explore different technology domains',
  'Build a strong portfolio',
];

export function OnboardingPage() {
  const { user, setUserDirect } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [roles, setRoles] = useState<CareerRole[]>([]);

  // Form state
  const [name, setName] = useState(user?.name || '');
  const [college, setCollege] = useState(user?.college || '');
  const [academicYear, setAcademicYear] = useState<string>(user?.academicYear || '1st Year');
  const [department, setDepartment] = useState(user?.department || '');
  const [graduationYear, setGraduationYear] = useState(user?.graduationYear || '2028');
  const [experienceLevel, setExperienceLevel] = useState(user?.experienceLevel || 'Complete beginner');
  const [interests, setInterests] = useState<string[]>(
    user?.interests?.length ? user.interests : ['Web Development']
  );
  const [weeklyHours, setWeeklyHours] = useState<number>(user?.weeklyHours || 12);
  const [careerGoal, setCareerGoal] = useState(user?.careerGoal || 'Get my first internship');

  const [recommendation, setRecommendation] = useState<{
    roleId: string;
    roleName: string;
    difficulty: string;
    estimatedDuration: string;
    reason: string;
  } | null>(null);
  const [chosenRoleId, setChosenRoleId] = useState<string>('');

  useEffect(() => {
    api.roles.list().then((r) => setRoles(r.roles)).catch(() => {});
  }, []);

  const persistStep = async (complete = false) => {
    setSaving(true);
    try {
      const res = await api.auth.saveOnboarding({
        name: name.trim() || undefined,
        college: college.trim(),
        academicYear,
        graduationYear,
        department: department.trim(),
        experienceLevel,
        interests,
        weeklyHours,
        careerGoal,
        activeRoleId: complete ? chosenRoleId || recommendation?.roleId : undefined,
        complete,
      });
      setUserDirect(res.user);
      setRecommendation(res.recommendation);
      if (!chosenRoleId) setChosenRoleId(res.recommendation.roleId);
      return res;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save onboarding progress');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async () => {
    if (step === 2 && !name.trim()) {
      toast.error('Please enter your name so we can personalize your workspace.');
      return;
    }
    const res = await persistStep(false);
    if (res) {
      setStep((s) => Math.min(7, s + 1));
    }
  };

  const handleSkip = async () => {
    await persistStep(false);
    setStep((s) => Math.min(7, s + 1));
  };

  const handleFinish = async () => {
    const res = await persistStep(true);
    if (res) {
      toast.success('Your personalized CareerPath AI mentor plan is ready!');
      navigate('/dashboard');
    }
  };

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const inputCls =
    'w-full rounded-xl border border-borderc bg-elevated/70 px-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus:border-violet-500 focus:outline-none';

  return (
    <div className="min-h-screen bg-canvas grid-backdrop flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-2xl space-y-5">
        <div className="flex items-center justify-between">
          <BrandMark />
          <Badge variant="cyan">Step {step} of 7</Badge>
        </div>

        {/* Step Progress Indicator */}
        <div className="grid grid-cols-7 gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7].map((idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-all ${
                idx <= step ? 'bg-gradient-to-r from-violet-500 to-cyan-400' : 'bg-elevated'
              }`}
            />
          ))}
        </div>

        <Card className="p-6 sm:p-8 shadow-2xl space-y-6">
          {/* Screen 1 – Welcome */}
          {step === 1 && (
            <div className="space-y-4">
              <Badge variant="violet">
                <Sparkles className="h-3.5 w-3.5" /> Guided Setup (2 Minutes)
              </Badge>
              <h1 className="text-2xl sm:text-3xl font-bold text-primary">
                Let's build your technology career, one step at a time.
              </h1>
              <p className="text-sm sm:text-base text-secondary leading-relaxed">
                You do not need to have everything figured out today. CareerPath AI acts like a personal tech career
                mentor: we help you pick a fitting direction, check what you already know, and give you one clear next
                step each week.
              </p>
              <div className="grid gap-3 sm:grid-cols-3 pt-2">
                {[
                  { title: '1. Pick a Role', desc: 'Beginner-friendly career guides without confusing jargon.' },
                  { title: '2. Spot Gaps', desc: 'Honest skill checks that never waste time on things you know.' },
                  { title: '3. Follow Plan', desc: 'A weekly schedule & projects tuned to your college hours.' },
                ].map((c) => (
                  <div key={c.title} className="rounded-xl border border-borderc bg-elevated/60 p-3.5">
                    <p className="text-xs font-bold text-cyan-400">{c.title}</p>
                    <p className="text-xs text-secondary mt-1">{c.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Screen 2 – Academic Information */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-violet-400 text-xs font-semibold uppercase tracking-wider">
                <GraduationCap className="h-4 w-4" /> About You
              </div>
              <h2 className="text-2xl font-bold text-primary">Tell us about your academic background</h2>
              <p className="text-sm text-secondary">
                This helps us calibrate expectations for your year (1st-year exploration vs 2nd-year internship prep).
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-secondary mb-1.5">Your Name *</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Arya Netalkar" className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary mb-1.5">College Name (optional)</label>
                  <input value={college} onChange={(e) => setCollege(e.target.value)} placeholder="e.g. KLS Gogte Institute" className={inputCls} />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-secondary mb-1.5">Current Year</label>
                  <select value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className={inputCls}>
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary mb-1.5">Branch / Department</label>
                  <input value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="e.g. CSE / MCA / IT" className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary mb-1.5">Graduation Year</label>
                  <input value={graduationYear} onChange={(e) => setGraduationYear(e.target.value)} placeholder="2028" className={inputCls} />
                </div>
              </div>
            </div>
          )}

          {/* Screen 3 – Experience Level */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-primary">Where are you starting from right now?</h2>
              <p className="text-sm text-secondary">
                Be completely honest—there is no wrong answer. We adjust explanations and starter milestones accordingly.
              </p>
              <div className="space-y-2.5">
                {EXPERIENCE_LEVELS.map((opt) => {
                  const selected = experienceLevel === opt.value;
                  return (
                    <button
                      type="button"
                      key={opt.value}
                      onClick={() => setExperienceLevel(opt.value)}
                      className={`w-full text-left rounded-xl border p-4 transition ${
                        selected
                          ? 'border-violet-500 bg-violet-500/15'
                          : 'border-borderc bg-elevated/50 hover:border-violet-500/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-primary">{opt.value}</span>
                        {selected && <Check className="h-4 w-4 text-violet-400" />}
                      </div>
                      <p className="text-xs text-secondary mt-1">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Screen 4 – Career Interests */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
                <Compass className="h-4 w-4" /> Interests
              </div>
              <h2 className="text-2xl font-bold text-primary">Which technology areas sound interesting?</h2>
              <p className="text-sm text-secondary">
                Select one or more areas you are curious about. You can always explore other paths later.
              </p>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {INTEREST_OPTIONS.map((item) => {
                  const active = interests.includes(item);
                  return (
                    <button
                      type="button"
                      key={item}
                      onClick={() => toggleInterest(item)}
                      className={`rounded-xl border px-3.5 py-3 text-left text-sm font-medium transition flex items-center justify-between ${
                        active
                          ? 'border-cyan-500 bg-cyan-500/15 text-primary'
                          : 'border-borderc bg-elevated/50 text-secondary hover:text-primary'
                      }`}
                    >
                      <span>{item}</span>
                      {active && <Check className="h-4 w-4 text-cyan-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Screen 5 – Learning Availability */}
          {step === 5 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-violet-400 text-xs font-semibold uppercase tracking-wider">
                <Clock className="h-4 w-4" /> Weekly Commitment
              </div>
              <h2 className="text-2xl font-bold text-primary">How many hours can you realistically study each week?</h2>
              <p className="text-sm text-secondary">
                We use this to build a balanced Monday–Sunday study planner and realistic target completion dates.
              </p>
              <div className="space-y-2.5">
                {AVAILABILITY_OPTIONS.map((opt) => {
                  const selected = weeklyHours === opt.hours;
                  return (
                    <button
                      type="button"
                      key={opt.label}
                      onClick={() => setWeeklyHours(opt.hours)}
                      className={`w-full text-left rounded-xl border p-3.5 transition flex items-center justify-between ${
                        selected
                          ? 'border-violet-500 bg-violet-500/15'
                          : 'border-borderc bg-elevated/50 hover:border-violet-500/40'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-primary">{opt.label}</p>
                        <p className="text-xs text-secondary">{opt.note}</p>
                      </div>
                      {selected && <Check className="h-4 w-4 text-violet-400" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Screen 6 – Career Goal */}
          {step === 6 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
                <Target className="h-4 w-4" /> Your Main Objective
              </div>
              <h2 className="text-2xl font-bold text-primary">What is your main goal right now?</h2>
              <div className="space-y-2.5">
                {CAREER_GOALS.map((g) => {
                  const selected = careerGoal === g;
                  return (
                    <button
                      type="button"
                      key={g}
                      onClick={() => setCareerGoal(g)}
                      className={`w-full text-left rounded-xl border px-4 py-3.5 text-sm font-medium transition flex items-center justify-between ${
                        selected
                          ? 'border-emerald-500 bg-emerald-500/15 text-primary'
                          : 'border-borderc bg-elevated/50 text-secondary hover:text-primary'
                      }`}
                    >
                      <span>{g}</span>
                      {selected && <Check className="h-4 w-4 text-emerald-400" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Screen 7 – Confirmation & Starting Recommendation */}
          {step === 7 && (
            <div className="space-y-5">
              <Badge variant="emerald">Your Starting Recommendation</Badge>
              <h2 className="text-2xl font-bold text-primary">Here is your recommended starting path</h2>

              <div className="rounded-2xl border border-violet-500/35 bg-gradient-to-br from-violet-600/15 via-surface to-cyan-500/10 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-lg font-bold text-primary">
                    {recommendation?.roleName || 'Full Stack Web Developer'}
                  </span>
                  <Badge variant="cyan">{recommendation?.difficulty || 'Beginner-Friendly'}</Badge>
                </div>
                <p className="text-sm text-secondary">{recommendation?.reason}</p>
                <p className="text-xs text-muted">
                  Estimated pace: {weeklyHours} hrs/week · Typical timeline: {recommendation?.estimatedDuration}
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-secondary mb-1.5">
                  Want to start with a different role instead? (optional)
                </label>
                <select
                  value={chosenRoleId}
                  onChange={(e) => setChosenRoleId(e.target.value)}
                  className={inputCls}
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.roleName} ({r.difficulty})
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl border border-borderc bg-elevated/55 p-3.5 text-xs text-secondary">
                Guided Mode is enabled by default so every dashboard card, roadmap milestone, and skill lesson explains
                what to do next in plain English.
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-borderc">
            <div>
              {step > 1 && (
                <Button variant="outline" onClick={() => setStep((s) => Math.max(1, s - 1))} disabled={saving}>
                  <ArrowLeft className="h-4 w-4" /> Back
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {step > 1 && step < 7 && step !== 2 && (
                <Button variant="ghost" onClick={handleSkip} disabled={saving}>
                  <SkipForward className="h-4 w-4" /> Skip
                </Button>
              )}

              {step < 7 ? (
                <Button onClick={handleNext} disabled={saving}>
                  {saving ? 'Saving...' : 'Continue'} <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button onClick={handleFinish} disabled={saving} size="lg">
                  {saving ? 'Preparing Workspace...' : 'Enter My Guided Dashboard'} <ArrowRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
