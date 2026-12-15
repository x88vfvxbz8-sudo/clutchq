import { loadEnvFile } from '../server/payments.js';

loadEnvFile();

const TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
const API_URL = (process.env.CLUTCHQ_API_URL || 'http://localhost:3001').replace(/\/$/, '');
const PUBLIC_URL = (process.env.PUBLIC_URL || API_URL).replace(/\/$/, '');

if (process.argv.includes('--check')) {
  console.log(
    JSON.stringify({
      ok: true,
      service: 'clutchq-telegram-bot',
      hasToken: Boolean(TOKEN),
      apiUrl: API_URL,
    })
  );
  process.exit(0);
}

if (!TOKEN) {
  console.log('============================================================');
  console.log('CLUTCHQ Telegram Bot — TELEGRAM_BOT_TOKEN не задан / missing');
  console.log('------------------------------------------------------------');
  console.log('Как запустить за 30 секунд (RU):');
  console.log('1. Открой @BotFather в Telegram -> /newbot');
  console.log('2. Скопируй токен и вставь в файл .env как TELEGRAM_BOT_TOKEN=...');
  console.log('3. Запусти: npm run bot');
  console.log('');
  console.log('Quick start (EN):');
  console.log('1. Message @BotFather -> /newbot -> copy token into .env');
  console.log('2. Run: npm run bot');
  console.log('============================================================');
  process.exit(0);
}

const TG_API = `https://api.telegram.org/bot${TOKEN}`;

