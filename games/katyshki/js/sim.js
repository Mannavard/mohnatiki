// Физика и правила «Катышков»: круглые комки в барабане, одинаковые слипаются. Ни DOM, ни canvas, ни звука.
// Барабан 100 в ширину, дно на H, y растёт вниз, черта это y = 0. Шаг 1/120 с. Случай только от seed: одно зерно и одни броски дают один и тот же итог.
// В самой физике только + − × ÷ и корень: они одинаковы во всех браузерах и в Dart.
const Katyshki = (() => {
  const DT = 1 / 120, W = 100, H = 122, CORNER = 30, TOP = -32;
  // Одиннадцать ступеней. r: радиус. Две одинаковых весят ровно как следующая, но места она занимает меньше: слипание всегда освобождает барабан
  const KINDS = [
    { id: 'dust', name: 'Пылинка', r: 4.6 }, { id: 'pill', name: 'Катышек', r: 6.2 }, { id: 'pompon', name: 'Помпон', r: 8 }, { id: 'yarn', name: 'Клубок', r: 10 },
    { id: 'hamster', name: 'Хомяк после стирки', r: 12.2 }, { id: 'dumpling', name: 'Лохматый пельмень', r: 14.8 }, { id: 'wig', name: 'Дедушкин парик', r: 17.8 }, { id: 'scrub', name: 'Злая мочалка', r: 21.4 },
    { id: 'pouf', name: 'Пуфик', r: 26 }, { id: 'hat', name: 'Шапка-ушанка', r: 32 }, { id: 'beast', name: 'Мохнатище', r: 42 },
  ];
  const LAST = KINDS.length - 1, FIRST = [20, 22, 22, 20, 16]; // FIRST: как часто приходит каждая из пяти первых ступеней, из ста
  const G = 620, VMAX = 460, MU = .12, BOUNCE = .14, SPIN = 1.6, SLOP = .12, ITER = 8, FIX = 4;
  const GROW = .16, STICK = .13;      // новый комок растёт за GROW секунд и только через STICK может слипнуться дальше: звенья цепочки слышны по одному
  const RELOAD = .3, REST = .65, FLY = 1.4, CALM = 1, HOLD = 2.6; // следующий комок через RELOAD после того, как прошлый до чего-то долетел, но не раньше REST после броска и не позже FLY: сыпать без остановки нельзя; сколько новому комку можно быть над чертой; сколько терпит тот, кто торчит
  const LINK = 1.3;                   // столько секунд новый комок помнит, что он звено цепочки
  const PAY = { per: 9, find: 12, prize: [0, 0, 0, 0, 0, 0, 2, 6, 14, 30, 60] }, FIND = { chance: .25, from: 8, span: 22 };  // очков за носок; за самый большой комок партии; сколько носков в найденном носке; в каждой четвёртой партии, на каком броске
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // Что даёт уровень героя. glue: скольких подряд склеит каша, kick: сила пинка, gulp: сколько мелочи уедет
  const gifts = ([k, v, g]) => ({ glue: 2 + Math.min(3, Math.floor((k - 1) / 4)), kick: 210 + Math.min(14, v - 1) * 5, gulp: 8 + Math.min(6, Math.floor((g - 1) / 2)) });
  const worth = k => k * (k + 1) / 2;  // очки за комок ступени k
  const links = n => 1 + Math.min(8, n - 1) * .5; // множитель звена

  class Drum {
    constructor(seed, levels = [1, 1, 1]) {
      this.seed = seed >>> 0; this.r = rng(seed); this.gifts = gifts(levels); this.n = 0; this.list = []; this.ev = []; this.id = 0; this.hits = new Map(); this.over = false;
      this.points = 0; this.drops = 0; this.merges = 0; this.best = 0; this.top = 0; this.found = 0; this.ready = 0; this.glue = false; this.flying = null; this.cast = 0; this.left = [true, true, true]; this.danger = 0;
      const f = rng(seed ^ 0x50C4); this.lucky = f() < FIND.chance ? FIND.from + Math.floor(f() * FIND.span) : -1;
      this.now = this.pick(); this.next = this.pick();
    }
    // Копия, чтобы заглянуть вперёд: ею пользуются боты. Случай у неё свой
    copy() { const c = Object.create(Drum.prototype); Object.assign(c, this); c.r = rng(this.n); c.ev = []; c.left = [...this.left]; c.list = this.list.map(b => ({ ...b })); c.flying = c.list[this.list.indexOf(this.flying)] || null; c.hits = new Map(); for (const [k, h] of this.hits) c.hits.set(k, { pn: h.pn, pt: h.pt }); return c; }
    get t() { return this.n * DT; }
    pick() { let x = this.r() * 100; for (let k = 0; k < FIRST.length; k++) if ((x -= FIRST[k]) < 0) return k; return 0; }
    emit(t, x, y, o) { this.ev.push({ t, x, y, ...o }); }
    body(k, x, y, o) { const r = KINDS[k].r, m = r * Math.sqrt(r); return { id: this.id++, k, x, y, vx: 0, vy: 0, a: 0, w: 0, r, im: 1 / m, born: this.n, grow: 1, gen: 0, over: 0, met: false, touch: 0, sock: false, glue: 0, ...o }; }
    static clampX(k, x) { const r = KINDS[k].r + .2; return Math.max(r, Math.min(W - r, x)); }
    get can() { return !this.over && this.n >= this.ready; }

    // Бросить комок, который сейчас в лапе
    drop(x) {
      if (!this.can || !Number.isFinite(x)) return null; const k = this.now, b = this.body(k, Drum.clampX(k, x), -KINDS[k].r - 3, { vy: 60, w: (this.r() - .5) * 1.5, sock: this.drops === this.lucky, glue: this.glue ? this.gifts.glue : 0 });
      this.glue = false; this.list.push(b); this.drops++; this.ready = this.n + Math.round(FLY / DT); this.flying = b; this.cast = this.n; this.now = this.next; this.next = this.pick(); this.emit('drop', b.x, b.y, { b }); return b;
    }
    // Приём героя, один раз за партию. 0 Кисель: этот комок в каше и слипнется с кем угодно. 1 Валенок: пинок по барабану. 2 Глазунья: увозит мелочь
    use(who) {
      if (this.over || !this.left[who] || who !== 0 && !this.list.length) return false;
      if (who === 0) { this.glue = true; this.emit('kasha', 50, TOP); }
      if (who === 1) { const p = this.gifts.kick; for (const b of this.list) { const low = Math.max(.25, Math.min(1, b.y / H)), dx = this.r() - .5; b.vy -= p * (.55 + low * .45) * (.8 + this.r() * .4); b.vx += dx * p * 1.1 + (b.x < 50 ? 1 : -1) * p * .12; b.w += dx * 9; b.over = 0; b.met = false; b.born = this.n; } this.emit('kick', 50, H); }
      if (who === 2) { const small = this.list.filter(b => b.k <= 2).sort((a, b) => a.k - b.k || a.id - b.id).slice(0, this.gifts.gulp); if (!small.length) return false; for (const b of small) { this.emit('gulp', b.x, b.y, { b }); if (b.sock) this.find(b); } this.list = this.list.filter(b => !small.includes(b)); }
      this.left[who] = false; return true;
    }
    find(b) { this.found++; this.emit('sock', b.x, b.y); }

    step() {
      if (this.over) return; this.n++; const L = this.list;
      for (const b of L) {
        if (b.grow < 1) { b.grow = Math.min(1, b.grow + DT / GROW); b.r = KINDS[b.k].r * (.72 + .28 * b.grow); }
        b.vy += G * DT; b.w *= 1 - SPIN * DT; const s = b.vx * b.vx + b.vy * b.vy; if (s > VMAX * VMAX) { const q = VMAX / Math.sqrt(s); b.vx *= q; b.vy *= q; } if (b.y < TOP + 12 && b.vy < 0) b.vy *= .8; /* выше машинки никто не улетает */ b.hit = 0; b.hx = 0; b.hy = 0;
      }
      const C = this.contacts(); this.solve(C);
      for (const b of L) { // почти остановился: успокоить, чтобы куча не дрожала
        const s = b.vx * b.vx + b.vy * b.vy; if (s < 9 && b.touch) { b.vx *= .86; b.vy *= .86; b.w *= .86; } b.x += b.vx * DT; b.y += b.vy * DT; b.a += b.w * DT;
      }
      this.fix(C); this.stick(C); this.watch();
    }
    // Кто кого касается. Стенки и дно со скруглёнными углами это контакт без второго тела
    contacts() {
      const L = this.list, C = [], old = this.hits, now = new Map(), add = (a, b, nx, ny, gap, key) => { const p = old.get(key), c = { a, b, nx, ny, gap, pn: p ? p.pn : 0, pt: p ? p.pt : 0, v0: 0, fresh: !p }; now.set(key, c); C.push(c); }; for (const b of L) b.touch = 0;
      for (let i = 0; i < L.length; i++) {
        const a = L[i]; for (let j = i + 1; j < L.length; j++) { const b = L[j], dx = b.x - a.x, dy = b.y - a.y, R = a.r + b.r + .3; if (dx > R || dx < -R || dy > R || dy < -R) continue; const d2 = dx * dx + dy * dy; if (d2 > R * R) continue; const d = Math.sqrt(d2) || 1e-6; add(a, b, d2 ? dx / d : 0, d2 ? dy / d : 1, d - a.r - b.r, a.id * 65536 + b.id); a.touch++; b.touch++; }
        const k = a.id * 65536, e = .3, c = CORNER, left = a.x < c, right = a.x > W - c, r = a.r;
        if (a.y > H - c && (left || right) && r < c) { const ox = left ? c : W - c, oy = H - c, dx = a.x - ox, dy = a.y - oy, d = Math.sqrt(dx * dx + dy * dy); if (d > c - r - e && d > 1e-6) { add(a, null, dx / d, dy / d, c - r - d, k + 65533); a.touch++; } }
        else { if (a.y > H - r - e) { add(a, null, 0, 1, H - r - a.y, k + 65532); a.touch++; } if (a.x < r + e) { add(a, null, -1, 0, a.x - r, k + 65535); } if (a.x > W - r - e) { add(a, null, 1, 0, W - r - a.x, k + 65534); } } // стенка не держит: кто скользнул по ней, ещё летит
      }
      this.hits = now; return C;
    }
    // Последовательные импульсы с памятью о прошлом шаге: куча стоит спокойно
    solve(C) {
      const push = (c, pn, pt) => { const { a, b, nx, ny } = c, px = nx * pn - ny * pt, py = ny * pn + nx * pt; a.vx -= px * a.im; a.vy -= py * a.im; a.w -= pt * 2 * a.im / a.r; if (b) { b.vx += px * b.im; b.vy += py * b.im; b.w -= pt * 2 * b.im / b.r; } };
      for (const c of C) {
        const { a, b, nx, ny } = c, vn = ((b ? b.vx : 0) - a.vx) * nx + ((b ? b.vy : 0) - a.vy) * ny; c.v0 = vn < -70 && c.gap < .3 ? -vn * BOUNCE : 0; c.mn = 1 / (a.im + (b ? b.im : 0)); c.mt = c.mn / 3;
        if (c.fresh && vn < -25) { if (-vn > a.hit) { a.hit = -vn; a.hx = nx; a.hy = ny; } if (b && -vn > b.hit) { b.hit = -vn; b.hx = -nx; b.hy = -ny; } }
        push(c, c.pn, c.pt);
      }
      for (let i = 0; i < ITER; i++) for (const c of C) {
        const { a, b, nx, ny } = c, tx = -ny, ty = nx, far = Math.max(0, c.gap) / DT;
        let dx = (b ? b.vx : 0) - a.vx, dy = (b ? b.vy : 0) - a.vy; const vt = dx * tx + dy * ty - a.w * a.r - (b ? b.w * b.r : 0), lim = MU * c.pn, pt = Math.max(-lim, Math.min(lim, c.pt - vt * c.mt)), dt = pt - c.pt; c.pt = pt; if (dt) push(c, 0, dt);
        dx = (b ? b.vx : 0) - a.vx; dy = (b ? b.vy : 0) - a.vy; const vn = dx * nx + dy * ny, pn = Math.max(0, c.pn - (vn + far - c.v0) * c.mn), dn = pn - c.pn; c.pn = pn; if (dn) push(c, dn, 0);
      }
    }
    // Разъехаться, если влезли друг в друга. Скорости не трогает, поэтому лишней прыти не добавляет
    fix(C) {
      for (let i = 0; i < FIX; i++) for (const { a, b, nx, ny } of C) {
        if (b) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1e-6, q = a.r + b.r - SLOP - d; if (q <= 0) continue; const p = Math.min(.9, q * .35) / (a.im + b.im) / d; a.x -= dx * p * a.im; a.y -= dy * p * a.im; b.x += dx * p * b.im; b.y += dy * p * b.im; }
      }
      for (const b of this.list) this.keep(b);
    }
    // За стенку не выйти никак
    keep(b) { const r = b.r, c = CORNER; b.x = Math.max(r, Math.min(W - r, b.x)); b.y = Math.min(H - r, b.y); if (r < c && b.y > H - c && (b.x < c || b.x > W - c)) { const ox = b.x < c ? c : W - c, oy = H - c, dx = b.x - ox, dy = b.y - oy, d = Math.sqrt(dx * dx + dy * dy); if (d > c - r) { const q = (c - r) / d; b.x = ox + dx * q; b.y = oy + dy * q; } } }

    // Одинаковые коснулись: вместо двух один побольше. Комок в каше слипается с любым и тянет его на ступень выше
    stick(C) {
      const dead = new Set(), fresh = [], wait = Math.round(STICK / DT);
      for (const { a, b } of C) {
        if (!b || dead.has(a) || dead.has(b) || this.n - a.born < wait && a.gen || this.n - b.born < wait && b.gen) continue; const goo = a.glue || b.glue, same = a.k === b.k; if (!same && !goo) continue;
        const dx = b.x - a.x, dy = b.y - a.y, R = a.r + b.r + .25; if (dx * dx + dy * dy > R * R) continue;
        const k = goo && !same ? Math.max(a.k, b.k) : a.k, big = k + 1, late = Math.round(LINK / DT), gen = Math.max(...[a, b].map(q => q.gen && this.n - q.born < late ? q.gen : 0)) + 1;
        dead.add(a); dead.add(b); this.merges++; if (gen > this.top) this.top = gen; const pts = Math.round(worth(Math.min(big, LAST + 1)) * links(gen)); this.points += pts;
        const x = same ? (a.x + b.x) / 2 : a.k > b.k ? a.x : b.x, y = same ? (a.y + b.y) / 2 : a.k > b.k ? a.y : b.y; if (a.sock || b.sock) this.find({ x, y });
        if (k === LAST) { this.emit('burst', x, y, { k, gen, pts }); continue; } // два Мохнатища: лопнули, барабан свободен. Вдвоём они и не влезают
        const q = this.body(big, x, y, { vx: (a.vx + b.vx) * .35, vy: (a.vy + b.vy) * .35 - 24, a: a.k > b.k ? a.a : b.a, w: (a.w + b.w) * .3, gen, grow: 0, glue: Math.max(0, a.glue, b.glue) - (goo ? 1 : 0), met: true }); q.glue = Math.max(0, q.glue); q.r = KINDS[big].r * .72; this.keep(q); fresh.push(q);
        const rec = big > this.best; if (rec) this.best = big; this.emit('merge', x, y, { k: big, gen, pts, rec, b: q, from: [a, b] });
      }
      if (dead.size) this.list = this.list.filter(b => !dead.has(b)).concat(fresh);
    }
    // Кто торчит над чертой. Только что брошенному дают долететь. Спрятался: отдышится вдвое быстрее, чем пугался
    watch() {
      let most = 0; if (this.flying && !this.list.includes(this.flying)) { this.flying = null; this.ready = Math.min(this.ready, Math.max(this.n + Math.round(RELOAD / DT), this.cast + Math.round(REST / DT))); } for (const b of this.list) { if (b.k > this.best) this.best = b.k; if (b.touch) b.met = true; if (b === this.flying && b.met) { this.flying = null; this.ready = Math.min(this.ready, Math.max(this.n + Math.round(RELOAD / DT), this.cast + Math.round(REST / DT))); } const out = b.y - b.r < 0 && b.met && this.n - b.born > CALM / DT; b.over = out ? b.over + DT : Math.max(0, b.over - DT * 2); if (b.over > most) most = b.over; }
      this.danger = most / HOLD; if (most >= HOLD) { this.over = true; const b = this.list.find(b => b.over >= HOLD); this.emit('end', b.x, b.y, { b }); }
    }
    // Самая высокая макушка: 1 это черта, 0 это дно
    get fill() { let y = H; for (const b of this.list) if (b.met && b.y - b.r < y) y = b.y - b.r; return Math.max(0, Math.min(1, 1 - y / H)); }
  }
  // Носки и опыт за партию
  const total = (d, boost = 1) => ({ points: d.points, socks: Math.round((d.points / PAY.per + PAY.prize[d.best] + d.found * PAY.find) * boost) });
  const xp = d => { const n = Math.min(60, d.merges), s = d.left.map(v => v ? 0 : 6); return [0, 1, 2].map(i => Math.round(n / 5) + s[i]); };
  return { DT, W, H, TOP, CORNER, KINDS, LAST, HOLD, RELOAD, FIND, PAY, Drum, rng, gifts, worth, links, total, xp };
})();
if (typeof module !== 'undefined') module.exports = Katyshki;
