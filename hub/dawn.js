// Первое утро: от самовара до первого полёта. Обломки → дом → диван → носки → радар → огоньки. Правила, ни DOM, ни картинок. Рисует dawn-art.js.
// Лежит в мире: s.dawn = { v: 1, junk: [обломки, что ещё лежат], dug, socks: [носки, что ещё висят], radar: null | { need, done, last, owed } | 1, end }. Меняется только внутри db.change().
// Заводит его только конец вступления (begin). Нет полки: старая игра, там диван и огоньки уже есть, и утро ничего не держит.
// Каждая вещь появляется из дела игрока: дом из обломков, диван из-под кучи, радар из носков, огоньки из радара.
const Dawn = (() => {
  const T = typeof TOWN !== 'undefined' ? TOWN : require('./config.js'), W = typeof World !== 'undefined' ? World : require('../world/world.js');
  // Где что лежит. Всё в просвете второго самовара, не на участках и не под героями
  const JUNK = [{ x: 1135, y: 965 }, { x: 1440, y: 1015 }, { x: 1165, y: 1225 }, { x: 1465, y: 1215 }], SOCKS = [{ x: 1050, y: 985 }, { x: 1255, y: 1242 }, { x: 1648, y: 1142 }, { x: 1390, y: 1262 }, { x: 1085, y: 1150 }];
  const DIG = 3, NEED = 8000, KICKS = 5, HOME = 1; // DIG: сколько раз копнуть кучу. NEED: радар, мс. HOME: участок первого дома, туда сносят обломки
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), num = v => Number.isFinite(v) && v > 0 ? v : 0, on = s => isObj(s.dawn) && !s.dawn.end, homes = s => (Array.isArray(s.town?.built) ? s.town.built : []).filter(x => x?.wait !== true).length;
  const begin = s => { s.dawn = { v: 1, junk: JUNK.map((_, i) => i), dug: 0, socks: SOCKS.map((_, i) => i), radar: null }; };
  function shelf(s) { // чинит битое. Не начинали: null
    if (!isObj(s.dawn)) return null; const q = s.dawn, list = (a, n) => [...new Set(Array.isArray(a) ? a : [])].filter(i => Number.isInteger(i) && i >= 0 && i < n); q.junk = list(q.junk, JUNK.length); q.socks = list(q.socks, SOCKS.length); q.dug = Math.min(DIG, Math.floor(num(q.dug)));
    if (q.radar !== 1) { if (!isObj(q.radar)) q.radar = null; else { const r = q.radar; r.need = num(r.need) || NEED; r.done = Math.min(num(r.done), r.need); r.owed = num(r.owed); r.last = Number.isFinite(r.last) ? r.last : null; } } return q;
  }
  // Что делать сейчас: junk, home и till (их ведут цели дома и корзины), couch, socks, radar, light (радар готов, огоньки ещё не показаны). null: утро прошло
  const step = s => { if (!on(s)) return null; const q = shelf(s); return q.junk.length ? 'junk' : !homes(s) ? 'home' : !(s.total?.till > 0) ? 'till' : q.dug < DIG ? 'couch' : q.socks.length ? 'socks' : q.radar !== 1 ? 'radar' : 'light'; };
  // Подобрать обломок или носок. Второй раз и не вовремя: false
  function pick(s, k, i) { if (!['junk', 'socks'].includes(k) || step(s) !== k) return false; const a = s.dawn[k], at = a.indexOf(i); if (at < 0) return false; a.splice(at, 1); return true; }
  function dig(s) { if (step(s) !== 'couch') return false; s.dawn.dug++; return true; }
  const done = (r, now, live) => { const { add, owed } = W.clock(r, now, live); return { v: Math.min(r.need, r.done + add), owed }; };
  function tick(s, now, live = 0) { if (step(s) !== 'radar' || !s.dawn.radar) return []; const r = s.dawn.radar, q = done(r, now, live); Object.assign(r, { done: q.v, owed: q.owed, last: now }); if (q.v < r.need) return []; s.dawn.radar = 1; return [{ t: 'radar' }]; }
  // Нажали на радар: первый раз начать, дальше пинать. Ответ: null или события
  function kick(s, now, live = 0) { if (step(s) !== 'radar') return null; if (!s.dawn.radar) { s.dawn.radar = { need: NEED, done: 0, last: now, owed: 0 }; return []; } const e = tick(s, now, live); if (e.length) return e; const r = s.dawn.radar; r.done = Math.min(r.need, r.done + r.need / KICKS); return tick(s, now); }
  const look = (s, now, live = 0) => { const r = on(s) && isObj(s.dawn.radar) ? s.dawn.radar : null; return r ? { p: done(r, now, live).v / r.need } : null; };
  function end(s) { if (step(s) !== 'light') return false; s.dawn = { v: 1, end: 1 }; return true; }
  // Счёт для цели: сколько сделано. Утро позади: всё
  const have = (s, k) => { if (!on(s)) return isObj(s.dawn) ? 99 : 0; const q = shelf(s); return k === 'junk' ? JUNK.length - q.junk.length : k === 'couch' ? q.dug : k === 'socks' ? SOCKS.length - q.socks.length : +(q.radar === 1); };
  return { JUNK, SOCKS, DIG, NEED, KICKS, HOME, AT: T.HEARTH.radar, begin, land: shelf, on, step, pick, dig, kick, tick, look, end, have };
})();
if (typeof module !== 'undefined') module.exports = Dawn;
