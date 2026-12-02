import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  FolderGit2,
  HelpCircle,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { QuizAttemptRecord, SkillCurriculum, SkillStatus, ValidationTier } from '../types';
import { Badge, Button, Card, PageLoader } from '../components/ui/Primitives';

export function SkillDetailPage() {
  const { skillId } = useParams();
  const { user, loginDemo } = useAuth();

  const [curriculum, setCurriculum] = useState<SkillCurriculum | null>(null);
  const [progress, setProgress] = useState<{
    status: SkillStatus;
    validationTier: ValidationTier;
    quizScore: number | null;
    practicalDone: boolean;
    miniProjectDone: boolean;
    evidenceNote: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [openTopicIdx, setOpenTopicIdx] = useState<number>(0);

  // Quiz state
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizResult, setQuizResult] = useState<{
    passed: boolean;
    scorePercent: number;
    results: Array<{ index: number; isCorrect: boolean; explanation: string }>;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Evidence state
  const [evidenceNote, setEvidenceNote] = useState('');
  const [attemptHistory, setAttemptHistory] = useState<QuizAttemptRecord[]>([]);
  const [shuffling, setShuffling] = useState(false);

  const loadSkill = async (shuffle = false) => {
    if (!skillId) return;
    if (!shuffle) setLoading(true);
    else setShuffling(true);
    setQuizResult(null);
    setAnswers({});
    try {
      const res = await api.skills.get(skillId, shuffle);
      setCurriculum(res.curriculum);
      setProgress(res.userProgress);
      setEvidenceNote(res.userProgress.evidenceNote || '');
      setAttemptHistory(res.attemptHistory || []);
    } catch {
      toast.error('Skill curriculum not found');
    } finally {
      setLoading(false);
      setShuffling(false);
    }
  };

  useEffect(() => {
    loadSkill(false);
  }, [skillId]);

  const ensureAuth = async () => {
    if (!user) {
      await loginDemo();
      toast.info('Entered Sample Student Demo so your quiz and skill progress are saved.');
    }
  };

  const handleStatusChange = async (nextStatus: SkillStatus) => {
    if (!skillId) return;
    await ensureAuth();
    try {
      const res = await api.skills.updateEvidence(skillId, { status: nextStatus });
      setProgress(res);
      toast.success(`Updated self-reported status to ${nextStatus}`);
    } catch {
      toast.error('Failed to update skill status');
    }
  };

  const handleQuizSubmit = async () => {
    if (!skillId || !curriculum) return;
    await ensureAuth();
    const arr = curriculum.quiz.map((_, i) => answers[i] ?? -1);
    if (arr.some((a) => a === -1)) {
      toast.error('Please answer all 3 questions before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      const qIds = curriculum.quiz.map((q) => q.id).filter(Boolean) as string[];
      const res = await api.skills.verifyQuiz(skillId, arr, qIds.length ? qIds : undefined);
      setQuizResult({
        passed: res.passed,
        scorePercent: res.scorePercent,
        results: res.results,
      });
      if (res.attemptHistory) setAttemptHistory(res.attemptHistory);
      setProgress((prev) =>
        prev
          ? {
              ...prev,
              status: res.status,
              validationTier: res.validationTier,
              quizScore: res.bestQuizScore ?? res.scorePercent,
            }
          : prev
      );
      if (res.passed) {
        toast.success(`Knowledge check passed (${res.scorePercent}%)! Validation tier upgraded.`);
      } else {
        toast.info(`Scored ${res.scorePercent}%. Review the explanations below and try again!`);
      }
    } catch {
      toast.error('Failed to grade quiz');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEvidenceToggle = async (field: 'practicalDone' | 'miniProjectDone', val: boolean) => {
    if (!skillId) return;
    await ensureAuth();
    try {
      const res = await api.skills.updateEvidence(skillId, {
        [field]: val,
        evidenceNote,
      });
      setProgress(res);
      toast.success(`Evidence updated (${res.validationTier.replace('_', ' ')})`);
    } catch {
      toast.error('Could not save practical evidence');
    }
  };

  if (loading) return <PageLoader label="Loading interactive skill curriculum..." />;
  if (!curriculum || !progress) {
    return (
      <Card className="p-8 text-center">
        <p className="text-secondary">Skill page unavailable.</p>
        <Link to="/skills" className="text-violet-400 text-sm hover:underline mt-2 inline-block">
          ← Back to Skill Library
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/skills" className="inline-flex items-center gap-1.5 text-sm text-secondary hover:text-primary">
          <ArrowLeft className="h-4 w-4" /> Back to Learning Hub
        </Link>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={progress.practicalDone ? 'outline' : 'primary'}
            onClick={() => handleEvidenceToggle('practicalDone', !progress.practicalDone)}
          >
            <CheckCircle2 className="h-4 w-4" />
            {progress.practicalDone ? 'Lesson Marked Complete' : 'Mark as Complete'}
          </Button>
          <Link to="/assessment">
            <Button variant="outline" size="sm">
              Skill Assessment
            </Button>
          </Link>
        </div>
      </div>

      {/* Header */}
      <Card className="p-6 sm:p-8 bg-gradient-to-br from-violet-600/15 via-surface to-cyan-500/10 border-violet-500/35">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <Badge variant="violet">{curriculum.roleName}</Badge>
          <Badge variant="cyan">{curriculum.category}</Badge>
          <Badge variant={curriculum.importanceLevel === 'Essential' ? 'rose' : 'neutral'}>
            {curriculum.importanceLevel}
          </Badge>
          <Badge variant="neutral">
            <Clock className="h-3 w-3" /> {curriculum.estimatedDuration}
          </Badge>
          {curriculum.contentDepthLabel && (
            <Badge variant={curriculum.contentDepth === 'full_lesson' ? 'emerald' : 'neutral'}>
              {curriculum.contentDepth === 'full_lesson' ? 'Full Lesson' : 'Structured Guide'}
            </Badge>
          )}
        </div>

        <h1 className="text-2xl sm:text-4xl font-extrabold text-primary">{curriculum.skillName}</h1>
        <p className="mt-2 text-sm sm:text-base text-secondary max-w-3xl">{curriculum.whatIs}</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3 text-xs">
          <div className="rounded-xl bg-surface/80 border border-borderc p-3.5">
            <span className="font-bold text-cyan-400 block mb-1">Why It Matters</span>
            <p className="text-secondary">{curriculum.whyImportant}</p>
          </div>
          <div className="rounded-xl bg-surface/80 border border-borderc p-3.5">
            <span className="font-bold text-violet-400 block mb-1">Where It Is Used</span>
            <p className="text-secondary">{curriculum.whereUsed}</p>
          </div>
          <div className="rounded-xl bg-surface/80 border border-borderc p-3.5">
            <span className="font-bold text-emerald-400 block mb-1">Prerequisites</span>
            <p className="text-secondary">{curriculum.prerequisites.join(' ')}</p>
          </div>
        </div>
      </Card>

      {/* Topics Curriculum (Accordion with Code Examples, Apps & Practice Questions) */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-primary">Topics to Learn ({curriculum.topics.length})</h2>
        {curriculum.topics.map((topic, idx) => {
          const isOpen = openTopicIdx === idx;
          return (
            <Card key={topic.title} className="p-0 overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenTopicIdx(isOpen ? -1 : idx)}
                className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-elevated/50 transition"
              >
                <span className="text-base font-semibold text-primary">{topic.title}</span>
                <ChevronDown className={`h-4 w-4 text-secondary transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-2 border-t border-borderc space-y-4">
                  <p className="text-sm text-secondary leading-relaxed">{topic.explanation}</p>

                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400 block mb-1.5">
                      Code / Practical Example
                    </span>
                    <pre className="rounded-xl bg-canvas border border-borderc p-3.5 text-xs font-mono text-primary overflow-x-auto">
                      <code>{topic.codeExample}</code>
                    </pre>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3 text-xs">
                    <div className="rounded-xl bg-elevated/60 border border-borderc p-3">
                      <span className="font-bold text-violet-400 block mb-1">Real-World Application</span>
                      <p className="text-secondary">{topic.realWorldApplication}</p>
                    </div>
                    <div className="rounded-xl bg-elevated/60 border border-borderc p-3">
                      <span className="font-bold text-amber-400 block mb-1">Practice Question</span>
                      <p className="text-secondary">{topic.practiceQuestion}</p>
                    </div>
                    <div className="rounded-xl bg-elevated/60 border border-borderc p-3">
                      <span className="font-bold text-emerald-400 block mb-1">Expected Outcome</span>
                      <p className="text-secondary">{topic.expectedOutcome}</p>
                    </div>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Practice Exercises, Mini-Projects, Common Mistakes, Interview Questions */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h3 className="text-base font-bold text-primary mb-3">Practice Exercises & Mini-Project Ideas</h3>
          <ul className="space-y-1.5 text-xs sm:text-sm text-secondary list-disc pl-5 mb-4">
            {curriculum.practiceExercises.map((ex) => (
              <li key={ex}>{ex}</li>
            ))}
          </ul>
          <div className="rounded-xl bg-elevated/60 border border-borderc p-3.5">
            <span className="text-xs font-bold text-cyan-400 flex items-center gap-1.5 mb-1.5">
              <FolderGit2 className="h-3.5 w-3.5" /> Mini-Project Ideas
            </span>
            <ul className="space-y-1 text-xs text-secondary list-disc pl-4">
              {curriculum.miniProjects.map((mp) => (
                <li key={mp}>{mp}</li>
              ))}
            </ul>
          </div>
        </Card>

        <Card className="space-y-4">
          <div>
            <h3 className="text-base font-bold text-primary mb-2 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400" /> Common Mistakes
            </h3>
            <ul className="space-y-1.5 text-xs sm:text-sm text-secondary list-disc pl-5">
              {curriculum.commonMistakes.map((cm) => (
                <li key={cm}>{cm}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-base font-bold text-primary mb-2 flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-violet-400" /> Interview Questions
            </h3>
            <ul className="space-y-1.5 text-xs sm:text-sm text-secondary list-disc pl-5">
              {curriculum.interviewQuestions.map((iq) => (
                <li key={iq}>{iq}</li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      {/* How to Evaluate Proficiency & Verified Resources */}
      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-primary">How to Evaluate Your Proficiency</h3>
          <p className="text-xs text-secondary">{curriculum.evaluationCriteria}</p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          {curriculum.recommendedResources.map((r) => (
            <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm">
                {r.label} <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </a>
          ))}
        </div>
      </Card>

      {/* Part 10: Evidence-Based Skill Validation Center */}
      <Card className="space-y-6 border-violet-500/35">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge variant="violet">
              <ShieldCheck className="h-3.5 w-3.5" /> Evidence-Based Skill Validation
            </Badge>
            <h2 className="mt-2 text-lg font-bold text-primary">Verify Your {curriculum.skillName} Proficiency</h2>
            <p className="text-xs text-secondary">
              Completing a lesson alone does not make you Proficient—combine self-rating, knowledge verification, and practical project proof.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge variant={progress.validationTier === 'self_reported' ? 'amber' : 'neutral'}>
              1. Self-Reported
            </Badge>
            <Badge variant={progress.validationTier === 'assessment_verified' ? 'violet' : 'neutral'}>
              2. Assessment-Verified
            </Badge>
            <Badge variant={progress.validationTier === 'project_demonstrated' ? 'emerald' : 'neutral'}>
              3. Project-Demonstrated
            </Badge>
          </div>
        </div>

        {/* Tier 1: Self-Assessment */}
        <div className="rounded-xl border border-borderc bg-elevated/55 p-4 space-y-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-secondary">
            Step 1 — Self-Reported Status
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(['Not Started', 'Currently Learning', 'Familiar', 'Proficient'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => handleStatusChange(st)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  progress.status === st
                    ? 'border-violet-500 bg-violet-500/20 text-primary'
                    : 'border-borderc bg-surface text-secondary hover:text-primary'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Tier 2: Knowledge Check Quiz */}
        <div className="rounded-xl border border-borderc bg-elevated/55 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
              Step 2 — Knowledge Check Quiz (Earn Assessment-Verified)
            </span>
            <div className="flex items-center gap-2">
              {(curriculum.questionBankSize ?? 0) > 3 && (
                <Button size="sm" variant="outline" onClick={() => loadSkill(true)} disabled={shuffling}>
                  {shuffling ? 'Shuffling...' : `Shuffle Questions (Bank: ${curriculum.questionBankSize})`}
                </Button>
              )}
              {progress.quizScore !== null && (
                <Badge variant={progress.quizScore >= 67 ? 'emerald' : 'amber'}>
                  Best score: {progress.quizScore}%
                </Badge>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {curriculum.quiz.map((q) => {
              const feedback = quizResult?.results.find((r) => r.index === q.index);
              return (
                <div key={q.id || q.index} className="space-y-2 rounded-xl bg-surface border border-borderc p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-primary">
                      {q.index + 1}. {q.question}
                    </p>
                    {q.difficulty && <Badge variant="neutral">{q.difficulty}</Badge>}
                  </div>
                  <div className="grid gap-1.5">
                    {q.options.map((opt, optIdx) => {
                      const picked = answers[q.index] === optIdx;
                      return (
                        <label
                          key={opt}
                          className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs cursor-pointer transition ${
                            picked
                              ? 'border-violet-500 bg-violet-500/15 text-primary'
                              : 'border-borderc bg-elevated/40 text-secondary hover:text-primary'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`quiz-${q.index}`}
                            checked={picked}
                            onChange={() => setAnswers((prev) => ({ ...prev, [q.index]: optIdx }))}
                            className="accent-violet-500"
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                  {feedback && (
                    <p
                      className={`text-xs mt-1 ${
                        feedback.isCorrect ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {feedback.isCorrect ? 'Correct: ' : 'Review: '}
                      {feedback.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <Button onClick={handleQuizSubmit} disabled={submitting} size="sm">
            <Sparkles className="h-3.5 w-3.5" /> {submitting ? 'Checking...' : 'Submit Knowledge Check'}
          </Button>

          {attemptHistory.length > 0 && (
            <div className="pt-3 border-t border-borderc/60 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Recent Attempt History</p>
              <div className="flex flex-wrap gap-2">
                {attemptHistory.slice(0, 5).map((att) => (
                  <Badge key={att.id} variant={att.passed ? 'emerald' : 'neutral'}>
                    {att.scorePercent}% ({att.correctCount}/{att.totalQuestions})
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Tier 3: Practical & Mini-Project Evidence */}
        <div className="rounded-xl border border-borderc bg-elevated/55 p-4 space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            Step 3 — Practical & Mini-Project Evidence (Earn Project-Demonstrated)
          </span>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <label className="flex items-center gap-3 rounded-xl border border-borderc bg-surface p-3 text-xs sm:text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={progress.practicalDone}
                onChange={(e) => handleEvidenceToggle('practicalDone', e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
              <span>Completed hands-on practice exercises</span>
              {progress.practicalDone && <CheckCircle2 className="h-4 w-4 text-emerald-400 ml-auto" />}
            </label>

            <label className="flex items-center gap-3 rounded-xl border border-borderc bg-surface p-3 text-xs sm:text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={progress.miniProjectDone}
                onChange={(e) => handleEvidenceToggle('miniProjectDone', e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
              <span>Built & verified a mini-project using {curriculum.skillName}</span>
              {progress.miniProjectDone && <CheckCircle2 className="h-4 w-4 text-emerald-400 ml-auto" />}
            </label>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              value={evidenceNote}
              onChange={(e) => setEvidenceNote(e.target.value)}
              placeholder="Optional GitHub link or note about what you built..."
              className="flex-1 rounded-xl border border-borderc bg-surface px-3 py-2 text-xs text-primary focus:border-violet-500 focus:outline-none"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleEvidenceToggle('practicalDone', progress.practicalDone)}
            >
              Save Evidence Note
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
