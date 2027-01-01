// Рисование мира на canvas. Читает состояние полёта, ничего в нём не меняет. На Flutter это CustomPainter.
const cv = document.getElementById('cv'), g = cv.getContext('2d');
const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
let W = 0, H = 0, groundY = 0;
const cam = { x: 0, y: 0, s: 8, shake: 0 };
const X = x => (x - cam.x) * cam.s, Y = y => groundY - (y - cam.y) * cam.s;
function resize() {
  const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
  groundY = H * (W < H ? .76 : .8);
}
addEventListener('resize', resize); resize();
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const baseScale = () => clamp(Math.min(W / 52, H / 56), 5.6, 15);

function follow(f, dt, aiming) {
  const base = baseScale(), room = groundY / base;
  const s = base * (aiming ? 1.5 : clamp(room * .72 / (f.y + 8), .5, 1)), k = aiming === 'snap' ? 1 : 1 - Math.exp(-dt * 6);
  cam.s += (s - cam.s) * k;
  const lead = aiming ? (W < H ? .42 : .34) : .27, ty = Math.max(0, f.y - groundY / cam.s * .62);
  cam.y += (ty - cam.y) * (aiming === 'snap' ? 1 : 1 - Math.exp(-dt * 9));
  cam.lead = cam.lead === undefined || aiming === 'snap' ? lead : cam.lead + (lead - cam.lead) * (1 - Math.exp(-dt * 3));
  cam.x = f.x - W * cam.lead / cam.s; cam.shake *= Math.exp(-dt * 9);
}

