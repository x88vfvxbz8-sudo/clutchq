import { Crown, Flame, Swords, TrendingUp, Users, User } from 'lucide-react';
import type { Dictionary } from '../i18n';
import type { Lang, TabKey, UserProfile } from '../types';

interface HeaderProps {
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  profile: UserProfile;
  onlineCount: number;
  onOpenProfile: () => void;
  t: Dictionary;
}

export function Header({
  lang,
  onLangChange,
  activeTab,
  onTabChange,
  profile,
  onlineCount,
  onOpenProfile,
  t,
}: HeaderProps) {
  const navItems: { key: TabKey; label: string; icon: typeof Users; highlight?: boolean }[] = [
    { key: 'lfg', label: t.nav.lfg, icon: Users },
    { key: 'tournaments', label: t.nav.tournaments, icon: Swords },
    { key: 'tracker', label: t.nav.tracker, icon: TrendingUp },
    { key: 'pro', label: t.nav.pro, icon: Crown, highlight: true },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090B10]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onTabChange('lfg')}
          className="flex items-center gap-2.5 text-left group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-[#B8FF2C] text-[#090B10] flex items-center justify-center shadow-[0_0_20px_rgba(184,255,44,0.35)] group-hover:scale-105 transition-transform">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path d="M12 2L20 7V17L12 22L4 17V7L12 2Z" />
              <path d="M9 12L11.5 14.5L15.5 9.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <div className="font-display font-bold text-lg tracking-wider leading-none text-white flex items-center gap-1.5">
              CLUTCH<span className="text-[#B8FF2C]">Q</span>
            </div>
            <div className="text-[10px] font-mono-tech tracking-widest text-slate-400 hidden sm:block mt-0.5">
              {t.brandTagline}
            </div>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1 bg-[#111520] p-1 rounded-xl border border-white/10">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onTabChange(item.key)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                  active
                    ? item.highlight
                      ? 'bg-[#B8FF2C] text-[#090B10] font-semibold shadow-[0_0_16px_rgba(184,255,44,0.3)]'
                      : 'bg-white/10 text-white border border-white/10'
                    : item.highlight
                    ? 'text-[#B8FF2C] hover:bg-[#B8FF2C]/10'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5">
          {/* Online indicator */}
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#111520] border border-white/10 text-xs font-mono-tech text-slate-300">
            <span className="w-2 h-2 rounded-full bg-[#B8FF2C] animate-pulse" />
            <span>
              {onlineCount} {t.header.onlineSuffix}
            </span>
          </div>

          {/* Language Switcher */}
          <div className="flex items-center bg-[#111520] border border-white/10 rounded-lg p-0.5 text-xs font-mono-tech">
            <button
              type="button"
              onClick={() => onLangChange('ru')}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                lang === 'ru' ? 'bg-[#B8FF2C] text-[#090B10] font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              RU
            </button>
            <button
              type="button"
              onClick={() => onLangChange('en')}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                lang === 'en' ? 'bg-[#B8FF2C] text-[#090B10] font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              EN
            </button>
          </div>

          {/* Profile button */}
          <button
            type="button"
            onClick={onOpenProfile}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#161B29] hover:bg-[#1e2538] border border-white/10 text-sm transition-colors cursor-pointer"
          >
            <User className="w-4 h-4 text-[#00E5FF]" />
            <span className="hidden sm:inline font-medium text-slate-100 max-w-[110px] truncate">
              {profile.gamerTag}
            </span>
            {profile.isPro && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#B8FF2C] text-[#090B10] text-[10px] font-bold font-display">
                <Flame className="w-2.5 h-2.5" />
                {t.header.proBadge}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="flex md:hidden border-t border-white/10 bg-[#0d1018] px-2 py-1.5 gap-1 overflow-x-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onTabChange(item.key)}
              className={`flex-1 min-w-fit flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                active
                  ? item.highlight
                    ? 'bg-[#B8FF2C] text-[#090B10] font-semibold'
                    : 'bg-white/10 text-white'
                  : 'text-slate-400'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
}
