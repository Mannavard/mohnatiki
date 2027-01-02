// Правила «Чемодана»: вещи кладут на поле, полный ряд или столбец утрамбовывается. Ни DOM, ни canvas, ни звука, ни времени.
// Своё правило одно: вещь не исчезает, а ужимается. Ряд заполнился, и всё, что его хоть краем задело, целиком сжалось в кубик на одну клетку. Кубики сгребает к краю: из ряда влево, из столбца вниз.
// Кубик, попавший в полный ряд, лопается и ужимает соседей, соседние кубики лопаются следом: так одно нажатие иногда запускает целую цепочку.
// Ход считается сразу до конца, наружу отдаётся список кадров (ev), картинка проигрывает их сама. Случай только от seed.
const Chemodan = (() => {
  const W = 7, H = 7, N = W * H, SLOTS = 3;
  // Вещи по порядку появления: первые FIRST лежат с начала, дальше по одной новой. form: клетки, turns: сколько разных поворотов, flip: бывает ли зеркальной
  const THINGS = [
    { id: 'button', name: 'Пуговица', form: ['#'], turns: 1 },
    { id: 'sausage', name: 'Сосиска', form: ['##'], turns: 2 },
    { id: 'loaf', name: 'Батон', form: ['###'], turns: 2 },
    { id: 'elbow', name: 'Чей-то локоть', form: ['#.', '##'], turns: 4 },
    { id: 'pillow', name: 'Подушка', form: ['##', '##'], turns: 1 },
    { id: 'boot', name: 'Сапог', form: ['#.', '#.', '##'], turns: 4, flip: true },
    { id: 'goose', name: 'Гусь', form: ['#.', '##', '.#'], turns: 2, flip: true },
    { id: 'mushroom', name: 'Мухомор', form: ['###', '.#.'], turns: 4 },
    { id: 'cucumber', name: 'Огурец', form: ['####'], turns: 2 },
    { id: 'pants', name: 'Штаны', form: ['###', '#.#'], turns: 4 },
    { id: 'umbrella', name: 'Зонтик', form: ['###', '.#.', '.#.'], turns: 4 },
    { id: 'pipe', name: 'Труба', form: ['#..', '#..', '###'], turns: 4 },
    { id: 'fridge', name: 'Холодильник', form: ['##', '##', '##'], turns: 2 },
    { id: 'cactus', name: 'Кактус', form: ['.#.', '###', '.#.'], turns: 1 },
    { id: 'giraffe', name: 'Шея жирафа', form: ['#####'], turns: 2 },
    { id: 'wardrobe', name: 'Бабушкин шкаф', form: ['###', '###', '###'], turns: 1 },
  ];
  const FIRST = 7, LAST = THINGS.length - 1;
  const STEP = { from: 4, add: 1 };                        // сколько вещей утрамбовать до первой новой; насколько больше до каждой следующей
  const HEAVY = { from: .3, per: .02 };                   // насколько с каждой утрамбованной вещью чаще идут большие
  const PTS = { cell: 5, pack: 10, pop: 3, empty: 500 }, MANY = [0, 1, 2.2, 3.6, 5.2, 7, 9], HOT = 3, HEAT = 5; // HOT: серия живёт, пока между чавками не больше трёх вещей
  const PAY = { per: 68, find: 12, fresh: 3 }, FIND = { chance: .25, from: 8, span: 34 };
  const REDEAL = 30;                                       // бережём от безвыходной тройки: столько раз перебираем, правило одно для всех
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const gifts = ([k, v, g]) => ({ holes: 5 + Math.min(7, Math.floor((k - 1) / 2)), kick: 3 + Math.min(4, Math.floor((v - 1) / 3)), small: 3 + Math.min(3, Math.floor((g - 1) / 3)) });
  // Поворот по часовой и зеркало. Один раз на все партии: FORMS[вещь][поза] = { w, h, cells: [[x, y]], turn, flip }
  const FORMS = THINGS.map(q => { const out = []; for (const flip of q.flip ? [false, true] : [false]) for (let turn = 0; turn < q.turns; turn++) { let w = q.form[0].length, h = q.form.length, c = []; q.form.forEach((s, y) => [...s].forEach((ch, x) => { if (ch === '#') c.push([flip ? w - 1 - x : x, y]); })); for (let i = 0; i < turn; i++) { c = c.map(([x, y]) => [h - 1 - y, x]); [w, h] = [h, w]; } out.push({ w, h, cells: c.sort((a, b) => a[1] - b[1] || a[0] - b[0]), turn, flip }); } return out; });
  const SIZE = THINGS.map((q, k) => FORMS[k][0].cells.length), need = n => { let s = 0; for (let i = 0; i < n; i++) s += STEP.from + STEP.add * i; return s; }; // сколько утрамбовать к n-й новой вещи
  const col = i => i % W, row = i => (i - i % W) / W, heat = n => Math.max(1, Math.min(HEAT, n)); // множитель серии, он же виден на экране: «×3»

  class Case {
    constructor(seed, levels = [1, 1, 1]) {
      this.seed = seed >>> 0; this.r = rng(seed); this.gifts = gifts(levels); this.g = Array(N).fill(0); this.things = new Map(); this.tray = Array(SLOTS).fill(null); this.id = 0; this.queue = 0;
      this.points = 0; this.moves = 0; this.packed = 0; this.lines = 0; this.best = 0; this.streak = 0; this.cold = 0; this.long = 0; this.chain = 0; this.empties = 0; this.known = FIRST; this.found = 0; this.left = [true, true, true]; this.over = false; this.ev = [];
      const f = rng(seed ^ 0x50C4); this.lucky = f() < FIND.chance ? FIND.from + Math.floor(f() * FIND.span) : -1; this.deal();
    }
    copy() { const c = Object.create(Case.prototype); Object.assign(c, this); c.g = [...this.g]; c.things = new Map(this.things); c.tray = [...this.tray]; c.left = [...this.left]; c.ev = []; c.r = rng(this.id * 7919 + this.moves); return c; }
    // ---- выдача. Смотрит только на случай и на то, сколько уже утрамбовано ----
    weight(k) { const t = HEAVY.from + HEAVY.per * this.packed; return Math.exp((SIZE[k] - 3.5) * Math.min(1.4, t)); }
    pick() { let sum = 0; for (let k = 0; k < this.known; k++) sum += this.weight(k); let x = this.r() * sum; for (let k = 0; k < this.known; k++) if ((x -= this.weight(k)) < 0) return k; return this.known - 1; }
    make(k) { return { k, pose: Math.floor(this.r() * FORMS[k].length) }; }
    deal() {
      let fresh = -1; if (this.known <= LAST && this.packed >= need(this.known - FIRST + 1)) fresh = this.known++;
      const small = Math.min(SLOTS, this.queue); this.queue -= small; let list, n = 0; do list = Array.from({ length: SLOTS }, (_, i) => i < small ? this.make(Math.floor(this.r() * 2)) : this.make(i === SLOTS - 1 && fresh >= 0 ? fresh : this.pick())); while (!list.some(q => this.room(q)) && ++n < REDEAL);
      this.tray = list.map(q => { const id = ++this.id; return { ...q, id, sock: id === this.lucky }; }); this.ev.push({ t: 'deal', tray: [...this.tray], fresh });
    }
    // ---- куда лезет ----
    fits(q, x, y) { const f = FORMS[q.k][q.pose]; if (x < 0 || y < 0 || x + f.w > W || y + f.h > H) return false; for (const [a, b] of f.cells) if (this.g[(y + b) * W + x + a]) return false; return true; }
    spots(q) { const f = FORMS[q.k][q.pose], out = []; for (let y = 0; y + f.h <= H; y++) for (let x = 0; x + f.w <= W; x++) if (this.fits(q, x, y)) out.push([x, y]); return out; }
    room(q) { const f = FORMS[q.k][q.pose]; for (let y = 0; y + f.h <= H; y++) for (let x = 0; x + f.w <= W; x++) if (this.fits(q, x, y)) return true; return false; }
    get stuck() { return !this.tray.some(q => q && this.room(q)); }
    // Какие ряды заполнятся, если положить сюда: подсветка, пока вещь ещё в руке
    full(extra = []) { const on = i => this.g[i] || extra.includes(i), rows = [], cols = []; for (let y = 0; y < H; y++) { let ok = true; for (let x = 0; x < W && ok; x++) ok = on(y * W + x); if (ok) rows.push(y); } for (let x = 0; x < W; x++) { let ok = true; for (let y = 0; y < H && ok; y++) ok = on(y * W + x); if (ok) cols.push(x); } return { rows, cols }; }
    cells(q, x, y) { return FORMS[q.k][q.pose].cells.map(([a, b]) => (y + b) * W + x + a); }
    // ---- ход: вещь из ячейки slot, левый верхний угол в x, y. Нельзя: null, и ничего не меняется ----
    place(slot, x, y) {
      const q = this.tray[slot]; if (this.over || !q || !this.fits(q, x, y)) return null; this.ev = []; const at = this.cells(q, x, y), p = { ...q, x, y, cells: at };
      for (const i of at) this.g[i] = q.id; this.things.set(q.id, p); this.tray[slot] = null; this.moves++; this.points += at.length * PTS.cell; this.ev.push({ t: 'put', slot, thing: p, points: this.points });
      const l = this.full(); if (l.rows.length + l.cols.length) this.pack(l); else if (this.streak && ++this.cold >= HOT) { this.streak = 0; this.cold = 0; this.ev.push({ t: 'cool' }); }
      this.after(); return this.ev;
    }
    remove(ids) { const out = ids.map(id => this.things.get(id)); for (const p of out) { for (const i of p.cells) this.g[i] = 0; this.things.delete(p.id); } return out; }
    // Утрамбовать. Звено за звеном: вещь ужалась в кубик, кубик лопнул и достал соседей. Кубики сами сложились в новый полный ряд: он лопается следующим звеном
    pack({ rows, cols }, goo = []) {
      const first = { rows, cols }, done = new Set(), n = rows.length + cols.length, steps = [], middle = l => l[l.length >> 1]; for (const i of goo) this.g[i] = 0; let cells = goo.length, found = null;
      const touch = () => { const hit = new Map(); for (const i of [...rows.flatMap(y => Array.from({ length: W }, (_, x) => y * W + x)), ...cols.flatMap(x => Array.from({ length: H }, (_, y) => y * W + x))]) if (this.g[i]) hit.set(this.g[i], [...(hit.get(this.g[i]) || []), i]); return hit; };
      // Место кубика: первая пустая клетка от края его ряда. Весь ряд к этому мигу пуст, поэтому место есть всегда. Задело лопнувшим соседом: там, где задело
      const edge = at => { const i = at[0], y = row(i), x = col(i), free = l => l.find(q => !this.g[q]); return rows.includes(y) ? free(Array.from({ length: W }, (_, k) => y * W + k)) : cols.includes(x) ? free(Array.from({ length: H }, (_, k) => (H - 1 - k) * W + x)) : middle([...at].sort((a, b) => a - b)); };
      for (let now = touch(); now.size;) {
        const e = { squash: [], pop: [] }, next = new Map(), sit = []; let c = 0; for (const [id, at] of now) { const p = this.things.get(id); done.add(id); this.remove([id]); if (p.cube) { e.pop.push(p); c += PTS.pop; if (p.sock) { this.found++; found = p; } } else { sit.push([p, at]); c += p.cells.length; this.packed++; } }
        for (const [p, at] of sit.sort((a, b) => col(a[1][0]) - col(b[1][0]) || row(b[1][0]) - row(a[1][0]))) { const to = edge(at); this.things.set(p.id, { ...p, cube: true, x: col(to), y: row(to), cells: [to] }); this.g[to] = p.id; e.squash.push({ thing: p, to }); }
        for (const p of e.pop) { const i = p.cells[0]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = col(i) + a, y = row(i) + b, id = x >= 0 && y >= 0 && x < W && y < H ? this.g[y * W + x] : 0; if (id && !done.has(id)) next.set(id, [...(next.get(id) || []), y * W + x]); } }
        steps.push(e); cells += c * (1 + (steps.length - 1) * .5); now = next;
        if (!now.size) { const l = this.full(); if (l.rows.length + l.cols.length) { ({ rows, cols } = l); done.clear(); now = touch(); } }
      }
      this.streak++; this.cold = 0; const mul = MANY[Math.min(n, MANY.length - 1)] * heat(this.streak), sum = Math.round(cells * PTS.pack * mul); this.points += sum; this.lines += n; this.best = Math.max(this.best, n); this.long = Math.max(this.long, this.streak); this.chain = Math.max(this.chain, steps.length);
      const e = { t: 'pack', ...first, goo, steps, pts: sum, mul, streak: this.streak, n, found, empty: !this.things.size }; if (e.empty) { this.empties++; this.points += PTS.empty; } e.points = this.points; this.ev.push(e);
    }
    after() { if (this.tray.every(q => !q)) this.deal(); if (!this.stuck) return; if ([0, 1, 2].some(w => this.can(w))) { this.ev.push({ t: 'stuck' }); return; } this.over = true; this.ev.push({ t: 'end' }); }
    // ---- герои, по разу за партию. Не лезет ничего, а герой ещё не звал: партия ждёт, часов нет ----
    // 0 Кисель заливает жижей дырки в самых полных рядах, и они утрамбовываются. 1 Валенок вышибает самые большие вещи. 2 Глазунья меняет всё в лотке на мелочь
    pour() { let left = this.gifts.holes; const goo = new Set(), rows = [], cols = [], on = i => this.g[i] || goo.has(i), line = []; for (let y = 0; y < H; y++) line.push([rows, y, Array.from({ length: W }, (_, x) => y * W + x)]); for (let x = 0; x < W; x++) line.push([cols, x, Array.from({ length: H }, (_, y) => y * W + x)]);
      for (;;) { let b = null, m = 99; for (const l of line) { if (l[0].includes(l[1])) continue; const n = l[2].filter(i => !on(i)).length; if (n < m && n < l[2].length) { m = n; b = l; } } if (!b || m > left) break; left -= m; for (const i of b[2]) if (!on(i)) goo.add(i); b[0].push(b[1]); } return { rows: rows.sort((a, b) => a - b), cols: cols.sort((a, b) => a - b), goo: [...goo] }; }
    can(who) { if (this.over || !this.left[who]) return false; if (who === 0) { const p = this.pour(); return p.rows.length + p.cols.length > 0; } if (who === 1) return this.things.size > 0; return this.tray.some(q => q && SIZE[q.k] > 1); }
    use(who) {
      if (!this.can(who)) return null; this.ev = []; this.left[who] = false; this.ev.push({ t: 'hero', who });
      if (who === 0) { const p = this.pour(); for (const i of p.goo) this.g[i] = -1; this.pack(p, p.goo); }
      if (who === 1) { const l = [...this.things.values()].sort((a, b) => b.cells.length - a.cells.length || a.id - b.id).slice(0, this.gifts.kick); this.ev.push({ t: 'kick', gone: this.remove(l.map(p => p.id)) }); }
      if (who === 2) { const was = this.tray; this.queue = Math.max(0, this.gifts.small - SLOTS); this.tray = was.map(() => ({ ...this.make(Math.floor(this.r() * 2)), id: ++this.id, sock: false })); this.ev.push({ t: 'swap', was, tray: [...this.tray] }); }
      this.after(); return this.ev;
    }
    get fill() { return this.g.reduce((a, x) => a + (x ? 1 : 0), 0) / N; }
    get next() { const n = this.known; return n > LAST ? null : { k: n, have: Math.max(0, this.packed - need(n - FIRST)), need: STEP.from + STEP.add * (n - FIRST) }; } // следующая невиданная и сколько до неё
    // Место для подсказки: где ряд утрамбуется, а если нигде, то где плотнее всего. Игрок видит то же самое поле
    hint(slots = [0, 1, 2]) {
      let best = null, most = -1e9; for (const s of slots) { const q = this.tray[s]; if (!q) continue; for (const [x, y] of this.spots(q)) { const at = this.cells(q, x, y), l = this.full(at), n = l.rows.length + l.cols.length; let touch = 0; for (const i of at) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = col(i) + a, v = row(i) + b; if (u < 0 || v < 0 || u >= W || v >= H || this.g[v * W + u]) touch++; } const score = n * 40 + touch; if (score > most) { most = score; best = { slot: s, x, y }; } } } return best;
    }
  }
  const total = (d, boost = 1) => ({ points: d.points, socks: Math.round((d.points / PAY.per + (d.known - FIRST) * PAY.fresh + d.found * PAY.find) * boost) });
  const xp = d => { const n = Math.min(60, d.moves), s = d.left.map(v => v ? 0 : 6); return [0, 1, 2].map(i => Math.round(n / 5) + s[i]); };
  return { W, H, N, SLOTS, THINGS, FORMS, SIZE, FIRST, LAST, STEP, HEAVY, PTS, MANY, HOT, HEAT, PAY, FIND, Case, rng, gifts, need, heat, col, row, total, xp };
})();
if (typeof module !== 'undefined') module.exports = Chemodan;
