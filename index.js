/* Snow Duel server: serves the Mini App, runs the Telegram bot and relays live duels over WebSocket.
   One small Node process. Settings come from environment variables (see .env.example). */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const { checkInitData, signInitData, groupSig } = require('./auth');
const { makeStore } = require('./store');
const { lang, tx } = require('./texts');
const { makeUsers, makeReminders } = require('./users');
const DAILY = require('./daily.js');

const env = process.env;
const PORT = +env.PORT || 8080;
const BOT_TOKEN = (env.BOT_TOKEN || '').trim();
const PUBLIC_URL = (env.PUBLIC_URL || '').trim().replace(/\/+$/, '');
const WEBAPP_URL = (env.WEBAPP_URL || PUBLIC_URL).trim().replace(/\/+$/, '');
const APP_SHORT_NAME = (env.APP_SHORT_NAME || '').trim();
const DEV_NO_AUTH = env.DEV_NO_AUTH === '1';
const WEBHOOK_SECRET = env.WEBHOOK_SECRET || (BOT_TOKEN ? crypto.createHash('sha256').update('wh:' + BOT_TOKEN).digest('hex').slice(0, 32) : '');
const ALLOWED_ORIGINS = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
const WEB_DIR = __dirname;
const store = makeStore(env);
const OWNERS = new Set((env.OWNER_ID || '').split(/[\s,]+/).filter(Boolean));
const users = makeUsers(store, { tzOffset: env.REMIND_TZ_OFFSET });
const REMIND_HOUR = Math.max(0, Math.min(23, parseInt(env.REMIND_HOUR || '18', 10) || 18));
const REMINDERS_ON = env.REMINDERS !== 'off';

if (!BOT_TOKEN && !DEV_NO_AUTH) console.warn('[setup] BOT_TOKEN is not set. The game page works, but the bot and online duels are off.');
if (DEV_NO_AUTH) console.warn('[setup] DEV_NO_AUTH=1: anyone can join duels without Telegram. Use this only on your own computer.');

/* ---------- helpers ---------- */
const CODE_RE = /^[A-HJ-NP-Z2-9]{5}$/;
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function makeCode() { let c = ''; const b = crypto.randomBytes(5); for (let i = 0; i < 5; i++) c += CODE_ABC[b[i] % CODE_ABC.length]; return c; }
function cleanName(s) {
  s = String(s || '').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩<>]/g, '').replace(/\s+/g, ' ').trim();
  if (/(https?:|www\.|t\.me|@|\.(com|ru|uz|net|org)\b)/i.test(s)) s = '';
  return s.slice(0, 14);
}
let BOT_USERNAME = env.BOT_USERNAME || '';
function appLink(param) {
  const u = BOT_USERNAME || 'your_bot';
  const q = param ? '?startapp=' + encodeURIComponent(param) : '';
  return APP_SHORT_NAME ? `https://t.me/${u}/${APP_SHORT_NAME}${q}` : `https://t.me/${u}${q || '?startapp'}`;
}
function parseGroupParam(p) {
  // r_CODE_g<chatId>_<sig>
  const m = /^r_([A-HJ-NP-Z2-9]{5})(?:_g(-?\d{1,20})_([A-Za-z0-9_-]{10}))?$/.exec(String(p || ''));
  if (!m) return null;
  const out = { code: m[1], group: null };
  if (m[2] && m[3] && groupSig(m[2], BOT_TOKEN) === m[3]) out.group = m[2];
  return out;
}

/* ---------- rooms ---------- */
const rooms = new Map();          // code -> room
const inlineByCode = new Map();   // code -> { id: inline_message_id, at }
const groupByCode = new Map();    // code -> { chat, at, lang }
let peerSeq = 1;

