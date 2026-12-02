import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowRight, Briefcase, CheckCircle2, FolderGit2, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import type { InternshipCenterData } from '../types';
import { Badge, Button, Card, PageLoader, ProgressRing } from '../components/ui/Primitives';

export function InternshipCenterPage({
  focusMode = 'all',
}: {
  focusMode?: 'all' | 'interview' | 'resume';
}) {
  const [data, setData] = useState<InternshipCenterData | null>(null);
  const [loading, setLoading] = useState(true);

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

  const handleToggle = async (section: string, itemKey: string, nextCompleted: boolean) => {
    if (!data) return;
    // Optimistic update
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

  if (loading || !data) return <PageLoader label="Loading Internship Readiness Center..." />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Badge variant="cyan">
          {focusMode === 'interview'
            ? 'Technical & DSA Prep'
            : focusMode === 'resume'
              ? 'ATS Resume & GitHub Proof'
              : 'Internship Preparation Workspace'}
        </Badge>
        <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-primary">
          {focusMode === 'interview'
            ? 'Interview Preparation'
            : focusMode === 'resume'
              ? 'Resume & Portfolio Builder'
              : 'Internship Readiness Center'}
        </h1>
        <p className="text-sm text-secondary mt-1">
          Track resume quality, GitHub portfolio hygiene, DSA patterns, Core CS subjects, mock interviews, and applications.
        </p>
      </div>

      {/* Top Overview */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-5 flex items-center gap-5 bg-gradient-to-br from-indigo-600/15 via-surface to-cyan-500/10">
          <ProgressRing value={data.overallPrepPercent} size={110} strokeWidth={10} label="Prep Checklist" />
          <div className="space-y-1.5">
            <Badge variant="violet">{data.roleName}</Badge>
            <p className="text-base font-bold text-primary">
              {data.completedItems} of {data.totalItems} prep tasks complete
            </p>
            <p className="text-xs text-secondary">
              Skill Readiness: <strong className="text-primary">{data.readinessScore}%</strong> ({data.readinessLevel})
            </p>
            <p className="text-xs text-secondary">
              Completed Projects: <strong className="text-emerald-400">{data.completedProjectsCount}</strong>
            </p>
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <h2 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-violet-400" /> Personalized Action Priorities
          </h2>
          <div className="space-y-2.5">
            {data.personalizedActions.map((act) => (
              <div
                key={act.title}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-borderc bg-elevated/55 p-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant={act.priority === 'High' ? 'rose' : 'amber'}>{act.priority} Priority</Badge>
                    <span className="text-sm font-semibold text-primary">{act.title}</span>
                  </div>
                  <p className="text-xs text-secondary mt-1">{act.detail}</p>
                </div>
                <Link to={act.actionPath} className="shrink-0">
                  <Button variant="outline" size="sm">
                    {act.actionLabel} <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Live Project Completion Tracker */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-primary flex items-center gap-2">
              <FolderGit2 className="h-4 w-4 text-cyan-400" /> Project Completion Tracker ({data.roleName})
            </h2>
            <p className="text-xs text-secondary">Synced live with your Project Recommendation Engine.</p>
          </div>
          <Link to="/projects">
            <Button size="sm" variant="outline">
              Manage Projects <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {data.projectTracker.map((p) => (
            <div key={p.id} className="rounded-xl border border-borderc bg-elevated/60 p-3.5">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <Badge variant="neutral">{p.difficulty}</Badge>
                <Badge
                  variant={
                    p.status === 'Completed' ? 'emerald' : p.status === 'In Progress' ? 'cyan' : 'neutral'
                  }
                >
                  {p.status}
                </Badge>
              </div>
              <p className="text-sm font-semibold text-primary">{p.title}</p>
              {p.repoUrl && (
                <a
                  href={p.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-cyan-400 hover:underline mt-1 inline-block"
                >
                  View GitHub Repo →
                </a>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* Interactive Prep Sections */}
      <div className="grid gap-5 lg:grid-cols-2">
        {data.sections
          .filter((sec) => {
            if (focusMode === 'interview') return ['dsa', 'cs', 'interview', 'mock'].includes(sec.id);
            if (focusMode === 'resume') return ['resume', 'github', 'applications'].includes(sec.id);
            return true;
          })
          .map((sec) => (
          <Card key={sec.id} className="flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <h3 className="text-base font-bold text-primary flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-violet-400" /> {sec.title}
                  </h3>
                  <p className="text-xs text-secondary mt-0.5">{sec.description}</p>
                </div>
                <Badge variant={sec.progressPercent === 100 ? 'emerald' : 'cyan'}>
                  {sec.completedCount}/{sec.totalCount}
                </Badge>
              </div>

              <div className="h-1.5 rounded-full bg-elevated overflow-hidden mb-4">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-300"
                  style={{ width: `${sec.progressPercent}%` }}
                />
              </div>

              <div className="space-y-2">
                {sec.items.map((item) => (
                  <label
                    key={item.key}
                    className={`flex items-start gap-3 rounded-xl border px-3 py-2.5 text-xs sm:text-sm cursor-pointer transition ${
                      item.completed
                        ? 'border-emerald-500/35 bg-emerald-500/10 text-primary'
                        : 'border-borderc bg-elevated/45 text-secondary hover:border-violet-500/40'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={item.completed}
                      onChange={() => handleToggle(sec.id, item.key, !item.completed)}
                      className="mt-0.5 h-4 w-4 rounded accent-violet-500 shrink-0"
                    />
                    <span className={item.completed ? 'line-through opacity-80' : ''}>{item.label}</span>
                    {item.completed && <CheckCircle2 className="h-4 w-4 text-emerald-400 ml-auto shrink-0" />}
                  </label>
                ))}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
