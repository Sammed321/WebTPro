import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Bug, CheckCircle2, Code2, Info, RefreshCw, Sparkles, Terminal } from 'lucide-react';
import { api } from '../lib/api';
import type { CodingProblemDetail, CodingProblemSummary, DebuggingProblem, RevisionItem } from '../types';
import { Badge, Button, Card, PageLoader } from '../components/ui/Primitives';

const LANGUAGES = ['javascript', 'python', 'java', 'cpp', 'sql'] as const;

export function ArenaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as 'coding' | 'debug' | 'revision') || 'coding';
  const [tab, setTab] = useState<'coding' | 'debug' | 'revision'>(initialTab);

  // Coding Arena state
  const [sandboxConfigured, setSandboxConfigured] = useState(false);
  const [execNotice, setExecNotice] = useState('');
  const [problems, setProblems] = useState<CodingProblemSummary[]>([]);
  const [selectedProblem, setSelectedProblem] = useState<CodingProblemDetail | null>(null);
  const [submissions, setSubmissions] = useState<Array<{ id: string; language: string; execution_status: string; attempt_number: number; passed_tests: number; total_tests: number; created_at: string }>>([]);
  const [language, setLanguage] = useState<(typeof LANGUAGES)[number]>('javascript');
  const [codeDraft, setCodeDraft] = useState('');
  const [submitFeedback, setSubmitFeedback] = useState<string | null>(null);
  const [submittingCode, setSubmittingCode] = useState(false);
  const [catFilter, setCatFilter] = useState('All');
  const [diffFilter, setDiffFilter] = useState('All');

  // Debugging Arena state
  const [debugProblems, setDebugProblems] = useState<DebuggingProblem[]>([]);
  const [activeDebug, setActiveDebug] = useState<DebuggingProblem | null>(null);
  const [debugCode, setDebugCode] = useState('');
  const [debugExplanation, setDebugExplanation] = useState('');
  const [debugResult, setDebugResult] = useState<{ codeCorrect: boolean; explanationScore: number; feedback: string; referenceExplanation: string; xpAwarded: number } | null>(null);

  // Smart Revision state
  const [revisionItems, setRevisionItems] = useState<RevisionItem[]>([]);
  const [revStats, setRevStats] = useState({ dueCount: 0, accuracyPercent: 0 });
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  const loadCodingDetail = async (id: string, langPref?: (typeof LANGUAGES)[number]) => {
    try {
      const res = await api.arena.getProblem(id);
      setSelectedProblem(res.problem);
      setSubmissions(res.submissions);
      const nextLang = langPref || (id.includes('sql') ? 'sql' : 'javascript');
      setLanguage(nextLang);
      setCodeDraft(res.problem.starterCode[nextLang] || '');
      setSubmitFeedback(null);
    } catch {
      toast.error('Could not load coding problem');
    }
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [cRes, dRes, rRes] = await Promise.all([
        api.arena.listProblems(),
        api.arena.listDebug(),
        api.arena.listRevision(),
      ]);
      setSandboxConfigured(cRes.sandboxConfigured);
      setExecNotice(cRes.executionModeNotice);
      setProblems(cRes.problems);
      if (cRes.problems[0]) await loadCodingDetail(cRes.problems[0].id);

      setDebugProblems(dRes.problems);
      if (dRes.problems[0]) {
        setActiveDebug(dRes.problems[0]);
        setDebugCode(dRes.problems[0].buggyCode);
      }

      setRevisionItems(rRes.items);
      setRevStats({ dueCount: rRes.dueCount, accuracyPercent: rRes.accuracyPercent });
    } catch {
      toast.error('Failed to load Practice Arena');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const switchTab = (next: 'coding' | 'debug' | 'revision') => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const handleLanguageChange = (nextLang: (typeof LANGUAGES)[number]) => {
    setLanguage(nextLang);
    if (selectedProblem) {
      setCodeDraft(selectedProblem.starterCode[nextLang] || '');
    }
  };

  const handleCodingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProblem) return;
    setSubmittingCode(true);
    setSubmitFeedback(null);
    try {
      const res = await api.arena.submitCode(selectedProblem.id, {
        language,
        code: codeDraft,
        timeTakenSeconds: 180,
      });
      setSubmitFeedback(res.message);
      toast.info(res.executionStatus === 'accepted' ? `Accepted! +${res.xpAwarded} XP` : res.message);
      await loadCodingDetail(selectedProblem.id, language);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Submission rejected');
    } finally {
      setSubmittingCode(false);
    }
  };

  const handleDebugSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDebug) return;
    try {
      const res = await api.arena.submitDebug(activeDebug.id, {
        submittedCode: debugCode,
        explanationText: debugExplanation,
      });
      setDebugResult(res);
      if (res.codeCorrect) toast.success(`Debug patch verified! ${res.xpAwarded ? `+${res.xpAwarded} XP` : ''}`);
      else toast.info('Review the feedback on code patch and explanation.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not evaluate debug submission');
    }
  };

  const handleReviewCard = async (itemId: string, isCorrect: boolean) => {
    try {
      const res = await api.arena.submitRevision(itemId, isCorrect, isCorrect ? 4 : 2);
      toast.success(`Scheduled next review in ${res.nextIntervalDays} day(s)${res.xpAwarded ? ` · +${res.xpAwarded} XP` : ''}`);
      const rRes = await api.arena.listRevision();
      setRevisionItems(rRes.items);
      setRevStats({ dueCount: rRes.dueCount, accuracyPercent: rRes.accuracyPercent });
    } catch {
      toast.error('Could not record revision review');
    }
  };

  if (loading) return <PageLoader label="Loading Coding, Debugging & Spaced Repetition Arena..." />;

  const filteredProblems = problems.filter(
    (p) => (catFilter === 'All' || p.category === catFilter) && (diffFilter === 'All' || p.difficulty === diffFilter)
  );
  const categories = ['All', ...Array.from(new Set(problems.map((p) => p.category)))];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <Badge variant="yellow">Hands-On Technical Practice</Badge>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-primary">Practice & Revision Arena</h1>
          <p className="text-sm text-secondary mt-1">
            Solve career-aligned algorithms, fix real buggy code with cause explanations, and master weak topics via spaced repetition.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'coding', label: 'Coding Arena', icon: Code2 },
            { id: 'debug', label: 'Debugging Arena', icon: Bug },
            { id: 'revision', label: `Smart Revision (${revStats.dueCount} due)`, icon: RefreshCw },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => switchTab(t.id as typeof tab)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition ${
                  tab === t.id
                    ? 'bg-[#F9D83D] text-[#171717]'
                    : 'bg-surface border border-borderc text-secondary hover:text-primary'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: CODING ARENA */}
      {tab === 'coding' && (
        <div className="space-y-6">
          {!sandboxConfigured && (
            <Card className="bg-[#FFFBEA] dark:bg-elevated border-[#F9D83D]/50 p-4 flex items-start gap-3 text-xs text-primary">
              <Info className="h-4 w-4 text-[#7766D8] shrink-0 mt-0.5" />
              <span>
                <strong>Sandbox Execution Security Notice:</strong> {execNotice}
              </span>
            </Card>
          )}

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Problem Selector List */}
            <Card className="lg:col-span-4 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <select
                  aria-label="Filter category"
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  className="rounded-xl border border-borderc bg-canvas px-2.5 py-2 text-xs text-primary"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  aria-label="Filter difficulty"
                  value={diffFilter}
                  onChange={(e) => setDiffFilter(e.target.value)}
                  className="rounded-xl border border-borderc bg-canvas px-2.5 py-2 text-xs text-primary"
                >
                  {['All', 'Easy', 'Medium', 'Hard'].map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
                {filteredProblems.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => loadCodingDetail(p.id)}
                    className={`w-full text-left rounded-xl border p-3 transition space-y-1 ${
                      selectedProblem?.id === p.id
                        ? 'border-[#F9D83D] bg-[#FFF3A6]/35'
                        : 'border-borderc bg-canvas/60 hover:border-[#F9D83D]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={p.difficulty === 'Easy' ? 'emerald' : p.difficulty === 'Medium' ? 'amber' : 'rose'}>
                        {p.difficulty}
                      </Badge>
                      <span className="text-[11px] text-muted">{p.userProgress.attempts} tries</span>
                    </div>
                    <p className="text-sm font-bold text-primary">{p.title}</p>
                    <p className="text-[11px] text-secondary">{p.category}</p>
                  </button>
                ))}
              </div>
            </Card>

            {/* Active Problem + Editor */}
            <Card className="lg:col-span-8 space-y-5">
              {selectedProblem && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-borderc pb-3">
                    <div>
                      <h2 className="text-xl font-extrabold text-primary">{selectedProblem.title}</h2>
                      <p className="text-xs text-secondary mt-0.5">
                        {selectedProblem.category} · Milestone: {selectedProblem.milestoneKey}
                      </p>
                    </div>
                    <select
                      aria-label="Select programming language"
                      value={language}
                      onChange={(e) => handleLanguageChange(e.target.value as (typeof LANGUAGES)[number])}
                      className="rounded-xl border border-borderc bg-canvas px-3 py-1.5 text-xs font-bold text-primary"
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l} value={l}>{l.toUpperCase()}</option>
                      ))}
                    </select>
                  </div>

                  <p className="text-sm text-primary leading-relaxed">{selectedProblem.statement}</p>

                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    <div className="rounded-xl bg-canvas border border-borderc p-3 space-y-1">
                      <p className="font-bold text-primary">Examples</p>
                      {selectedProblem.examples.map((ex, i) => (
                        <p key={i} className="font-mono text-[11px] text-secondary">
                          In: {ex.input} → Out: {ex.output}
                        </p>
                      ))}
                    </div>
                    <div className="rounded-xl bg-canvas border border-borderc p-3 space-y-1">
                      <p className="font-bold text-primary">Constraints & Visible Tests ({selectedProblem.visibleTests.length} + {selectedProblem.hiddenTestsCount} hidden)</p>
                      {selectedProblem.constraints.map((c, i) => (
                        <p key={i} className="text-[11px] text-secondary">• {c}</p>
                      ))}
                    </div>
                  </div>

                  <form onSubmit={handleCodingSubmit} className="space-y-3">
                    <label className="text-xs font-bold text-secondary flex items-center gap-1.5">
                      <Terminal className="h-3.5 w-3.5" /> Solution Editor ({language})
                    </label>
                    <textarea
                      rows={9}
                      value={codeDraft}
                      onChange={(e) => setCodeDraft(e.target.value)}
                      className="w-full rounded-xl border border-borderc bg-canvas p-3 font-mono text-xs text-primary focus:border-[#F9D83D] focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-muted">
                        Hint: {selectedProblem.hints[0]}
                      </span>
                      <Button type="submit" disabled={submittingCode}>
                        <Sparkles className="h-4 w-4" />
                        {submittingCode ? 'Submitting...' : 'Submit Solution'}
                      </Button>
                    </div>
                  </form>

                  {submitFeedback && (
                    <div className="rounded-xl border border-[#7766D8]/40 bg-[#7766D8]/10 p-3 text-xs text-primary">
                      {submitFeedback}
                    </div>
                  )}

                  {submissions.length > 0 && (
                    <div className="pt-3 border-t border-borderc space-y-1.5">
                      <p className="text-xs font-bold text-muted uppercase">Submission History</p>
                      <div className="flex flex-wrap gap-2">
                        {submissions.slice(0, 6).map((s) => (
                          <Badge key={s.id} variant={s.execution_status === 'accepted' ? 'emerald' : 'neutral'}>
                            #{s.attempt_number} {s.language} · {s.execution_status}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: DEBUGGING ARENA */}
      {tab === 'debug' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4 space-y-2.5">
            <h2 className="text-sm font-bold text-primary">Buggy Code Challenges</h2>
            {debugProblems.map((dp) => (
              <button
                key={dp.id}
                type="button"
                onClick={() => {
                  setActiveDebug(dp);
                  setDebugCode(dp.buggyCode);
                  setDebugExplanation('');
                  setDebugResult(null);
                }}
                className={`w-full text-left rounded-xl border p-3 transition space-y-1 ${
                  activeDebug?.id === dp.id
                    ? 'border-[#F9D83D] bg-[#FFF3A6]/35'
                    : 'border-borderc bg-canvas/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Badge variant="cyan">{dp.language}</Badge>
                  {dp.userProgress.solved && <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />}
                </div>
                <p className="text-sm font-bold text-primary">{dp.title}</p>
              </button>
            ))}
          </Card>

          <Card className="lg:col-span-8 space-y-4">
            {activeDebug && (
              <form onSubmit={handleDebugSubmit} className="space-y-4">
                <div>
                  <Badge variant="rose">Broken Behavior</Badge>
                  <h2 className="text-xl font-extrabold text-primary mt-1">{activeDebug.title}</h2>
                  <p className="text-xs sm:text-sm text-secondary mt-1">{activeDebug.brokenBehavior}</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-secondary mb-1">Step 1 — Fix the Buggy Code</label>
                  <textarea
                    rows={7}
                    value={debugCode}
                    onChange={(e) => setDebugCode(e.target.value)}
                    className="w-full rounded-xl border border-borderc bg-canvas p-3 font-mono text-xs text-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-secondary mb-1">Step 2 — Explain Why It Failed (evaluated independently)</label>
                  <textarea
                    rows={3}
                    required
                    value={debugExplanation}
                    onChange={(e) => setDebugExplanation(e.target.value)}
                    placeholder="Explain the root cause in plain English (min 10 characters)..."
                    className="w-full rounded-xl border border-borderc bg-canvas p-3 text-xs text-primary"
                  />
                </div>

                <Button type="submit">Check Code Fix & Explanation</Button>

                {debugResult && (
                  <div className="rounded-xl border border-borderc bg-canvas p-4 space-y-2 text-xs">
                    <div className="flex flex-wrap gap-2">
                      <Badge variant={debugResult.codeCorrect ? 'emerald' : 'rose'}>
                        Code Fix: {debugResult.codeCorrect ? 'Verified' : 'Needs Correction'}
                      </Badge>
                      <Badge variant={debugResult.explanationScore >= 60 ? 'emerald' : 'amber'}>
                        Explanation Coverage: {debugResult.explanationScore}%
                      </Badge>
                    </div>
                    <p className="text-primary">{debugResult.feedback}</p>
                    <p className="text-secondary"><strong>Reference Cause:</strong> {debugResult.referenceExplanation}</p>
                  </div>
                )}
              </form>
            )}
          </Card>
        </div>
      )}

      {/* TAB 3: SMART REVISION ENGINE */}
      {tab === 'revision' && (
        <div className="space-y-4">
          <Card className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-extrabold text-primary">Spaced Repetition Queue</h2>
              <p className="text-xs text-secondary">
                Cards come automatically from incorrect quiz answers, failed coding attempts, and weak skills.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="amber">{revStats.dueCount} Due Today</Badge>
              <Badge variant="emerald">Accuracy: {revStats.accuracyPercent}%</Badge>
            </div>
          </Card>

          {revisionItems.length === 0 ? (
            <Card className="p-8 text-center text-sm text-secondary">
              No weak topics queued yet — take quizzes or code challenges and any missed items appear here automatically!
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {revisionItems.map((card) => {
                const revealed = Boolean(revealedIds[card.id]);
                return (
                  <Card key={card.id} className="space-y-3 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Badge variant={card.isDue ? 'rose' : 'neutral'}>
                          {card.isDue ? 'Due Now' : `Next: ${card.nextReviewDate}`}
                        </Badge>
                        <span className="text-[11px] text-muted">{card.sourceType} · {card.intervalDays}d interval</span>
                      </div>
                      <p className="text-sm font-bold text-primary">{card.prompt}</p>
                      {card.hint && <p className="text-xs text-muted">Hint: {card.hint}</p>}
                      {revealed && (
                        <div className="rounded-xl bg-canvas border border-borderc p-3 text-xs text-primary">
                          <strong>Answer / Concept:</strong> {card.answerKey}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-borderc">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setRevealedIds((p) => ({ ...p, [card.id]: !p[card.id] }))}
                      >
                        {revealed ? 'Hide Answer' : 'Reveal Answer'}
                      </Button>
                      <div className="flex gap-2">
                        <Button size="sm" variant="ghost" onClick={() => handleReviewCard(card.id, false)}>
                          Need Review
                        </Button>
                        <Button size="sm" variant="primary" onClick={() => handleReviewCard(card.id, true)}>
                          Got It
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
