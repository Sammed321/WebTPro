import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowRight,
  Briefcase,
  Check,
  Clock,
  Compass,
  FolderGit2,
  GitCompare,
  Search,
  Sparkles,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { CareerRole } from '../types';
import { Badge, Button, Card, EmptyState, Modal, PageLoader } from '../components/ui/Primitives';

const CATEGORIES = ['All', 'Web & Mobile', 'AI & Data', 'Cloud & Security', 'Design & Core SWE'];
const DIFFICULTIES = ['All', 'Beginner-Friendly', 'Intermediate', 'Advanced'];

export function RolesExplorerPage() {
  const { user, updateProfile, loginDemo } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [roles, setRoles] = useState<CareerRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [difficulty, setDifficulty] = useState('All');

  const [selectedRole, setSelectedRole] = useState<CareerRole | null>(null);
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
      .then((res) => {
        setRoles(res.roles);
        const hl = searchParams.get('highlight');
        if (hl) {
          const found = res.roles.find((r) => r.id === hl);
          if (found) setSelectedRole(found);
        }
      })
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
        toast.info('Select up to 2 roles to compare side-by-side.');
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

  const handleSetTargetRole = async (role: CareerRole) => {
    if (!user) {
      await loginDemo();
    }
    try {
      await updateProfile({ activeRoleId: role.id });
      toast.success(`Active career goal set to ${role.roleName}`);
      navigate('/assessment');
    } catch {
      toast.error('Please sign in to save your target role');
      navigate('/auth');
    }
  };

  if (loading) return <PageLoader label="Loading 12 tech career paths..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <Badge variant="violet">12 Tech Career Tracks</Badge>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-primary">Career Role Explorer</h1>
          <p className="text-sm text-secondary mt-1">
            Inspect required skills, typical internship work, beginner projects, or compare any two roles side-by-side.
          </p>
        </div>

        {compareIds.length > 0 && (
          <div className="flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-2">
            <span className="text-xs font-medium text-cyan-700 dark:text-cyan-300">
              {compareIds.length}/2 selected for comparison
            </span>
            <Button
              size="sm"
              disabled={compareIds.length !== 2 || comparing}
              onClick={handleOpenCompare}
            >
              <GitCompare className="h-3.5 w-3.5" /> {comparing ? 'Comparing...' : 'Compare'}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setCompareIds([])}>
              Clear
            </Button>
          </div>
        )}
      </div>

      {/* Search & Filters */}
      <Card className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by role name or skill (e.g. React, Python, SQL, Kubernetes, Figma)..."
            className="w-full rounded-xl border border-borderc bg-elevated/70 pl-10 pr-4 py-2.5 text-sm text-primary placeholder:text-muted focus:border-violet-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  category === cat
                    ? 'bg-violet-600 text-white'
                    : 'bg-elevated text-secondary hover:text-primary border border-borderc'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {DIFFICULTIES.map((diff) => (
              <button
                key={diff}
                onClick={() => setDifficulty(diff)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  difficulty === diff
                    ? 'bg-cyan-600 text-white'
                    : 'bg-elevated text-secondary hover:text-primary border border-borderc'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Role Grid */}
      {filteredRoles.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No matching career paths"
          description="Try clearing a category or difficulty filter to explore all 12 roles."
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
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredRoles.map((role) => {
            const isTarget = user?.activeRoleId === role.id;
            const isCompared = compareIds.includes(role.id);

            return (
              <Card key={role.id} interactive className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <Badge variant="violet">{role.category}</Badge>
                    <div className="flex items-center gap-2">
                      {isTarget && (
                        <Badge variant="emerald">
                          <Check className="h-3 w-3" /> Active Goal
                        </Badge>
                      )}
                      <Badge
                        variant={
                          role.difficulty === 'Beginner-Friendly'
                            ? 'emerald'
                            : role.difficulty === 'Intermediate'
                              ? 'cyan'
                              : 'amber'
                        }
                      >
                        {role.difficulty}
                      </Badge>
                    </div>
                  </div>

                  <h2 className="text-lg font-bold text-primary">{role.roleName}</h2>
                  <p className="mt-1.5 text-sm text-secondary line-clamp-3">{role.description}</p>

                  <div className="mt-3 flex items-center gap-4 text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {role.estimatedDuration}
                    </span>
                    <span>{role.skillCount} mapped skills</span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {role.requiredSkills.slice(0, 6).map((sk) => (
                      <span
                        key={sk.id}
                        className="rounded-md bg-elevated px-2 py-0.5 text-[11px] text-secondary border border-borderc"
                      >
                        {sk.skillName}
                      </span>
                    ))}
                    {role.skillCount > 6 && (
                      <span className="text-[11px] text-muted px-1 py-0.5">+{role.skillCount - 6}</span>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-borderc flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Link to={`/roles/${role.id}`}>
                      <Button variant="outline" size="sm">
                        Full Guide
                      </Button>
                    </Link>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedRole(role)}>
                      Quick View
                    </Button>
                    <Button
                      variant={isCompared ? 'secondary' : 'ghost'}
                      size="sm"
                      onClick={() => toggleCompare(role.id)}
                    >
                      <GitCompare className="h-3.5 w-3.5" /> {isCompared ? 'Selected' : 'Compare'}
                    </Button>
                  </div>
                  <Button size="sm" onClick={() => handleSetTargetRole(role)}>
                    {isTarget ? 'Assess Skills' : 'Select Role'} <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Role Detail Modal */}
      <Modal
        open={Boolean(selectedRole)}
        onClose={() => setSelectedRole(null)}
        title={selectedRole?.roleName || ''}
        subtitle={`${selectedRole?.category} · ${selectedRole?.difficulty} · Est. ${selectedRole?.estimatedDuration}`}
      >
        {selectedRole && (
          <div className="space-y-6">
            <p className="text-sm text-secondary leading-relaxed">{selectedRole.description}</p>

            <div>
              <h4 className="text-sm font-semibold text-primary mb-2.5 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-violet-400" /> Required Skills ({selectedRole.skillCount})
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {selectedRole.requiredSkills.map((sk) => (
                  <Badge key={sk.id} variant={sk.importanceLevel === 'Essential' ? 'rose' : 'neutral'}>
                    {sk.skillName} · {sk.importanceLevel}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-borderc bg-elevated/60 p-4">
                <h4 className="text-sm font-semibold text-primary mb-2 flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-cyan-400" /> Typical Internship Responsibilities
                </h4>
                <ul className="space-y-1.5 text-xs text-secondary list-disc pl-4">
                  {selectedRole.internshipResponsibilities.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-borderc bg-elevated/60 p-4">
                <h4 className="text-sm font-semibold text-primary mb-2 flex items-center gap-2">
                  <FolderGit2 className="h-4 w-4 text-emerald-400" /> Suggested Beginner Projects
                </h4>
                <ul className="space-y-1.5 text-xs text-secondary list-disc pl-4">
                  {selectedRole.suggestedBeginnerProjects.map((proj) => (
                    <li key={proj}>{proj}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-primary mb-2">Career Opportunities</h4>
              <div className="flex flex-wrap gap-2">
                {selectedRole.careerOpportunities.map((opp) => (
                  <Badge key={opp} variant="cyan">
                    {opp}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-borderc">
              <Button variant="outline" onClick={() => setSelectedRole(null)}>
                Close
              </Button>
              <Button onClick={() => handleSetTargetRole(selectedRole)}>
                Set as Target Role & Assess <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Side-by-Side Comparison Modal */}
      <Modal
        open={Boolean(compareData)}
        onClose={() => setCompareData(null)}
        title="Career Path Comparison"
        subtitle="Side-by-side breakdown of skills, difficulty, and preparation effort"
        maxWidth="max-w-4xl"
      >
        {compareData && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              {[compareData.roleA, compareData.roleB].map((r, idx) => (
                <div key={r.id} className="rounded-xl border border-borderc bg-elevated/60 p-4">
                  <Badge variant={idx === 0 ? 'violet' : 'cyan'}>{r.category}</Badge>
                  <h4 className="text-lg font-bold text-primary mt-2">{r.roleName}</h4>
                  <p className="text-xs text-secondary mt-1">{r.description}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-surface p-2 border border-borderc">
                      <span className="text-muted block">Difficulty</span>
                      <span className="font-semibold text-primary">{r.difficulty}</span>
                    </div>
                    <div className="rounded-lg bg-surface p-2 border border-borderc">
                      <span className="text-muted block">Prep Time</span>
                      <span className="font-semibold text-primary">{r.estimatedDuration}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <h5 className="text-sm font-semibold text-primary mb-2">
                Shared Foundational Skills ({compareData.comparison.sharedSkills.length})
              </h5>
              <div className="flex flex-wrap gap-1.5">
                {compareData.comparison.sharedSkills.length > 0 ? (
                  compareData.comparison.sharedSkills.map((sk) => (
                    <Badge key={sk} variant="emerald">
                      {sk}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-secondary">Minimal direct skill name overlap — distinct specializations.</span>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-borderc p-4">
                <h5 className="text-sm font-semibold text-primary mb-2">
                  Unique to {compareData.roleA.roleName} ({compareData.comparison.uniqueToRoleA.length})
                </h5>
                <div className="flex flex-wrap gap-1.5">
                  {compareData.comparison.uniqueToRoleA.map((sk) => (
                    <Badge key={sk} variant="violet">
                      {sk}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-borderc p-4">
                <h5 className="text-sm font-semibold text-primary mb-2">
                  Unique to {compareData.roleB.roleName} ({compareData.comparison.uniqueToRoleB.length})
                </h5>
                <div className="flex flex-wrap gap-1.5">
                  {compareData.comparison.uniqueToRoleB.map((sk) => (
                    <Badge key={sk} variant="cyan">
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