// ---- узоры: обои и ковёр ----
const PAT = {};
function pattern(key, size, draw) {
  if (PAT[key]) return PAT[key];
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); return PAT[key] = g.createPattern(c, 'repeat');
}
const WALLS = [
  (p, n) => { for (const [x, y] of [[n / 4, n / 4], [n * 3 / 4, n * 3 / 4]]) { for (let i = 0; i < 4; i++) { p.save(); p.translate(x, y); p.rotate(i * Math.PI / 2); p.beginPath(); p.ellipse(0, -n * .1, n * .045, n * .09, 0, 0, 7); p.fill(); p.restore(); } p.beginPath(); p.arc(x, y, n * .03, 0, 7); p.fill(); } },
  (p, n) => { p.globalAlpha = .6; p.fillRect(0, 0, n / 2, n / 2); p.fillRect(n / 2, n / 2, n / 2, n / 2); },
  (p, n) => { p.lineWidth = n * .035; p.strokeStyle = p.fillStyle; p.strokeRect(0, 0, n / 2, n / 2); p.strokeRect(n / 2, n / 2, n / 2, n / 2); p.strokeRect(n / 2, 0, n / 2, n / 2); p.strokeRect(0, n / 2, n / 2, n / 2); },
  (p, n) => { p.fillRect(0, 0, n * .22, n); p.fillRect(n * .5, 0, n * .22, n); },
  (p, n) => { p.lineWidth = n * .05; p.strokeStyle = p.fillStyle; p.beginPath(); for (const y of [n * .25, n * .75]) { p.moveTo(0, y); p.bezierCurveTo(n * .25, y - n * .2, n * .25, y - n * .2, n / 2, y); p.bezierCurveTo(n * .75, y + n * .2, n * .75, y + n * .2, n, y); } p.stroke(); },
];
const wallPat = i => pattern('w' + i, 128, (p, n) => { p.fillStyle = ROOMS[i].wall; p.fillRect(0, 0, n, n); p.fillStyle = ROOMS[i].tone; WALLS[i](p, n); });
const rugPat = i => pattern('r' + i, 256, (p, n) => {
  const R = ROOMS[i], dia = (x, y, r, c) => { p.fillStyle = c; p.beginPath(); p.moveTo(x, y - r); p.lineTo(x + r, y); p.lineTo(x, y + r); p.lineTo(x - r, y); p.fill(); };
  p.fillStyle = R.floor; p.fillRect(0, 0, n, n); p.fillStyle = R.deep; p.fillRect(0, 0, n, n * .06); p.fillRect(0, n * .94, n, n * .06);
  dia(n / 2, n / 2, n * .36, R.deep); dia(n / 2, n / 2, n * .28, R.knot); dia(n / 2, n / 2, n * .2, R.floor); dia(n / 2, n / 2, n * .09, R.trim);
  for (const y of [n * .22, n * .78]) for (const x of [0, n]) { dia(x, y, n * .13, R.deep); dia(x, y, n * .07, R.trim); }
  for (let j = 0; j < 8; j++) dia(n * (j + .5) / 8, n * .03, n * .02, R.knot);
});
function tile(pat, ox, oy, sc, y0, y1, a = 1, size = 128) {
  g.save(); g.globalAlpha *= a; g.beginPath(); g.rect(0, y0, W, y1 - y0); g.clip();
  const n = size * sc; g.translate(((ox % n) + n) % n - n, ((oy % n) + n) % n - n); g.scale(sc, sc); g.fillStyle = pat; g.fillRect(0, 0, (W + 2 * n) / sc, (H + 2 * n) / sc); g.restore();
}
// ---- мебель на заднем плане: [x, y от пола, ширина, высота, скругление, слой] ----
const FURN = [
  [[[0, 2, 24, 58, 2, 0], [2, 5, 9.500, 52, 1, 1], [12.500, 5, 9.500, 52, 1, 1], [10, 28, 1.500, 6, .7, 2], [12.700, 28, 1.500, 6, .7, 2]], [[0, 2, 30, 14, 2, 0], [2, 8, 12, 3, 1, 1], [16, 8, 12, 3, 1, 1], [3, 26, 24, 30, 12, 0], [6, 29, 18, 24, 9, 2]], [[6, 0, 2, 58, 1, 0], [0, 0, 14, 2, 1, 0], [-2, 50, 18, 2, 1, 0], [-3, 26, 10, 25, 4, 1], [8, 32, 9, 19, 4, 0], [9, 56, 8, 5, 2.5, 1]]],
  [[[0, 1, 22, 60, 3, 0], [2, 41, 18, 17, 2, 1], [2, 4, 18, 34, 2, 1], [16, 44, 1.500, 9, .7, 2], [16, 24, 1.500, 10, .7, 2]], [[0, 1, 26, 30, 2, 0], [3, 5, 20, 15, 2, 2], [3, 24, 3, 3, 1.5, 1], [9, 24, 3, 3, 1.5, 1], [15, 24, 3, 3, 1.5, 1], [5, 31, 15, 11, 2, 1], [3, 38, 19, 2, 1, 0]], [[0, 0, 40, 26, 2, 0], [2, 3, 17, 19, 1, 1], [21, 3, 17, 19, 1, 1], [-1, 25, 42, 3, 1, 1], [0, 46, 40, 20, 2, 0], [2, 48, 17, 16, 1, 1], [21, 48, 17, 16, 1, 1]]],
  [[[0, 1, 24, 32, 3, 0], [3, 6, 18, 18, 9, 1], [6, 9, 12, 12, 6, 2], [3, 26, 10, 4, 1, 1]], [[0, 24, 26, 7, 3, 1], [10, 0, 6, 24, 2, 0], [2, 40, 22, 28, 11, 0], [4.500, 42.500, 17, 23, 8, 2]], [[0, 2, 44, 18, 8, 0], [-2, 18, 48, 4, 2, 1], [0, 20, 3, 48, 1, 0], [0, 66, 46, 2, 1, 0], [4, 24, 16, 42, 3, 1]]],
  [[[0, 0, 4, 34, 1.5, 0], [2, 8, 52, 14, 3, 0], [2, 16, 52, 8, 4, 1], [5, 22, 15, 8, 4, 2], [54, 0, 4, 20, 1.5, 0]], [[8, 0, 2, 46, 1, 0], [2, 0, 14, 2, 1, 0], [-1, 42, 20, 17, 5, 1]], [[0, 1, 30, 24, 2, 0], [2, 4, 26, 5, 1, 1], [2, 11, 26, 5, 1, 1], [2, 18, 26, 5, 1, 1], [5, 36, 20, 24, 2, 0], [7, 38, 16, 20, 1, 2]]],
  [[[0, 24, 44, 42, 2, 0], [2, 26, 19, 38, 1, 2], [23, 26, 19, 38, 1, 2], [-2, 21, 48, 4, 1, 1]], [[0, 0, 3, 64, 1.5, 0], [6, 0, 3, 60, 1.5, 1], [13, 0, 18, 12, 1, 0], [14, 12, 16, 11, 1, 1], [15, 23, 14, 10, 1, 0]], [[0, 0, 34, 3, 1, 0], [0, 18, 34, 3, 1, 0], [0, 36, 34, 3, 1, 0], [2, 3, 7, 11, 3, 1], [11, 3, 7, 11, 3, 2], [20, 3, 7, 11, 3, 1], [4, 21, 7, 11, 3, 2], [14, 21, 7, 11, 3, 1], [24, 21, 7, 11, 3, 1], [9, 39, 7, 11, 3, 1], [20, 39, 7, 11, 3, 2]]],
];
function furniture(f, roomLen) {
  const step = 78, px = .55, off = cam.x * px, i0 = Math.floor(off / step) - 1;
  for (let i = i0; (i * step - off) * cam.s < W; i++) {
    const sx = (i * step - off) * cam.s, r = f.room(cam.x + (sx + 20 * cam.s) / cam.s), R = ROOMS[r], set = FURN[r][((i * 7) % 3 + 3) % 3];
    for (const [x, y, w, h, rad, l] of set) {
      g.fillStyle = l === 2 ? R.trim : l === 1 ? R.wall : INK; g.globalAlpha = l === 2 ? .55 : l === 1 ? .5 : .24;
      g.beginPath(); g.roundRect(sx + x * cam.s, Y(y + h), w * cam.s, h * cam.s, rad * cam.s); g.fill();
    }
  }
  g.globalAlpha = 1;
}
function lamps() {
  const step = 210, px = .75, off = cam.x * px, s = cam.s;
  for (let i = Math.floor(off / step); (i * step - off) * s < W + 60; i++) {
    const x = (i * step - off + 120) * s, y = Y(88), w = 13 * s;
    g.strokeStyle = INK; g.lineWidth = .5 * s; g.beginPath(); g.moveTo(x, y - 10 * s); g.lineTo(x, Math.min(-20, y - 999)); g.stroke();
    g.fillStyle = '#fff0b033'; g.beginPath(); g.arc(x, y, 22 * s, 0, 7); g.fill(); g.fillStyle = '#ffe58a'; g.beginPath(); g.arc(x, y + .5 * s, 3 * s, 0, 7); g.fill();
    g.fillStyle = '#d8344f'; g.lineWidth = .45 * s; g.beginPath(); g.moveTo(x - w * .4, y - 10 * s); g.lineTo(x + w * .4, y - 10 * s); g.quadraticCurveTo(x + w * .6, y - 5 * s, x + w, y); g.lineTo(x - w, y); g.quadraticCurveTo(x - w * .6, y - 5 * s, x - w * .4, y - 10 * s); g.fill(); g.stroke();
    g.strokeStyle = '#ffc531'; g.lineWidth = .5 * s; g.beginPath(); for (let k = -6; k <= 6; k++) { g.moveTo(x + k * w / 6, y); g.lineTo(x + k * w / 6, y + 2.6 * s); } g.stroke();
  }
}
const STARS = (() => { const r = rng(7); return Array.from({ length: 90 }, () => [r(), r(), .6 + r() * 1.8]); })();
function space(a, t) {
  if (a <= 0) return; g.globalAlpha = a; const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#1b1140'); sky.addColorStop(1, '#5b2a6e'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff3cf'; for (const [x, y, r] of STARS) { const sx = ((x * W - cam.x * .5) % W + W) % W; g.fillRect(sx, y * H, r * 1.6, r * 1.6); }
  const mx = W * .74, my = H * .22, R = Math.min(W, H) * .11; // луна: бабушкина тарелка
  for (const [k, c] of [[1, '#f7f1e3'], [.93, '#3b6fc4'], [.84, '#f7f1e3'], [.62, '#e4dac6'], [.57, '#fffaf0']]) { g.fillStyle = c; g.beginPath(); g.arc(mx, my, R * k, 0, 7); g.fill(); }
  g.globalAlpha = 1;
}

