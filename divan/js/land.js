// Что видно вокруг летящего дивана: мохнатое небо, море с островами внизу, дальний лес, шерстяная поляна. Без контура: контур только у живого и у того, до чего можно долететь.
// Всё нарезано на холсты заранее (Land из hub/land.js рисует пряди), в полёте их только двигают. Земли и краски: ROOMS в config.js.
// Scene.sky(f, dt), Scene.ground(f), Scene.light(f, t): огонёк, к которому летим. Scene.warm(list): нарисовать нужные земли до старта.
const Scene = (() => {
  const TAU = Math.PI * 2, strips = {}, rnd = Land.rnd, BACK = 6.5; // BACK: на столько метров поляна уходит вглубь за полосу, где скачет диван
  const mix = (a, b, q) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - q) + parseInt(b.slice(i, i + 2), 16) * q).toString(16).padStart(2, '0')).join('');
  const sheet = (key, w, h, draw) => { if (strips[key]) return strips[key]; const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return strips[key] = c; };
  const round3 = (x, w, f) => { for (const d of [-w, 0, w]) if (x + d > -260 && x + d < w + 260) f(x + d); }; // край полосы сходится с её началом
  const pale = (pal, c, q) => pal.map(p => mix(p, c, q));
  // Дальний лес в дымке: кроны одна за другой
  const far = i => sheet('far' + i, 1200, 210, (p, w, h) => { const R = ROOMS[i], pal = pale(Land.PAL[R.hill], R.sky[2], .5); for (let j = 0; j < 17; j++) { const x = (j + rnd(j + i * 9) * .6) * w / 17, r = 48 + rnd(j + 40 + i) * 42; round3(x, w, x => Land.clump(p, x, h - 24 - rnd(j + 7) * 26, r, r * (.72 + rnd(j + 3) * .35), pal, j + i * 20)); } p.fillStyle = pal[0]; p.fillRect(0, h - 26, w, 26); });
  // Лес поближе: настоящие деревья в полный рост, ещё чуть в дымке
  const mid = i => sheet('mid' + i, 1500, 250, (p, w, h) => { const R = ROOMS[i], list = Array.from({ length: 22 }, (_, j) => [(j + rnd(j + i * 7 + 1) * .7) * w / 22, h - 8 - rnd(j + 90) * 34, 1 + rnd(j + 20) * .5, ...R.trees[Math.floor(rnd(j + i * 5) * R.trees.length)], j % 4]).sort((a, b) => a[1] - b[1]); for (const l of list) round3(l[0], w, x => Land.plant(p, [x, ...l.slice(1)], 1)); p.globalCompositeOperation = 'source-atop'; p.globalAlpha = .26; p.fillStyle = R.sky[2]; p.fillRect(0, 0, w, h); });
  // Бахрома: задний край поляны
  const fringe = i => sheet('fr' + i, 1024, 90, (p, w, h) => { const G = ROOMS[i].grass; for (const [L, c, n] of [[0, G[2], 70], [1, G[1], 90], [2, G[0], 150]]) for (let j = 0; j < n; j++) { const x = (j + rnd(j + L * 50) * .8) * w / n; round3(x, w, x => Land.lock(p, x, 62 + L * 5, -Math.PI / 2 + (rnd(j + L) - .5) * .9, 34 + rnd(j + 5 + L * 9) * 20 - L * 9, 17 + L * 5, c, rnd(j) > .5 ? .5 : -.5)); } p.fillStyle = G[0]; p.fillRect(0, 66, w, h - 66); });
  // Сама поляна: пятна света, травинки, цветы
  const lawn = i => sheet('lawn' + i, 1024, 360, (p, w, h) => { const G = ROOMS[i].grass; for (let j = 0; j < 15; j++) { const x = rnd(j + i * 30) * w, y = h * (.08 + rnd(j + 60) * .9); round3(x, w, x => Land.patch(p, x, y, 90 + rnd(j + 2) * 90, 16 + rnd(j + 4) * 18, j % 2 ? G[0] + '66' : G[2] + '4d', j + i)); } for (let j = 0; j < 46; j++) { const x = rnd(j + 200 + i) * w, y = h * (.04 + rnd(j + 300) * .94), k = .7 + y / h * .7; round3(x, w, x => { for (const a of [-.5, 0, .5]) Land.lock(p, x + a * 9 * k, y, -Math.PI / 2 + a, 17 * k, 6 * k, j % 3 ? G[2] : G[0], a); }); } });
  const warm = list => { for (const i of list) for (const f of [far, mid, fringe, lawn]) f(i); [0, 1, 2].forEach(Land.cloud); };
  function strip(c, off, y, k, a = 1) { const w = c.width * k; if (a <= 0) return; g.globalAlpha = a; const d = g.getTransform().a, px = v => Math.round(v * d) / d, x0 = -(((off % w) + w) % w); for (let i = 0; x0 + i * w < W; i++) { const l = px(x0 + i * w); g.drawImage(c, l, y, px(x0 + (i + 1) * w) - l, c.height * k); } g.globalAlpha = 1; } // куски встают ровно по точкам экрана: ни щели, ни полосы на стыке
  // Две соседние земли перетекают одна в другую
  function lands(f) { const r = f.room(), into = f.goal ? Math.max(0, f.x) % CFG.LAND : f.x - r * f.home / ROOMS.length, first = f.goal ? f.x < CFG.LAND : !r, a = first ? 1 : smooth(0, 130, into), was = (r + ROOMS.length - 1) % ROOMS.length; return { r, was, a, tone: (k, j) => a < 1 ? mix(ROOMS[was][k][j], ROOMS[r][k][j], a) : ROOMS[r][k][j] }; }
  // Горизонт всегда на экране: чем выше диван, тем больше под ним моря
  const horizon = () => groundY - (BACK + 5) * cam.s + Math.min(H * .1, cam.y * cam.s * .05);
  let isle = null; const islet = () => isle ||= Ground.aerial(Planet.look(Scene.planet));
  function sky(f, t) {
    const L = lands(f), hy = horizon(), s = cam.s, q = g.createLinearGradient(0, 0, 0, hy); [0, 1, 2].forEach(j => q.addColorStop([0, .55, 1][j], L.tone('sky', j))); g.fillStyle = q; g.fillRect(-20, -20, W + 40, hy + 24);
    const high = smooth(110, 250, f.y); if (high > 0) { g.globalAlpha = high; g.fillStyle = '#fff6e0'; for (const [x, y, r] of STARS) { const sx = ((x * W - cam.x * .3) % W + W) % W; g.beginPath(); g.arc(sx, y * hy * .8, r, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    const sun = Math.max(W, H) * .5, u = g.createRadialGradient(W * .12, hy * .12, 0, W * .12, hy * .12, sun); u.addColorStop(0, 'rgba(255,240,205,.5)'); u.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = u; g.fillRect(-20, -20, W + 40, hy + 20); // свет слева сверху, как везде на острове
    const z0 = clamp(Math.min(W, H) / 420, .8, 1.7); for (let i = 0; i < 9; i++) { const n = i % 3, px = [.06, .13, .26][n], z = z0 * [.42, .66, 1][n] * (.85 + rnd(i) * .35), w = 260 * z, span = W + w * 2, x = ((rnd(i + 31) * span * 1.7 - cam.x * s * px - (CALM ? 0 : t * 5 * (n + 1))) % span + span) % span - w, y = hy * (.06 + rnd(i + 12) * .6) + cam.y * s * px * .5; if (y < hy + 40) { g.globalAlpha = [.55, .75, .92][n]; g.drawImage(Land.cloud([1, 0, 2][(i + L.r) % 3]), x, y, w, 150 * z); } } g.globalAlpha = 1;
    // море и острова внизу
    const m = g.createLinearGradient(0, hy, 0, H); m.addColorStop(0, mix(L.tone('sky', 2), '#8fd0e6', .55)); m.addColorStop(.3, '#4fb0d6'); m.addColorStop(1, '#2b6fae'); g.fillStyle = m; g.fillRect(-20, hy, W + 40, H - hy + 20);
    if (cam.y * s > 30) { const far = islet(), up = smooth(30, 260, cam.y * s); g.globalAlpha = up; for (let i = 0; i < 5; i++) { const d = [.1, .42, .22, .7, .34][i], k = (.1 + d * .3) * z0 / far.k, w = far.canvas.width * k, h = far.canvas.height * k, span = W * 1.5 + w * 2, x = ((rnd(i + 3) * span - cam.x * s * (.05 + d * .14)) % span + span) % span - w; g.drawImage(far.canvas, x, hy + (H - hy) * d * .8 - far.up * k * .4, w, h); } g.globalAlpha = 1; }
    const k1 = s / 9, fy = Y(BACK) + cam.y * s * .0; if (fy - 260 * k1 < H) { const a = L.a; if (a < 1) strip(far0(L.was), cam.x * s * .12, hy - 118 * k1 + (fy - hy) * .5, k1 * .8); strip(far0(L.r), cam.x * s * .12, hy - 118 * k1 + (fy - hy) * .5, k1 * .8, a); }
  }
  const far0 = i => far(i);
  function ground(f) {
    const L = lands(f), s = cam.s, top = Y(BACK), gy = Y(0); if (top - 34 * s > H) return; const a = L.a, k = s / 9;
    if (a < 1) strip(mid(L.was), cam.x * s * .5, top - 236 * k, k); strip(mid(L.r), cam.x * s * .5, top - 236 * k, k, a);
    const q = g.createLinearGradient(0, top, 0, Math.max(top + 1, gy + 24 * s)); q.addColorStop(0, L.tone('grass', 0)); q.addColorStop(.35, L.tone('grass', 1)); q.addColorStop(1, L.tone('grass', 2)); 
    if (a < 1) strip(fringe(L.was), cam.x * s, top - 66 * k, k); strip(fringe(L.r), cam.x * s, top - 66 * k, k, a); g.fillStyle = q; g.fillRect(-20, top, W + 40, H - top + 30);
    const see = (1 - smooth(34, 75, Math.abs(f.vx)) * .75); if (a < 1) strip(lawn(L.was), cam.x * s, top + 4 * k, k, see); strip(lawn(L.r), cam.x * s, top + 4 * k, k, a * see); // на скорости узор мелькает, поэтому бледнеет
    // деревья на поляне: настоящие, с длинной тенью вправо вниз
    const step = 31, i0 = Math.floor(cam.x / step) - 1, list = []; for (let i = i0; (i * step - cam.x) * s < W + 20 * s; i++) { const v = Math.abs(i) + 3; if (rnd(v) < .22 || i >= -1 && i < 1 || f.goal && Math.abs(i * step - f.goal) < 24) continue; const R = ROOMS[L.a < 1 && rnd(v + 8) > L.a ? L.was : L.r], [kind, pal] = R.trees[Math.floor(rnd(v + 60) * R.trees.length)]; list.push([X(i * step + rnd(v + 5) * 16), Y(3.4 + rnd(v + 2) * 2.4), s / 6.6 * (.8 + rnd(v + 4) * .5), kind, pal, v % 4]); } list.sort((p, q) => p[1] - q[1]); for (const lay of [0, 1]) for (const l of list) Land.plant(g, l, lay);
    near(L, f);
  }
  // Ближний край поляны: кусты, камни и цветы. Чем ближе к нам, тем крупнее и тем быстрее проезжают мимо
  const FLOWER = ['#fff6dc', '#ffd15c', '#ff9ec4', '#bfe6ff'];
  function near(L, f) {
    const s = cam.s; for (const [deep, px, step, n] of [[5.5, 1.04, 9, 0], [12, 1.12, 13, 1], [19.5, 1.22, 17, 2]]) { const k = 1 + deep / 22, go = cam.x * px, i0 = Math.floor(go / step) - 1;
      for (let i = i0; (i * step - go) * s < W + 24 * s; i++) { const v = Math.abs(i * 3 + n * 101) + 7, x = (i * step + rnd(v) * step * .6 - go) * s + X(0) + cam.x * s, y = Y(-deep - rnd(v + 1) * 3.4), q = rnd(v + 2); if (y > H + 60 * k || f.goal && Math.abs(i * step - f.goal * px) < 16) continue;
        if (q < .34) for (const lay of [0, 1]) Land.plant(g, [x, y, s / 7.4 * k * (.75 + rnd(v + 3) * .5), 3, ROOMS[L.a < 1 && rnd(v + 8) > L.a ? L.was : L.r].trees[v % 4][1], v % 4], lay); else if (q < .5) Land.rock(g, x, y, s / 15 * k, v % 5);
        else for (let j = 0; j < 5; j++) { const a = x + (rnd(v + j * 3) - .5) * 6 * s * k, b = y + (rnd(v + j * 5) - .5) * 2.4 * s * k, r = .36 * s * k; g.strokeStyle = L.tone('grass', 2); g.lineWidth = .16 * s * k; g.beginPath(); g.moveTo(a, b); g.lineTo(a, b - 1.5 * s * k); g.stroke(); g.fillStyle = FLOWER[(v + (j > 2)) % 4]; for (let e = 0; e < 5; e++) { g.beginPath(); g.arc(a + Math.cos(e * 1.257) * r, b - 1.6 * s * k + Math.sin(e * 1.257) * r * .8, r * .62, 0, TAU); g.fill(); } g.fillStyle = '#e59a1a'; g.beginPath(); g.arc(a, b - 1.6 * s * k, r * .45, 0, TAU); g.fill(); } } }
  }
  // Огонёк. Пока далеко, светит из-за леса у правого края: столб света и яркая точка, чем ближе, тем больше (beacon, рисуется до леса). Потом видно и саму камеру (light)
  const seen = f => X(f.goal) < W + 30 * cam.s, beat = t => CALM ? .7 : .5 + .5 * Math.sin(t * 4);
  function beacon(f, t) {
    if (!f.goal || seen(f)) return; const q = clamp(1 - (f.goal - f.x) / f.goal, 0, 1), b = beat(t), k = baseScale(), r = (1.5 + q * 2.6 + b * .3) * k, x = W - (8 + q * 2) * k, hy = horizon(), y = hy - (13 + q * 4) * k, a = .75 + q * .25;
    const c = g.createLinearGradient(0, -20, 0, hy); c.addColorStop(0, 'rgba(170,240,255,0)'); c.addColorStop(.6, `rgba(190,244,255,${.3 * a})`); c.addColorStop(1, `rgba(225,252,255,${.75 * a})`); g.fillStyle = c; g.beginPath(); g.moveTo(x - r * 1.5, -20); g.lineTo(x + r * 1.5, -20); g.lineTo(x + r * .55, hy); g.lineTo(x - r * .55, hy); g.fill();
    g.fillStyle = Space.rad(g, x, y, r * 4.6, `rgba(255,255,255,${a})`, `rgba(150,235,255,${.6 * a})`, `rgba(127,227,255,${.18 + b * .1})`, 'rgba(127,227,255,0)'); g.fillRect(x - r * 4.6, y - r * 4.6, r * 9.2, r * 9.2); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * .8, 0, TAU); g.fill();
  }
  function light(f, t, pods) {
    if (!f.goal || !seen(f)) return; const s = cam.s, x = X(f.goal), y = Y(1.6), b = beat(t), top = Math.min(y - 60 * s, -10), w = 5.5 * s, c = g.createLinearGradient(0, top, 0, y); c.addColorStop(0, 'rgba(170,240,255,0)'); c.addColorStop(.45, `rgba(170,240,255,${.16 + b * .08})`); c.addColorStop(1, `rgba(214,250,255,${.62 + b * .2})`); g.fillStyle = c; g.beginPath(); g.moveTo(x - w * 2.1, top); g.lineTo(x + w * 2.1, top); g.lineTo(x + w, y); g.lineTo(x - w, y); g.fill();
    Space.glow(g, x, y, (16 + b * 5) * s, `rgba(120,225,255,${.5 + b * .3})`); g.fillStyle = '#12352a44'; g.beginPath(); g.ellipse(x + 2 * s, Y(-.5), 9 * s, 1.7 * s, 0, 0, TAU); g.fill(); for (let i = 0; i < pods; i++) Space.pod(g, x + i * 6 * s, y - i * 2.2 * s, -.16 - i * .1, s * .155, { glow: .4 + b * .3 });
  }
  return { sky, beacon, ground, light, warm, lands, planet: 1 };
})();
