import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

/**
 * Lightweight zero-dependency .env loader.
 * Reads .env from project root if present without overriding existing process.env vars.
 */
export function loadEnvFile() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;

    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

loadEnvFile();

export function getPaymentConfig() {
  const stripeUrl = (process.env.STRIPE_PRO_URL || '').trim();
  const lemonUrl = (process.env.LEMONSQUEEZY_PRO_URL || '').trim();
  const yookassaUrl = (process.env.YOOKASSA_PRO_URL || '').trim();
  const creatorUrl = (process.env.CREATOR_CHECKOUT_URL || '').trim();
  const botUsername = (process.env.TELEGRAM_BOT_USERNAME || 'clutchq_bot').trim();

  const providers = {
    stripe: Boolean(stripeUrl),
    lemonsqueezy: Boolean(lemonUrl),
    yookassa: Boolean(yookassaUrl),
    creator: Boolean(creatorUrl),
    telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN),
  };

  const hasAnyLiveCheckout = providers.stripe || providers.lemonsqueezy || providers.yookassa;

  return {
    mode: hasAnyLiveCheckout ? 'live' : 'demo',
    providers,
    botUsername,
    urls: {
      stripe: stripeUrl,
      lemonsqueezy: lemonUrl,
      yookassa: yookassaUrl,
      creator: creatorUrl,
    },
  };
}

export function buildCheckoutUrl(baseUrl, order) {
  if (!baseUrl) return null;
  const separator = baseUrl.includes('?') ? '&' : '?';
  const params = new URLSearchParams({
    order_id: order.id,
    gamer_tag: order.gamerTag,
    plan: order.plan,
  });
  return `${baseUrl}${separator}${params.toString()}`;
}

export async function notifyTelegramAdmin(text) {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatId = (process.env.TELEGRAM_ADMIN_CHAT_ID || '').trim();
  if (!token || !chatId) return;

  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
      }),
    });
  } catch {
    // Ignore transient Telegram API errors so payment flow never fails
  }
}
