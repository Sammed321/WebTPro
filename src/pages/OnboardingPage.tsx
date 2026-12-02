import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight, Check, Clock, Compass, GraduationCap, SkipForward, Sparkles, Target } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { CareerRole } from '../types';
import { Badge, Button, Card } from '../components/ui/Primitives';

const EXPERIENCE_LEVELS = [
  { value: 'Complete beginner', label: 'Complete Beginner', desc: 'Little or no programming background yet.' },
  { value: 'Know basic programming', label: 'Basic Knowledge', desc: 'Familiar with variables, loops, and functions.' },
  { value: 'Have built small projects', label: 'Intermediate', desc: 'Have built small web pages, scripts, or college projects.' },
  { value: 'Already have development experience', label: 'Experienced', desc: 'Comfortable with Git, frameworks, and APIs.' },
];

const INTEREST_OPTIONS = [
  'Web Development',
  'Artificial Intelligence',
  'Cybersecurity',
  'Data Science',
  'UI/UX Design',
  'Cloud Computing',
  'App Development',
];

const AVAILABILITY_OPTIONS = [
  { label: '3–5 hours per week', hours: 4, note: 'Light steady pace during exams' },
  { label: '5–10 hours per week', hours: 8, note: 'Balanced weekly college rhythm' },
  { label: '10–15 hours per week', hours: 12, note: 'Recommended for steady project building' },
  { label: '15+ hours per week', hours: 18, note: 'Intensive internship-prep pace' },
];

