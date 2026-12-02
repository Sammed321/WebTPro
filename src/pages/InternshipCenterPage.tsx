import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowRight, Briefcase, CheckCircle2, FolderGit2, Info, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import type { InternshipCenterData, JdComparisonResult } from '../types';
import { Badge, Button, Card, PageLoader, ProgressRing } from '../components/ui/Primitives';

export function InternshipCenterPage({
  focusMode = 'all',
}: {
  focusMode?: 'all' | 'interview' | 'resume';
}) {
  const [data, setData] = useState<InternshipCenterData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'report' | 'portfolio' | 'interview'>(
    focusMode === 'interview' ? 'interview' : focusMode === 'resume' ? 'portfolio' : 'report'
  );
  const [jdTitle, setJdTitle] = useState('Software Engineering Intern');
  const [jdText, setJdText] = useState('');
  const [comparingJd, setComparingJd] = useState(false);
  const [jdResult, setJdResult] = useState<JdComparisonResult | null>(null);

  const loadCenter = () => {
    api.internship
      .get()
      .then(setData)
      .catch(() => toast.error('Failed to load Internship Readiness Center'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCenter();
  }, []);

  useEffect(() => {
    setTab(focusMode === 'interview' ? 'interview' : focusMode === 'resume' ? 'portfolio' : 'report');
  }, [focusMode]);

  const handleToggle = async (section: string, itemKey: string, nextCompleted: boolean) => {
    if (!data) return;
    setData((prev) => {
      if (!prev) return prev;
      let totalDone = 0;
      let totalAll = 0;
      const nextSections = prev.sections.map((sec) => {
        const nextItems = sec.items.map((it) =>
          sec.id === section && it.key === itemKey ? { ...it, completed: nextCompleted } : it
        );
        const secDone = nextItems.filter((i) => i.completed).length;
        totalDone += secDone;
        totalAll += nextItems.length;
        return {
          ...sec,
          items: nextItems,
          completedCount: secDone,
          progressPercent: nextItems.length > 0 ? Math.round((secDone / nextItems.length) * 100) : 0,
        };
      });
      return {
        ...prev,
        sections: nextSections,
        completedItems: totalDone,
        overallPrepPercent: totalAll > 0 ? Math.round((totalDone / totalAll) * 100) : 0,
      };
    });

    try {
      await api.internship.toggleItem(section, itemKey, nextCompleted);
    } catch {
      toast.error('Failed to save checklist item');
      loadCenter();
    }
  };

  const handleCompareJd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (jdText.trim().length < 15) {
      toast.error('Paste a short internship description (15+ characters) first.');
      return;
    }
    setComparingJd(true);
    try {
      const res = await api.internship.compareJd(jdTitle.trim() || 'Target Intern', jdText.trim());
      setJdResult(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'JD analysis failed');
    } finally {
      setComparingJd(false);
    }
  };

  if (loading || !data) return <PageLoader label="Generating internship readiness report..." />;

  const portfolioSections = data.sections.filter((s) => ['resume', 'github', 'applications'].includes(s.id));
  const interviewSections = data.sections.filter((s) => ['dsa', 'cs', 'interview', 'mock'].includes(s.id));

  return (
    <div className="space-y-8">
      <div>
        <Badge variant="yellow">Career Preparation</Badge>
        <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-primary">
          {focusMode === 'interview'
            ? 'Interview Preparation'
            : focusMode === 'resume'
              ? 'Resume & Portfolio'
              : 'Internship Readiness'}
        </h1>
        <p className="text-sm text-secondary mt-1">
          Structured preparation report, resume & GitHub checklists, DSA topics, and mock interview tracking.
        </p>
      </div>

      {/* Overview Card */}
      <Card className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <ProgressRing value={data.overallPrepPercent} size={108} strokeWidth={10} label="Prep Score" />
          <div className="space-y-1.5">
            <Badge variant="violet">{data.roleName}</Badge>
            <p className="text-lg font-extrabold text-primary">
              {data.completedItems} of {data.totalItems} preparation tasks complete
            </p>
            <p className="text-xs text-secondary">
              Technical Skill Readiness: <strong>{data.readinessScore}%</strong> ({data.readinessLevel}) · Completed
              Projects: <strong>{data.completedProjectsCount}</strong>
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-canvas border border-borderc p-3.5 max-w-sm flex items-start gap-2 text-xs text-secondary">
          <Info className="h-4 w-4 text-[#39B8A5] shrink-0 mt-0.5" />
          <span>
            This readiness report guides your preparation priorities and does not guarantee internship placement.
          </span>
        </div>
      </Card>

      {/* Clean Progressive Disclosure Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-borderc pb-3">
        {[
          { id: 'report', label: 'Readiness Report & Projects' },
          { id: 'portfolio', label: 'Resume, GitHub & Applications' },
          { id: 'interview', label: 'DSA, Core CS & Mock Interviews' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition ${
              tab === t.id
                ? 'bg-[#F9D83D] text-[#171717]'
                : 'bg-surface text-secondary border border-borderc hover:text-primary'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Readiness Report & Project Tracker */}
      {tab === 'report' && (
        <div className="space-y-8">
          <div className="space-y-4">
            <h2 className="text-lg font-extrabold text-primary flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#7766D8]" /> Recommended Improvements & Next Steps
            </h2>
            <div className="grid gap-4">
              {data.personalizedActions.map((act) => (
                <Card key={act.title} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <Badge variant={act.priority === 'High' ? 'rose' : 'amber'}>{act.priority} Priority</Badge>
                    <h3 className="text-base font-bold text-primary pt-1">{act.title}</h3>
                    <p className="text-xs sm:text-sm text-secondary">{act.detail}</p>
                  </div>
                  <Link to={act.actionPath} className="shrink-0">
                    <Button variant="outline" size="sm">
                      {act.actionLabel} <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </Card>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-primary flex items-center gap-2">
                <FolderGit2 className="h-4 w-4 text-[#39B8A5]" /> Portfolio Project Tracker
              </h2>
              <Link to="/projects">
                <Button variant="outline" size="sm">
                  Manage Projects <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {data.projectTracker.map((p) => (
                <Card key={p.id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="neutral">{p.difficulty}</Badge>
                    <Badge
                      variant={
                        p.status === 'Completed' ? 'emerald' : p.status === 'In Progress' ? 'yellow' : 'neutral'
                      }
                    >
                      {p.status}
                    </Badge>
                  </div>
                  <h3 className="text-base font-bold text-primary pt-1">{p.title}</h3>
                </Card>
              ))}
            </div>
          </div>

          {/* Job Description Fit Checker */}
          <Card className="p-6 space-y-4">
            <div>
              <Badge variant="violet">Internship Matcher</Badge>
              <h2 className="text-lg font-extrabold text-primary mt-1.5">Compare Against an Internship Posting</h2>
              <p className="text-xs text-secondary mt-0.5">
                Paste requirements from any internship listing to check how your assessed & verified skills match up.
              </p>
            </div>
            <form onSubmit={handleCompareJd} className="space-y-3">
              <input
                value={jdTitle}
                onChange={(e) => setJdTitle(e.target.value)}
                placeholder="Role title (e.g., Frontend Intern)"
                className="w-full rounded-xl border border-borderc bg-canvas px-3.5 py-2 text-sm text-primary"
              />
              <textarea
                rows={3}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Paste job requirements e.g. Looking for React, TypeScript, REST APIs, SQL, Git, Node.js..."
                className="w-full rounded-xl border border-borderc bg-canvas px-3.5 py-2.5 text-sm text-primary"
              />
              <Button type="submit" size="sm" disabled={comparingJd}>
                {comparingJd ? 'Matching Requirements...' : 'Analyze Skill Match'}
              </Button>
            </form>

            {jdResult && (
              <div className="rounded-2xl border border-borderc bg-canvas p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-primary">{jdResult.jobTitle}</h3>
                  <Badge variant={jdResult.estimatedFitPercent >= 70 ? 'emerald' : 'amber'}>
                    {jdResult.estimatedFitPercent}% Requirement Fit ({jdResult.extractedCount} matched terms)
                  </Badge>
                </div>
                <p className="text-xs text-secondary">{jdResult.guidance}</p>
                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  <div>
                    <p className="font-semibold text-[#16A34A] mb-1">Covered Skills ({jdResult.coveredSkills.length})</p>
                    <div className="flex flex-wrap gap-1.5">
                      {jdResult.coveredSkills.map((s) => (
                        <Badge key={s.skillId} variant="emerald">{s.skillName}</Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="font-semibold text-rose-500 mb-1">Missing / Learning ({jdResult.missingSkills.length})</p>
                    <div className="flex flex-wrap gap-1.5">
                      {jdResult.missingSkills.map((s) => (
                        <Badge key={s.skillId} variant="rose">{s.skillName}</Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Tab 2 & Tab 3 Checklists */}
      {(tab === 'portfolio' || tab === 'interview') && (
        <div className="grid gap-6 lg:grid-cols-2">
          {(tab === 'portfolio' ? portfolioSections : interviewSections).map((sec) => (
            <Card key={sec.id} className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-primary flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-[#7766D8]" /> {sec.title}
                  </h3>
                  <p className="text-xs text-secondary mt-0.5">{sec.description}</p>
                </div>
                <Badge variant={sec.progressPercent === 100 ? 'emerald' : 'yellow'}>
                  {sec.completedCount}/{sec.totalCount}
                </Badge>
              </div>

              <div className="h-2 rounded-full bg-canvas border border-borderc overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#F9D83D] transition-all duration-300"
                  style={{ width: `${sec.progressPercent}%` }}
                />
              </div>

              <div className="space-y-2.5">
                {sec.items.map((item) => (
                  <label
                    key={item.key}
                    className={`flex items-start gap-3 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm cursor-pointer transition ${
                      item.completed
                        ? 'border-[#16A34A]/35 bg-[#16A34A]/10 text-secondary'
                        : 'border-borderc bg-canvas/50 text-primary hover:border-[#F9D83D]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={item.completed}
                      onChange={() => handleToggle(sec.id, item.key, !item.completed)}
                      className="mt-0.5 h-4 w-4 rounded accent-[#171717] shrink-0"
                    />
                    <span className={item.completed ? 'line-through' : ''}>{item.label}</span>
                    {item.completed && <CheckCircle2 className="h-4 w-4 text-[#16A34A] ml-auto shrink-0" />}
                  </label>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
