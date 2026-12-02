import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Clock, FileSearch, FolderCheck, Globe, Lock, Mic, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import type { SkillPassportData } from '../types';
import { Badge, Button, Card, PageLoader } from '../components/ui/Primitives';

export function CareerStudioPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as 'jd' | 'passport' | 'reviewer' | 'interview') || 'jd';
  const [tab, setTab] = useState<'jd' | 'passport' | 'reviewer' | 'interview'>(initialTab);

  // JD Scanner
  const [jdTitle, setJdTitle] = useState('Software Engineering Intern');
  const [jdText, setJdText] = useState('');
  const [jdScan, setJdScan] = useState<Awaited<ReturnType<typeof api.career.scanJd>> | null>(null);

  // Skill Passport
  const [passport, setPassport] = useState<SkillPassportData | null>(null);
  const [slugDraft, setSlugDraft] = useState('');

  // Project Reviewer
  const [reviews, setReviews] = useState<Awaited<ReturnType<typeof api.career.listReviews>>['reviews']>([]);
  const [revTitle, setRevTitle] = useState('');
  const [revRepo, setRevRepo] = useState('');
  const [revLive, setRevLive] = useState('');
  const [revShot, setRevShot] = useState('');
  const [revDesc, setRevDesc] = useState('');

  // Mock Interview
  const [ivSession, setIvSession] = useState<Awaited<ReturnType<typeof api.career.startInterview>> | null>(null);
  const [ivMode, setIvMode] = useState<'standard' | 'timed'>('timed');
  const [ivAnswers, setIvAnswers] = useState<Record<string, string>>({});
  const [ivResult, setIvResult] = useState<Awaited<ReturnType<typeof api.career.submitInterview>> | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.career.passportMe(), api.career.listReviews()])
      .then(([pRes, rRes]) => {
        setPassport(pRes);
        setSlugDraft(pRes.privacy.passportSlug || '');
        setReviews(rRes.reviews);
      })
      .catch(() => toast.error('Could not load Career Studio data'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!ivSession || ivMode !== 'timed' || secondsLeft <= 0 || ivResult) return;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [ivSession, ivMode, secondsLeft, ivResult]);

  const switchTab = (next: 'jd' | 'passport' | 'reviewer' | 'interview') => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const handleJdScan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.career.scanJd(jdTitle, jdText);
      setJdScan(res);
      toast.success('Analyzed job description against your verified skills.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'JD scan failed');
    }
  };

  const handleSavePassport = async (nextPublic: boolean) => {
    try {
      const res = await api.career.updatePassportSettings({
        passportPublic: nextPublic,
        passportSlug: slugDraft.trim() || undefined,
      });
      setPassport(res);
      setSlugDraft(res.privacy.passportSlug || '');
      toast.success(nextPublic ? 'Skill Passport is now publicly shareable!' : 'Skill Passport set to Private.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update passport settings');
    }
  };

  const handleProjectReview = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.career.submitReview({
        title: revTitle,
        repoUrl: revRepo,
        liveUrl: revLive,
        screenshotUrl: revShot,
        description: revDesc,
      });
      toast.success(`Rubric evaluation saved (${res.overallScore}%) · +${res.xpAwarded} XP`);
      const list = await api.career.listReviews();
      setReviews(list.reviews);
      setRevTitle('');
      setRevRepo('');
      setRevLive('');
      setRevShot('');
      setRevDesc('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not submit review');
    }
  };

  const handleStartInterview = async () => {
    try {
      const res = await api.career.startInterview(ivMode, 20);
      setIvSession(res);
      setIvAnswers({});
      setIvResult(null);
      setSecondsLeft(res.durationMinutes * 60);
    } catch {
      toast.error('Could not start mock interview');
    }
  };

  const handleSubmitInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ivSession) return;
    try {
      const payload = ivSession.questions.map((q) => ({
        questionId: q.id,
        answerText: ivAnswers[q.id] || '',
      }));
      const res = await api.career.submitInterview(ivSession.sessionId, payload);
      setIvResult(res);
      toast.success(`Practice feedback ready! +${res.xpAwarded} XP`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not submit interview answers');
    }
  };

  if (loading) return <PageLoader label="Loading Career Studio tools..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <Badge variant="yellow">Career Readiness Suite</Badge>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-primary">Career Studio</h1>
          <p className="text-sm text-secondary mt-1">
            Compare internship descriptions, share your verified Skill Passport, review project quality, and practice mock interviews.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'jd', label: 'JD Scanner', icon: FileSearch },
            { id: 'passport', label: 'Skill Passport', icon: ShieldCheck },
            { id: 'reviewer', label: 'Project Reviewer', icon: FolderCheck },
            { id: 'interview', label: 'Mock Interview', icon: Mic },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => switchTab(t.id as typeof tab)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition ${
                  tab === t.id ? 'bg-[#F9D83D] text-[#171717]' : 'bg-surface border border-borderc text-secondary'
                }`}
              >
                <Icon className="h-4 w-4" /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: JD SKILL-GAP SCANNER */}
      {tab === 'jd' && (
        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-primary">Job Description Skill-Gap Scanner</h2>
            <p className="text-xs text-secondary">
              Extracts explicit requirements from your pasted posting without fabricating expectations, distinguishing Verified skills from Self-Reported claims.
            </p>
            <form onSubmit={handleJdScan} className="space-y-3">
              <input
                value={jdTitle}
                onChange={(e) => setJdTitle(e.target.value)}
                placeholder="Role title (e.g., Full Stack Developer Intern)"
                className="w-full rounded-xl border border-borderc bg-canvas px-3.5 py-2 text-sm text-primary"
              />
              <textarea
                rows={5}
                required
                minLength={20}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Paste required skills, preferred skills, and responsibilities..."
                className="w-full rounded-xl border border-borderc bg-canvas p-3 text-sm text-primary"
              />
              <Button type="submit">Scan Requirements & Evidence Gaps</Button>
            </form>
          </Card>

          {jdScan && (
            <Card className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-extrabold text-primary">{jdScan.jobTitle}</h3>
                <Badge variant={jdScan.comparison.fitPercent >= 70 ? 'emerald' : 'amber'}>
                  {jdScan.comparison.fitPercent}% Fit Score
                </Badge>
              </div>
              <div className="grid gap-4 md:grid-cols-3 text-xs">
                <div className="rounded-xl border border-[#16A34A]/35 bg-[#16A34A]/10 p-3 space-y-1.5">
                  <p className="font-bold text-[#15803D]">Verified Matches ({jdScan.comparison.verifiedMatches.length})</p>
                  {jdScan.comparison.verifiedMatches.map((m) => (
                    <Badge key={m.skillId} variant="emerald">{m.skillName}</Badge>
                  ))}
                </div>
                <div className="rounded-xl border border-[#F9D83D]/50 bg-[#FFF3A6]/40 p-3 space-y-1.5">
                  <p className="font-bold text-[#171717]">Self-Reported Only ({jdScan.comparison.selfReportedMatches.length})</p>
                  {jdScan.comparison.selfReportedMatches.map((m) => (
                    <Badge key={m.skillId} variant="amber">{m.skillName}</Badge>
                  ))}
                </div>
                <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 space-y-1.5">
                  <p className="font-bold text-rose-500">Missing Gaps ({jdScan.comparison.missingRequirements.length})</p>
                  {jdScan.comparison.missingRequirements.map((m) => (
                    <Badge key={m.skillId} variant="rose">{m.skillName}</Badge>
                  ))}
                </div>
              </div>
              {jdScan.recommendedPrepTasks.length > 0 && (
                <div className="space-y-1 text-xs text-secondary">
                  <p className="font-bold text-primary">Next Preparation Actions:</p>
                  {jdScan.recommendedPrepTasks.map((t, i) => (
                    <p key={i}>• {t}</p>
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>
      )}

      {/* TAB 2: SKILL PASSPORT */}
      {tab === 'passport' && passport && (
        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-extrabold text-primary">Shareable Skill Passport & Privacy</h2>
                <p className="text-xs text-secondary">
                  Private by default. Enable public sharing only when you want recruiters or mentors to view your verified portfolio.
                </p>
              </div>
              <Badge variant={passport.privacy.passportPublic ? 'emerald' : 'neutral'}>
                {passport.privacy.passportPublic ? (
                  <>
                    <Globe className="h-3.5 w-3.5" /> Public Link Active
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" /> Private Profile
                  </>
                )}
              </Badge>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
              <input
                value={slugDraft}
                onChange={(e) => setSlugDraft(e.target.value)}
                placeholder="custom-url-slug (lowercase-letters-numbers)"
                className="flex-1 rounded-xl border border-borderc bg-canvas px-3.5 py-2 text-sm text-primary"
              />
              <Button variant={passport.privacy.passportPublic ? 'outline' : 'primary'} onClick={() => handleSavePassport(!passport.privacy.passportPublic)}>
                {passport.privacy.passportPublic ? 'Set Private' : 'Publish Skill Passport'}
              </Button>
              {passport.privacy.passportPublic && passport.privacy.passportSlug && (
                <Link to={`/passport/${passport.privacy.passportSlug}`}>
                  <Button variant="secondary" size="sm">View Public Page</Button>
                </Link>
              )}
            </div>
          </Card>

          <Card className="p-6 space-y-4">
            <h3 className="text-base font-bold text-primary">Verified & Tracked Skills ({passport.verifiedSkills.length})</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {passport.verifiedSkills.slice(0, 12).map((sk) => (
                <div key={sk.skillId} className="rounded-xl border border-borderc bg-canvas p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-primary">{sk.skillName}</span>
                    <Badge variant={sk.validationTier === 'project_demonstrated' ? 'emerald' : sk.validationTier === 'assessment_verified' ? 'violet' : 'neutral'}>
                      {sk.validationTier.replace('_', ' ')}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-secondary">{sk.verificationMethod}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* TAB 3: PROJECT REVIEWER */}
      {tab === 'reviewer' && (
        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-primary">Transparent Project Rubric Reviewer</h2>
            <p className="text-xs text-secondary">
              Evaluates your submitted architecture notes, links, and error handling against a 6-axis engineering rubric.
            </p>
            <form onSubmit={handleProjectReview} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <input required value={revTitle} onChange={(e) => setRevTitle(e.target.value)} placeholder="Project Title" className="rounded-xl border border-borderc bg-canvas px-3.5 py-2 text-sm text-primary" />
                <input required value={revRepo} onChange={(e) => setRevRepo(e.target.value)} placeholder="GitHub Repo URL (https://...)" className="rounded-xl border border-borderc bg-canvas px-3.5 py-2 text-sm text-primary" />
                <input value={revLive} onChange={(e) => setRevLive(e.target.value)} placeholder="Live Demo URL (optional)" className="rounded-xl border border-borderc bg-canvas px-3.5 py-2 text-sm text-primary" />
                <input value={revShot} onChange={(e) => setRevShot(e.target.value)} placeholder="Screenshot URL (optional)" className="rounded-xl border border-borderc bg-canvas px-3.5 py-2 text-sm text-primary" />
              </div>
              <textarea required minLength={20} rows={4} value={revDesc} onChange={(e) => setRevDesc(e.target.value)} placeholder="Describe features, architecture, validation/error handling, README setup..." className="w-full rounded-xl border border-borderc bg-canvas p-3 text-sm text-primary" />
              <Button type="submit">Run Rubric Review</Button>
            </form>
          </Card>

          {reviews.map((r) => (
            <Card key={r.id} className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-primary">{r.title}</h3>
                <Badge variant="violet">{r.overallScore}% Rubric Score · {r.inspectionStatus}</Badge>
              </div>
              <ul className="space-y-1 text-xs text-secondary list-disc pl-4">
                {r.feedbackItems.map((f, i) => <li key={i}>{f}</li>)}
              </ul>
              {r.improvementTasks.length > 0 && (
                <div className="text-xs text-primary space-y-1 pt-2 border-t border-borderc">
                  <strong>Actionable Tasks:</strong>
                  {r.improvementTasks.map((t, i) => <p key={i}>• {t}</p>)}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* TAB 4: AI MOCK INTERVIEW */}
      {tab === 'interview' && (
        <Card className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-primary">Career Mock Interview Practice</h2>
              <p className="text-xs text-secondary">Heuristic structure coaching (not an objective score) across Technical, Complexity & STAR prompts.</p>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Interview mode"
                value={ivMode}
                onChange={(e) => setIvMode(e.target.value as 'standard' | 'timed')}
                className="rounded-xl border border-borderc bg-canvas px-3 py-1.5 text-xs font-semibold text-primary"
              >
                <option value="timed">Timed Mode (20 min)</option>
                <option value="standard">Untimed Practice</option>
              </select>
              <Button size="sm" onClick={handleStartInterview}>Start New Session</Button>
            </div>
          </div>

          {ivSession && (
            <form onSubmit={handleSubmitInterview} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-canvas border border-borderc p-3 text-xs">
                <span>Role: <strong>{ivSession.roleName}</strong> · {ivSession.disclaimer}</span>
                {ivMode === 'timed' && (
                  <Badge variant="amber">
                    <Clock className="h-3.5 w-3.5" /> {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
                  </Badge>
                )}
              </div>

              {ivSession.questions.map((q, idx) => (
                <div key={q.id} className="space-y-2 rounded-xl border border-borderc bg-canvas/50 p-4">
                  <div className="flex items-center justify-between">
                    <Badge variant="violet">{q.type}</Badge>
                    <span className="text-[11px] text-muted">{q.topic}</span>
                  </div>
                  <p className="text-sm font-bold text-primary">{idx + 1}. {q.prompt}</p>
                  <textarea
                    rows={3}
                    required
                    value={ivAnswers[q.id] || ''}
                    onChange={(e) => setIvAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                    placeholder="Type your response as you would speak it..."
                    className="w-full rounded-xl border border-borderc bg-surface p-3 text-xs text-primary"
                  />
                </div>
              ))}

              <Button type="submit">Submit Interview Answers for Feedback</Button>
            </form>
          )}

          {ivResult && (
            <div className="rounded-xl border border-[#16A34A]/40 bg-[#16A34A]/10 p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <strong className="text-sm text-primary">{ivResult.summary.evaluationType}</strong>
                <Badge variant="emerald">{ivResult.summary.strongCount}/{ivResult.summary.totalQuestions} Strong</Badge>
              </div>
              {ivResult.summary.itemFeedback.map((fb) => (
                <div key={fb.questionId} className="rounded-lg bg-surface border border-borderc p-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-primary">{fb.topic}</span>
                    <Badge variant={fb.qualityLabel.includes('Strong') ? 'emerald' : 'amber'}>{fb.qualityLabel}</Badge>
                  </div>
                  <p className="text-secondary">{fb.coachingTip}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
