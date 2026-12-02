import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Bookmark, BookOpen, ExternalLink, Search } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { CareerRole, LearningResource } from '../types';
import { Badge, Button, Card, EmptyState, PageLoader } from '../components/ui/Primitives';

const RESOURCE_CATEGORIES = [
  'All',
  'Official Documentation',
  'Free Online Courses',
  'Interactive Coding Platforms',
  'Practice Websites',
  'YouTube Tutorials',
  'Project Repositories',
];

export function ResourcesPage() {
  const { user } = useAuth();
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [roles, setRoles] = useState<CareerRole[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [roleFilter, setRoleFilter] = useState('All');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  useEffect(() => {
    Promise.all([api.resources.list(), api.roles.list()])
      .then(([resData, roleData]) => {
        setResources(resData.resources);
        setRoles(roleData.roles);
      })
      .catch(() => toast.error('Failed to load learning resources'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return resources.filter((r) => {
      if (category !== 'All' && r.category !== category) return false;
      if (difficulty !== 'All' && r.difficulty !== difficulty) return false;
      if (roleFilter !== 'All' && r.roleId !== roleFilter) return false;
      if (bookmarkedOnly && !r.bookmarked) return false;
      if (
        q &&
        !r.title.toLowerCase().includes(q) &&
        !r.description.toLowerCase().includes(q) &&
        !r.skillTag.toLowerCase().includes(q) &&
        !r.platform.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [resources, search, category, difficulty, roleFilter, bookmarkedOnly]);

  const handleToggleBookmark = async (resourceId: string) => {
    if (!user) {
      toast.info('Sign in or try Demo Mode to bookmark learning resources.');
      return;
    }
    try {
      const res = await api.resources.toggleBookmark(resourceId);
      setResources((prev) => prev.map((r) => (r.id === resourceId ? { ...r, bookmarked: res.bookmarked } : r)));
      toast.success(res.bookmarked ? 'Saved to bookmarks' : 'Removed from bookmarks');
    } catch {
      toast.error('Failed to update bookmark');
    }
  };

  if (loading) return <PageLoader label="Loading verified learning resource library..." />;

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="cyan">Verified Official URLs Only</Badge>
        <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-primary">Learning Resource Library</h1>
        <p className="text-sm text-secondary mt-1">
          Curated official documentation, interactive platforms, courses, and open repositories across all 12 paths.
        </p>
      </div>

      {/* Filters */}
      <Card className="space-y-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search React, SQL, Kaggle, TryHackMe, Python..."
              className="w-full rounded-xl border border-borderc bg-elevated/70 pl-10 pr-3 py-2 text-sm text-primary placeholder:text-muted focus:border-violet-500 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="md:col-span-3 rounded-xl border border-borderc bg-elevated px-3 py-2 text-xs font-medium text-primary"
          >
            <option value="All">All Career Roles</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.roleName}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="md:col-span-2 rounded-xl border border-borderc bg-elevated px-3 py-2 text-xs font-medium text-primary"
          >
            <option value="All">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          <button
            type="button"
            onClick={() => setBookmarkedOnly((v) => !v)}
            className={`md:col-span-2 rounded-xl border px-3 py-2 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition ${
              bookmarkedOnly
                ? 'border-violet-500 bg-violet-500/20 text-primary'
                : 'border-borderc bg-elevated text-secondary hover:text-primary'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" /> Saved
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {RESOURCE_CATEGORIES.map((cat) => (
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
      </Card>

      {/* Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No resources match those filters"
          description="Clear search or reset your category/role filters to browse all curated guides."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setSearch('');
                setCategory('All');
                setDifficulty('All');
                setRoleFilter('All');
                setBookmarkedOnly(false);
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((res) => (
            <Card key={res.id} interactive className="flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <Badge variant="violet">{res.category}</Badge>
                  <button
                    onClick={() => handleToggleBookmark(res.id)}
                    aria-label="Toggle resource bookmark"
                    className={`rounded-lg p-1.5 transition ${
                      res.bookmarked ? 'text-amber-400 bg-amber-500/15' : 'text-muted hover:text-primary hover:bg-elevated'
                    }`}
                  >
                    <Bookmark className={`h-4 w-4 ${res.bookmarked ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <h2 className="text-base font-bold text-primary">{res.title}</h2>
                <p className="mt-1.5 text-xs sm:text-sm text-secondary leading-relaxed">{res.description}</p>
              </div>

              <div className="mt-5 pt-4 border-t border-borderc space-y-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="cyan">{res.platform}</Badge>
                  <Badge variant="neutral">{res.difficulty}</Badge>
                  <Badge variant={res.pricing === 'Free' ? 'emerald' : 'amber'}>{res.pricing}</Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted">{res.skillTag}</span>
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-400 hover:text-violet-300"
                  >
                    Open Resource <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
