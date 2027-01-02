// Вступление «Крушение» и сцена находки: кому показывать, ход, вспышки, место корабля и шлюпки. Запускается из test.js
const assert = require('assert'), W = require('../../world/world.js'), T = require('../config.js'), R = require('../rules.js'), I = require('../intro.js'), FP = require('../find-plan.js'), K = require('../ship.js');
const first = { text: null, store: true, fresh: true, game: false }, open = o => I.opening({ ...first, ...o }), save = s => JSON.stringify(s);
module.exports = {
  'начало: только новичку и один раз, старому городу не навязывается'() {
    assert.equal(open(), 'story'); assert.equal(open({ text: save(W.fresh()) }), 'story', 'открывал, но ещё не играл'); const s = W.fresh(); assert(I.done(s)); assert(!I.done(s), 'второй раз писать нечего'); assert.equal(open({ text: save(s) }), 'splash'); assert.equal(open({ text: save(s), fresh: false }), null);
    const old = f => { const s = W.fresh(); f(s); return open({ text: save(s) }); }; for (const f of [s => s.town.built.push({ b: 'box', plot: 0, at: 1 }), s => s.town.site = { b: 'box', plot: 0 }, s => s.socks = 7, s => W.meet(s, '0000'), s => s.games.divan = { flights: 1 }, s => s.games.pohod = { done: ['a'] }, s => s.space.intro = 1]) assert.equal(old(f), 'splash', String(f));
  },
  'начало: закрыл посреди, со второго раза есть «Пропустить»'() { const s = W.fresh(); assert.equal(I.begin(s), 1); assert(I.need(s)); assert.equal(I.begin(s), 2); I.done(s); assert.equal(s.space.tries, undefined); },
  'вступление: закрыл посреди, начнётся сначала; открыл сразу игру, сцена подождёт'() {
    const text = save(W.fresh()); assert.equal(open({ text, fresh: false }), 'story'); assert.equal(open({ text, game: true }), null); assert.equal(open({ text, store: false, fresh: false }), null, 'память не работает: не крутим при каждом возврате'); assert.equal(open({ store: false }), 'story');
  },
  'вступление: битые, старые и чужие сохранения не мешают'() {
    for (const text of ['', '{', 'null', '[]', '7', '{"v":1}', '{"v":4,"town":{"built":[]}}', '{"v":5,"space":null}', '{"v":5,"space":[]}', '{"v":6,"energy":{}}']) assert.equal(open({ text }), 'story', text); assert.equal(open({ text: '{"v":8}' }), 'splash', 'мир новее не записать'); assert.equal(I.LATEST, W.VERSION, 'подняли версию мира: поправь LATEST в intro.js');
    for (const space of [undefined, null, [], 5]) { const s = { space }; assert(I.done(s)); assert(!I.need(s)); }
  },
  'вступление: отметка переживает запись, открытие и отлёт'() {
    const m = new Map(), box = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }, db = W.open(box); db.change(I.done); const s = W.open(box).s; assert(!I.need(s)); assert(!I.raw(m.get(W.KEY)));
    s.town.built = T.BUILDS.map((b, i) => ({ b: b.id, plot: i, at: 1 })); const S = require('../ship-config.js'); K.land(s, 1); s.ship.parts = S.PARTS.map(p => ({ p: p.id, at: 1 })); assert(K.depart(s, 2, 1)); assert.equal(R.built(s), 0, 'улетели'); assert(!I.need(s));
  },
  'находка: сцена короткая, листается, не мигает, стоячие кадры на месте'() {
    assert(FP.T.end > 6 && FP.T.end < 10); for (let t = 0; t < FP.T.end; t += .05) { assert(FP.next(t) > t); const q = FP.still(t); assert.equal(FP.scene(q), FP.scene(t)); } for (const p of FP.POPS) assert(FP.POPS.filter(q => q >= p && q < p + 1).length <= 3); assert(FP.title < FP.T.end && FP.SEE.out < FP.LEN.see && FP.PULL.drag < FP.LEN.pull && FP.PULL.crack + FP.PULL.gone < FP.LEN.pull);
  },
  'нос, самовар и диван не закрывают участки, тропинки и друг друга'() {
    const H = T.HEARTH, L = [['нос', T.NOSE, 85, 90], ['самовар', H.samovar, 62, 20], ['диван', H.sofa, 90, 20]]; for (const [name, q, rx, up] of L) { const hit = (x, y, r = 0) => x + r > q.x - rx && x - r < q.x + rx && y > q.y - up && y < q.y + 24; for (const p of T.PLOTS) assert(!hit(p.x, p.y, 60), name + ' и участок ' + p.id); for (const [k, [x, y]] of Object.entries(T.NODES)) assert(!hit(x, y), name + ' и ' + k); assert(!hit(T.FIRE.x, T.FIRE.y, 40), name + ' и костёр'); for (const [other, o] of L) if (o !== q) assert(!hit(o.x, o.y, 30), name + ' и ' + other); }
  },
  'корабль на ковре: не закрывает участки, холодильник, костёр, Ужасия и ополчение'() {
    const { x, y } = T.WRECK, B = [x - 360, y - 290, x + 225, y + 45], hit = (px, py, r = 0) => px + r > B[0] && px - r < B[2] && py + r > B[1] && py - r < B[3]; assert(B[0] > 0 && B[3] < T.CFG.H);
    for (const p of T.PLOTS) assert(!hit(p.x, p.y, 74), 'участок ' + p.id); assert(!hit(T.FIRE.x, T.FIRE.y, 100)); assert(!hit(T.FRIDGE.x, T.FRIDGE.y, 20)); assert(B[2] < 1700, 'Ужасий и лагерь ополчения справа'); for (const [k, [nx, ny]] of Object.entries(T.NODES)) assert(!hit(nx, ny), 'тропинка ' + k);
  },
};
