import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Flame,
  Mic,
  MicOff,
  RotateCcw,
  Search,
  Trash2,
  Wifi,
} from 'lucide-react';
import type { Dictionary } from '../i18n';
import type { LfgPost } from '../types';

interface LfgBoardProps {
  posts: LfgPost[];
  currentGamerTag: string;
  onInvite: (post: LfgPost) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onOpenCreate: () => void;
  t: Dictionary;
}

function getPingColor(ping: number) {
  if (ping < 30) return 'text-[#B8FF2C] bg-[#B8FF2C]/10 border-[#B8FF2C]/30';
  if (ping <= 50) return 'text-amber-300 bg-amber-400/10 border-amber-400/30';
  return 'text-[#FF4D6D] bg-[#FF4D6D]/10 border-[#FF4D6D]/30';
}

function getRankBadgeClass(rank: string) {
  const lower = rank.toLowerCase();
  if (lower.includes('unreal') || lower.includes('radiant')) {
    return 'text-fuchsia-300 bg-fuchsia-500/15 border-fuchsia-400/40';
  }
  if (lower.includes('champion') || lower.includes('ascendant') || lower.includes('faceit 8')) {
    return 'text-[#00E5FF] bg-[#00E5FF]/15 border-[#00E5FF]/40';
  }
  if (lower.includes('elite') || lower.includes('diamond')) {
    return 'text-[#B8FF2C] bg-[#B8FF2C]/15 border-[#B8FF2C]/40';
  }
  return 'text-slate-200 bg-white/10 border-white/15';
}

function formatTimeAgo(iso: string, t: Dictionary) {
  const diffMin = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  if (diffMin < 1) return t.lfg.justNow;
  if (diffMin < 60) return `${diffMin} ${t.lfg.minAgo}`;
  const hrs = Math.floor(diffMin / 60);
  return `${hrs} ${t.lfg.hoursAgo}`;
}