// ---- картинки ----
function draw(img, x, y, w, h, rot = 0, sx = 1, sy = 1, ax = .5, ay = .5) { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(sx, sy); g.drawImage(img, -w * ax, -h * ay, w, h); g.restore(); }
function sofa(f, crew, v) {
  const s = cam.s, w = 15 * s, h = w * .625;
  g.save(); g.translate(X(f.x), Y(f.y) - h * .45); g.rotate(v.rot); g.scale(1 + v.sq * .5, 1 - v.sq); g.translate(-w / 2, -h * .55);
  const u = w / 160, mon = (m, x, y, k, ph) => { const j = CALM ? 0 : Math.sin(v.t * 9 + ph) * 2 * (v.busy ? 1.8 : .6); g.drawImage(monSprite(m), (x - 21.6 * k) * u, (y - 55 * k + j) * u, 43.2 * k * u, 55.2 * k * u); };
  const push = f.carry && f.carry.k === 'paws';
  [...v.guests, ...f.found.slice(v.guests.length - 7)].forEach((m, i) => mon(m, 26 + i * 18, 18 - i % 2 * 7, .72, i));
  g.drawImage(sprite('sb', SOFA_BACK, 640, 400), 0, 0, w, h);
  if (!push) crew.forEach((m, i) => { const x = 43 + i * 37; mon(m, x, 66, 1.32, i * 2); if (f.hats) hat(x * u, 27 * u, 17 * u, i); });
  g.drawImage(sprite('sf', SOFA_FRONT, 640, 400), 0, 0, w, h);
  if (f.slick > 0) g.drawImage(iconSprite('🍌'), w * .36, h * .74, w * .3, w * .3);
  if (f.needles) { g.strokeStyle = '#2f7d40'; g.lineWidth = Math.max(2, .35 * s); g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 9; i++) { const x = (28 + i * 13) * u, y = (72 + i % 3 * 5) * u; g.moveTo(x, y); g.lineTo(x + (i % 2 ? 9 : -9) * u, y + 17 * u); } g.stroke(); }
  g.restore();
  if (push) crew.forEach((m, i) => { // слезли и толкают сзади
    const run = CALM ? 0 : Math.abs(Math.sin(v.t * 17 + i * 1.3)); draw(monSprite(m), X(f.x) - w * .55 - i * 4.1 * s, Y(0) - run * 1.8 * s, 7 * s, 8.9 * s, .28, 1, 1, .5, 1); });
}
function hat(x, y, r, i) { const c = ['#4a8fe0', '#e84a8a', '#3fae6a'][i]; g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = r * .14; g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff4dc'; g.beginPath(); g.roundRect(x - r * 1.12, y - r * .2, r * 2.24, r * .45, r * .2); g.fill(); g.stroke(); g.beginPath(); g.arc(x, y - r * 1.15, r * .34, 0, 7); g.fill(); g.stroke(); }
// Эффекты предметов: позади дивана и поверх него
function auraBack(f, t) {
  const s = cam.s, x = X(f.x), y = Y(f.y), c = f.carry;
  if (f.slick > 0) { g.strokeStyle = '#ffe14d'; g.lineCap = 'round'; g.lineWidth = 1.6 * s; g.globalAlpha = Math.min(1, f.slick) * .8; g.beginPath(); g.moveTo(x - 4 * s, y - .5 * s); g.quadraticCurveTo(x - 14 * s, y + Math.sin(t * 14) * s, x - 26 * s, y + 1.5 * s); g.stroke(); g.globalAlpha = 1; }
  if (c && c.k === 'volcano') for (const [w, col] of [[8, '#f3dfae'], [5, '#fffdf4']]) { g.strokeStyle = col; g.lineWidth = (w + Math.sin(t * 30)) * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(c.o.x), Y(12)); g.quadraticCurveTo(X(c.o.x) + (x - X(c.o.x)) * .15, y + 4 * s, x, y + 2 * s); g.stroke(); }
  if (c && c.k === 'slipper' && c.t >= .3) { g.strokeStyle = '#ffffffcc'; g.lineWidth = .7 * s; g.beginPath(); for (let i = -3; i < 4; i++) { g.moveTo(x - 9 * s, y - 3 * s + i * 1.6 * s); g.lineTo(x - (22 + (i * 7 + 21) % 11) * s, y - 3 * s + i * 1.6 * s); } g.stroke(); }
}
function auraFront(f, t, v0) {
  const s = cam.s, x = X(f.x), y = Y(f.y) - 4 * s, c = f.carry;
  if (f.bubble > 0) { const r = (11 + (CALM ? 0 : Math.sin(t * 7) * .5)) * s; g.globalAlpha = f.bubble < .6 && Math.sin(t * 40) > 0 ? .4 : 1; g.fillStyle = '#d5f4ff44'; g.strokeStyle = '#ffffffdd'; g.lineWidth = .55 * s; g.beginPath(); g.ellipse(x, y, r, r * .94, 0, 0, 7); g.fill(); g.stroke(); g.lineWidth = 1.2 * s; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r * .8, 3.5, 4.3); g.stroke(); g.strokeStyle = '#ff9ec4aa'; g.beginPath(); g.arc(x, y, r * .86, .3, 1.1); g.stroke(); g.globalAlpha = 1; }
  if (f.wave > 0) for (let i = 0; i < 4; i++) { const p = (t * 1.6 + i / 4) % 1; g.strokeStyle = i % 2 ? '#ffc531' : '#fff'; g.globalAlpha = p; g.lineWidth = .9 * s; g.beginPath(); g.arc(x, y, (8 + (1 - p) * 42) * s, 0, 7); g.stroke(); } g.globalAlpha = 1;
  if (c && c.k === 'samovar') { const q = CALM ? 0 : Math.sin(t * 12) * .5 * s; for (let i = 0; i < 5; i++) { const p = CALM ? i / 5 : (t * 1.5 + i / 5) % 1; g.globalAlpha = (1 - p) * .85; g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(x - (6 + p * 22) * s, y + (12 + Math.sin(i * 5 + t * 3) * 3 - p * 2) * s, (2 + p * 4) * s, 0, 7); g.fill(); } g.globalAlpha = 1; draw(iconSprite('samovar'), x, y + 10 * s + q, 15 * s, 15 * s, -.12); }
  if (v0.kick > 0) { const p = 1 - v0.kick; draw(iconSprite('boot'), X(0) + (-20 + Math.sin(Math.min(1, p * 1.6) * Math.PI) * 17) * s, Y(6), 17 * s, 17 * s, -.9 * Math.sin(Math.min(1, p * 1.6) * Math.PI)); }
  if (c && c.k === 'slipper') { const k = c.t < .3 ? -.8 * smooth(0, .24, c.t) : -.8 + 1.8 * smooth(.3, .4, c.t); if (c.t < .55) draw(iconSprite('🩴'), x - 13 * s, y + 8 * s, 23 * s, 23 * s, k, 1, 1, .5, .95); }
}
function objects(f, t) {
  const s = cam.s, bob = (o, k) => CALM ? 0 : Math.sin(t * 3 + o.x) * k;
  for (const o of f.objs) {
    const x = X(o.x); if (x < -200 || x > W + 200) continue;
    const d = OBJ[o.k], hit = o.used ? Math.max(0, 1 - (f.t - o.at) * 3) : 0, z = d.size * s * (1 + hit * .5);
    if (d.air) { const y = Y(o.y + bob(o, 1.2)); if (o.k === 'ufo') { g.fillStyle = '#fff6a044'; g.beginPath(); g.moveTo(x - z * .15, y); g.lineTo(x - z * .5, y + z); g.lineTo(x + z * .5, y + z); g.lineTo(x + z * .15, y); g.fill(); }
      draw(iconSprite(d.icon), x, y, z, z, bob(o, .1)); if (o.k === 'ufo') { g.fillStyle = '#fff'; g.font = `700 ${Math.max(13, 2.6 * s)}px ${BODY}`; g.textAlign = 'center'; g.fillText('бабушка', x, y - z * .5); } continue; }
    g.fillStyle = '#0003'; g.beginPath(); g.ellipse(x, Y(-.4), z * .5, z * .08, 0, 0, 7); g.fill();
    if (o.k === 'slipper' && f.carry && f.carry.o === o) continue;
    const wob = hit ? Math.sin(hit * 18) * .25 * hit : 0;
    if (o.k === 'cactus') draw(iconSprite('🌵'), x, Y(-.6), z * .8, z, wob, 1, 1, .5, 1);
    else draw(iconSprite(d.icon), x, Y(-.6), z, z * (1 - hit * .3), wob, 1, 1, .5, .94);
  }
  const sock = iconSprite('🧦');
  for (const o of f.socks) { if (o.used) continue; const x = X(o.x), y = Y(o.y); if (x > -30 && x < W + 30 && y > -30 && y < H) draw(sock, x, y, 4.6 * s, 4.6 * s, bob(o, .25)); }
  for (const c of f.strays) { if (c.used) continue; const x = X(c.x), y = Y(c.y + bob(c, 1.5)); if (x < -80 || x > W + 80) continue;
    g.strokeStyle = INK; g.lineWidth = .25 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 6 * s); g.stroke(); g.fillStyle = ['#ffc531', '#fff4dc', '#7fe0c8'][c.m[1]]; g.beginPath(); g.ellipse(x, y - 8.5 * s, 3.1 * s, 3.7 * s, 0, 0, 7); g.fill(); g.stroke();
    draw(monSprite(c.m), x, y, 6.6 * s, 8.4 * s, bob(c, .12)); }
}
function sling(f, pull) {
  const s = cam.s, x = X(0); if (x < -20 * s) return;
  const fork = sprite('fork', FORK, 160, 480), top = Y(13), hx = X(f.x) - 6 * s, hy = Y(f.y) - 3 * s;
  draw(fork, x - 5 * s, Y(-1), 5.6 * s, 17 * s, -.06, 1, 1, .5, 1);
  g.strokeStyle = '#d8344f'; g.lineWidth = 1.1 * s; g.lineCap = 'round'; g.beginPath();
  if (pull) { g.moveTo(x - 5.6 * s, top); g.lineTo(hx, hy); g.moveTo(x + 7 * s, top); g.lineTo(hx + 12 * s, hy); } else { g.moveTo(x - 5.6 * s, top); g.quadraticCurveTo(x, top + 5 * s, x + 7 * s, top); } g.stroke();
  return () => draw(fork, x + 7 * s, Y(-1.5), 5.6 * s, 17 * s, .06, 1, 1, .5, 1);
}
function flag(x, text, c) { const sx = X(x), s = cam.s; if (sx < -100 || sx > W + 100) return; g.strokeStyle = INK; g.lineWidth = .7 * s; g.beginPath(); g.moveTo(sx, Y(-1)); g.lineTo(sx, Y(17)); g.stroke();
  g.font = `700 ${2.8 * s}px ${BODY}`; const w = g.measureText(text).width + 3 * s; g.fillStyle = c; g.lineWidth = .4 * s; g.beginPath(); g.roundRect(sx, Y(17), w, 5 * s, .8 * s); g.fill(); g.stroke(); g.fillStyle = INK; g.textAlign = 'left'; g.fillText(text, sx + 1.5 * s, Y(13.5)); }