function roomOf(code) {
  let r = rooms.get(code);
  if (!r) { r = { code, players: [], watchers: new Set(), mids: new Map(), created: Date.now(), group: null, inline: null }; rooms.set(code, r); }
  return r;
}
function send(c, msg) { if (c && c.ws.readyState === 1) { try { c.ws.send(JSON.stringify(msg)); } catch (e) {} } }
function peerInfo(c, room) { return { peer: c.peer, host: room.players[0] === c, pres: c.pres, nm: c.nick, tg: !!c.user.real }; }
function others(room, c) { return [...room.players, ...room.watchers].filter(x => x !== c); }
function roomState(room, c) { return { t: 'room', code: room.code, you: c.peer, host: room.players[0] === c, watch: room.watchers.has(c), peers: room.players.map(p => peerInfo(p, room)), link: appLink('r_' + room.code), group: !!room.group }; }
function leave(c) {
  const room = c.room; if (!room) return;
  c.room = null;
  const wasHost = room.players[0] === c;
  room.players = room.players.filter(p => p !== c); room.watchers.delete(c);
  for (const o of others(room, null)) send(o, { t: 'peer-', peer: c.peer });
  if (wasHost && room.players[0]) send(room.players[0], { t: 'host' });
  if (!room.players.length && !room.watchers.size) rooms.delete(room.code);
  c.pres = {};
}
function join(c, code, create, groupParam) {
  if (!CODE_RE.test(code || '')) return send(c, { t: 'err', e: 'bad' });
  const exists = rooms.has(code);
  if (!exists && !create) return send(c, { t: 'err', e: 'none' });
  if (c.room) leave(c);
  const room = roomOf(code);
  if (room.players.some(p => p.user.id === c.user.id && !DEV_NO_AUTH)) {
    // same Telegram account opened twice: replace the old connection
    const old = room.players.find(p => p.user.id === c.user.id); leave(old); send(old, { t: 'err', e: 'elsewhere' });
  }
  if (groupParam && groupParam.code === code && groupParam.group) room.group = groupParam.group;
  if (!room.group && groupByCode.has(code)) room.group = groupByCode.get(code).chat;
  if (inlineByCode.has(code)) room.inline = inlineByCode.get(code).id;
  c.room = room; c.pres = {};
  if (room.players.length < 2) room.players.push(c); else room.watchers.add(c);
  send(c, roomState(room, c));
  for (const o of others(room, c)) send(o, { t: 'peer+', ...peerInfo(c, room), watch: room.watchers.has(c) });
}
const PRES_MAX = 2500;
function presence(c, d) {
  const room = c.room; if (!room || !d || typeof d !== 'object' || Array.isArray(d)) return;
  if (room.watchers.has(c)) return; // watchers only watch
  const s = JSON.stringify(d); if (s.length > PRES_MAX) return;
  for (const [k, v] of Object.entries(d)) { if (k.length > 12) continue; if (v === null) delete c.pres[k]; else c.pres[k] = v; }
  if (JSON.stringify(c.pres).length > PRES_MAX * 2) c.pres = {};
  for (const o of others(room, c)) send(o, { t: 'p', peer: c.peer, d });
}
const EMOTES = new Set(['hi', 'nice', 'oops', 'tea', 'snow', 'ny', 'gg', 'heart']);
function emote(c, k) {
  const room = c.room; if (!room || !EMOTES.has(k) || room.watchers.has(c)) return;
  const now = Date.now(); if (now - (c.emoT || 0) < 1500) return; c.emoT = now;
  for (const o of others(room, c)) send(o, { t: 'emo', peer: c.peer, k });
}
function result(c, m) {
  const room = c.room; if (!room || room.watchers.has(c) || !m || typeof m.mid !== 'string' || m.mid.length > 24) return;
  const w = m.w === 0 || m.w === 1 ? m.w : -1; if (w < 0) return;
  const s = Array.isArray(m.s) ? m.s.slice(0, 2).map(x => Math.max(0, Math.min(2, x | 0))) : [0, 0];
  let rec = room.mids.get(m.mid);
  if (!rec) { rec = { reports: new Map(), done: false, players: room.players.slice(), timer: null }; room.mids.set(m.mid, rec); if (room.mids.size > 30) room.mids.delete(room.mids.keys().next().value); }
  if (rec.done) return;
  rec.reports.set(c.peer, { w, s });
  const fin = () => {
    if (rec.done) return; rec.done = true; clearTimeout(rec.timer);
    const votes = [...rec.reports.values()]; const v = votes[0];
    if (votes.some(x => x.w !== v.w)) return; // the two phones disagree: do not record
    const ps = rec.players; if (ps.length < 2) return;
    finishDuel(room, ps[v.w], ps[1 - v.w], v.s[v.w], v.s[1 - v.w]).catch(e => console.warn('[duel] result:', e.message));
  };
  if (rec.reports.size >= 2) fin(); else rec.timer = setTimeout(fin, 8000);
}

