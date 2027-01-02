// Огоньки на экране. Правила в lights.js, здесь только вид.
// glimmer(view): у кромки тумана светят те, кого ещё искать. hit(view, x, y): нажали на них.
// open(o): остров с высоты, вокруг туман и огоньки. Игрок выбирает, за кем лететь. o: { list: Lights.fill(s), aim, first, skin, calm, go(id), shut() }. scenes(): куда зовёт палец (teach.js).
// Ferry: диван вернулся. Летит над морем к берегу, спасённые спрыгивают по одному. Кого он везёт, город до посадки не рисует: has(k).
const LightsView = (() => {
  const TAU = Math.PI * 2, $ = q => S?.el.querySelector(q), clamp = (v, a, b) => Math.max(a, Math.min(b, v)); let S = null;
  // ---- огоньки у кромки тумана. Место своё, на карте, но из виду не пропадают: уехали от костра, огонёк прижмётся к краю экрана ----
  const WAYS = [-1.36, -.62, -2.2];
  function spots(v) {
    const n = Math.min(3, v.lights || 0), S = v.safe(), out = [], top = S.top + (v.h < 480 ? 26 : 44), low = Math.max(top + 10, Math.min(v.h * .55, v.h - S.bottom - 60));
    for (let i = 0; i < n; i++) { const [x, y] = FogView.edge(v, WAYS[i]), k = 1 - i * .12; let X = clamp(v.sx(x), 44, v.w - 44), Y = X !== v.sx(x) ? top : clamp(v.sy(y) - 8, top, low); for (const [a, b] of out) if (Math.hypot(a - X, b - Y) < 58) X = a + 62 < v.w - 30 ? a + 62 : a - 62; out.push([X, Y, k, Math.hypot(X - v.sx(x), Y - v.sy(y) + 8) < 30]); /* последнее: стоит на своём месте, в тумане */ } return out;
  }
  function glimmer(v, still) {
    if (!v.lights || v.mine || v.place) return; const g = v.g, t = still ? 1 : v.time;
    const B = v.life.beast, big = B && B.st !== 'none' ? [v.sx(B.x), v.sy(B.y - 190), 230 * v.cam.z, 300 * v.cam.z] : null; /* Ужасию на живот огонёк не ставим */
    for (const [x, y, q, here] of spots(v)) { if (big && Math.abs(x - big[0]) < big[2] && Math.abs(y - big[1]) < big[3]) continue; const k = here ? q : q * .74; const b = .6 + .4 * Math.sin(t * 2.4 + x * .01 + k * 9), r = (10 + b * 2) * k, up = 118 * k, c = g.createLinearGradient(0, y - up, 0, y); if (here) { g.globalAlpha = .95; FogView.puff(g, x, y + 15, 128 * k); g.globalAlpha = 1; } c.addColorStop(0, 'rgba(120,216,255,0)'); c.addColorStop(1, 'rgba(120,216,255,.75)'); g.fillStyle = c; g.beginPath(); g.moveTo(x - r * 1.5, y - up); g.lineTo(x + r * 1.5, y - up); g.lineTo(x + r * .6, y); g.lineTo(x - r * .6, y); g.fill(); g.fillStyle = Space.rad(g, x, y, r * 3.6, 'rgba(255,255,255,1)', `rgba(80,200,255,${.65 + b * .3})`, 'rgba(110,216,255,0)'); g.fillRect(x - r * 3.6, y - r * 3.6, r * 7.2, r * 7.2); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * .8, 0, TAU); g.fill(); }
  }
  const hit = (v, x, y) => !v.mine && !v.place && spots(v).some(([a, b]) => Math.hypot(a - x, b - y) < 30);

  // ---- выбор: остров с высоты ----
  const PLACE = { 1: [[.5, .36]], 2: [[.27, .5], [.72, .25]], 3: [[.22, .53], [.79, .42], [.45, .2]] }; // ближний внизу, дальний у горизонта
  const geo = () => { const w = S.el.clientWidth, h = S.el.clientHeight, wide = w > h && h < 620; return { w, h, wide, top: wide ? 10 : 78, aw: wide ? w - 330 : w, ah: wide ? h : h - S.pad }; };
  const put = (i, n) => { const q = geo(), [x, y] = PLACE[n][i]; return [q.wide ? 60 + (q.aw - 60) * x : q.aw * x, q.wide ? q.ah * (.16 + y * .9) : q.top + (q.ah - q.top) * (.06 + y * 1.05), clamp(q.ah * .17, 56, 104) * (1.08 - (.55 - y) * .5)]; };
  function paint(t) {
    const pad = S.pick === null ? 110 : 250; if (S.pad !== pad) { S.pad = S.o.calm || Math.abs(S.pad - pad) < 1 ? pad : S.pad + (pad - S.pad) * .16; lay(); } /* карточка выехала: остров уступает ей место */ const { w, h, wide, aw, ah } = geo(), g = S.g, d = Math.min(2, devicePixelRatio || 1); if (S.cv.width !== Math.round(w * d) || S.cv.height !== Math.round(h * d)) { S.cv.width = Math.round(w * d); S.cv.height = Math.round(h * d); lay(); } g.setTransform(d, 0, 0, d, 0, 0);
    const hy = h * (wide ? .2 : .17); const sky = g.createLinearGradient(0, 0, 0, h); for (const [p, c] of [[0, '#4a3596'], [hy / h * .6, '#c86ab4'], [hy / h, '#ffc9a8'], [hy / h + .09, '#b9cdea'], [.5, '#5b93c6'], [.78, '#2c5c98'], [1, '#244d86']]) sky.addColorStop(p, c); g.fillStyle = sky; g.fillRect(0, 0, w, h); // край моря тонет в дымке
    const far = S.far, iw = Math.min(aw * 1.02, ah * 1.15), k = iw / far.canvas.width, ix = aw / 2 - iw / 2 + (wide ? 20 : 0), iy = ah * (wide ? .98 : 1.03) - far.canvas.height * k; g.drawImage(far.canvas, ix, iy, iw, far.canvas.height * k);
    const still = S.o.calm, home = S.home = [ix + iw * .52, iy + far.canvas.height * k * .62], cw = Math.max(w, h) * .5;
    for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + .2, rx = aw * .6, ry = ah * .42, x = aw / 2 + Math.cos(a) * rx + (still ? 0 : Math.sin(t * .12 + i) * 16), y = ah * .56 + Math.sin(a) * ry * (Math.sin(a) > 0 ? 1.45 : 1), z = cw * (.55 + Land.rnd(i) * .3);  g.globalAlpha = .62; g.drawImage(Land.cloud(3), x - z / 2, y - z * .29, z, z * .577); } g.globalAlpha = 1;
    S.o.list.forEach((l, i) => { const [x, y, z] = S.at[i], on = S.pick === l.id, b = still ? .7 : .6 + .4 * Math.sin(t * 2.2 + i * 2), c = g.createLinearGradient(0, y - z * 2.6, 0, y); c.addColorStop(0, 'rgba(190,244,255,0)'); c.addColorStop(1, `rgba(220,251,255,${.5 + b * .25})`); g.fillStyle = c; g.beginPath(); g.moveTo(x - z * .62, y - z * 2.6); g.lineTo(x + z * .62, y - z * 2.6); g.lineTo(x + z * .34, y); g.lineTo(x - z * .34, y); g.fill(); g.fillStyle = Space.rad(g, x, y, z * 1.5, `rgba(255,255,255,${.9 * b})`, `rgba(140,230,255,${.6 * b})`, 'rgba(140,230,255,0)'); g.fillRect(x - z * 1.5, y - z * 1.5, z * 3, z * 3);
      if (on) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; g.setLineDash([2, 13]); g.lineDashOffset = still ? 0 : -t * 26; g.beginPath(); g.moveTo(...home); g.quadraticCurveTo((home[0] + x) / 2 + (x < home[0] ? -1 : 1) * 40, Math.min(home[1], y) - 6, x, y + z * .55); g.stroke(); g.setLineDash([]); } });
    const m = clamp(iw / 760, .46, .8); g.save(); g.translate(home[0], home[1] + 6); g.scale(m, m); Hearth.sofa(g, t, { x: 0, y: 0, still }); g.restore();
  }
  function lay() { S.at = S.o.list.map((_, i) => put(i, S.o.list.length)); S.btn.forEach((b, i) => { const [x, y, z] = S.at[i]; b.style.cssText = `left:${x}px;top:${y}px;--z:${z}px`; }); }
  const jobs = k => TOWN.CFG.STAGES.flatMap((_, i) => TOWN.workOf(k, i)).slice(0, 2);
  function choose(id) {
    S.pick = id; const l = S.o.list.find(l => l.id === id), card = $('.who'); S.btn.forEach((b, i) => b.setAttribute('aria-pressed', S.o.list[i].id === id)); card.hidden = false; $('h2').hidden = true; const can = l.k.length > 1 ? l.k.map(k => jobs(k)[0]) : jobs(l.k[0]);
    card.innerHTML = `<div class="faces"></div><div><b>${l.k.length > 1 ? 'Двое в одной камере' : 'Спит и ждёт нас'}</b><p class="can">${can.map(w => `<span><img src="${svgURL(PROP[w.pic].svg)}" alt="">${w.one}</span>`).join('')}</p></div><button type="button" class="fly"><span>Летим!</span><small>${l.left} м</small></button>`; for (const k of l.k) card.querySelector('.faces').append(glass(k, 132, .5)); card.querySelector('.fly').onclick = () => { if (S.gone) return; S.gone = true; S.o.go(id); };
  }
  const glass = (k, px, frost) => { const c = document.createElement('canvas'); c.width = c.height = px; Frost.glass(c.getContext('2d'), People.of(k), px, { frost, seed: +k }); return c; };
  function open(o) {
    shut(true); const el = document.createElement('section'); el.id = 'lights'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Огоньки в тумане');
    const list = [...o.list].sort((a, b) => a.left - b.left).slice(0, 3); el.innerHTML = `<canvas class="sky" aria-hidden="true"></canvas><button type="button" class="out" aria-label="Назад в город"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4L7 12L15 20"/></svg></button><h2>${o.first ? 'Там кто-то живой' : 'Кого спасаем?'}</h2><div class="who" role="status" hidden></div>`; document.body.append(el);
    const cv = el.querySelector('.sky'); S = { el, cv, g: cv.getContext('2d'), o: { ...o, list }, pick: null, pad: 110, raf: 0, far: o.far || Ground.aerial(o.skin), at: [], btn: list.map((l, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'lamp'; b.setAttribute('aria-label', `Огонёк: ${l.k.length > 1 ? 'двое' : 'один человек'}, ${l.left} метров`); b.append(...l.k.map(k => glass(k, 160, .9))); b.insertAdjacentHTML('beforeend', `<b>${l.left} м</b>`); if (l.who && o.who) { b.classList.add('sos'); b.setAttribute('aria-label', `${o.who[l.who]}, ${l.left} метров`); b.insertAdjacentHTML('afterbegin', `<em>${o.who[l.who]}</em>`); } b.onclick = () => { S.o.pick?.(l.id); choose(l.id); }; el.append(b); return b; }) };
    const me = S, t0 = performance.now(); (function frame() { if (S !== me) return; paint((performance.now() - t0) / 1000); me.raf = requestAnimationFrame(frame); })(); el.querySelector('.out').onclick = () => shut(); el.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } });
    if (list.some(l => l.id === o.aim)) choose(o.aim); S.btn[0].focus({ preventScroll: true }); return true;
  }
  function shut(quiet) { if (!S) return; const s = S; S = null; cancelAnimationFrame(s.raf); s.el.remove(); s.far.canvas.width = 0; if (!quiet) s.o.shut?.(); }
  const scenes = () => !S ? [] : S.pick === null ? [{ key: 'lights.pick', beats: [{ tap: 'it' }], at: () => S?.el.querySelector('.sos') || S?.btn[0], wait: .5 }] : [{ key: 'lights.fly', beats: [{ tap: 'it' }], at: () => $('.fly'), wait: .7 }];

  // ---- диван вернулся ----
  const Ferry = (() => {
    const SEC = 2.6, GAP = .55, home = TOWN.HEARTH.sofa, pics = {}, pic = k => pics[k] ||= Object.assign(new Image(), { src: monURL(World.toMon(k)) });
    // on: { off(k): спрыгнул, done() }
    const start = (v, keys, o) => { keys.forEach(pic); v.ferry = { t: 0, keys: [...keys], all: [...keys], calm: o.calm, o }; }, has = (v, k) => !!v.ferry?.keys.includes(k);
    const step = (v, dt) => { const f = v.ferry; if (!f) return; f.t += dt; const due = Math.floor((f.t - (f.calm ? .2 : SEC)) / GAP); while (f.keys.length && f.all.length - f.keys.length <= due - 1) f.o.off(f.keys.shift()); if (!f.keys.length) { v.ferry = null; f.o.done(); } };
    // Где диван сейчас: издалека сверху, к концу тормозит
    function at(f) { const q = f.calm ? 1 : clamp(f.t / SEC, 0, 1), e = 1 - (1 - q) ** 3; return [home.x + (1 - e) * 620, home.y - (1 - e) * 520 - Math.sin(Math.PI * e) * 60, 1 - (1 - e) * .45]; }
    function draw(v, t) { const f = v.ferry, g = v.g, [x, y, k] = at(f), im = f.keys.slice(0, 4); g.save(); g.translate(x, y); g.scale(k, k); im.forEach((key, i) => { const p = pic(key); if (p.naturalWidth) g.drawImage(p, (i - (im.length - 1) / 2) * 42 - 31, -158 + (i % 2) * 8, 62, 62 * p.naturalHeight / p.naturalWidth); }); Hearth.sofa(g, t, { x: 0, y: 0, still: true }); g.restore(); }
    return { start, has, step, draw, home };
  })();
  return { glimmer, hit, open, shut, scenes, Ferry, get on() { return !!S; } };
})();
