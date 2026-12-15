import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readDb, updateDb } from './store.js';
import { buildCheckoutUrl, getPaymentConfig, notifyTelegramAdmin } from './payments.js';
import { handleTelegramUpdate } from './telegramWebhook.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT || 3001);

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

function sortLfgPosts(posts) {
  return [...posts].sort((a, b) => {
    if (Boolean(a.isProBoosted) !== Boolean(b.isProBoosted)) {
      return a.isProBoosted ? -1 : 1;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

function computeStats(db) {
  const prizeTotal = db.tournaments.reduce((sum, t) => {
    const match = String(t.prizePool).match(/\$(\d+)/);
    return sum + (match ? Number(match[1]) : 0);
  }, 0);

  return {
    activeSquads: db.lfgPosts.length + 134,
    totalLfgCount: db.lfgPosts.length,
    openTournaments: db.tournaments.filter((t) => t.status === 'open').length,
    prizePoolUsd: prizeTotal,
    avgMatchSeconds: 34,
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'clutchq-api', timestamp: new Date().toISOString() });
});

app.get('/api/bootstrap', (_req, res) => {
  const db = readDb();
  res.json({
    profile: db.profile,
    lfgPosts: sortLfgPosts(db.lfgPosts),
    tournaments: db.tournaments,
    sessions: db.sessions,
    stats: computeStats(db),
  });
});

// LFG routes
app.get('/api/lfg', (req, res) => {
  const db = readDb();
  let items = sortLfgPosts(db.lfgPosts);

  const { game, region, maxPing, role, lang, micOnly, q } = req.query;
  if (game && game !== 'ALL') {
    items = items.filter((p) => p.game.toLowerCase() === String(game).toLowerCase());
  }
  if (region && region !== 'ALL') {
    items = items.filter((p) => p.region.toLowerCase() === String(region).toLowerCase());
  }
  if (maxPing && Number(maxPing) > 0) {
    items = items.filter((p) => Number(p.avgPing) <= Number(maxPing));
  }
  if (role && role !== 'ALL') {
    items = items.filter((p) => p.role.toLowerCase() === String(role).toLowerCase());
  }
  if (lang && lang !== 'ALL') {
    items = items.filter((p) => Array.isArray(p.languages) && p.languages.includes(String(lang)));
  }
  if (micOnly === 'true') {
    items = items.filter((p) => p.mic === true);
  }
  if (q && String(q).trim()) {
    const term = String(q).trim().toLowerCase();
    items = items.filter(
      (p) =>
        p.gamerTag.toLowerCase().includes(term) ||
        p.mode.toLowerCase().includes(term) ||
        p.rank.toLowerCase().includes(term) ||
        p.note.toLowerCase().includes(term)
    );
  }

  res.json({ items });
});

app.post('/api/lfg', (req, res) => {
  const { gamerTag, epicOrDiscord, game, mode, region, rank, avgPing, role, mic, languages, note } = req.body || {};

  if (!gamerTag || !game || !rank) {
    return res.status(400).json({ error: 'gamerTag, game, and rank are required' });
  }

  let created = null;
  updateDb((db) => {
    created = {
      id: `lfg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      gamerTag: String(gamerTag).trim().slice(0, 32),
      epicOrDiscord: String(epicOrDiscord || gamerTag).trim().slice(0, 48),
      game: String(game).trim(),
      mode: String(mode || 'Ranked Duo').trim().slice(0, 40),
      region: String(region || 'EU').trim(),
      rank: String(rank).trim().slice(0, 24),
      avgPing: Math.max(1, Math.min(300, Number(avgPing) || 30)),
      role: String(role || 'Fragger').trim(),
      mic: Boolean(mic),
      languages: Array.isArray(languages) && languages.length > 0 ? languages : ['RU', 'EN'],
      isProBoosted: Boolean(db.profile?.isPro),
      note: String(note || '').trim().slice(0, 180),
      requestsCount: 0,
      createdAt: new Date().toISOString(),
    };
    db.lfgPosts.unshift(created);
    return db;
  });

  res.status(201).json({ item: created });
});

app.post('/api/lfg/:id/request', (req, res) => {
  const { id } = req.params;
  let updated = null;

  updateDb((db) => {
    const post = db.lfgPosts.find((p) => p.id === id);
    if (post) {
      post.requestsCount = (post.requestsCount || 0) + 1;
      updated = post;
    }
    return db;
  });

  if (!updated) {
    return res.status(404).json({ error: 'LFG post not found' });
  }
  res.json({ item: updated, contact: updated.epicOrDiscord });
});

app.delete('/api/lfg/:id', (req, res) => {
  const { id } = req.params;
  let removed = false;

  updateDb((db) => {
    const before = db.lfgPosts.length;
    db.lfgPosts = db.lfgPosts.filter((p) => p.id !== id);
    removed = db.lfgPosts.length < before;
    return db;
  });

  if (!removed) {
    return res.status(404).json({ error: 'LFG post not found' });
  }
  res.json({ ok: true, id });
});

// Tournaments routes
app.get('/api/tournaments', (_req, res) => {
  const db = readDb();
  res.json({ items: db.tournaments });
});

app.post('/api/tournaments', (req, res) => {
  const { title, game, region, format, entryFee, prizePool, maxSlots, startsIn, rulesEn, rulesRu, isProOnly } =
    req.body || {};

  if (!title || !game) {
    return res.status(400).json({ error: 'title and game are required' });
  }

  let created = null;
  updateDb((db) => {
    created = {
      id: `tour-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: String(title).trim().slice(0, 64),
      game: String(game).trim(),
      region: String(region || 'EU').trim(),
      format: String(format || 'Duo · Custom').trim().slice(0, 40),
      entryFee: String(entryFee || 'FREE').trim().slice(0, 16),
      prizePool: String(prizePool || '$25').trim().slice(0, 24),
      maxSlots: Math.max(4, Math.min(128, Number(maxSlots) || 32)),
      participants: [db.profile?.gamerTag || 'HostPlayer'],
      startsIn: String(startsIn || '2h 00m').trim().slice(0, 24),
      rulesEn: String(rulesEn || 'Standard competitive rules. Check-in 10 mins prior.').trim().slice(0, 240),
      rulesRu: String(rulesRu || 'Стандартные соревновательные правила. Чек-ин за 10 минут.').trim().slice(0, 240),
      isProOnly: Boolean(isProOnly),
      status: 'open',
    };
    db.tournaments.unshift(created);
    return db;
  });

  res.status(201).json({ item: created });
});

app.post('/api/tournaments/:id/join', (req, res) => {
  const { id } = req.params;
  let result = null;
  let errorMsg = null;

  updateDb((db) => {
    const tour = db.tournaments.find((t) => t.id === id);
    if (!tour) {
      errorMsg = 'Tournament not found';
      return db;
    }

    const tag = (req.body?.gamerTag || db.profile?.gamerTag || 'Player').trim();
    const alreadyIn = tour.participants.includes(tag);

    if (alreadyIn) {
      tour.participants = tour.participants.filter((p) => p !== tag);
      result = { item: tour, joined: false };
    } else {
      if (tour.isProOnly && !db.profile?.isPro) {
        errorMsg = 'PRO_REQUIRED';
        return db;
      }
      if (tour.participants.length >= tour.maxSlots) {
        errorMsg = 'TOURNAMENT_FULL';
        return db;
      }
      tour.participants.push(tag);
      result = { item: tour, joined: true };
    }
    return db;
  });

  if (errorMsg === 'Tournament not found') {
    return res.status(404).json({ error: errorMsg });
  }
  if (errorMsg === 'PRO_REQUIRED') {
    return res.status(403).json({ error: 'PRO membership required for this tournament', code: 'PRO_REQUIRED' });
  }
  if (errorMsg === 'TOURNAMENT_FULL') {
    return res.status(409).json({ error: 'Tournament is full', code: 'TOURNAMENT_FULL' });
  }
  res.json(result);
});

// Sessions / Rank Tracker routes
app.get('/api/sessions', (_req, res) => {
  const db = readDb();
  res.json({ items: db.sessions });
});

app.post('/api/sessions', (req, res) => {
  const { date, game, mode, rankDelta, kills, placement, avgPing, result, note } = req.body || {};

  let created = null;
  updateDb((db) => {
    const delta = Number(rankDelta) || 0;
    created = {
      id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: String(date || new Date().toISOString().slice(0, 10)),
      game: String(game || db.profile?.mainGame || 'Fortnite'),
      mode: String(mode || 'Ranked Duo').slice(0, 32),
      rankDelta: delta,
      kills: Math.max(0, Number(kills) || 0),
      placement: Math.max(1, Number(placement) || 1),
      avgPing: Math.max(1, Math.min(300, Number(avgPing) || db.profile?.avgPing || 25)),
      result: result === 'loss' || delta < 0 ? 'loss' : 'win',
      note: String(note || '').trim().slice(0, 120),
    };
    db.sessions.push(created);
    return db;
  });

  res.status(201).json({ item: created });
});

app.delete('/api/sessions/:id', (req, res) => {
  const { id } = req.params;
  let removed = false;

  updateDb((db) => {
    const before = db.sessions.length;
    db.sessions = db.sessions.filter((s) => s.id !== id);
    removed = db.sessions.length < before;
    return db;
  });

  if (!removed) {
    return res.status(404).json({ error: 'Session not found' });
  }
  res.json({ ok: true, id });
});

// Profile routes
app.get('/api/profile', (_req, res) => {
  const db = readDb();
  res.json({ profile: db.profile });
});

app.put('/api/profile', (req, res) => {
  const { gamerTag, epicOrDiscord, mainGame, region, rank, avgPing, mic, bio } = req.body || {};
  let updated = null;

  updateDb((db) => {
    db.profile = {
      ...db.profile,
      ...(gamerTag ? { gamerTag: String(gamerTag).trim().slice(0, 32) } : {}),
      ...(epicOrDiscord ? { epicOrDiscord: String(epicOrDiscord).trim().slice(0, 48) } : {}),
      ...(mainGame ? { mainGame: String(mainGame).trim() } : {}),
      ...(region ? { region: String(region).trim() } : {}),
      ...(rank ? { rank: String(rank).trim().slice(0, 24) } : {}),
      ...(avgPing !== undefined ? { avgPing: Math.max(1, Math.min(300, Number(avgPing) || 25)) } : {}),
      ...(mic !== undefined ? { mic: Boolean(mic) } : {}),
      ...(bio !== undefined ? { bio: String(bio).trim().slice(0, 200) } : {}),
    };
    updated = db.profile;
    return db;
  });

  res.json({ profile: updated });
});

app.post('/api/profile/upgrade-pro', (req, res) => {
  const enable = req.body?.enable;
  let updated = null;

  updateDb((db) => {
    db.profile.isPro = typeof enable === 'boolean' ? enable : !db.profile.isPro;
    updated = db.profile;
    return db;
  });

  res.json({ profile: updated });
});

// Payments & Webhook routes
app.get('/api/payments/config', (_req, res) => {
  const cfg = getPaymentConfig();
  res.json({
    mode: cfg.mode,
    providers: cfg.providers,
    botUsername: cfg.botUsername,
  });
});

app.get('/api/payments/orders', (_req, res) => {
  const db = readDb();
  res.json({ items: db.orders || [] });
});

app.post('/api/payments/create-checkout', async (req, res) => {
  const { plan = 'pro', provider = 'stripe', gamerTag } = req.body || {};
  const cfg = getPaymentConfig();

  const normalizedPlan = plan === 'creator' ? 'creator' : 'pro';
  const normalizedProvider = ['stripe', 'lemonsqueezy', 'yookassa', 'telegram'].includes(provider)
    ? provider
    : 'stripe';

  const amountDisplay =
    normalizedPlan === 'creator'
      ? normalizedProvider === 'yookassa'
        ? '1 900 ₽'
        : '$19.00'
      : normalizedProvider === 'yookassa'
      ? '490 ₽'
      : '$4.99';

  let createdOrder = null;
  updateDb((db) => {
    db.orders = db.orders || [];
    createdOrder = {
      id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      plan: normalizedPlan,
      provider: normalizedProvider,
      gamerTag: String(gamerTag || db.profile?.gamerTag || 'Player').trim(),
      amountDisplay,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    db.orders.unshift(createdOrder);
    return db;
  });

  let rawUrl = null;
  if (normalizedPlan === 'creator' && cfg.urls.creator) {
    rawUrl = cfg.urls.creator;
  } else if (normalizedProvider === 'stripe' && cfg.urls.stripe) {
    rawUrl = cfg.urls.stripe;
  } else if (normalizedProvider === 'lemonsqueezy' && cfg.urls.lemonsqueezy) {
    rawUrl = cfg.urls.lemonsqueezy;
  } else if (normalizedProvider === 'yookassa' && cfg.urls.yookassa) {
    rawUrl = cfg.urls.yookassa;
  } else if (normalizedProvider === 'telegram' && cfg.botUsername) {
    rawUrl = `https://t.me/${cfg.botUsername}?start=pro_${createdOrder.id}`;
  }

  const isLive = Boolean(
    rawUrl &&
      (normalizedProvider !== 'telegram' || cfg.providers.telegram)
  );

  const checkoutUrl = isLive ? buildCheckoutUrl(rawUrl, createdOrder) : null;

  await notifyTelegramAdmin(
    `🛒 <b>New CLUTCHQ Checkout</b>\nPlayer: <code>${createdOrder.gamerTag}</code>\nPlan: <b>${createdOrder.plan.toUpperCase()}</b> (${createdOrder.amountDisplay})\nProvider: ${createdOrder.provider}\nMode: ${isLive ? 'LIVE' : 'DEMO'}`
  );

  res.status(201).json({
    mode: isLive ? 'live' : 'demo',
    checkoutUrl,
    order: createdOrder,
    envHint:
      normalizedPlan === 'creator'
        ? 'CREATOR_CHECKOUT_URL'
        : normalizedProvider === 'yookassa'
        ? 'YOOKASSA_PRO_URL'
        : normalizedProvider === 'lemonsqueezy'
        ? 'LEMONSQUEEZY_PRO_URL'
        : normalizedProvider === 'telegram'
        ? 'TELEGRAM_BOT_TOKEN'
        : 'STRIPE_PRO_URL',
  });
});

app.post('/api/webhooks/payments', async (req, res) => {
  const expectedSecret = process.env.WEBHOOK_SECRET || 'dev-webhook-secret';
  const providedSecret = req.get('x-webhook-secret') || '';

  if (providedSecret !== expectedSecret) {
    return res.status(401).json({ error: 'Invalid webhook secret' });
  }

  const { orderId, gamerTag, plan = 'pro', provider = 'webhook' } = req.body || {};

  let updatedOrder = null;
  let updatedProfile = null;

  updateDb((db) => {
    db.orders = db.orders || [];
    if (orderId) {
      updatedOrder = db.orders.find((o) => o.id === orderId) || null;
    }

    if (updatedOrder) {
      updatedOrder.status = 'paid';
      updatedOrder.paidAt = new Date().toISOString();
    } else {
      updatedOrder = {
        id: orderId || `ord-${Date.now()}`,
        plan,
        provider,
        gamerTag: String(gamerTag || db.profile?.gamerTag || 'Player'),
        amountDisplay: plan === 'creator' ? '$19.00' : '$4.99',
        status: 'paid',
        createdAt: new Date().toISOString(),
        paidAt: new Date().toISOString(),
      };
      db.orders.unshift(updatedOrder);
    }

    db.profile.isPro = true;
    updatedProfile = db.profile;
    return db;
  });

  await notifyTelegramAdmin(
    `💸 <b>CLUTCHQ Payment Confirmed!</b>\nOrder: <code>${updatedOrder.id}</code>\nPlayer: <code>${updatedOrder.gamerTag}</code>\nPlan: <b>${updatedOrder.plan.toUpperCase()}</b>`
  );

  res.json({ ok: true, order: updatedOrder, profile: updatedProfile });
});

app.post('/api/telegram/webhook', async (req, res) => {
  const expectedSecret = (process.env.WEBHOOK_SECRET || '').trim();
  if (expectedSecret) {
    const providedSecret = req.get('x-telegram-bot-api-secret-token') || '';
    if (providedSecret !== expectedSecret) {
      return res.status(401).json({ error: 'Invalid Telegram webhook secret' });
    }
  }

  try {
    await handleTelegramUpdate(req.body);
  } catch (err) {
    console.error('Telegram webhook error:', err instanceof Error ? err.message : err);
  }

  res.json({ ok: true });
});

// Serve production static bundle if built
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`CLUTCHQ server running on http://0.0.0.0:${PORT}`);
});
