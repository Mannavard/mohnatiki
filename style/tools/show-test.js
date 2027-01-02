// node style/tools/show-test.js: когда подсказка приходит и уходит, кадры жестов, память «уже умеет»
const assert = require('assert'), Show = require('../show.js'), Shown = require('../../world/shown.js'), World = require('../../world/world.js'), { CFG, Guide, plan, frame } = Show;
let n = 0; const test = (name, f) => { f(); n++; console.log('  ' + name); }, scene = (key, o) => ({ key, plan: plan([{ tap: 'x' }]), ...o }), DT = 1 / 60;
const run = (g, sec, list, busy) => { let r = null; for (let t = 0; t < sec; t += DT) r = g.step(DT, list, busy); return r; };

test('новичок: сначала пауза, потом показ', () => { const g = new Guide(() => false), l = [scene('a')]; assert.equal(run(g, CFG.FIRST - .2, l), null); assert.equal(run(g, .4, l).scene.key, 'a'); });
test('одна подсказка за раз, первая по важности', () => { const g = new Guide(k => k === 'a'), l = [scene('a'), scene('b'), scene('c')]; for (let i = 0; i < 300; i++) { const r = g.step(DT, l); assert(!r || r.scene.key === 'b'); } assert(g.cur); });
test('касание убирает сразу, второй раз ждёт дольше', () => { const g = new Guide(() => false), l = [scene('a')]; run(g, 2, l); g.touch(); assert.equal(g.step(DT, l), null); assert.equal(run(g, CFG.AGAIN - .3, l), null); assert(run(g, .6, l)); });
test('научился: больше не приходит', () => { let know = false; const g = new Guide(() => know), l = [scene('a')]; assert(run(g, 2, l)); know = true; assert.equal(g.step(DT, l), null); assert.equal(run(g, 60, l), null); });
test('не зудит: после повторов отдыхает', () => { const g = new Guide(() => false), l = [scene('a')], p = l[0].plan.len + CFG.GAP; assert(run(g, CFG.FIRST + p * CFG.LOOPS - .3, l)); assert.equal(run(g, CFG.NAP / 2, l), null); assert(run(g, CFG.NAP / 2 + CFG.AGAIN + .5, l)); });
test('занято: молчит и начинает отсчёт заново', () => { const g = new Guide(() => false), l = [scene('a')]; run(g, 2, l); assert.equal(g.step(DT, l, true), null); assert.equal(run(g, CFG.FIRST - .2, l), null); });
test('появилось дело важнее: старая подсказка уходит', () => { const g = new Guide(() => false); run(g, 2, [scene('b')]); assert.equal(g.step(DT, [scene('a'), scene('b')]), null); });
test('следующий шаг того же дела (tag) не ждёт, как повтор', () => { const g = new Guide(() => false); run(g, 2, [scene('a')]); g.touch(); assert(run(g, CFG.FIRST + .2, [scene('a', { tag: 'sheet' })])); });
test('меньше движения: стоит одна картинка', () => { const g = new Guide(() => false, { calm: true }), l = [scene('a')]; run(g, 2, l); const t = g.step(DT, l).t; assert.equal(run(g, 20, l).t, t); assert(frame(l[0].plan, t).hand); });
test('«?» показывает и то, что умеет, один раз и по кругу', () => { const g = new Guide(() => true), l = [scene('a'), scene('b')]; assert.equal(g.replay(l), 'a'); assert.equal(g.step(DT, l).scene.key, 'a'); assert.equal(run(g, l[0].plan.len + CFG.GAP + .2, l), null); assert.equal(run(g, 30, l), null); assert.equal(g.replay(l), 'b'); assert.equal(g.replay(l), 'a'); assert.equal(g.replay([]), null); });
test('«?» дожидается сцены, но не вечно', () => { const g = new Guide(() => true); g.force = 'a'; run(g, .5, []); assert.equal(g.step(DT, [scene('a')]).scene.key, 'a'); g.touch(); g.force = 'z'; run(g, 1.3, [scene('a')]); assert.equal(g.force, null); });

test('жесты: нажал внутри шага, отпустил к концу', () => { for (const k of ['tap', 'hold', 'pull', 'lead']) { const p = plan([{ [k]: 'x', to: 'y' }]); assert(frame(p, p.still).hand.press > .5, k); assert(frame(p, p.len - .01).hand.press < .05, k); assert(frame(p, .01).hand.a < .2, k); assert.equal(frame(p, p.len + .01).hand, null, k); } });
test('предметы: появился, прыгнул, убран', () => { const p = plan([{ put: 'a', html: 'A', at: 'x' }, { hop: 'a', to: 'y' }, { off: 'a' }]); assert.equal(frame(p, .2).things.a.at, 'x'); const h = frame(p, .7).things.a; assert(h.from === 'x' && h.at === 'y' && h.k > 0 && h.k < 1); assert.equal(frame(p, p.len).things.a, undefined); });
test('незнакомый шаг ломается сразу', () => assert.throws(() => plan([{ jump: 'a' }])));

const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
test('новый игрок не умеет ничего', () => { const s = World.fresh(); Shown.shelf(s); assert.deepEqual(s.shown.n, {}); });
test('старому не показываем давно знакомое', () => {
  const s = World.fresh(); s.games.divan = { flights: 9, up: { a: 1 } }; s.total = { trips: 6, games: 9 }; s.games.orkestr = { rounds: 4 }; s.games.institut = { rounds: 4 }; s.games.katyshki = { rounds: 4 }; s.games.pohod = { done: [1, 2, 3, 4], home: 20 }; s.town.built = [1, 2, 3, 4, 5]; Shown.shelf(s);
  for (const k of ['divan.pull', 'divan.dive', 'city.plot', 'city.build', 'city.open', 'pohod.node', 'trial.0', 'trial.9', 'orkestr.k', 'institut.skill2', 'katyshki.drop', 'katyshki.skill1', 'city.lint']) assert(Shown.knows(s, k), k); });
test('счёт: умеет после нужного числа успехов, лишнего не пишет', () => { const s = World.fresh(); assert(Shown.did(s, 'trial.3')); assert(!Shown.knows(s, 'trial.3')); assert(Shown.did(s, 'trial.3')); assert(Shown.knows(s, 'trial.3')); assert(!Shown.did(s, 'trial.3')); assert.equal(s.shown.n['trial.3'], 2); });
test('битая полка чинится, подсказки живут', () => { for (const bad of [null, 5, [], { n: 7 }, { n: [] }, { v: 1 }]) { const s = World.fresh(); s.shown = bad; assert(!Shown.knows(s, 'city.plot')); Shown.did(s, 'city.plot'); assert(Shown.knows(s, 'city.plot')); } const s = World.fresh(); s.shown = { v: 1, n: { 'city.plot': -3, 'city.build': 'x' } }; assert(!Shown.knows(s, 'city.plot') && !Shown.knows(s, 'city.build')); });
test('лежит в общем мире и не теряется между вкладками', () => { const st = mem(), a = World.open(st), b = World.open(st); a.change(s => Shown.did(s, 'city.plot')); b.change(s => Shown.did(s, 'city.build')); const s = World.open(st).s; assert(Shown.knows(s, 'city.plot') && Shown.knows(s, 'city.build')); });
console.log(`показ: ${n} прошли`);
