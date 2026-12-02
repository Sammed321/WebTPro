import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  Info,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { CareerRole, ReadinessResult, RecommendationBundle, SkillStatus } from '../types';
import { Badge, Button, Card, PageLoader, ProgressRing } from '../components/ui/Primitives';

const STATUS_OPTIONS: Array<{ value: SkillStatus; label: string; pct: string; activeCls: string }> = [
  {
    value: 'Not Started',
    label: 'Not Started',
    pct: '0%',
    activeCls: 'bg-slate-600/30 text-primary border-slate-400/50',
  },
  {
    value: 'Currently Learning',
    label: 'Learning',
    pct: '35%',
    activeCls: 'bg-amber-500/20 text-amber-600 dark:text-amber-300 border-amber-500/50',
  },
  {
    value: 'Familiar',
    label: 'Familiar',
    pct: '65%',
    activeCls: 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border-cyan-500/50',
  },
  {
    value: 'Proficient',
    label: 'Proficient',
    pct: '100%',
    activeCls: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/50',
  },
];

export function SkillAssessmentPage() {
  const { user, updateProfile } = useAuth();
  const [roles, setRoles] = useState<CareerRole[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<string>(user?.activeRoleId || 'fullstack-web-developer');
  const [readiness, setReadiness] = useState<ReadinessResult | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendationBundle | null>(null);
  const [roleMeta, setRoleMeta] = useState<{ id: string; roleName: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingSkillId, setSavingSkillId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const fetchAssessment = useCallback(async (roleId: string) => {
    setLoading(true);
    try {
      const res = await api.assessment.get(roleId);
      setRoleMeta(res.role);
      setReadiness(res.readiness);
      setRecommendations(res.recommendations);
      setCategoryFilter('All');
    } catch {
      toast.error('Failed to load skill assessment');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    api.roles.list().then((r) => setRoles(r.roles)).catch(() => {});
  }, []);

  useEffect(() => {
    fetchAssessment(selectedRoleId);
  }, [selectedRoleId, fetchAssessment]);

  const handleRoleChange = async (nextRoleId: string) => {
    setSelectedRoleId(nextRoleId);
    if (user && nextRoleId !== user.activeRoleId) {
      try {
        await updateProfile({ activeRoleId: nextRoleId });
        toast.success('Updated your active target career role');
      } catch {
        // non-blocking
      }
    }
  };

  const handleStatusChange = async (skillId: string, status: SkillStatus) => {
    setSavingSkillId(skillId);
    try {
      const res = await api.assessment.updateSkill(skillId, status);
      setReadiness(res.readiness);
      setRecommendations(res.recommendations);
      toast.success(`Readiness updated to ${res.readiness.overallScore}% (${res.readiness.readinessLevel})`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save skill status');
    } finally {
      setSavingSkillId(null);
    }
  };

  const categories = useMemo(() => {
    if (!readiness) return ['All'];
    return ['All', ...readiness.categories.map((c) => c.category)];
  }, [readiness]);

  const groupedSkills = useMemo(() => {
    if (!readiness) return [];
    const q = search.trim().toLowerCase();
    const filtered = readiness.skills.filter((sk) => {
      const matchCat = categoryFilter === 'All' || sk.category === categoryFilter;
      const matchSt = statusFilter === 'All' || sk.status === statusFilter;
      const matchQ =
        !q || sk.skillName.toLowerCase().includes(q) || sk.description.toLowerCase().includes(q);
      return matchCat && matchSt && matchQ;
    });

    const groups = new Map<string, typeof filtered>();
    for (const sk of filtered) {
      if (!groups.has(sk.category)) groups.set(sk.category, []);
      groups.get(sk.category)!.push(sk);
    }
    return Array.from(groups.entries());
  }, [readiness, search, categoryFilter, statusFilter]);

  if (loading || !readiness) {
    return <PageLoader label="Loading weighted skill assessment..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header & Role Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Badge variant="violet">Smart Readiness Engine</Badge>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-primary">Interactive Skill Assessment</h1>
          <p className="text-sm text-secondary mt-1">
            Rate your current proficiency for <span className="font-semibold text-primary">{roleMeta?.roleName}</span>{' '}
            to recalculate readiness and adapt your roadmap instantly.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Select career role for assessment"
            value={selectedRoleId}
            onChange={(e) => handleRoleChange(e.target.value)}
            className="rounded-xl border border-borderc bg-surface px-3.5 py-2.5 text-sm font-medium text-primary focus:border-violet-500 focus:outline-none"
          >
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.roleName}
              </option>
            ))}
          </select>
          <Link to="/roadmap">
            <Button size="sm">
              View Roadmap <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Readiness Summary Panel */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-5 flex flex-col justify-between bg-gradient-to-br from-violet-600/12 via-surface to-indigo-600/10">
          <div className="flex items-center gap-5">
            <ProgressRing value={readiness.overallScore} size={120} strokeWidth={10} label="Readiness" />
            <div className="space-y-1.5">
              <Badge variant="cyan">{readiness.readinessLevel}</Badge>
              <p className="text-sm font-semibold text-primary">
                {readiness.counts.proficient} of {readiness.counts.total} skills Proficient
              </p>
              <p className="text-xs text-secondary">
                {readiness.counts.learning} learning · {readiness.counts.familiar} familiar ·{' '}
                {readiness.counts.notStarted} not started
              </p>
              <p className="text-[11px] font-mono text-muted">
                Σ(w × p) / Σw = {readiness.formulaBreakdown.weightedEarned} / {readiness.formulaBreakdown.totalWeight}
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 flex items-start gap-2 text-xs text-amber-700 dark:text-amber-200">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{readiness.disclaimer}</span>
          </div>
        </Card>

        {/* Category Progress + Strongest/Weakest */}
        <Card className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-primary flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-violet-400" /> Category-Wise Progress
            </h2>
            <div className="flex flex-wrap gap-2 text-xs">
              {readiness.strongestCategory && (
                <Badge variant="emerald">
                  Strongest: {readiness.strongestCategory.category} ({readiness.strongestCategory.score}%)
                </Badge>
              )}
              {readiness.weakestCategory && (
                <Badge variant="rose">
                  Focus Area: {readiness.weakestCategory.category} ({readiness.weakestCategory.score}%)
                </Badge>
              )}
            </div>
          </div>

          <div className="space-y-3">
            {readiness.categories.map((cat) => (
              <div key={cat.category}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-primary">{cat.category}</span>
                  <span className="text-secondary">
                    {cat.proficientSkills}/{cat.totalSkills} proficient · <strong className="text-primary">{cat.score}%</strong>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-elevated overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 transition-all duration-300"
                    style={{ width: `${cat.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Critical Missing Skills & Next 3 Recommendations */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-primary flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-400" /> Critical Missing Essential Skills (
              {readiness.criticalMissingSkills.length})
            </h3>
          </div>
          {readiness.criticalMissingSkills.length === 0 ? (
            <p className="text-xs text-emerald-400">All Essential skills for this role are Proficient!</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {readiness.criticalMissingSkills.map((sk) => (
                <a
                  key={sk.id}
                  href={sk.resourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 transition"
                >
                  {sk.skillName} ({sk.status}) <ExternalLink className="h-3 w-3" />
                </a>
              ))}
            </div>
          )}
        </Card>

        {recommendations && (
          <Card>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-primary flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-cyan-400" /> AI Next-3 Skill Priorities
              </h3>
              <span className="text-[11px] text-muted">{recommendations.engineLabel}</span>
            </div>
            <div className="space-y-2">
              {recommendations.nextSkills.map((rec, i) => (
                <div
                  key={rec.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-elevated/60 px-3 py-2 text-xs border border-borderc"
                >
                  <span className="font-medium text-primary">
                    {i + 1}. {rec.skillName} <span className="text-muted">({rec.category})</span>
                  </span>
                  <span className="text-cyan-400 font-medium">{rec.estimatedDuration}</span>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      {/* Filters for Skill Checklist */}
      <Card className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter skills..."
            className="w-full rounded-xl border border-borderc bg-elevated/70 pl-9 pr-3 py-2 text-sm text-primary placeholder:text-muted focus:border-violet-500 focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-borderc bg-elevated px-3 py-2 text-xs font-medium text-primary"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              Category: {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-borderc bg-elevated px-3 py-2 text-xs font-medium text-primary"
        >
          <option value="All">Status: All</option>
          <option value="Not Started">Not Started</option>
          <option value="Currently Learning">Currently Learning</option>
          <option value="Familiar">Familiar</option>
          <option value="Proficient">Proficient</option>
        </select>
      </Card>

      {/* Grouped Skill Cards */}
      <div className="space-y-6">
        {groupedSkills.map(([catName, catSkills]) => (
          <div key={catName} className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-primary">{catName}</h2>
              <span className="text-xs text-muted">{catSkills.length} skills</span>
            </div>

            <div className="grid gap-3">
              {catSkills.map((sk) => (
                <Card key={sk.id} className="p-4">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-primary">
                          <Link to={`/skills/${sk.id}`} className="hover:text-violet-400 transition">
                            {sk.skillName}
                          </Link>
                        </h3>
                        <Badge
                          variant={
                            sk.importanceLevel === 'Essential'
                              ? 'rose'
                              : sk.importanceLevel === 'Important'
                                ? 'violet'
                                : 'neutral'
                          }
                        >
                          {sk.importanceLevel} ({sk.importanceWeight}x)
                        </Badge>
                        <Badge variant="cyan">{sk.proficiencyLevel}</Badge>
                        {sk.validationTier !== 'self_reported' && (
                          <Badge variant={sk.validationTier === 'project_demonstrated' ? 'emerald' : 'violet'}>
                            {sk.validationTier === 'project_demonstrated'
                              ? 'Project-Demonstrated'
                              : 'Assessment-Verified'}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-secondary">{sk.description}</p>
                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                        <span className="text-muted">Est. {sk.estimatedHours} hrs</span>
                        <Link
                          to={`/skills/${sk.id}`}
                          className="font-semibold text-violet-400 hover:underline"
                        >
                          Open Lesson & Verify →
                        </Link>
                        <a
                          href={sk.resourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-cyan-500 dark:text-cyan-400 hover:underline"
                        >
                          {sk.resourceLabel} <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>

                    {/* 4-state Interactive Proficiency Selector */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 shrink-0">
                      {STATUS_OPTIONS.map((opt) => {
                        const isActive = sk.status === opt.value;
                        return (
                          <button
                            key={opt.value}
                            disabled={savingSkillId === sk.id}
                            onClick={() => handleStatusChange(sk.id, opt.value)}
                            className={`rounded-xl border px-2.5 py-2 text-center transition text-xs font-medium ${
                              isActive
                                ? opt.activeCls
                                : 'border-borderc bg-elevated/45 text-secondary hover:text-primary hover:border-violet-500/40'
                            }`}
                          >
                            <span className="block">{opt.label}</span>
                            <span className="text-[10px] opacity-75">{opt.pct}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
