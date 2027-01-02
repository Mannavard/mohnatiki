// Жизнь новых местных на карте: бормочут, жуют, а через Холм лезут прохожие. Ни DOM, ни картинок: step(dt) зовёт Life из folk.js. Ужасий живёт в beast.js.
// Всё только для вида: в сохранение ничего не пишется. Кто стоит и подружились ли, говорит Monster.around, рисует mob-view.js.
const Mobs = (() => {
  const M = typeof MONSTER !== 'undefined' ? MONSTER : require('./monster-config.js'), WIDE = 116, ROAD = 30;
  class Crew {
    constructor(life) { this.life = life; this.list = []; life.mobs = this; }
    get(id) { return this.list.find(m => m.id === id) || null; }
    // rows: [{ id, st }], st: want или kind
    set(rows) { this.list = rows.map(r => { const c = M.of(r.id), m = this.get(r.id) || { id: r.id, x: c.x, y: c.y, z: 0, k: c.k, tall: c.tall, talk: 3 + this.life.rng() * 4, eat: 0, age: this.life.rng() * 9, say: null }; if (m.st && m.st !== r.st) m.eat = 0; m.st = r.st; return m; }); }
    speak(m, list) { if (this.life.calm) return; const t = this.life.pick(list); if (this.life.canSay(m, t)) m.say = { text: t, t: 2.6 + t.length * .06 }; }
    poke(id) { const m = this.get(id); if (!m) return; for (const a of this.life.talking()) a.say = null; this.speak(m, M.of(id).say[m.st]); }
    feed(id) { const m = this.get(id); if (!m) return; m.eat = 1.6; m.say = null; this.speak(m, M.of(id).say.eat); }
    step(dt) {
      for (const m of this.list) { m.age += dt; m.eat = Math.max(0, m.eat - dt); if (m.say && (m.say.t -= dt) <= 0) m.say = null; if (!m.say && (m.talk -= dt) < 0) { m.talk = 9 + this.life.rng() * 9; if (this.life.talking().length < 2) this.speak(m, M.of(m.id).say[m.st]); } }
      const h = this.list.find(m => M.of(m.id).bump); if (h) for (const a of this.life.list) if (a.st !== 'ride' && a.st !== 'work') { const z = this.rise(h, a.x, a.y); if (z > 0) a.z = z + 160 * dt; } // folk.js в этом же шаге опустит на 160·dt: так ноги ровно на спине
    }
    // На сколько поднят тот, кто идёт по дороге через Холм
    rise(h, x, y) { const u = (x - h.x) / WIDE; return Math.abs(u) >= 1 || Math.abs(y - h.y - 22) > ROAD ? 0 : M.of(h.id).bump[h.st === 'kind' ? 1 : 0] * Math.pow(1 - u * u, .46); }
  }
  return { Crew, WIDE };
})();
if (typeof module !== 'undefined') module.exports = Mobs;
