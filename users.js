/* Players and daily reminders.
   Keeps a small record per player (id, first name, language, days seen and played, last online rival,
   whether the bot may write to them and whether they turned reminders off).
   Saved in the same store as the leaderboards: with Upstash it lasts for good, with the file store it resets on restart. */
'use strict';

const DAY = 86400e3;

function makeUsers(store, opts = {}) {
  const tzOff = Number.isFinite(+opts.tzOffset) ? +opts.tzOffset : 5; // Tashkent is UTC+5
  const U = new Map();
  const live = new Map(); // id -> last ping time, for "playing now"
  let dirty = false, timer = null, loaded = false;

  const dayKey = (ms = Date.now()) => new Date(ms + tzOff * 3600e3).toISOString().slice(0, 10);
  const localHour = (ms = Date.now()) => new Date(ms + tzOff * 3600e3).getUTCHours();
  const daysAgo = n => dayKey(Date.now() - n * DAY);

  async function load() {
    try {
      const o = await store.get('users');
      if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (v && typeof v === 'object') U.set(k, v);
    } catch (e) { console.warn('[users] could not load:', e.message); }
    loaded = true;
  }
  function save(now) {
    dirty = true;
    if (now) { clearTimeout(timer); timer = null; return flush(); }
    if (!timer) timer = setTimeout(flush, 20000);
  }
  async function flush() {
    timer = null; if (!dirty || !loaded) return; dirty = false;
    try { await store.set('users', Object.fromEntries(U)); } catch (e) { dirty = true; console.warn('[users] could not save:', e.message); }
  }

  /* record a visit. how: { dm } = wrote to the bot in a private chat, { played } = finished a match, { ping } = has the game open */
  function touch(user, how = {}) {
    if (!user || user.id == null || user.id === 0 || String(user.id).startsWith('dev-')) return null;
    const id = String(user.id), today = dayKey();
    let u = U.get(id);
    if (!u) { u = { n: '', l: 'uz', f: today, s: '' }; U.set(id, u); }
    const name = String(user.first_name || user.name || '').slice(0, 32);
    if (name) u.n = name;
    if (user.language_code || user.lang) u.l = String(user.language_code || user.lang).slice(0, 5);
    const changed = u.s !== today || (how.dm && !u.dm) || (how.played && u.p !== today);
    u.s = today;
    if (how.dm) u.dm = 1;
    if (how.played) u.p = today;
    if (how.ping || how.played) live.set(id, Date.now());
    if (changed) save();
    return u;
  }
  function rival(a, b) {
    if (!a || !b) return;
    for (const [me, other] of [[a, b], [b, a]]) {
      const u = U.get(String(me.id)); if (!u) continue;
      u.rv = { n: String(other.nick || other.name || '').slice(0, 32) }; u.p = dayKey();
    }
    save();
  }
  function setOff(id, off) { const u = U.get(String(id)); if (!u) return false; if (off) u.off = 1; else delete u.off; save(true); return true; }
  function markBlocked(id) { const u = U.get(String(id)); if (u) { delete u.dm; save(); } }
  function get(id) { return U.get(String(id)) || null; }

  function counts(extra = {}) {
    const today = dayKey(), week = daysAgo(6);
    let total = 0, todayN = 0, weekN = 0, newToday = 0, playedToday = 0, remind = 0, off = 0;
    for (const u of U.values()) {
      total++;
      if (u.s === today) todayN++;
      if (u.s >= week) weekN++;
      if (u.f === today) newToday++;
      if (u.p === today) playedToday++;
      if (u.dm && !u.off) remind++;
      if (u.off) off++;
    }
    const cut = Date.now() - 3 * 60e3; let now = 0;
    for (const [k, t] of live) { if (t < cut) live.delete(k); else now++; }
    return Object.assign({ total, today: todayN, week: weekN, newToday, playedToday, now, remind, off }, extra);
  }

  /* who gets a reminder today: may be written to, did not turn it off, has not opened the game today,
     and played within the last three weeks (so quiet players are not nagged for ever) */
  function dueToday() {
    const today = dayKey(), since = daysAgo(21), out = [];
    for (const [id, u] of U) if (u.dm && !u.off && u.s !== today && u.s >= since && u.rs !== today) out.push([id, u]);
    return out;
  }
  function markReminded(id) { const u = U.get(String(id)); if (u) { u.rs = dayKey(); save(); } }

  return { load, flush: () => save(true), touch, rival, setOff, markBlocked, get, counts, dueToday, markReminded, dayKey, localHour, size: () => U.size };
}

/* Sends the daily reminders, slowly enough for Telegram's limits (about 15 messages a second). */
function makeReminders({ users, store, send, build, hour = 18, gapMs = 70, log = console }) {
  let running = false;
  async function runIfDue(force) {
    if (running) return { skipped: 'running' };
    const today = users.dayKey();
    if (!force) {
      if (users.localHour() < hour) return { skipped: 'early' };
      let last = null; try { last = await store.get('remindDay'); } catch (e) {}
      if (last === today) return { skipped: 'done' };
    }
    running = true;
    let sent = 0, failed = 0;
    try {
      if (!force) await store.set('remindDay', today).catch(() => {});
      const list = users.dueToday();
      for (const [id, u] of list) {
        const msg = build(u, today);
        try { await send(id, msg); users.markReminded(id); sent++; }
        catch (e) {
          const code = e && (e.error_code || (e.error && e.error.error_code));
          if (code === 403 || code === 400) users.markBlocked(id);
          else if (code === 429) { const wait = ((e.parameters && e.parameters.retry_after) || 5) * 1000; await new Promise(r => setTimeout(r, wait)); }
          failed++;
        }
        await new Promise(r => setTimeout(r, gapMs));
      }
      await users.flush();
    } finally { running = false; }
    if (sent || failed) log.log(`[remind] sent ${sent}, could not send ${failed}`);
    return { sent, failed };
  }
  return { runIfDue };
}

module.exports = { makeUsers, makeReminders };
