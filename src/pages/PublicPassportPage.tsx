import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, CheckCircle2, Code2, Lock, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import type { SkillPassportData } from '../types';
import { Badge, Button, Card, PageLoader } from '../components/ui/Primitives';

export function PublicPassportPage() {
  const { slug } = useParams();
  const [data, setData] = useState<SkillPassportData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    api.career
      .passportPublic(slug)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Passport unavailable'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <PageLoader label="Loading verified Skill Passport..." />;

  if (error || !data) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <Card className="max-w-md w-full p-8 text-center space-y-4">
          <Lock className="h-10 w-10 text-muted mx-auto" />
          <h1 className="text-xl font-extrabold text-primary">Private or Unavailable Skill Passport</h1>
          <p className="text-sm text-secondary">{error || 'This profile is private or does not exist.'}</p>
          <Link to="/">
            <Button variant="primary">Visit CareerPath AI</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas py-10 px-4 sm:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <Card className="p-6 sm:p-8 bg-gradient-to-br from-[#FFFBEA] via-surface to-surface dark:from-elevated">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <Badge variant="emerald">
                <ShieldCheck className="h-3.5 w-3.5" /> Public Skill Passport
              </Badge>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-primary">{data.owner.name}</h1>
              <p className="text-sm text-secondary">
                {data.owner.targetRole} · {data.owner.academicYear} {data.owner.department ? `· ${data.owner.department}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="yellow">Level {data.owner.level}</Badge>
              {data.owner.xpTotal !== undefined && <Badge variant="violet">{data.owner.xpTotal} XP</Badge>}
            </div>
          </div>
        </Card>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <p className="text-xs font-bold uppercase text-muted">Accepted Coding Problems</p>
            <p className="text-2xl font-extrabold text-primary mt-1 flex items-center gap-2">
              <Code2 className="h-5 w-5 text-[#7766D8]" /> {data.codingPerformance.acceptedCodingSolutions}
            </p>
          </Card>
          <Card>
            <p className="text-xs font-bold uppercase text-muted">Debugging Solved</p>
            <p className="text-2xl font-extrabold text-primary mt-1">{data.codingPerformance.debuggingChallengesSolved}</p>
          </Card>
          <Card>
            <p className="text-xs font-bold uppercase text-muted">Project Reviews</p>
            <p className="text-2xl font-extrabold text-primary mt-1">{data.codingPerformance.projectReviewsCompleted}</p>
          </Card>
        </div>

        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-primary">Skills & Evidence Verification</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {data.verifiedSkills.map((sk) => (
              <div key={sk.skillId} className="rounded-xl border border-borderc bg-canvas p-3 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-primary text-sm">{sk.skillName}</span>
                  <Badge variant={sk.validationTier === 'project_demonstrated' ? 'emerald' : sk.validationTier === 'assessment_verified' ? 'violet' : 'neutral'}>
                    {sk.validationTier.replace('_', ' ')}
                  </Badge>
                </div>
                <p className="text-xs text-secondary">{sk.verificationMethod}</p>
              </div>
            ))}
          </div>
        </Card>

        {data.demonstratedProjects.length > 0 && (
          <Card className="p-6 space-y-3">
            <h2 className="text-lg font-extrabold text-primary">Demonstrated Projects</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {data.demonstratedProjects.map((p) => (
                <div key={p.id} className="rounded-xl border border-borderc bg-canvas p-3 space-y-1">
                  <p className="font-bold text-primary text-sm flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A]" /> {p.title}
                  </p>
                  {p.repoUrl && (
                    <a href={p.repoUrl} target="_blank" rel="noreferrer" className="text-xs text-[#7766D8] hover:underline">
                      {p.repoUrl}
                    </a>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}

        {data.achievements.length > 0 && (
          <Card className="p-6 space-y-3">
            <h2 className="text-lg font-extrabold text-primary">Earned Badges</h2>
            <div className="flex flex-wrap gap-2">
              {data.achievements.map((a) => (
                <Badge key={a.badge_key} variant="yellow">
                  <Award className="h-3.5 w-3.5" /> {a.title}
                </Badge>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