/* ---------- group leaderboards ---------- */
async function groupAdd(chat, win, lose) {
  const key = 'g:' + chat + ':' + new Date().getFullYear();
  const b = (await store.get(key)) || { u: {} };
  const bump = (c, k) => { const id = String(c.user.id); const r = b.u[id] = b.u[id] || { n: '', w: 0, l: 0 }; r.n = c.nick || c.user.name || '?'; r[k]++; };
  bump(win, 'w'); bump(lose, 'l');
  await store.set(key, b);
}
async function groupTop(chat) {
  const b = (await store.get('g:' + chat + ':' + new Date().getFullYear())) || { u: {} };
  return Object.values(b.u).sort((x, y) => (y.w - x.w) || (x.l - y.l)).slice(0, 15);
}

/* ---------- the bot ---------- */
let bot = null;
async function finishDuel(room, W, L, a, b) {
  if (!bot) return;
  const wn = W.nick || W.user.name || '?', ln = L.nick || L.user.name || '?';
  const kb = { inline_keyboard: [[{ text: tx(lang(W.user.lang)).rematch, url: appLink('r_' + makeCode()) }]] };
  const real = W.user.real && L.user.real;
  if (real) users.rival({ id: W.user.id, nick: wn }, { id: L.user.id, nick: ln });
  if (room.group && real) {
    await groupAdd(room.group, W, L);
    const T = tx(groupByCode.get(room.code) ? groupByCode.get(room.code).lang : lang(W.user.lang));
    await bot.api.sendMessage(room.group, T.result(wn, ln, a, b), { reply_markup: { inline_keyboard: [[{ text: T.rematch, url: appLink(groupParamFor(room.group)) }]] } }).catch(() => {});
  }
  if (room.inline) {
    const T = tx(lang(W.user.lang));
    await bot.api.editMessageTextInline(room.inline, T.resultInline(wn, ln, a, b), { reply_markup: { inline_keyboard: [[{ text: T.rematch, url: appLink('r_' + room.code) }]] } }).catch(() => {});
  }
  if (!room.group && !room.inline && real) {
    for (const c of [W, L]) { const T = tx(lang(c.user.lang)); await bot.api.sendMessage(c.user.id, T.result(wn, ln, a, b), { reply_markup: kb }).catch(() => {}); }
  }
}
function groupParamFor(chat) { const code = makeCode(); groupByCode.set(code, { chat: String(chat), at: Date.now(), lang: 'uz' }); return `r_${code}_g${chat}_${groupSig(chat, BOT_TOKEN)}`; }
function duelArticle(code, name, l) {
  const T = tx(l);
  return {
    type: 'article', id: 'duel:' + code, title: T.inlineT, description: T.inlineD,
    thumbnail_url: WEBAPP_URL ? WEBAPP_URL + '/icon.png' : undefined,
    input_message_content: { message_text: T.duelInline(name) },
    reply_markup: { inline_keyboard: [[{ text: T.join, url: appLink('r_' + code) }]] }
  };
}
function dailyArticle(l) {
  const T = tx(l), d = DAILY.pick(), dt = DAILY.text(d, l);
  return {
    type: 'article', id: 'daily:' + d.key, title: T.dailyInlineT, description: dt.mod + ' · ' + dt.goal,
    thumbnail_url: WEBAPP_URL ? WEBAPP_URL + '/icon.png' : undefined,
    input_message_content: { message_text: T.dailyMsg(dt.title, dt.mod, dt.modD, dt.goal) },
    reply_markup: { inline_keyboard: [[{ text: T.play, url: appLink('daily') }]] }
  };
}
/* ---------- daily reminders and the owner's numbers ---------- */
function liveStats() {
  let duels = 0; for (const r of rooms.values()) if (r.players.length >= 2) duels++;
  return users.counts({ duels, store: store.kind });
}
function buildReminder(u, day, n) {
  const l = lang(u.l), T = tx(l);
  const d = new Date(day + 'T00:00:00Z'), idx = n != null ? n : Math.floor(d.getTime() / 86400e3);
  const ny = new Date(Date.UTC(d.getUTCFullYear() + 1, 0, 1)), left = Math.round((ny - d) / 86400e3);
  const play = WEBAPP_URL ? p => ({ text: T.play, web_app: { url: WEBAPP_URL + (p ? '/?p=' + encodeURIComponent(p) : '/') } }) : p => ({ text: T.play, url: appLink(p || '') });
  const offRow = [{ text: T.remOff, callback_data: 'rem:off' }];
  let text, rows;
  const kind = d.getUTCMonth() === 0 && d.getUTCDate() === 1 ? 'ny' : ['daily', 'rival', 'items', 'count'][((idx % 4) + 4) % 4];
  if (kind === 'ny') { text = T.remNewYear; rows = [[play('')]]; }
  else if (kind === 'rival' && u.rv && u.rv.n) { text = T.remRival(u.rv.n); rows = [[{ text: T.remFriend, switch_inline_query: '' }], [play('')]]; }
  else if (kind === 'items') { text = T.remItems; rows = [[play('')]]; }
  else if (kind === 'count' && d.getUTCMonth() === 11 && left > 1 && left <= 31) { text = T.remCount(left); rows = [[play('')], [{ text: T.remFriend, switch_inline_query: '' }]]; }
  else { const dc = DAILY.pick(), dt = DAILY.text(dc, l); text = T.remDaily(dt.title, dt.mod, dt.goal); rows = [[play('daily')]]; }
  rows.push(offRow);
  return { text, extra: { reply_markup: { inline_keyboard: rows } } };
}
async function startBot() {
  if (!BOT_TOKEN) return;
  const { Bot, webhookCallback } = require('grammy');
  bot = new Bot(BOT_TOKEN, env.TELEGRAM_API_ROOT ? { client: { apiRoot: env.TELEGRAM_API_ROOT } } : undefined); // the API root is only changed by tests
  const me = await bot.api.getMe(); BOT_USERNAME = me.username;
  console.log('[bot] signed in as @' + BOT_USERNAME);
  const L = ctx => lang(ctx.from && ctx.from.language_code);
  const playKb = (ctx, param) => {
    const T = tx(L(ctx));
    const row = ctx.chat && ctx.chat.type === 'private' && WEBAPP_URL
      ? [{ text: T.play, web_app: { url: WEBAPP_URL + (param ? '/?p=' + encodeURIComponent(param) : '/') } }]
      : [{ text: T.play, url: appLink(param || '') }];
    return { inline_keyboard: [row, [{ text: T.challenge, switch_inline_query: '' }, { text: T.daily, url: appLink('daily') }]] };
  };
  bot.use((ctx, next) => { if (ctx.from && !ctx.from.is_bot) users.touch(ctx.from, { dm: !!(ctx.chat && ctx.chat.type === 'private') }); return next(); });
  const isOwner = ctx => !!ctx.from && OWNERS.has(String(ctx.from.id));
  bot.command('stop', ctx => { if (ctx.chat.type !== 'private') return; users.setOff(ctx.from.id, true); return ctx.reply(tx(L(ctx)).offDone); });
  bot.command('reminders', ctx => { if (ctx.chat.type !== 'private') return; users.setOff(ctx.from.id, false); return ctx.reply(tx(L(ctx)).onDone); });
  bot.command('myid', ctx => ctx.reply(tx(L(ctx)).myId(ctx.from.id)));
  bot.command('stats', ctx => {
    if (!isOwner(ctx)) return ctx.reply(tx(L(ctx)).ownerOnly);
    return ctx.reply(tx(L(ctx)).stats(liveStats()));
  });
  bot.command('remindtest', async ctx => {
    if (!isOwner(ctx) || ctx.chat.type !== 'private') return ctx.reply(tx(L(ctx)).ownerOnly);
    const u = users.get(ctx.from.id) || { l: L(ctx) };
    await ctx.reply(tx(L(ctx)).remTest);
    const m = buildReminder(u, users.dayKey(), (Date.now() / 86400e3 | 0) + (+String(ctx.match || '0') || 0));
    return ctx.reply(m.text, m.extra);
  });
  bot.callbackQuery(/^rem:(on|off)$/, async ctx => {
    const off = ctx.match[1] === 'off', T = tx(L(ctx));
    users.setOff(ctx.from.id, off);
    await ctx.answerCallbackQuery({ text: off ? T.offDone : T.onDone }).catch(() => {});
    const kb = ctx.callbackQuery.message && ctx.callbackQuery.message.reply_markup;
    if (kb && kb.inline_keyboard) {
      const rows = kb.inline_keyboard.map(r => r.map(b => b.callback_data && /^rem:/.test(b.callback_data) ? { text: off ? T.remOn : T.remOff, callback_data: off ? 'rem:on' : 'rem:off' } : b));
      await ctx.editMessageReplyMarkup({ reply_markup: { inline_keyboard: rows } }).catch(() => {});
    }
  });
  bot.command('start', ctx => { const p = String(ctx.match || '').slice(0, 64); return ctx.reply(tx(L(ctx)).hello(ctx.from.first_name || ''), { reply_markup: playKb(ctx, /^[A-Za-z0-9_-]+$/.test(p) ? p : '') }); });
  bot.command('play', ctx => ctx.reply('❄️ Snow Duel', { reply_markup: playKb(ctx) }));
  bot.command('help', ctx => ctx.reply(tx(L(ctx)).help.replace('{bot}', BOT_USERNAME)));
  bot.command('daily', ctx => { const T = tx(L(ctx)), d = DAILY.pick(), dt = DAILY.text(d, L(ctx)); return ctx.reply(T.dailyMsg(dt.title, dt.mod, dt.modD, dt.goal), { reply_markup: { inline_keyboard: [[{ text: T.play, url: appLink('daily') }]] } }); });
  bot.command('duel', ctx => {
    const T = tx(L(ctx));
    if (ctx.chat.type === 'private') return ctx.reply(T.duelPrivate, { reply_markup: { inline_keyboard: [[{ text: T.challenge, switch_inline_query: '' }]] } });
    const param = groupParamFor(ctx.chat.id); groupByCode.get(param.slice(2, 7)).lang = L(ctx);
    return ctx.reply(T.duelGroup(ctx.from.first_name || '?'), { reply_markup: { inline_keyboard: [[{ text: T.join, url: appLink(param) }]] } });
  });
  bot.command('top', async ctx => {
    const T = tx(L(ctx));
    if (ctx.chat.type === 'private') return ctx.reply(T.groupOnly);
    const rows = await groupTop(ctx.chat.id);
    if (!rows.length) return ctx.reply(T.topEmpty);
    const medal = i => ['🥇', '🥈', '🥉'][i] || `${i + 1}.`;
    return ctx.reply(T.top(new Date().getFullYear()) + '\n\n' + rows.map((r, i) => `${medal(i)} ${r.n}: ${r.w} ${T.w} · ${r.l} ${T.l}`).join('\n'));
  });
  bot.on('inline_query', ctx => {
    const l = L(ctx), q = String(ctx.inlineQuery.query || '').trim().toUpperCase();
    const code = CODE_RE.test(q) ? q : makeCode();
    const name = cleanName(ctx.from.first_name) || '?';
    return ctx.answerInlineQuery([duelArticle(code, name, l), dailyArticle(l)], { cache_time: 0, is_personal: true });
  });
  bot.on('chosen_inline_result', ctx => {
    const r = ctx.chosenInlineResult; const m = /^duel:([A-HJ-NP-Z2-9]{5})$/.exec(r.result_id || '');
    if (m && r.inline_message_id) { inlineByCode.set(m[1], { id: r.inline_message_id, at: Date.now() }); const room = rooms.get(m[1]); if (room) room.inline = r.inline_message_id; }
  });
  bot.catch(e => console.warn('[bot]', e.message));
  if (REMINDERS_ON) {
    const rem = makeReminders({ users, store, hour: REMIND_HOUR, send: (id, m) => bot.api.sendMessage(id, m.text, m.extra), build: (u, day) => buildReminder(u, day) });
    const tick = () => rem.runIfDue().catch(e => console.warn('[remind]', e.message));
    setTimeout(tick, 60e3).unref(); setInterval(tick, 10 * 60e3).unref();
    console.log(`[remind] daily reminders after ${REMIND_HOUR}:00 (time zone UTC+${+(env.REMIND_TZ_OFFSET || 5)})`);
  }
  const cmds = l => { const T = tx(l); return [{ command: 'play', description: T.play.replace(/^\S+\s/, '') }, { command: 'duel', description: T.challenge.replace(/^\S+\s/, '') }, { command: 'daily', description: T.daily.replace(/^\S+\s/, '') }, { command: 'top', description: '🏆' }, { command: 'help', description: '?' }]; };
  await bot.api.setMyCommands(cmds('uz')).catch(() => {});
  await bot.api.setMyCommands(cmds('en'), { language_code: 'en' }).catch(() => {});
  await bot.api.setMyCommands(cmds('ru'), { language_code: 'ru' }).catch(() => {});
  if (WEBAPP_URL) await bot.api.setChatMenuButton({ menu_button: { type: 'web_app', text: 'Snow Duel', web_app: { url: WEBAPP_URL + '/' } } }).catch(e => console.warn('[bot] menu button:', e.message));
  if (PUBLIC_URL) {
    HANDLE_UPDATE = webhookCallback(bot, 'http', { secretToken: WEBHOOK_SECRET });
    await bot.api.setWebhook(PUBLIC_URL + '/tg/' + WEBHOOK_SECRET.slice(0, 12), { secret_token: WEBHOOK_SECRET, allowed_updates: ['message', 'inline_query', 'chosen_inline_result', 'callback_query'] });
    console.log('[bot] webhook set');
  } else {
    await bot.api.deleteWebhook().catch(() => {});
    bot.start({ allowed_updates: ['message', 'inline_query', 'chosen_inline_result', 'callback_query'] });
    console.log('[bot] polling for updates (no PUBLIC_URL set)');
  }
}
let HANDLE_UPDATE = null;