const BODY = 'Rubik, system-ui, sans-serif';

// ---- частицы и словечки ----
let parts = [], pops = [];
const PMAX = CALM ? 40 : 260, RND = (a, b) => a + Math.random() * (b - a);
function spray(x, y, n, colors, v = 26, o = {}) { for (let i = 0; i < n && parts.length < PMAX; i++) { const a = RND(0, 6.28), k = RND(.3, 1) * v; parts.push({ x, y, vx: Math.cos(a) * k + (o.vx || 0), vy: Math.sin(a) * k + (o.vy || 0), c: colors[i % colors.length], r: RND(.4, 1.3) * (o.r || 1), t: 0, life: RND(.5, 1.1), g: o.g ?? 40, img: o.img, rot: RND(0, 6) }); } }
function pop(x, y, text, c = '#fff', size = 1) { pops.push({ x, y, text, c, size, t: 0, a: RND(-.14, .14) }); if (pops.length > 6) pops.shift(); }
function effects(dt) {
  for (const p of parts) { p.t += dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y < 0) { p.y = 0; p.vy *= -.4; p.vx *= .7; }
    g.globalAlpha = clamp((p.life - p.t) * 3, 0, 1); const x = X(p.x), y = Y(p.y), r = p.r * cam.s; if (p.img) draw(p.img, x, y, r * 4, r * 4, p.rot + p.t * 4); else { g.fillStyle = p.c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
  parts = parts.filter(p => p.t < p.life); g.globalAlpha = 1; g.textAlign = 'center'; g.lineJoin = 'round';
  for (const p of pops) { p.t += dt; const k = p.t < .14 ? p.t / .14 * 1.25 : p.t < .22 ? 1.25 - (p.t - .14) * 3 : 1, z = clamp(W * .075, 27, 50) * p.size, room = Math.min(W - 28, 760);
    g.save(); g.globalAlpha = clamp((1.15 - p.t) * 4, 0, 1); const half = Math.min(room, p.text.length * z * .9) / 2 + 12; g.translate(clamp(X(p.x), half, Math.max(half, W - half)), clamp(Y(p.y) - p.t * 46, W < H ? 225 : Math.min(150, H * .42), H - 130)); g.rotate(p.a); g.scale(k, k);
    FurText.shout(g, p.text, 0, 0, z, room); g.restore(); }
  pops = pops.filter(p => p.t < 1.15);
}

function paint(f, v, dt) {
  const room = f.room(), len = f.home / ROOMS.length, into = f.x - room * len, a = smooth(0, 90, into), high = smooth(120, 260, f.y);
  // Обои стоят на месте: не едут, не меняют размер и не трясутся, иначе клетки и полосы рябят. Скорость видно по мебели и предметам
  const wall = (i, k) => tile(wallPat(i), 0, 0, .8, 0, H, k);
  if (room && a < 1) wall(room - 1, 1); wall(room, room ? a : 1);
  g.save(); if (cam.shake > .05 && !CALM) g.translate(RND(-1, 1) * cam.shake * 9, RND(-1, 1) * cam.shake * 9);
  g.globalAlpha = 1; furniture(f, len); space(high, v.t); if (high < 1) { g.globalAlpha = 1 - high; lamps(); g.globalAlpha = 1; }
  const R = ROOMS[room], gy = Y(0);
  if (gy < H + 40) { const s = cam.s; g.fillStyle = R.trim; g.fillRect(-20, Y(3.4), W + 40, 3.4 * s); g.fillStyle = '#0002'; g.fillRect(-20, Y(1), W + 40, 1 * s); g.fillStyle = R.deep; g.fillRect(-20, gy, W + 40, H);
    const see = 1 - smooth(22, 55, Math.abs(f.vx)); // на скорости узор ковра мелькает, поэтому растворяется в ровный цвет
    if (see > 0) { if (room && a < 1) tile(rugPat(room - 1), X(0), gy, s / 9, gy, H + 20, see, 256); tile(rugPat(room), X(0), gy, s / 9, gy, H + 20, (room ? a : 1) * see, 256); } }
  for (let i = 1; i < ROOMS.length; i++) flag(i * len, ROOMS[i].name, ROOMS[i].wall); if (v.best > 60) flag(v.best, 'Рекорд ' + Math.round(v.best), '#ffc531');
  const hx = X(f.home); if (hx < W + 60 * cam.s) { const s = cam.s, im = iconSprite('🏡'); draw(im, hx + 34 * s, Y(-1), 26 * s, 26 * s, 0, 1, 1, .5, .94); draw(im, hx + 14 * s, Y(-1), 38 * s, 38 * s, 0, 1, 1, .5, .94); flag(f.home - 14, 'ДОМ', '#fff4dc'); }
  const front = sling(f, v.pull); objects(f, v.t);
  if (v.dots) { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 1.5; v.dots.forEach(([x, y], i) => { g.beginPath(); g.arc(X(x), Y(y + 4), Math.max(3, (.95 - i * .02) * cam.s), 0, 7); g.fill(); g.stroke(); }); }
  if (f.vx > 62 && !CALM) { g.strokeStyle = '#ffffff88'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 7; i++) { const y = Y(f.y) + (i - 3.5) * 17, x = X(f.x) - 60 - (i * 53 + v.t * 900) % 130; g.moveTo(x, y); g.lineTo(x - f.vx, y); } g.stroke(); }
  auraBack(f, v.t); sofa(f, v.crew, v); auraFront(f, v.t, v); front && front(); effects(dt); g.restore();
  if (v.far) farNumber(v.far, v.t);
}
// Метры полёта: пухлые цифры на ножках над полоской пути. Место под них держит #dist
function farNumber(n, t) { const tall = W < H, px = tall ? clamp(W * .2, 60, 92) : clamp(H * .13, 40, 88); FurText.number(g, n, W / 2, (tall ? 26 : 12) + px * .62, px, W * .6, t); }
