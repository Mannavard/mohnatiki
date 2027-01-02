// Физика полёта. Ни DOM, ни canvas, ни звука: вход — действия игрока, выход — состояние и очередь событий.
// Метры и секунды, ось Y вверх. Шаг фиксированный (1/120 с), случайность от seed — полёт воспроизводим.
const DT = 1 / 120;
function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Команда и прокачка сворачиваются в набор чисел. team = { heroes: [3 уровня], guest: { m, l } | null, guest2: второй гость, если есть клубок }
function stats(team, up) {
  const [k, v, e] = team.heroes, seats = [team.guest, team.guest2].filter(Boolean), w = (trait, kind) => seats.reduce((n, q) => n + (q.m[trait] === kind ? (.7 + .3 * q.l) * (q.x || 1) : 0), 0);
  return {
    speed: 44 + up.sling * 5.5 + w(1, 1) * 3,
    bounce: .375 + up.spring * .035 + w(1, 0) * .035,
    spring: .85 + up.spring * .06,
    kasha: 2 + up.kasha + Math.floor(w(0, 0)),
    kashaPow: 1 + (k - 1) * .03 + w(2, 1) * .14,
    drag: CFG.DRAG * .92 * .86 ** up.wax * .92 ** w(0, 1),
    grav: .955 - w(1, 2) * .04,
    keep: .655 + up.wax * .025 + w(3, 2) * .03,
    slam: 1.35 + (v - 1) * .03 + w(2, 0) * .09,
    magnet: 11 + up.magnet * 4.5 + (e - 1) * 1.2 + w(2, 2) * 4,
    paws: 1 + Math.floor(k / 5) + Math.floor(w(3, 0)), pawPow: 1 + (k - 1) * .05,
    boots: 1 + Math.floor(v / 4) + Math.floor(w(3, 1)),
    sockMul: 1.2 + (e - 1) * .03 + w(0, 2) * .2,
  };
}
function launchVel(st, angleDeg, power) {
  const a = clamp(angleDeg, CFG.ANG_MIN, CFG.ANG_MAX) * Math.PI / 180, v = st.speed * clamp(power, 0, 1);
  return [Math.cos(a) * v, Math.sin(a) * v];
}

class Flight {
  // perks: чем помогает город, { boot, washer, samovar }: true дом стоит, 2 ещё и дружит. Каждый срабатывает за полёт один раз, баня с другом два
  // goal: сколько метров до огонька, там полёт кончается удачей. land: над какой землёй начинаем. sure: самый первый полёт, диван толкают, пока не долетит
  constructor({ team, up, home, goal = 0, land = 0, sure = false, seed, known, perks = {} }) {
    this.st = stats(team, up); this.home = goal || home; this.goal = goal; this.land = land; this.sure = sure; this.known = known; this.rand = rng(seed);
    this.x = 0; this.y = CFG.START_Y; this.vx = this.vy = 0; this.t = 0;
    this.kasha = this.st.kasha; this.paws = this.st.paws; this.boots = this.st.boots;
    this.dive = false; this.combo = 0; this.done = false; this.won = false;
    this.objs = []; this.socks = []; this.strays = []; this.genX = 60; this.sinceStray = 0;
    this.found = []; this.ev = [];
    const pal = id => perks[id] === 2 ? CFG.PAL[id] : +!!perks[id]; this.boot = pal('boot'); this.soap = pal('washer'); this.steam = pal('samovar'); this.push = !!perks.push; this.payMul = perks.pay || 1;
    this.carry = null; this.slick = this.bubble = this.wave = 0; this.needles = this.hats = false;
    this.s = { dist: 0, high: 0, socks: 0, combo: 0, slam: 0, found: 0, boosts: 0, kicks: 0, pushes: 0, picked: 0 };
    this.fill();
  }
  room(x = this.x) { if (this.goal) return (this.land + Math.floor(Math.max(0, x) / CFG.LAND)) % ROOMS.length; return clamp(Math.floor(x / (this.home / ROOMS.length)), 0, ROOMS.length - 1); }
  emit(t, o = {}) { this.ev.push({ t, x: this.x, y: this.y, ...o }); }
  launch(angle, power) { [this.vx, this.vy] = launchVel(this.st, angle, power); this.emit('launch', { power });
    if (this.push) { const v = Math.hypot(this.vx, this.vy) || 1, k = 1 + CFG.PUSH * clamp(power, 0, 1) / v; this.vx *= k; this.vy *= k; } // толкнул Ужасий
    if (this.boot) { const v = Math.hypot(this.vx, this.vy) || 1, k = 1 + CFG.BOOT * this.boot * clamp(power, 0, 1) / v; this.vx *= k; this.vy *= k; this.boot = 0; this.emit('kick'); } }

