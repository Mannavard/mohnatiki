// Жизнь Ужасия на карте: проделки, пока злой, и прогулки, когда добрый. Ещё ополчение у трапа. Ни DOM, ни картинок: step(dt) зовёт Life из folk.js.
// Всё здесь только для вида: в сохранение ничего не пишется, дома, носки и стройка от проделок не меняются.
// st: none, here, friend. act: stand, walk, sneeze, bench, sock, rest, work. mood: имя морды из beast-art.js
const Beast = (() => {
  const M = typeof MONSTER !== 'undefined' ? MONSTER : require('./monster-config.js'), T = typeof TOWN !== 'undefined' ? TOWN : require('./config.js'), F = typeof Folk !== 'undefined' ? Folk : require('./folk.js'), { CFG, LAIR, BENCH, LINE, CAMP, SAY } = M, { NODES, PLOTS, GATE } = T, SQUASH = .62;
  // Где доброму стоять: у этих узлов он не закрывает ни участок, ни костёр, ни холодильник
  const SPOTS = ['w1', 'e1', 'in1', 's2', 'n2', 'w2', 'e2'], TALL = 440;
  const seat = i => { const r = Math.floor(i / CAMP.cols), c = i % CAMP.cols, j = Math.sin(i * 91.7) * 9; return [CAMP.x + c * CAMP.dx + r % 2 * 18 + j, CAMP.y + r * CAMP.dy + Math.cos(i * 53.3) * 5]; };
  class Mob {
    constructor(life) { Object.assign(this, { life, st: 'none', act: 'stand', x: LAIR.x, y: LAIR.y, z: 0, dir: -1, t: 4, k: CFG.BIG, mood: 'evil', step1: 0, riders: [], troop: [], trick: 0, gust: 0, giggle: 0, talk: 3, fx: [], at: 'in1', sp: 62, first: true }); life.beast = this; }
    get rng() { return this.life.rng; } get tall() { return TALL * this.k; } span([a, b]) { return a + this.rng() * (b - a); }
    // st: из сохранения; band: ключи ополчения; old: сколько из них уже стояло в лагере
    set({ st, band, old }) {
      const was = this.st; this.st = st; this.life.setDrill(st === 'here', this.first); this.sock = false;
      if (st === 'here') { if (was !== 'here') Object.assign(this, { x: LAIR.x, y: LAIR.y, k: CFG.BIG, act: 'stand', t: 5, mood: 'evil', dir: -1 }); for (let i = this.troop.length; i < band.length; i++) { const [x, y] = seat(i), late = i >= old ? (i - old) * .22 : -1; this.troop.push({ k: band[i], i, x: late < 0 ? x : NODES[GATE][0] - 10, y: late < 0 ? y : NODES[GATE][1] + 20, tx: x, ty: y, wait: Math.max(0, late), seed: this.rng() }); } this.troop.length = Math.min(this.troop.length, band.length); }
      else this.troop = [];
      if (st === 'friend' && was !== 'friend') { [this.x, this.y] = NODES.in1; Object.assign(this, { at: 'in1', k: CFG.SMALL, act: 'rest', t: this.span(CFG.REST), mood: 'smile', dir: -1, say: null }); }
      this.first = false;
    }
    speak(list) { if (this.life.calm) return; const t = this.life.pick(list); if (this.life.canSay(this, t)) this.say = { text: t, t: 2.6 + t.length * .06 }; }
    tickle() { this.giggle = this.st === 'friend' ? 2.6 : 1.5; for (const a of this.life.talking()) a.say = null; this.speak(this.st === 'friend' ? SAY.tickle : SAY.angry); }
    step(dt) {
      if (this.st === 'none') return; if (this.say && (this.say.t -= dt) <= 0) this.say = null; this.gust = Math.max(0, this.gust - dt * .5); this.moving = false; if (this.giggle > 0) this.giggle = Math.max(0, this.giggle - dt); this.age = (this.age || 0) + dt;
      for (const q of this.troop) { q.go = false; if (q.wait > 0) { q.wait -= dt; continue; } const dx = q.tx - q.x, dy = (q.ty - q.y) / SQUASH, d = Math.hypot(dx, dy), v = 135 * dt; if (d < .5) continue; q.go = true; if (d <= v) { q.x = q.tx; q.y = q.ty; } else { q.x += dx / d * v; q.y += dy / d * v * SQUASH; } }
      if (this.giggle <= 0) this.st === 'here' ? this.grim(dt) : this.kind(dt); this.carry();
    }
    walk(to, dt) { const dx = to[0] - this.x, dy = (to[1] - this.y) / SQUASH, d = Math.hypot(dx, dy), v = this.sp * dt; this.moving = true; this.step1 += dt * 6; if (Math.abs(dx) > 4) this.dir = dx < 0 ? -1 : 1; if (d <= v) { [this.x, this.y] = to; return true; } this.x += dx / d * v; this.y += dy / d * v * SQUASH; return false; }
    // ---- злой: постоит, поворчит и пойдёт безобразничать ----
    grim(dt) {
      this.t -= dt; const next = (act, t) => { this.act = act; this.t = t; };
      if (this.act === 'stand') { this.mood = 'evil'; if ((this.talk -= dt) < 0) { this.talk = 6 + this.rng() * 5; this.speak(SAY.grump); } if (this.t < 0) { const k = ['sneeze', 'bench', 'sock'][this.trick++ % 3]; this.go = { act: k, to: k === 'bench' ? [BENCH.x, BENCH.y - 6] : [LINE.x - (k === 'sock' ? 150 : 170), LAIR.y] }; next('walk', 0); } }
      else if (this.act === 'walk') { this.mood = 'evil'; if (this.walk(this.go.to, dt)) { next(this.go.act, { sneeze: 3.2, bench: 6, sock: 6.5, stand: this.span(CFG.LAZY) }[this.go.act]); this.said = false; this.dir = this.go.act === 'stand' || this.go.act === 'bench' ? -1 : 1; } }
      else {
        const one = (list, fx) => { if (this.said) return; this.said = true; this.say = null; this.speak(list); if (fx) this.fx.push(fx); };
        if (this.act === 'sneeze') { this.mood = this.t > 1.9 ? 'sneeze' : 'sly'; if (this.t < 1.9) { if (!this.said) this.gust = 1; one(SAY.sneeze, 'sneeze'); } }
        if (this.act === 'bench') { this.mood = 'sly'; if (this.t < 5) one(SAY.bench); }
        if (this.act === 'sock') { this.mood = this.t > 2.4 ? 'sly' : 'what'; this.sock = this.t < 5.9 && this.t > 1.6; if (this.t < 5.6 && !this.said) { this.said = true; this.speak(SAY.sock); } if (this.t < 2.2 && this.said !== 2) { this.said = 2; this.say = null; this.speak(SAY.back); } }
        if (this.t < 0) { this.sock = false; this.go = { act: 'stand', to: [LAIR.x, LAIR.y] }; next('walk', 0); }
      }
    }
    // ---- добрый: от поляны к поляне, на стройку, и катает тех, кто рядом ----
    kind(dt) {
      this.mood = 'smile'; const site = this.life.town.site;
      if (this.act === 'walk') { if (!this.walk(this.pts[0], dt)) return; this.pts.shift(); if (this.pts.length) return; this.act = this.goal; this.t = this.span(CFG.REST) + (this.goal === 'work' ? 4 : 0); this.dir = this.goal === 'work' ? -1 : this.rng() < .5 ? -1 : 1; if (this.riders.length && (this.trips = (this.trips || 0) + 1) > 1) this.drop(); return; }
      if (this.act === 'work' && site?.plot !== this.plot) this.t = Math.min(this.t, 0);
      if ((this.talk -= dt) < 0) { this.talk = 9 + this.rng() * 7; this.speak(this.act === 'work' ? SAY.work : this.riders.length ? SAY.ride : SAY.kind); }
      if (this.act === 'rest' && !this.riders.length && this.t < 3 && !this.tried) { this.tried = true; this.board(); }
      if ((this.t -= dt) < 0) this.next();
    }
    next() {
      const site = this.life.town.site, ok = this.life.ok, job = { ship: 's2', sofa: 'in1', pohod: GATE }[this.post] /* куда посадили: там и сидит */, near = job && ok(job) && this.at !== job ? [job] : SPOTS.filter(k => ok(k) && k !== this.at && !(this.life.mobs?.get('hill') && ['w1', 'w2'].includes(k)) /* там лежит Холм */); this.tried = false; const work = site && this.act !== 'work' && !job && this.rng() < (this.post ? .8 : .55), to = work ? 'd' + site.plot : this.life.pick(near), r = F.route(this.at, to, k => ok(k) || k === this.at); if (!r) { this.t = 4; return; }
      this.pts = r.map(k => [NODES[k][0], NODES[k][1]]); if (this.act === 'work') { const p = PLOTS[this.plot]; this.pts.unshift([p.x + 150, p.y + 40]); } else if (this.pts.length > 1) this.pts.shift();
      if (work) { const p = PLOTS[site.plot]; this.pts.push([p.x + 150, p.y + 40], [p.x + 112, p.y - 22]); this.plot = site.plot; } // встаёт за домом: видно голову и лапы, а стройку не закрывает
      this.goal = work ? 'work' : 'rest'; this.at = to; this.act = 'walk';
    }
    board() { const near = this.life.list.filter(a => a.st === 'idle' && !a.hero && !a.fresh && !a.mate && Math.hypot(a.x - this.x, (a.y - this.y) / SQUASH) < 260).slice(0, CFG.RIDERS); for (const a of near) { this.life.leave(a); a.st = 'ride'; a.from = [a.x, a.y]; a.up = 0; a.t = 9; this.riders.push(a); } this.trips = 0; if (near.length) this.speak(SAY.ride); }
    drop() { this.riders.forEach((a, i) => { a.x = this.x + (i - 1) * 52; a.y = this.y + 14; a.st = 'idle'; a.t = 3 + i; a.at = this.at; a.hop = .6; }); this.riders = []; }
    carry() { this.riders = this.riders.filter(a => a.st === 'ride' && this.life.list.includes(a)); this.riders.forEach((a, i) => { a.up = Math.min(1, a.up + .035); const q = a.up * a.up * (3 - 2 * a.up), x = this.x + (i - (this.riders.length - 1) / 2) * 44, bob = this.moving ? Math.abs(Math.sin(this.step1)) * 5 : 0; a.x = a.from[0] + (x - a.from[0]) * q; a.y = a.from[1] + (this.y + .5 + i * .1 - a.from[1]) * q; a.z = 405 * this.k * q + Math.sin(q * Math.PI) * 60 + bob; a.dir = this.dir; a.moving = false; }); }
  }
  return { Mob, seat, SPOTS };
})();
if (typeof module !== 'undefined') module.exports = Beast;
