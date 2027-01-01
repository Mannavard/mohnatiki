// node pohod/tools/test.js: правила против оригинала ход в ход, ветвящаяся карта, подсказки и однократное начисление жителей
const assert = require('assert'), fs = require('fs'), path = require('path');
const P = require('../js/rules.js'), M = require('../js/map.js'), W = require('../../world/world.js'), Camp = require('../js/save.js'), { T } = P;
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const plain = o => JSON.parse(JSON.stringify(o)), pick = (r, a) => a[r() * a.length | 0];

// ---- оригинал как есть, без браузера: вместо страницы пустышка, вместо случая свой генератор ----
const SRC = fs.readFileSync(path.join(__dirname, '../../zip-src/mohnatiki-project/mohnatiki.html'), 'utf8').match(/<script>([\s\S]*)<\/script>/)[1];
const dummy = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => '' : k === 'querySelectorAll' ? () => [] : dummy, set: () => true, apply: () => dummy });
const boot = new Function('document', 'localStorage', 'matchMedia', 'setInterval', 'Math', 'innerWidth', 'innerHeight', SRC + `
  ;draw = () => {}; d = {}; gen = () => { path = []; }; // карта теперь своя, у оригинала берём только испытания
  return { act, test, trial(t) { nodes[lvl - 1] = [t]; act('node:0'); }, get s() { return { lvl, party, pick, d, msg, camp }; }, get home() { return home; } };`);
function original(camp, rng) {
  const math = Object.create(Math, { random: { value: () => rng() } }), store = { getItem: k => k === 'mohnatiki' ? JSON.stringify({ home: [], camp }) : null, setItem() {} };
  return boot(dummy, store, () => ({ matches: true }), () => 0, math, 800, 600);
}
const state = g => plain({ lvl: g.lvl, party: g.party, pick: g.pick, d: g.d, msg: g.msg, camp: g.camp });

// Правильный ход, если знать все тайны: так проверяем и выигрыши, и проигрыши
function solve(g) {
  const { d, party } = g, w = d.wait, t = d.type, same = g.same;
  if (t === T.holes) { const i = d.sel[0] ?? w[0]; return d.sel.length ? 'hole:' + d.map[party[i][d.t]] : 'sel:' + i; }
  if (t === T.owl) return 'sel:' + w.find(i => same(party[i], d.secret) === 4);
  if (t === T.chain) return 'sel:' + (w.find(i => !d.prev || same(party[i], d.prev) >= 2));
  if (t === T.wizard) return 'sel:' + w.find(i => party[i][d.a] === d.va && party[i][d.b] !== d.vb);
  if (t === T.flies) return 'sel:' + d.seq[d.step];
  if (t === T.falls) { const v = d.ord.find(o => w.some(j => party[j][d.a] === o)); return 'sel:' + w.find(j => party[j][d.a] === v); }
  const sets = (from, n) => n ? from.flatMap((x, i) => sets(from.slice(i + 1), n - 1).map(c => [x, ...c])) : [[]], ok = c => t === T.raft ? g.eyes(c) === d.T : t === T.boat ? party[c[0]][d.a] === party[c[1]][d.a] && party[c[0]][d.b] !== party[c[1]][d.b] : t === T.photo ? same(party[c[0]], party[c[1]]) === d.K : new Set(c.map(i => party[i][d.a])).size === 3;
  const all = (t === T.raft ? [1, 2, 3].flatMap(n => sets(w, n)) : sets(w, P.SIZE[t])).filter(ok), set = all.find(c => d.sel.every(i => c.includes(i)));
  return 'sel:' + (set ? set.find(i => !d.sel.includes(i)) : d.sel[0]);
}
// Один поход: ходы случайны, skill задаёт долю верных. each вызывается перед каждым ходом
function trip(g, r, skill, each = () => {}, go = a => g.act(a)) {
  for (let guard = 0; g.lvl < 6; guard++) {
    assert(guard < 3000, 'поход не заканчивается'); each(g); let a;
    if (g.d.type == null) a = 'node:' + pick(r, g.map.nodes[g.at].to);
    else if (g.d.over) a = 'next';
    else if (r() < skill) a = solve(g);
    else if (g.d.type === T.holes && g.d.sel.length) a = 'hole:' + (r() * 3 | 0); else a = 'sel:' + pick(r, g.d.wait);
    go(a);
  }
}
const box = (o = {}) => { const m = new Map(Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)])); return { m, getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); } }; };
const HEROES = ['kisel', 'valenok', 'glaz'], TRIPS = 400;

