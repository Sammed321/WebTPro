import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ArrowRight, Clock, FolderGit2 } from 'lucide-react';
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
  const [liveDraft, setLiveDraft] = useState('');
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
    repoUrl?: string,
    liveUrl?: string
  ) => {
    setSaving(true);
    try {
      const res = await api.projects.updateStatus(projectId, status, repoUrl, liveUrl);
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId ? { ...p, userStatus: status, repoUrl: res.repoUrl, liveUrl: res.liveUrl } : p
        )
      );
      if (selected?.id === projectId) {
        setSelected((prev) =>
          prev ? { ...prev, userStatus: status, repoUrl: res.repoUrl, liveUrl: res.liveUrl } : null
        );
      }
      toast.success(`Project marked as ${status}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save project status');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader label="Matching portfolio projects to your skills..." />;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Badge variant="yellow">Skill-Matched Projects</Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-primary">Projects</h1>
          <p className="text-sm text-secondary max-w-2xl">
            Recommended projects scored against the technologies you already know, organized from beginner to advanced.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl bg-surface border border-borderc p-1 flex">
            <button
              onClick={() => setScope('role')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                scope === 'role' ? 'bg-[#F9D83D] text-[#171717]' : 'text-secondary hover:text-primary'
              }`}
            >
              Active Role
            </button>
            <button
              onClick={() => setScope('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                scope === 'all' ? 'bg-[#F9D83D] text-[#171717]' : 'text-secondary hover:text-primary'
              }`}
            >
              All 12 Roles
            </button>
          </div>

          <select
            aria-label="Filter projects by difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="rounded-xl border border-borderc bg-surface px-3.5 py-2 text-xs font-semibold text-primary"
          >
            <option value="All">All Tiers</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title="No projects in this tier"
          description="Switch difficulty tier to explore Beginner, Intermediate, and Advanced builds."
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((proj) => (
            <Card key={proj.id} interactive className="flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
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
                    {proj.readinessFitLabel && (
                      <Badge
                        variant={
                          proj.readinessFitLabel === 'Ideal Next Build'
                            ? 'emerald'
                            : proj.readinessFitLabel === 'Stretch Build'
                              ? 'violet'
                              : 'neutral'
                        }
                      >
                        {proj.readinessFitLabel}
                      </Badge>
                    )}
                  </div>
                  <Badge variant="yellow">{proj.matchPercentage}% Match</Badge>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-primary">{proj.title}</h2>
                  <p className="mt-1.5 text-sm text-secondary line-clamp-2">{proj.description}</p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {proj.technologies.slice(0, 3).map((tech) => (
                    <span
                      key={tech}
                      className="rounded-lg bg-canvas px-2.5 py-1 text-xs font-medium text-primary border border-borderc"
                    >
                      {tech}
                    </span>
                  ))}
                  {proj.technologies.length > 3 && (
                    <span className="text-xs text-muted px-1 py-1">+{proj.technologies.length - 3}</span>
                  )}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-borderc flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-muted">
                  <Clock className="h-3.5 w-3.5" /> {proj.estimatedTime}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSelected(proj);
                    setRepoDraft(proj.repoUrl || '');
                    setLiveDraft(proj.liveUrl || '');
                  }}
                >
                  View Guide <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Project Blueprint & Progress Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title || ''}
        subtitle={`${selected?.difficulty} · Est. ${selected?.estimatedTime} · ${selected?.matchPercentage}% Skill Match`}
      >
        {selected && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-borderc bg-canvas p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#7766D8] mb-1">Problem Statement</h4>
              <p className="text-sm text-primary">{selected.problemStatement}</p>
            </div>

            <div className="rounded-2xl border border-[#F9D83D] bg-[#FFF3A6]/45 p-4 text-xs text-[#171717]">
              <strong>Why recommended:</strong> {selected.recommendationReason}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <h4 className="text-sm font-bold text-primary mb-2">Suggested Features</h4>
                <ul className="space-y-1.5 text-xs text-secondary list-disc pl-4">
                  {selected.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-sm font-bold text-primary mb-2">Skills Demonstrated</h4>
                <ul className="space-y-1.5 text-xs text-secondary list-disc pl-4">
                  {selected.skillsDemonstrated.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-bold text-primary mb-2">GitHub & Implementation Steps</h4>
              <ol className="space-y-1.5 text-xs text-secondary list-decimal pl-4">
                {selected.implementationSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="pt-4 border-t border-borderc space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">GitHub Repository URL (optional)</label>
                  <input
                    value={repoDraft}
                    onChange={(e) => setRepoDraft(e.target.value)}
                    placeholder="https://github.com/username/project-repo"
                    className="w-full rounded-xl border border-borderc bg-canvas px-3.5 py-2.5 text-sm text-primary focus:border-[#F9D83D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">Live Demo URL (optional)</label>
                  <input
                    value={liveDraft}
                    onChange={(e) => setLiveDraft(e.target.value)}
                    placeholder="https://your-demo.vercel.app"
                    className="w-full rounded-xl border border-borderc bg-canvas px-3.5 py-2.5 text-sm text-primary focus:border-[#F9D83D] focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                {(['Not Started', 'In Progress', 'Completed'] as const).map((st) => (
                  <Button
                    key={st}
                    size="sm"
                    variant={selected.userStatus === st ? 'primary' : 'outline'}
                    disabled={saving}
                    onClick={() => handleStatusUpdate(selected.id, st, repoDraft, liveDraft)}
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
