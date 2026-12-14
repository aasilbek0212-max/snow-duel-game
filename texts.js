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
/* daily reminders, the on/off switch and the owner's numbers */
Object.assign(T.uz, {
  remDaily: (t, m, g) => `❄️ Bugungi qor sinovi tayyor!\n\n📅 ${t}\n✨ ${m}\n🎯 ${g}\n\nBir raund o‘ynab ko‘rasizmi?`,
  remRival: n => `⚔️ ${n} bilan oxirgi jangingiz esingizdami? Qor to‘plari sovib qoldi. Revansh qilamizmi?`,
  remItems: '🎩 Kiyimxonada Yangi yil qalpoqlari, sharflar va qor izlari sizni kutyapti. Bir raund o‘ynab, qor odamingizni bezating!',
  remCount: n => `🎄 Yangi yilgacha ${n} kun qoldi! Bayramdan oldin qor jangiga bir chiqib keling.`,
  remNewYear: '🎆 Yangi yil muborak! Bugun qor jangi uchun eng zo‘r kun.',
  remFriend: '⚔️ Do‘stni chaqirish', remOff: '🔕 Eslatmalarni o‘chirish', remOn: '🔔 Eslatmalarni yoqish',
  offDone: '🔕 Kunlik eslatmalar o‘chirildi. Qayta yoqish uchun /reminders deb yozing.',
  onDone: '🔔 Kunlik eslatmalar yoqildi. Kuniga bir martadan ko‘p yozmayman. O‘chirish uchun /stop.',
  needStart: 'Avval /start bosing, keyin eslatmalarni yoqa olaman.',
  myId: id => `Sizning Telegram ID raqamingiz: ${id}`,
  ownerOnly: 'Bu buyruq faqat o‘yin egasi uchun.',
  stats: c => `📊 Snow Duel statistikasi\n\n👥 Jami o‘yinchilar: ${c.total}\n🟢 Bugun: ${c.today} (yangi: ${c.newToday}, o‘ynagan: ${c.playedToday})\n📅 Oxirgi 7 kun: ${c.week}\n🎮 Hozir o‘yinda: ${c.now}\n⚔️ Hozir jonli duellar: ${c.duels}\n🔔 Eslatma oladi: ${c.remind} · 🔕 o‘chirgan: ${c.off}\n💾 Saqlash: ${c.store === 'upstash' ? 'Upstash (doimiy)' : 'fayl (qayta ishga tushganda o‘chadi)'}`,
  remTest: 'Sinov eslatmasi (faqat sizga):'
});
Object.assign(T.en, {
  remDaily: (t, m, g) => `❄️ Today’s snow challenge is ready!\n\n📅 ${t}\n✨ ${m}\n🎯 ${g}\n\nUp for one round?`,
  remRival: n => `⚔️ Remember your last fight with ${n}? The snowballs are getting cold. Rematch?`,
  remItems: '🎩 New Year hats, scarves and snow trails are waiting in the wardrobe. Play a round and dress up your snowman!',
  remCount: n => `🎄 ${n} days until New Year! Time for a snowball fight before the party.`,
  remNewYear: '🎆 Happy New Year! Today is the best day for a snowball fight.',
  remFriend: '⚔️ Challenge a friend', remOff: '🔕 Turn off reminders', remOn: '🔔 Turn on reminders',
  offDone: '🔕 Daily reminders are off. Type /reminders to turn them back on.',
  onDone: '🔔 Daily reminders are on. I write at most once a day. Type /stop to turn them off.',
  needStart: 'Press /start first, then I can turn reminders on.',
  myId: id => `Your Telegram ID is: ${id}`,
  ownerOnly: 'This command is only for the game’s owner.',
  stats: c => `📊 Snow Duel numbers\n\n👥 Players in total: ${c.total}\n🟢 Today: ${c.today} (new: ${c.newToday}, played: ${c.playedToday})\n📅 Last 7 days: ${c.week}\n🎮 In the game right now: ${c.now}\n⚔️ Live duels right now: ${c.duels}\n🔔 Get reminders: ${c.remind} · 🔕 turned off: ${c.off}\n💾 Saved in: ${c.store === 'upstash' ? 'Upstash (kept for good)' : 'a file (resets when the server restarts)'}`,
  remTest: 'Test reminder (only to you):'
});
Object.assign(T.ru, {
  remDaily: (t, m, g) => `❄️ Снежный вызов дня готов!\n\n📅 ${t}\n✨ ${m}\n🎯 ${g}\n\nСыграем раунд?`,
  remRival: n => `⚔️ Помнишь последний бой с ${n}? Снежки остывают. Реванш?`,
  remItems: '🎩 В гардеробе ждут новогодние шапки, шарфы и снежные следы. Сыграй раунд и наряди своего снеговика!',
  remCount: n => `🎄 До Нового года ${n} дн.! Самое время для битвы снежками.`,
  remNewYear: '🎆 С Новым годом! Сегодня лучший день для битвы снежками.',
  remFriend: '⚔️ Вызвать друга', remOff: '🔕 Выключить напоминания', remOn: '🔔 Включить напоминания',
  offDone: '🔕 Ежедневные напоминания выключены. Напиши /reminders, чтобы включить снова.',
  onDone: '🔔 Ежедневные напоминания включены. Пишу не чаще раза в день. Выключить: /stop.',
  needStart: 'Сначала нажми /start, потом я смогу включить напоминания.',
  myId: id => `Твой Telegram ID: ${id}`,
  ownerOnly: 'Эта команда только для владельца игры.',
  stats: c => `📊 Статистика Snow Duel\n\n👥 Всего игроков: ${c.total}\n🟢 Сегодня: ${c.today} (новых: ${c.newToday}, сыграли: ${c.playedToday})\n📅 За 7 дней: ${c.week}\n🎮 Сейчас в игре: ${c.now}\n⚔️ Живых дуэлей сейчас: ${c.duels}\n🔔 Получают напоминания: ${c.remind} · 🔕 выключили: ${c.off}\n💾 Хранилище: ${c.store === 'upstash' ? 'Upstash (навсегда)' : 'файл (сбрасывается при перезапуске)'}`,
  remTest: 'Тестовое напоминание (только тебе):'
});
for (const l of ['uz', 'en', 'ru']) T[l].help += { uz: '\n\n/stop: kunlik eslatmalarni o‘chirish\n/reminders: eslatmalarni yoqish', en: '\n\n/stop: turn off daily reminders\n/reminders: turn them back on', ru: '\n\n/stop: выключить напоминания\n/reminders: включить снова' }[l];
function lang(code) { code = String(code || '').toLowerCase(); return code.startsWith('ru') || code === 'be' || code === 'kk' ? 'ru' : code.startsWith('en') ? 'en' : 'uz'; }
function tx(l) { return T[l] || T.en; }
module.exports = { T, lang, tx };
