/* Bot messages in Uzbek (first), English and Russian. Kind words only. */
'use strict';
const T = {
  uz: {
    hello: n => `Salom, ${n}! ❄️ Bu Snow Duel: Yangi yil qor jangi.\n\nOrqaga torting, qo‘yib yuboring, qor to‘pi uchadi. Botga qarshi, bitta telefonda ikki kishi yoki do‘stingiz bilan jonli o‘ynang.`,
    play: '▶️ O‘ynash', challenge: '⚔️ Do‘stni chaqirish', daily: '📅 Kunlik sinov',
    help: 'Buyruqlar:\n/play: o‘yinni ochish\n/duel: guruhda yoki chatda duelga chaqirish\n/top: shu guruhning yil reytingi\n/daily: bugungi qor sinovi\n\nIstalgan chatda @{bot} deb yozing va duel taklifini yuboring.',
    duelGroup: n => `❄️ ${n} qor jangiga chaqiryapti! Birinchi bosgan raqib bo‘ladi.`,
    duelPrivate: 'Do‘stingizni chaqirish uchun pastdagi tugmani bosing va chatni tanlang.',
    duelInline: n => `❄️ ${n} sizni Snow Duel’ga chaqiryapti! Qor to‘pingizni tayyorlang.`,
    join: '⚔️ Duelga kirish',
    inlineT: 'Qor dueliga chaqirish', inlineD: 'Bosing: do‘stingiz bilan jonli qor jangi',
    dailyInlineT: 'Bugungi qor sinovi', dailyMsg: (t, m, md, g) => `📅 ${t}\n❄️ ${m}: ${md}\n🎯 ${g}\n\nBajara olasanmi?`,
    result: (w, l, a, b) => `🏆 ${w} ${l}ni ${a}:${b} hisobida yutdi! Ajoyib jang bo‘ldi ❄️`,
    resultInline: (w, l, a, b) => `❄️ Snow Duel: ${w} ${a}:${b} ${l}\n🏆 ${w} yutdi! Yana bir bor?`,
    rematch: '🔁 Yana bir bor',
    top: (y) => `🏆 Shu guruhning ${y}-yil reytingi`, topEmpty: 'Bu guruhda hali duel bo‘lmagan. /duel bilan boshlang!', w: 'g‘', l: 'm',
    groupOnly: 'Bu buyruq guruhlarda ishlaydi.',
    storyFoot: 'Snow Duel’da o‘ynash'
  },
  en: {
    hello: n => `Hi, ${n}! ❄️ This is Snow Duel, a New Year snowball fight.\n\nPull back, let go, and your snowball flies. Play the bot, two players on one phone, or a friend live.`,
    play: '▶️ Play', challenge: '⚔️ Challenge a friend', daily: '📅 Daily challenge',
    help: 'Commands:\n/play: open the game\n/duel: challenge someone in a group or chat\n/top: this group’s leaderboard for the year\n/daily: today’s snow challenge\n\nType @{bot} in any chat to send a duel invite.',
    duelGroup: n => `❄️ ${n} wants a snowball fight! The first to tap is the rival.`,
    duelPrivate: 'Tap the button below and pick a chat to challenge a friend.',
    duelInline: n => `❄️ ${n} challenges you to Snow Duel! Get your snowball ready.`,
    join: '⚔️ Join the duel',
    inlineT: 'Challenge to a snow duel', inlineD: 'Tap: a live snowball fight with your friend',
    dailyInlineT: 'Today’s snow challenge', dailyMsg: (t, m, md, g) => `📅 ${t}\n❄️ ${m}: ${md}\n🎯 ${g}\n\nCan you do it?`,
    result: (w, l, a, b) => `🏆 ${w} beat ${l} ${a}:${b}! What a fight ❄️`,
    resultInline: (w, l, a, b) => `❄️ Snow Duel: ${w} ${a}:${b} ${l}\n🏆 ${w} won! Rematch?`,
    rematch: '🔁 Rematch',
    top: (y) => `🏆 This group’s leaderboard for ${y}`, topEmpty: 'No duels in this group yet. Start one with /duel!', w: 'W', l: 'L',
    groupOnly: 'This command works in groups.',
    storyFoot: 'Play Snow Duel'
  },
  ru: {
    hello: n => `Привет, ${n}! ❄️ Это Snow Duel, новогодняя битва снежками.\n\nОттяни назад, отпусти, и снежок полетит. Играй с ботом, вдвоём на одном телефоне или с другом онлайн.`,
    play: '▶️ Играть', challenge: '⚔️ Вызвать друга', daily: '📅 Вызов дня',
    help: 'Команды:\n/play: открыть игру\n/duel: вызвать на дуэль в группе или чате\n/top: рейтинг группы за год\n/daily: снежный вызов дня\n\nНапиши @{bot} в любом чате, чтобы отправить вызов.',
    duelGroup: n => `❄️ ${n} зовёт на битву снежками! Кто первый нажмёт, тот соперник.`,
    duelPrivate: 'Нажми кнопку ниже и выбери чат, чтобы вызвать друга.',
    duelInline: n => `❄️ ${n} вызывает тебя на Snow Duel! Лепи снежок.`,
    join: '⚔️ Принять вызов',
    inlineT: 'Вызвать на снежную дуэль', inlineD: 'Нажми: живая битва снежками с другом',
    dailyInlineT: 'Снежный вызов дня', dailyMsg: (t, m, md, g) => `📅 ${t}\n❄️ ${m}: ${md}\n🎯 ${g}\n\nСможешь?`,
    result: (w, l, a, b) => `🏆 ${w} победил(а) ${l} со счётом ${a}:${b}! Отличный бой ❄️`,
    resultInline: (w, l, a, b) => `❄️ Snow Duel: ${w} ${a}:${b} ${l}\n🏆 Победа: ${w}! Реванш?`,
    rematch: '🔁 Реванш',
    top: (y) => `🏆 Рейтинг группы за ${y} год`, topEmpty: 'В этой группе ещё не было дуэлей. Начни с /duel!', w: 'П', l: 'П-',
    groupOnly: 'Эта команда работает в группах.',
    storyFoot: 'Играть в Snow Duel'
  }
};
T.ru.l = 'Пор';
T.ru.w = 'Поб';
function lang(code) { code = String(code || '').toLowerCase(); return code.startsWith('ru') || code === 'be' || code === 'kk' ? 'ru' : code.startsWith('en') ? 'en' : 'uz'; }
function tx(l) { return T[l] || T.en; }
module.exports = { T, lang, tx };
