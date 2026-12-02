import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Award, CheckCircle2, Flame, Shield, Sparkles, Trophy, Zap } from 'lucide-react';
import { api } from '../lib/api';
import type { EngagementSummary } from '../types';
import { Badge, Button, Card, PageLoader } from '../components/ui/Primitives';

const COMMON_TIMEZONES = ['UTC', 'Asia/Kolkata', 'America/New_York', 'America/Los_Angeles', 'Europe/London'];

export function GrowthPage() {
  const [data, setData] = useState<EngagementSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [completingId, setCompletingId] = useState<string | null>(null);

  const load = () => {
    api.engagement
      .summary()
      .then(setData)
      .catch(() => toast.error('Could not load streak & XP summary'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCompleteMission = async (id: string) => {
    setCompletingId(id);
    try {
      const res = await api.engagement.completeMission(id);
      toast.success(res.alreadyCompleted ? 'Mission already credited.' : `Mission complete! +${res.xpAwarded} XP`);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to complete mission');
    } finally {
      setCompletingId(null);
    }
  };

  const handleTimezoneChange = async (tz: string) => {
    try {
      await api.engagement.setTimezone(tz);
      toast.success(`Streak timezone updated to ${tz}`);
      load();
    } catch {
      toast.error('Invalid timezone');
    }
  };

  if (loading || !data) return <PageLoader label="Loading streaks, XP & daily missions..." />;

  const { streak, levelInfo, missions, xpHistory, achievements } = data;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <Badge variant="yellow">Streaks, XP & Daily Missions</Badge>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-primary">My Daily Growth</h1>
          <p className="text-sm text-secondary mt-1">
            Meaningful study activity builds streaks, verified XP, and badges — passive logins never inflate your score.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-muted">Timezone:</span>
          <select
            aria-label="Select streak timezone"
            value={streak.timezone}
            onChange={(e) => handleTimezoneChange(e.target.value)}
            className="rounded-xl border border-borderc bg-surface px-3 py-1.5 font-semibold text-primary"
          >
            {COMMON_TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>{tz}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Top KPI Row */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-muted">
            <span>Current Streak</span>
            <Flame className="h-4 w-4 text-[#F9D83D]" />
          </div>
          <p className="text-3xl font-extrabold text-primary">{streak.currentStreak} days</p>
          <p className="text-xs text-secondary">Longest: {streak.longestStreak} days</p>
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-muted">
            <span>Level & Total XP</span>
            <Zap className="h-4 w-4 text-[#7766D8]" />
          </div>
          <p className="text-3xl font-extrabold text-primary">{levelInfo.xpTotal} XP</p>
          <p className="text-xs text-secondary">
            Level {levelInfo.level} · {levelInfo.title}
          </p>
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-muted">
            <span>Weekly Consistency</span>
            <Sparkles className="h-4 w-4 text-[#39B8A5]" />
          </div>
          <p className="text-3xl font-extrabold text-primary">{streak.weeklyConsistency.consistencyPercent}%</p>
          <p className="text-xs text-secondary">
            {streak.weeklyConsistency.activeDays}/7 days · {streak.weeklyConsistency.totalMeaningfulMinutes} mins
          </p>
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-muted">
            <span>Streak Protection</span>
            <Shield className="h-4 w-4 text-[#16A34A]" />
          </div>
          <p className="text-3xl font-extrabold text-primary">{streak.streakFreezesRemaining}</p>
          <p className="text-xs text-secondary">Freeze tokens + 1-day recovery grace</p>
        </Card>
      </div>

      {/* Level Progress Bar */}
      <Card className="p-5 space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-primary">
            Level {levelInfo.level}: {levelInfo.title}
          </span>
          <span className="text-muted">
            {levelInfo.nextLevelXp ? `${levelInfo.xpTotal} / ${levelInfo.nextLevelXp} XP` : 'Max Tier Reached'}
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-canvas border border-borderc overflow-hidden">
          <div className="h-full rounded-full bg-[#F9D83D] transition-all" style={{ width: `${levelInfo.progressToNextPercent}%` }} />
        </div>
      </Card>

      {/* Today's 3 Personalized Missions */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold text-primary">Today’s 3 Daily Missions</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {missions.map((m) => (
            <Card key={m.id} className="flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="violet">{m.missionType}</Badge>
                  <Badge variant="yellow">+{m.xpReward} XP</Badge>
                </div>
                <h3 className="text-base font-bold text-primary">{m.title}</h3>
                <p className="text-xs text-secondary">{m.objective}</p>
                <p className="text-[11px] text-muted">
                  ~{m.durationMinutes} min · {m.difficulty}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-borderc">
                <Link to={m.targetPath} className="text-xs font-bold text-[#7766D8] hover:underline">
                  Open Activity →
                </Link>
                <Button
                  size="sm"
                  variant={m.completed ? 'outline' : 'primary'}
                  disabled={m.completed || completingId === m.id}
                  onClick={() => handleCompleteMission(m.id)}
                >
                  {m.completed ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> Done
                    </>
                  ) : (
                    'Mark Complete'
                  )}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 30-Day Activity Calendar & Milestones */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-primary">30-Day Learning Calendar</h2>
            <p className="text-xs text-secondary">Gold = Active learning · Teal = Streak freeze / recovery preserved</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {streak.streakMilestones.map((ms) => (
              <Badge key={ms.days} variant={ms.reached ? 'emerald' : 'neutral'}>
                {ms.days}d Milestone
              </Badge>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-10 sm:grid-cols-15 gap-2">
          {streak.calendar.map((day) => (
            <div
              key={day.date}
              title={`${day.date}: ${day.meaningfulMinutes} meaningful mins`}
              className={`h-8 rounded-lg border flex items-center justify-center text-[10px] font-bold ${
                day.freezeUsed || day.recoveryUsed
                  ? 'bg-[#39B8A5]/25 border-[#39B8A5] text-primary'
                  : day.active
                    ? 'bg-[#F9D83D] border-[#F9D83D] text-[#171717]'
                    : 'bg-canvas border-borderc text-muted'
              }`}
            >
              {day.date.slice(8)}
            </div>
          ))}
        </div>
      </Card>

      {/* Achievements & XP Ledger */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <h2 className="text-lg font-extrabold text-primary flex items-center gap-2">
            <Trophy className="h-4 w-4 text-[#F9D83D]" /> Earned Badges ({achievements.length})
          </h2>
          {achievements.length === 0 ? (
            <p className="text-xs text-secondary">Complete your first quiz, coding problem, or project to earn badges.</p>
          ) : (
            <div className="space-y-2.5">
              {achievements.map((b) => (
                <div key={b.badge_key} className="rounded-xl border border-borderc bg-canvas p-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-primary flex items-center gap-1.5">
                      <Award className="h-4 w-4 text-[#7766D8]" /> {b.title}
                    </p>
                    <p className="text-xs text-secondary">{b.description}</p>
                  </div>
                  <Badge variant="yellow">+{b.xp_bonus} XP</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="space-y-4">
          <h2 className="text-lg font-extrabold text-primary">Recent Server-Verified XP Ledger</h2>
          {xpHistory.length === 0 ? (
            <p className="text-xs text-secondary">No XP ledger entries recorded yet.</p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {xpHistory.map((row) => (
                <div key={row.id} className="flex items-center justify-between gap-3 border-b border-borderc/60 pb-2 text-xs">
                  <div>
                    <p className="font-semibold text-primary">{row.summary}</p>
                    <p className="text-[11px] text-muted">{row.source_type}</p>
                  </div>
                  <Badge variant="emerald">+{row.xp_amount} XP</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
