import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowRight, Bookmark, BookOpen, CheckCircle2, Library, Play, Search, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { CareerRole, SkillLibrarySummary } from '../types';
import { Badge, Button, Card, EmptyState, PageLoader } from '../components/ui/Primitives';

const SKILL_BOOKMARKS_KEY = 'careerpath_skill_bookmarks';

export function SkillLibraryPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [skills, setSkills] = useState<SkillLibrarySummary[]>([]);
  const [roles, setRoles] = useState<CareerRole[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [roleFilter, setRoleFilter] = useState('All');
  const [levelFilter, setLevelFilter] = useState('All');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(SKILL_BOOKMARKS_KEY) || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    setSearch(searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    Promise.all([api.skills.list(), api.roles.list()])
      .then(([skRes, rRes]) => {
        setSkills(skRes.skills);
        setRoles(rRes.roles);
        const serverBookmarks = skRes.skills.filter((s) => s.bookmarked).map((s) => s.id);
        if (user && serverBookmarks.length > 0) {
          setBookmarks(serverBookmarks);
        }
      })
      .catch(() => toast.error('Failed to load Learning Hub'))
      .finally(() => setLoading(false));
  }, [user]);

  const toggleBookmark = async (id: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem(SKILL_BOOKMARKS_KEY, JSON.stringify(next));
      return next;
    });
    if (user) {
      try {
        await api.skills.toggleBookmark(id);
      } catch {
        // Keep optimistic UI state on transient failure
      }
    }
  };

  const continueSkill = useMemo(() => {
    return (
      skills.find((s) => s.status === 'Currently Learning') ||
      skills.find((s) => s.status === 'Not Started') ||
      skills[0] ||
      null
    );
  }, [skills]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return skills.filter((s) => {
      if (roleFilter !== 'All' && s.roleId !== roleFilter) return false;
      if (levelFilter !== 'All' && s.proficiencyLevel !== levelFilter) return false;
      if (bookmarkedOnly && !bookmarks.includes(s.id)) return false;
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
  }, [skills, search, roleFilter, levelFilter, bookmarkedOnly, bookmarks]);

  if (loading) return <PageLoader label="Loading Learning Hub lessons..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <Badge variant="yellow">Learning Hub · 140+ Interactive Lessons</Badge>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-primary">Learning Hub</h1>
          <p className="text-sm text-secondary mt-1">
            Structured lessons with explanations, code examples, exercises, mini-projects, and knowledge checks.
          </p>
        </div>

        {continueSkill && (
          <Link to={`/skills/${continueSkill.id}`}>
            <Button size="sm">
              <Play className="h-3.5 w-3.5" /> Continue: {continueSkill.skillName}
            </Button>
          </Link>
        )}
      </div>

      <Card className="grid gap-3 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lessons (JavaScript, React, SQL, Docker, Python...)"
            className="w-full rounded-xl border border-borderc bg-canvas/70 pl-10 pr-3 py-2 text-sm text-primary placeholder:text-muted focus:border-[#F9D83D] focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter lessons by career role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="md:col-span-3 rounded-xl border border-borderc bg-surface px-3 py-2 text-xs font-medium text-primary"
        >
          <option value="All">All Career Roles</option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.roleName}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter lessons by difficulty"
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          className="md:col-span-2 rounded-xl border border-borderc bg-surface px-3 py-2 text-xs font-medium text-primary"
        >
          <option value="All">All Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>

        <button
          type="button"
          onClick={() => setBookmarkedOnly((v) => !v)}
          className={`md:col-span-2 rounded-xl border px-3 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
            bookmarkedOnly
              ? 'border-[#171717] bg-[#F9D83D] text-[#171717]'
              : 'border-borderc bg-surface text-secondary hover:text-primary'
          }`}
        >
          <Bookmark className="h-3.5 w-3.5" /> Saved ({bookmarks.length})
        </button>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Library}
          title="No matching lessons found"
          description="Try clearing your search, saved toggle, or career role filters."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setSearch('');
                setRoleFilter('All');
                setLevelFilter('All');
                setBookmarkedOnly(false);
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((sk) => {
            const isBookmarked = bookmarks.includes(sk.id);
            return (
              <Card key={sk.id} interactive className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <Badge variant="cyan">{sk.proficiencyLevel}</Badge>
                    <div className="flex items-center gap-1.5">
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
                      <button
                        type="button"
                        onClick={() => toggleBookmark(sk.id)}
                        aria-label="Bookmark lesson"
                        className={`rounded-lg p-1 transition ${
                          isBookmarked ? 'text-[#171717] bg-[#F9D83D]' : 'text-muted hover:text-primary'
                        }`}
                      >
                        <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>

                  <h2 className="text-base font-bold text-primary">{sk.skillName}</h2>
                  <p className="text-[11px] text-[#7766D8] font-semibold mt-0.5">
                    {sk.roleName} · {sk.category}
                  </p>
                  <p className="mt-2 text-xs sm:text-sm text-secondary line-clamp-2">{sk.description}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-borderc flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-muted">
                    <span>~{sk.estimatedHours} hrs</span>
                    {sk.contentDepth === 'full_lesson' && (
                      <Badge variant="violet">Full Lesson</Badge>
                    )}
                  </div>
                  <Link to={`/skills/${sk.id}`}>
                    <Button size="sm" variant="outline">
                      <BookOpen className="h-3.5 w-3.5" /> Open Lesson <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
