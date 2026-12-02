import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowRight, Bot, CheckCircle2, Info, Send, ShieldCheck, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import type { MentorResponse } from '../types';
import { Badge, Button, Card, PageLoader } from '../components/ui/Primitives';

export function MentorPage() {
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const [transparencyNote, setTransparencyNote] = useState('');
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(true);
  const [asking, setAsking] = useState(false);
  const [history, setHistory] = useState<MentorResponse[]>([]);

  useEffect(() => {
    api.mentor
      .getContext()
      .then((res) => {
        setSuggestedQuestions(res.suggestedQuestions);
        setTransparencyNote(res.transparencyNote);
      })
      .catch(() => toast.error('Could not load mentor context'))
      .finally(() => setLoading(false));
  }, []);

  const askMentor = async (text: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 2) return;
    setAsking(true);
    try {
      const res = await api.mentor.ask(trimmed);
      setHistory((prev) => [res, ...prev]);
      setQuestion('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to reach CareerPath Mentor');
    } finally {
      setAsking(false);
    }
  };

  if (loading) return <PageLoader label="Loading CareerPath Mentor..." />;

  return (
    <div className="space-y-6">
      <Card className="p-6 sm:p-8 bg-gradient-to-br from-[#FFFBEA] via-surface to-surface dark:from-elevated">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="amber">
              <Bot className="w-3.5 h-3.5 inline mr-1" />
              Explainable DB-Grounded Mentor
            </Badge>
            <Badge variant="emerald">Zero Unverified Claims</Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-primary">
            Ask Your CareerPath Mentor
          </h1>
          <p className="text-sm text-secondary leading-relaxed">
            Every answer reads directly from your saved skills, quiz verification attempts, portfolio projects,
            weekly hours, and internship checklist — showing the concrete database evidence underneath.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askMentor(question);
          }}
          className="mt-6 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask e.g. Why am I not internship ready? or Which project should I build next?"
            className="flex-1 rounded-xl border border-borderc bg-canvas px-4 py-3 text-sm text-primary placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-[#F9D83D]"
          />
          <Button type="submit" disabled={asking || question.trim().length < 2} className="shrink-0">
            <Send className="w-4 h-4" />
            {asking ? 'Analyzing DB State...' : 'Ask Mentor'}
          </Button>
        </form>

        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted mb-2.5">
            Core Student Questions (1-Click)
          </p>
          <div className="flex flex-wrap gap-2">
            {suggestedQuestions.map((q) => (
              <button
                key={q}
                type="button"
                disabled={asking}
                onClick={() => askMentor(q)}
                className="text-left text-xs font-medium px-3.5 py-2 rounded-full border border-borderc bg-surface hover:bg-[#FFF3A6]/40 hover:border-[#F9D83D] text-primary transition-colors"
              >
                <Sparkles className="w-3 h-3 inline mr-1.5 text-[#7766D8]" />
                {q}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {history.length === 0 ? (
        <Card className="p-6 border-dashed">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-[#7766D8] shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm text-secondary">
              <p className="font-semibold text-primary">How this mentor works</p>
              <p>{transparencyNote}</p>
            </div>
          </div>
        </Card>
      ) : (
        <div className="space-y-5">
          {history.map((item, idx) => (
            <Card key={`${item.question}-${idx}`} className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-borderc pb-3">
                <h2 className="text-base sm:text-lg font-bold text-primary">{item.question}</h2>
                <Badge variant="violet">{item.mode}</Badge>
              </div>

              <p className="text-sm sm:text-base text-primary leading-relaxed">{item.answer}</p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-canvas rounded-xl p-4 border border-borderc">
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-muted">Target Role</p>
                  <p className="text-sm font-bold text-primary truncate">{item.evidenceSummary.roleName}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-muted">Verified Readiness</p>
                  <p className="text-sm font-bold text-primary">{item.evidenceSummary.overallScore}%</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-muted">Evidence Coverage</p>
                  <p className="text-sm font-bold text-primary">{item.evidenceSummary.evidenceCoveragePercent}%</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-muted">Projects / Prep</p>
                  <p className="text-sm font-bold text-primary">
                    {item.evidenceSummary.completedProjectsCount} done · {item.evidenceSummary.prepPercent}%
                  </p>
                </div>
              </div>

              {item.reasoningFactors.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
                    Database Reasoning Factors
                  </p>
                  <ul className="space-y-1.5">
                    {item.reasoningFactors.map((factor, fIdx) => (
                      <li key={fIdx} className="text-xs sm:text-sm text-secondary flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                        <span>{factor}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {item.recommendedActions.length > 0 && (
                <div className="flex flex-wrap gap-2.5 pt-1">
                  {item.recommendedActions.map((act) => (
                    <Link key={act.path + act.label} to={act.path}>
                      <Button size="sm" variant="primary">
                        {act.label}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Button>
                    </Link>
                  ))}
                </div>
              )}

              <p className="text-[11px] text-muted border-t border-borderc pt-3">
                {item.limitationsNotice}
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
