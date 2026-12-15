import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Clock, Crown, Trophy, Users } from 'lucide-react';
import type { Dictionary } from '../i18n';
import type { Lang, Tournament } from '../types';

interface TournamentsHubProps {
  tournaments: Tournament[];
  currentGamerTag: string;
  lang: Lang;
  onToggleJoin: (id: string) => Promise<void>;
  onOpenCreate: () => void;
  t: Dictionary;
}

export function TournamentsHub({
  tournaments,
  currentGamerTag,
  lang,
  onToggleJoin,
  onOpenCreate,
  t,
}: TournamentsHubProps) {
  const [filter, setFilter] = useState<'all' | 'free' | 'pro'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const visible = useMemo(() => {
    return tournaments.filter((item) => {
      if (filter === 'free') return item.entryFee.toUpperCase() === 'FREE' && !item.isProOnly;
      if (filter === 'pro') return item.isProOnly || item.entryFee.toUpperCase() !== 'FREE';
      return true;
    });
  }, [tournaments, filter]);

  const handleJoinClick = async (id: string) => {
    setLoadingId(id);
    try {
      await onToggleJoin(id);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
            {t.tournaments.title}
          </h2>
          <p className="text-sm text-slate-400">{t.tournaments.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-[#111520] border border-white/10 rounded-xl p-1 text-xs">
            {(
              [
                ['all', t.tournaments.filterAll],
                ['free', t.tournaments.filterFree],
                ['pro', t.tournaments.filterPro],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                  filter === key ? 'bg-[#B8FF2C] text-[#090B10] font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenCreate}
            className="px-4 py-2 rounded-xl bg-[#B8FF2C] hover:bg-[#c8ff57] text-[#090B10] font-semibold text-sm transition-colors cursor-pointer"
          >
            {t.tournaments.hostBtn}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {visible.map((tour) => {
          const isJoined = tour.participants.includes(currentGamerTag);
          const isFull = tour.participants.length >= tour.maxSlots && !isJoined;
          const pct = Math.min(100, Math.round((tour.participants.length / tour.maxSlots) * 100));
          const isExpanded = expandedId === tour.id;
          const rulesText = lang === 'ru' ? tour.rulesRu : tour.rulesEn;

          return (
            <article
              key={tour.id}
              className={`rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                tour.isProOnly ? 'cq-card-pro' : 'cq-card'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-white/10 text-[11px] font-mono-tech text-slate-200">
                        {tour.game} · {tour.region}
                      </span>
                      {tour.isProOnly && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#B8FF2C] text-[#090B10] text-[10px] font-bold font-display">
                          <Crown className="w-3 h-3" />
                          {t.tournaments.proOnlyBadge}
                        </span>
                      )}
                      {isJoined && (
                        <span className="px-2 py-0.5 rounded bg-[#00E5FF]/15 border border-[#00E5FF]/40 text-[#00E5FF] text-[10px] font-bold font-mono-tech">
                          {t.tournaments.joinedBadge}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-bold text-white mt-2">{tour.title}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">{tour.format}</p>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-[11px] text-slate-400 uppercase tracking-wider">
                      {t.tournaments.prizePool}
                    </div>
                    <div className="inline-flex items-center gap-1 font-display font-bold text-xl text-[#B8FF2C]">
                      <Trophy className="w-4 h-4" />
                      <span>{tour.prizePool}</span>
                    </div>
                  </div>
                </div>

                {/* Metrics row */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="rounded-xl bg-[#090B10]/80 border border-white/5 px-3 py-2">
                    <div className="text-[11px] text-slate-400">{t.tournaments.entry}</div>
                    <div className="font-mono-tech text-sm font-semibold text-white mt-0.5">
                      {tour.entryFee}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#090B10]/80 border border-white/5 px-3 py-2">
                    <div className="text-[11px] text-slate-400">{t.tournaments.startsIn}</div>
                    <div className="inline-flex items-center gap-1 font-mono-tech text-sm font-semibold text-amber-300 mt-0.5">
                      <Clock className="w-3.5 h-3.5" />
                      {tour.startsIn}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#090B10]/80 border border-white/5 px-3 py-2">
                    <div className="text-[11px] text-slate-400">{t.tournaments.slots}</div>
                    <div className="inline-flex items-center gap-1 font-mono-tech text-sm font-semibold text-[#00E5FF] mt-0.5">
                      <Users className="w-3.5 h-3.5" />
                      {tour.participants.length}/{tour.maxSlots}
                    </div>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#00E5FF] to-[#B8FF2C] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {/* Expandable rules & roster */}
                {isExpanded && (
                  <div className="rounded-xl bg-[#090B10]/90 border border-white/10 p-3.5 space-y-2.5 text-xs">
                    <div>
                      <span className="text-slate-400 font-semibold">{t.tournaments.rules}: </span>
                      <span className="text-slate-200">{rulesText}</span>
                    </div>
                    <div>
                      <div className="text-slate-400 font-semibold mb-1.5">
                        {t.tournaments.participantsLabel} ({tour.participants.length}):
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {tour.participants.map((p) => (
                          <span
                            key={p}
                            className={`px-2 py-0.5 rounded font-mono-tech ${
                              p === currentGamerTag
                                ? 'bg-[#B8FF2C]/20 text-[#B8FF2C] border border-[#B8FF2C]/40'
                                : 'bg-white/5 text-slate-300'
                            }`}
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : tour.id)}
                  className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  <span>{t.tournaments.rules}</span>
                  {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                <button
                  type="button"
                  disabled={isFull || loadingId === tour.id}
                  onClick={() => handleJoinClick(tour.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50 ${
                    isJoined
                      ? 'bg-[#FF4D6D]/15 hover:bg-[#FF4D6D]/25 text-[#FF4D6D] border border-[#FF4D6D]/40'
                      : 'bg-[#B8FF2C] hover:bg-[#c8ff57] text-[#090B10]'
                  }`}
                >
                  {isFull
                    ? t.tournaments.fullBtn
                    : isJoined
                    ? t.tournaments.leaveBtn
                    : t.tournaments.joinBtn}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
