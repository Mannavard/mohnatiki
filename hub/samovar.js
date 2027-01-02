// Самовар: главное здание. Был реактором корабля, теперь греет остров. Уровни, цена, время, пинки. Ни DOM, ни картинок, время приходит снаружи.
// Лежит в мире: s.samovar = { lv, up: { need, done, last, owed } }. Меняется только внутри db.change(). Первый уровень: чуть тёплый, второй получают во вступлении.
// Последние FREE секунд Валенок допинывает даром. Самовар летит с нами, поэтому на новом острове уровень остаётся.
const Samovar = (() => {
  const W = typeof World !== 'undefined' ? World : require('../world/world.js'), S = 1000, M = 60 * S, H = 60 * M, MAX = 10, FREE = 2 * M, KICKS = 5, WARM = .02;
  // Чтобы стать уровнем lv: сколько греть, сколько носков, сколько спасённых (без троих героев) и сколько домов
  const ROWS = [null, null, [6 * S, 0, 0, 0], [M, 15, 1, 1], [3 * M, 25, 2, 2], [8 * M, 40, 4, 3], [20 * M, 100, 6, 4], [45 * M, 250, 9, 5], [2 * H, 500, 12, 6], [4 * H, 900, 16, 7], [8 * H, 1400, 20, 8]];
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), num = v => Number.isFinite(v) && v > 0 ? v : 0, HEROES = W.HEROES.length;
  const homes = s => (Array.isArray(s.town?.built) ? s.town.built : []).filter(x => isObj(x) && x.wait !== true).length, folk = s => Math.max(0, s.residents.length - HEROES);
  function shelf(s) {
    const q = s.samovar = isObj(s.samovar) ? s.samovar : {}; q.lv = Math.max(1, Math.min(MAX, Math.floor(num(q.lv)) || 1)); const u = q.up;
    if (u !== undefined) { if (!isObj(u) || q.lv >= MAX) delete q.up; else { u.need = num(u.need) || ROWS[q.lv + 1][0]; u.done = Math.min(num(u.done), u.need); u.owed = num(u.owed); u.last = Number.isFinite(u.last) ? u.last : null; } } return q;
  }
  const level = s => Math.max(1, Math.min(MAX, Math.floor(num(s.samovar?.lv)) || 1)), warm = s => 1 + WARM * (level(s) - 1); // warm: во столько раз быстрее сохнут носки
  // Что нужно на следующий уровень. null: выше некуда
  function ask(s) { const lv = level(s) + 1, r = ROWS[lv]; return r ? { lv, ms: r[0], socks: r[1], folk: r[2], homes: r[3], have: { socks: s.socks, folk: folk(s), homes: homes(s) } } : null; }
  function why(s) { const a = ask(s); return !a ? 'max' : s.samovar?.up ? 'busy' : a.have.homes < a.homes ? 'homes' : a.have.folk < a.folk ? 'folk' : a.have.socks < a.socks ? 'poor' : null; }
  function start(s, now) { const q = shelf(s); if (why(s)) return false; const a = ask(s); if (a.socks && !W.pay(s, a.socks)) return false; q.up = { need: a.ms, done: 0, last: now, owed: 0 }; return true; }
  const done = (u, now, live) => { const { add, owed } = W.clock(u, now, live); return { v: Math.min(u.need, u.done + add), owed }; };
  function tick(s, now, live = 0) { const q = shelf(s), u = q.up; if (!u) return []; const r = done(u, now, live); Object.assign(u, { done: r.v, owed: r.owed, last: now }); if (r.v < u.need) return []; q.lv++; delete q.up; return [{ t: 'samovar', lv: q.lv }]; }
  // Для экрана, ничего не меняет. free: Валенок уже может допинать. kick: сколько снимает один пинок
  function look(s, now, live = 0) { const lv = level(s), u = s.samovar?.up; if (!isObj(u) || lv >= MAX) return { lv, up: false }; const left = Math.max(0, u.need - done(u, now, live).v); return { lv, up: true, left, p: 1 - left / u.need, free: left <= FREE, kick: Math.min(u.need, FREE) / KICKS }; }
  function kick(s, now, live = 0) { tick(s, now, live); const q = look(s, now, 0); if (!q.up || !q.free) return null; const u = s.samovar.up; u.done = Math.min(u.need, u.done + q.kick); return { saved: q.kick, events: tick(s, now) }; }
  // Сохранение до самовара: уровень по числу домов. Кто уже летал по островам, грел его не раз
  const from = s => Math.min(MAX, Math.max(homes(s) + 1, Array.isArray(s.space?.worlds) && s.space.worlds.length ? 6 : 1));
  return { MAX, FREE, KICKS, WARM, ROWS, shelf, level, warm, ask, why, start, tick, look, kick, from };
})();
if (typeof module !== 'undefined') module.exports = Samovar;
