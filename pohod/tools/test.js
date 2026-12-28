// node pohod/tools/test.js: правила против оригинала ход в ход, подсказки и однократное начисление жителей
const assert = require('assert'), fs = require('fs'), path = require('path');
const P = require('../js/rules.js'), W = require('../../world/world.js'), Camp = require('../js/save.js'), { T } = P;
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const plain = o => JSON.parse(JSON.stringify(o)), pick = (r, a) => a[r() * a.length | 0];

// ---- оригинал как есть, без браузера: вместо страницы пустышка, вместо случая свой генератор ----
const SRC = fs.readFileSync(path.join(__dirname, '../../zip-src/mohnatiki-project/mohnatiki.html'), 'utf8').match(/<script>([\s\S]*)<\/script>/)[1];
const dummy = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => '' : k === 'querySelectorAll' ? () => [] : dummy, set: () => true, apply: () => dummy });
const boot = new Function('document', 'localStorage', 'matchMedia', 'setInterval', 'Math', 'innerWidth', 'innerHeight', SRC + `
  ;draw = () => {}; d = {}; return { act, test, get s() { return { lvl, party, pick, d, msg, camp, nodes, edges, path }; }, get home() { return home; } };`);
function original(camp, rng) {
  const math = Object.create(Math, { random: { value: () => rng() } }), store = { getItem: k => k === 'mohnatiki' ? JSON.stringify({ home: [], camp }) : null, setItem() {} };
  return boot(dummy, store, () => ({ matches: true }), () => 0, math, 800, 600);
}
const state = g => plain({ lvl: g.lvl, party: g.party, pick: g.pick, d: g.d, msg: g.msg, camp: g.camp, nodes: g.nodes, edges: g.edges, path: g.path });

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
    if (g.d.type == null) a = 'node:' + pick(r, [0, 1, 2].filter(g.canGo));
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
      const a = original(plain(camp), seeded(seed)), b = P.create({ camp: plain(camp), rng: seeded(seed) }), both = m => { a.act(m); b.act(m); moves++; assert.deepStrictEqual(state(b), plain(a.s), `поход ${seed}, ход ${m}`); };
      if (seed % 3 === 0) for (const m of ['cyc:0', 'add', 'add', 'add', 'set:2:1', 'add', 'drop:1', 'take', 'drop:0']) both(m);
      both('play'); trip(b, r, [.2, .75, .95, 1][seed % 4], g => { if (g.d.type != null) seen.add(g.d.type); for (const h of HEROES) if (r() < .1) g.hint(h); }, both);
      assert.deepStrictEqual(plain(b.home()), plain(a.home)); const n = b.party.length; ends[n === P.N ? 'win' : n ? 'part' : 'lost']++; both('new');
    }
    assert.equal(seen.size, 10); for (const k in ends) assert(ends[k] > 5, `мало исходов ${k}: ${ends[k]}`); console.log(`    ${TRIPS} походов, ${moves} ходов, дошли все/часть/никто: ${Object.values(ends).join('/')}`);
  },
  'карта: 5 рядов по 3, шесть фонарей, в отряде 12'() {
    const g = P.create({ rng: seeded(5) }); g.act('play'); assert.equal(g.party.length, 12); assert.deepEqual(g.nodes.map(r => r.length), [3, 3, 3, 3, 3]); g.act('node:0'); assert.equal(g.d.lives, 6); assert.equal(g.home(), null);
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
          const tryOut = ids => { const c = P.create({ rng: seeded(3) }); Object.assign(c, plain({ lvl: g.lvl, party, d: { ...d, sel: [] }, nodes: g.nodes, edges: g.edges, path: g.path })); if (t === T.flies) c.d.sel = d.seq.slice(0, d.step); ids.forEach(i => c.act('sel:' + i)); return c.d; };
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
  'мохнатик из лагеря не раздваивается по дороге'() {
    const old = { home: [], camp: [[2, 1, 0, 1], [1, 0, 0, 2]] }, db = W.open(box({ mohnatiki: old })), g = P.create({ camp: db.change(Camp.camp), rng: seeded(3) }); g.act('play'); assert.equal(g.camp.length, 0); db.change(s => Camp.start(s, g.party)); assert.equal(db.s.games.pohod.camp.length, 12);
    db.change(s => Camp.arrive(s, 'x', g.party.slice(0, 5))); assert.equal(db.s.games.pohod.camp.length, 7); assert(!db.s.games.pohod.camp.includes('2101') || g.party.slice(5).some(m => m.join('') === '2101'));
  },
};
let bad = 0; for (const [name, fn] of Object.entries(tests)) try { fn(); console.log('ок  ' + name); } catch (e) { bad++; console.log('НЕТ ' + name + '\n' + (e.stack || e).slice(0, 1500)); }
console.log(bad ? `Не прошло: ${bad}` : `Все ${Object.keys(tests).length} прошли`); process.exitCode = bad ? 1 : 0;
