import { readDb, updateDb } from './store.js';

function getBotToken() {
  return (process.env.TELEGRAM_BOT_TOKEN || '').trim();
}

function getPublicUrl() {
  return (process.env.PUBLIC_URL || 'https://clutchq-web-production.up.railway.app').replace(/\/$/, '');
}

async function tgSend(method, payload) {
  const token = getBotToken();
  if (!token) throw new Error('TELEGRAM_BOT_TOKEN is not configured');

  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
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

function mainMenuKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: '🔍 LFG Тиммейты', callback_data: 'menu:lfg' },
        { text: '🏆 Турниры', callback_data: 'menu:tours' },
      ],
      [
        { text: '👑 CLUTCHQ PRO', callback_data: 'menu:pro' },
        { text: '🌐 Открыть сайт', url: getPublicUrl() },
      ],
    ],
  };
}

function sortLfgPosts(posts) {
  return [...posts].sort((a, b) => {
    if (Boolean(a.isProBoosted) !== Boolean(b.isProBoosted)) {
      return a.isProBoosted ? -1 : 1;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

async function sendWelcome(chatId, firstName) {
  const text =
    `Привет, <b>${firstName || 'игрок'}</b>! Это бот платформы <b>CLUTCHQ</b>.\n\n` +
    `Команды:\n` +
    `• /lfg — топ активных тиммейтов по пингу\n` +
    `• /post <code>Fortnite | Unreal | 22 | Ищу IGL</code> — кинуть анкету на сайт\n` +
    `• /tournaments — список турниров с записью в 1 клик\n` +
    `• /pro — доступ к CLUTCHQ PRO`;

  await tgSend('sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    reply_markup: mainMenuKeyboard(),
  });
}

async function sendLfgList(chatId) {
  const db = readDb();
  const top = sortLfgPosts(db.lfgPosts || []).slice(0, 5);
  if (top.length === 0) {
    await tgSend('sendMessage', { chat_id: chatId, text: 'Пока нет активных LFG-анкет.' });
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

  await tgSend('sendMessage', {
    chat_id: chatId,
    text: `<b>🎯 Топ LFG-анкет прямо сейчас:</b>\n\n${lines.join('\n\n')}`,
    parse_mode: 'HTML',
    reply_markup: {
      inline_keyboard: [[{ text: '🌐 Все анкеты на сайте', url: getPublicUrl() }]],
    },
  });
}

async function sendTournamentsList(chatId) {
  const db = readDb();
  const list = (db.tournaments || []).slice(0, 5);
  if (list.length === 0) {
    await tgSend('sendMessage', { chat_id: chatId, text: 'Открытых турниров пока нет.' });
    return;
  }

  for (const tour of list) {
    const text =
      `🏆 <b>${tour.title}</b>\n` +
      `Игра: ${tour.game} (${tour.region}) · ${tour.format}\n` +
      `Призовой: <b>${tour.prizePool}</b> · Вход: <b>${tour.entryFee}</b>\n` +
      `Слоты: ${tour.participants.length}/${tour.maxSlots} · Старт: ${tour.startsIn}`;

    await tgSend('sendMessage', {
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
      : `Сейчас включён демо-режим: активируй демо PRO на сайте во вкладке PRO!`);

  const keyboard = payLink
    ? { inline_keyboard: [[{ text: '💳 Оплатить PRO', url: payLink }]] }
    : { inline_keyboard: [[{ text: '🌐 Открыть вкладку PRO', url: getPublicUrl() }]] };

  await tgSend('sendMessage', {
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
  const avgPing = Math.max(1, Math.min(300, Number(parts[2]) || 25));
  const note = (parts[3] || 'Ищу напарника для ranked игр').slice(0, 180);
  const tag = from.username ? `@${from.username}` : from.first_name || 'TG_Player';

  let created = null;
  updateDb((db) => {
    created = {
      id: `lfg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      gamerTag: tag.replace(/^@/, '').slice(0, 32),
      epicOrDiscord: `TG: ${tag}`.slice(0, 48),
      game,
      mode: 'Ranked Duo',
      region: 'EU',
      rank: rank.slice(0, 24),
      avgPing,
      role: 'Fragger',
      mic: true,
      languages: ['RU', 'EN'],
      isProBoosted: false,
      note,
      requestsCount: 0,
      createdAt: new Date().toISOString(),
    };
    db.lfgPosts.unshift(created);
    return db;
  });

  await tgSend('sendMessage', {
    chat_id: chatId,
    text: `✅ Анкета опубликована на сайте CLUTCHQ!\nНик: <b>${created.gamerTag}</b> · ${created.game} (${created.rank}, ${created.avgPing}ms)`,
    parse_mode: 'HTML',
    reply_markup: {
      inline_keyboard: [[{ text: '🌐 Посмотреть на сайте', url: getPublicUrl() }]],
    },
  });
}

function toggleTournamentMember(tourId, gamerTag) {
  let result = null;
  let errorCode = null;

  updateDb((db) => {
    const tour = (db.tournaments || []).find((t) => t.id === tourId);
    if (!tour) {
      errorCode = 'NOT_FOUND';
      return db;
    }

    const alreadyIn = tour.participants.includes(gamerTag);
    if (alreadyIn) {
      tour.participants = tour.participants.filter((p) => p !== gamerTag);
      result = { joined: false, count: tour.participants.length, max: tour.maxSlots };
    } else {
      if (tour.isProOnly && !db.profile?.isPro) {
        errorCode = 'PRO_REQUIRED';
        return db;
      }
      if (tour.participants.length >= tour.maxSlots) {
        errorCode = 'TOURNAMENT_FULL';
        return db;
      }
      tour.participants.push(gamerTag);
      result = { joined: true, count: tour.participants.length, max: tour.maxSlots };
    }
    return db;
  });

  return { result, errorCode };
}

export async function handleTelegramUpdate(update) {
  if (!update || typeof update !== 'object') return;

  if (update.message && update.message.text) {
    const msg = update.message;
    const chatId = msg.chat.id;
    const text = msg.text.trim();
    const from = msg.from || {};
    const username = from.username ? `@${from.username}` : from.first_name || 'Player';

    if (text.startsWith('/start')) {
      const arg = text.split(/\s+/)[1] || '';
      if (arg.startsWith('pro_')) {
        await sendProInfo(chatId, username);
      } else {
        await sendWelcome(chatId, from.first_name);
      }
    } else if (text.startsWith('/lfg')) {
      await sendLfgList(chatId);
    } else if (text.startsWith('/tournaments')) {
      await sendTournamentsList(chatId);
    } else if (text.startsWith('/pro')) {
      await sendProInfo(chatId, username);
    } else if (text.startsWith('/post')) {
      const args = text.replace(/^\/post(@\w+)?\s*/, '');
      if (!args) {
        await tgSend('sendMessage', {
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
      await tgSend('answerCallbackQuery', { callback_query_id: cb.id });
      await sendLfgList(chatId);
    } else if (data === 'menu:tours' && chatId) {
      await tgSend('answerCallbackQuery', { callback_query_id: cb.id });
      await sendTournamentsList(chatId);
    } else if (data === 'menu:pro' && chatId) {
      await tgSend('answerCallbackQuery', { callback_query_id: cb.id });
      await sendProInfo(chatId, tag);
    } else if (data.startsWith('join:')) {
      const tourId = data.slice(5);
      const { result, errorCode } = toggleTournamentMember(tourId, tag);
      if (errorCode) {
        const msg =
          errorCode === 'PRO_REQUIRED'
            ? '👑 Нужен CLUTCHQ PRO!'
            : errorCode === 'TOURNAMENT_FULL'
            ? 'Мест больше нет!'
            : 'Турнир не найден';
        await tgSend('answerCallbackQuery', {
          callback_query_id: cb.id,
          text: msg,
          show_alert: true,
        });
      } else {
        await tgSend('answerCallbackQuery', {
          callback_query_id: cb.id,
          text: result.joined
            ? `✅ Ты записан в турнир! (${result.count}/${result.max})`
            : `🚪 Ты вышел из списка (${result.count}/${result.max})`,
          show_alert: true,
        });
      }
    }
  }
}
