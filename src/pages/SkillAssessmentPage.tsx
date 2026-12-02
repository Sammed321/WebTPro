import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { AlertTriangle, ArrowRight, ExternalLink, Info, Search, Sparkles, TrendingUp } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { CareerRole, ReadinessResult, RecommendationBundle, SkillStatus } from '../types';
import { Badge, Button, Card, PageLoader, ProgressRing } from '../components/ui/Primitives';

const STATUS_OPTIONS: Array<{ value: SkillStatus; label: string; pct: string; activeCls: string }> = [
  {
    value: 'Not Started',
    label: 'Not Started',
    pct: '0%',
    activeCls: 'bg-canvas text-primary border-[#171717] dark:border-white/50 font-semibold',
  },
  {
    value: 'Currently Learning',
    label: 'Learning',
    pct: '35%',
    activeCls: 'bg-[#FFF3A6] text-[#171717] border-[#F9D83D] font-semibold',
  },
  {
    value: 'Familiar',
    label: 'Familiar',
    pct: '65%',
    activeCls: 'bg-[#39B8A5]/15 text-[#1D8C7B] dark:text-[#5FD4C3] border-[#39B8A5]/50 font-semibold',
  },
  {
    value: 'Proficient',
    label: 'Proficient',
    pct: '100%',
    activeCls: 'bg-[#16A34A]/15 text-[#15803D] dark:text-[#4ADE80] border-[#16A34A]/50 font-semibold',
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

  const [activeTab, setActiveTab] = useState<'checklist' | 'gaps' | 'priorities'>('checklist');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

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
      const matchQ = !q || sk.skillName.toLowerCase().includes(q) || sk.description.toLowerCase().includes(q);
      return matchCat && matchQ;
    });

    const groups = new Map<string, typeof filtered>();
    for (const sk of filtered) {
      if (!groups.has(sk.category)) groups.set(sk.category, []);
      groups.get(sk.category)!.push(sk);
    }
    return Array.from(groups.entries());
  }, [readiness, search, categoryFilter]);

  if (loading || !readiness) {
    return <PageLoader label="Loading weighted skill assessment..." />;
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Badge variant="yellow">Weighted Readiness Engine</Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-primary">Skill Assessment</h1>
          <p className="text-sm text-secondary">
            Evaluate your current knowledge for <strong className="text-primary">{roleMeta?.roleName}</strong> to
            calculate readiness and spot gaps.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select career role for assessment"
            value={selectedRoleId}
            onChange={(e) => handleRoleChange(e.target.value)}
            className="rounded-xl border border-borderc bg-surface px-4 py-2.5 text-sm font-medium text-primary focus:border-[#F9D83D] focus:outline-none"
          >
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.roleName}
              </option>
            ))}
          </select>
          <Link to="/roadmap">
            <Button size="md">
              My Roadmap <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Clean Readiness Summary Card */}
      <Card className="p-6 sm:p-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <ProgressRing value={readiness.overallScore} size={112} strokeWidth={10} label="Readiness" />
            <div className="space-y-1.5">
              <Badge variant="cyan">{readiness.readinessLevel}</Badge>
              <p className="text-lg font-extrabold text-primary">
                {readiness.counts.proficient} of {readiness.counts.total} skills Proficient
              </p>
              <p className="text-xs text-secondary">
                {readiness.counts.learning} learning · {readiness.counts.familiar} familiar ·{' '}
                {readiness.counts.notStarted} not started
              </p>
              <p className="text-[11px] font-mono text-muted">
                Σ(Weight × Proficiency) / Σ(Weights) = {readiness.formulaBreakdown.weightedEarned} /{' '}
                {readiness.formulaBreakdown.totalWeight}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:w-64">
            <div className="rounded-2xl bg-canvas border border-borderc p-3.5">
              <span className="text-[11px] text-muted block">Strongest</span>
              <span className="text-sm font-bold text-primary">
                {readiness.strongestCategory?.category || '—'}
              </span>
              <span className="text-xs font-semibold text-[#16A34A] block">
                {readiness.strongestCategory?.score ?? 0}%
              </span>
            </div>
            <div className="rounded-2xl bg-canvas border border-borderc p-3.5">
              <span className="text-[11px] text-muted block">Focus Area</span>
              <span className="text-sm font-bold text-primary">
                {readiness.weakestCategory?.category || '—'}
              </span>
              <span className="text-xs font-semibold text-rose-500 block">
                {readiness.weakestCategory?.score ?? 0}%
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-canvas border border-borderc p-3.5 flex items-start gap-2.5 text-xs text-secondary">
          <Info className="h-4 w-4 text-[#39B8A5] shrink-0 mt-0.5" />
          <span>{readiness.disclaimer}</span>
        </div>
      </Card>

      {/* Progressive Disclosure Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-borderc pb-3">
        {[
          { id: 'checklist', label: `Skill Checklist (${readiness.counts.total})` },
          { id: 'gaps', label: `Skill Gap Analysis (${readiness.criticalMissingSkills.length} critical)` },
          { id: 'priorities', label: 'Recommended Next Skills' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition ${
              activeTab === tab.id
                ? 'bg-[#F9D83D] text-[#171717]'
                : 'bg-surface text-secondary border border-borderc hover:text-primary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Spacious Skill Checklist */}
      {activeTab === 'checklist' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search skills..."
                className="w-full rounded-2xl border border-borderc bg-surface pl-10 pr-4 py-2.5 text-sm text-primary focus:border-[#F9D83D] focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-2xl border border-borderc bg-surface px-4 py-2.5 text-sm font-medium text-primary"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Categories' : c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-8">
            {groupedSkills.map(([catName, catSkills]) => (
              <div key={catName} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-primary">{catName}</h2>
                  <span className="text-xs font-medium text-muted">{catSkills.length} skills</span>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {catSkills.map((sk) => (
                    <Card key={sk.id} className="flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-base font-bold text-primary">{sk.skillName}</h3>
                          <Badge
                            variant={
                              sk.importanceLevel === 'Essential'
                                ? 'rose'
                                : sk.importanceLevel === 'Important'
                                  ? 'violet'
                                  : 'neutral'
                            }
                          >
                            {sk.importanceLevel}
                          </Badge>
                        </div>
                        <p className="text-xs sm:text-sm text-secondary">{sk.description}</p>
                      </div>

                      <div className="space-y-3">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {STATUS_OPTIONS.map((opt) => {
                            const isActive = sk.status === opt.value;
                            return (
                              <button
                                key={opt.value}
                                disabled={savingSkillId === sk.id}
                                onClick={() => handleStatusChange(sk.id, opt.value)}
                                className={`rounded-xl border px-2 py-2 text-center transition text-xs ${
                                  isActive
                                    ? opt.activeCls
                                    : 'border-borderc bg-canvas/50 text-secondary hover:text-primary'
                                }`}
                              >
                                <span className="block">{opt.label}</span>
                                <span className="text-[10px] opacity-70">{opt.pct}</span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-borderc text-xs">
                          <span className="text-muted">Est. {sk.estimatedHours} hrs</span>
                          <Link to={`/skills/${sk.id}`} className="font-bold text-[#7766D8] hover:underline">
                            Open Lesson & Verify →
                          </Link>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Skill Gap Analysis */}
      {activeTab === 'gaps' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-4">
            <h2 className="text-base font-bold text-primary flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#7766D8]" /> Category-Wise Mastery
            </h2>
            <div className="space-y-4">
              {readiness.categories.map((cat) => (
                <div key={cat.category}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-primary">{cat.category}</span>
                    <span className="text-secondary">
                      {cat.proficientSkills}/{cat.totalSkills} proficient · <strong>{cat.score}%</strong>
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-canvas border border-borderc overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#F9D83D] transition-all duration-300"
                      style={{ width: `${cat.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-4">
            <h2 className="text-base font-bold text-primary flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-500" /> Critical Missing Essential Skills
            </h2>
            {readiness.criticalMissingSkills.length === 0 ? (
              <p className="text-sm text-[#16A34A] font-semibold">All Essential skills are Proficient!</p>
            ) : (
              <div className="space-y-2.5">
                {readiness.criticalMissingSkills.map((sk) => (
                  <div
                    key={sk.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-borderc bg-canvas/60 px-3.5 py-2.5 text-xs sm:text-sm"
                  >
                    <div>
                      <span className="font-bold text-primary">{sk.skillName}</span>
                      <span className="text-xs text-muted ml-2">({sk.status})</span>
                    </div>
                    <Link to={`/skills/${sk.id}`} className="text-xs font-bold text-[#7766D8] hover:underline shrink-0">
                      Learn →
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Tab 3: Recommended Next Skills */}
      {activeTab === 'priorities' && recommendations && (
        <div className="space-y-4">
          <p className="text-xs text-muted">{recommendations.engineLabel}</p>
          <div className="grid gap-6 md:grid-cols-3">
            {recommendations.nextSkills.map((rec, idx) => (
              <Card key={rec.id} className="flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="yellow">Priority #{idx + 1}</Badge>
                    <span className="text-xs text-muted">{rec.estimatedDuration}</span>
                  </div>
                  <h3 className="text-lg font-bold text-primary flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-[#7766D8]" /> {rec.skillName}
                  </h3>
                  <p className="text-xs sm:text-sm text-secondary">{rec.whyImportant}</p>
                  <p className="text-xs text-muted">{rec.whyNow}</p>
                </div>

                <div className="pt-4 border-t border-borderc flex items-center justify-between">
                  <Link to={`/skills/${rec.id}`}>
                    <Button size="sm">Open Lesson</Button>
                  </Link>
                  <a
                    href={rec.resourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-secondary hover:text-primary inline-flex items-center gap-1"
                  >
                    Docs <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