/* ---------- HTTP: the Mini App files, the webhook and a tiny API ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
const stories = new Map(); // id -> { buf, at }
function cors(req, res) {
  const o = req.headers.origin;
  if (o && (ALLOWED_ORIGINS.includes(o) || ALLOWED_ORIGINS.includes('*'))) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS'); }
}
function json(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); }
function readBody(req, max) {
  return new Promise((ok, no) => { let n = 0; const ch = []; req.on('data', d => { n += d.length; if (n > max) { no(new Error('too big')); req.destroy(); } else ch.push(d); }); req.on('end', () => ok(Buffer.concat(ch))); req.on('error', no); });
}
function auth(initData) {
  const u = checkInitData(initData, BOT_TOKEN, 86400 * 2);
  if (u) return Object.assign(u, { real: true });
  if (DEV_NO_AUTH) return { id: 0, name: 'Dev', lang: 'en', real: false };
  return null;
}
async function api(req, res, p) {
  if (p === '/api/config') return json(res, 200, { bot: BOT_USERNAME, app: APP_SHORT_NAME, online: !!(BOT_TOKEN || DEV_NO_AUTH) });
  if (req.method !== 'POST') return json(res, 405, { error: 'post' });
  let body; try { body = JSON.parse((await readBody(req, 3_000_000)).toString('utf8')); } catch (e) { return json(res, 400, { error: 'body' }); }
  const u = auth(body && body.initData); if (!u) return json(res, 401, { error: 'auth' });
  if (p === '/api/seen') { if (u.real) users.touch(u, { ping: true, played: !!body.played }); return json(res, 200, { ok: true }); }
  if (p === '/api/story') {
    const m = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/.exec(String(body.img || '')); if (!m) return json(res, 400, { error: 'img' });
    const buf = Buffer.from(m[2], 'base64');
    const isPng = buf.slice(0, 4).toString('hex') === '89504e47', isJpg = buf.slice(0, 2).toString('hex') === 'ffd8';
    if (!(isPng || isJpg) || buf.length > 2_000_000) return json(res, 400, { error: 'img' });
    const id = crypto.randomBytes(9).toString('base64url') + (isPng ? '.png' : '.jpg');
    stories.set(id, { buf, at: Date.now(), type: isPng ? 'image/png' : 'image/jpeg' });
    while (stories.size > 60) stories.delete(stories.keys().next().value);
    return json(res, 200, { url: (PUBLIC_URL || ('http://' + req.headers.host)) + '/story/' + id, link: appLink('') });
  }
  if (p === '/api/share') {
    if (!bot || !u.real) return json(res, 503, { error: 'nobot' });
    const l = lang(u.lang), kind = body.kind === 'daily' ? 'daily' : 'duel';
    const code = CODE_RE.test(body.code || '') ? body.code : makeCode();
    const art = kind === 'daily' ? dailyArticle(l) : duelArticle(code, cleanName(body.name) || cleanName(u.name) || '?', l);
    art.id = art.id + ':' + crypto.randomBytes(3).toString('hex');
    try {
      const r = await bot.api.raw.savePreparedInlineMessage({ user_id: u.id, result: art, allow_user_chats: true, allow_group_chats: true });
      return json(res, 200, { id: r.id, code });
    } catch (e) { return json(res, 502, { error: 'tg', msg: e.message }); }
  }
  return json(res, 404, { error: 'none' });
}
const server = http.createServer(async (req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { res.writeHead(400); return res.end(); }
  cors(req, res);
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (p === '/health') return json(res, 200, { ok: true, rooms: rooms.size, store: store.kind });
  if (WEBHOOK_SECRET && p === '/tg/' + WEBHOOK_SECRET.slice(0, 12) && req.method === 'POST') {
    if (!HANDLE_UPDATE) { res.writeHead(503); return res.end(); }
    return HANDLE_UPDATE(req, res);
  }
  if (p.startsWith('/api/')) return api(req, res, p).catch(() => json(res, 500, { error: 'server' }));
  if (p.startsWith('/story/')) {
    const s = stories.get(p.slice(7)); if (!s || Date.now() - s.at > 6 * 3600e3) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': s.type, 'Cache-Control': 'public, max-age=3600' }); return res.end(s.buf);
  }
  // static files of the Mini App
  // flat layout: only the game page itself is served
  if (p !== '/' && p !== '/index.html') { res.writeHead(404); return res.end('not found'); }
  let f = path.join(WEB_DIR, 'index.html');
  fs.stat(f, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('not found'); }
    const ext = path.extname(f).toLowerCase();
    res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600' });
    fs.createReadStream(f).pipe(res);
  });
});

/* ---------- WebSocket: live duels ---------- */
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 8192 });
wss.on('connection', (ws, req) => {
  const c = { ws, peer: 'p' + (peerSeq++).toString(36), user: null, room: null, pres: {}, nick: '', rate: { t: Date.now(), n: 0 }, alive: true };
  ws.on('pong', () => { c.alive = true; ws._sdDead = false; });
  const authTimer = setTimeout(() => { if (!c.user) ws.close(4001, 'auth'); }, 10000);
  ws.on('message', raw => {
    const now = Date.now();
    if (now - c.rate.t > 1000) { c.rate.t = now; c.rate.n = 0; }
    if (++c.rate.n > 60) return; // too many messages: ignore the extra ones
    let m; try { m = JSON.parse(raw.toString('utf8')); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;
    if (m.t === 'hello') {
      const u = auth(m.initData);
      if (!u) { send(c, { t: 'err', e: 'auth' }); return ws.close(4001, 'auth'); }
      if (!u.real) u.id = 'dev-' + c.peer;
      c.user = u; c.nick = cleanName(m.nick) || cleanName(u.name) || '?'; clearTimeout(authTimer);
      if (u.real) users.touch(u, { ping: true });
      return send(c, { t: 'hi', peer: c.peer, name: c.user.name, bot: BOT_USERNAME, app: APP_SHORT_NAME });
    }
    if (!c.user) return;
    if (m.t === 'ping') return send(c, { t: 'pong', at: m.at });
    if (m.t === 'nick') { c.nick = cleanName(m.nick) || c.nick; return; }
    if (m.t === 'create') { let code; do code = makeCode(); while (rooms.has(code)); return join(c, code, true, null); }
    if (m.t === 'join') { const code = String(m.code || '').toUpperCase(); return join(c, code, !!m.create, m.sp ? parseGroupParam(m.sp) : null); }
    if (m.t === 'leave') { leave(c); return send(c, { t: 'left' }); }
    if (m.t === 'p') return presence(c, m.d);
    if (m.t === 'emo') return emote(c, String(m.k || ''));
    if (m.t === 'res') return result(c, m);
  });
  ws.on('close', () => { clearTimeout(authTimer); leave(c); });
  ws.on('error', () => {});
});
const beat = setInterval(() => {
  wss.clients.forEach(ws => { if (ws._sdDead) return ws.terminate(); ws._sdDead = true; ws.ping(); });
  const old = Date.now() - 6 * 3600e3;
  for (const [k, v] of inlineByCode) if (v.at < old) inlineByCode.delete(k);
  for (const [k, v] of groupByCode) if (v.at < old - 18 * 3600e3) groupByCode.delete(k);
  for (const [k, v] of stories) if (v.at < old) stories.delete(k);
}, 25000);
wss.on('connection', ws => ws.on('pong', () => { ws._sdDead = false; }));
beat.unref();

users.load().then(() => console.log(`[users] ${users.size()} players on record`));
server.listen(PORT, () => {
  console.log(`[web] Snow Duel is running on port ${PORT}` + (PUBLIC_URL ? ` (${PUBLIC_URL})` : ''));
  (env.SKIP_BOT === '1' ? Promise.resolve() : startBot()).catch(e => console.error('[bot] could not start:', e.message, '\nCheck BOT_TOKEN in your settings.'));
});
function shutdown() { const end = () => { try { store.flush(); } catch (e) {} process.exit(0); }; Promise.race([users.flush(), new Promise(r => setTimeout(r, 3000))]).then(end, end); }
process.on('SIGTERM', shutdown); process.on('SIGINT', shutdown);
module.exports = { server, rooms, signInitData, users, buildReminder, liveStats };