export function OnboardingPage() {
  const { user, setUserDirect } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [roles, setRoles] = useState<CareerRole[]>([]);

  const [name, setName] = useState(user?.name || '');
  const [college, setCollege] = useState(user?.college || '');
  const [degree, setDegree] = useState(user?.department || 'B.Tech / MCA');
  const [academicYear, setAcademicYear] = useState<string>(user?.academicYear || '1st Year');
  const [semester, setSemester] = useState('Semester 1');
  const [experienceLevel, setExperienceLevel] = useState(user?.experienceLevel || 'Complete beginner');
  const [interests, setInterests] = useState<string[]>(user?.interests?.length ? user.interests : ['Web Development']);
  const [chosenRoleId, setChosenRoleId] = useState<string>(user?.activeRoleId || 'fullstack-web-developer');
  const [weeklyHours, setWeeklyHours] = useState<number>(user?.weeklyHours || 10);
  const [recommendation, setRecommendation] = useState<{
    roleId: string;
    roleName: string;
    difficulty: string;
    estimatedDuration: string;
    reason: string;
  } | null>(null);

  useEffect(() => {
    api.roles.list().then((r) => setRoles(r.roles)).catch(() => {});
  }, []);

  const persist = async (complete = false) => {
    setSaving(true);
    try {
      const res = await api.auth.saveOnboarding({
        name: name.trim() || undefined,
        college: college.trim(),
        academicYear,
        department: `${degree} (${semester})`,
        experienceLevel,
        interests,
        weeklyHours,
        activeRoleId: chosenRoleId,
        complete,
      });
      setUserDirect(res.user);
      setRecommendation(res.recommendation);
      if (step < 4 && res.recommendation?.roleId && !user?.activeRoleId) {
        setChosenRoleId(res.recommendation.roleId);
      }
      return res;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save progress');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async () => {
    if (step === 1 && !name.trim()) {
      toast.error('Please enter your name to personalize your roadmap.');
      return;
    }
    const res = await persist(false);
    if (res) setStep((s) => Math.min(6, s + 1));
  };

  const handleSkip = async () => {
    await persist(false);
    setStep((s) => Math.min(6, s + 1));
  };

  const handleFinish = async () => {
    const res = await persist(true);
    if (res) {
      toast.success('Onboarding complete! Welcome to your personalized dashboard.');
      navigate('/dashboard');
    }
  };

  const toggleInterest = (item: string) => {
    setInterests((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
  };

  const inputCls =
    'w-full rounded-xl border border-borderc bg-canvas/70 px-3.5 py-2.5 text-sm text-primary focus:border-[#F9D83D] focus:outline-none';

  const selectedRole = roles.find((r) => r.id === chosenRoleId);

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-2xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-display font-extrabold text-lg text-primary">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F9D83D] text-[#171717]">
              <Sparkles className="h-4 w-4" />
            </span>
            CareerPath AI
          </div>
          <Badge variant="yellow">Step {step} of 6</Badge>
        </div>

        <div className="grid grid-cols-6 gap-1.5">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div key={idx} className={`h-2 rounded-full ${idx <= step ? 'bg-[#F9D83D]' : 'bg-borderc'}`} />
          ))}
        </div>

        <Card className="p-6 sm:p-8 rounded-3xl space-y-6">
          {/* Step 1: Personal Information */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7766D8]">
                <GraduationCap className="h-4 w-4" /> Step 1 · Personal Information
              </div>
              <h1 className="text-2xl font-extrabold text-primary">Tell us a bit about your academic stage</h1>
              <p className="text-sm text-secondary">
                Let's build your technology career, one step at a time.
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1.5">Name *</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1.5">College</label>
                  <input value={college} onChange={(e) => setCollege(e.target.value)} placeholder="College / University" className={inputCls} />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1.5">Degree / Branch</label>
                  <input value={degree} onChange={(e) => setDegree(e.target.value)} placeholder="B.Tech CSE / MCA" className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1.5">Current Year</label>
                  <select value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className={inputCls}>
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1.5">Semester</label>
                  <select value={semester} onChange={(e) => setSemester(e.target.value)} className={inputCls}>
                    {['Semester 1', 'Semester 2', 'Semester 3', 'Semester 4', 'Semester 5', 'Semester 6'].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Experience Level */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#7766D8]">
                Step 2 · Experience Level
              </div>
              <h2 className="text-2xl font-extrabold text-primary">What is your current coding experience?</h2>
              <div className="space-y-2.5">
                {EXPERIENCE_LEVELS.map((opt) => {
                  const active = experienceLevel === opt.value;
                  return (
                    <button
                      type="button"
                      key={opt.value}
                      onClick={() => setExperienceLevel(opt.value)}
                      className={`w-full text-left rounded-2xl border p-4 transition flex items-center justify-between ${
                        active ? 'border-[#171717] bg-[#FFF3A6]/60' : 'border-borderc bg-canvas/50 hover:border-[#F9D83D]'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold text-primary">{opt.label}</p>
                        <p className="text-xs text-secondary mt-0.5">{opt.desc}</p>
                      </div>
                      {active && <Check className="h-4 w-4 text-[#171717]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 3: Interests */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#39B8A5]">
                <Compass className="h-4 w-4" /> Step 3 · Interests
              </div>
              <h2 className="text-2xl font-extrabold text-primary">Which tech areas excite you most?</h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {INTEREST_OPTIONS.map((item) => {
                  const active = interests.includes(item);
                  return (
                    <button
                      type="button"
                      key={item}
                      onClick={() => toggleInterest(item)}
                      className={`rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition flex items-center justify-between ${
                        active ? 'border-[#171717] bg-[#F9D83D] text-[#171717]' : 'border-borderc bg-canvas/60 text-secondary'
                      }`}
                    >
                      <span>{item}</span>
                      {active && <Check className="h-4 w-4" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 4: Career Goal */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7766D8]">
                <Target className="h-4 w-4" /> Step 4 · Choose Your Desired Career
              </div>
              <h2 className="text-2xl font-extrabold text-primary">Select your primary target career path</h2>
              {recommendation && (
                <div className="rounded-xl bg-[#FFF3A6]/60 border border-[#F9D83D] p-3 text-xs text-[#171717]">
                  <strong>Suggested match ({recommendation.roleName}):</strong> {recommendation.reason}
                </div>
              )}
              <div className="grid gap-2.5 sm:grid-cols-2 max-h-72 overflow-y-auto pr-1">
                {roles.map((r) => {
                  const active = chosenRoleId === r.id;
                  return (
                    <button
                      type="button"
                      key={r.id}
                      onClick={() => setChosenRoleId(r.id)}
                      className={`rounded-2xl border p-3.5 text-left transition ${
                        active ? 'border-[#171717] bg-[#FFF3A6]/70' : 'border-borderc bg-canvas/50 hover:border-[#F9D83D]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-primary">{r.roleName}</span>
                        {active && <Check className="h-4 w-4 text-[#171717] shrink-0" />}
                      </div>
                      <p className="text-[11px] text-secondary mt-0.5">
                        {r.difficulty} · {r.estimatedDuration}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 5: Weekly Learning Availability */}
          {step === 5 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#39B8A5]">
                <Clock className="h-4 w-4" /> Step 5 · Weekly Learning Availability
              </div>
              <h2 className="text-2xl font-extrabold text-primary">How much time can you invest each week?</h2>
              <div className="space-y-2.5">
                {AVAILABILITY_OPTIONS.map((opt) => {
                  const active = weeklyHours === opt.hours;
                  return (
                    <button
                      type="button"
                      key={opt.label}
                      onClick={() => setWeeklyHours(opt.hours)}
                      className={`w-full text-left rounded-2xl border p-4 transition flex items-center justify-between ${
                        active ? 'border-[#171717] bg-[#FFF3A6]/70' : 'border-borderc bg-canvas/50 hover:border-[#F9D83D]'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold text-primary">{opt.label}</p>
                        <p className="text-xs text-secondary">{opt.note}</p>
                      </div>
                      {active && <Check className="h-4 w-4 text-[#171717]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 6: Personalized Onboarding Summary */}
          {step === 6 && (
            <div className="space-y-5">
              <Badge variant="emerald">Step 6 · Personalized Summary</Badge>
              <h2 className="text-2xl font-extrabold text-primary">Your CareerPath AI setup is ready!</h2>

              <div className="grid gap-3 sm:grid-cols-2 text-sm">
                <div className="rounded-2xl border border-borderc bg-canvas/70 p-4">
                  <span className="text-xs text-muted block">Student Profile</span>
                  <strong className="text-primary">{name || 'Student'}</strong>
                  <p className="text-xs text-secondary mt-0.5">
                    {academicYear} · {degree} ({semester})
                  </p>
                </div>
                <div className="rounded-2xl border border-[#F9D83D] bg-[#FFF3A6]/50 p-4">
                  <span className="text-xs text-[#666666] block">Selected Career Goal</span>
                  <strong className="text-[#171717]">{selectedRole?.roleName || recommendation?.roleName}</strong>
                  <p className="text-xs text-[#666666] mt-0.5">
                    {weeklyHours} hrs/week · {experienceLevel}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-borderc bg-canvas/60 p-4 text-xs text-secondary">
                Next: We will open your guided dashboard showing your <strong>Single Next Action</strong>, skill-gap
                assessment, and a balanced weekly study plan.
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-borderc">
            <div>
              {step > 1 && (
                <Button variant="outline" onClick={() => setStep((s) => Math.max(1, s - 1))} disabled={saving}>
                  <ArrowLeft className="h-4 w-4" /> Back
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {step > 1 && step < 6 && (
                <Button variant="ghost" onClick={handleSkip} disabled={saving}>
                  <SkipForward className="h-4 w-4" /> Skip
                </Button>
              )}

              {step < 6 ? (
                <Button onClick={handleNext} disabled={saving}>
                  {saving ? 'Saving...' : 'Continue'} <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button onClick={handleFinish} disabled={saving} size="lg">
                  {saving ? 'Building Dashboard...' : 'Launch My Career Dashboard'} <ArrowRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
