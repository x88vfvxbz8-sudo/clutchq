# CLUTCHQ — Launch, Deployment & Monetization Playbook (RU / EN)

**CLUTCHQ** is a ready-to-launch competitive gaming web platform (Ranked LFG + Micro-Tournaments/Scrims + Rank Progress Tracker + Shareable Flex Cards) built with React 19, TypeScript, Tailwind CSS v4, and Node.js/Express.

---

## 1. Local Startup / Запуск локально

```bash
# 1. Install dependencies (already done)
npm install

# 2. Run in development mode (Express API :3001 + Vite HMR :5173)
npm run dev

# 3. Or build & run production bundle on http://localhost:3001
npm run build
npm start
```

---

## 2. 10-Minute Cloud Deployment / Деплой за 10 минут

### Option A: Railway / Render (Fastest)
1. Push this folder to a GitHub repository.
2. Create a new **Web Service** on [Railway](https://railway.app) or [Render](https://render.com).
3. Set Build Command: `npm install && npm run build`
4. Set Start Command: `npm start`
5. Attach a persistent volume to `/app/server/data` (or upgrade `server/store.js` to PostgreSQL / Supabase once traffic exceeds 1,000 DAU).

### Option B: Own VPS (Ubuntu + PM2 + Nginx)
```bash
npm install
npm run build
npm install -g pm2
pm2 start server/index.js --name clutchq
pm2 save
```
Point your domain (`clutchq.gg` or similar) via Cloudflare + Nginx reverse proxy to `localhost:3001`.

---

## 3. Connecting Real Payments / Подключение реальных оплат

Currently `POST /api/profile/upgrade-pro` toggles a demo PRO pass so you can test and pitch the product immediately. To accept real money:

### Global Audience (USD / EUR — $4.99/mo PRO, $19/mo Creator)
- **LemonSqueezy** or **Stripe Checkout**:
  1. Create two subscription products (`CLUTCHQ PRO $4.99/mo`, `CREATOR $19/mo`).
  2. Replace the demo button in `src/components/ProPricingView.tsx` with a redirect to your Checkout URL passing `?checkout[custom][user_id]=...`.
  3. Add `POST /api/webhooks/stripe` (or `/api/webhooks/lemonsqueezy`) in `server/index.js` to verify the webhook signature and set `user.isPro = true`.

### CIS Audience (RUB / KZT — 490 ₽/мес)
- **YooKassa (ЮKassa)** or **Telegram Tribute / Lava**:
  1. Create a recurring payment link or API invoice.
  2. On payment webhook callback, update `isPro = true` for that user.

---

## 4. How to Grow & Monetize (Playbook) / Как раскрутить до денег

1. **Viral Loop #1 — TikTok / YouTube Shorts Flex Cards:**
   - The Rank Tracker generates a **1200×630 PNG Flex Card** with the player's rank, K/D, avg ping, and `CLUTCHQ.GG` watermark.
   - Run a TikTok/Shorts channel posting 15-second Fortnite/Valorant clutch clips with the Flex Card overlay and *"Ищу дуо с пингом <25ms — ссылка в профиле"*.
2. **Viral Loop #2 — Free Weekend Zone Wars / Box-Fight Cups ($50 prize):**
   - Cost to acquire 64 active competitive players = $50 prize pool (~$0.78 per player).
   - Require registration on CLUTCHQ + Discord join.
3. **Monetization Math:**
   - 5,000 MAU free players -> 4% convert to **PRO ($4.99/mo)** = **$1,000 MRR**.
   - 50 streamers/communities on **CREATOR ($19/mo)** + 10% tournament entry rake = **+$1,500–$3,000/mo**.
   - Once you hit **$3k–$5k MRR** with steady organic TikTok traffic, SaaS marketplaces (Acquire.com / Flippa) typically value profitable niche communities at **24×–36× monthly profit ($70k–$150k+ exit)**.