  // ---- мир достраивается впереди дивана ----
  fill() {
    const R = this.rand, pickW = w => { let s = 0, r; for (const k in w) s += w[k]; r = R() * s; for (const k in w) if ((r -= w[k]) < 0) return k; };
    while (this.genX < this.x + 420 && this.genX < this.home - (this.goal ? 85 : 40)) {
      const x = this.genX, room = ROOMS[this.room(x)], easy = x < 400;
      if (R() < .62) { let k = pickW(room.w); if (easy && k === 'cactus') k = 'banana'; this.objs.push({ k, x: x + R() * 22, y: 0 }); }
      if (R() < room.cheese) this.objs.push({ k: 'cheese', x: x + 20 + R() * 20, y: 16 + R() * 26, air: true });
      if (R() < room.ufo) this.objs.push({ k: 'ufo', x: x + 20 + R() * 20, y: 34 + R() * 48, air: true });
      if (R() < .5) { // дуга носков
        const n = 5 + Math.floor(R() * 5), y = 6 + R() * 48, a = R() * 12 - 3;
        for (let i = 0; i < n; i++) this.socks.push({ x: x + i * 5, y: Math.max(4, y + Math.sin(i / (n - 1) * Math.PI) * a) });
      }
      if (R() < .3) { const y = 95 + R() * 190; for (let i = 0; i < 9; i++) this.socks.push({ x: x + i % 3 * 5, y: y + Math.floor(i / 3) * 5 }); }
      if (++this.sinceStray > 2 && R() < .34 && !this.sure) {
        this.sinceStray = 0; let m, tries = 0;
        do m = [0, 0, 0, 0].map(() => Math.floor(R() * 3)); while (this.known.has(m.join('')) && ++tries < 3);
        this.strays.push({ m, x: x + R() * 30, y: 10 + R() * 38 });
      }
      this.genX += CFG.CHUNK;
    }
    const near = o => !o.used && o.x > this.x - 150;
    if (this.objs.length > 60) this.objs = this.objs.filter(o => o.x > this.x - 150);
    this.socks = this.socks.filter(near); this.strays = this.strays.filter(near);
  }

  boost() {
    if (this.done || this.kasha <= 0) return false;
    if (this.carry) { if (this.carry.k === 'slipper' || this.carry.k === 'paws') return false; this.letGo(); }
    this.s.boosts++;
    this.kasha--; const p = this.st.kashaPow;
    this.vy = Math.max(this.vy, 0) + 18 * p; this.vx += 10 * p; this.emit('boost'); return true;
  }

