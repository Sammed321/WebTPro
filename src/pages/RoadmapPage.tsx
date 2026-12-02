import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  FolderGit2,
  Lock,
  Map,
  Play,
  Sparkles,
} from 'lucide-react';
import { api } from '../lib/api';
import type { PersonalizedRoadmap, RoadmapMilestone } from '../types';
import { Badge, Button, Card, Modal, PageLoader } from '../components/ui/Primitives';

export function RoadmapPage() {
  const [roadmap, setRoadmap] = useState<PersonalizedRoadmap | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [learningMilestone, setLearningMilestone] = useState<RoadmapMilestone | null>(null);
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

  const syncModalMilestone = (nextRoadmap: PersonalizedRoadmap) => {
    setRoadmap(nextRoadmap);
    if (learningMilestone) {
      const updated = nextRoadmap.milestones.find((m) => m.id === learningMilestone.id);
      if (updated) setLearningMilestone(updated);
    }
  };

  const handleHoursCommit = async (nextHours: number) => {
    try {
      const res = await api.roadmap.updateHours(nextHours, roadmap?.roleId);
      syncModalMilestone(res.roadmap);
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
      syncModalMilestone(res.roadmap);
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
      syncModalMilestone(res.roadmap);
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

  if (loading || !roadmap) return <PageLoader label="Generating educational 5-phase roadmap..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <Badge variant="violet">Educational 5-Phase Roadmap</Badge>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-primary">My Learning Roadmap</h1>
          <p className="text-sm text-secondary mt-1">
            Tailored for <span className="font-semibold text-primary">{roadmap.roleName}</span> — click{' '}
            <strong>Start Learning</strong> on any unlocked phase for guided lessons, study order, and mini-projects.
          </p>
        </div>

        <Link to="/assessment">
          <Button variant="outline" size="sm">
            <Sparkles className="h-4 w-4" /> Update Skill Assessment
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

      {/* Interactive Educational Timeline */}
      <div className="relative space-y-4 pl-6 sm:pl-8 before:absolute before:left-2.5 sm:before:left-3.5 before:top-4 before:bottom-4 before:w-0.5 before:bg-gradient-to-b before:from-violet-500 before:via-indigo-500 before:to-cyan-500/30">
        {roadmap.milestones.map((m) => {
          const isExpanded = expandedId === m.id;
          const isCompleted = m.status === 'completed';
          const isInProgress = m.status === 'in_progress';

          return (
            <div key={m.id} className="relative">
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
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="cursor-pointer flex-1" onClick={() => setExpandedId(isExpanded ? null : m.id)}>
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
                    {m.unlocked && (
                      <Button size="sm" onClick={() => setLearningMilestone(m)}>
                        <Play className="h-3.5 w-3.5" /> Start Learning
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : m.id)}
                      className="rounded-lg border border-borderc p-2 text-secondary hover:text-primary"
                      aria-label="Toggle milestone details"
                    >
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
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

                    {/* 1. What you will learn / 2. Why / 3. Prerequisites */}
                    <div className="grid gap-3 md:grid-cols-3 text-xs">
                      <div className="rounded-xl bg-elevated/60 p-3.5 border border-borderc">
                        <span className="font-bold text-cyan-400 block mb-1">What You Will Learn</span>
                        <p className="text-secondary">{m.whatYouWillLearn}</p>
                      </div>
                      <div className="rounded-xl bg-elevated/60 p-3.5 border border-borderc">
                        <span className="font-bold text-violet-400 block mb-1">Why You Need It</span>
                        <p className="text-secondary">{m.whyYouNeedToLearnIt}</p>
                      </div>
                      <div className="rounded-xl bg-elevated/60 p-3.5 border border-borderc">
                        <span className="font-bold text-emerald-400 block mb-1">Before Starting</span>
                        <p className="text-secondary">{m.prerequisites.join(' ')}</p>
                      </div>
                    </div>

                    {/* Skills Covered (clickable into Skill Library!) */}
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                        Skills & Lessons Included (click any skill to study)
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {m.skillsCovered.map((sk) =>
                          sk.resourceUrl.startsWith('/') || m.sequence > 3 ? (
                            <Badge key={sk.id} variant="neutral">
                              {sk.skillName} · {sk.status}
                            </Badge>
                          ) : (
                            <Link key={sk.id} to={`/skills/${sk.id}`}>
                              <Badge
                                variant={
                                  sk.status === 'Proficient'
                                    ? 'emerald'
                                    : sk.status === 'Familiar'
                                      ? 'cyan'
                                      : sk.status === 'Currently Learning'
                                        ? 'amber'
                                        : 'neutral'
                                }
                                className="cursor-pointer hover:opacity-80"
                              >
                                {sk.skillName} · {sk.status} →
                              </Badge>
                            </Link>
                          )
                        )}
                      </div>
                    </div>

                    {/* 4. Topics, 5. Study Sequence, 8. Exercises, 9. Mini-Project, 10. Completion Criteria */}
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="rounded-xl bg-elevated/60 p-4 border border-borderc">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-primary mb-2">
                          Recommended Study Sequence
                        </h4>
                        <ol className="space-y-1.5 text-xs text-secondary list-decimal pl-4">
                          {m.recommendedStudySequence.map((step) => (
                            <li key={step}>{step}</li>
                          ))}
                        </ol>
                      </div>

                      <div className="rounded-xl bg-elevated/60 p-4 border border-borderc">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-primary mb-2">
                          Practical Exercises & Mini-Project
                        </h4>
                        <ul className="space-y-1.5 text-xs text-secondary list-disc pl-4 mb-2.5">
                          {m.practicalExercises.map((ex) => (
                            <li key={ex}>{ex}</li>
                          ))}
                        </ul>
                        <div className="rounded-lg bg-surface border border-borderc p-2.5 text-xs">
                          <span className="font-bold text-cyan-400">Mini-Project: </span>
                          <span className="text-primary">{m.miniProject}</span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl bg-elevated/45 p-4 border border-borderc">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-primary mb-2">
                        Completion Criteria
                      </h4>
                      <ul className="grid gap-1.5 sm:grid-cols-2 text-xs text-secondary list-disc pl-4">
                        {m.completionCriteria.map((cc) => (
                          <li key={cc}>{cc}</li>
                        ))}
                      </ul>
                    </div>

                    {/* Completion Checklist */}
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                        Milestone Checklist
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

                    {/* Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-borderc">
                      <div className="flex flex-wrap items-center gap-3">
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

      {/* Interactive "Start Learning" Milestone Workspace Modal */}
      <Modal
        open={Boolean(learningMilestone)}
        onClose={() => setLearningMilestone(null)}
        title={learningMilestone ? `${learningMilestone.phase}: ${learningMilestone.title}` : ''}
        subtitle={learningMilestone ? `Estimated study time: ${learningMilestone.duration}` : ''}
        maxWidth="max-w-3xl"
      >
        {learningMilestone && (
          <div className="space-y-5">
            <div className="rounded-xl border border-violet-500/35 bg-violet-500/10 p-4 space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-violet-400">Objective</span>
              <p className="text-sm text-primary font-medium">{learningMilestone.whatYouWillLearn}</p>
              <p className="text-xs text-secondary">{learningMilestone.whyYouNeedToLearnIt}</p>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-primary mb-2 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-cyan-400" /> Interactive Skill Lessons in This Phase
              </h4>
              <div className="grid gap-2 sm:grid-cols-2">
                {learningMilestone.skillsCovered.map((sk) =>
                  learningMilestone.sequence <= 3 ? (
                    <Link
                      key={sk.id}
                      to={`/skills/${sk.id}`}
                      onClick={() => setLearningMilestone(null)}
                      className="flex items-center justify-between rounded-xl border border-borderc bg-elevated/60 px-3.5 py-2.5 text-xs hover:border-violet-500/45 transition"
                    >
                      <span className="font-semibold text-primary">{sk.skillName}</span>
                      <span className="text-cyan-400 font-medium">Open Lesson & Quiz →</span>
                    </Link>
                  ) : (
                    <Link
                      key={sk.id}
                      to={sk.resourceUrl}
                      onClick={() => setLearningMilestone(null)}
                      className="flex items-center justify-between rounded-xl border border-borderc bg-elevated/60 px-3.5 py-2.5 text-xs hover:border-violet-500/45 transition"
                    >
                      <span className="font-semibold text-primary">{sk.skillName}</span>
                      <span className="text-cyan-400 font-medium">Open Workspace →</span>
                    </Link>
                  )
                )}
              </div>
            </div>

            <div className="rounded-xl border border-borderc bg-elevated/50 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-primary mb-2">Topics Covered</h4>
              <ul className="space-y-1.5 text-xs text-secondary list-disc pl-4">
                {learningMilestone.topicsCovered.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-1 flex items-center gap-1.5">
                <FolderGit2 className="h-3.5 w-3.5" /> Mini-Project Challenge
              </h4>
              <p className="text-sm font-medium text-primary">{learningMilestone.miniProject}</p>
            </div>

            <div className="flex flex-wrap justify-between items-center gap-2 pt-3 border-t border-borderc">
              <Link to="/planner" onClick={() => setLearningMilestone(null)}>
                <Button variant="outline" size="sm">
                  Schedule in Weekly Planner
                </Button>
              </Link>
              <Button
                size="sm"
                onClick={() => {
                  if (learningMilestone.primarySkillId) {
                    setLearningMilestone(null);
                  } else {
                    handleSetStatus(learningMilestone, 'in_progress');
                    setLearningMilestone(null);
                  }
                }}
              >
                {learningMilestone.status === 'pending' ? 'Mark Phase In Progress' : 'Got It, Continue'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
