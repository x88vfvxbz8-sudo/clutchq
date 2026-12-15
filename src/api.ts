import type {
  BootstrapResponse,
  LfgPost,
  MatchSession,
  Tournament,
  UserProfile,
} from './types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error((data as { error?: string }).error || `Request failed (${res.status})`) as Error & {
      code?: string;
      status?: number;
    };
    err.code = (data as { code?: string }).code;
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export const api = {
  bootstrap: () => request<BootstrapResponse>('/api/bootstrap'),

  createLfg: (payload: Omit<LfgPost, 'id' | 'isProBoosted' | 'requestsCount' | 'createdAt'>) =>
    request<{ item: LfgPost }>('/api/lfg', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  requestLfgInvite: (id: string) =>
    request<{ item: LfgPost; contact: string }>(`/api/lfg/${id}/request`, {
      method: 'POST',
    }),

  deleteLfg: (id: string) =>
    request<{ ok: boolean; id: string }>(`/api/lfg/${id}`, {
      method: 'DELETE',
    }),

  createTournament: (payload: {
    title: string;
    game: string;
    region: string;
    format: string;
    entryFee: string;
    prizePool: string;
    maxSlots: number;
    startsIn: string;
    rulesEn: string;
    rulesRu: string;
    isProOnly: boolean;
  }) =>
    request<{ item: Tournament }>('/api/tournaments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  toggleJoinTournament: (id: string, gamerTag: string) =>
    request<{ item: Tournament; joined: boolean }>(`/api/tournaments/${id}/join`, {
      method: 'POST',
      body: JSON.stringify({ gamerTag }),
    }),

  createSession: (payload: Omit<MatchSession, 'id'>) =>
    request<{ item: MatchSession }>('/api/sessions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteSession: (id: string) =>
    request<{ ok: boolean; id: string }>(`/api/sessions/${id}`, {
      method: 'DELETE',
    }),

  updateProfile: (payload: Partial<UserProfile>) =>
    request<{ profile: UserProfile }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  togglePro: (enable?: boolean) =>
    request<{ profile: UserProfile }>('/api/profile/upgrade-pro', {
      method: 'POST',
      body: JSON.stringify(enable === undefined ? {} : { enable }),
    }),

  getPaymentConfig: () =>
    request<{
      mode: 'live' | 'demo';
      providers: Record<string, boolean>;
      botUsername: string;
    }>('/api/payments/config'),

  createCheckout: (payload: {
    plan: 'pro' | 'creator';
    provider: 'stripe' | 'lemonsqueezy' | 'yookassa' | 'telegram';
    gamerTag: string;
  }) =>
    request<{
      mode: 'live' | 'demo';
      checkoutUrl: string | null;
      envHint: string;
      order: {
        id: string;
        plan: string;
        provider: string;
        gamerTag: string;
        amountDisplay: string;
        status: string;
      };
    }>('/api/payments/create-checkout', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
