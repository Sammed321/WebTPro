import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  FolderGit2,
  HelpCircle,
  Layers,
  TrendingUp,
  Users,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { CareerGuide, CareerRole } from '../types';
import { Badge, Button, Card, PageLoader } from '../components/ui/Primitives';

export function RoleDetailPage() {
  const { roleId } = useParams();
  const { user, updateProfile, loginDemo } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState<CareerRole | null>(null);
  const [guide, setGuide] = useState<CareerGuide | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!roleId) return;
    setLoading(true);
    api.roles
      .get(roleId)
      .then((res) => {
        setRole(res.role);
        setGuide(res.guide);
      })
      .catch(() => toast.error('Career guide not found'))
      .finally(() => setLoading(false));
  }, [roleId]);

  const handleSelectRole = async () => {
    if (!role) return;
    if (!user) await loginDemo();
    try {
      await updateProfile({ activeRoleId: role.id });
      toast.success(`Set target career to ${role.roleName}`);
      navigate('/assessment');
    } catch {
      navigate('/auth');
    }
  };

  if (loading) return <PageLoader label="Loading comprehensive career guide..." />;
  if (!role || !guide) {
    return (
      <Card className="p-8 text-center">
        <p className="text-secondary">Career guide unavailable.</p>
        <Link to="/roles" className="text-violet-400 text-sm hover:underline mt-2 inline-block">
          ← Back to Career Explorer
        </Link>
      </Card>
    );
  }

  const essentialSkills = role.requiredSkills.filter((s) => s.importanceLevel === 'Essential');
  const importantSkills = role.requiredSkills.filter((s) => s.importanceLevel === 'Important');
  const optionalSkills = role.requiredSkills.filter((s) => s.importanceLevel === 'Optional');
  const advancedSkills = role.requiredSkills.filter((s) => s.proficiencyLevel === 'Advanced');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/roles" className="inline-flex items-center gap-1.5 text-sm text-secondary hover:text-primary">
          <ArrowLeft className="h-4 w-4" /> Back to Career Explorer
        </Link>
        <div className="flex items-center gap-2">
          <Button onClick={handleSelectRole}>
            Set as My Target Career <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Hero Banner */}
      <Card className="p-6 sm:p-8 bg-gradient-to-br from-violet-600/15 via-surface to-cyan-500/10 border-violet-500/30">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <Badge variant="violet">{role.category}</Badge>
          <Badge variant="cyan">{role.difficulty}</Badge>
          <Badge variant="neutral">
            <Clock className="h-3 w-3" /> Est. {role.estimatedDuration}
          </Badge>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-primary">{role.roleName} — Complete Career Guide</h1>
        <p className="mt-2 text-sm sm:text-base text-secondary max-w-3xl">{role.description}</p>
      </Card>

      {/* 1. Career Overview */}
      <Card className="space-y-4">
        <h2 className="text-lg font-bold text-primary">1. Career Overview</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl bg-elevated/60 p-4 border border-borderc">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-1">What is this job?</h3>
            <p className="text-sm text-secondary leading-relaxed">{guide.overview.whatIsJob}</p>
          </div>
          <div className="rounded-xl bg-elevated/60 p-4 border border-borderc">
            <h3 className="text-xs font-bold uppercase tracking-wider text-violet-400 mb-1">What do they actually do?</h3>
            <p className="text-sm text-secondary leading-relaxed">{guide.overview.whatTheyDo}</p>
          </div>
          <div className="rounded-xl bg-elevated/60 p-4 border border-borderc">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">Why does this role exist?</h3>
            <p className="text-sm text-secondary leading-relaxed">{guide.overview.whyItExists}</p>
          </div>
          <div className="rounded-xl bg-elevated/60 p-4 border border-borderc">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-1">Real-world problems solved</h3>
            <p className="text-sm text-secondary leading-relaxed">{guide.overview.problemsSolved}</p>
          </div>
        </div>
      </Card>

      {/* 2. Daily Responsibilities & 5. Learning Prerequisites */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold text-primary mb-3 flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-cyan-400" /> 2. Daily Responsibilities
          </h2>
          <ul className="space-y-2 text-sm text-secondary list-disc pl-5">
            {guide.dailyResponsibilities.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-primary mb-3 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" /> 5. Learning Prerequisites
          </h2>
          <ul className="space-y-2 text-sm text-secondary list-disc pl-5">
            {guide.learningPrerequisites.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Card>
      </div>

      {/* 3. Required Technical Skills (Separated cleanly) */}
      <Card className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-primary flex items-center gap-2">
            <Layers className="h-4 w-4 text-violet-400" /> 3. Required Technical Skills (Click any skill to open its lesson)
          </h2>
          <p className="text-xs text-secondary mt-0.5">
            Organized by priority so beginners know what to master first versus what can wait until later.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {[
            { label: 'Essential Skills (Must Learn First)', items: essentialSkills, badge: 'rose' as const },
            { label: 'Important Supporting Skills', items: importantSkills, badge: 'violet' as const },
            { label: 'Advanced Skills (Later Phases)', items: advancedSkills, badge: 'amber' as const },
            { label: 'Optional / Nice-to-Have Skills', items: optionalSkills, badge: 'neutral' as const },
          ].map((group) => (
            <div key={group.label} className="rounded-xl border border-borderc bg-elevated/50 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-primary mb-2.5">{group.label}</h3>
              {group.items.length === 0 ? (
                <p className="text-xs text-muted">Covered within essential/important skill progression.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {group.items.map((sk) => (
                    <Link key={sk.id} to={`/skills/${sk.id}`}>
                      <Badge variant={group.badge} className="hover:opacity-80 cursor-pointer">
                        {sk.skillName} →
                      </Badge>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* 4. Non-Technical Skills */}
      <Card>
        <h2 className="text-lg font-bold text-primary mb-3 flex items-center gap-2">
          <Users className="h-4 w-4 text-cyan-400" /> 4. Non-Technical Skills
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {guide.nonTechnicalSkills.map((nt) => (
            <div key={nt.skill} className="rounded-xl border border-borderc bg-elevated/55 p-3.5">
              <p className="text-sm font-semibold text-primary">{nt.skill}</p>
              <p className="text-xs text-secondary mt-1">{nt.detail}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* 6. Career Progression */}
      <Card>
        <h2 className="text-lg font-bold text-primary mb-3 flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-violet-400" /> 6. Career Progression Path
        </h2>
        <div className="grid gap-3 sm:grid-cols-5">
          {guide.careerProgression.map((st, i) => (
            <div key={st.stage} className="rounded-xl border border-borderc bg-elevated/55 p-3.5">
              <span className="text-[11px] font-bold text-cyan-400">STAGE {i + 1}</span>
              <p className="text-sm font-bold text-primary mt-0.5">{st.stage}</p>
              <p className="text-xs text-secondary mt-1">{st.focus}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* 7. Internship & 8. Portfolio Expectations */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold text-primary mb-2">7. Internship Expectations</h2>
          <p className="text-sm text-secondary leading-relaxed">{guide.internshipExpectations}</p>
        </Card>
        <Card>
          <h2 className="text-lg font-bold text-primary mb-2 flex items-center gap-2">
            <FolderGit2 className="h-4 w-4 text-emerald-400" /> 8. Portfolio Expectations
          </h2>
          <p className="text-sm text-secondary leading-relaxed">{guide.portfolioExpectations}</p>
        </Card>
      </div>

      {/* 9. Common Mistakes & 10. Career Opportunities */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold text-primary mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-400" /> 9. Common Beginner Mistakes
          </h2>
          <div className="space-y-3">
            {guide.commonMistakes.map((cm) => (
              <div key={cm.mistake} className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5">
                <p className="text-xs font-semibold text-primary">Mistake: {cm.mistake}</p>
                <p className="text-xs text-secondary mt-1">How to avoid: {cm.fix}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-primary mb-3 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-cyan-400" /> 10. Career Opportunities & Industries
          </h2>
          <ul className="space-y-2 text-sm text-secondary list-disc pl-5 mb-4">
            {guide.industriesAndCompanies.map((ind) => (
              <li key={ind}>{ind}</li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-1.5">
            {role.careerOpportunities.map((opp) => (
              <Badge key={opp} variant="cyan">
                {opp}
              </Badge>
            ))}
          </div>
        </Card>
      </div>

      {/* 11. Frequently Asked Questions */}
      <Card>
        <h2 className="text-lg font-bold text-primary mb-3 flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-violet-400" /> 11. Frequently Asked Questions
        </h2>
        <div className="space-y-3">
          {guide.faqs.map((f) => (
            <div key={f.q} className="rounded-xl border border-borderc bg-elevated/50 p-4">
              <p className="text-sm font-semibold text-primary">{f.q}</p>
              <p className="text-xs sm:text-sm text-secondary mt-1">{f.a}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
