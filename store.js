/* Small key-value store for group leaderboards.
   Default: a JSON file (fine on your own computer; on free hosts the file resets when the service restarts).
   Optional: Upstash Redis (free tier) keeps data for good. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN. */
'use strict';
const fs = require('fs');
const path = require('path');

function fileStore(file) {
  let data = {};
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')) || {}; } catch (e) { data = {}; }
  let timer = null;
  const flush = () => {
    timer = null;
    try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file + '.tmp', JSON.stringify(data)); fs.renameSync(file + '.tmp', file); }
    catch (e) { console.warn('[store] could not save:', e.message); }
  };
  return {
    kind: 'file',
    async get(k) { return data[k] === undefined ? null : JSON.parse(JSON.stringify(data[k])); },
    async set(k, v) { data[k] = v; if (!timer) timer = setTimeout(flush, 500); },
    flush
  };
}

function upstashStore(url, token) {
  url = url.replace(/\/+$/, '');
  const cmd = async (arr) => {
    const r = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(arr) });
    if (!r.ok) throw new Error('upstash ' + r.status);
    return (await r.json()).result;
  };
  return {
    kind: 'upstash',
    async get(k) { const v = await cmd(['GET', 'sd:' + k]); return v == null ? null : JSON.parse(v); },
    async set(k, v) { await cmd(['SET', 'sd:' + k, JSON.stringify(v)]); },
    flush() {}
  };
}

function makeStore(env) {
  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) return upstashStore(env.UPSTASH_REDIS_REST_URL, env.UPSTASH_REDIS_REST_TOKEN);
  return fileStore(env.DATA_FILE || path.join(__dirname, 'data', 'store.json'));
}
module.exports = { makeStore };
