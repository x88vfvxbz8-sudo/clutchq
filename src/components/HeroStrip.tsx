import { Activity, DollarSign, Users, Zap } from 'lucide-react';
import type { Dictionary } from '../i18n';
import type { PlatformStats } from '../types';

interface HeroStripProps {
  stats: PlatformStats;
  onPostLfg: () => void;
  onHostTournament: () => void;
  t: Dictionary;
}

export function HeroStrip({ stats, onPostLfg, onHostTournament, t }: HeroStripProps) {
  return (
    <section className="cq-card rounded-2xl p-5 sm:p-7 relative overflow-hidden">
      <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-[#B8FF2C]/10 blur-3xl pointer-events-none" />
      <div className="absolute -left-20 -bottom-24 w-64 h-64 rounded-full bg-[#00E5FF]/10 blur-3xl pointer-events-none" />

      <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#B8FF2C]/10 border border-[#B8FF2C]/30 text-[#B8FF2C] text-[11px] font-mono-tech tracking-wider mb-3">
            <Zap className="w-3.5 h-3.5" />
            <span>{t.hero.eyebrow}</span>
          </div>

          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
            {t.hero.titleStart}{' '}
            <span className="text-[#B8FF2C]">{t.hero.titleAccent}</span>
          </h1>
          <p className="text-slate-300 text-sm sm:text-base mt-2.5 leading-relaxed">
            {t.hero.subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 mt-5">
            <button
              type="button"
              onClick={onPostLfg}
              className="px-4 py-2.5 rounded-xl bg-[#B8FF2C] hover:bg-[#c8ff57] text-[#090B10] font-semibold text-sm transition-all shadow-[0_0_24px_rgba(184,255,44,0.3)] cursor-pointer"
            >
              {t.hero.ctaPostLfg}
            </button>
            <button
              type="button"
              onClick={onHostTournament}
              className="px-4 py-2.5 rounded-xl bg-[#161B29] hover:bg-[#1f263a] border border-white/15 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              {t.hero.ctaHostTour}
            </button>
          </div>
        </div>

        {/* Live Telemetry Cards */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:min-w-[420px]">
          <div className="rounded-xl bg-[#0C1018]/90 border border-white/10 p-3.5">
            <div className="flex items-center gap-1.5 text-slate-400 text-xs">
              <Users className="w-3.5 h-3.5 text-[#00E5FF]" />
              <span className="truncate">{t.hero.statSquads}</span>
            </div>
            <div className="font-display font-bold text-xl sm:text-2xl text-white mt-1.5">
              {stats.activeSquads}
            </div>
          </div>

          <div className="rounded-xl bg-[#0C1018]/90 border border-white/10 p-3.5">
            <div className="flex items-center gap-1.5 text-slate-400 text-xs">
              <DollarSign className="w-3.5 h-3.5 text-[#B8FF2C]" />
              <span className="truncate">{t.hero.statPrize}</span>
            </div>
            <div className="font-display font-bold text-xl sm:text-2xl text-[#B8FF2C] mt-1.5">
              ${stats.prizePoolUsd}+
            </div>
          </div>

          <div className="rounded-xl bg-[#0C1018]/90 border border-white/10 p-3.5">
            <div className="flex items-center gap-1.5 text-slate-400 text-xs">
              <Activity className="w-3.5 h-3.5 text-amber-400" />
              <span className="truncate">{t.hero.statMatch}</span>
            </div>
            <div className="font-display font-bold text-xl sm:text-2xl text-white mt-1.5">
              {t.hero.statMatchVal}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
