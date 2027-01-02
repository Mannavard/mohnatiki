// Вид города на canvas: камера, порядок «кто ниже, тот впереди», дома, стройка, мохнатики, облачка. Правил нет, решает хаб.
const TownView = (() => {
  const { CFG, LANDS, PLOTS, BASE, FIRE, FRIDGE } = TOWN, { W, H } = CFG, TAU = Math.PI * 2, FONT = 'Rubik,system-ui,sans-serif', MAXZ = 1.7;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = window.matchMedia('(prefers-reduced-motion:reduce)');
  // ---- картинки: SVG один раз превращается в холст ----
  const PIC = {}, waits = [];
  function raster(key, svg, w, h, k) { const c = PIC[key] = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const im = new Image(); waits.push(new Promise(ok => { im.onload = () => { c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(); }; im.onerror = ok; })); im.src = svgURL(svg.replace('<svg ', `<svg width="${c.width}" height="${c.height}" `)); return c; }
  function load() {
    for (const b of TOWN.BUILDS) raster('h' + b.id, HOUSE[b.id], b.w, b.h, 2); for (const k in WEAR) raster('w' + k, WEAR[k].svg, WEAR[k].w, WEAR[k].h, 2.4); for (const k in PROP) raster(k, PROP[k].svg, PROP[k].w, PROP[k].h, /dust/.test(k) ? 1 : 1.8);
    for (let c = 0; c < 3; c++) { for (let e = 0; e < 3; e++) for (let y = 0; y < 3; y++) raster('m' + c + e + y, monSVG([c, e, y, 0], 'body'), 72, 92, 2.4); for (let f = 0; f < 3; f++) for (const s of [0, 1]) raster('f' + c + f + s, monSVG([c, 0, 0, f], s), 30, 22, 2.4); }
    return Promise.all(waits.splice(0));
  }
  // Дом из досок: тот же силуэт, но деревянный. Нужен на стадии каркаса
  const WOOD = {};
  function wooden(id) {
    if (WOOD[id]) return WOOD[id]; const src = PIC['h' + id], tint = paint => { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-atop'; paint(g, c.width, c.height); return c; };
    const ink = tint((g, w, h) => { g.fillStyle = INK; g.fillRect(0, 0, w, h); }), wood = tint((g, w, h) => { g.fillStyle = '#e9b970'; g.fillRect(0, 0, w, h); for (let y = 0, i = 0; y < h; y += 26, i++) { g.fillStyle = i % 2 ? '#dba558' : '#f2ca86'; g.fillRect(0, y, w, 23); g.fillStyle = '#8a5a2c'; g.fillRect(0, y + 23, w, 4); for (let x = (i % 3) * 50 + 20; x < w; x += 150) g.fillRect(x, y, 4, 24); } g.strokeStyle = '#8a5a2c'; g.lineWidth = 16; g.beginPath(); g.moveTo(0, h); g.lineTo(w, h * .3); g.moveTo(w, h); g.lineTo(0, h * .3); g.stroke(); g.strokeStyle = '#ffdf9e'; g.lineWidth = 9; g.stroke(); });
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d'); g.drawImage(ink, 0, 0); g.drawImage(wood, 7, 7, c.width - 14, c.height - 14); return WOOD[id] = c;
  }

  // Готовый дом до открытия накрыт одеялом в горошек и перевязан лентой
  const WRAP = {};
  function wrapped(id) {
    if (WRAP[id]) return WRAP[id]; const src = PIC['h' + id], c = WRAP[id] = document.createElement('canvas'), w = c.width = src.width, h = c.height = src.height, g = c.getContext('2d'), layer = (paint, inset) => { const o = document.createElement('canvas'); o.width = w; o.height = h; const q = o.getContext('2d'); q.drawImage(src, 0, 0); q.globalCompositeOperation = 'source-atop'; paint(q); g.drawImage(o, inset, inset, w - inset * 2, h - inset * 2); };
    layer(q => { q.fillStyle = INK; q.fillRect(0, 0, w, h); }, 0);
    layer(q => { q.fillStyle = '#ff8fb5'; q.fillRect(0, 0, w, h); q.fillStyle = '#fff4dc'; for (let y = 20, i = 0; y < h; y += 46, i++) for (let x = i % 2 ? 30 : 58; x < w; x += 58) { q.beginPath(); q.arc(x, y, 11, 0, TAU); q.fill(); } q.strokeStyle = '#d9628c'; q.lineWidth = 7; for (let i = 1; i < 5; i++) { q.beginPath(); q.moveTo(w * i / 5, h * .55); q.quadraticCurveTo(w * i / 5 + 14, h * .8, w * i / 5 - 6, h); q.stroke(); } for (const [col, k] of [[INK, 46], ['#ffc531', 34]]) { q.fillStyle = col; q.fillRect(w / 2 - k / 2, 0, k, h); q.fillRect(0, h * .56 - k / 2, w, k); } }, 7); return c;
  }

  const NOBODY = { list: [], beast: null, top: 1, step() {}, talking: () => [], canSay: () => false }, REAL = ['ground', 'props', 'key', 'built', 'site', 'site2', 'can', 'cool', 'life', 'yard', 'ropes', 'toys', 'post', 'ship', 'boat', 'tow'], MINE = [...REAL, 'planet', 'skin', 'wear', 'on', 'wait', 'isles', 'rug', 'shift', 'murmur', 'nudge', 'fade', 'born', 'glow', 'off', 'bits', 'cheer', 'carry', 'poked', 'box1', 'bumps', 'place', 'skit'];

  class View {
    // on: { ship(): нажали на корабль, plot(id), house(x), folk(a), site(), land(l): остров под пылью, cloud(l): облако, empty(), timer(q), cut(), ready(q), left(): сколько мс осталось, clear(): карту ничто не закрывает, keep(): поля для таймера }, safe(): сколько пикселей сверху и снизу занято кнопками
    constructor(cv, life, on, safe) {
      Object.assign(this, { cv, life, on, safe, g: cv.getContext('2d', { alpha: false }), cam: { x: FIRE.x, y: FIRE.y - 60, z: .7 }, built: [], site: null, props: [], bits: [], fade: {}, born: {}, puffs: {}, time: 0, run: false, dpr: Math.min(devicePixelRatio || 1, 2), ms: [], chips: [], glow: {}, user: false, vel: null, off: {}, ship: false /* корабль на ковре: его уже нашли */, boat: null /* где лежит разбитая шлюпка, номер из TOWN.BOATS */, skin: Planet.look(1), isles: Isles.look(null), rug: Isles.box(Isles.look(null)), bumps: 0 /* шишек на лбу у каждого героя */ }); this.marks = new TimerView.Marks(this);
      life.canSay = (a, text) => this.fits(a, text); this.input(); new ResizeObserver(() => this.size()).observe(cv); this.size(true);
    }
    size(first) {
      const r = this.cv.getBoundingClientRect(); if (!r.width || !r.height) return; const c = this.cam; this.w = r.width; this.h = r.height; this.cv.width = Math.round(r.width * this.dpr); this.cv.height = Math.round(r.height * this.dpr);
      if (first || !this.user) { c.z = clamp(Math.min(this.w / 640, this.h / 640), .5, 1.1); this.look(FIRE.x, FIRE.y - 75); } this.hold(); this.draw();
    }
    look(x, y) { const s = this.safe(); this.cam.x = x; this.cam.y = y + (s.bottom - s.top) / 2 / this.cam.z; this.hold(); }
    // Дальше всего отъехать можно до краёв ковра, а ковёр кончается за последним видимым облаком: isles.js
    get min() { return Math.max(this.w / W, this.h / (this.rug[1] - this.rug[0])); }
    // Низ карты закрыт кнопками, поэтому вниз можно сдвинуть чуть дальше края ковра: иначе корабль и его бригада остаются под ними
    low(z) { return this.rug[1] + this.safe().bottom / z; }
    hold() { const c = this.cam; c.z = clamp(c.z, this.min, Math.max(MAXZ, this.min)); const a = this.w / 2 / c.z, b = this.h / 2 / c.z; c.x = clamp(c.x, a, W - a); c.y = clamp(c.y, this.rug[0] + b, this.low(c.z) - b); }
    // Плавно переехать к точке
    fly(x, y, z = this.cam.z, sec = .8) { this.chase = null; const c = this.cam, s = this.safe(), from = { ...c }; z = clamp(z, this.min, MAXZ); this.user = true; this.vel = null; this.trip = { t: 0, sec: soft.matches ? .01 : sec, from, to: { x: clamp(x, this.w / 2 / z, W - this.w / 2 / z), y: clamp(y + (s.bottom - s.top) / 2 / z, this.rug[0] + this.h / 2 / z, this.low(z) - this.h / 2 / z), z } }; }
    // Бежать камерой за мохнатиком, пока он не войдёт в дом. who() отдаёт его или undefined, если ещё не вышел. Касание карты отпускает
    follow(who, sec = 1.5) { this.chase = { who, t: 0, sec }; }
    zoom(k, sx = this.w / 2, sy = this.h / 2) { const c = this.cam, x = c.x + (sx - this.w / 2) / c.z, y = c.y + (sy - this.h / 2) / c.z; c.z = clamp(c.z * k, this.min, Math.max(MAXZ, this.min)); c.x = x - (sx - this.w / 2) / c.z; c.y = y - (sy - this.h / 2) / c.z; this.user = true; this.trip = null; this.grab(); this.hold(); }
    grab() { this.wake(); if (this.shift) this.shift.cam = false; } // игрок сам взялся за карту: открытие камеру больше не ведёт
    sx(x) { return (x - this.cam.x) * this.cam.z + this.w / 2; } sy(y) { return (y - this.cam.y) * this.cam.z + this.h / 2; }

    // ---- состояние мира ----
    // site: { b, plot, p, stage, cut (сколько снимет ускорение, текст или null) }; built: у неоткрытого дома wait; can: участки, где можно строить; isles: ступени островов от Isles.look; planet: номер острова, от него окраска. site2: дом второй бригады
    set(state) {
      if (state.planet) this.skin = Planet.look(state.planet); const q = state.isles, key = this.skin.id + ':' + state.built.map(b => b.b + b.plot).join() + ':' + q.open.length, sail = this.yard === undefined; Object.assign(this, state); if (state.yard && !this.carry) CrashArt.pose(state.yard.parts.length, sail);
      if (key !== this.key) { const old = this.props, first = this.key === undefined; this.key = key; this.scale ??= Math.min(1.5, Math.max(1.15, this.dpr * .75)); this.ground = Ground.paint(this.built, this.scale, this.ground, this.skin, q); this.props = Ground.props(this.built, q); if (!first) this.props.forEach((p, i) => { if (old[i] && old[i].kind !== p.kind) p.t = -Math.random() * .8; }); }
      for (const l of LANDS) if (q.next?.id === l.id) this.fade[l.id] = 1; else if (!this.shift || !q.open.includes(l.id)) this.fade[l.id] = 0; // пыль сдувает только открытие
      this.can = (this.can || []).filter(id => q.open.includes(PLOTS[id].land)); if (!this.shift && !this.still) this.rug = Isles.box(q);
      if (state.site && this.site) wooden(state.site.b); if (state.site2) wooden(state.site2.b);
    }
    // Вступление: на время спрятать город, останется пустырь без жителей. Потом вернуть всё как было, дома выскакивают по одному
    bare(on) {
      if (on === !!this.hid) return; if (on) { this.hid = Object.fromEntries(REAL.map(k => [k, this[k]])); this.life = NOBODY; if (this.built.length) { this.ground = undefined; this.key = undefined; } this.set({ built: [], site: null, site2: null, can: [], cool: null, isles: this.isles, yard: null, ropes: [], toys: null, post: false, ship: false, boat: null, tow: null }); CrashArt.pose(0, true); return; }
      const mine = this.ground; Object.assign(this, this.hid); this.hid = null; CrashArt.pose(this.yard?.parts.length || 0); if (mine && mine !== this.ground) mine.width = 0; /* второй холст земли большой, память отдаём сразу */ if (!soft.matches) [...this.built].sort((a, b) => a.plot - b.plot).forEach((b, i) => { this.born[b.plot] = this.time + .35 + i * .13; });
    }
    // В гости: на время показать город колонии вместо своего. q: { state, life, on } или null, тогда всё своё возвращается. Своё в это время не трогает никто
    visit(q) {
      const drop = c => { if (c && c !== this.mine?.ground) c.width = 0; }; // холст земли большой, память отдаём сразу
      if (!q) { if (!this.mine) return; const old = this.ground; Object.assign(this, this.mine); this.mine = null; if (old !== this.ground && old) old.width = 0; this.trip = this.chase = this.vel = null; CrashArt.pose(this.yard?.parts.length || 0, true); return; }
      if (this.mine) drop(this.ground); else this.mine = Object.fromEntries(MINE.map(k => [k, this[k]])); this.trip = this.chase = this.vel = null; this.marks.list = [];
      Object.assign(this, { ground: undefined, key: undefined, fade: {}, shift: null, murmur: null, nudge: null, born: {}, glow: {}, off: {}, bits: [], cheer: null, carry: null, poked: null, wait: null, box1: null, bumps: 0, place: null, skit: null, ropes: [], toys: null, post: false, ship: false, boat: null, tow: null, site2: null, life: q.life || NOBODY, on: q.on || {} }); this.set(q.state);
    }
    // Открытка: весь город сверху на своём холсте шириной px. Экран не трогает
    photo({ state, life }, px) {
      const v = Object.create(View.prototype), cv = document.createElement('canvas'); cv.width = px; cv.height = Math.round(px * H / W); Object.assign(v, { cv, g: cv.getContext('2d', { alpha: false }), life: life || NOBODY, on: {}, built: [], site: null, props: [], bits: [], fade: {}, born: {}, glow: {}, off: {}, time: 1.3, dpr: 1, w: px, h: cv.height, cam: { x: W / 2, y: H / 2, z: px / W }, scale: px / W, ship: false, boat: null, still: true, rug: [0, H], bumps: 0 });
      v.set(state); v.draw(); v.ground.width = 0; return cv;
    }
    // Картинка дома для вывески: целый или в одеяле
    housePic(id, how) { return how === 'gift' ? wrapped(id) : PIC['h' + id]; }
    houseTop(b, plot) { return PLOTS[plot].y + BASE - TOWN.build(b).h; }
    party(plot, b) { const p = PLOTS[plot], y = this.houseTop(b, plot) + 40; this.born[plot] = this.off[plot] = this.time; this.shout('ПОСТРОИЛИ!', p.x, y); this.confetti(p.x, y + 60); }
    // Сундук за три задания: открывается рядом с холодильником
    treat() { const { x, y } = FRIDGE; this.box1 = 0; this.shout('СУНДУК!', x + 60, y - 150); this.confetti(x + 76, y - 40); }
    confetti(x, y) { if (soft.matches) return; for (let i = 0; i < 90; i++) { const a = Math.random() * TAU, v = 90 + Math.random() * 260; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - 220, t: 2.2 + Math.random() * 1.4, c: ['#ff5a5f', '#ffc531', '#2fb2ff', '#5cc85a', '#ff7fb0', '#fffaf0'][i % 6], r: 5 + Math.random() * 6, a, w: (Math.random() - .5) * 14 }); } }
    shout(text, x, y) { this.cheer = { x, y, t: 0, text }; }
    dust(x, y) { if (this.bits.length < 70 && !soft.matches) for (let i = 0; i < 2; i++) this.bits.push({ x: x + (Math.random() - .5) * 20, y, vx: (Math.random() - .5) * 50, vy: -20 - Math.random() * 30, t: .5, c: '#e8d9b0', r: 4 + Math.random() * 4, a: 0, w: 0, puff: true }); }

    // ---- кадр ----
    // Время первого кадра бывает раньше, чем start(): шаг назад терял мохнатиков
    start() { if (this.run) return; this.run = true; this.was = this.beat = performance.now(); const loop = now => { if (!this.run) return; requestAnimationFrame(loop); const gap = (now - this.beat) / 1000, dt = Math.max(0, Math.min(.05, (now - this.was) / 1000)); this.beat = now; if (now - this.was < (this.calm(now) ? 30 : 10)) return; this.was = now; const t0 = performance.now(); this.step(dt); this.draw(); this.pace(performance.now() - t0, gap); }; requestAnimationFrame(loop); }
    // Батарея. Камера стоит, праздника нет, экран не трогали 4 секунды: хватает 30 кадров в секунду, глаз разницы не видит. Тронули: сразу полная скорость
    wake() { this.hot = performance.now() + 4000; }
    calm(now) { if (this.trip || this.vel || this.chase || this.cheer || this.carry || this.shift || this.place || this.skit || this.box1 != null || this.bits.length > 20) this.wake(); return now > (this.hot || 0); }
    stop() { this.run = false; }
    pace(ms, dt) { this.ms.push(ms); if (this.ms.length > 90) this.ms.shift(); this.slow = dt > .027 ? (this.slow || 0) + 1 : Math.max(0, (this.slow || 0) - 2); if (this.slow > 90 && this.dpr > 1) { this.slow = 0; this.dpr = Math.max(1, this.dpr - .5); this.size(); } } // телефон не тянет: чуть меньше чёткость, зато плавно
    step(dt) {
      this.time += dt; this.marks.step(dt); const w = this.site, [, f, r] = CFG.STAGES; PalsView.step(this, dt); IslesView.step(this, dt); this.life.top = !w || !w.stage ? 0 : w.stage === 1 ? .16 + .84 * (w.p - f.from) / (r.from - f.from) : 1; this.life.step(dt); const c = this.cam, tr = this.trip;
      if (tr) { tr.t += dt; const q = clamp(tr.t / tr.sec, 0, 1), e = q * q * (3 - 2 * q); for (const k of ['x', 'y', 'z']) c[k] = tr.from[k] + (tr.to[k] - tr.from[k]) * e; if (q >= 1) this.trip = null; this.hold(); }
      else if (this.vel) { c.x -= this.vel.x * dt / c.z; c.y -= this.vel.y * dt / c.z; const k = Math.exp(-dt * 5); this.vel.x *= k; this.vel.y *= k; if (Math.hypot(this.vel.x, this.vel.y) < 12) this.vel = null; this.hold(); }
      const f1 = this.chase; if (f1 && !tr) { const a = f1.who(), s = this.safe(); f1.t += dt; if (a) { f1.was = true; if (a.st === 'in' || !a.wake) { if ((f1.end = (f1.end || 0) + dt) > .6) this.chase = null; } const q = soft.matches && a.st !== 'in' ? 0 : soft.matches ? 1 : 1 - Math.exp(-dt * 4); this.user = true; c.x += (a.x - c.x) * q; c.y += (a.y - 60 + (s.bottom - s.top) / 2 / c.z - c.y) * q; this.hold(); } else if (f1.was || f1.t > 6) this.chase = null; }
      const far = Isles.box(this.isles); if (this.shift) for (const i of [0, 1]) this.rug[i] += (far[i] - this.rug[i]) * (1 - Math.exp(-dt * 3)); /* ковёр раскатывается */ for (const l of LANDS) if (this.isles.open.includes(l.id) && this.fade[l.id] > 0) this.fade[l.id] = Math.max(0, this.fade[l.id] - dt / 2.2);
      for (const p of this.props) if (p.t !== undefined && p.t < 1) p.t += dt * 2.2; if (this.cheer && (this.cheer.t += dt) > 3.4) this.cheer = null; if (this.box1 != null && (this.box1 += dt) > 7) this.box1 = null;
      if (this.carry && (this.carry.t += dt) >= this.carry.sec) { const c = this.carry; this.carry = null; c.done?.(); }
      for (const b of this.bits) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; if (!b.puff) { b.vy += 420 * dt; b.vx *= 1 - dt; b.vy = Math.min(b.vy, 130); b.a += b.w * dt; } } this.bits = this.bits.filter(b => b.t > 0);
    }
    pic(k, x, y, w, h) { this.g.drawImage(PIC[k], x, y, w, h); }
    draw() {
      if (!this.ground || !this.w) return; CrashArt.wear(this.skin); const { g, cam: c, dpr } = this, k = dpr * c.z, x0 = c.x - this.w / 2 / c.z, y0 = c.y - this.h / 2 / c.z, vw = this.w / c.z, vh = this.h / c.z, S = this.scale;
      g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(this.ground, x0 * S, y0 * S, vw * S, vh * S, 0, 0, this.cv.width, this.cv.height);
      const world = this.world = () => g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k), [by0, by1] = this.rug; world(); IslesView.rattle(this); Ground.hem(g, this.skin, this.rug); if (y0 < by0) { g.fillStyle = this.skin.deep; g.fillRect(x0, y0, vw, by0 - y0); } if (y0 + vh > by1) { g.fillStyle = this.skin.deep; g.fillRect(x0, by1, vw, y0 + vh - by1); g.fillStyle = '#33253f'; g.fillRect(x0, by1 - 3, vw, 7); } g.lineJoin = g.lineCap = 'round'; const seen = (x, y, w, h) => x + w > x0 && x - w < x0 + vw && y > y0 && y - h < y0 + vh;
      // тени и круги под ногами, потом всё по порядку снизу вверх экрана
      const all = []; for (const p of this.props) if (p.kind) { const q = PROP[p.kind]; if (seen(p.x, p.y + 10, q.w, q.h)) all.push([p.y, 0, p]); }
      const fit = this.place; if (!this.hid) PalsView.collect(this, all); TillView.collect(this, all); if (this.post) all.push([FRIDGE.y + 16, 8, () => this.parcel()]); for (const b of fit ? fit.list : this.built) if (seen(PLOTS[b.plot].x, PLOTS[b.plot].y + 60, 150, 460)) all.push([PLOTS[b.plot].y + 5, 1, b]); if (this.site2 && !fit) all.push([PLOTS[this.site2.plot].y + 5, 2, this.site2]); if (this.site) all.push([PLOTS[this.site.plot].y + 5, 2, this.site], [PLOTS[this.site.plot].y + 33, 6, this.site]);
      g.fillStyle = '#33253f38'; g.beginPath(); for (const a of this.life.list) if (a.st !== 'in' && !HaulView.took(this, a.k) && seen(a.x, a.y + 10, 50, 130)) { all.push([a.y, 3, a]); const r = (a.hero ? 27 : 20) * (a.z ? .7 : 1); if (a.job !== 'nap' || a.st !== 'work') { g.moveTo(a.x + r, a.y); g.ellipse(a.x, a.y, r, r * .42, 0, 0, TAU); } } g.fill();
      g.lineWidth = 5; g.strokeStyle = '#ffd23f'; g.beginPath(); HaulView.collect(this, all); for (const a of this.life.list) if (a.hero && a.st !== 'in' && !a.z && !HaulView.took(this, a.k)) { g.moveTo(a.x + 31, a.y + 1); g.ellipse(a.x, a.y + 1, 31, 13, 0, 0, TAU); } g.stroke();
      if (!fit) MobView.collect(this, all, seen); if (!fit) SlickView.collect(this, all, seen); if (!fit) BeastView.collect(this, all, seen); // на примерке Ужасий отходит: он закрывал бы участки
      if (!fit) for (const id of this.can || []) this.mark(id); if (!this.hid) all.push([FIRE.y + 6, 4]); const bt = this.boat == null ? null : TOWN.BOATS[this.boat]; if (bt && !this.carry?.boat && seen(bt.x, bt.y + 30, 190, 300)) all.push([bt.y, 8, () => CrashArt.stranded(g, this.boat, this.time, soft.matches)]); const got = HaulView.standing(this); if (this.ship && !(got && !got.length) && seen(TOWN.WRECK.x, TOWN.WRECK.y + 50, 340, 420)) all.push([TOWN.WRECK.y, 8, () => CrashArt.wreck(g, this.time, soft.matches, got ? { ...this.yard, got, ready: false } : this.yard && this.carry && !this.carry.ghost ? { ...this.yard, parts: this.yard.parts.filter(p => p !== this.carry.id), ready: false, hot: this.carry.id } : this.yard)]); if (this.cool && seen(FRIDGE.x, FRIDGE.y + 10, 90, 200)) all.push([FRIDGE.y, 7]); IslesView.collect(this, all);
      all.sort((a, b) => a[0] - b[0]); for (const [, t, o] of all) t === 0 ? this.prop(o) : t === 1 ? this.house(o) : t === 2 ? this.works(o) : t === 3 ? this.mon(o) : t === 4 ? this.fire() : t === 7 ? this.fridge() : t === 8 ? o() : this.pile(o);
      if (this.mine && !this.ship || this.still) CrashArt.left(g, this.still || soft.matches ? 0 : this.time); if (this.carry) this.haul(); PalsView.pins(this);
      for (const b of this.bits) { g.globalAlpha = Math.min(1, b.t * 2); g.fillStyle = b.c; if (b.puff) { g.beginPath(); g.arc(b.x, b.y, b.r * (1.6 - b.t), 0, TAU); g.fill(); } else { g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillRect(-b.r, -b.r / 2, b.r * 2, b.r); g.restore(); } } g.globalAlpha = 1;
      if (!this.still) this.over();
    }
    // Деталь летит от своего дома к кораблю. ghost: дом только открыли, летит мечта о ней, контур
    bring(id, ghost, done) { const h = this.built.find(b => b.b === SHIP.part(id).house), p = h && PLOTS[h.plot]; this.carry = { id, ghost, done, t: 0, sec: soft.matches ? .05 : ghost ? 2.6 : 1.5, from: p ? [p.x, p.y - 90] : [TOWN.WRECK.x, TOWN.WRECK.y - 700] }; }
    haul() { if (this.carry.haul) return HaulView.fly(this); const { id, ghost, t, sec, from } = this.carry, g = this.g, A = PartsArt.AT[id], [x1, y1] = CrashArt.spot(A.x, A.y), q = clamp(t / sec, 0, 1), e = q * q * (3 - 2 * q), x = from[0] + (x1 - from[0]) * e, y = from[1] + (y1 - from[1]) * e - Math.sin(Math.PI * e) * 190, k = CrashArt.AT.k * (1 + Math.sin(Math.PI * Math.min(1, q * 1.05)) * .7); g.save(); g.translate(x, y); g.rotate(CrashArt.AT.lean + (1 - e) * (ghost ? .2 : TAU)); g.scale(k, k); g.translate(-A.x, -A.y); if (ghost) { g.globalAlpha = Math.min(1, (1 - q) * 4, q * 6); PartsArt.gap(g, id, true, this.time); } else PartsArt.part(g, id, this.time); g.restore(); g.lineJoin = g.lineCap = 'round'; }
    prop(p) { const q = PROP[p.kind], g = this.g, t = p.t === undefined ? 1 : clamp(p.t, 0, 1), k = p.k * (t < 1 ? t * (1 + Math.sin(t * Math.PI) * .35) : 1); if (k <= 0) return; const tall = q.h > 90 && !soft.matches ? Math.sin(this.time * 1.3 + p.x) * .018 : 0; const j = this.jig?.id === p.land ? this.jig : null; g.save(); g.translate(p.x + (j ? j.dx : 0), p.y + 4 + (j ? j.dy : 0)); if (p.flip) g.scale(-1, 1); if (tall) g.transform(1, 0, tall, 1, 0, 0); this.pic(p.kind, -q.w * k / 2, -q.h * k, q.w * k, q.h * k); g.restore(); }
    mark(id) { // свободный участок: стежки и плюс
      const p = PLOTS[id], g = this.g, b = soft.matches ? 0 : Math.sin(this.time * 3 + id) * 4; g.fillStyle = '#fff4d066'; g.strokeStyle = '#fffaf0'; g.lineWidth = 6; g.setLineDash([16, 13]); g.beginPath(); g.ellipse(p.x, p.y, 112, 56, 0, 0, TAU); g.fill(); g.stroke(); g.setLineDash([]);
      const r = Math.max(30, 23 / this.cam.z), y = p.y - 26 - r * .4 + b; g.fillStyle = INK; g.beginPath(); g.ellipse(p.x, p.y + 6, r * .8, r * .3, 0, 0, TAU); g.globalAlpha = .25; g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(p.x, y + r * .12, r, 0, TAU); g.fill(); g.beginPath(); g.arc(p.x, y, r, 0, TAU); g.fillStyle = '#ffc531'; g.fill(); g.lineWidth = r * .13; g.strokeStyle = INK; g.stroke(); g.lineWidth = r * .22; g.beginPath(); g.moveTo(p.x - r * .42, y); g.lineTo(p.x + r * .42, y); g.moveTo(p.x, y - r * .42); g.lineTo(p.x, y + r * .42); g.stroke();
    }
    // Посылка из колонии: ящик у холодильника. Подпрыгивает, пока не открыт
    parcel() { const g = this.g, x = FRIDGE.x - 96, y = FRIDGE.y + 16, t = soft.matches ? 0 : this.time, q = t % 2.6, up = q < .5 ? Math.sin(q / .5 * Math.PI) * 15 : 0, tilt = q > .5 && q < .9 ? Math.sin((q - .5) * 31) * .06 : 0; g.fillStyle = '#33253f38'; g.beginPath(); g.ellipse(x + 5, y, 56, 19, 0, 0, TAU); g.fill(); g.save(); g.translate(x, y - up); g.rotate(tilt); g.drawImage(ParcelArt.map(), -56, -98, 112, 104); g.restore(); }
    shade(p, w) { const g = this.g; g.fillStyle = '#33253f33'; g.beginPath(); g.ellipse(p.x + 14, p.y + 16, w * .54, 34, 0, 0, TAU); g.fill(); }
    house(h) {
      const g = this.g, b = TOWN.build(h.b), p = PLOTS[h.plot], y = p.y + BASE, age = this.time - (this.born[h.plot] ?? -9), pop = age < .7 && age >= 0 ? 1 + Math.sin(age / .7 * Math.PI * 3) * .09 * (1 - age / .7) : 1; if (age < 0) return; this.shade(p, b.w); const fit = this.place?.b === h.b, [sq, tilt] = PalsView.mood(this, h); g.save(); g.translate(p.x, y - (fit ? 15 + (soft.matches ? 0 : Math.sin(this.time * 4) * 9) : 0)); if (tilt) g.rotate(tilt); g.scale((2 - pop) * (2 - sq), pop * sq); if (h.wait) { g.drawImage(wrapped(b.id), -b.w / 2, -b.h, b.w, b.h); const [dx, dy] = b.top; this.pic('wbow', dx - 68, dy - b.h - 60, 136, 84); g.restore(); return; } this.pic('h' + b.id, -b.w / 2, -b.h, b.w, b.h);
      if (b.id === 'clock') { const d = new Date(), m = d.getMinutes() / 60 * TAU, hr = (d.getHours() % 12 / 12 + d.getMinutes() / 720) * TAU, hand = (a, l, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-2, -112); g.lineTo(-2 + Math.sin(a) * l, -112 - Math.cos(a) * l); g.stroke(); }; hand(hr, 27, 8, INK); hand(m, 42, 5, '#e8472b'); g.fillStyle = INK; g.beginPath(); g.arc(-2, -112, 6, 0, TAU); g.fill(); }
      this.windows(h, b); g.restore(); PalsView.face(this, h); PalsView.toy(this, h); g.save(); g.translate(p.x, y);
      const wear = this.wear?.[b.id]; if (wear) { const q = WEAR[wear], [dx, dy, k] = b.top; this.pic('w' + wear, dx - q.w * k / 2, dy - b.h - q.h * k, q.w * k, q.h * k); }
      const off = this.time - (this.off[h.plot] ?? -9); if (off < .9 && !soft.matches) { const q = off / .9; g.globalAlpha = 1 - q; g.translate(q * 60, -q * 170); g.rotate(q * .5); g.drawImage(wrapped(b.id), -b.w / 2, -b.h, b.w, b.h); g.globalAlpha = 1; } // одеяло улетает
      g.restore(); if (soft.matches) return;
      const steam = { teapot: [[96, -140]], samovar: [[64, -288]], jar: null }[b.id]; if (steam) for (const [sx, sy] of steam) for (let i = 0; i < 3; i++) { const q = (this.time * .35 + i / 3) % 1; g.globalAlpha = Math.sin(q * Math.PI) * .75; g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(p.x + sx + Math.sin(q * 6 + i) * 9 + q * 14, y + sy - q * 62, 6 + q * 15, 0, TAU); g.fill(); } g.globalAlpha = 1;
      if (b.id === 'lamp') { g.globalAlpha = .2 + Math.sin(this.time * 2) * .05; g.fillStyle = '#fff3a0'; g.beginPath(); g.moveTo(p.x - 78, y - 246); g.lineTo(p.x + 78, y - 246); g.lineTo(p.x + 158, y - 6); g.lineTo(p.x - 158, y - 6); g.fill(); g.globalAlpha = 1; }
    }
    // Окна: пока кровати ждут спящих с корабля, в доме темно. Заселились, и свет остаётся. h.dark приходит из хаба
    windows(h, b) {
      const g = this.g, x0 = -b.w / 2, y0 = -b.h, age = this.time - (this.glow[h.plot] ?? -9), hot = age >= 0 && age < 2.4 ? soft.matches ? .5 : Math.sin(Math.min(1, age / .5) * Math.PI / 2) * (1 - Math.max(0, age - .5) / 1.9) : 0; if (!h.dark && !hot) return;
      for (const [x, y, r, q] of Pods.LIGHT[b.id]) { const path = k => { g.beginPath(); if (q) g.roundRect(x0 + x - k, y0 + y - k, r + 2 * k, q + 2 * k, 10 + k); else g.arc(x0 + x, y0 + y, r + k, 0, TAU); }; if (h.dark) { path(0); g.fillStyle = q || r > 30 ? '#33253f8c' : '#33253fc4'; g.fill(); } else { const k = (q ? 16 : 20) * hot; g.globalAlpha = hot * .6; g.fillStyle = '#fff07a'; path(k); g.fill(); g.globalAlpha = hot * .75; g.fillStyle = '#fffbd0'; path(-1); g.fill(); g.globalAlpha = 1; } }
    }
    // Попали ли пальцем в корабль: вытянутый корпус, лежит с наклоном
    wrecked(x, y, grow) { const { x: X, y: Y } = TOWN.WRECK, { lean, k, up } = CrashArt.AT, dx = (x - X) / k, dy = (y - Y + up) / k, a = dx * Math.cos(lean) + dy * Math.sin(lean), b = dy * Math.cos(lean) - dx * Math.sin(lean); return Math.abs(a) < 340 + grow && Math.abs(b) < 128 + grow; }
    // Стройка: площадка, каркас, крыша
    works(s) {
      const g = this.g, b = TOWN.build(s.b), p = PLOTS[s.plot], y = p.y + BASE, st = CFG.STAGES, q = s.stage >= 3 ? 1 : clamp((s.p - st[s.stage].from) / ((st[s.stage + 1]?.from ?? 1) - st[s.stage].from), 0, 1), sw = soft.matches ? 0 : Math.sin(this.time * 1.7), src = PIC['h' + b.id], wood = wooden(b.id);
      const part = (im, from, to, dy = 0) => { if (to > from) g.drawImage(im, 0, from * src.height, src.width, (to - from) * src.height, p.x - b.w / 2, y - b.h + from * b.h + dy, b.w, (to - from) * b.h); };
      g.fillStyle = '#a08455'; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.ellipse(p.x, p.y + 6, 124, 60, 0, 0, TAU); g.fill(); g.fillStyle = '#c2a56d'; g.beginPath(); g.ellipse(p.x, p.y + 4, 112, 51, 0, 0, TAU); g.fill();
      const poles = [[-116, 8], [-66, -36], [66, -36], [116, 8], [70, 48], [-70, 48]], n = s.stage ? 6 : Math.ceil(q * 5 + 1); // колышки и бечёвка
      g.strokeStyle = '#fffaf0'; g.lineWidth = 4; g.setLineDash([9, 7]); g.beginPath(); for (let i = 0; i < n; i++) g[i ? 'lineTo' : 'moveTo'](p.x + poles[i][0], p.y + poles[i][1] - 18); if (n === 6) g.closePath(); g.stroke(); g.setLineDash([]);
      for (let i = 0; i < n; i++) { const [a, c] = poles[i]; g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(p.x + a, p.y + c); g.lineTo(p.x + a, p.y + c - 24); g.stroke(); g.strokeStyle = i % 2 ? '#ff7fb0' : '#ffd15c'; g.lineWidth = 5; g.stroke(); }
      if (s.stage === 0) { g.globalAlpha = .16; part(wood, 0, 1); g.globalAlpha = 1; g.fillStyle = '#8a6d42'; g.strokeStyle = INK; for (const [a, c, r] of [[-40, 18, 24], [44, 8, 30]]) { const k = .4 + q * .6; g.beginPath(); g.ellipse(p.x + a, p.y + c, r * k, r * .5 * k, 0, Math.PI, 0); g.quadraticCurveTo(p.x + a, p.y + c + 10, p.x + a - r * k, p.y + c); g.fill(); g.stroke(); } return; }
      const H0 = b.h, side = b.w / 2 + 6, up = s.stage === 1 ? .16 + q * .84 : 1; if (s.stage === 1) { g.globalAlpha = .16; part(wood, 0, 1 - up); g.globalAlpha = 1; part(wood, 1 - up, 1); }
      else { part(src, b.roof, 1); part(wood, 0, b.roof); const lift = -(1 - q) * 96 - 10 * (1 - q); if (q < .97) { const hx = p.x + sw * 5 * (1 - q), hy = y - H0 + lift; g.strokeStyle = INK; g.lineWidth = 15; const rod = () => { g.beginPath(); g.moveTo(p.x + side + 38, y + 4); g.quadraticCurveTo(p.x + side + 30, hy - 60, hx, hy - 74); g.stroke(); }; rod(); g.strokeStyle = '#e8a45a'; g.lineWidth = 7; rod(); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(hx, hy - 74); g.lineTo(hx, hy + 12); g.stroke(); g.save(); g.translate(hx - p.x, 0); part(src, 0, b.roof, lift); g.restore(); } else part(src, 0, b.roof); }
      // леса из карандашей
      const top = Math.min(1, up) * H0, bar = (x1, y1, x2, y2, c) => { g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = c; g.lineWidth = 5; g.stroke(); };
      for (const a of [-side, side]) bar(p.x + a, y + 4, p.x + a, y - Math.max(60, top * .92), a < 0 ? '#7ad0ff' : '#ff9ec4'); for (const z of [.42, .78]) if (top > z * H0) bar(p.x - side - 8, p.y + 24 - z * H0, p.x + side + 8, p.y + 24 - z * H0, '#ffd15c');
    }
    pile(s) { const p = PLOTS[s.plot], q = PROP.boards; this.pic('boards', p.x + Folk.PILE[0] - 52, p.y + Folk.PILE[1] - 38, q.w, q.h); }
    fire() {
      const g = this.g, t = soft.matches ? 0 : this.time, { x, y } = FIRE; g.globalAlpha = .26 + Math.sin(t * 7) * .04; g.fillStyle = '#ffd23f'; g.beginPath(); g.ellipse(x, y, 104, 56, 0, 0, TAU); g.fill(); g.globalAlpha = 1; this.pic('logs', x - 50, y - 22, 100, 44);
      const flame = (w, h, c, o) => { const a = Math.sin(t * 9 + o) * w * .16; g.fillStyle = c; g.beginPath(); g.moveTo(x - w, y - 10); g.bezierCurveTo(x - w * 1.3, y - h * .5, x - w * .2 + a, y - h * .6, x + a, y - h - Math.sin(t * 11 + o) * 6); g.bezierCurveTo(x + w * .3 + a, y - h * .55, x + w * 1.3, y - h * .5, x + w, y - 10); g.quadraticCurveTo(x, y + 8, x - w, y - 10); g.fill(); };
      g.strokeStyle = INK; g.lineWidth = 6; flame(27, 74, '#ff6a2a', 0); g.stroke(); flame(19, 52, '#ffae22', 1); flame(10, 30, '#fff3a8', 2); for (let i = 0; i < 4 && t; i++) { const q = (t * .6 + i / 4) % 1; g.globalAlpha = 1 - q; g.fillStyle = '#ffc531'; g.beginPath(); g.arc(x + Math.sin(i * 9 + q * 5) * 22, y - 50 - q * 80, 3.4, 0, TAU); g.fill(); } g.globalAlpha = 1;
    }
    // Холодильник. cool: { done: [да, нет, нет], ready }. Записка висит на каждое задание, выполненная с галочкой
    fridge() {
      const g = this.g, { x, y } = FRIDGE, { done, ready } = this.cool, t = soft.matches ? 0 : this.time, shake = ready && t % 3 < .5 ? Math.sin(t * 38) * .035 : 0; g.fillStyle = '#33253f38'; g.beginPath(); g.ellipse(x + 8, y + 3, 52, 18, 0, 0, TAU); g.fill(); g.save(); g.translate(x, y + 6); g.rotate(shake); this.pic('fridge', -48, -136, 96, 136);
      [[-7, -76, -.09], [21, -71, .1], [6, -42, .04]].forEach(([a, b, r], i) => { g.save(); g.translate(a, b); g.rotate(r + (soft.matches ? 0 : Math.sin(t * 1.4 + i * 2) * .03)); g.fillStyle = done[i] ? '#c9f2b8' : '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 2.6; g.beginPath(); g.rect(-11, -4, 22, 25); g.fill(); g.stroke(); g.beginPath(); if (done[i]) { g.lineWidth = 4; g.moveTo(-6, 9); g.lineTo(-1, 15); g.lineTo(7, 4); } else { g.moveTo(-6, 6); g.lineTo(6, 6); g.moveTo(-6, 12); g.lineTo(3, 12); } g.stroke(); g.lineWidth = 2; g.fillStyle = ['#e8472b', '#2fb2ff', '#ffc531'][i]; g.beginPath(); g.arc(0, -4, 4.4, 0, TAU); g.fill(); g.stroke(); g.restore(); }); g.restore();
      if (ready) { const r = Math.max(19, 14 / this.cam.z), cy = y - 142 - r + Math.sin(t * 4) * 5; g.fillStyle = '#ffc531'; g.strokeStyle = INK; g.lineWidth = r * .16; g.beginPath(); g.arc(x, cy, r, 0, TAU); g.fill(); g.stroke(); g.lineWidth = r * .24; g.beginPath(); g.moveTo(x, cy - r * .5); g.lineTo(x, cy + r * .1); g.moveTo(x, cy + r * .47); g.lineTo(x, cy + r * .5); g.stroke(); }
      if (this.box1 != null) { const q = this.box1, k = q < .3 ? q / .3 : q > 6.6 ? (7 - q) / .4 : 1 + (q < .8 && !soft.matches ? Math.sin((q - .3) * 18) * .1 : 0); this.pic(q < .35 ? 'chest0' : 'chest1', x + 82 - 56 * k, y + 26 - 94 * k, 112 * k, 94 * k); }
    }
    mon(a) {
      const g = this.g, [c, e, y, f] = a.k, hero = !!a.hero, k = hero ? 1.12 : .8, walk = a.moving, s = walk ? Math.sin(a.step) : 0, idle = soft.matches ? 0 : Math.sin(this.time * 2.2 + a.seed * 9), jump = a.hop > 0 && !soft.matches ? Math.abs(Math.sin(a.hop * 5.2)) * 26 : 0, work = (a.st === 'work' || a.st === 'yard') && !walk, job = work ? a.job : '', nap = job === 'nap', beat = soft.matches ? 0 : a.t * 6 + a.seed * 6, wave = work ? Math.sin(beat) : 0;
      let alpha = 1; if (a.st === 'walk' && a.then === 'in' && a.pts.length === 1) alpha = clamp(Math.hypot(a.x - a.pts[0][0], a.y - a.pts[0][1]) / 14, 0, 1); const hit = ['nail', 'climb', 'dig'].includes(job) ? Math.max(0, wave) : 0, stamp = job === 'clay' ? Math.abs(wave) * 9 : job === 'climb' ? Math.max(0, -wave) * 7 : 0;
      g.save(); g.globalAlpha = alpha; g.translate(a.x, a.y - a.z - jump - stamp); if (nap) { g.translate(4, -20); g.rotate(-1.42); g.translate(0, 28); } g.scale(a.dir * k, k);
      if (a.st === 'work' && a.job === 'cart') this.pic(a.load ? 'cart1' : 'cart0', -100, -54 + (walk ? Math.abs(s) * 2 : 0), 84, 58); // тележка едет следом
      if (job === 'climb') this.pic('ladder', -20, -78 + stamp / k, 40, 96); if (job === 'shine') { g.globalAlpha = .34 + wave * .06; g.fillStyle = '#fff07a'; g.beginPath(); g.arc(36, -62, 46, 0, TAU); g.fill(); g.globalAlpha = alpha; }
      // ноги отдельно: одна вверх, другая вниз
      const foot = (i, up) => this.pic('f' + c + f + i, (i ? -8 : -32), -20 - up, 30, 22), roll = f === '2'; foot(0, roll ? 0 : Math.max(0, s) * 9); foot(1, roll ? 0 : Math.max(0, -s) * 9);
      g.rotate(s * (roll ? .03 : .075) + hit * .16 + (job === 'paint' ? wave * .2 : job === 'hold' ? .13 + wave * .015 : job === 'saw' ? wave * .05 : a.st === 'train' && !soft.matches ? .1 + Math.sin(this.time * 17) * .09 : 0)); const q = nap ? 1 + idle * .03 : 1 + idle * .012 + (walk ? Math.abs(s) * .03 : 0); g.scale(2 - q, q); this.pic('m' + c + e + y, -36, -89 - (walk && !roll ? Math.abs(s) * 4 : 0), 72, 92); if (hero && this.bumps) CrashArt.knobs(g, +e, this.bumps); if (nap) { const R = [12, 8.5, 6.3][y]; g.lineWidth = 2; g.strokeStyle = INK; [[0], [-9, 9], [-13.5, 0, 13.5]][y].forEach((x, i) => { const cy = (y === '2' && i === 1 ? 33 : 37) - 75; g.fillStyle = MON_C[c][1]; g.beginPath(); g.arc(x, cy, R + .4, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x - R * .8, cy + 1); g.quadraticCurveTo(x, cy + R * .7, x + R * .8, cy + 1); g.stroke(); }); } g.scale(1 / (2 - q), 1 / q);
      if (job && !nap) a.st === 'yard' ? YardArt.tool(this, a, job, beat, wave) : this.tool(a, job, hit, wave, stamp / k); if (a.job && a.then === 'yard') YardArt.hat(g, a.job);
      if (job === 'nail' || job === 'climb') { g.save(); g.translate(30, -34); g.rotate(-1.1 + hit * 1.7); this.pic('hammer', -10, -38, 36, 40); g.restore(); if (hit > .98 && job === 'nail' && Math.random() < .2) this.dust(a.x + a.dir * 34, a.y - 16); }
      if (a.st === 'work' && a.job === 'plank' && a.load) this.pic('plank', -46, -84 - Math.abs(s) * 4, 92, 16); if (a.st === 'work' && a.job === 'help' && a.load) this.pic('nails', 14, -38 + s * 3, 34, 36); if (a.fresh > 0 && a.st === 'walk') this.pic('suitcase', 18, -32 + s * 3, 30, 26); g.restore();
      if (nap && !a.say) { g.fillStyle = INK; for (let i = 0; i < 2; i++) { const z = (this.time * .5 + i / 2) % 1; g.globalAlpha = Math.sin(z * Math.PI); g.font = `700 ${16 + z * 12}px ${FONT}`; g.fillText('z', a.x + 12 + z * 16, a.y - 70 - z * 36); } g.globalAlpha = 1; }
    }

    // Чем занят на стройке: инструмент по роли. Начало координат у ног, смотрит вправо
    tool(a, job, hit, wave, lift) {
      const g = this.g; if (job === 'dig') { g.save(); g.translate(28, -30); g.rotate(-.75 + hit * 1); this.pic('shovel', -13, -22, 26, 60); g.restore(); if (hit > .98 && Math.random() < .3) this.dust(a.x + a.dir * 30, a.y - 6); }
      if (job === 'plan') { g.save(); g.translate(32, -26); g.rotate(-.12 + wave * .05); this.pic('plan', -28, -24, 62, 47); g.restore(); }
      if (job === 'clay') this.pic('tub', -38, -22 + lift, 76, 38);
      if (job === 'saw') { this.pic('horse', 6, -34, 80, 40); this.pic('saw', 16 + wave * 11, -48, 60, 25); }
      if (job === 'hold') { g.save(); g.translate(30, 2); g.rotate(.2); this.pic('pole', -12, -114, 24, 118); g.restore(); }
      if (job === 'paint') { g.fillStyle = '#ff5a5f'; g.strokeStyle = INK; g.lineWidth = 2.6; for (const x of [-18, 18]) { g.beginPath(); g.ellipse(x, -85, 9, 8, 0, 0, TAU); g.fill(); g.stroke(); } this.pic('bucket', 24, -38, 36, 38); } // краска на кончиках ушей
      if (job === 'level') { g.save(); g.translate(4, -37); g.rotate(-.12 + wave * .1); this.pic('tube', 0, -12, 56, 24); g.restore(); }
      if (job === 'shine') this.pic('lantern', 20, -90, 34, 47);
    }
    // Имя героя: под ногами, над головой или сбоку, где не закрывает ничьё лицо. Место держится, пока не станет явно хуже
    nameTag(a) {
      const g = this.g, z = this.cam.z, text = TOWN_NAMES[a.hero], h = 25; g.font = `500 14px ${FONT}`; const w = g.measureText(text).width + 18, x = this.sx(a.x), y = this.sy(a.y - a.z), side = 34 * z + w / 2;
      const spots = [[0, 13 * z + 9], [0, -102 * z - 10], [side, -6 * z], [-side, -6 * z], [side, -80 * z], [-side, -80 * z], [w / 2, 13 * z + 9], [-w / 2, 13 * z + 9], [w / 2, -102 * z - 10], [-w / 2, -102 * z - 10], [0, 13 * z + 36], [0, -102 * z - 37]], face = o => { const k = o.hero ? 1.12 : .8; return { l: this.sx(o.x) - 27 * k * z, w: 54 * k * z, t: this.sy(o.y - o.z) - 62 * k * z, h: 56 * k * z }; };
      const near = this.life.list.filter(o => o.st !== 'in' && Math.abs(o.x - a.x) * z < 170 && Math.abs(o.y - a.y) * z < 220).map(face), hide = (r, q) => Math.max(0, Math.min(r.l + r.w, q.l + q.w) - Math.max(r.l, q.l)) * Math.max(0, Math.min(r.t + r.h, q.t + q.h) - Math.max(r.t, q.t));
      const cost = ([dx, dy], i) => { const r = { l: x + dx - w / 2, t: y + dy - h / 2, w, h }; return near.reduce((n, q) => n + hide(r, q), 0) + this.tags.reduce((n, q) => n + hide(r, q) * 3, 0) + (i === 1 && a.say ? 4000 : 0) + i * 14 - (a.tagAt === i ? 70 : 0); };
      const all = spots.map(cost), best = all.indexOf(Math.min(...all)), was = a.tagXY, to = spots[best], q = !was || soft.matches ? 1 : .22; a.tagAt = best; a.tagXY = was ? [was[0] + (to[0] - was[0]) * q, was[1] + (to[1] - was[1]) * q] : [...to]; this.pill(text, x + a.tagXY[0], y + a.tagXY[1], { px: 14 });
    }

    // ---- поверх карты, размер не зависит от приближения ----
    pill(text, x, y, o = {}) { const g = this.g, px = o.px || 14, h = px + 11; g.font = `500 ${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(text).width + 18; if (x + w / 2 < 0 || x - w / 2 > this.w) return; const r = { l: x - w / 2, t: y - h / 2, w, h }; this.tags.push(r); g.fillStyle = o.bg || '#fff7e8'; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill(); g.stroke(); g.fillStyle = INK; g.fillText(text, x, y + 1); }
    // Строки облачка ровные: строк столько же, сколько вышло бы при полной ширине, но одинокого слова внизу нет
    lines(text) {
      const g = this.g; g.font = `400 15px ${FONT}`; const cut = room => { const out = ['']; for (const w of text.split(' ')) { const t = out.at(-1) ? out.at(-1) + ' ' + w : w; if (g.measureText(t).width > room && out.at(-1)) out.push(w); else out[out.length - 1] = t; } return out; };
      let best = cut(168); const n = best.length; if (n > 1) for (let room = 158; room > 60; room -= 10) { const q = cut(room); if (q.length > n) break; best = q; } return best;
    }
    box(a, text) { const g = this.g, L = a.say?.text === text && a.say.lines || this.lines(text); if (a.say?.text === text) a.say.lines = L; g.font = `400 15px ${FONT}`; const w = (a.say?.w && a.say.text === text) ? a.say.w : Math.max(...L.map(t => g.measureText(t).width)) + 24; if (a.say?.text === text) a.say.w = w; const h = L.length * 19 + 14, x = this.sx(a.x), y = this.sy(a.y - a.z - (a.tall ? a.tall + 8 : a.hero ? 112 : 82)) - 6; return { L, w, h, x, y, l: clamp(x - w / 2, 6, Math.max(6, this.w - w - 6)), t: y - h - 6 }; }
    fits(a, text) { if (!this.w || !this.ground) return false; const b = this.box(a, text), s = this.safe(); if (b.x < 20 || b.x > this.w - 20 || b.t < s.top + 4 || b.y > this.h - s.bottom - 20) return false; if ((this.tags || []).some(q => b.l < q.l + q.w + 4 && q.l < b.l + b.w + 4 && b.t < q.t + q.h + 4 && q.t < b.t + b.h + 14)) return false; if (!this.aside(b)) return false; return !this.life.talking().some(o => { if (o === a) return false; const q = this.box(o, o.say.text); return b.l < q.l + q.w + 8 && q.l < b.l + b.w + 8 && b.t < q.t + q.h + 14 && q.t < b.t + b.h + 14; }); }
    // Кнопки поверх карты (находки, шишки, «?», ополчение): облачко сдвигается вбок, хвостик остаётся при нём. Не влезло: false
    aside(b) {
      for (const q of this.on.nooks?.() || []) { if (!(b.l < q.l + q.w + 6 && q.l < b.l + b.w + 6 && b.t < q.t + q.h + 4 && q.t < b.t + b.h + 12)) continue;
        const l = q.l > this.w / 2 ? q.l - 8 - b.w : q.l + q.w + 8; if (l < 6 || l + b.w > this.w - 6 || b.x < l - 24 || b.x > l + b.w + 24) return false; b.l = l; b.x = clamp(b.x, l + 14, l + b.w - 14); } return true;
    }
    // Крик на карте. Своё место он держит, а таймеры, «Готово!» и кнопки обходит сверху или снизу, плавно
    yell() {
      const c = this.cheer, S = this.safe(), t = c.t, k = t < .35 ? t / .35 : t > 3 ? (3.4 - t) / .4 : 1, size = Math.min(76, this.w * .12), W = Math.min(this.w * .86, c.text.length * size * 1.05), x = W + 20 > this.w ? this.w / 2 : clamp(this.sx(c.x), W / 2 + 10, this.w - W / 2 - 10) /* у края крик не обрезается */, ok = y => clamp(y, S.top + size, this.h - S.bottom - size), y = ok(this.sy(c.y) - 30);
      const walls = [...this.marks.list.map(q => ({ l: q.l, t: q.t, w: q.w, h: q.h })), ...this.on.nooks?.() || []].filter(q => q.l < x + W / 2 && x - W / 2 < q.l + q.w), free = y => !walls.some(q => q.t < y + size * .72 && y - size * .72 < q.t + q.h), to = free(y) ? y : [y, ...walls.flatMap(q => [ok(q.t - size * .8), ok(q.t + q.h + size * .8)])].filter((v, i) => i && free(v)).sort((a, b) => Math.abs(a - y) - Math.abs(b - y))[0] ?? y;
      const d = to - y; c.dy = c.dy == null || soft.matches ? d : c.dy + (d - c.dy) * .2; if (k > .05) FurText.shout(this.g, c.text, x, y + c.dy, size * k, this.w * .86 * k);
    }
    over() {
      const { g, dpr } = this, S = this.safe(); this.tags = []; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const own = this.tags.length; if (this.mine || this.place || Crash.on) this.marks.list = []; /* в сцене таймеров нет: они закрывали лица */ else this.marks.lay();
      for (const a of this.life.list) if (a.hero && a.st !== 'in' && a === this.poked && a.say && !HaulView.took(this, a.k)) this.nameTag(a); // подписи не висят над всеми: имя видно у того, кого нажали
      const shown = this.tags.slice(own, own + this.marks.list.length); for (const a of (this.place ? [] : [...this.life.talking().filter(a => !HaulView.took(this, a.k)), ...HaulView.talk(this), ...PalsView.talk(this), ...IslesView.talk(this)]).sort((p, q) => (q === this.poked) - (p === this.poked) || q.say.t - p.say.t)) { // облачка: новое не закрывает старое
        if (a.st === 'in') continue; const b = this.box(a, a.say.text); if (shown.some(q => b.l < q.l + q.w + 4 && q.l < b.l + b.w + 4 && b.t < q.t + q.h + 8 && q.t < b.t + b.h + 8)) continue; if (b.x < -20 || b.x > this.w + 20) continue; if (a.roof) b.t = Math.max(b.t, S.top + 4); if (!this.aside(b) && a !== this.poked && !a.roof) continue; if (a === this.poked) { const d = Math.max(0, S.top + 4 - b.t); b.t += d; } shown.push(b);
        const x = clamp(b.x, b.l + 18, b.l + b.w - 18), y = b.t + b.h; g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.roundRect(b.l, b.t, b.w, b.h, 15); g.stroke(); g.fill(); g.beginPath(); g.moveTo(x - 8, y - 1); g.lineTo(b.x, y + 10); g.lineTo(x + 8, y - 1); g.stroke(); g.beginPath(); g.moveTo(x - 7, y - 2.5); g.lineTo(b.x, y + 8); g.lineTo(x + 7, y - 2.5); g.fill();
        g.fillStyle = INK; g.font = `400 15px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; b.L.forEach((t, i) => g.fillText(t, b.l + b.w / 2, b.t + 17 + i * 19)); }
      this.shown = shown; this.marks.draw(); if (this.cheer) this.yell();
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    }

    // ---- пальцы, мышь, клавиши ----
    hit(sx, sy) {
      if (this.place) { const id = PalsView.hit(this, (sx - this.w / 2) / this.cam.z + this.cam.x, (sy - this.h / 2) / this.cam.z + this.cam.y); return id == null ? ['empty'] : ['spot', id]; } const m = this.marks.hit(sx, sy); if (m) return m;
      const c = this.cam, x = c.x + (sx - this.w / 2) / c.z, y = c.y + (sy - this.h / 2) / c.z, near = 23 / c.z, r = Math.max(30, near); for (const id of this.can || []) { const p = PLOTS[id]; if (Math.hypot(x - p.x, y - (p.y - 26 - r * .4)) < r + 3) return ['plot', id]; }
      const over = o => { const b = TOWN.build(o.b), p = PLOTS[o.plot]; return Math.abs(x - p.x) < b.w * .46 && y < p.y + BASE + 6 && y > p.y + BASE - b.h; };
      if (TillView.hit(this, x, y, near)) return ['till'];
      const tug = HaulView.hit(this, x, y, near); if (tug) return tug; const folk = grow => this.life.list.filter(a => a.st !== 'in' && !HaulView.took(this, a.k)).map(a => { const h = a.hero ? 100 : 72; return { a, d: Math.hypot((x - a.x) / (Math.max(h * .42, grow)), (y - (a.y - a.z - h / 2)) / Math.max(h * .55, grow)) }; }).filter(o => o.d < 1).sort((p, q) => q.a.y - p.a.y || p.d - q.d)[0]?.a;
      const a = folk(near), mob = MobView.hit(this, x, y, near); if (mob && !(a && a.y >= mob.y)) return ['mob', mob]; const sl = SlickView.hit(this, x, y, near); if (sl && !(a && a.y >= sl.y)) return ['slick', sl]; const big = BeastView.hit(this, x, y, near) && this.life.beast; if (a && !(big && a.y < big.y - 4)) return ['folk', a]; if (big && !(this.site && PLOTS[this.site.plot].y > big.y && over(this.site)) && !this.built.some(b => PLOTS[b.plot].y > big.y && over(b))) return ['beast', big];
      if (this.post && Math.abs(x - FRIDGE.x + 96) < Math.max(56, near) && y < FRIDGE.y + 30 && y > FRIDGE.y - 92) return ['post']; const tie = !this.mine && PalsView.ropeAt(this, x, y, near); if (tie) return ['rope', tie];
      if (this.cool && Math.abs(x - FRIDGE.x) < Math.max(46, near) && y < FRIDGE.y + 10 && y > FRIDGE.y - 134 - (this.cool.ready ? 44 : 0)) return ['fridge'];
      if (BeastView.camp(this, x, y)) return ['camp'];
      if (this.site && (over(this.site) || Math.hypot(x - PLOTS[this.site.plot].x, (y - PLOTS[this.site.plot].y) * 2) < 125)) return ['site']; if (this.site2 && (over(this.site2) || Math.hypot(x - PLOTS[this.site2.plot].x, (y - PLOTS[this.site2.plot].y) * 2) < 125)) return ['site2', this.site2]; const h = [...this.built].sort((p, q) => PLOTS[q.plot].y - PLOTS[p.plot].y).find(over); if (h) return ['house', h];
      for (const id of this.can || []) { const p = PLOTS[id]; if (Math.hypot((x - p.x) / 118, (y - p.y) / 60) < 1) return ['plot', id]; } if (this.ship && this.wrecked(x, y, 0)) return ['ship']; if (this.boat != null && Math.abs(x - TOWN.BOATS[this.boat].x) < 105 && y < TOWN.BOATS[this.boat].y + 24 && y > TOWN.BOATS[this.boat].y - 175) return ['boat']; return IslesView.hit(this, x, y) || ['empty'];
    }
    input() {
      const cv = this.cv, P = new Map(); let moved = 0, last = 0, pinch = 0; const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      cv.addEventListener('pointerdown', e => { if (e.button) return; try { cv.setPointerCapture(e.pointerId); } catch (_) {} P.set(e.pointerId, at(e)); this.vel = this.trip = this.chase = null; this.grab(); if (P.size === 1) moved = 0; else { moved = 99; const [a, b] = [...P.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } last = performance.now(); this.v = [0, 0]; });
      cv.addEventListener('pointermove', e => { const old = P.get(e.pointerId); if (old) this.wake(); if (!old) { if (e.pointerType === 'mouse') cv.style.cursor = this.hit(...at(e))[0] === 'empty' ? 'grab' : 'pointer'; return; } const p = at(e), n = P.size, dx = (p[0] - old[0]) / n, dy = (p[1] - old[1]) / n; P.set(e.pointerId, p); moved += Math.hypot(dx, dy); if (moved < 6) { P.set(e.pointerId, old); moved = Math.hypot(p[0] - old[0], p[1] - old[1]); if (moved < 6) return; P.set(e.pointerId, p); }
        this.user = true; this.cam.x -= dx / this.cam.z; this.cam.y -= dy / this.cam.z; if (n === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch > 10) this.zoom(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; }
        const now = performance.now(), dt = Math.max(1, now - last) / 1000; last = now; this.v = [this.v[0] * .6 + dx / dt * .4, this.v[1] * .6 + dy / dt * .4]; cv.style.cursor = 'grabbing'; this.hold(); });
      const up = e => { const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); if (P.size) { pinch = 0; return; } if (e.type === 'pointerup' && moved < 6) { const [t, o] = this.hit(...at(e)); this.on[t]?.(o); } else if (performance.now() - last < 60 && !soft.matches) { const v = Math.hypot(...this.v), k = Math.min(1, 1800 / (v || 1)); this.vel = { x: this.v[0] * k, y: this.v[1] * k }; } cv.style.cursor = ''; };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      cv.addEventListener('wheel', e => { e.preventDefault(); this.wake(); this.zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -200, 200) * (e.ctrlKey ? .01 : .0016)), ...at(e)); }, { passive: false });
      cv.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { this.user = true; this.trip = null; this.grab(); this.cam.x += d[0] * 90; this.cam.y += d[1] * 90; this.hold(); } else if (e.key === '+' || e.key === '=') this.zoom(1.25); else if (e.key === '-') this.zoom(.8); else return; e.preventDefault(); });
    }
  }
  return { View, load, PIC };
})();
const TOWN_NAMES = Object.fromEntries(World.HEROES.map(h => [h.id, h.name]));
