// Вступление «Крушение»: кому показывать, ход сцены, вспышки, место корабля. Запускается из test.js
const assert = require('assert'), W = require('../../world/world.js'), T = require('../config.js'), R = require('../rules.js'), I = require('../intro.js'), C = require('../crash-plan.js'), K = require('../ship.js');
const first = { text: null, store: true, fresh: true, game: false }, open = o => I.opening({ ...first, ...o }), save = s => JSON.stringify(s);
module.exports = {
  'вступление: новичку и старому городу один раз, потом обычная заставка'() {
    const s = W.fresh(); s.town.built = [{ b: 'box', plot: 0, at: 1 }]; s.socks = 77; assert.equal(open(), 'story'); assert.equal(open({ text: save(s) }), 'story', 'город уже есть, но сцену не видел'); const was = save({ ...s, space: 0 });
    assert(I.done(s)); assert(!I.done(s), 'второй раз писать нечего'); assert.equal(save({ ...s, space: 0 }), was, 'прогресс не тронут'); assert.equal(open({ text: save(s) }), 'splash'); assert.equal(open({ text: save(s), fresh: false }), null);
  },
  'вступление: закрыл посреди, начнётся сначала; открыл сразу игру, сцена подождёт'() {
    const text = save(W.fresh()); assert.equal(open({ text, fresh: false }), 'story'); assert.equal(open({ text, game: true }), null); assert.equal(open({ text, store: false, fresh: false }), null, 'память не работает: не крутим при каждом возврате'); assert.equal(open({ store: false }), 'story');
  },
  'вступление: битые, старые и чужие сохранения не мешают'() {
    for (const text of ['', '{', 'null', '[]', '7', '{"v":1}', '{"v":4,"town":{"built":[]}}', '{"v":5,"space":null}', '{"v":5,"space":[]}']) assert.equal(open({ text }), 'story', text); assert.equal(open({ text: '{"v":6}' }), 'splash', 'мир новее не записать'); assert.equal(I.LATEST, W.VERSION, 'подняли версию мира: поправь LATEST в intro.js');
    for (const space of [undefined, null, [], 5]) { const s = { space }; assert(I.done(s)); assert(!I.need(s)); }
  },
  'вступление: отметка переживает запись, открытие и отлёт'() {
    const m = new Map(), box = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }, db = W.open(box); db.change(I.done); const s = W.open(box).s; assert(!I.need(s)); assert(!I.raw(m.get(W.KEY)));
    s.town.built = T.BUILDS.map((b, i) => ({ b: b.id, plot: i, at: 1 })); const S = require('../ship-config.js'); K.land(s, 1); s.ship.parts = S.PARTS.map(p => ({ p: p.id, at: 1 })); assert(K.depart(s, 2, 1)); assert.equal(R.built(s), 0, 'улетели'); assert(!I.need(s));
  },
  'сцена: восемь кадров, около 38 секунд, пропуск всегда ведёт вперёд'() {
    assert.equal(C.ORDER.length, 8); assert(C.T.end > 36 && C.T.end < 41, String(C.T.end)); C.ORDER.forEach((k, i) => { assert.equal(C.scene(C.T[k]), k); assert(C.LEN[k] >= 2, k); if (i) assert(C.T[k] > C.T[C.ORDER[i - 1]]); });
    let t = 0, n = 0; while (t < C.T.end) { const to = C.next(t); assert(to > t); t = to; n++; } assert(n <= 9, 'не больше нажатий, чем кадров'); for (let t = 0; t < C.T.end; t += .05) assert(C.next(t) > t);
  },
  'сцена: кнопку никто не держит, и только тогда корабль падает'() {
    const { T: t, PASS: P, FLUFF: F } = C; assert.equal(C.up(t.cabin + .5), 0); assert(C.up(t.cabin + C.SLIP + .6) > .2, 'соскользнула'); assert.equal(C.up(t.pass - .05), 0, 'нажал обратно'); assert(P.k < P.v && P.v < P.g && P.g < P.proud && P.proud < P.pop && P.pop < P.see); assert(C.up(t.pass + P.see) > .95); assert.equal(C.up(t.fall), 1);
    assert(F.inhale < F.hold && F.hold < F.sprout && F.sprout < F.puff[0], 'перед первым «пуф» пауза'); assert(F.puff[2] - F.puff[1] > 1.5, 'третья держится дольше всех'); assert(F.puff[2] < F.look && F.take < F.toss && F.toss < C.LEN.fluff);
  },
  'сцена: вспышек не больше трёх в секунду, спокойные кадры стоят внутри своих сцен'() {
    for (const p of C.POPS) assert(C.POPS.filter(q => q >= p && q < p + 1).length <= 3, String(p)); for (let t = 0; t < C.T.end; t += .1) { const q = C.still(t); assert(Number.isFinite(q)); assert.equal(C.scene(q), C.scene(t), t.toFixed(1)); }
    const Q = new Set(); for (let t = 0; t < C.T.end; t += .02) Q.add(C.still(t)); assert(Q.size >= 8 && Q.size < 40, 'спокойный вариант это отдельные картинки: ' + Q.size);
  },
  'корабль на ковре: не закрывает участки, холодильник, костёр, Ужасия и ополчение'() {
    const { x, y } = T.WRECK, B = [x - 360, y - 290, x + 225, y + 45], hit = (px, py, r = 0) => px + r > B[0] && px - r < B[2] && py + r > B[1] && py - r < B[3]; assert(B[0] > 0 && B[3] < T.CFG.H);
    for (const p of T.PLOTS) assert(!hit(p.x, p.y, 74), 'участок ' + p.id); assert(!hit(T.FIRE.x, T.FIRE.y, 100)); assert(!hit(T.FRIDGE.x, T.FRIDGE.y, 20)); assert(B[2] < 1700, 'Ужасий и лагерь ополчения справа'); for (const [k, [nx, ny]] of Object.entries(T.NODES)) assert(!hit(nx, ny), 'тропинка ' + k);
  },
};
