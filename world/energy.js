// Правила энергии (каши): копится сама, партия съедает миску, докупленное лежит сверху и не сгорает. Ни DOM, ни картинок, время приходит снаружи.
// Лежит в мире: s.energy = { have, extra, ms, last, owed, paid, orders }. Меняется только внутри db.change(). Числа: energy-config.js.
// have: сварилось само, не больше потолка. Поля нет или оно битое: плита полная. extra: докупленное, выше потолка. ms: сколько уже варится следующая миска.
// last, owed: часы, те же правила, что у стройки (World.clock): назад ничего не дарят. paid: номера партий, за которые уже съели. orders: номера покупок, которые уже выдали.
const Energy = (() => {
  const E = typeof ENERGY !== 'undefined' ? ENERGY : require('./energy-config.js'), W = typeof World !== 'undefined' ? World : require('./world.js'), U = typeof Unlock !== 'undefined' ? Unlock : require('../hub/unlock.js');
  const { CFG } = E, isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), num = v => Number.isFinite(v) && v > 0 ? v : 0, ids = a => (Array.isArray(a) ? a : []).filter(x => typeof x === 'string').slice(-CFG.KEEP), MOST = CFG.CAP + Math.floor(10 * CFG.CAP_HOME);
  const homes = s => isObj(s.town) && Array.isArray(s.town.built) ? s.town.built.filter(x => isObj(x) && x.wait !== true).length : 0;
  const on = s => U.open(s, 'energy'), cap = s => CFG.CAP + Math.floor(homes(s) * CFG.CAP_HOME), per = s => Math.max(CFG.PER_MIN, CFG.PER - homes(s) * CFG.PER_HOME) * W.aid(s, 'kasha');
  function shelf(s) { // чинит битое. Домов стало меньше (улетели): лишнее с плиты не выливаем, а кладём сверху
    const q = s.energy = isObj(s.energy) ? s.energy : {}, c = cap(s); q.extra = Math.min(CFG.EXTRA_MAX, Math.floor(num(q.extra)));
    q.have = Number.isFinite(q.have) && q.have >= 0 && q.have <= MOST ? Math.floor(q.have) : c; if (q.have > c) { q.extra += q.have - c; q.have = c; }
    q.ms = q.have < c ? Math.min(num(q.ms), per(s)) : 0; q.last = Number.isFinite(q.last) ? q.last : null; q.owed = num(q.owed); q.paid = ids(q.paid); q.orders = ids(q.orders); return q;
  }
  // Что будет к моменту now. live: сколько мс игра открыта с прошлого подсчёта, по часам, которые не переводят
  function cook(s, now, live) {
    const q = shelf(s), c = cap(s), p = per(s), { add, owed } = W.clock(q, now, live); let { have, ms } = q; if (have < c) { ms += add; const n = Math.min(c - have, Math.floor(ms / p)); have += n; ms = have < c ? ms - n * p : 0; } return { have, ms, owed };
  }
  function tick(s, now, live = 0) { if (!on(s)) return; const r = cook(s, now, live); Object.assign(s.energy, r, { last: now }); }
  // Для экрана: ничего не начисляет. all: всего мисок, left: через сколько следующая, 0: плита полная, full: когда сварится всё
  function look(s, now, live = 0) {
    if (!on(s)) return null; const { have, ms, owed } = cook(s, now, live), c = cap(s), p = per(s), { extra } = s.energy; return { have, extra, all: have + extra, cap: c, per: p, left: have < c ? p - ms : 0, full: have < c ? (c - have) * p - ms : 0, part: ms / p, rewound: owed > 6e4 };
  }
  const can = (s, now, live = 0) => !on(s) || look(s, now, live).all >= CFG.COST;
  // Съесть миску за партию id. Один номер ест один раз: повторный клик, вторая вкладка и перезагрузка получат ok без нового списания. Пока каши в игре нет, партии бесплатны
  function spend(s, id, now, live = 0) {
    if (!on(s)) return { ok: true, free: true }; tick(s, now, live); const q = s.energy; if (q.paid.includes(id)) return { ok: true, again: true }; if (q.have + q.extra < CFG.COST) return { ok: false };
    const own = Math.min(q.have, CFG.COST); q.have -= own; q.extra -= CFG.COST - own; q.paid = [...q.paid, id].slice(-CFG.KEEP); return { ok: true }; // сначала своя, докупленная ждёт
  }
  // Выдать набор. order: номер покупки, он выдаётся один раз. Денег тут нет: их спросит магазин в шаге 18, а сейчас всё понарошку
  function give(s, pack, order) { const p = E.pack(pack); if (!p || !on(s) || typeof order !== 'string') return 0; const q = shelf(s); if (q.orders.includes(order)) return 0; q.orders = [...q.orders, order].slice(-CFG.KEEP); q.extra = Math.min(CFG.EXTRA_MAX, q.extra + p.n); return p.n; }
  return { shelf, on, cap, per, tick, look, can, spend, give };
})();
if (typeof module !== 'undefined') module.exports = Energy;
