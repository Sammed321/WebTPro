import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Lock,
  Map,
  Sparkles,
} from 'lucide-react';
import { api } from '../lib/api';
import type { PersonalizedRoadmap, RoadmapMilestone } from '../types';
import { Badge, Button, Card, PageLoader } from '../components/ui/Primitives';

export function RoadmapPage() {
  const [roadmap, setRoadmap] = useState<PersonalizedRoadmap | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [weeklyHours, setWeeklyHours] = useState(10);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    api.roadmap
      .get()
      .then((res) => {
        setRoadmap(res.roadmap);
        setWeeklyHours(res.roadmap.weeklyHours);
        const firstActive = res.roadmap.milestones.find((m) => m.status !== 'completed') || res.roadmap.milestones[0];
        if (firstActive) setExpandedId(firstActive.id);
      })
      .catch(() => toast.error('Failed to load personalized roadmap'))
      .finally(() => setLoading(false));
  }, []);

  const handleHoursCommit = async (nextHours: number) => {
    try {
      const res = await api.roadmap.updateHours(nextHours, roadmap?.roleId);
      setRoadmap(res.roadmap);
      toast.success(`Roadmap schedule adapted to ${nextHours} hrs/week`);
    } catch {
      toast.error('Could not update weekly study hours');
    }
  };

  const handleToggleChecklist = async (milestone: RoadmapMilestone, itemId: string) => {
    if (!milestone.unlocked) {
      toast.info(milestone.lockReason || 'Complete earlier phase items to unlock.');
      return;
    }
    const nextChecklist = milestone.checklist.map((c) => (c.id === itemId ? { ...c, done: !c.done } : c));
    setUpdatingId(milestone.id);
    try {
      const res = await api.roadmap.updateMilestone(milestone.id, { checklist: nextChecklist });
      setRoadmap(res.roadmap);
    } catch {
      toast.error('Failed to save checklist item');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSetStatus = async (milestone: RoadmapMilestone, nextStatus: 'pending' | 'in_progress' | 'completed') => {
    if (!milestone.unlocked && nextStatus !== 'pending') {
      toast.info(milestone.lockReason || 'Complete earlier phase first.');
      return;
    }
    setUpdatingId(milestone.id);
    try {
      const res = await api.roadmap.updateMilestone(milestone.id, { status: nextStatus });
      setRoadmap(res.roadmap);
      toast.success(
        nextStatus === 'completed'
          ? `Completed ${milestone.phase}!`
          : `Updated ${milestone.phase} to ${nextStatus.replace('_', ' ')}`
      );
    } catch {
      toast.error('Failed to update milestone status');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading || !roadmap) return <PageLoader label="Generating adaptive 5-phase roadmap..." />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <Badge variant="violet">Dynamic 5-Phase Plan</Badge>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-primary">
            Personalized Learning Roadmap
          </h1>
          <p className="text-sm text-secondary mt-1">
            Tailored for <span className="font-semibold text-primary">{roadmap.roleName}</span> based on your current
            skill gaps and weekly study pace.
          </p>
        </div>

        <Link to="/assessment">
          <Button variant="outline" size="sm">
            <Sparkles className="h-4 w-4" /> Recalculate via Skill Assessment
          </Button>
        </Link>
      </div>

      {/* Overview Stats & Weekly Hours Tuner */}
      <Card className="grid gap-6 lg:grid-cols-12 items-center">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-primary flex items-center gap-2">
              <Map className="h-4 w-4 text-violet-400" /> Overall Roadmap Completion
            </span>
            <span className="font-bold text-cyan-400">
              {roadmap.completionPercentage}% ({roadmap.completedMilestones}/{roadmap.totalMilestones} phases)
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-elevated overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 transition-all duration-500"
              style={{ width: `${roadmap.completionPercentage}%` }}
            />
          </div>
          <div className="flex flex-wrap gap-5 text-xs text-secondary pt-1">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-violet-400" /> ~{roadmap.remainingHours} hrs remaining
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-cyan-400" /> Est. completion:{' '}
              <strong className="text-primary">{roadmap.estimatedCompletionDate}</strong> ({roadmap.estimatedWeeksRemaining}{' '}
              wks)
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-borderc bg-elevated/60 p-4">
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="weeklyHoursSlider" className="text-xs font-semibold text-primary">
              Available Weekly Learning Hours
            </label>
            <Badge variant="cyan">{weeklyHours} hrs/week</Badge>
          </div>
          <input
            id="weeklyHoursSlider"
            type="range"
            min={3}
            max={40}
            value={weeklyHours}
            onChange={(e) => setWeeklyHours(Number(e.target.value))}
            onMouseUp={() => handleHoursCommit(weeklyHours)}
            onTouchEnd={() => handleHoursCommit(weeklyHours)}
            className="w-full accent-violet-500 cursor-pointer"
          />
          <div className="flex items-center justify-between text-[11px] text-muted mt-1">
            <span>3 hrs (Light)</span>
            <button
              type="button"
              onClick={() => handleHoursCommit(weeklyHours)}
              className="text-violet-400 hover:underline font-medium"
            >
              Apply Pace
            </button>
            <span>40 hrs (Intensive)</span>
          </div>
        </div>
      </Card>

      {/* Interactive Timeline */}
      <div className="relative space-y-4 pl-6 sm:pl-8 before:absolute before:left-2.5 sm:before:left-3.5 before:top-4 before:bottom-4 before:w-0.5 before:bg-gradient-to-b before:from-violet-500 before:via-indigo-500 before:to-cyan-500/30">
        {roadmap.milestones.map((m) => {
          const isExpanded = expandedId === m.id;
          const isCompleted = m.status === 'completed';
          const isInProgress = m.status === 'in_progress';

          return (
            <div key={m.id} className="relative">
              {/* Timeline Node */}
              <div
                className={`absolute -left-6 sm:-left-8 top-6 flex h-5 w-5 sm:h-7 sm:w-7 items-center justify-center rounded-full border-2 ${
                  isCompleted
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-400'
                    : isInProgress
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-400'
                      : m.unlocked
                        ? 'border-violet-400 bg-surface text-violet-400'
                        : 'border-borderc bg-elevated text-muted'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : !m.unlocked ? (
                  <Lock className="h-3 w-3" />
                ) : (
                  <span className="text-[11px] font-bold">{m.sequence}</span>
                )}
              </div>

              <Card className={`transition ${!m.unlocked ? 'opacity-75' : ''}`}>
                <div
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                  onClick={() => setExpandedId(isExpanded ? null : m.id)}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-violet-400">{m.phase}</span>
                      <Badge variant={isCompleted ? 'emerald' : isInProgress ? 'cyan' : 'neutral'}>
                        {isCompleted ? 'Completed' : isInProgress ? 'In Progress' : m.unlocked ? 'Unlocked' : 'Locked'}
                      </Badge>
                      <span className="text-xs text-muted">Est. {m.duration}</span>
                    </div>
                    <h2 className="text-lg font-bold text-primary mt-1">{m.title}</h2>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-secondary">
                      {m.checklist.filter((c) => c.done).length}/{m.checklist.length} tasks
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 text-secondary" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-secondary" />
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 pt-4 border-t border-borderc space-y-5">
                    {!m.unlocked && m.lockReason && (
                      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300 flex items-center gap-2">
                        <Lock className="h-4 w-4 shrink-0" />
                        <span>{m.lockReason}</span>
                      </div>
                    )}

                    <p className="text-sm text-secondary leading-relaxed">{m.description}</p>

                    {/* Skills / Topics Covered */}
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                        Skills & Topics Covered
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {m.skillsCovered.map((sk) => (
                          <Badge
                            key={sk.id}
                            variant={
                              sk.status === 'Proficient'
                                ? 'emerald'
                                : sk.status === 'Familiar'
                                  ? 'cyan'
                                  : sk.status === 'Currently Learning'
                                    ? 'amber'
                                    : 'neutral'
                            }
                          >
                            {sk.skillName} · {sk.status}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="rounded-xl bg-elevated/60 p-4 border border-borderc">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-primary mb-2">
                          Learning Objectives
                        </h4>
                        <ul className="space-y-1.5 text-xs text-secondary list-disc pl-4">
                          {m.objectives.map((obj) => (
                            <li key={obj}>{obj}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-xl bg-elevated/60 p-4 border border-borderc">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-primary mb-2">
                          Practical Assignments
                        </h4>
                        <ul className="space-y-1.5 text-xs text-secondary list-disc pl-4">
                          {m.assignments.map((asg) => (
                            <li key={asg}>{asg}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Completion Checklist */}
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                        Completion Checklist
                      </h4>
                      <div className="space-y-2">
                        {m.checklist.map((chk) => (
                          <label
                            key={chk.id}
                            className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm cursor-pointer transition ${
                              chk.done
                                ? 'border-emerald-500/35 bg-emerald-500/10 text-primary'
                                : 'border-borderc bg-elevated/40 text-secondary hover:border-violet-500/40'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={chk.done}
                              disabled={!m.unlocked || updatingId === m.id}
                              onChange={() => handleToggleChecklist(m, chk.id)}
                              className="h-4 w-4 rounded accent-violet-500"
                            />
                            <span className={chk.done ? 'line-through opacity-80' : ''}>{chk.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Resources + Status Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-borderc">
                      <div className="flex flex-wrap items-center gap-2">
                        {m.resources.map((res) =>
                          res.url.startsWith('/') ? (
                            <Link
                              key={res.label}
                              to={res.url}
                              className="text-xs font-medium text-cyan-400 hover:underline"
                            >
                              {res.label} →
                            </Link>
                          ) : (
                            <a
                              key={res.label}
                              href={res.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:underline"
                            >
                              {res.label} <ExternalLink className="h-3 w-3" />
                            </a>
                          )
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {m.status !== 'completed' ? (
                          <Button
                            size="sm"
                            disabled={!m.unlocked || updatingId === m.id}
                            onClick={() => handleSetStatus(m, 'completed')}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Mark Phase Complete
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={updatingId === m.id}
                            onClick={() => handleSetStatus(m, 'in_progress')}
                          >
                            Reopen Phase
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          );
        })}
      </div>
    </div>
  );
}
