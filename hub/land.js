// Из чего сделана земля планеты: шерсть, деревья, камни, изломанный берег и обрыв из граней. Свет слева сверху, без контура, форма тонами.
// Растёт тут не листва, а шерсть. Готовый остров города собирает ground.js, этими же прядями обрастают люди (people.js) и корабль (start.js).
const Land = (() => {
  const TAU = Math.PI * 2, rnd = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  const poly = (g, pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); g.fill(); };
  // ---- шерсть: прядь и ком из прядей ----
  function lock(g, x, y, a, len, wid, c, bend = .35) { const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx, q = wid / 2, tx = x + dx * len + nx * len * bend * .5, ty = y + dy * len + ny * len * bend * .5; g.fillStyle = c; g.beginPath(); g.moveTo(x - nx * q, y - ny * q); g.quadraticCurveTo(x + dx * len * .6 - nx * q, y + dy * len * .6 - ny * q, tx, ty); g.quadraticCurveTo(x + dx * len * .5 + nx * q * 1.3, y + dy * len * .5 + ny * q * 1.3, x + nx * q, y + ny * q); g.closePath(); g.fill(); }
  function clump(g, x, y, rx, ry, pal, seed = 0) { pal.forEach((c, L) => { const s = 1 - L * .23, cx = x - L * rx * .11, cy = y - L * ry * .16, n = 19 - L * 4; g.fillStyle = c; g.beginPath(); g.ellipse(cx, cy, rx * s * .84, ry * s * .84, 0, 0, TAU); g.fill(); for (let j = 0; j < n; j++) { const a = (j + rnd(seed + j + L * 31) * .7) / n * TAU, px = cx + Math.cos(a) * rx * s * .74, py = cy + Math.sin(a) * ry * s * .74; lock(g, px, py, Math.atan2(Math.sin(a) + .5, Math.cos(a)), rx * (.34 + rnd(seed + j * 3 + L) * .2), rx * .34, c, rnd(seed + j) > .5 ? .4 : -.3); } }); }
  // ---- мохнатое облако: 0 розовое, 1 сиреневое, 2 рыжее, 3 белёсый туман. Холст 520 на 300, рисуется один раз ----
  const FLUFF4 = [['#a8447f', '#d9669c', '#f58fb8', '#ffc4d8'], ['#6d3f9c', '#9560c2', '#bd8ae0', '#e3c0f7'], ['#c9683f', '#ee955a', '#ffbd80', '#ffe2b5'], ['#8fa0d6', '#b3c1ea', '#d3dcf7', '#f4f7ff']], sky = [];
  function cloud(i) { if (sky[i]) return sky[i]; const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 520; c.height = 300; q.scale(2, 2); for (const [x, y, a, b] of [[60, 92, 42, 26], [200, 94, 42, 24], [95, 66, 46, 36], [158, 62, 50, 40], [128, 96, 60, 28]]) clump(q, x, y, a, b, FLUFF4[i], i * 9 + x); return sky[i] = c; }
  // ---- деревья ----
  const PAL = { pine: ['#15504f', '#1f6f5f', '#3a9468', '#74bd76'], moss: ['#2d5f3a', '#4b8a45', '#7db355', '#b6d977'], rose: ['#7c2f5e', '#b04a7c', '#dd7a9f', '#f8b3c4'], amber: ['#8a4a22', '#c27a2e', '#e9a944', '#fbd77f'], dusk: ['#46347f', '#6c55b4', '#9a82dc', '#cdbcf8'] };
  const trunk = (g, pts, a, b) => { const [x0, y0, x1, y1, w0, w1] = pts, mx = (x0 + x1) / 2 + 7, my = (y0 + y1) / 2; const half = (s, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x0 + s[0] * w0, y0 + 2); g.quadraticCurveTo(mx + s[0] * w1, my, x1 + s[0] * w1, y1); g.lineTo(x1 + s[1] * w1, y1); g.quadraticCurveTo(mx + s[1] * w1, my, x0 + s[1] * w0, y0 + 2); g.fill(); }; half([-1, 1], a); half([-1, -.1], b); };
  const KIND = [
    (g, p, s) => { trunk(g, [0, 0, 0, -40, 7, 5], '#4f3030', '#80543f'); [[0, -34, 36, 17], [-1, -60, 29, 16], [1, -84, 21, 15], [0, -105, 12, 13]].forEach((c, i) => clump(g, ...c, p, s + i * 7)); lock(g, -2, -112, -1.3, 20, 10, p[2], .8); },
    (g, p, s) => { trunk(g, [0, 0, 2, -66, 8, 5], '#4f3030', '#80543f'); [[23, -62, 21, 17], [-22, -66, 23, 19], [3, -88, 29, 24]].forEach((c, i) => clump(g, ...c, p, s + i * 9)); },
    (g, p, s) => { trunk(g, [0, 0, 12, -92, 7, 4], '#4f3030', '#8f6045'); for (let L = 0; L < 4; L++) for (let j = 0; j < 11 - L * 2; j++) { const u = (j + .5) / (11 - L * 2) * 2 - 1; lock(g, 12 + u * 9, -94 - L * 3, Math.PI / 2 - u * (1.35 - L * .14), 50 - L * 8 + rnd(s + j) * 10, 15, p[L], u > 0 ? .55 : -.55); } clump(g, 11, -98, 13, 10, p.slice(1), s); },
    (g, p, s) => { clump(g, 15, -9, 15, 10, p, s + 4); clump(g, -4, -13, 21, 14, p, s); },
  ];
  const TW = 180, TH = 170, TK = 2, bank = new Map(), dye = (pal, skin) => skin?.id ? skin.wool[pal] : PAL[pal];
  // Дерево и его тень. skin: окраска острова из planet.js, у первого своя
  function sprite(kind, pal, seed, skin) {
    const id = kind + pal + seed + ':' + (skin?.id || 0); if (bank.has(id)) return bank.get(id); const mk = () => { const c = document.createElement('canvas'); c.width = TW * TK; c.height = TH * TK; return c; }, a = mk(), g = a.getContext('2d'); g.scale(TK, TK); g.translate(TW / 2, TH - 14); KIND[kind](g, dye(pal, skin), seed * 40);
    const b = mk(), q = b.getContext('2d'); q.drawImage(a, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#0c3040'; q.fillRect(0, 0, b.width, b.height); const r = [a, b]; if (bank.size > 90) bank.clear(); bank.set(id, r); return r;
  }
  // lay: 0 длинная тень вправо вниз, 1 само дерево. [x, y, k, kind, pal, seed]
  function plant(g, [x, y, k, kind, pal, seed], lay, skin) { const s = sprite(kind, pal, seed, skin); g.save(); g.translate(x, y); g.scale(k, k); if (!lay) { g.globalAlpha = .26; g.transform(1, 0, -.72, -.34, 0, 0); g.drawImage(s[1], -TW / 2, 14 - TH, TW, TH); } else g.drawImage(s[0], -TW / 2, 14 - TH, TW, TH); g.restore(); }
  function rock(g, x, y, k, i = 0) { g.save(); g.translate(x, y); g.scale(k, k); const a = rnd(i) * 7, b = rnd(i + 5) * 8; poly(g, [[-20, 3], [26, 5], [48, 12], [10, 12]], 'rgba(12,48,64,.24)'); poly(g, [[-22, 2], [-17, -17 - a], [-3, -29 - b], [14, -22 - a], [23, -5], [18, 5], [-10, 7]], '#6d7690'); poly(g, [[-22, 2], [-17, -17 - a], [-3, -29 - b], [-1, -11], [-10, 7]], '#a9b2c4'); poly(g, [[-17, -17 - a], [-3, -29 - b], [14, -22 - a], [-1, -11]], '#dde1e4'); g.restore(); }
  // ---- берег: крупная форма и мелкие изломы ----
  // Вокруг точки, примерно овал rx на ry, но изломанный. n: сколько крупных углов. seed: у каждой земли свой рисунок
  function shore(cx, cy, rx, ry, seed = 0, n = 22, rough = .17) { const B = Array.from({ length: n }, (_, i) => { const a = (i + (rnd(seed + i) - .5) * .55) / n * TAU, k = 1 - rough * .45 + (rnd(seed + i + 40) - .5) * rough * 1.5; return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; }); return B.flatMap((p, i) => { const q = B[(i + 1) % n]; return [0, 1, 2].map(j => [p[0] + (q[0] - p[0]) * j / 3 + (rnd(seed + i * 9 + j) - .5) * rx * .05, p[1] + (q[1] - p[1]) * j / 3 + (rnd(seed + i * 9 + j + 50) - .5) * ry * .06]); }); }
  const shift = (pts, c, k = 1, dy = 0) => pts.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k + dy]);
  function smooth(pts) { const p = new Path2D(), m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = pts.length; p.moveTo(...m(pts[n - 1], pts[0])); pts.forEach((a, i) => p.quadraticCurveTo(...a, ...m(a, pts[(i + 1) % n]))); p.closePath(); return p; }
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  // Обрыв: от верхней кромки a до нижней b, каждая грань повёрнута к свету по-своему. lo, hi: цвет в тени и на свету
  function cliff(g, a, b, [lo, hi], seed = 0) {
    const n = a.length, L = rgb(lo), H = rgb(hi), face = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; face.push([i, j, (b[i][1] + b[j][1]) / 2]); } face.sort((p, q) => p[2] - q[2]);
    for (const [i, j] of face) { const nx = b[j][1] - b[i][1], ny = b[i][0] - b[j][0], l = Math.hypot(nx, ny) || 1, lit = Math.max(0, Math.min(1, .5 - nx / l * .42 + (rnd(seed + i) - .5) * .25)), col = `rgb(${L.map((v, k) => Math.round(v + (H[k] - v) * lit))})`, M = [(b[i][0] + b[j][0]) / 2, (b[i][1] + b[j][1]) / 2 + 6]; poly(g, [a[i], a[j], [b[j][0], b[j][1] + 2], M, [b[i][0], b[i][1] + 2]], col); g.strokeStyle = col; g.lineWidth = 1.5; g.stroke(); poly(g, [[a[i][0] * .5 + b[i][0] * .5, a[i][1] * .5 + b[i][1] * .5], M, b[i]], 'rgba(50,30,60,.16)'); }
  }
  // Пятно света или тени на траве: неровное, не овал
  function patch(g, x, y, rx, ry, col, s) { g.fillStyle = col; g.beginPath(); const V = i => { const u = i / 9 * TAU, d = .6 + rnd(s + (i + 9) % 9) * .8; return [x + Math.cos(u) * d * rx, y + Math.sin(u) * d * ry]; }; for (let i = 0; i <= 9; i++) { const p = V(i), o = V(i + 1), m = [(p[0] + o[0]) / 2, (p[1] + o[1]) / 2]; i ? g.quadraticCurveTo(...p, ...m) : g.moveTo(...m); } g.fill(); }
  // Костёр: камни вокруг и пламя гранями. k: 0 едва тлеет, 1 в полную силу
  function fire(g, x, y, k, t) { for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) / 4.5 * Math.PI; if (Math.sin(a) < .3) rock(g, x + Math.cos(a) * 36, y + 6 + Math.sin(a) * 17, .44, i); } const K = .35 + k, f = Math.sin(t * 13) * 3; for (const [c, r] of [['#ff6a3c', 1], ['#ffb52e', .68], ['#fff3a0', .38]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - 20 * r * K, y + 2); g.quadraticCurveTo(x - 26 * r * K, y - 26 * r * K, x + f * r, y - 62 * r * K); g.quadraticCurveTo(x + 26 * r * K, y - 24 * r * K, x + 20 * r * K, y + 2); g.fill(); } for (const d of [-25, 2, 26]) rock(g, x + d, y + 20 - Math.abs(d) * .2, .46, d + 40); }
  return { rnd, lock, clump, cloud, rock, plant, sprite, shore, shift, smooth, cliff, patch, fire, PAL, TW, TH };
})();
