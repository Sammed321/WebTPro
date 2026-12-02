import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Clock, FolderGit2, Layers, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import type { RecommendedProject } from '../types';
import { Badge, Button, Card, EmptyState, Modal, PageLoader } from '../components/ui/Primitives';

export function ProjectsPage() {
  const [projects, setProjects] = useState<RecommendedProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState<'role' | 'all'>('role');
  const [difficulty, setDifficulty] = useState('All');
  const [selected, setSelected] = useState<RecommendedProject | null>(null);
  const [repoDraft, setRepoDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const loadProjects = useCallback(async (nextScope: 'role' | 'all') => {
    setLoading(true);
    try {
      const res = await api.projects.list({ scope: nextScope });
      setProjects(res.projects);
    } catch {
      toast.error('Failed to load project recommendations');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects(scope);
  }, [scope, loadProjects]);

  const filtered = useMemo(() => {
    return projects.filter((p) => difficulty === 'All' || p.difficulty === difficulty);
  }, [projects, difficulty]);

  const handleStatusUpdate = async (
    projectId: string,
    status: 'Not Started' | 'In Progress' | 'Completed',
    repoUrl?: string
  ) => {
    setSaving(true);
    try {
      const res = await api.projects.updateStatus(projectId, status, repoUrl);
      setProjects((prev) =>
        prev.map((p) => (p.id === projectId ? { ...p, userStatus: status, repoUrl: res.repoUrl } : p))
      );
      if (selected?.id === projectId) {
        setSelected((prev) => (prev ? { ...prev, userStatus: status, repoUrl: res.repoUrl } : null));
      }
      toast.success(`Project marked as ${status}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save project status');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader label="Matching portfolio projects to your skill graph..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Badge variant="violet">Skill-Matched Recommendations</Badge>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-primary">Project Recommendation Engine</h1>
          <p className="text-sm text-secondary mt-1">
            Projects ranked by how many required technologies you already know versus stretch skills to learn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-xl bg-surface border border-borderc p-1 flex">
            <button
              onClick={() => setScope('role')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                scope === 'role' ? 'bg-violet-600 text-white' : 'text-secondary hover:text-primary'
              }`}
            >
              Active Role
            </button>
            <button
              onClick={() => setScope('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                scope === 'all' ? 'bg-violet-600 text-white' : 'text-secondary hover:text-primary'
              }`}
            >
              All 12 Roles (36)
            </button>
          </div>
        </div>
      </div>

      {/* Tier Filter */}
      <div className="flex flex-wrap gap-2">
        {['All', 'Beginner', 'Intermediate', 'Advanced'].map((tier) => (
          <button
            key={tier}
            onClick={() => setDifficulty(tier)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
              difficulty === tier
                ? 'border-cyan-500 bg-cyan-500/20 text-primary'
                : 'border-borderc bg-surface text-secondary hover:text-primary'
            }`}
          >
            {tier} Tier
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title="No projects in this tier"
          description="Switch difficulty filter to explore Beginner, Intermediate, and Advanced builds."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((proj) => (
            <Card key={proj.id} interactive className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <Badge
                    variant={
                      proj.difficulty === 'Beginner'
                        ? 'emerald'
                        : proj.difficulty === 'Intermediate'
                          ? 'cyan'
                          : 'amber'
                    }
                  >
                    {proj.difficulty}
                  </Badge>
                  <Badge variant="violet">{proj.matchPercentage}% Skill Match</Badge>
                </div>

                <h2 className="text-lg font-bold text-primary">{proj.title}</h2>
                <p className="mt-1.5 text-sm text-secondary">{proj.description}</p>

                <div className="mt-3 rounded-xl border border-borderc bg-elevated/60 p-2.5 text-xs text-secondary">
                  <Sparkles className="inline h-3.5 w-3.5 text-cyan-400 mr-1" />
                  {proj.recommendationReason}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {proj.technologies.map((tech) => {
                    const known = proj.matchedSkills.some((m) => m.name === tech);
                    return (
                      <span
                        key={tech}
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                          known
                            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : 'border-borderc bg-elevated text-secondary'
                        }`}
                      >
                        {tech}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-borderc space-y-3">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {proj.estimatedTime}
                  </span>
                  <Badge
                    variant={
                      proj.userStatus === 'Completed'
                        ? 'emerald'
                        : proj.userStatus === 'In Progress'
                          ? 'cyan'
                          : 'neutral'
                    }
                  >
                    {proj.userStatus}
                  </Badge>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      setSelected(proj);
                      setRepoDraft(proj.repoUrl || '');
                    }}
                  >
                    <Layers className="h-3.5 w-3.5" /> Implementation Guide
                  </Button>
                  {proj.userStatus !== 'Completed' ? (
                    <Button
                      size="sm"
                      disabled={saving}
                      onClick={() =>
                        handleStatusUpdate(
                          proj.id,
                          proj.userStatus === 'Not Started' ? 'In Progress' : 'Completed',
                          proj.repoUrl
                        )
                      }
                    >
                      {proj.userStatus === 'Not Started' ? 'Start' : 'Complete'}
                    </Button>
                  ) : (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Project Blueprint Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title || ''}
        subtitle={`${selected?.difficulty} · Est. ${selected?.estimatedTime} · ${selected?.matchPercentage}% Skill Match`}
      >
        {selected && (
          <div className="space-y-5">
            <div className="rounded-xl border border-borderc bg-elevated/60 p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-cyan-400 mb-1">Problem Statement</h4>
              <p className="text-sm text-primary">{selected.problemStatement}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <h4 className="text-sm font-semibold text-primary mb-2">Core Features</h4>
                <ul className="space-y-1.5 text-xs text-secondary list-disc pl-4">
                  {selected.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-primary mb-2">Skills Demonstrated</h4>
                <ul className="space-y-1.5 text-xs text-secondary list-disc pl-4">
                  {selected.skillsDemonstrated.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-primary mb-2">Suggested Implementation Steps</h4>
              <ol className="space-y-2 text-xs text-secondary list-decimal pl-4">
                {selected.implementationSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="pt-4 border-t border-borderc space-y-3">
              <label className="block text-xs font-medium text-secondary">
                GitHub Repository URL (optional)
              </label>
              <input
                value={repoDraft}
                onChange={(e) => setRepoDraft(e.target.value)}
                placeholder="https://github.com/username/project-repo"
                className="w-full rounded-xl border border-borderc bg-elevated px-3.5 py-2 text-sm text-primary focus:border-violet-500 focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-end gap-2">
                {(['Not Started', 'In Progress', 'Completed'] as const).map((st) => (
                  <Button
                    key={st}
                    size="sm"
                    variant={selected.userStatus === st ? 'primary' : 'outline'}
                    disabled={saving}
                    onClick={() => handleStatusUpdate(selected.id, st, repoDraft)}
                  >
                    {st}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
