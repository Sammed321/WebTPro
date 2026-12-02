import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowRight, Check, Clock, Compass, GitCompare, Search } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { CareerRole } from '../types';
import { Badge, Button, Card, EmptyState, Modal, PageLoader } from '../components/ui/Primitives';

const CATEGORIES = ['All', 'Web & Mobile', 'AI & Data', 'Cloud & Security', 'Design & Core SWE'];

export function RolesExplorerPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [roles, setRoles] = useState<CareerRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [difficulty, setDifficulty] = useState('All');

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareData, setCompareData] = useState<{
    roleA: CareerRole;
    roleB: CareerRole;
    comparison: {
      sharedSkills: string[];
      uniqueToRoleA: string[];
      uniqueToRoleB: string[];
      essentialCountA: number;
      essentialCountB: number;
    };
  } | null>(null);
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    api.roles
      .list()
      .then((res) => setRoles(res.roles))
      .catch(() => toast.error('Could not load career roles'))
      .finally(() => setLoading(false));
  }, [searchParams]);

  const filteredRoles = useMemo(() => {
    return roles.filter((r) => {
      const matchesCat = category === 'All' || r.category === category;
      const matchesDiff = difficulty === 'All' || r.difficulty === difficulty;
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        r.roleName.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.requiredSkills.some((s) => s.skillName.toLowerCase().includes(q));
      return matchesCat && matchesDiff && matchesQuery;
    });
  }, [roles, category, difficulty, search]);

  const toggleCompare = (roleId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(roleId)) return prev.filter((id) => id !== roleId);
      if (prev.length >= 2) {
        toast.info('Comparing up to 2 roles at once.');
        return [prev[1], roleId];
      }
      return [...prev, roleId];
    });
  };

  const handleOpenCompare = async () => {
    if (compareIds.length !== 2) return;
    setComparing(true);
    try {
      const res = await api.roles.compare(compareIds[0], compareIds[1]);
      setCompareData(res);
    } catch {
      toast.error('Failed to compare roles');
    } finally {
      setComparing(false);
    }
  };

  if (loading) return <PageLoader label="Loading 12 career guides..." />;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Badge variant="yellow">12 Tech Career Guides</Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-primary">Explore Careers</h1>
          <p className="text-sm text-secondary max-w-2xl">
            Read plain-English guides covering daily responsibilities, prerequisites, beginner expectations, or select two
            roles to compare side-by-side.
          </p>
        </div>

        {compareIds.length > 0 && (
          <div className="flex items-center gap-3 rounded-2xl border border-[#F9D83D] bg-[#FFF3A6]/60 px-4 py-2.5">
            <span className="text-xs font-bold text-[#171717]">{compareIds.length}/2 selected</span>
            <Button size="sm" disabled={compareIds.length !== 2 || comparing} onClick={handleOpenCompare}>
              <GitCompare className="h-3.5 w-3.5" /> {comparing ? 'Comparing...' : 'Compare'}
            </Button>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs font-semibold text-secondary hover:text-primary"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Spacious Filter Bar */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search careers or skills (React, Python, SQL, Kubernetes, Figma)..."
              className="w-full rounded-2xl border border-borderc bg-surface pl-10 pr-4 py-2.5 text-sm text-primary placeholder:text-muted focus:border-[#F9D83D] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="rounded-2xl border border-borderc bg-surface px-4 py-2.5 text-sm font-medium text-primary"
          >
            <option value="All">All Levels</option>
            <option value="Beginner-Friendly">Beginner-Friendly</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                category === cat
                  ? 'bg-[#F9D83D] text-[#171717]'
                  : 'bg-surface text-secondary border border-borderc hover:text-primary'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Spacious Role Cards (Max 2 Actions per Card) */}
      {filteredRoles.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No matching career paths"
          description="Try clearing a category or difficulty filter to view all 12 careers."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setSearch('');
                setCategory('All');
                setDifficulty('All');
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredRoles.map((role) => {
            const isTarget = user?.activeRoleId === role.id;
            const isCompared = compareIds.includes(role.id);

            return (
              <Card key={role.id} interactive className="flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={role.difficulty === 'Beginner-Friendly' ? 'emerald' : 'yellow'}>
                      {role.difficulty}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => toggleCompare(role.id)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold border transition ${
                        isCompared
                          ? 'border-[#171717] bg-[#F9D83D] text-[#171717]'
                          : 'border-borderc text-secondary hover:text-primary'
                      }`}
                    >
                      <GitCompare className="h-3 w-3" /> {isCompared ? 'Comparing' : 'Compare'}
                    </button>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-primary">{role.roleName}</h2>
                      {isTarget && (
                        <Badge variant="emerald">
                          <Check className="h-3 w-3" /> Active
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm text-secondary line-clamp-2">{role.description}</p>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {role.requiredSkills.slice(0, 3).map((sk) => (
                      <span
                        key={sk.id}
                        className="rounded-lg bg-canvas px-2.5 py-1 text-xs font-medium text-primary border border-borderc"
                      >
                        {sk.skillName}
                      </span>
                    ))}
                    {role.skillCount > 3 && (
                      <span className="text-xs text-muted px-1 py-1">+{role.skillCount - 3} more</span>
                    )}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-borderc flex items-center justify-between gap-3">
                  <span className="text-xs text-muted inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {role.estimatedDuration}
                  </span>
                  <Link to={`/roles/${role.id}`}>
                    <Button size="sm" variant="outline">
                      Explore Career <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      <Modal
        open={Boolean(compareData)}
        onClose={() => setCompareData(null)}
        title="Career Path Comparison"
        subtitle="Compare skills, difficulty, and preparation timelines side-by-side"
        maxWidth="max-w-4xl"
      >
        {compareData && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              {[compareData.roleA, compareData.roleB].map((r, idx) => (
                <div key={r.id} className="rounded-2xl border border-borderc bg-canvas p-4">
                  <Badge variant={idx === 0 ? 'yellow' : 'violet'}>{r.category}</Badge>
                  <h4 className="text-lg font-bold text-primary mt-2">{r.roleName}</h4>
                  <p className="text-xs text-secondary mt-1">{r.description}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl bg-surface p-2.5 border border-borderc">
                      <span className="text-muted block">Difficulty</span>
                      <span className="font-bold text-primary">{r.difficulty}</span>
                    </div>
                    <div className="rounded-xl bg-surface p-2.5 border border-borderc">
                      <span className="text-muted block">Prep Time</span>
                      <span className="font-bold text-primary">{r.estimatedDuration}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-[#16A34A]/30 bg-[#16A34A]/10 p-4">
              <h5 className="text-sm font-bold text-primary mb-2">
                Shared Skills ({compareData.comparison.sharedSkills.length})
              </h5>
              <div className="flex flex-wrap gap-1.5">
                {compareData.comparison.sharedSkills.length > 0 ? (
                  compareData.comparison.sharedSkills.map((sk) => (
                    <Badge key={sk} variant="emerald">
                      {sk}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-secondary">Minimal overlap — distinct specializations.</span>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-borderc p-4">
                <h5 className="text-sm font-bold text-primary mb-2">
                  Unique to {compareData.roleA.roleName} ({compareData.comparison.uniqueToRoleA.length})
                </h5>
                <div className="flex flex-wrap gap-1.5">
                  {compareData.comparison.uniqueToRoleA.map((sk) => (
                    <Badge key={sk} variant="yellow">
                      {sk}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-borderc p-4">
                <h5 className="text-sm font-bold text-primary mb-2">
                  Unique to {compareData.roleB.roleName} ({compareData.comparison.uniqueToRoleB.length})
                </h5>
                <div className="flex flex-wrap gap-1.5">
                  {compareData.comparison.uniqueToRoleB.map((sk) => (
                    <Badge key={sk} variant="violet">
                      {sk}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