async function tgCall(method, payload) {
  const res = await fetch(`${TG_API}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!data.ok) {
    throw new Error(`Telegram ${method} failed: ${data.description || res.status}`);
  }
  return data.result;
}

async function apiGet(path) {
  const res = await fetch(`${API_URL}${path}`);
  if (!res.ok) throw new Error(`API GET ${path} failed (${res.status})`);
  return res.json();
}

async function apiPost(path, body) {
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `API POST ${path} failed`);
    err.code = data.code;
    throw err;
  }
  return data;
}

function mainMenuKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: '🔍 LFG Тиммейты', callback_data: 'menu:lfg' },
        { text: '🏆 Турниры', callback_data: 'menu:tours' },
      ],
      [
        { text: '👑 CLUTCHQ PRO', callback_data: 'menu:pro' },
        { text: '🌐 Открыть сайт', url: PUBLIC_URL },
      ],
    ],
  };
}

async function sendWelcome(chatId, firstName) {
  const text =
    `Привет, <b>${firstName || 'игрок'}</b>! Это бот платформы <b>CLUTCHQ</b>.\n\n` +
    `Команды:\n` +
    `• /lfg — топ активных тиммейтов по пингу\n` +
    `• /post <code>Fortnite | Unreal | 22 | Ищу IGL</code> — кинуть анкету на сайт\n` +
    `• /tournaments — список турниров с записью в 1 клик\n` +
    `• /pro — доступ к CLUTCHQ PRO`;

  await tgCall('sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    reply_markup: mainMenuKeyboard(),
  });
}

async function sendLfgList(chatId) {
  const { items } = await apiGet('/api/lfg');
  const top = (items || []).slice(0, 5);
  if (top.length === 0) {
    await tgCall('sendMessage', { chat_id: chatId, text: 'Пока нет активных LFG-анкет.' });
    return;
  }

  const lines = top.map((p, idx) => {
    const boost = p.isProBoosted ? '🔥 [PRO] ' : '';
    return (
      `${idx + 1}. ${boost}<b>${p.gamerTag}</b> — ${p.game} (${p.rank}, ${p.avgPing}ms, ${p.role})\n` +
      `   Контакт: <code>${p.epicOrDiscord}</code>\n` +
      `   ${p.note || ''}`
    );
  });

  await tgCall('sendMessage', {
    chat_id: chatId,
    text: `<b>🎯 Топ LFG-анкет прямо сейчас:</b>\n\n${lines.join('\n\n')}`,
    parse_mode: 'HTML',
    reply_markup: {
      inline_keyboard: [[{ text: '🌐 Все анкеты на сайте', url: PUBLIC_URL }]],
    },
  });
}

async function sendTournamentsList(chatId) {
  const { items } = await apiGet('/api/tournaments');
  const list = (items || []).slice(0, 5);
  if (list.length === 0) {
    await tgCall('sendMessage', { chat_id: chatId, text: 'Открытых турниров пока нет.' });
    return;
  }

  for (const tour of list) {
    const text =
      `🏆 <b>${tour.title}</b>\n` +
      `Игра: ${tour.game} (${tour.region}) · ${tour.format}\n` +
      `Призовой: <b>${tour.prizePool}</b> · Вход: <b>${tour.entryFee}</b>\n` +
      `Слоты: ${tour.participants.length}/${tour.maxSlots} · Старт: ${tour.startsIn}`;

    await tgCall('sendMessage', {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [{ text: '✅ Записаться / Выйти', callback_data: `join:${tour.id}` }],
        ],
      },
    });
  }
}

async function sendProInfo(chatId, username) {
  const payLink =
    (process.env.YOOKASSA_PRO_URL || '').trim() ||
    (process.env.LEMONSQUEEZY_PRO_URL || '').trim() ||
    (process.env.STRIPE_PRO_URL || '').trim();

  const text =
    `👑 <b>CLUTCHQ PRO (490 ₽ / $4.99 в мес)</b>\n\n` +
    `• Закрепление твоей LFG-анкеты в ТОПе доски\n` +
    `• Доступ к закрытым призовым турнирам\n` +
    `• Фильтр тиммейтов по низкому пингу и микро\n\n` +
    (payLink
      ? `Нажми кнопку ниже для оплаты (укажи тег <code>${username}</code>).`
      : `Сейчас включен демо-режим: активируй демо PRO на сайте во вкладке PRO!`);

  const keyboard = payLink
    ? { inline_keyboard: [[{ text: '💳 Оплатить PRO', url: payLink }]] }
    : { inline_keyboard: [[{ text: '🌐 Открыть вкладку PRO', url: PUBLIC_URL }]] };

  await tgCall('sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    reply_markup: keyboard,
  });
}

async function handlePostCommand(chatId, from, rawArgs) {
  const parts = rawArgs.split('|').map((s) => s.trim());
  const game = parts[0] || 'Fortnite';
  const rank = parts[1] || 'Diamond';
  const avgPing = Number(parts[2]) || 25;
  const note = parts[3] || 'Ищу напарника для ranked игр';
  const tag = from.username ? `@${from.username}` : from.first_name || 'TG_Player';

  const { item } = await apiPost('/api/lfg', {
    gamerTag: tag.replace(/^@/, ''),
    epicOrDiscord: `TG: ${tag}`,
    game,
    mode: 'Ranked Duo',
    region: 'EU',
    rank,
    avgPing,
    role: 'Fragger',
    mic: true,
    languages: ['RU', 'EN'],
    note,
  });

  await tgCall('sendMessage', {
    chat_id: chatId,
    text: `✅ Анкета опубликована на сайте CLUTCHQ!\nНик: <b>${item.gamerTag}</b> · ${item.game} (${item.rank}, ${item.avgPing}ms)`,
    parse_mode: 'HTML',
  });
}

async function handleUpdate(update) {
  if (update.message && update.message.text) {
    const msg = update.message;
    const chatId = msg.chat.id;
    const text = msg.text.trim();
    const from = msg.from || {};
    const username = from.username ? `@${from.username}` : from.first_name || 'Player';

    if (text.startsWith('/start')) {
      await sendWelcome(chatId, from.first_name);
    } else if (text.startsWith('/lfg')) {
      await sendLfgList(chatId);
    } else if (text.startsWith('/tournaments')) {
      await sendTournamentsList(chatId);
    } else if (text.startsWith('/pro')) {
      await sendProInfo(chatId, username);
    } else if (text.startsWith('/post')) {
      const args = text.replace(/^\/post(@\w+)?\s*/, '');
      if (!args) {
        await tgCall('sendMessage', {
          chat_id: chatId,
          text: 'Формат: <code>/post Fortnite | Champion | 24 | Ищу фраггера на вечер</code>',
          parse_mode: 'HTML',
        });
      } else {
        await handlePostCommand(chatId, from, args);
      }
    }
    return;
  }

  if (update.callback_query) {
    const cb = update.callback_query;
    const data = cb.data || '';
    const chatId = cb.message?.chat?.id;
    const from = cb.from || {};
    const tag = from.username || from.first_name || `tg_${from.id}`;

    if (data === 'menu:lfg' && chatId) {
      await tgCall('answerCallbackQuery', { callback_query_id: cb.id });
      await sendLfgList(chatId);
    } else if (data === 'menu:tours' && chatId) {
      await tgCall('answerCallbackQuery', { callback_query_id: cb.id });
      await sendTournamentsList(chatId);
    } else if (data === 'menu:pro' && chatId) {
      await tgCall('answerCallbackQuery', { callback_query_id: cb.id });
      await sendProInfo(chatId, tag);
    } else if (data.startsWith('join:')) {
      const tourId = data.slice(5);
      try {
        const res = await apiPost(`/api/tournaments/${tourId}/join`, { gamerTag: tag });
        await tgCall('answerCallbackQuery', {
          callback_query_id: cb.id,
          text: res.joined ? '✅ Ты записан в турнир!' : '🚪 Ты вышел из списка',
          show_alert: true,
        });
      } catch (err) {
        const msg =
          err.code === 'PRO_REQUIRED'
            ? '👑 Нужен CLUTCHQ PRO!'
            : err.code === 'TOURNAMENT_FULL'
            ? 'Мест больше нет!'
            : err.message;
        await tgCall('answerCallbackQuery', {
          callback_query_id: cb.id,
          text: msg,
          show_alert: true,
        });
      }
    }
  }
}

async function pollLoop() {
  console.log(`CLUTCHQ Telegram Bot polling started -> API: ${API_URL}`);
  let offset = 0;

  while (true) {
    try {
      const updates = await tgCall('getUpdates', {
        offset,
        timeout: 25,
        allowed_updates: ['message', 'callback_query'],
      });
      for (const u of updates) {
        offset = u.update_id + 1;
        await handleUpdate(u).catch((err) => console.error('Update handler error:', err.message));
      }
    } catch (err) {
      console.error('Polling error:', err.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

pollLoop();
