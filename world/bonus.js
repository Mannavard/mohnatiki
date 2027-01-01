// Награда за ролик: поводы, потолки, кто что получит и отметка об этом. Ни DOM, ни картинок. Показ ролика живёт в reel.js.
// Всё только по желанию игрока. Числа всей экономики собраны в ECONOMY.md.
// Лежит в мире: s.bonus = { date, n: { повод: сколько за этот день }, base, slips, off }.
// date: самый поздний день, который видели. base: сколько всего было сыграно, когда этот день начался. slips: квитанции [{ what, id, socks }].
// Квитанцию пишет сама игра той же правкой, что платит за партию. Награда забирает квитанцию той же правкой, что кладёт носки, поэтому второй раз удваивать нечего.
const Bonus = (() => {
  const W = typeof World !== 'undefined' ? World : require('./world.js');
  const CFG = {
    DAY: 3,                                             // бонусов в день на всё вместе
    EACH: { flight: 2, round: 2, again: 1, site: 2 },   // и на каждый повод
    SITE: 2 * 36e5,                                     // на столько бонус двигает стройку вперёд
    SITE_MIN: 10 * 60000,                               // если до конца меньше, не предлагаем: само достроится
    REPLAY: 60,                                         // часы сбились: новый потолок после стольких партий
    KEEP: 8,                                            // столько последних квитанций храним
  };
  const NAME = { flight: 'удвоить полёт дивана', round: 'удвоить мини-игру', again: 'ещё бросок в Институте', site: 'подтолкнуть стройку' };
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), int = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0, isDate = v => typeof v === 'string' && /^\d{4,}-\d\d-\d\d$/.test(v);
  function shelf(s) { // чинит битое, лишнего не выдумывает
    const b = s.bonus = isObj(s.bonus) ? s.bonus : {}; if (!isDate(b.date)) b.date = ''; const n = isObj(b.n) ? b.n : {}; b.n = {}; for (const k in CFG.EACH) if (int(n[k])) b.n[k] = int(n[k]);
    b.base = Math.min(int(b.base), played(s)); b.off = b.off === true;
    b.slips = (Array.isArray(b.slips) ? b.slips : []).filter(q => isObj(q) && q.what in CFG.EACH && typeof q.id === 'string').slice(-CFG.KEEP); return b;
  }
  const played = s => ['flights', 'games', 'trips'].reduce((n, k) => n + int(s.total?.[k]), 0);
  // Потолок обновляет только день, позже которого ещё не было. Часы ушли назад: счёт прежний, сколько дней ни перебирай.
  // Часы убежали на год вперёд и вернулись: чтобы не ждать год, потолок обновится и после REPLAY сыгранных партий.
  const isNew = (s, date) => { const b = shelf(s); return isDate(date) && date > b.date || played(s) - b.base >= CFG.REPLAY && date < b.date; };
  function see(s, date) { const b = shelf(s); if (isNew(s, date)) { b.date = date > b.date ? date : b.date; b.n = {}; b.base = played(s); } return b; }
  // Сколько осталось сегодня. Ничего не меняет
  function left(s, what, date) { const n = isNew(s, date) ? {} : shelf(s).n, all = Object.values(n).reduce((a, x) => a + x, 0); return Math.max(0, Math.min(what ? CFG.EACH[what] - (n[what] || 0) : CFG.DAY, CFG.DAY - all)); }

  // Игра записывает, за что можно предложить бонус. Звать внутри той же db.change(), что платит за партию
  function slip(s, what, id, socks = 0, date = W.today()) { const b = see(s, date); if (!(what in CFG.EACH) || b.slips.some(q => q.what === what && q.id === id)) return; b.slips = [...b.slips, { what, id, socks: int(socks) }].slice(-CFG.KEEP); }
  const find = (s, what, id) => shelf(s).slips.find(q => q.what === what && q.id === id);
  // Что показать на кнопке, или null: предложений нет. Стройке квитанция не нужна, её проверяет сам город
  function offer(s, what, id, date = W.today()) {
    if (shelf(s).off) return null; const n = left(s, what, date), q = find(s, what, id); if (!n || what !== 'site' && !q || (what === 'flight' || what === 'round') && !q.socks) return null;
    return { what, id, left: n, socks: q?.socks || 0 };
  }
  // Забрать награду. Всё проверяется заново: пока шёл ролик, в соседней вкладке могли успеть раньше. Награда, отметка и счёт за день пишутся одной правкой.
  // give(s): особая награда игры, вернёт что-нибудь пустое, если давать уже нечего, и тогда попытка не тратится.
  // Бонусные носки не идут в счётчик socks: записки на холодильнике считают только заработанное игрой.
  function take(db, { what, id }, give, date = W.today()) {
    return db.change(s => {
      const b = see(s, date); if (!left(s, what, date)) return { ok: false, why: 'cap' }; const q = find(s, what, id); if (what !== 'site' && !q) return { ok: false, why: 'gone' };
      const extra = give ? give(s) : true; if (!extra) return { ok: false, why: 'gone' };
      if (q) { b.slips = b.slips.filter(x => x !== q); W.earn(s, q.socks); } b.n[what] = (b.n[what] || 0) + 1; return { ok: true, socks: q?.socks || 0, extra, left: left(s, '', date) };
    });
  }
  const toggle = db => db.change(s => { const b = shelf(s); return b.off = !b.off; });
  return { CFG, NAME, shelf, see, left, slip, offer, take, toggle };
})();
if (typeof module !== 'undefined') module.exports = Bonus;
