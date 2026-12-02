import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CalendarDays, CheckCircle2, Clock, Plus, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import type { WeeklyPlannerData, WeeklyPlannerTask } from '../types';
import { Badge, Button, Card, PageLoader } from '../components/ui/Primitives';

const DAYS: WeeklyPlannerTask['dayOfWeek'][] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export function WeeklyPlannerPage() {
  const [data, setData] = useState<WeeklyPlannerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  // Add Task Form
  const [dayOfWeek, setDayOfWeek] = useState<WeeklyPlannerTask['dayOfWeek']>('Monday');
  const [title, setTitle] = useState('');
  const [skillName, setSkillName] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [deadline, setDeadline] = useState('');
  const [taskType, setTaskType] = useState<WeeklyPlannerTask['taskType']>('study');

  useEffect(() => {
    api.planner
      .get()
      .then(setData)
      .catch(() => toast.error('Could not load weekly planner'))
      .finally(() => setLoading(false));
  }, []);

  const handleAutoGenerate = async () => {
    setGenerating(true);
    try {
      const res = await api.planner.autoGenerate();
      setData(res);
      toast.success('Generated a balanced 7-day study schedule from your skill gaps!');
    } catch {
      toast.error('Failed to auto-generate schedule');
    } finally {
      setGenerating(false);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      const res = await api.planner.createTask({
        dayOfWeek,
        title: title.trim(),
        skillName: skillName.trim(),
        durationMinutes,
        deadline,
        taskType,
      });
      setData(res);
      setTitle('');
      setSkillName('');
      setDeadline('');
      toast.success(`Added task to ${dayOfWeek}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not create task');
    }
  };

  const handleToggle = async (task: WeeklyPlannerTask) => {
    try {
      const res = await api.planner.updateTask(task.id, { completed: !task.completed });
      setData(res);
    } catch {
      toast.error('Failed to update task');
    }
  };

  const handleReschedule = async (task: WeeklyPlannerTask, nextDay: WeeklyPlannerTask['dayOfWeek']) => {
    try {
      const res = await api.planner.updateTask(task.id, { dayOfWeek: nextDay });
      setData(res);
      toast.success(`Rescheduled "${task.title}" to ${nextDay}`);
    } catch {
      toast.error('Failed to reschedule task');
    }
  };

  const handleDelete = async (taskId: string) => {
    try {
      const res = await api.planner.deleteTask(taskId);
      setData(res);
      toast.success('Removed task');
    } catch {
      toast.error('Failed to delete task');
    }
  };

  if (loading || !data) return <PageLoader label="Loading your weekly study planner..." />;

  const inputCls =
    'rounded-xl border border-borderc bg-elevated/70 px-3 py-2 text-sm text-primary placeholder:text-muted focus:border-violet-500 focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Badge variant="violet">
            <CalendarDays className="h-3.5 w-3.5" /> Weekly Study Planner
          </Badge>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-primary">Weekly Learning Schedule</h1>
          <p className="text-sm text-secondary mt-1">
            Target pace: <strong className="text-primary">{data.weeklyHoursTarget} hrs/week</strong> · Check off tasks
            or reschedule unfinished sessions cleanly.
          </p>
        </div>

        <Button onClick={handleAutoGenerate} disabled={generating}>
          <RefreshCw className={`h-4 w-4 ${generating ? 'animate-spin' : ''}`} />
          {generating ? 'Generating...' : 'Auto-Suggest Balanced Week'}
        </Button>
      </div>

      {/* Weekly Progress */}
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold text-primary">
            Weekly Completion: {data.summary.completedTasks} / {data.summary.totalTasks} tasks (
            {data.summary.completedHours}h / {data.summary.totalPlannedHours}h planned)
          </span>
          <Badge variant="cyan">{data.summary.completionPercent}% Done</Badge>
        </div>
        <div className="h-2.5 rounded-full bg-elevated overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 transition-all duration-300"
            style={{ width: `${data.summary.completionPercent}%` }}
          />
        </div>
      </Card>

      {/* Add Learning Task */}
      <Card>
        <h2 className="text-sm font-bold text-primary mb-3 flex items-center gap-2">
          <Plus className="h-4 w-4 text-cyan-400" /> Add Custom Learning Task
        </h2>
        <form onSubmit={handleAddTask} className="grid gap-3 md:grid-cols-12">
          <select
            value={dayOfWeek}
            onChange={(e) => setDayOfWeek(e.target.value as WeeklyPlannerTask['dayOfWeek'])}
            className={`${inputCls} md:col-span-2`}
          >
            {DAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task (e.g. Build HTML contact form)"
            className={`${inputCls} md:col-span-4`}
          />

          <input
            value={skillName}
            onChange={(e) => setSkillName(e.target.value)}
            placeholder="Skill tag (optional)"
            className={`${inputCls} md:col-span-2`}
          />

          <input
            type="number"
            min={10}
            max={300}
            step={5}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value))}
            className={`${inputCls} md:col-span-1`}
            title="Minutes"
          />

          <select
            value={taskType}
            onChange={(e) => setTaskType(e.target.value as WeeklyPlannerTask['taskType'])}
            className={`${inputCls} md:col-span-1`}
          >
            <option value="study">Study</option>
            <option value="practice">Practice</option>
            <option value="project">Project</option>
            <option value="review">Review</option>
          </select>

          <Button type="submit" size="sm" className="md:col-span-2">
            Add Task
          </Button>
        </form>
      </Card>

      {/* Monday–Sunday Schedule */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {DAYS.map((day) => {
          const dayTasks = data.tasks.filter((t) => t.dayOfWeek === day);
          const totalMins = dayTasks.reduce((s, t) => s + t.durationMinutes, 0);

          return (
            <Card key={day} className="flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between border-b border-borderc pb-2.5 mb-3">
                  <h3 className="text-base font-bold text-primary">{day}</h3>
                  <span className="text-xs text-muted inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {totalMins} mins
                  </span>
                </div>

                {dayTasks.length === 0 ? (
                  <p className="text-xs text-muted py-4 text-center">Rest / flexible catch-up day.</p>
                ) : (
                  <div className="space-y-2.5">
                    {dayTasks.map((task) => (
                      <div
                        key={task.id}
                        className={`rounded-xl border p-3 transition space-y-2 ${
                          task.completed
                            ? 'border-emerald-500/35 bg-emerald-500/10'
                            : 'border-borderc bg-elevated/55'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <label className="flex items-start gap-2.5 cursor-pointer flex-1">
                            <input
                              type="checkbox"
                              checked={task.completed}
                              onChange={() => handleToggle(task)}
                              className="mt-0.5 h-4 w-4 rounded accent-violet-500 shrink-0"
                            />
                            <div>
                              <p
                                className={`text-sm font-medium ${
                                  task.completed ? 'line-through text-secondary' : 'text-primary'
                                }`}
                              >
                                {task.title}
                              </p>
                              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                <Badge variant="neutral">{task.durationMinutes} min</Badge>
                                <Badge variant="cyan">{task.taskType}</Badge>
                                {task.skillName && (
                                  <span className="text-[11px] text-violet-400">{task.skillName}</span>
                                )}
                              </div>
                            </div>
                          </label>

                          <button
                            onClick={() => handleDelete(task.id)}
                            aria-label="Delete task"
                            className="text-muted hover:text-rose-400 p-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {!task.completed && (
                          <div className="flex items-center justify-between pt-1.5 border-t border-borderc/60 text-[11px]">
                            <span className="text-muted">Reschedule:</span>
                            <select
                              aria-label={`Reschedule ${task.title}`}
                              value={task.dayOfWeek}
                              onChange={(e) =>
                                handleReschedule(task, e.target.value as WeeklyPlannerTask['dayOfWeek'])
                              }
                              className="rounded-lg border border-borderc bg-surface px-2 py-0.5 text-xs text-primary"
                            >
                              {DAYS.map((d) => (
                                <option key={d} value={d}>
                                  {d}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="flex items-center gap-3 text-xs text-secondary">
        <Sparkles className="h-4 w-4 text-cyan-400 shrink-0" />
        <span>
          Tip: If college exams interrupt your week, use the <strong>Reschedule</strong> dropdown on any incomplete task
          or click <strong>Auto-Suggest Balanced Week</strong> to regenerate around your current top skill gaps.
        </span>
        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 ml-auto" />
      </Card>
    </div>
  );
}
