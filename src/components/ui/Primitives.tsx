import React, { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';

export function Card({
  className,
  children,
  interactive = false,
}: {
  className?: string;
  children: React.ReactNode;
  interactive?: boolean;
}) {
  return (
    <div className={cn(interactive ? 'card-interactive' : 'card-surface', 'rounded-[20px] p-6 min-w-0', className)}>
      {children}
    </div>
  );
}

export function Badge({
  children,
  variant = 'neutral',
  className,
}: {
  children: React.ReactNode;
  variant?: 'neutral' | 'yellow' | 'violet' | 'cyan' | 'emerald' | 'amber' | 'rose';
  className?: string;
}) {
  const variants: Record<string, string> = {
    neutral: 'bg-elevated/80 text-secondary border-borderc',
    yellow: 'bg-[#FFF3A6] text-[#171717] border-[#F9D83D]',
    violet: 'bg-[#7766D8]/12 text-[#5B48C8] dark:text-[#A598F5] border-[#7766D8]/30',
    cyan: 'bg-[#39B8A5]/12 text-[#1D8C7B] dark:text-[#5FD4C3] border-[#39B8A5]/30',
    emerald: 'bg-[#16A34A]/12 text-[#15803D] dark:text-[#4ADE80] border-[#16A34A]/30',
    amber: 'bg-[#FFF3A6] text-[#92400E] dark:bg-amber-500/15 dark:text-amber-300 border-[#F9D83D]/70',
    rose: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
}) {
  const variants: Record<string, string> = {
    primary:
      'bg-[#F9D83D] text-[#171717] font-semibold hover:bg-[#FFD928] active:scale-[0.99] shadow-glow border border-[#E6C229]',
    secondary:
      'bg-[#171717] text-white dark:bg-[#F9D83D] dark:text-[#171717] hover:opacity-90 border border-transparent',
    outline:
      'bg-surface text-primary border border-borderc hover:border-[#F9D83D] hover:bg-[#FFFBEA] dark:hover:bg-elevated',
    ghost: 'bg-transparent text-secondary hover:text-primary hover:bg-elevated/70 border border-transparent',
  };

  const sizes: Record<string, string> = {
    sm: 'px-3.5 py-1.5 text-xs rounded-xl',
    md: 'px-4 py-2.5 text-sm rounded-xl',
    lg: 'px-6 py-3 text-sm rounded-2xl',
  };

  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none focus:outline-none focus:ring-2 focus:ring-[#F9D83D]',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </button>
  );
}

export function ProgressRing({
  value,
  size = 116,
  strokeWidth = 10,
  label,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F9D83D" />
            <stop offset="55%" stopColor="#39B8A5" />
            <stop offset="100%" stopColor="#7766D8" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-borderc"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#ringGrad)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-extrabold tracking-tight text-primary">{clamped}%</span>
        {label && <span className="text-[11px] font-medium text-secondary">{label}</span>}
      </div>
    </div>
  );
}

export function AnimatedCounter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let frame = 0;
    const totalFrames = 28;
    const timer = setInterval(() => {
      frame += 1;
      const progress = Math.min(1, frame / totalFrames);
      setCount(Math.round(target * progress));
      if (frame >= totalFrames) clearInterval(timer);
    }, 24);
    return () => clearInterval(timer);
  }, [inView, target]);

  return (
    <span ref={ref}>
      {count}
      {suffix}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-3xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className={cn(
          'w-full rounded-3xl bg-surface border border-borderc shadow-2xl overflow-hidden max-h-[90vh] flex flex-col',
          maxWidth
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-borderc px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-primary">{title}</h3>
            {subtitle && <p className="text-sm text-secondary mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-1.5 text-secondary hover:bg-elevated hover:text-primary transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

export function PageLoader({ label = 'Loading workspace...' }: { label?: string }) {
  return (
    <div className="space-y-4 py-6">
      <div className="flex items-center gap-3 text-secondary">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#F9D83D] border-t-[#171717]" />
        <p className="text-sm font-medium">{label}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {[1, 2, 3].map((k) => (
          <div key={k} className="h-32 rounded-2xl bg-surface border border-borderc animate-pulse p-5">
            <div className="h-3 w-24 rounded bg-elevated mb-3" />
            <div className="h-6 w-40 rounded bg-elevated mb-2" />
            <div className="h-3 w-full rounded bg-elevated" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center justify-center py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF3A6] text-[#171717]">
        <Icon className="h-6 w-6" />
      </div>
      <h4 className="text-base font-bold text-primary">{title}</h4>
      <p className="mt-1 max-w-md text-sm text-secondary">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </Card>
  );
}