  // Долгие эффекты: пока carry активен, предмет сам везёт диван
  ride(k, dur, o) { this.carry = { k, dur, t: 0, o, v0: this.vx }; }
  carryStep() {
    const c = this.carry, e = this.st.spring; c.t += DT; const p = c.t / c.dur;
    if (c.k === 'slipper') { if (c.t < .3) { this.vx = 2; this.vy = 0; } else { if (!c.hit) { c.hit = true; this.emit('slap'); } this.vx = c.v0 + 34 * e; this.vy = 7 * (1 - p); } }
    if (c.k === 'volcano') { this.vx = c.v0; this.vy = 31 * e; }
    if (c.k === 'cheese') { this.vx = c.v0 * .75; this.vy = 27; c.o.x = this.x; c.o.y = this.y - 3; }
    if (c.k === 'ufo') { this.vx = Math.max(c.v0, 24) + 20; this.vy = 5; c.o.x = this.x; c.o.y = this.y + 14; }
    if (c.k === 'samovar') { this.vx = CFG.STEAM.vx; this.vy = CFG.STEAM.vy; }
    if (c.k === 'paws') { this.vx = 5 + 24 * this.st.pawPow * p; this.vy = 0; this.y = 0; }
    this.x += this.vx * DT; this.y += this.vy * DT;
    const quit = this.dive && c.t > .2 && c.k !== 'slipper' && c.k !== 'paws';
    if (p >= 1 || quit) this.letGo();
  }
  letGo() {
    const c = this.carry, e = this.st.spring; this.carry = null;
    if (c.k === 'slipper') { this.vx = c.v0 + 13 * e; this.vy = 13; }
    if (c.k === 'volcano') { this.vx = c.v0; this.vy = 20 * e; }
    if (c.k === 'cheese') { this.vx = c.v0; this.vy = 12; }
    if (c.k === 'ufo') { this.vx = c.v0 + 10; this.vy = 11; }
    if (c.k === 'samovar') { this.vx = CFG.STEAM.vx + 6; this.vy = CFG.STEAM.vy; }
    if (c.k === 'paws') { this.vx = 25 * this.st.pawPow; this.vy = 23 * this.st.pawPow; this.emit('hop'); }
  }

  hit(o) {
    const d = OBJ[o.k], slam = this.dive && !d.bad && !d.air, m = slam ? this.st.slam : 1, fall = Math.abs(this.vy), e = this.st.spring;
    o.used = true; o.at = this.t;
    if (d.bad) {
      if (this.carry || this.boots > 0) { if (!this.carry) { this.boots--; this.vx += 6; this.vy = 22; } this.s.kicks++; this.s.socks += 3; this.emit('boots', { o }); return; }
      this.vx *= .5; this.vy = 8; this.combo = 0; this.needles = true; this.emit('hit', { k: o.k, o, bad: true }); return;
    }
    if (o.k === 'banana')  { this.vx = this.vx * .98 + 9 * m * e; this.vy = Math.max(fall * .25, 7) * m; this.slick = 3.5 * m; }
    if (o.k === 'bath')    { this.vx *= .97; this.vy = Math.max(fall * .5, 21 * e) * m; this.bubble = 2.8 * m; }
    if (o.k === 'slipper') { this.y = Math.max(this.y, 3); this.ride('slipper', .3 + .7 * m, o); }
    if (o.k === 'trumpet') { this.vx = this.vx * .95 + 7 * m * e; this.vy = Math.max(fall * .5, 23 * e) * m; this.wave = 1.8 * m; }
    if (o.k === 'volcano') { this.vx *= .95; this.kasha++; this.ride('volcano', .7 * m, o); }
    if (o.k === 'cheese')  { this.ride('cheese', 1.1, o); for (let i = 1; i < 8; i++) this.socks.push({ x: this.x + this.vx * .75 * i * .15, y: this.y + 3 + 27 * i * .15 }); }
    if (o.k === 'ufo')     { this.kasha++; this.hats = true; this.ride('ufo', 1.4, o); }
    this.combo++; this.s.combo = Math.max(this.s.combo, this.combo);
    this.s[o.k] = (this.s[o.k] || 0) + 1; if (slam) this.s.slam++;
    const pay = this.combo > 1 ? this.combo : 0; this.s.socks += pay;
    this.emit('hit', { k: o.k, o, slam, combo: this.combo, pay });
  }

