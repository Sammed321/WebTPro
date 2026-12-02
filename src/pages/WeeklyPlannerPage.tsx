import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { CalendarDays, Clock, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import type { WeeklyPlannerData, WeeklyPlannerTask } from '../types';
import { Badge, Button, Card, Modal, PageLoader } from '../components/ui/Primitives';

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
  const [addOpen, setAddOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState<'All' | WeeklyPlannerTask['dayOfWeek']>('All');

  const [dayOfWeek, setDayOfWeek] = useState<WeeklyPlannerTask['dayOfWeek']>('Monday');
  const [title, setTitle] = useState('');
  const [skillName, setSkillName] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [taskType, setTaskType] = useState<WeeklyPlannerTask['taskType']>('study');

  useEffect(() => {
    api.planner
      .get()
      .then(setData)
      .catch(() => toast.error('Could not load weekly planner'))
      .finally(() => setLoading(false));
  }, []);

  const handleAutoGenerate = async (mode: 'rebalance' | 'fresh' = 'rebalance') => {
    setGenerating(true);
    try {
      const res = await api.planner.autoGenerate(mode);
      setData(res);
      toast.success(res.adaptationNotes?.[0] || 'Updated weekly study schedule!');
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
        taskType,
      });
      setData(res);
      setTitle('');
      setSkillName('');
      setAddOpen(false);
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
      toast.success(`Rescheduled to ${nextDay}`);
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

  if (loading || !data) return <PageLoader label="Loading your weekly planner..." />;

  const chartData = DAYS.map((d) => {
    const dTasks = data.tasks.filter((t) => t.dayOfWeek === d);
    return {
      day: d.slice(0, 3),
      planned: dTasks.reduce((s, t) => s + t.durationMinutes, 0),
      completed: dTasks.filter((t) => t.completed).reduce((s, t) => s + t.durationMinutes, 0),
    };
  });

  const visibleDays = selectedDay === 'All' ? DAYS : [selectedDay];
  const inputCls =
    'w-full rounded-xl border border-borderc bg-canvas px-3.5 py-2.5 text-sm text-primary focus:border-[#F9D83D] focus:outline-none';

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Badge variant="yellow">
            <CalendarDays className="h-3.5 w-3.5" /> Weekly Study Planner
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-primary">Weekly Planner</h1>
          <p className="text-sm text-secondary">
            Weekly Goal: <strong className="text-primary">{data.weeklyHoursTarget} hrs/week</strong> · Track daily
            sessions and reschedule unfinished tasks.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => handleAutoGenerate('rebalance')} disabled={generating}>
            <RefreshCw className={`h-4 w-4 ${generating ? 'animate-spin' : ''}`} />
            {generating ? 'Adapting...' : 'Rebalance Open Tasks'}
          </Button>
          <Button variant="ghost" onClick={() => handleAutoGenerate('fresh')} disabled={generating}>
            Reset Week
          </Button>
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" /> Add Task
          </Button>
        </div>
      </div>

      {data.adaptationNotes && data.adaptationNotes.length > 0 && (
        <Card className="bg-[#FFFBEA] dark:bg-elevated border-[#F9D83D]/50 p-4 text-xs text-primary">
          <strong>Adaptive Schedule Update:</strong> {data.adaptationNotes.join(' ')}
        </Card>
      )}

      {/* Consistency Chart & Progress */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">Weekly Progress</span>
            <p className="text-3xl font-extrabold text-primary">{data.summary.completionPercent}%</p>
            <p className="text-sm text-secondary">
              {data.summary.completedTasks} of {data.summary.totalTasks} tasks complete ({data.summary.completedHours}h /{' '}
              {data.summary.totalPlannedHours}h)
            </p>
          </div>
          <div className="h-2.5 rounded-full bg-canvas border border-borderc overflow-hidden">
            <div
              className="h-full rounded-full bg-[#F9D83D] transition-all duration-300"
              style={{ width: `${data.summary.completionPercent}%` }}
            />
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <h2 className="text-sm font-bold text-primary mb-3">Daily Planned vs Completed Minutes</h2>
          <div className="h-40 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(102,102,102,0.12)" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#666666' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#666666' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="planned" name="Planned (min)" fill="#EAEAEA" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completed" name="Completed (min)" fill="#F9D83D" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Day Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedDay('All')}
          className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
            selectedDay === 'All'
              ? 'bg-[#F9D83D] text-[#171717]'
              : 'bg-surface text-secondary border border-borderc hover:text-primary'
          }`}
        >
          All Days
        </button>
        {DAYS.map((d) => (
          <button
            key={d}
            onClick={() => setSelectedDay(d)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              selectedDay === d
                ? 'bg-[#F9D83D] text-[#171717]'
                : 'bg-surface text-secondary border border-borderc hover:text-primary'
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      {/* Spacious Schedule Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {visibleDays.map((day) => {
          const dayTasks = data.tasks.filter((t) => t.dayOfWeek === day);
          const totalMins = dayTasks.reduce((s, t) => s + t.durationMinutes, 0);

          return (
            <Card key={day} className="space-y-4">
              <div className="flex items-center justify-between border-b border-borderc pb-3">
                <h3 className="text-base font-bold text-primary">{day}</h3>
                <span className="text-xs text-muted inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> {totalMins} mins
                </span>
              </div>

              {dayTasks.length === 0 ? (
                <p className="text-xs text-muted py-4 text-center">Flexible rest or catch-up day.</p>
              ) : (
                <div className="space-y-3">
                  {dayTasks.map((task) => (
                    <div
                      key={task.id}
                      className={`rounded-2xl border p-3.5 space-y-2.5 ${
                        task.completed ? 'border-[#16A34A]/35 bg-[#16A34A]/10' : 'border-borderc bg-canvas/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <label className="flex items-start gap-3 cursor-pointer flex-1">
                          <input
                            type="checkbox"
                            checked={task.completed}
                            onChange={() => handleToggle(task)}
                            className="mt-0.5 h-4 w-4 rounded accent-[#171717] shrink-0"
                          />
                          <div>
                            <p
                              className={`text-sm font-semibold ${
                                task.completed ? 'line-through text-secondary' : 'text-primary'
                              }`}
                            >
                              {task.title}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                              <Badge variant="neutral">{task.durationMinutes} min</Badge>
                              <Badge variant="violet">{task.taskType}</Badge>
                              {task.status === 'rescheduled' && <Badge variant="amber">Rescheduled</Badge>}
                              {task.status === 'missed' && <Badge variant="rose">Missed</Badge>}
                            </div>
                            {task.rescheduleNote && (
                              <p className="text-[11px] text-muted mt-1">{task.rescheduleNote}</p>
                            )}
                          </div>
                        </label>

                        <button
                          onClick={() => handleDelete(task.id)}
                          aria-label="Delete task"
                          className="text-muted hover:text-rose-500 p-1"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {!task.completed && (
                        <div className="flex items-center justify-between pt-2 border-t border-borderc/60 text-xs">
                          <span className="text-muted">Move to:</span>
                          <select
                            aria-label={`Reschedule ${task.title}`}
                            value={task.dayOfWeek}
                            onChange={(e) =>
                              handleReschedule(task, e.target.value as WeeklyPlannerTask['dayOfWeek'])
                            }
                            className="rounded-lg border border-borderc bg-surface px-2.5 py-1 text-xs font-medium text-primary"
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
            </Card>
          );
        })}
      </div>

      {/* Add Task Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Learning Task"
        subtitle="Schedule a focused study, practice, or project session"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleAddTask} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-secondary mb-1.5">Day</label>
              <select
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(e.target.value as WeeklyPlannerTask['dayOfWeek'])}
                className={inputCls}
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-secondary mb-1.5">Duration (minutes)</label>
              <input
                type="number"
                min={10}
                max={300}
                step={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-secondary mb-1.5">Task Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Practice JavaScript Array Methods"
              className={inputCls}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-secondary mb-1.5">Skill Tag (optional)</label>
              <input
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                placeholder="e.g. JavaScript"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-secondary mb-1.5">Session Type</label>
              <select
                value={taskType}
                onChange={(e) => setTaskType(e.target.value as WeeklyPlannerTask['taskType'])}
                className={inputCls}
              >
                <option value="study">Study</option>
                <option value="practice">Practice</option>
                <option value="project">Project</option>
                <option value="review">Review</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add to Schedule</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