const tests = {
  'правила ход в ход совпадают с оригиналом, подсказки ничего не меняют'() {
    const seen = new Set(), ends = { win: 0, part: 0, lost: 0 }; let moves = 0;
    for (let seed = 1; seed <= TRIPS; seed++) {
      const r = seeded(seed * 77), camp = Array.from({ length: seed % 4 * 3 }, () => [0, 0, 0, 0].map(() => r() * 3 | 0));
      const a = original(plain(camp), seeded(seed)), b = P.create({ camp: plain(camp), rng: seeded(seed), seed }), both = m => { const n = m.startsWith('node:') ? b.map.nodes[+m.slice(5)] : null; if (n && n.kind !== 'trial') { b.act(m); return; } if (n) a.trial(n.t); else a.act(m); b.act(m); moves++; assert.deepStrictEqual(state(b), plain(a.s), `поход ${seed}, ход ${m}`); };
      if (seed % 3 === 0) for (const m of ['cyc:0', 'add', 'add', 'add', 'set:2:1', 'add', 'drop:1', 'take', 'drop:0']) both(m);
      both('play'); trip(b, r, [.2, .75, .95, 1][seed % 4], g => { if (g.d.type != null) seen.add(g.d.type); for (const h of HEROES) if (r() < .1) g.hint(h); }, both);
      assert.deepStrictEqual(plain(b.home()), plain(a.home)); const n = b.party.length; ends[n === P.N ? 'win' : n ? 'part' : 'lost']++; both('new');
    }
    assert.equal(seen.size, 10); for (const k in ends) assert(ends[k] > 5, `мало исходов ${k}: ${ends[k]}`); console.log(`    ${TRIPS} походов, ${moves} ходов, дошли все/часть/никто: ${Object.values(ends).join('/')}`);
  },
  'шесть фонарей, в отряде 12, ходить можно только по ниткам'() {
    const g = P.create({ rng: seeded(5), seed: 5 }), first = g.map; g.act('play'); assert.equal(first, null); assert.equal(g.party.length, 12); assert.equal(g.at, g.map.start);
    for (const n of g.map.nodes) if (!g.map.nodes[g.at].to.includes(n.id)) { g.act('node:' + n.id); assert.equal(g.at, g.map.start); } const [one, two] = g.map.nodes[g.at].to; g.act('node:' + one); assert.equal(g.d.lives, 6); assert.equal(g.home(), null); g.act('node:' + two); assert.equal(g.at, one, 'посреди испытания не свернуть');
  },
  'лёгкие узлы не трогают отряд, фонари и номер шага'() {
    let n = 0; for (let seed = 1; seed <= 200; seed++) { const g = P.create({ rng: seeded(seed), seed }), r = seeded(seed + 9), kinds = []; g.act('play'); trip(g, r, 1, () => {}, a => {
      const to = a.startsWith('node:') && g.map.nodes[+a.slice(5)], was = plain([g.lvl, g.party, g.camp, g.used]); g.act(a); if (!to) return; kinds.push(to.kind); if (to.kind === 'trial') { assert.equal(g.d.type, to.t); return; } n++; assert.deepStrictEqual(plain([g.lvl, g.party, g.camp, g.used]), was); assert.equal(g.d.type, undefined); assert.equal(g.find, to);
    }); assert.equal(kinds.filter(k => k === 'trial').length, 5); assert.equal(g.party.length, 12); } assert(n > 200);
  },
  'карта на 3000 seed: всё достижимо, 5 испытаний на любом пути, есть развилки и слияния'() {
    const stat = { дорог: 0, узлов: 0, лёгких: 0, повторов: 0 }, shapes = new Set(), SEEDS = 3000;
    for (let seed = 0; seed < SEEDS; seed++) {
      const m = M.make(seed), N = m.nodes, at = 'карта ' + seed; assert.deepStrictEqual(plain(M.make(seed)), plain(m), at + ': повторяется'); N.forEach((n, i) => assert.equal(n.id, i));
      const from = N.map(n => N.filter(q => q.to.includes(n.id))); assert.equal(M.ahead(m, m.start).size, N.length, at + ': есть недостижимый узел');
      for (const n of N) { assert(M.ahead(m, n.id).has(m.city), at + ': тупик'); assert.equal(new Set(n.to).size, n.to.length, at + ': двойная нитка'); for (const id of n.to) assert(N[id].row > n.row, at + ': назад'); }
      const rows = m.rows.map(r => r.length); shapes.add('' + rows); rows.forEach((n, r) => { assert(n >= 2 && n <= 4); assert(!r || n !== rows[r - 1], at + ': ровная сетка'); });
      for (let r = 1; r < 5; r++) { // на каждом перегоне между рядами есть и выбор, и встреча
        const part = N.filter(n => n.row >= r && n.row < r + 1); assert(part.some(n => n.to.length > 1), at + ': нет развилки после ряда ' + r); assert(N.some(n => n.row > r && n.row <= r + 1 && from[n.id].length > 1), at + ': нет слияния');
      }
      for (const row of m.rows) assert.equal(new Set(row.map(id => N[id].t)).size, row.length, at + ': одинаковые в ряду');
      const light = N.filter(n => M.LIGHT.includes(n.kind)); assert(light.length >= 4, at); for (const n of light) { const [lo, hi] = M.SOCKS[n.kind]; assert(n.socks >= lo && n.socks <= hi); }
      (function walk(id, seen) { const n = N[id]; if (n.kind === 'city') { assert.equal(seen.length, 5, at + ': испытаний не 5'); assert(seen.every((t, i) => t !== seen[i - 1]), at + ': подряд одно и то же'); stat.дорог++; if (new Set(seen).size < 5) stat.повторов++; return; } for (const q of n.to) walk(q, N[q].kind === 'trial' ? [...seen, N[q].t] : seen); })(m.start, []);
      stat.узлов += N.length; stat.лёгких += light.length;
    }
    assert(shapes.size > 20); console.log(`    разных форм ${shapes.size}, в среднем на карту: дорог ${(stat.дорог / SEEDS).toFixed(1)}, узлов ${(stat.узлов / SEEDS).toFixed(1)}, лёгких ${(stat.лёгких / SEEDS).toFixed(1)}; дорог с повтором испытания ${(stat.повторов / stat.дорог * 100).toFixed(1)}%`);
  },
  'рисунок карты: нитки не задевают чужие узлы и подписи, узлы не налезают друг на друга'() {
    let least = 1e9; for (const [W, big] of [[292], [324], [352], [400], [520], [652], [652, false]]) for (let seed = 0; seed < 1200; seed++) {
      const m = M.make(seed), L = M.layout(m, W, big), at = `карта ${seed}, ширина ${W}`, box = n => { const a = L.at[n.id]; return { x1: a.x - a.size / 2, x2: a.x + a.size / 2, y1: a.top, y2: a.y + a.size / 2 }; }, tag = n => { const l = L.at[n.id].label; return { x1: l.x, x2: l.x + l.w, y1: l.y, y2: l.y + l.h }; };
      const own = m.nodes.filter(n => n.kind !== 'start' && n.kind !== 'city'), rects = own.flatMap(n => [{ id: n.id, ...box(n) }, { id: n.id, ...tag(n) }]);
      for (const r of rects) assert(r.x1 >= 0 && r.x2 <= W && r.y1 > 0 && r.y2 < L.H, at + ': за краем'); for (const n of own) assert(L.at[n.id].size >= 44, at + ': мелкая цель');
      rects.forEach((a, i) => rects.slice(i + 1).forEach(b => { if (a.id !== b.id) if (!(a.x2 <= b.x1 || b.x2 <= a.x1 || a.y2 <= b.y1 || b.y2 <= a.y1)) assert.fail(at + ': налезли ' + a.id + ' и ' + b.id); }));
      assert.equal(L.links.length, m.nodes.reduce((a, n) => a + n.to.length, 0), at); for (const l of L.links) {
        assert(m.nodes[l.from].to.includes(l.to)); l.curves.forEach((c, i) => { if (i) assert.deepEqual(c.a, l.curves[i - 1].b, at + ': нитка порвана'); }); const near = rects.filter(r => r.id !== l.from && r.id !== l.to);
        for (const c of l.curves) for (let k = 0; k <= 20; k++) { const p = M.point(c, k / 20); for (const r of near) { const d = Math.hypot(Math.max(r.x1 - p.x, 0, p.x - r.x2), Math.max(r.y1 - p.y, 0, p.y - r.y2)); if (d < least) least = d; if (!(d >= 6)) assert.fail(`${at}: нитка ${l.from}-${l.to} в ${d.toFixed(1)} px от узла ${r.id}`); } }
      }
    }
    console.log(`    ближе ${least.toFixed(1)} px от середины нитки до чужого узла не бывает`);
  },
  'носки с узлов: один раз, и после перезагрузки тоже'() {
    const b = box(), db = W.open(b), seed = db.change(s => Camp.road(s)).seed, m = M.make(seed), n = m.nodes.find(q => q.kind === 'chest'); assert.equal(db.change(s => Camp.take(s, seed, n.id, n.socks)), n.socks); assert.equal(db.s.socks, n.socks); assert.equal(W.counted(db.s, 'socks'), n.socks);
    const again = W.open(b); assert.equal(again.change(s => Camp.road(s)).seed, seed, 'карта после перезагрузки та же'); assert.equal(again.change(s => Camp.take(s, seed, n.id, n.socks)), null); assert.equal(again.s.socks, n.socks);
    again.change(s => Camp.arrive(s, 'a', [[0, 0, 0, 0]], seed)); assert.equal(again.s.games.pohod.road, undefined); assert.equal(db.change(s => Camp.take(s, seed, n.id + 1, 5)), null, 'поход уже закончен в другой вкладке'); const next = db.change(s => Camp.road(s)).seed; assert.notEqual(next, seed);
    db.change(s => Camp.arrive(s, 'b', [], seed)); assert.equal(db.s.games.pohod.road.seed, next, 'чужую карту не стираем');
  },
  'поход, начатый на старой карте: все ждут в лагере и выходят на новую'() {
    const b = box(), old = W.open(b), team = Array.from({ length: 12 }, (_, i) => [i % 3, (i / 3 | 0) % 3, i / 9 | 0, 1]); old.change(s => { s.games.pohod = { camp: team.map(W.toKey), home: 7, last: ['0000'], done: ['x'] }; });
    const db = W.open(b), g = P.create({ camp: Camp.camp(db.s), rng: seeded(8), seed: db.change(s => Camp.road(s)).seed }); g.act('play'); assert.deepEqual(g.party.map(W.toKey).sort(), team.map(W.toKey).sort()); db.change(s => Camp.start(s, g.party)); assert.equal(db.s.games.pohod.camp.length, 12);
    trip(g, seeded(1), 1); db.change(s => Camp.arrive(s, 'y', g.home(), g.seed)); assert.equal(db.s.games.pohod.home, 19); assert.equal(db.s.games.pohod.camp.length, 0); assert.deepEqual(db.s.games.pohod.done, ['x', 'y']);
    old.change(s => { s.games.pohod.road = { seed: 'мусор' }; }); assert(Number.isInteger(db.change(s => Camp.road(s)).seed));
  },
  'у каждого героя одна подсказка за поход, в новом походе снова одна'() {
    const g = P.create({ rng: seeded(9) }), r = seeded(1), got = { kisel: 0, valenok: 0, glaz: 0 }; assert.equal(g.hint('glaz'), null);
    for (let n = 1; n <= 3; n++) { g.act('play'); assert.equal(g.hint('glaz'), null, 'на карте подсказок нет'); trip(g, r, 1, () => HEROES.forEach(h => { if (g.hint(h)) got[h]++; })); HEROES.forEach(h => assert.equal(got[h], n, h)); g.act('new'); }
  },
  'подсказки правдивы во всех испытаниях и не решают их целиком'() {
    const told = {}, spent = {};
    for (let seed = 1; seed <= 500; seed++) {
      const r = seeded(seed), g = P.create({ rng: seeded(seed + 5e4) }); g.act('play');
      trip(g, r, .8, () => {
        const { d, party } = g, t = d.type; if (t == null || d.over || r() < .5) return;
        for (const id of HEROES) {
          g.used = {}; g.hints = []; const h = g.hint(id), key = t + id; (told[key] ??= [0, 0])[h ? 0 : 1]++; if (!h) { assert(!g.used[id], 'пустая подсказка не тратится'); continue; }
          spent[key] = 1; const at = `испытание ${t}, ${id}, поход ${seed}`, all = [...(h.yes || []), ...(h.no || [])]; assert(all.every(i => d.wait.includes(i)), at);
          if (d.wait.length > 3) assert((h.yes || []).length <= 3 && (h.no || []).length <= (t === T.owl ? 9 : 3), at);
          if (h.say === 'by') assert.equal(h.trait, t === T.holes ? d.t : d.a, at);
          if (h.say === 'equal') assert.equal(h.trait, d.a, at);
          if (h.say === 'dream') assert.equal(d.secret[h.trait], h.value, at);
          if (h.say === 'notrait') assert(t === T.holes ? h.trait !== d.t : t === T.boat ? h.trait !== d.a && h.trait !== d.b : h.trait !== d.a, at);
          if (h.say === 'hole') assert.equal(d.map[party[h.yes[0]][d.t]], h.hole, at);
          if (t === T.owl) { assert(all.every(i => g.same(party[i], d.secret) < 4), at); const left = d.wait.filter(i => !d.log.some(l => l[0] === i) && !(h.no || []).includes(i)); if (h.no) assert(left.length >= 2, at + ': сова не должна быть раскрыта'); }
          if (h.say === 'near') assert.equal(g.same(party[h.yes[0]], d.secret), h.n, at);
          if (h.say === 'count') assert.equal(h.n, d.wait.filter(i => party[i][d.a] === d.va && party[i][d.b] !== d.vb).length, at);
          // Верный ход принимается, отмеченные лишние нет: пробуем на копии
          const tryOut = ids => { const c = P.create({ rng: seeded(3) }); Object.assign(c, plain({ lvl: g.lvl, party, d: { ...d, sel: [] }, map: g.map, at: g.at, path: g.path })); if (t === T.flies) c.d.sel = d.seq.slice(0, d.step); ids.forEach(i => c.act('sel:' + i)); return c.d; };
          if (h.say === 'set' || h.say === 'one') { const c = tryOut(h.yes); assert.equal(c.lives, d.lives, at); if (t !== T.flies) assert(c.done.length > d.done.length, at); else assert(c.step > d.step || c.done.length > d.done.length, at); }
          if (h.no && [T.chain, T.wizard, T.flies].includes(t)) for (const i of h.no) assert.equal(tryOut([i]).lives, d.lives - 1, at);
          if (h.no && P.SIZE[t] === 2) for (const i of h.no) if (h.one !== undefined || (h.withSel && d.sel.length)) assert.equal(tryOut([h.one ?? d.sel[0], i]).lives, d.lives - 1, at);
        }
      });
    }
    for (let t = 0; t < 10; t++) for (const id of ['kisel', 'glaz']) assert(spent[t + id], `${id} молчит в испытании ${t}`); assert.equal(Object.keys(spent).filter(k => k.endsWith('valenok')).length, 10);
    const quiet = Object.entries(told).filter(([, [y, n]]) => n > y).map(([k, v]) => k + ' ' + v); console.log('    чаще молчат, чем говорят: ' + (quiet.join(', ') || 'никто'));
  },
  'совет про ход гаснет после хода, тайна держится до конца испытания'() {
    const g = P.create({ rng: seeded(2) }); g.act('play'); let secret = 0, tip = 0;
    trip(g, seeded(4), 1, () => { if (g.d.type == null || g.d.over) return; const h = g.hint('kisel') || g.hint('glaz'); if (!h) return; assert(g.live().includes(h)); const n = g.d.done.length, mine = g.d; while (g.d.done.length === n && !g.d.over) g.act(solve(g)); if (g.d === mine) { assert.equal(g.live().includes(h), !!h.keep); h.keep ? secret++ : tip++; } }); assert(secret + tip > 0);
  },
  '12 дошедших становятся жителями ровно один раз'() {
    const b = box(), db = W.open(b), g = P.create({ camp: db.change(Camp.camp), rng: seeded(12) }), id = Camp.tripId(); g.act('play'); db.change(s => Camp.start(s, g.party)); assert.equal(db.s.games.pohod.camp.length, 12, 'в пути все записаны в лагерь');
    let res; trip(g, seeded(1), 1, () => { if (g.home() && !res) res = db.change(s => Camp.arrive(s, id, g.home())); }); assert.equal(g.party.length, 12); assert.equal(res.length, 12);
    const was = b.m.get(W.KEY), total = db.s.residents.reduce((a, r) => a + r.n, 0); assert.equal(total, 15); for (const m of g.party) assert(W.has(db.s, m)); assert.equal(db.s.games.pohod.camp.length, 0); assert.equal(db.s.games.pohod.last.length, 12);
    for (let i = 0; i < 3; i++) assert.equal(db.change(s => Camp.arrive(s, id, g.home())), null); assert.equal(W.open(b).change(s => Camp.arrive(s, id, g.home())), null, 'и после перезагрузки'); assert.equal(b.m.get(W.KEY), was);
  },
  'две вкладки: каждый поход засчитан один раз, в любом порядке'() {
    const b = box(), one = W.open(b), two = W.open(b), A = [[0, 0, 0, 0]], B = [[0, 0, 0, 0], [1, 1, 1, 1]]; one.change(s => Camp.start(s, A)); two.change(s => Camp.start(s, B));
    assert.equal(two.change(s => Camp.arrive(s, 'b', B)).length, 2); assert.equal(one.change(s => Camp.arrive(s, 'a', A))[0].isNew, false); assert.equal(two.change(s => Camp.arrive(s, 'b', B)), null); assert.equal(W.met(one.reload(), '0000'), 2); assert.deepEqual(one.s.games.pohod.camp, []);
  },
  'встреченный раньше вид растит счётчик, новый помечен новым'() {
    const db = W.open(box()), r = db.change(s => Camp.arrive(s, 'x', [[0, 0, 1, 0], [2, 1, 0, 1], [2, 1, 0, 1]])); assert.deepEqual(r, [{ k: '0010', isNew: false, n: 2 }, { k: '2101', isNew: true, n: 1 }, { k: '2101', isNew: false, n: 2 }]);
  },
  'не дошёл никто: жителей не прибавилось, все в лагере'() {
    const db = W.open(box()), p = [[0, 0, 0, 0], [1, 1, 1, 1]]; db.change(s => Camp.start(s, p)); assert.deepEqual(db.change(s => Camp.arrive(s, 'x', [])), []); assert.equal(db.s.residents.length, 3); assert.deepEqual(db.s.games.pohod.camp, ['0000', '1111']);
  },
  'Коробка подбирает одного отставшего, сначала незнакомого, и тоже один раз'() {
    const db = W.open(box()), p = [[0, 0, 1, 0], [1, 1, 1, 1], [2, 2, 2, 2]]; db.change(s => { s.town.built = [{ b: 'box', plot: 0 }]; Camp.start(s, p); }); const r = db.change(s => Camp.arrive(s, 'x', [[2, 2, 2, 2]]));
    assert.deepEqual(r, [{ k: '2222', isNew: true, n: 1 }, { k: '1111', isNew: true, n: 1, boxed: true }]); assert.deepEqual(db.s.games.pohod.camp, ['0010']); assert.equal(db.change(s => Camp.arrive(s, 'x', [[2, 2, 2, 2]])), null);
    assert.deepEqual(db.change(s => Camp.arrive(s, 'y', [])), [{ k: '0010', isNew: false, n: 2, boxed: true }], 'никто не дошёл, коробка всё равно едет'); assert.deepEqual(db.change(s => Camp.arrive(s, 'z', [])), [], 'подбирать некого');
  },
  'Торшер-маяк: носков втрое больше, без него как раньше'() { const s = W.fresh(); assert.equal(Camp.loot(s, 4), 4); s.town.built = [{ b: 'lamp', plot: 0 }]; assert.equal(Camp.loot(s, 4), 12); },
  'чай из Чайник-дома: ещё одна подсказка любого героя, ту же самую не продаёт'() {
    let poured = 0, same = 0; for (let n = 1; n <= 40; n++) { const g = P.create({ rng: seeded(n) }), r = seeded(n); g.act('play'); let mine = 0; trip(g, r, 1, () => { if (mine || !g.canHint('glaz')) return; if (!g.hint('glaz')) return; assert(!g.canHint('glaz')); g.tea = 1; assert(g.canHint('glaz')); const had = g.hints.length, h = g.hint('glaz'); mine = 1; if (h) { poured++; assert.equal(g.tea, 0); assert.equal(g.hints.length, had + 1); } else { same++; assert.equal(g.tea, 1, 'чай не потрачен'); } g.tea = 0; }); }
    assert(poured + same > 20);
  },
  'мохнатик из лагеря не раздваивается по дороге'() {
    const old = { home: [], camp: [[2, 1, 0, 1], [1, 0, 0, 2]] }, db = W.open(box({ mohnatiki: old })), g = P.create({ camp: db.change(Camp.camp), rng: seeded(3) }); g.act('play'); assert.equal(g.camp.length, 0); db.change(s => Camp.start(s, g.party)); assert.equal(db.s.games.pohod.camp.length, 12);
    db.change(s => Camp.arrive(s, 'x', g.party.slice(0, 5))); assert.equal(db.s.games.pohod.camp.length, 7); assert(!db.s.games.pohod.camp.includes('2101') || g.party.slice(5).some(m => m.join('') === '2101'));
  },
};
let bad = 0; for (const [name, fn] of Object.entries(tests)) try { fn(); console.log('ок  ' + name); } catch (e) { bad++; console.log('НЕТ ' + name + '\n' + (e.stack || e).slice(0, 1500)); }
console.log(bad ? `Не прошло: ${bad}` : `Все ${Object.keys(tests).length} прошли`); process.exitCode = bad ? 1 : 0;
