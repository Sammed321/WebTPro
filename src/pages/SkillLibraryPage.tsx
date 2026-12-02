import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowRight, BookOpen, CheckCircle2, Library, Search, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import type { CareerRole, SkillLibrarySummary } from '../types';
import { Badge, Button, Card, EmptyState, PageLoader } from '../components/ui/Primitives';

export function SkillLibraryPage() {
  const [searchParams] = useSearchParams();
  const [skills, setSkills] = useState<SkillLibrarySummary[]>([]);
  const [roles, setRoles] = useState<CareerRole[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [roleFilter, setRoleFilter] = useState('All');
  const [levelFilter, setLevelFilter] = useState('All');

  useEffect(() => {
    setSearch(searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    Promise.all([api.skills.list(), api.roles.list()])
      .then(([skRes, rRes]) => {
        setSkills(skRes.skills);
        setRoles(rRes.roles);
      })
      .catch(() => toast.error('Failed to load skill library'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return skills.filter((s) => {
      if (roleFilter !== 'All' && s.roleId !== roleFilter) return false;
      if (levelFilter !== 'All' && s.proficiencyLevel !== levelFilter) return false;
      if (
        q &&
        !s.skillName.toLowerCase().includes(q) &&
        !s.description.toLowerCase().includes(q) &&
        !s.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [skills, search, roleFilter, levelFilter]);

  if (loading) return <PageLoader label="Loading 140+ interactive skill lessons..." />;

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="violet">Interactive Skill Curriculum</Badge>
        <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-primary">Skill Library</h1>
        <p className="text-sm text-secondary mt-1">
          Every skill includes beginner explanations, code examples, common mistakes, exercises, and knowledge checks.
        </p>
      </div>

      <Card className="grid gap-3 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search any skill (JavaScript, React, SQL, Docker, Python...)"
            className="w-full rounded-xl border border-borderc bg-elevated/70 pl-10 pr-3 py-2 text-sm text-primary placeholder:text-muted focus:border-violet-500 focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter skills by career role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="md:col-span-4 rounded-xl border border-borderc bg-elevated px-3 py-2 text-xs font-medium text-primary"
        >
          <option value="All">All Career Roles (140 Skills)</option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.roleName}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter skills by difficulty"
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          className="md:col-span-3 rounded-xl border border-borderc bg-elevated px-3 py-2 text-xs font-medium text-primary"
        >
          <option value="All">All Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Library}
          title="No matching skills found"
          description="Try clearing your search or selecting All Career Roles."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setSearch('');
                setRoleFilter('All');
                setLevelFilter('All');
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((sk) => (
            <Card key={sk.id} interactive className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <Badge variant="cyan">{sk.proficiencyLevel}</Badge>
                  <Badge
                    variant={
                      sk.validationTier === 'project_demonstrated'
                        ? 'emerald'
                        : sk.validationTier === 'assessment_verified'
                          ? 'violet'
                          : 'neutral'
                    }
                  >
                    {sk.validationTier === 'project_demonstrated' && <CheckCircle2 className="h-3 w-3" />}
                    {sk.validationTier === 'assessment_verified' && <ShieldCheck className="h-3 w-3" />}
                    {sk.validationTier === 'project_demonstrated'
                      ? 'Project-Demonstrated'
                      : sk.validationTier === 'assessment_verified'
                        ? 'Assessment-Verified'
                        : sk.status}
                  </Badge>
                </div>

                <h2 className="text-base font-bold text-primary">{sk.skillName}</h2>
                <p className="text-[11px] text-violet-400 font-medium mt-0.5">
                  {sk.roleName} · {sk.category}
                </p>
                <p className="mt-2 text-xs sm:text-sm text-secondary line-clamp-2">{sk.description}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-borderc flex items-center justify-between">
                <span className="text-xs text-muted">~{sk.estimatedHours} hrs</span>
                <Link to={`/skills/${sk.id}`}>
                  <Button size="sm" variant="outline">
                    <BookOpen className="h-3.5 w-3.5" /> Start Lesson <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
