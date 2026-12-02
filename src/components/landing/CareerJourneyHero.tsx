import { motion } from 'framer-motion';
import { Award, CheckCircle2, Code2, Sparkles, TrendingUp } from 'lucide-react';

export function CareerJourneyHero() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="relative mx-auto max-w-md lg:max-w-none py-4"
    >
      {/* Decorative Soft Yellow Glow & Geometric Shapes */}
      <div className="pointer-events-none absolute -top-6 -right-4 h-28 w-28 rounded-full bg-[#FFF3A6] opacity-80" />
      <div className="pointer-events-none absolute -bottom-6 -left-6 h-20 w-20 rounded-2xl rotate-12 bg-[#F9D83D]/50" />

      {/* Main Tilted Editorial Photo Frame (inspired by KRUU reference) */}
      <div className="relative rounded-[28px] bg-[#4B5563] p-2 shadow-panel rotate-1 hover:rotate-0 transition-transform duration-300 overflow-hidden">
        <img
          src="/images/hero-student.jpg"
          alt="College student planning their tech career roadmap on a laptop"
          className="h-[340px] sm:h-[390px] w-full object-cover rounded-[22px]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/50 to-transparent rounded-b-[22px]" />

        {/* Small floating tech icon cluster */}
        <div className="absolute top-5 left-5 flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 shadow-md text-xs font-semibold text-[#171717]">
          <Code2 className="h-3.5 w-3.5 text-[#7766D8]" />
          <span>Full Stack · AI/ML · Cloud</span>
        </div>
      </div>

      {/* Floating Readiness Score Card */}
      <motion.div
        animate={{ y: [0, -5, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-3 -left-2 sm:-left-6 rounded-2xl bg-white dark:bg-surface border border-borderc p-3.5 shadow-lg flex items-center gap-3"
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F9D83D] text-[#171717] font-extrabold text-sm">
          68%
        </div>
        <div>
          <p className="text-xs font-bold text-primary flex items-center gap-1">
            Readiness Score <TrendingUp className="h-3 w-3 text-[#16A34A]" />
          </p>
          <p className="text-[11px] text-secondary">Sample progress tracker</p>
        </div>
      </motion.div>

      {/* Floating Roadmap & Achievement Card */}
      <motion.div
        animate={{ y: [0, 5, 0] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-14 -right-2 sm:-right-5 rounded-2xl bg-white dark:bg-surface border border-borderc p-3 shadow-lg max-w-[200px]"
      >
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#7766D8] mb-1">
          <Sparkles className="h-3.5 w-3.5" /> Next Step
        </div>
        <p className="text-xs font-semibold text-primary">React Fundamentals</p>
        <div className="mt-1.5 flex items-center gap-1 text-[10px] text-[#16A34A] font-medium">
          <CheckCircle2 className="h-3 w-3" /> HTML, CSS & JS Ready
        </div>
      </motion.div>

      {/* Floating Achievement Badge */}
      <div className="hidden sm:flex absolute bottom-10 -right-4 rounded-xl bg-[#171717] text-white px-3 py-2 shadow-lg items-center gap-2 text-xs font-semibold">
        <Award className="h-4 w-4 text-[#F9D83D]" />
        <span>1st Internship Milestone</span>
      </div>
    </motion.div>
  );
}
