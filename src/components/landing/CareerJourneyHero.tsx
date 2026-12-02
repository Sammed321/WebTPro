import { motion } from 'framer-motion';
import { CheckCircle2, Compass, GitBranch, Layers, Sparkles, Target } from 'lucide-react';
import { Badge, ProgressRing } from '../ui/Primitives';

const JOURNEY_STEPS = [
  {
    icon: Compass,
    title: '1. Select Target Role',
    subtitle: 'Full Stack Web Developer',
    badge: '12 Roles',
    color: 'text-violet-400 bg-violet-500/15 border-violet-500/30',
  },
  {
    icon: Layers,
    title: '2. Assess 23 Role Skills',
    subtitle: 'Weighted: Essential 3x · Important 2x',
    badge: 'Live Score',
    color: 'text-indigo-400 bg-indigo-500/15 border-indigo-500/30',
  },
  {
    icon: GitBranch,
    title: '3. Close Critical Gaps',
    subtitle: 'Next: React · REST APIs · SQL',
    badge: '3 Priorities',
    color: 'text-cyan-400 bg-cyan-500/15 border-cyan-500/30',
  },
  {
    icon: Target,
    title: '4. Internship Ready',
    subtitle: '5-Phase Roadmap + Capstone Projects',
    badge: 'Verified Prep',
    color: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
  },
];

export function CareerJourneyHero() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: 'easeOut' }}
      className="relative rounded-3xl border border-borderc bg-surface/85 backdrop-blur-xl p-6 shadow-card overflow-hidden"
    >
      <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-violet-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -left-12 -bottom-12 h-44 w-44 rounded-full bg-cyan-500/15 blur-3xl" />

      <div className="relative flex items-center justify-between gap-4 border-b border-borderc pb-4 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-violet-400" />
            <span className="text-xs font-semibold uppercase tracking-wider text-violet-400">
              Sample Journey Preview
            </span>
          </div>
          <h3 className="text-base font-semibold text-primary mt-1">Adaptive Career Roadmap</h3>
        </div>
        <ProgressRing value={68} size={82} strokeWidth={8} label="Illustrative" />
      </div>

      <div className="relative space-y-3">
        {JOURNEY_STEPS.map((step, index) => {
          const Icon = step.icon;
          return (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 + index * 0.1, duration: 0.35 }}
              className="flex items-center justify-between gap-3 rounded-xl border border-borderc/80 bg-elevated/55 px-3.5 py-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${step.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-primary truncate">{step.title}</p>
                  <p className="text-xs text-secondary truncate">{step.subtitle}</p>
                </div>
              </div>
              <Badge variant={index === 3 ? 'emerald' : 'neutral'} className="shrink-0">
                {index < 2 && <CheckCircle2 className="h-3 w-3 text-emerald-400" />}
                {step.badge}
              </Badge>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between rounded-xl border border-cyan-500/25 bg-cyan-500/10 px-3.5 py-2.5 text-xs">
        <span className="text-cyan-700 dark:text-cyan-300 font-medium">
          Formula: Σ(Weight × Proficiency) / Σ(Weight)
        </span>
        <span className="text-secondary font-mono">12 hrs/wk</span>
      </div>
    </motion.div>
  );
}
