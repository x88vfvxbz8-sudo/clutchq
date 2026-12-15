import { useMemo, useState, type FormEvent } from 'react';
import { Sparkles, Trash2, TrendingUp, Wifi } from 'lucide-react';
import type { Dictionary } from '../i18n';
import type { MatchSession, UserProfile } from '../types';

interface RankTrackerProps {
  profile: UserProfile;
  sessions: MatchSession[];
  onAddSession: (payload: Omit<MatchSession, 'id'>) => Promise<void>;
  onDeleteSession: (id: string) => Promise<void>;
  onOpenFlexCard: () => void;
  t: Dictionary;
}

export function RankTracker({
  profile,
  sessions,
  onAddSession,
  onDeleteSession,
  onOpenFlexCard,
  t,
}: RankTrackerProps) {
  const [mode, setMode] = useState('Build Duo');
  const [rankDelta, setRankDelta] = useState('35');
  const [kills, setKills] = useState('6');
  const [placement, setPlacement] = useState('2');
  const [avgPing, setAvgPing] = useState(String(profile.avgPing || 24));
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const metrics = useMemo(() => {
    if (sessions.length === 0) {
      return { winRate: 0, avgKills: 0, avgPing: profile.avgPing, netRp: 0 };
    }
    const wins = sessions.filter((s) => s.result === 'win').length;
    const totalKills = sessions.reduce((acc, s) => acc + s.kills, 0);
    const totalPing = sessions.reduce((acc, s) => acc + s.avgPing, 0);
    const netRp = sessions.reduce((acc, s) => acc + s.rankDelta, 0);

    return {
      winRate: Math.round((wins / sessions.length) * 100),
      avgKills: Number((totalKills / sessions.length).toFixed(1)),
      avgPing: Math.round(totalPing / sessions.length),
      netRp,
    };
  }, [sessions, profile.avgPing]);

  const chartPoints = useMemo(() => {
    let running = 1000;
    return sessions.map((s, idx) => {
      running += s.rankDelta;
      return { idx, value: running, delta: s.rankDelta, label: s.date.slice(5) };
    });
  }, [sessions]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const deltaNum = Number(rankDelta) || 0;
    setSubmitting(true);
    try {
      await onAddSession({
        date: new Date().toISOString().slice(0, 10),
        game: profile.mainGame,
        mode: mode.trim() || 'Ranked Duo',
        rankDelta: deltaNum,
        kills: Math.max(0, Number(kills) || 0),
        placement: Math.max(1, Number(placement) || 1),
        avgPing: Math.max(1, Number(avgPing) || 25),
        result: deltaNum >= 0 ? 'win' : 'loss',
        note: note.trim(),
      });
      setNote('');
    } finally {
      setSubmitting(false);
    }
  };

  // Build SVG path
  const renderSvgChart = () => {
    if (chartPoints.length < 2) {
      return (
        <div className="h-52 flex items-center justify-center text-sm text-slate-400">
          {t.tracker.chartEmpty}
        </div>
      );
    }

    const W = 680;
    const H = 210;
    const padX = 36;
    const padY = 24;
    const values = chartPoints.map((p) => p.value);
    const minV = Math.min(...values) - 20;
    const maxV = Math.max(...values) + 20;
    const range = Math.max(1, maxV - minV);

    const coords = chartPoints.map((pt, i) => {
      const x = padX + (i / (chartPoints.length - 1)) * (W - padX * 2);
      const y = H - padY - ((pt.value - minV) / range) * (H - padY * 2);
      return { ...pt, x, y };
    });

    const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
    const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${H - padY} L ${coords[0].x} ${H - padY} Z`;

    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-52 overflow-visible">
        <defs>
          <linearGradient id="rpGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#B8FF2C" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#B8FF2C" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines */}
        {[0, 0.5, 1].map((tRatio) => {
          const y = padY + tRatio * (H - padY * 2);
          return (
            <line
              key={tRatio}
              x1={padX}
              y1={y}
              x2={W - padX}
              y2={y}
              stroke="rgba(255,255,255,0.08)"
              strokeDasharray="4 4"
            />
          );
        })}

        <path d={areaPath} fill="url(#rpGrad)" />
        <path d={linePath} fill="none" stroke="#B8FF2C" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

        {coords.map((c) => (
          <g key={c.idx}>
            <circle cx={c.x} cy={c.y} r="5" fill="#090B10" stroke="#B8FF2C" strokeWidth="2.5" />
            <text
              x={c.x}
              y={c.y - 11}
              textAnchor="middle"
              fill={c.delta >= 0 ? '#B8FF2C' : '#FF4D6D'}
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
            >
              {c.delta >= 0 ? `+${c.delta}` : c.delta}
            </text>
            <text
              x={c.x}
              y={H - 4}
              textAnchor="middle"
              fill="#64748b"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              {c.label}
            </text>
          </g>
        ))}
      </svg>
    );
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">{t.tracker.title}</h2>
          <p className="text-sm text-slate-400">{t.tracker.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={onOpenFlexCard}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#B8FF2C] to-[#00E5FF] text-[#090B10] font-bold text-sm shadow-[0_0_24px_rgba(0,229,255,0.25)] hover:opacity-95 transition-opacity cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>{t.tracker.flexBtn}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="cq-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">{t.tracker.kpiRank}</div>
          <div className="font-display font-bold text-xl text-[#00E5FF] mt-1">{profile.rank}</div>
        </div>
        <div className="cq-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">{t.tracker.kpiWinRate}</div>
          <div className="font-display font-bold text-xl text-white mt-1">{metrics.winRate}%</div>
        </div>
        <div className="cq-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">{t.tracker.kpiAvgKills}</div>
          <div className="font-display font-bold text-xl text-white mt-1">{metrics.avgKills}</div>
        </div>
        <div className="cq-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">{t.tracker.kpiAvgPing}</div>
          <div className="font-display font-bold text-xl text-[#B8FF2C] mt-1">{metrics.avgPing}ms</div>
        </div>
        <div className="cq-card rounded-2xl p-4 col-span-2 sm:col-span-1">
          <div className="text-xs text-slate-400">{t.tracker.kpiNetPoints}</div>
          <div
            className={`font-display font-bold text-xl mt-1 ${
              metrics.netRp >= 0 ? 'text-[#B8FF2C]' : 'text-[#FF4D6D]'
            }`}
          >
            {metrics.netRp >= 0 ? `+${metrics.netRp}` : metrics.netRp} RP
          </div>
        </div>
      </div>

      {/* Chart + Insight */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="cq-card rounded-2xl p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <div className="inline-flex items-center gap-2 font-display font-bold text-white">
              <TrendingUp className="w-4 h-4 text-[#B8FF2C]" />
              <span>{t.tracker.chartTitle}</span>
            </div>
            <span className="text-xs font-mono-tech text-slate-400">{profile.mainGame}</span>
          </div>
          {renderSvgChart()}
        </div>

        <div className="cq-card rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#00E5FF]/10 border border-[#00E5FF]/25 text-[#00E5FF] text-xs font-mono-tech mb-3">
              <Wifi className="w-3.5 h-3.5" />
              <span>{t.tracker.pingInsightTitle}</span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">{t.tracker.pingInsightText}</p>
          </div>

          {/* Quick Log Match */}
          <form onSubmit={handleSubmit} className="space-y-2.5 pt-3 border-t border-white/10">
            <div className="font-display font-bold text-sm text-white">{t.tracker.logTitle}</div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                placeholder={t.tracker.modePlaceholder}
                className="col-span-2 px-3 py-1.5 rounded-lg bg-[#090B10] border border-white/15 text-xs text-white focus:outline-none focus:border-[#B8FF2C]"
              />
              <div>
                <label className="block text-[10px] text-slate-400 mb-0.5">{t.tracker.rankDeltaLabel}</label>
                <input
                  type="number"
                  value={rankDelta}
                  onChange={(e) => setRankDelta(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#090B10] border border-white/15 text-xs text-white font-mono-tech focus:outline-none focus:border-[#B8FF2C]"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-0.5">{t.tracker.pingLabel}</label>
                <input
                  type="number"
                  value={avgPing}
                  onChange={(e) => setAvgPing(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#090B10] border border-white/15 text-xs text-white font-mono-tech focus:outline-none focus:border-[#B8FF2C]"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-0.5">{t.tracker.killsLabel}</label>
                <input
                  type="number"
                  min={0}
                  value={kills}
                  onChange={(e) => setKills(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#090B10] border border-white/15 text-xs text-white font-mono-tech focus:outline-none focus:border-[#B8FF2C]"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-0.5">{t.tracker.placementLabel}</label>
                <input
                  type="number"
                  min={1}
                  value={placement}
                  onChange={(e) => setPlacement(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#090B10] border border-white/15 text-xs text-white font-mono-tech focus:outline-none focus:border-[#B8FF2C]"
                />
              </div>
            </div>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.tracker.notePlaceholder}
              className="w-full px-3 py-1.5 rounded-lg bg-[#090B10] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#B8FF2C]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 rounded-xl bg-[#B8FF2C] hover:bg-[#c8ff57] text-[#090B10] font-bold text-xs transition-colors cursor-pointer"
            >
              {t.tracker.addMatchBtn}
            </button>
          </form>
        </div>
      </div>

      {/* Match History */}
      <div className="cq-card rounded-2xl p-5">
        <h3 className="font-display font-bold text-base text-white mb-3">{t.tracker.historyTitle}</h3>
        <div className="space-y-2">
          {[...sessions].reverse().map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#090B10]/85 border border-white/5 text-xs"
            >
              <div className="flex items-center gap-3 min-w-[200px]">
                <span
                  className={`px-2 py-0.5 rounded font-mono-tech font-bold ${
                    s.result === 'win'
                      ? 'bg-[#B8FF2C]/15 text-[#B8FF2C]'
                      : 'bg-[#FF4D6D]/15 text-[#FF4D6D]'
                  }`}
                >
                  {s.result === 'win' ? t.tracker.winBadge : t.tracker.lossBadge}
                </span>
                <div>
                  <div className="font-semibold text-white">
                    {s.game} · {s.mode}
                  </div>
                  <div className="text-slate-400">
                    {s.date} {s.note ? `· ${s.note}` : ''}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 font-mono-tech">
                <span className="text-slate-300">#{s.placement}</span>
                <span className="text-slate-300">{s.kills} K</span>
                <span className="text-[#00E5FF]">{s.avgPing}ms</span>
                <span className={s.rankDelta >= 0 ? 'text-[#B8FF2C] font-bold' : 'text-[#FF4D6D] font-bold'}>
                  {s.rankDelta >= 0 ? `+${s.rankDelta}` : s.rankDelta} RP
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteSession(s.id)}
                  className="text-slate-500 hover:text-[#FF4D6D] transition-colors cursor-pointer"
                  aria-label="Delete session"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
