import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { CreateTournamentModal } from './components/CreateTournamentModal';
import { FlexCardModal } from './components/FlexCardModal';
import { Header } from './components/Header';
import { HeroStrip } from './components/HeroStrip';
import { LfgBoard } from './components/LfgBoard';
import { PostLfgModal } from './components/PostLfgModal';
import { ProfileModal } from './components/ProfileModal';
import { ProPricingView } from './components/ProPricingView';
import { RankTracker } from './components/RankTracker';
import { ToastContainer, type ToastItem } from './components/Toast';
import { TournamentsHub } from './components/TournamentsHub';
import { translations } from './i18n';
import type {
  Lang,
  LfgPost,
  MatchSession,
  PlatformStats,
  TabKey,
  Tournament,
  UserProfile,
} from './types';

function getInitialLang(): Lang {
  const saved = localStorage.getItem('clutchq_lang');
  return saved === 'en' ? 'en' : 'ru';
}

export function App() {
  const [lang, setLang] = useState<Lang>(getInitialLang);
  const [activeTab, setActiveTab] = useState<TabKey>('lfg');
  const [loading, setLoading] = useState(true);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [lfgPosts, setLfgPosts] = useState<LfgPost[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [sessions, setSessions] = useState<MatchSession[]>([]);
  const [stats, setStats] = useState<PlatformStats>({
    activeSquads: 142,
    totalLfgCount: 8,
    openTournaments: 5,
    prizePoolUsd: 450,
    avgMatchSeconds: 34,
  });

  const [postLfgOpen, setPostLfgOpen] = useState(false);
  const [createTourOpen, setCreateTourOpen] = useState(false);
  const [flexOpen, setFlexOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const t = translations[lang];

  const pushToast = useCallback((message: string, tone: 'success' | 'warning' = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const handleLangChange = (next: Lang) => {
    setLang(next);
    localStorage.setItem('clutchq_lang', next);
  };

  useEffect(() => {
    api
      .bootstrap()
      .then((data) => {
        setProfile(data.profile);
        setLfgPosts(data.lfgPosts);
        setTournaments(data.tournaments);
        setSessions(data.sessions);
        setStats(data.stats);
      })
      .catch((err) => {
        pushToast(err instanceof Error ? err.message : 'Failed to load data', 'warning');
      })
      .finally(() => setLoading(false));
  }, [pushToast]);

  const handleCreateLfg = async (
    payload: Omit<LfgPost, 'id' | 'isProBoosted' | 'requestsCount' | 'createdAt'>
  ) => {
    const { item } = await api.createLfg(payload);
    setLfgPosts((prev) => {
      const next = [item, ...prev];
      return next.sort((a, b) => {
        if (Boolean(a.isProBoosted) !== Boolean(b.isProBoosted)) return a.isProBoosted ? -1 : 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    });
    setStats((s) => ({ ...s, activeSquads: s.activeSquads + 1, totalLfgCount: s.totalLfgCount + 1 }));
    pushToast(t.toasts.lfgCreated);
  };

  const handleInviteLfg = async (post: LfgPost) => {
    try {
      const { item, contact } = await api.requestLfgInvite(post.id);
      setLfgPosts((prev) => prev.map((p) => (p.id === post.id ? item : p)));
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(contact).catch(() => {});
      }
      pushToast(`${t.toasts.copiedContact}: ${contact}`);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Invite failed', 'warning');
    }
  };

  const handleDeleteLfg = async (id: string) => {
    await api.deleteLfg(id);
    setLfgPosts((prev) => prev.filter((p) => p.id !== id));
    pushToast(t.toasts.lfgDeleted);
  };

  const handleCreateTournament = async (payload: Parameters<typeof api.createTournament>[0]) => {
    const { item } = await api.createTournament(payload);
    setTournaments((prev) => [item, ...prev]);
    setActiveTab('tournaments');
    pushToast(t.toasts.tourCreated);
  };

  const handleToggleJoinTournament = async (id: string) => {
    if (!profile) return;
    try {
      const res = await api.toggleJoinTournament(id, profile.gamerTag);
      setTournaments((prev) => prev.map((item) => (item.id === id ? res.item : item)));
      pushToast(res.joined ? t.toasts.tourJoined : t.toasts.tourLeft);
    } catch (err) {
      const e = err as Error & { code?: string };
      if (e.code === 'PRO_REQUIRED') {
        pushToast(t.toasts.tourProRequired, 'warning');
      } else if (e.code === 'TOURNAMENT_FULL') {
        pushToast(t.toasts.tourFull, 'warning');
      } else {
        pushToast(e.message, 'warning');
      }
    }
  };

  const handleAddSession = async (payload: Omit<MatchSession, 'id'>) => {
    const { item } = await api.createSession(payload);
    setSessions((prev) => [...prev, item]);
    pushToast(t.toasts.sessionAdded);
  };

  const handleDeleteSession = async (id: string) => {
    await api.deleteSession(id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
    pushToast(t.toasts.sessionDeleted);
  };

  const handleSaveProfile = async (payload: Partial<UserProfile>) => {
    const { profile: updated } = await api.updateProfile(payload);
    setProfile(updated);
    pushToast(t.toasts.profileSaved);
  };

  const handleCheckout = async (
    plan: 'pro' | 'creator',
    provider: 'stripe' | 'lemonsqueezy' | 'yookassa' | 'telegram'
  ) => {
    const tag = profile?.gamerTag || 'Player';
    const res = await api.createCheckout({ plan, provider, gamerTag: tag });
    if (res.mode === 'live' && res.checkoutUrl) {
      window.open(res.checkoutUrl, '_blank', 'noopener,noreferrer');
      pushToast(t.toasts.checkoutOpened);
    } else {
      const { profile: updated } = await api.togglePro(true);
      setProfile(updated);
      pushToast(t.toasts.proEnabled);
    }
    return { mode: res.mode, envHint: res.envHint };
  };

  const handleDisableDemoPro = async () => {
    const { profile: updated } = await api.togglePro(false);
    setProfile(updated);
    pushToast(t.toasts.proDisabled);
  };

  if (loading || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#B8FF2C] animate-pulse" />
          <span className="font-mono-tech text-xs text-slate-400 tracking-widest">
            LOADING CLUTCHQ...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        lang={lang}
        onLangChange={handleLangChange}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        profile={profile}
        onlineCount={stats.activeSquads + 380}
        onOpenProfile={() => setProfileOpen(true)}
        t={t}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        <HeroStrip
          stats={stats}
          onPostLfg={() => setPostLfgOpen(true)}
          onHostTournament={() => setCreateTourOpen(true)}
          t={t}
        />

        {activeTab === 'lfg' && (
          <LfgBoard
            posts={lfgPosts}
            currentGamerTag={profile.gamerTag}
            onInvite={handleInviteLfg}
            onDelete={handleDeleteLfg}
            onOpenCreate={() => setPostLfgOpen(true)}
            t={t}
          />
        )}

        {activeTab === 'tournaments' && (
          <TournamentsHub
            tournaments={tournaments}
            currentGamerTag={profile.gamerTag}
            lang={lang}
            onToggleJoin={handleToggleJoinTournament}
            onOpenCreate={() => setCreateTourOpen(true)}
            t={t}
          />
        )}

        {activeTab === 'tracker' && (
          <RankTracker
            profile={profile}
            sessions={sessions}
            onAddSession={handleAddSession}
            onDeleteSession={handleDeleteSession}
            onOpenFlexCard={() => setFlexOpen(true)}
            t={t}
          />
        )}

        {activeTab === 'pro' && (
          <ProPricingView
            isPro={profile.isPro}
            onCheckout={handleCheckout}
            onDisableDemoPro={handleDisableDemoPro}
            t={t}
          />
        )}
      </main>

      <footer className="border-t border-white/10 py-5 px-4 text-center text-xs text-slate-500 font-mono-tech">
        CLUTCHQ MVP · EN / RU COMPETITIVE GAMING PLATFORM · BUILT FOR SCALE
      </footer>

      <PostLfgModal
        open={postLfgOpen}
        onClose={() => setPostLfgOpen(false)}
        profile={profile}
        onSubmit={handleCreateLfg}
        t={t}
      />

      <CreateTournamentModal
        open={createTourOpen}
        onClose={() => setCreateTourOpen(false)}
        onSubmit={handleCreateTournament}
        t={t}
      />

      <FlexCardModal
        open={flexOpen}
        onClose={() => setFlexOpen(false)}
        profile={profile}
        sessions={sessions}
        onDownloaded={() => pushToast(t.toasts.flexDownloaded)}
        t={t}
      />

      <ProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        profile={profile}
        onSave={handleSaveProfile}
        t={t}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((item) => item.id !== id))}
      />
    </div>
  );
}

export default App;
