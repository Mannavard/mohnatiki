// Физика и правила института: вид сверху, круглые мохнатики, бананы. Ни DOM, ни canvas, ни звука.
// Стол 100 × 150, секунды, шаг 1/120. Случай от seed только при постройке кабинета, сам бросок считается всегда одинаково.
const Institut = (() => {
  const DT = 1 / 120, W = 100, H = 150, R = 5.6, START = { x: 50, y: 135 }, ROOMS = 5;
  // Кисель обычный, Валенок тяжёлый и медленный, Глазунья на колёсах почти не тормозит
  const HERO = [
    { id: 'kisel', speed: 215, mass: 1.15, brake: 56, skill: 'Каша' },
    { id: 'valenok', speed: 190, mass: 2.3, brake: 62, skill: 'Пинок' },
    { id: 'glaz', speed: 225, mass: .95, brake: 26, skill: 'Поворот' },
  ];
  const BRAKE = 58, DRAG = .32, WALL = .86, HITS = .94, SLIP = 7, POWER_MIN = .15, VMAX = 330;
  const PAY = { fell: 3, chain: .8, clear: 14, spare: 7, least: 5 };
  const RANKS = ['Студент', 'Аспирант', 'Доцент', 'Профессор', 'Академик', 'Ректор', 'Памятник'];
  const NAMES = ['Кафедра внезапного льда', 'Деканат мокрых полов', 'Лаборатория линолеума', 'Музей шишек', 'Буфет без сцепления', 'Архив падений', 'Аудитория «Ой»', 'Кафедра банановедения', 'Бухгалтерия скольжения'];
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // Что даёт уровень героя: сила его приёма
  const gifts = ([k, v, g]) => ({ blast: 30 + (k - 1) * .8, kick: 125 + (v - 1) * 5, turn: 150 + (g - 1) * 5 });

  const count = level => 5 + Math.round(level * 1.25);
  // ---- кабинет: расклад, который можно пройти ----
  function layout(level, seed) {
    const r = rng(seed), all = [], put = (list, rad, o, y0 = 12, y1 = 104) => { for (let i = 0; i < 60; i++) { const x = rad + 5 + r() * (W - 2 * rad - 10), y = y0 + r() * (y1 - y0); if (all.every(q => Math.hypot(q.x - x, q.y - y) > q.rad + rad + 2.5)) { const q = { x, y, rad, ...o }; all.push(q); list.push(q); return q; } } return null; };
    const posts = [], bananas = [], puddles = [], mons = [], n = count(level);
    for (let i = 0; i < Math.min(4, 1 + Math.floor((level + r() * 1.5) / 1.5)); i++) put(posts, 5.5 + r() * 2.5, {}, 28, 104);
    while (mons.length < n) { // стайками: рядом стоящие и падают вместе
      const a = put(mons, R, {}); if (!a) break; const more = 1 + Math.floor(r() * 2.4);
      for (let i = 0; i < more && mons.length < n; i++) { const t = -Math.PI * r(), d = 13.5 + r() * 7, x = a.x + Math.cos(t) * d, y = a.y + Math.sin(t) * d; if (x > 9 && x < W - 9 && y > 10 && y < 104 && all.every(q => Math.hypot(q.x - x, q.y - y) > q.rad + R + 1.5)) { const q = { x, y, rad: R }; all.push(q); mons.push(q); } }
    }
    for (let i = 0; i < 3 + Math.floor(r() * 3); i++) put(bananas, 4, {}, 20, 118);
    if (r() < .55) put(puddles, 11 + r() * 4, {}, 30, 100);
    return { level, seed, name: NAMES[Math.floor(r() * NAMES.length)], posts, bananas, puddles, mons };
  }

  class Room {
    constructor(plan, levels = [1, 1, 1]) {
      this.plan = plan; this.gifts = gifts(levels); this.t = 0; this.ev = []; this.left = [0, 1, 2]; this.hero = null; this.chain = 0; this.best = 0; this.points = 0; this.pay = 0; this.felled = 0; this.throws = 0; this.skills = 0; this.by = [0, 0, 0]; this.mute = false;
      this.posts = plan.posts.map(p => ({ x: p.x, y: p.y, r: p.rad })); this.puddles = plan.puddles.map(p => ({ x: p.x, y: p.y, r: p.rad })); this.bananas = plan.bananas.map(p => ({ x: p.x, y: p.y, used: false }));
      this.mons = plan.mons.map((p, id) => this.body(p.x, p.y, 1, BRAKE, { id, down: false }));
    }
    body(x, y, m, brake, o) { return { x, y, vx: 0, vy: 0, r: R, m, brake, gone: false, last: -1, ...o }; }
    copy() { const c = Object.create(Room.prototype); Object.assign(c, this); c.ev = []; c.mute = true; c.left = [...this.left]; c.by = [...this.by]; c.mons = this.mons.map(m => ({ ...m })); c.bananas = this.bananas.map(b => ({ ...b })); c.hero = this.hero && { ...this.hero }; return c; }
    emit(t, x, y, o) { if (!this.mute) this.ev.push({ t, x, y, ...o }); }
    get standing() { return this.mons.filter(m => !m.down).length; }
    get clear() { return !this.standing; }
    get over() { return !this.hero && (this.clear || !this.left.length); }

    // angle: куда летит, 0 вправо, растёт по часовой (ось Y вниз). power 0..1
    launch(who, angle, power) {
      if (this.hero || !this.left.includes(who) || this.clear) return false; const h = HERO[who], v = h.speed * (.25 + .75 * Math.max(POWER_MIN, Math.min(1, power)));
      this.left = this.left.filter(x => x !== who); this.hero = this.body(START.x, START.y, h.mass, h.brake, { who, down: true, isHero: true }); this.hero.vx = Math.cos(angle) * v; this.hero.vy = Math.sin(angle) * v; this.skill = true; this.chain = 0; this.airT = 0; this.throws++;
      this.emit('launch', START.x, START.y, { who, power }); return true;
    }
    // Вторая попытка: герой возвращается к рогатке
    again(who) { if (!this.over || this.clear || this.left.includes(who)) return false; this.left.push(who); return true; }
    // Приём героя, один раз за бросок. x, y: куда ткнул игрок
    use(x, y) {
      const h = this.hero; if (!h || !this.skill || h.gone) return false; const v = Math.hypot(h.vx, h.vy); if (v < 1) return false; this.skill = false; this.skills++;
      if (h.who === 0) { const rad = this.gifts.blast; h.vx = h.vy = 0; for (const m of this.mons) { if (m.gone) continue; const dx = m.x - h.x, dy = m.y - h.y, d = Math.hypot(dx, dy) || 1; if (d > rad + m.r) continue; const p = 150 * (1 - d / (rad + m.r) * .6); m.vx += dx / d * p; m.vy += dy / d * p; this.fall(m); } }
      if (h.who === 1) { const k = Math.max(v + this.gifts.kick, 150) / v; h.vx *= k; h.vy *= k; h.m = HERO[1].mass * 1.5; }
      if (h.who === 2) { const a = Math.atan2(y - h.y, x - h.x), s = Math.max(v, this.gifts.turn); h.vx = Math.cos(a) * s; h.vy = Math.sin(a) * s; }
      this.emit('skill', h.x, h.y, { who: h.who, r: this.gifts.blast }); return true;
    }
    fall(m) {
      if (m.down || m.isHero) return; m.down = true; this.chain++; this.felled++; this.by[this.hero.who]++; this.best = Math.max(this.best, this.chain); const pts = 10 * this.chain; this.points += pts; this.pay += PAY.fell + PAY.chain * (this.chain - 1);
      this.emit('fall', m.x, m.y, { m, chain: this.chain, pts });
    }
    step() {
      if (!this.hero) return; this.t += DT; this.airT += DT; const list = [this.hero, ...this.mons].filter(b => !b.gone); let moving = false;
      for (const b of list) {
        const v = Math.hypot(b.vx, b.vy); if (v === 0) continue;
        const wet = this.puddles.some(p => (p.x - b.x) ** 2 + (p.y - b.y) ** 2 < p.r * p.r), slow = wet ? v : Math.max(0, v - (b.brake + v * DRAG) * DT), k = Math.min(slow, VMAX) / v; b.vx *= k; b.vy *= k; b.x += b.vx * DT; b.y += b.vy * DT;
        let bump = 0; if (b.x < b.r) { b.x = b.r; bump = -b.vx; b.vx *= -WALL; } else if (b.x > W - b.r) { b.x = W - b.r; bump = b.vx; b.vx *= -WALL; } if (b.y < b.r) { b.y = b.r; bump = Math.max(bump, -b.vy); b.vy *= -WALL; } else if (b.y > H - b.r) { b.y = H - b.r; bump = Math.max(bump, b.vy); b.vy *= -WALL; } if (bump > 12) this.emit('wall', b.x, b.y, { v: bump });
        for (const p of this.posts) { const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1, rr = p.r + b.r; if (d >= rr) continue; const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = p.x + nx * rr; b.y = p.y + ny * rr; if (vn < 0) { b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; if (vn < -12) this.emit('post', p.x, p.y, { p, v: -vn }); } } // пуфик отдаёт всё
        for (const p of this.bananas) { if (p.used || (p.x - b.x) ** 2 + (p.y - b.y) ** 2 > 56) continue; const s = Math.hypot(b.vx, b.vy); if (s < 4) continue; p.used = true; const q = Math.min(VMAX, Math.max(s * 1.3, 135)) / s; b.vx *= q; b.vy *= q; this.emit('banana', p.x, p.y, { b }); }
        if (v > 3) moving = true;
      }
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, rr = a.r + b.r; if (d2 >= rr * rr) continue; const d = Math.sqrt(d2) || .01, nx = dx / d, ny = dy / d, M = a.m + b.m, push = rr - d;
        a.x -= nx * push * b.m / M; a.y -= ny * push * b.m / M; b.x += nx * push * a.m / M; b.y += ny * push * a.m / M;
        const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (vn >= 0) continue; const k = -(1 + HITS) * vn / (1 / a.m + 1 / b.m); a.vx -= k / a.m * nx; a.vy -= k / a.m * ny; b.vx += k / b.m * nx; b.vy += k / b.m * ny;
        if (-vn > SLIP) { this.emit('hit', (a.x + b.x) / 2, (a.y + b.y) / 2, { v: -vn }); this.fall(a); this.fall(b); }
      }
      for (const b of list) if (Math.hypot(b.vx, b.vy) < 3) { b.vx = b.vy = 0; if (b.down && !b.isHero && !b.gone) { b.gone = true; this.emit('gone', b.x, b.y, { m: b }); } } // упавший уползает писать статью и больше не мешает
      if (!moving || this.airT > 14) this.stop();
    }
    stop() {
      for (const m of this.mons) { m.vx = m.vy = 0; if (m.down) m.gone = true; } this.hero = null;
      if (this.clear) { this.points += 30 + 20 * this.left.length; this.pay += PAY.clear + PAY.spare * this.left.length; } this.emit('rest', 0, 0, { chain: this.chain });
    }
    // Куда приведёт прицел до первого касания: точки, и кого заденет
    trace(who, angle, power) {
      const c = this.copy(); c.left = [who]; if (!c.launch(who, angle, power)) return { dots: [], hit: null }; const h = c.hero, dots = []; let turns = 0, px = h.vx, py = h.vy;
      for (let i = 0; i < 170; i++) {
        const near = c.mons.find(m => !m.gone && (m.x - h.x) ** 2 + (m.y - h.y) ** 2 < (2 * R) ** 2); if (near) return { dots, end: [h.x, h.y], hit: near, dir: Math.atan2(near.y - h.y, near.x - h.x) };
        const keep = c.mons; c.mons = []; c.step(); c.mons = keep; if (!c.hero) break; if (px * h.vx + py * h.vy < Math.hypot(px, py) * Math.hypot(h.vx, h.vy) * .97 && ++turns > 1) break; px = h.vx; py = h.vy; if (i % 5 === 4) dots.push([h.x, h.y]);
      }
      return { dots, end: [h.x, h.y], hit: null };
    }
  }

  // ---- проверка на проходимость: перебираем броски без приёмов, пока все не упадут ----
  const run = room => { for (let i = 0; i < 2000 && room.hero; i++) room.step(); return room; };
  function shot(room, r) { // бросок в сторону кого-нибудь стоящего, иногда от борта
    const up = room.mons.filter(m => !m.down), m = up[Math.floor(r() * up.length)], side = r(), x = side < .15 ? -m.x : side > .85 ? 2 * W - m.x : m.x;
    return [room.left[Math.floor(r() * room.left.length)], Math.atan2(m.y - START.y, x - START.x) + (r() - .5) * .16, .55 + r() * .45];
  }
  function solve(plan, r, tries = 26, again = 2) {
    for (let k = 0; k < again; k++) { let room = new Room(plan); room.mute = true; const moves = [];
      while (!room.over) { let best = null; for (let i = 0; i < tries; i++) { const s = shot(room, r), c = room.copy(); c.launch(...s); run(c); if (!best || c.felled > best.c.felled) best = { s, c }; if (c.clear) break; } moves.push(best.s); room = best.c; }
      if (room.clear) return moves; }
    return null;
  }
  // Постройка по кусочкам: каждый вызов next() это одна попытка, чтобы телефон не замирал. Ответ: { plan, moves }
  function* build(level, seed) { for (let i = 0; ; i++) { const plan = layout(level, (seed + i * 7919) >>> 0), moves = plan.mons.length === count(level) ? solve(plan, rng(seed + i)) : null; if (moves) return { plan, moves, tries: i + 1 }; yield i; } }
  const make = (level, seed) => { const g = build(level, seed); let q; do q = g.next(); while (!q.done); return q.value; };
  // Итог партии из всех кабинетов
  const total = (rooms, boost = 1) => ({ points: rooms.reduce((a, r) => a + r.points, 0), socks: Math.max(PAY.least, Math.round(rooms.reduce((a, r) => a + r.pay, 0) * boost)) });
  // Чему научились герои: каждому за то, скольких уронил его бросок
  const xp = rooms => HERO.map((_, i) => Math.round(3 + rooms.reduce((a, r) => a + r.by[i], 0) * 1.1));
  return { DT, W, H, R, START, ROOMS, count, HERO, RANKS, POWER_MIN, rng, gifts, layout, Room, solve, shot, run, build, make, total, xp };
})();
if (typeof module !== 'undefined') module.exports = Institut;