export function LfgBoard({
  posts,
  currentGamerTag,
  onInvite,
  onDelete,
  onOpenCreate,
  t,
}: LfgBoardProps) {
  const [gameFilter, setGameFilter] = useState('ALL');
  const [regionFilter, setRegionFilter] = useState('ALL');
  const [maxPing, setMaxPing] = useState('0');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [langFilter, setLangFilter] = useState('ALL');
  const [micOnly, setMicOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return posts.filter((p) => {
      if (gameFilter !== 'ALL' && p.game !== gameFilter) return false;
      if (regionFilter !== 'ALL' && p.region !== regionFilter) return false;
      if (Number(maxPing) > 0 && p.avgPing > Number(maxPing)) return false;
      if (roleFilter !== 'ALL' && p.role !== roleFilter) return false;
      if (langFilter !== 'ALL' && !p.languages.includes(langFilter)) return false;
      if (micOnly && !p.mic) return false;
      if (query.trim()) {
        const term = query.trim().toLowerCase();
        const hay = `${p.gamerTag} ${p.mode} ${p.rank} ${p.note} ${p.game}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [posts, gameFilter, regionFilter, maxPing, roleFilter, langFilter, micOnly, query]);

  const resetFilters = () => {
    setGameFilter('ALL');
    setRegionFilter('ALL');
    setMaxPing('0');
    setRoleFilter('ALL');
    setLangFilter('ALL');
    setMicOnly(false);
    setQuery('');
  };

  const handleCopyInvite = async (post: LfgPost) => {
    await onInvite(post);
    setCopiedId(post.id);
    setTimeout(() => {
      setCopiedId((prev) => (prev === post.id ? null : prev));
    }, 1800);
  };

  return (
    <section className="space-y-4">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">{t.lfg.title}</h2>
          <p className="text-sm text-slate-400">{t.lfg.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onOpenCreate}
          className="self-start sm:self-auto px-4 py-2 rounded-xl bg-[#B8FF2C] hover:bg-[#c8ff57] text-[#090B10] font-semibold text-sm transition-colors cursor-pointer"
        >
          {t.hero.ctaPostLfg}
        </button>
      </div>

      {/* Filter bar */}
      <div className="cq-card rounded-2xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Game pills */}
          {['ALL', 'Fortnite', 'Valorant', 'CS2', 'Apex'].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGameFilter(g)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                gameFilter === g
                  ? 'bg-[#B8FF2C] text-[#090B10]'
                  : 'bg-[#090B10] text-slate-300 border border-white/10 hover:border-white/25'
              }`}
            >
              {g === 'ALL' ? t.lfg.allGames : g}
            </button>
          ))}

          <div className="relative flex-1 min-w-[190px] ml-auto">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.lfg.searchPlaceholder}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#090B10] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#B8FF2C]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-[#090B10] border border-white/10 text-slate-200 focus:outline-none focus:border-[#B8FF2C]"
          >
            <option value="ALL">{t.lfg.allRegions}</option>
            <option value="EU">EU</option>
            <option value="CIS">CIS</option>
            <option value="NA">NA</option>
          </select>

          <select
            value={maxPing}
            onChange={(e) => setMaxPing(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-[#090B10] border border-white/10 text-slate-200 focus:outline-none focus:border-[#B8FF2C]"
          >
            <option value="0">{t.lfg.anyPing}</option>
            <option value="25">{t.lfg.pingUnder25}</option>
            <option value="50">{t.lfg.pingUnder50}</option>
          </select>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-[#090B10] border border-white/10 text-slate-200 focus:outline-none focus:border-[#B8FF2C]"
          >
            <option value="ALL">{t.lfg.allRoles}</option>
            <option value="IGL">IGL</option>
            <option value="Fragger">Fragger</option>
            <option value="Support">Support</option>
            <option value="Chill">Chill</option>
          </select>

          <select
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-[#090B10] border border-white/10 text-slate-200 focus:outline-none focus:border-[#B8FF2C]"
          >
            <option value="ALL">{t.lfg.allLangs}</option>
            <option value="RU">RU</option>
            <option value="EN">EN</option>
          </select>

          <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#090B10] border border-white/10 text-slate-200 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={micOnly}
              onChange={(e) => setMicOnly(e.target.checked)}
              className="accent-[#B8FF2C]"
            />
            <span>{t.lfg.micOnly}</span>
          </label>

          <button
            type="button"
            onClick={resetFilters}
            className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.lfg.resetFilters}</span>
          </button>
        </div>
      </div>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="cq-card rounded-2xl p-10 text-center">
          <p className="font-display text-lg font-bold text-white">{t.lfg.emptyTitle}</p>
          <p className="text-sm text-slate-400 mt-1">{t.lfg.emptyDesc}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((post) => {
            const isCopied = copiedId === post.id;
            const isOwn = post.gamerTag === currentGamerTag;
            return (
              <article
                key={post.id}
                className={`rounded-2xl p-5 flex flex-col justify-between gap-4 transition-transform hover:-translate-y-0.5 ${
                  post.isProBoosted ? 'cq-card-pro' : 'cq-card'
                }`}
              >
                <div className="space-y-3">
                  {/* Top meta */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-bold text-lg text-white">
                          {post.gamerTag}
                        </span>
                        {post.isProBoosted && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#B8FF2C] text-[#090B10] text-[10px] font-bold font-display">
                            <Flame className="w-3 h-3" />
                            {t.lfg.proBoosted}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5 font-mono-tech">
                        <span className="text-slate-200 font-semibold">{post.game}</span>
                        <span>·</span>
                        <span>{post.mode}</span>
                        <span>·</span>
                        <span>{post.region}</span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-xs font-mono-tech font-semibold ${getPingColor(
                          post.avgPing
                        )}`}
                      >
                        <Wifi className="w-3 h-3" />
                        {post.avgPing}ms
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {formatTimeAgo(post.createdAt, t)}
                      </span>
                    </div>
                  </div>

                  {/* Badges */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-md border text-xs font-display font-semibold ${getRankBadgeClass(
                        post.rank
                      )}`}
                    >
                      {post.rank}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md bg-white/5 border border-white/10 text-xs text-slate-200">
                      {post.role}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-xs text-slate-300">
                      {post.mic ? (
                        <>
                          <Mic className="w-3 h-3 text-[#B8FF2C]" />
                          {t.lfg.micOn}
                        </>
                      ) : (
                        <>
                          <MicOff className="w-3 h-3 text-slate-500" />
                          {t.lfg.micOff}
                        </>
                      )}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#00E5FF]/10 border border-[#00E5FF]/25 text-[#00E5FF] text-xs font-mono-tech">
                      {post.languages.join(' / ')}
                    </span>
                  </div>

                  {/* Note */}
                  {post.note && (
                    <p className="text-sm text-slate-300 leading-relaxed">{post.note}</p>
                  )}
                </div>

                {/* Footer actions */}
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
                  <div className="text-xs font-mono-tech text-slate-400">
                    <span className="text-slate-200 font-semibold">{post.requestsCount}</span>{' '}
                    {t.lfg.requests}
                  </div>

                  <div className="flex items-center gap-2">
                    {isOwn && (
                      <button
                        type="button"
                        onClick={() => onDelete(post.id)}
                        className="p-2 rounded-lg bg-[#FF4D6D]/10 hover:bg-[#FF4D6D]/20 text-[#FF4D6D] border border-[#FF4D6D]/25 transition-colors cursor-pointer"
                        title={t.lfg.deletePost}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCopyInvite(post)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        isCopied
                          ? 'bg-[#B8FF2C] text-[#090B10]'
                          : 'bg-white/10 hover:bg-[#B8FF2C] text-white hover:text-[#090B10]'
                      }`}
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? t.lfg.invitedDone : t.lfg.inviteCopy}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
