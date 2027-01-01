// node pohod/tools/teach-test.js: примеры к испытаниям честные, не знают тайн, не показывают на отряд игрока и ничего не меняют в игре
const assert = require('assert'), P = require('../js/rules.js'), Lesson = require('../js/teach.js'), Show = require('../../style/show.js'), { T } = P;
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const art = { mon: m => 'mon' + m.join(''), pic: (t, v) => { assert([0, 1, 2, 3].includes(t) && [0, 1, 2].includes(v), `нет картинки ${t},${v}`); return `p${t}${v}`; }, ask: '?', yes: 'V', no: 'X', what: '?' };
// Что игроку видно в каждом испытании. Чтение любого другого поля состояния это утечка тайны
const OPEN = { [T.wizard]: ['a', 'va', 'b', 'vb'], [T.raft]: ['T'], [T.photo]: ['K'], [T.trio]: ['a'] }, same = Lesson.same, kinds = a => new Set(a.map(String)).size;
const AT = /^(L1|L2|R1|R2|T0|T1|T2|C|S|m|now|field|h[0-2]|n[0-2])$/; let n = 0;
for (let t = 0; t < 10; t++) for (let seed = 1; seed <= 150; seed++) {
  const g = P.create({ rng: seeded(seed * 97 + t), seed }); g.act('play'); const id = g.map.nodes[g.at].to[0]; Object.assign(g.map.nodes[id], { kind: 'trial', t }); g.act('node:' + id); const was = JSON.stringify(g), ok = ['type', 'wait', ...(OPEN[t] || [])];
  const d = new Proxy(g.d, { get(o, k) { assert(ok.includes(k), `испытание ${t}: показ прочитал тайну «${String(k)}»`); return o[k]; } }), seen = Lesson.seenIn({ party: g.party, d }), { beats, facts: f } = Lesson.make(t, seen, art), p = Show.plan(beats);
  assert.equal(JSON.stringify(g), was, 'показ изменил игру'); assert(p.len > 4 && p.len < 15, `испытание ${t}: ${p.len} с`);
  const on = new Set(); for (const b of p.list) { // расписание связное: прыгает только тот, кто уже вышел
    if (b.kind === 'put') on.add(b.name); if (b.kind === 'hop' || b.kind === 'shake') assert(on.has(b.name), `испытание ${t}: ${b.name} ещё не вышел`); if (b.kind === 'off') on.delete(b.name); for (const k of [b.kind === 'tap' && b.name, b.kind === 'hop' && b.to, b.kind === 'put' && b.at]) if (k) assert(AT.test(k), 'нет места ' + k); }
  for (let s = 0; s <= p.len; s += .1) Show.frame(p, s); { const f = Show.frame(p, p.still); assert(f.hand || f.things.card, `испытание ${t}: неподвижная картинка пустая`); }
  const mine = m => g.party.some(q => '' + q === '' + m), alien = (...a) => a.forEach(m => assert(!mine(m), `испытание ${t}: в примере мохнатик игрока`));
  if (t === T.holes) { assert(mine(f.actor)); const html = beats.filter(b => /^n/.test(b.put || '')).map(b => b.html).join(); for (let q = 0; q < 4; q++) assert(html.includes('p' + q), 'показаны не все черты'); }
  if (t === T.owl) { alien(f.secret, f.near); assert.equal(same(f.near, f.secret), f.n); }
  if (t === T.boat) { alien(...f.pair); const [x, y] = f.pair; assert(x[f.eq] === y[f.eq] && x[f.ne] !== y[f.ne]); }
  if (t === T.chain) { alien(f.prev, f.good, f.bad); assert(same(f.good, f.prev) >= 2 && same(f.bad, f.prev) < 2); }
  if (t === T.wizard) { const { a, va, b, vb } = g.d; alien(f.good); assert(f.good[a] === va && f.good[b] !== vb, 'годный не годится'); assert(!(f.bad[a] === va && f.bad[b] !== vb), 'негодный годится'); }
  if (t === T.flies) { assert.equal(kinds(f.order), 3); assert(beats.at(-1).flash); }
  if (t === T.raft) { alien(...f.team); assert.equal(Lesson.eyes(f.team), f.target); }
  if (t === T.falls) { alien(...f.queue); const v = f.queue.map(m => m[f.trait]); assert(v[0] === v[1] && v[1] !== v[2]); assert.equal(kinds(f.queue), 3); }
  if (t === T.photo) { alien(...f.pair); assert.equal(same(...f.pair), g.d.K); }
  if (t === T.trio) { alien(...f.team); assert.equal(new Set(f.team.map(m => m[g.d.a])).size, 3); }
  n++;
}
console.log(`примеры испытаний: ${n} проверено, тайн не прочитано, всё честно`);
