// node tools/effects.js — кладём по одному предмету под диван и сравниваем с пустым полом
const fs = require('fs'), path = require('path'), assert = require('assert'), src = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const { UPS, OBJ, Flight, HEROES } = new Function(src('../../world/world.js') + src('config.js') + src('sim.js') + ';return {UPS,OBJ,Flight,HEROES}')();
const up = Object.fromEntries(UPS.map(u => [u.id, 0]));
function run(k, boots = 0) {
  const f = new Flight({ team: { heroes: [1, 1, 1], guest: null }, up, home: 5000, seed: 1, known: new Set() }); f.objs = []; f.socks = []; f.strays = []; f.genX = 1e9; f.paws = 0; f.boots = boots;
  f.x = 0; f.y = 12; f.vx = 30; f.vy = -10; if (k) f.objs.push({ k, x: OBJ[k].air ? 6 : 18, y: OBJ[k].air ? 12 : 0, air: OBJ[k].air });
  if (k === 'trumpet') for (let i = 0; i < 10; i++) f.socks.push({ x: 40 + i * 4, y: 45 });
  const seen = new Set(); while (!f.done && f.t < 60) { f.step(); if (f.carry) seen.add(f.carry.k); for (const s of ['slick', 'bubble', 'wave', 'needles', 'hats']) if (f[s]) seen.add(s); }
  assert(f.done, k + ': полёт не закончился'); return { dist: Math.round(f.s.dist), high: Math.round(f.s.high), sec: +f.t.toFixed(1), kasha: f.kasha, socks: f.s.picked, seen: [...seen].join('+') };
}
const base = run(), out = { 'пусто': base }; for (const k in OBJ) { out[k] = run(k); assert(out[k].seen, k + ': нет своего эффекта'); if (!OBJ[k].bad) assert(out[k].dist > base.dist, k + ' не помогает'); }
// Польза домов: сапог, баня и самовар срабатывают по разу и несут дальше
function fly(perks) { const f = new Flight({ team: { heroes: [1, 1, 1], guest: null }, up, home: 5000, seed: 1, known: new Set(), perks }), n = { kick: 0, soap: 0, steam: 0 }, emit = f.emit.bind(f); f.emit = (t, ...a) => { if (t in n) n[t]++; emit(t, ...a); }; f.objs = []; f.socks = []; f.strays = []; f.genX = 1e9; f.launch(40, .9); while (!f.done && f.t < 90) f.step(); assert(f.done); return { dist: Math.round(f.s.dist), ...n }; }
const none = fly({}), towns = { 'без домов': none }; for (const [house, ev] of [['boot', 'kick'], ['washer', 'soap'], ['samovar', 'steam']]) { const r = towns[house] = fly({ [house]: true }); assert.equal(r[ev], 1, house); assert.equal(r.kick + r.soap + r.steam, 1); assert(r.dist > none.dist * 1.05, house + ' не помогает'); } assert.equal(none.kick + none.soap + none.steam, 0); console.table(towns);
assert(out.cactus.dist < base.dist); assert(out.trumpet.socks >= 8); assert(run('cactus', 1).dist > out.cactus.dist); console.table(out);