  step() {
    if (this.done) return;
    const st = this.st; this.t += DT;
    for (const k of ['slick', 'bubble', 'wave']) if (this[k] > 0) this[k] = Math.max(0, this[k] - DT);
    if (this.bubble > 0 && this.dive) { this.bubble = 0; this.emit('burst'); } // Плюх протыкает пузырь
    if (this.carry) this.carryStep();
    else {
      if (this.y > 0 || this.vy > 0) this.vy -= CFG.G * st.grav * (this.dive ? CFG.DIVE : this.bubble > 0 ? .38 : 1) * DT;
      this.vx -= this.vx * st.drag * DT;
      this.vx = Math.min(this.vx, CFG.VX_MAX); this.vy = clamp(this.vy, -CFG.VY_MAX * 1.4, CFG.VY_MAX);
      this.x += this.vx * DT; this.y += this.vy * DT;
    }
    for (const o of this.objs) {
      if (o.used || Math.abs(o.x - this.x) > 14) continue;
      const d = OBJ[o.k]; if (this.carry && !(d.bad && this.carry.k === 'slipper')) continue;
      if (d.air ? Math.hypot(o.x - this.x, o.y - this.y - 3) < d.r : Math.abs(o.x - this.x) < d.r && this.y < d.h && this.vy < 6) this.hit(o);
    }
    for (const s of this.socks) {
      const dx = this.x - s.x, dy = this.y + 3 - s.y, r = Math.hypot(dx, dy);
      if (s.used || r > (this.wave > 0 ? 80 : st.magnet + 6)) continue;
      if (r < 6) { s.used = true; this.s.socks++; this.s.picked++; this.emit('sock', { x: s.x, y: s.y }); }
      else { const v = (Math.hypot(this.vx, this.vy) + (this.wave > 0 ? 110 : 60)) * DT / r; s.x += dx * v; s.y += dy * v; }
    }
    if (this.wave > 0) for (const c of this.strays) { const dx = this.x - c.x, dy = this.y + 3 - c.y, r = Math.hypot(dx, dy); if (r < 60 && r > 1) { const v = (Math.hypot(this.vx, this.vy) + 70) * DT / r; c.x += dx * v; c.y += dy * v; } }
    for (const c of this.strays) if (!c.used && Math.hypot(this.x - c.x, this.y + 3 - c.y) < 9) {
      c.used = true; const key = c.m.join(''), fresh = !this.known.has(key) && !this.found.some(f => f.join('') === key);
      this.found.push(c.m); this.s.found++; this.s.socks += fresh ? 5 : 10; this.emit('stray', { m: c.m, fresh });
    }
    if (this.y <= 0 && !this.carry) {
      this.y = 0;
      if (this.vy < -7 && this.soap && !this.dive) { this.soap--; this.vy = Math.max(-this.vy * st.bounce, CFG.SOAP); this.bubble = CFG.SOAP_T; this.needles = false; this.emit('soap'); } // баня отжала диван: удара нет, комбо цело
      else if (this.vy < -7) { this.emit('bump', { v: -this.vy }); this.vy *= -st.bounce * (this.dive ? .75 : 1) * (this.needles ? .35 : 1); this.needles = false; this.vx *= this.slick > 0 ? .98 : st.keep; this.combo = 0; }
      else if (this.vy <= 0) { this.vy = 0; this.combo = 0; if (!(this.slick > 0)) this.vx -= Math.min(this.vx, (16 - 60 * (st.keep - .62)) * DT); }
      if (this.vy === 0 && this.vx < 2.5) {
        if (this.paws > 0 || this.sure) { if (!this.sure) this.paws--; this.s.pushes++; this.ride('paws', 1.4); this.emit('paws'); }
        else if (this.steam) { const t = CFG.STEAM.t * this.steam; this.steam = 0; this.y = .5; this.ride('samovar', t); this.emit('steam'); }
        else this.done = true;
      }
    }
    this.s.dist = Math.max(this.s.dist, this.x); this.s.high = Math.max(this.s.high, this.y);
    if (this.x >= this.home) { this.won = this.done = true; this.s.dist = this.home; }
    if (this.done) { this.s.socks += Math.floor(this.s.dist / 25); this.s.pay = Math.round(this.s.socks * st.sockMul * this.payMul); this.emit('end'); }
    if (this.genX < this.x + 380) this.fill();
  }
}
// Чему герои научились за полёт: [Кисель, Валенок, Глазунья]
const heroXP = s => [2 + s.boosts * 2 + s.pushes * 3, 2 + s.slam * 3 + s.kicks * 4, 2 + Math.floor(s.picked / 9) + s.found * 4];
