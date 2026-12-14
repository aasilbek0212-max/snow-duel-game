/* ---------- daily snow challenge: the same for everyone on the same date (used by the game and the bot) ---------- */
const DAILY = (() => {
  const MODS = ['wind', 'gifts', 'giant', 'nowall', 'heads', 'tea', 'fast'];
  const GOALS = ['win', 'head3', 'noduck', 'quick', 'flawless', 'combo4'];
  const TXT = {
    uz: {
      title: 'Kunlik qor sinovi',
      mods: { wind: ['Bo‘ron', 'Har raundda kuchli shamol'], gifts: ['Sovg‘a yomg‘iri', 'Sharlar ikki barobar ko‘p'], giant: ['Katta qor', 'Hamma to‘plar kattaroq va og‘irroq'], nowall: ['Devorsiz', 'Bekinish bor, devor yo‘q'], heads: ['Boshga ov', 'Boshga tegish ikki barobar kuchli'], tea: ['Choyxona', 'Faqat choy va plov qozon sovg‘alari'], fast: ['Tezkor', 'Tez otish, 40 soniyali raundlar'] },
      goals: { win: 'Botni yeng', head3: 'Kamida 3 marta boshga tegizib yeng', noduck: 'Bir marta ham bekinmasdan yeng', quick: '100 soniyadan tez yeng', flawless: 'Bitta raundni hech tegmasdan yut', combo4: '4 talik ketma-ket tegish qil' }
    },
    en: {
      title: 'Daily snow challenge',
      mods: { wind: ['Blizzard', 'Strong wind every round'], gifts: ['Gift rain', 'Twice as many balloons'], giant: ['Big snow', 'Every snowball is bigger and heavier'], nowall: ['No walls', 'You can duck, but there is no wall'], heads: ['Head hunt', 'Head hits do double damage'], tea: ['Teahouse', 'Only hot tea and plov pot gifts'], fast: ['Quick hands', 'Faster throws, 40-second rounds'] },
      goals: { win: 'Beat the bot', head3: 'Win with at least 3 head hits', noduck: 'Win without ducking once', quick: 'Win in under 100 seconds', flawless: 'Win a round without being hit', combo4: 'Land a 4-hit combo' }
    },
    ru: {
      title: 'Снежный вызов дня',
      mods: { wind: ['Буран', 'Сильный ветер в каждом раунде'], gifts: ['Дождь подарков', 'Шаров с подарками вдвое больше'], giant: ['Большой снег', 'Все снежки крупнее и тяжелее'], nowall: ['Без стен', 'Пригнуться можно, стены нет'], heads: ['Охота на голову', 'Попадание в голову вдвое сильнее'], tea: ['Чайхана', 'Только горячий чай и казан плова'], fast: ['Быстрые руки', 'Быстрые броски, раунды по 40 секунд'] },
      goals: { win: 'Победи бота', head3: 'Победи с 3+ попаданиями в голову', noduck: 'Победи, ни разу не пригнувшись', quick: 'Победи быстрее 100 секунд', flawless: 'Выиграй раунд без единого попадания', combo4: 'Сделай комбо из 4 попаданий' }
    }
  };
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function dayKey(d) { d = d || new Date(); const p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function pick(key) {
    key = key || dayKey();
    const h = hash('snow-duel:' + key);
    const mod = MODS[h % MODS.length], goal = GOALS[(h >>> 8) % GOALS.length];
    const lvl = [0, 1, 1, 2][(h >>> 16) % 4];
    return { key, seed: h | 0, mod, goal, lvl };
  }
  function text(d, lang) { const T = TXT[lang] || TXT.en; return { title: T.title, mod: T.mods[d.mod][0], modD: T.mods[d.mod][1], goal: T.goals[d.goal] }; }
  return { MODS, GOALS, TXT, pick, text, dayKey, hash };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = DAILY;
