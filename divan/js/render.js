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

const STARS = (() => { const r = rng(7); return Array.from({ length: 90 }, () => [r(), r(), .6 + r() * 1.8]); })();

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
    Space.pod(g, x, y + 1.4 * s, bob(c, .12), s * .11, { glow: .55 }); } // маленькая криокамера на шарике: подобрали по дороге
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
  for (const p of pops) { p.t += dt; const k = p.t < .14 ? p.t / .14 * 1.25 : p.t < .22 ? 1.25 - (p.t - .14) * 3 : 1, z = clamp(W * .075, 27, 50) * p.size, room = Math.min((W - 24) / 1.25, 760);
    g.save(); g.globalAlpha = clamp((1.15 - p.t) * 4, 0, 1); const half = Math.min(room, p.text.length * z * 1.02) * .5 * Math.max(1, k) + z * .3 + 8; /* слово целиком, с качком и наклоном */ g.translate(clamp(X(p.x), half, Math.max(half, W - half)), clamp(Y(p.y) - p.t * 46, W < H ? 225 : Math.min(150, H * .42), H - 130)); g.rotate(p.a); g.scale(k, k);
    FurText.shout(g, p.text, 0, 0, z, room); g.restore(); }
  pops = pops.filter(p => p.t < 1.15);
}

function paint(f, v, dt) {
  g.save(); if (cam.shake > .05 && !CALM) g.translate(RND(-1, 1) * cam.shake * 9, RND(-1, 1) * cam.shake * 9);
  Scene.sky(f, v.t); Scene.beacon(f, v.t); Scene.ground(f); if (v.best > 60 && (!f.goal || v.best < f.goal - 30)) flag(v.best, 'Рекорд ' + Math.round(v.best), '#ffd45e');
  Scene.light(f, v.t, v.pods || 1); const front = sling(f, v.pull); objects(f, v.t);
  if (v.dots) { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 1.5; v.dots.forEach(([x, y], i) => { g.beginPath(); g.arc(X(x), Y(y + 4), Math.max(3, (.95 - i * .02) * cam.s), 0, 7); g.fill(); g.stroke(); }); }
  if (f.vx > 62 && !CALM) { g.strokeStyle = '#ffffff88'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 7; i++) { const y = Y(f.y) + (i - 3.5) * 17, x = X(f.x) - 60 - (i * 53 + v.t * 900) % 130; g.moveTo(x, y); g.lineTo(x - f.vx, y); } g.stroke(); }
  if (!v.pull) { const k = clamp(1 - f.y / 90, .25, 1), s = cam.s; g.fillStyle = `rgba(18,53,42,${.3 * k})`; g.beginPath(); g.ellipse(X(f.x) + (1.5 + f.y * .12) * s, Y(-.7), 8 * s * k, 1.5 * s * k, 0, 0, 7); g.fill(); } // по тени видно, куда сядем
  auraBack(f, v.t); sofa(f, v.crew, v); auraFront(f, v.t, v); front && front(); effects(dt); g.restore();
}
