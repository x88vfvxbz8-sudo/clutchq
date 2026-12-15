export type Lang = 'ru' | 'en';

export type TabKey = 'lfg' | 'tournaments' | 'tracker' | 'pro';

export interface UserProfile {
  id: string;
  gamerTag: string;
  epicOrDiscord: string;
  mainGame: string;
  region: string;
  rank: string;
  avgPing: number;
  mic: boolean;
  isPro: boolean;
  bio: string;
}

export interface LfgPost {
  id: string;
  gamerTag: string;
  epicOrDiscord: string;
  game: string;
  mode: string;
  region: string;
  rank: string;
  avgPing: number;
  role: string;
  mic: boolean;
  languages: string[];
  isProBoosted: boolean;
  note: string;
  requestsCount: number;
  createdAt: string;
}

export interface Tournament {
  id: string;
  title: string;
  game: string;
  region: string;
  format: string;
  entryFee: string;
  prizePool: string;
  maxSlots: number;
  participants: string[];
  startsIn: string;
  rulesEn: string;
  rulesRu: string;
  isProOnly: boolean;
  status: 'open' | 'live' | 'finished';
}

export interface MatchSession {
  id: string;
  date: string;
  game: string;
  mode: string;
  rankDelta: number;
  kills: number;
  placement: number;
  avgPing: number;
  result: 'win' | 'loss';
  note: string;
}

export interface PlatformStats {
  activeSquads: number;
  totalLfgCount: number;
  openTournaments: number;
  prizePoolUsd: number;
  avgMatchSeconds: number;
}

export interface BootstrapResponse {
  profile: UserProfile;
  lfgPosts: LfgPost[];
  tournaments: Tournament[];
  sessions: MatchSession[];
  stats: PlatformStats;
}
