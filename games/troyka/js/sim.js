// Правила «Тройки носков»: поле 7 на 8, три одинаковых в ряд уходят, снизу растёт куча белья. Ни DOM, ни canvas, ни звука.
// Всё по ходам: ход считается сразу до конца, а наружу отдаётся список кадров (ev), который картинка проигрывает в своём темпе. Поэтому быстрый игрок никого не ждёт.
// Случай только от seed: одно зерно и одни ходы дают один и тот же итог. Время сюда не заглядывает совсем.
const Troyka = (() => {
  const W = 7, H = 8, N = W * H;      // ряд 0 сверху. Колонка это сначала носки, а под ними h[c] комьев белья
  const KINDS = [{ id: 'golf', name: 'Гольф' }, { id: 'toes', name: 'Носок с пальцами' }, { id: 'baby', name: 'Пинетка' }, { id: 'roll', name: 'Скатанный' }, { id: 'hole', name: 'Дырявый' }, { id: 'elf', name: 'Завитой' }];
  const IRON = 1, WASH = 2, VAC = 3;  // дичь по силе: утюг за четыре в ряд, стирка за уголок или крест, пылесос за пять в ряд
  // Кому нужны носки. На одну ногу надевают сразу три. Обулся и ушёл, а по дороге прихватил белья из кучи
  const GUESTS = [{ id: 'stool', name: 'Табуретка', legs: 3 }, { id: 'bug', name: 'Жук-бухгалтер', legs: 6 }, { id: 'octo', name: 'Осьминог с запасной ногой', legs: 9 }, { id: 'sofa', name: 'Диван-многоножка', legs: 12 }, { id: 'piano', name: 'Рояль на гастролях', legs: 15 },
    { id: 'heater', name: 'Батарея, которой холодно', legs: 18 }, { id: 'train', name: 'Электричка', legs: 21 }, { id: 'comb', name: 'Расчёска', legs: 24 }, { id: 'fence', name: 'Забор без дела', legs: 27 }, { id: 'worm', name: 'Сороконожка, десять ног в отпуске', legs: 30 }];
  const START = [1, 2, 1, 1, 1, 2, 1], GROW = { from: 1.9, add: .08 };   // куча в начале; комьев за ход: в начале и насколько больше с каждым ходом
  const PTS = { sock: 10, lump: 10, make: 40, leg: 20 }, CAP = 40;       // CAP: предохранитель, столько звеньев подряд не бывает
  const PAY = { per: 38, find: 12, prize: 3 }, FIND = { chance: .25, from: 10, span: 40 }; // очков за носок; носков в найденном носке; за каждого обутого; в каждой четвёртой партии, в каком по счёту коме
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // Что даёт уровень героя. glue: сколько ходов каша держит кучу, kick: сколько комьев вышибет пинок, irons: сколько утюгов привезёт Глазунья
  const gifts = ([k, v, g]) => ({ glue: 5 + Math.min(5, Math.floor((k - 1) / 2)), kick: 9 + Math.min(9, v - 1), irons: 2 + Math.min(3, Math.floor((g - 1) / 4)) });
  const links = n => 1 + Math.min(8, n - 1) * .5; // множитель звена
  const col = i => i % W, row = i => (i - i % W) / W, near = (a, b) => { const dc = Math.abs(col(a) - col(b)), dr = Math.abs(row(a) - row(b)); return dc + dr === 1; };

  class Field {
    // dig: разбираем завал на острове (hub/rubble.js). Куча высотой dig по колонкам, расти она не умеет, проиграть нельзя, гостей нет. Убрал всё: победа
    constructor(seed, levels = [1, 1, 1], dig = null) {
      this.dig = !!dig; this.won = false; this.seed = seed >>> 0; this.r = rng(seed); this.rb = rng(seed ^ 0x3C6EF372); this.rm = rng(seed ^ 0x51ED270B); this.gifts = gifts(levels); this.id = 0; this.g = Array(N).fill(null); this.h = [...(dig || START)]; this.heap = this.h.reduce((a, b) => a + b, 0); if (dig) this.gifts.kick = 4; this.bag = []; this.credit = 0; this.ev = []; this.fires = []; this.spin = 0; this.gen = 0;
      this.points = 0; this.moves = 0; this.gone = 0; this.lumps = 0; this.top = 0; this.made = 0; this.combos = 0; this.found = 0; this.mixes = 0; this.glue = 0; this.guest = 0; this.worn = 0; this.left = [true, true, true]; this.over = false;
      const f = rng(seed ^ 0x50C4); this.lucky = f() < FIND.chance ? FIND.from + Math.floor(f() * FIND.span) : -1;
      if (dig) this.lucky = -1; this.fill(); this.deal();
    }
    // Копия, чтобы заглянуть вперёд: ею пользуются боты. Случай у неё свой, будущих носков она не видит
    copy(salt = 1) { const c = Object.create(Field.prototype); Object.assign(c, this); for (const k of ['g', 'h', 'bag', 'left']) c[k] = [...this[k]]; c.r = rng(salt * 7919 + this.id); c.rb = rng(salt * 104729 + this.moves); c.rm = rng(salt * 1299709 + this.id); c.ev = []; c.fires = []; return c; }
    floor(c) { return H - this.h[c]; }              // первый ряд, где уже бельё
    lump(i) { return row(i) >= this.floor(col(i)); }
    sock(k) { return { id: this.id++, k, sp: 0, dir: 0 }; }
    pick() { return Math.floor(this.r() * KINDS.length); }
    // Сколько таких же подряд в обе стороны
    run(i, k, step) { const g = this.g, edge = step === 1 ? q => q >= 0 && q < N && row(q) === row(i) : q => q >= 0 && q < N; let n = 0; for (const s of [step, -step]) for (let q = i + s; edge(q) && g[q]?.k === k; q += s) n++; return n + 1; }
    lines(i) { const p = this.g[i]; return !!p && p.k >= 0 && (this.run(i, p.k, 1) >= 3 || this.run(i, p.k, W) >= 3); }
    // Раздать поле: готовых троек нет, ход есть
    deal() { do { for (let i = 0; i < N; i++) { this.g[i] = null; if (this.lump(i)) continue; do this.g[i] = this.sock(this.pick()); while (this.lines(i)); } } while (!this.hint()); }

    // ---- какие ходы есть ----
    fits(a, b) { const g = this.g; if (!near(a, b) || !g[a] || !g[b]) return false; if (g[a].sp || g[b].sp) return true; if (g[a].k === g[b].k) return false; [g[a], g[b]] = [g[b], g[a]]; const ok = this.lines(a) || this.lines(b); [g[a], g[b]] = [g[b], g[a]]; return ok; }
    options() { const out = []; for (let i = 0; i < N; i++) { if (!this.g[i]) continue; if (this.g[i].sp) out.push([i, i]); if (col(i) < W - 1 && this.fits(i, i + 1)) out.push([i, i + 1]); if (i + W < N && this.fits(i, i + W)) out.push([i, i + W]); } return out; }
    // Ход для подсказки: самый заметный сразу. Чужого будущего тут нет, только то, что игрок видит сам
    hint() {
      let best = null, most = 0; const g = this.g, w = i => { const p = g[i]; if (!p || p.k < 0) return 0; const a = this.run(i, p.k, 1), b = this.run(i, p.k, W); return (a > 2 ? a : 0) + (b > 2 ? b : 0); };
      for (const [a, b] of this.options()) { let s = 3.5; if (!g[a].sp && !g[b].sp) { [g[a], g[b]] = [g[b], g[a]]; s = w(a) + w(b) + (this.dig && w(a) + w(b) ? this.bites(a, b) * 2 : 0); [g[a], g[b]] = [g[b], g[a]]; } else if (g[a].sp && g[b].sp && a !== b) s = 9; if (s > most) { most = s; best = [a, b]; } } return best;
    }

    // Сколько комьев заденут тройки, которые сейчас сложились у a и b: завал советует копать, а не просто менять
    bites(...at) { const g = this.g, dig = new Set(); for (const i of at) { const p = g[i]; if (!p || p.k < 0) continue; for (const s of [1, W]) { if (this.run(i, p.k, s) < 3) continue; const l = [i]; for (const z of [s, -s]) for (let q = i + z; q >= 0 && q < N && (s === W || row(q) === row(i)) && g[q]?.k === p.k; q += z) l.push(q); for (const q of l) for (const z of [1, -1, W, -W]) { const j = q + z; if (j >= 0 && j < N && near(q, j) && this.lump(j)) dig.add(j); } } } return dig.size; }

    // ---- ход ----
    // Поменять соседей или нажать на дичь (a === b). Вернёт список кадров или null, если так нельзя вовсе. Ошибся: один кадр back, куча не растёт
    play(a, b = a) {
      const g = this.g, A = g[a], B = g[b]; if (this.over || !A || !B || a !== b && !near(a, b) || a === b && !A.sp) return null; this.ev = []; this.gen = 0;
      if (a === b) { const q = [1, -1, W, -W].map(s => a + s).filter(q => q >= 0 && q < N && near(a, q) && g[q]?.sp).sort((x, y) => g[y].sp - g[x].sp || x - y)[0]; q === undefined ? this.light(a) : this.merge(q, a); }
      else {
        const ok = this.fits(a, b); this.ev.push({ t: ok ? 'swap' : 'back', a: A.id, b: B.id, i: a, j: b }); if (!ok) return this.ev; this.hand = [b, a];
        if (A.sp && B.sp) this.merge(a, b); else { [g[a], g[b]] = [B, A]; if (A.sp) this.light(b, B.k); if (B.sp) this.light(a, A.k); }
      }
      this.settle(); this.hand = null; this.swell(); this.moves++; return this.ev; // ход прибавляем последним: вылезает ровно то, что было обещано в next
    }
    // Приём героя, один раз за партию, ходом не считается. 0 Кисель: каша держит кучу. 1 Валенок: вышибает бельё. 2 Глазунья: привозит утюги
    use(who) {
      if (this.over || !this.left[who]) return null; this.ev = []; this.gen = 0;
      if (who === 0) { this.glue = this.gifts.glue; this.ev.push({ t: 'glue', n: this.glue }); }
      if (who === 1) { const l = this.take(this.gifts.kick); if (!l.length) return null; this.left[1] = false; this.stage('kick', { lumps: l }); this.drop(); this.settle(); this.clean() || this.alive(); }
      if (who === 2) { const list = this.some(this.gifts.irons); if (!list.length) return null; this.turn(list, 'bring'); }
      this.left[who] = false; return this.ev;
    }

    // ---- дичь ----
    light(i, k = -1) { const p = this.g[i]; this.fires.push({ sp: p.sp, dir: p.dir, i, k, id: p.id }); }
    common(skip = -1) { const n = KINDS.map(() => 0); for (const p of this.g) if (p && p.k >= 0) n[p.k]++; let b = -1; n.forEach((x, k) => { if (k !== skip && x && (b < 0 || x > n[b])) b = k; }); return b; }
    some(n) { const l = []; this.g.forEach((p, i) => { if (p && !p.sp) l.push(i); }); const out = []; while (out.length < n && l.length) out.push(l.splice(Math.floor(this.rm() * l.length), 1)[0]); return out; }
    turn(list, t = 'turn') { const out = list.map((i, n) => { const was = this.g[i], p = this.g[i] = { id: was.id, k: -1, sp: IRON, dir: n % 2 }; return { i, id: p.id, dir: p.dir, was: was.k }; }); this.ev.push({ t, list: out }); }
    // Две дичи вместе: b это место, куда пришли
    merge(a, b) {
      const g = this.g, A = g[a], B = g[b], lo = Math.min(A.sp, B.sp), hi = Math.max(A.sp, B.sp), f = { i: b, from: a, id: B.id, with: A.id, combo: [lo, hi], k: -1 }; this.combos++; g[a] = null; this.fires.push(f);
      this.ev.push({ t: 'merge', a: A.id, b: B.id, i: a, j: b, combo: f.combo });
      if (lo === IRON && hi === VAC) { const k = this.common(), l = []; g.forEach((p, i) => { if (p && p.k === k) l.push(i); }); this.turn(l); for (const i of l) this.light(i); }
      if (lo === IRON && hi === WASH) { const l = this.some(3); this.turn(l); for (const i of l) this.light(i); this.spin = 12; }
    }
    // Что задевает одна дичь. Ответ: клетки, и бельё тоже
    zone(f) {
      const out = [f.i], c = col(f.i), r = row(f.i), R = q => { if (q >= 0 && q < H) for (let x = 0; x < W; x++) out.push(q * W + x); }, C = q => { if (q >= 0 && q < W) for (let y = 0; y < H; y++) out.push(y * W + q); }, K = k => { this.g.forEach((p, i) => { if (p && p.k === k) out.push(i); }); }, tops = n => { for (let x = 0; x < W; x++) for (let y = 0; y < Math.min(n, this.h[x]); y++) out.push((this.floor(x) + y) * W + x); };
      if (f.combo) { const s = f.combo.join('');
        if (s === '11') for (const d of [-1, 0, 1]) { R(r + d); C(c + d); } if (s === '12') { R(r); C(c); } if (s === '13') { R(r); C(c); }
        if (s === '22') { tops(H); this.spin = 40; } if (s === '23') { const k = this.common(); K(k); K(this.common(k)); tops(1); this.spin = 12; } if (s === '33') for (let i = 0; i < N; i++) out.push(i);
      } else if (f.sp === IRON) f.dir ? C(c) : R(r); else if (f.sp === VAC) { f.k = f.k < 0 ? this.common() : f.k; K(f.k); } else { tops(1); this.spin = Math.max(this.spin, 12); }
      return out;
    }

    // ---- разбор поля ----
    // Тройки и длиннее. Пересеклись: одна фигура. make: какая дичь из неё выйдет и где
    groups() {
      const g = this.g, runs = [], scan = (i, s, room) => { const k = g[i]?.k; if (k === undefined || k < 0) return 1; let n = 1; while (n < room && g[i + n * s]?.k === k) n++; if (n >= 3) runs.push({ k, s, list: Array.from({ length: n }, (_, q) => i + q * s) }); return n; };
      for (let r = 0; r < H; r++) for (let c = 0; c < W;) c += scan(r * W + c, 1, W - c); for (let c = 0; c < W; c++) for (let r = 0; r < H;) r += scan(r * W + c, W, H - r);
      const out = []; for (const q of runs) { const to = out.filter(x => x.k === q.k && q.list.some(i => x.cells.has(i))); const m = { k: q.k, cells: new Set(q.list), runs: [q] }; for (const x of to) { for (const i of x.cells) m.cells.add(i); m.runs.push(...x.runs); out.splice(out.indexOf(x), 1); } out.push(m); }
      for (const m of out) { const long = m.runs.reduce((a, b) => b.list.length > a.list.length ? b : a), n = long.list.length, cross = [...m.cells].find(i => m.runs.filter(x => x.list.includes(i)).length > 1); m.sp = n >= 5 ? VAC : cross !== undefined ? WASH : n === 4 ? IRON : 0; m.dir = long.s === 1 ? 0 : 1; m.at = this.hand?.find(i => m.cells.has(i)) ?? cross ?? long.list[n >> 1]; }
      return out;
    }
    // Один кадр: что ушло, какие комья вылетели, кто обулся. Носок, лежащий вплотную к белью, уходя, вышибает ком
    stage(t, { cells = [], lumps = [], make = [], fires = [] } = {}) {
      const g = this.g, out = [], dig = new Set(lumps), direct = new Set(cells); let socks = 0; this.gen++;
      for (const i of direct) { if (this.lump(i)) { dig.add(i); continue; } const p = g[i]; if (!p || fires.includes(p.id)) { if (p) g[i] = null; continue; } if (p.sp) this.light(i); else socks++; out.push({ i, id: p.id, k: p.k }); if (p.k >= 0) for (const s of [1, -1, W, -W]) { const q = i + s; if (q >= 0 && q < N && near(i, q) && this.lump(q)) dig.add(q); } g[i] = null; }
      for (const m of make) { const was = out.find(x => x.i === m.at), p = g[m.at] = { id: this.id++, k: -1, sp: m.sp, dir: m.dir }; m.id = p.id; was.to = p.id; this.made++; }
      const mul = links(this.gen), pts = Math.round((socks * PTS.sock + make.length * PTS.make) * mul + dig.size * PTS.lump), e = { t, gen: this.gen, gone: out, lumps: [...dig], make: make.map(m => ({ id: m.id, sp: m.sp, dir: m.dir, i: m.at, from: [...m.cells] })), pts, guests: [] };
      for (const i of dig) { this.h[col(i)]--; if (++this.lumps === this.lucky) { this.found++; e.found = i; } } this.points += pts; this.gone += socks; this.worn += socks; if (this.gen > this.top && t !== 'kick' && t !== 'slip') this.top = this.gen;
      while (!this.dig) { const q = GUESTS[Math.min(this.guest, GUESTS.length - 1)], need = q.legs * 3; if (this.worn < need) break; this.worn -= need; this.points += q.legs * PTS.leg; const l = this.take(3 + Math.min(6, this.guest)); for (const i of l) this.h[col(i)]--; this.lumps += l.length; if (this.lucky > this.lumps - l.length && this.lucky <= this.lumps) { this.found++; e.found = l[0]; } e.guests.push({ n: this.guest, lumps: l }); this.guest++; }
      Object.assign(e, { h: [...this.h], points: this.points, guest: this.guest, worn: this.worn }); this.ev.push(e); return e;
    }
    // Верхние комья с самых высоких колонок
    take(n) { const h = [...this.h], out = []; while (out.length < n) { let c = 0; for (let x = 1; x < W; x++) if (h[x] > h[c]) c = x; if (!h[c]) break; out.push((H - h[c]) * W + c); h[c]--; } return out; }
    // Всё падает, сверху сыплются новые. Какие, решает только случай
    drop() {
      const g = this.g, move = [], fresh = []; for (let c = 0; c < W; c++) { let to = this.floor(c) - 1; for (let r = H - 1; r >= 0; r--) { const i = r * W + c, p = g[i]; if (!p) continue; const j = to * W + c; if (i !== j) { g[j] = p; g[i] = null; move.push({ id: p.id, i, j }); } to--; } const n = to + 1; for (; to >= 0; to--) { const p = g[to * W + c] = this.sock(this.pick()); fresh.push({ id: p.id, k: p.k, j: to * W + c, from: to - n }); } }
      if (move.length || fresh.length) this.ev.push({ t: 'fall', move, fresh, h: [...this.h] });
    }
    settle() {
      for (let n = 0; n < CAP; n++) {
        if (this.fires.length) { const f = this.fires.splice(0), own = f.flatMap(q => [q.id, q.with]), cells = f.flatMap(q => this.zone(q)); this.stage('boom', { cells, fires: own }).fires = f; if (this.fires.length) continue; this.drop(); continue; }
        if (this.spin) { this.whirl(this.spin); this.spin = 0; } const m = this.groups(); if (!m.length) return; this.stage('clear', { cells: m.flatMap(x => [...x.cells]), make: m.filter(x => x.sp) }); this.hand = null; this.drop();
      }
      this.fires = []; this.spin = 0;
    }
    // Стирка: поле закрутилось, и соседями оказалось побольше одинаковых. Из tries раскладов берём тот, где их больше
    whirl(tries) {
      const at = [], ps = []; this.g.forEach((p, i) => { if (p) { at.push(i); ps.push(p); } }); let best = null, most = -1; for (let t = 0; t < tries; t++) { const q = this.stir(ps); at.forEach((i, n) => { this.g[i] = q[n]; }); const n = this.groups().reduce((a, m) => a + m.cells.size, 0); if (n > most) { most = n; best = q; } }
      at.forEach((i, n) => { this.g[i] = best[n]; }); this.ev.push({ t: 'spin', move: at.map((i, n) => ({ id: best[n].id, j: i })) });
    }
    stir(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rm() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

    // ---- куча ----
    get rate() { return GROW.from + GROW.add * this.moves; }
    // Колонки идут по кругу в случайном порядке: пока не побывала в каждой, дважды в одну не лезет
    fill() { while (this.bag.length < W * 2) { let b = this.stir0([0, 1, 2, 3, 4, 5, 6]); this.bag.push(...b); } }
    stir0(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rb() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
    // Куда бельё вылезет после следующего хода: это видно заранее
    get next() { return this.dig || this.glue ? [] : this.bag.slice(0, Math.floor(this.credit + this.rate + 1e-9)); }
    clean() { if (!this.dig || this.h.some(x => x > 0)) return false; if (!this.won) { this.won = this.over = true; this.ev.push({ t: 'won' }); } return true; }
    swell() {
      if (this.dig) { // два хода мимо кучи: верхний ком сползает сам. Последние комья по углам поэтому не мучают
        if (this.clean()) return; this.dry = this.lumps > (this.was || 0) ? 0 : (this.dry || 0) + 1; this.was = this.lumps; if (this.dry > 1) { this.dry = 0; this.gen = 0; this.stage('slip', { lumps: this.take(1) }); this.was = this.lumps; this.drop(); this.settle(); } return this.clean() || this.alive(); }
      if (this.glue) { this.glue--; this.ev.push({ t: 'rest', glue: this.glue }); return this.alive(); }
      const list = this.next; this.credit = this.credit + this.rate - list.length; this.bag.splice(0, list.length); this.fill();
      if (list.length) { const out = []; for (const c of list) { const r = this.floor(c) - 1; if (r < 0) continue; const i = r * W + c, p = this.g[i]; if (p?.sp) this.light(i); out.push({ c, i, id: p?.id, sp: p?.sp || 0 }); this.g[i] = null; this.h[c]++; } this.ev.push({ t: 'grow', list: out, h: [...this.h] }); if (this.fires.length) { this.gen = 0; this.settle(); } }
      const full = this.h.findIndex(x => x >= H); if (full >= 0) { this.over = true; this.ev.push({ t: 'end', c: full }); } else this.alive();
    }
    // Хода нет: поле само перемешалось. Не помогло: носки другие. Ничего не стоит
    alive() {
      if (this.hint()) return; this.mixes++; const at = [], ps = []; this.g.forEach((p, i) => { if (p) { at.push(i); ps.push(p); } }); const good = () => !this.groups().length && this.hint();
      for (let t = 0; t < 60; t++) { const q = this.stir(ps); at.forEach((i, n) => { this.g[i] = q[n]; }); if (good()) { this.ev.push({ t: 'mix', move: at.map((i, n) => ({ id: q[n].id, j: i })) }); return; } }
      this.deal(); this.ev.push({ t: 'deal', fresh: this.g.flatMap((p, i) => p ? [{ id: p.id, k: p.k, j: i, from: row(i) - H }] : []) });
    }
    // Насколько близко конец: самая высокая колонка, 0..1
    get danger() { return Math.max(...this.h) / H; }
    get want() { return GUESTS[Math.min(this.guest, GUESTS.length - 1)]; }
  }
  // Носки и опыт за партию
  const total = (d, boost = 1) => ({ points: d.points, socks: Math.round((d.points / PAY.per + d.guest * PAY.prize + d.found * PAY.find) * boost) });
  const xp = d => { const n = Math.min(60, d.moves), s = d.left.map(v => v ? 0 : 6); return [0, 1, 2].map(i => Math.round(n / 5) + s[i]); };
  return { W, H, N, KINDS, IRON, WASH, VAC, GUESTS, START, GROW, PAY, PTS, FIND, Field, rng, gifts, links, col, row, near, total, xp };
})();
if (typeof module !== 'undefined') module.exports = Troyka;
