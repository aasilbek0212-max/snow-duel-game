/* Checks that the data a Mini App sends really comes from Telegram (initData signed with your bot token). */
'use strict';
const crypto = require('crypto');

function checkInitData(initData, botToken, maxAgeSec) {
  if (!initData || typeof initData !== 'string' || initData.length > 8192 || !botToken) return null;
  let params;
  try { params = new URLSearchParams(initData); } catch (e) { return null; }
  const hash = params.get('hash'); if (!hash || !/^[a-f0-9]{64}$/.test(hash)) return null;
  const pairs = [];
  for (const [k, v] of params) if (k !== 'hash') pairs.push(k + '=' + v);
  pairs.sort();
  const secret = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const calc = crypto.createHmac('sha256', secret).update(pairs.join('\n')).digest('hex');
  if (!crypto.timingSafeEqual(Buffer.from(calc, 'hex'), Buffer.from(hash, 'hex'))) return null;
  const authDate = +params.get('auth_date') || 0;
  if (maxAgeSec && Date.now() / 1000 - authDate > maxAgeSec) return null;
  let user = null;
  try { user = JSON.parse(params.get('user') || 'null'); } catch (e) { user = null; }
  if (!user || !Number.isSafeInteger(user.id)) return null;
  return { id: user.id, name: String(user.first_name || '').slice(0, 64), lang: String(user.language_code || '').slice(0, 8), startParam: params.get('start_param') || '', chatType: params.get('chat_type') || '' };
}

/* used only by tests and local development */
function signInitData(fields, botToken) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(fields)) params.set(k, typeof v === 'string' ? v : JSON.stringify(v));
  const pairs = [...params].map(([k, v]) => k + '=' + v).sort();
  const secret = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  params.set('hash', crypto.createHmac('sha256', secret).update(pairs.join('\n')).digest('hex'));
  return params.toString();
}

function groupSig(chatId, botToken) {
  return crypto.createHmac('sha256', botToken || 'dev').update('g' + chatId).digest('base64url').slice(0, 10);
}
module.exports = { checkInitData, signInitData, groupSig };
