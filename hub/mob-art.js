// Новые местные: Великая Моль, Сквозняк, Голодный Холм. Один рисунок на карту, окно и сцену дружбы. Ужасий живёт в beast-art.js.
// MobArt.draw(g, id, { t, st, look, still }): начало координат между ног, вверх минус, рост около 250. st: want просит, eat жуёт, kind друг. look: куда глядит, −1..1. still: без движения.
// Новый монстр: функция в ALL. На Flutter это CustomPainter: те же Path и Paint. Букв в рисунках нет.
const MobArt = (() => {
  const TAU = Math.PI * 2, P = d => new Path2D(d), lerp = (a, b, k) => a + (b - a) * k, made = {};
  const ink = (g, w = 7) => { g.strokeStyle = INK; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; }, both = (g, p, fill, w = 7) => { ink(g, w * 2); g.stroke(p); g.fillStyle = fill; g.fill(p); };
  const oval = (g, x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); };
  // Глаз. shut: довольная дуга. lid: сколько прикрыто сверху, 0..1
  function eye(g, x, y, r, { look = [0, 0], shut, lid = 0, skin = '#fff', pup = .5 } = {}) {
    ink(g, r * .2); if (shut) { g.lineWidth = r * .3; g.beginPath(); g.moveTo(x - r * .8, y + r * .3); g.quadraticCurveTo(x, y - r * .9, x + r * .8, y + r * .3); return g.stroke(); }
    oval(g, x, y, r, r); g.fillStyle = '#fffdf0'; g.fill(); g.save(); g.clip(); const px = x + look[0] * r * .36, py = y + look[1] * r * .36; g.fillStyle = '#24102e'; oval(g, px, py, r * pup, r * pup); g.fill(); g.fillStyle = '#fff'; oval(g, px - r * .17, py - r * .2, r * .16, r * .16); g.fill();
    if (lid) { g.fillStyle = skin; g.fillRect(x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4 * lid); ink(g, r * .18); g.beginPath(); g.moveTo(x - r * 1.2, y - r * 1.2 + r * 2.4 * lid); g.lineTo(x + r * 1.2, y - r * 1.2 + r * 2.4 * lid); g.stroke(); } g.restore(); ink(g, r * .2); oval(g, x, y, r, r); g.stroke();
  }
  const blush = (g, x, y, r) => { g.fillStyle = '#ff7fb0'; g.globalAlpha = .75; for (const s of [-1, 1]) { oval(g, s * x, y, r, r * .6); g.fill(); } g.globalAlpha = 1; };
  const SOCK = P('M-12 -26H12V4Q12 10 20 12Q34 16 32 26Q30 34 18 34H-2Q-14 34 -14 20Z'), sock = (g, x, y, k, r, c = '#ff5a5f') => { g.save(); g.translate(x, y); g.rotate(r); g.scale(k, k); ink(g, 9); g.stroke(SOCK); g.fillStyle = '#fff1d2'; g.fill(SOCK); g.save(); g.clip(SOCK); g.fillStyle = c; for (const q of [-18, -4, 10]) g.fillRect(-20, q, 60, 7); g.restore(); g.restore(); };

  // ---- Моль: бабушкина шаль с зубами. Голодная тощая и вся в дырках, сытая круглая и в заплатках ----
  const WING = P('M0 0Q20 -96 92 -112Q150 -120 148 -66Q146 -18 96 6Q50 24 0 16Z'), WING2 = P('M0 0Q56 6 92 40Q112 76 74 92Q34 100 8 46Z'), HEAD = P(FLUFF(0, 0, 50, 45, 15, 1.1)), RUFF = P(FLUFF(0, 0, 52, 24, 13, 1.16));
  function moth(g, o) {
    const { t = 0, st } = o, fat = st === 'kind' ? 1 : .08, eat = st === 'eat', w = lerp(33, 60, fat), flap = o.still ? .1 : Math.sin(t * (eat ? 9 : st === 'want' ? 3.4 : 2.2)) * .13, chew = eat && !o.still ? Math.abs(Math.sin(t * 13)) : 0;
    for (const s of [-1, 1]) { g.save(); g.translate(s * w * .5, -112); g.scale(s, 1); g.rotate(-flap);
      for (const [p, c, c2] of [[WING2, '#c99c62', '#b07f47'], [WING, '#e9c88f', '#cfa367']]) { both(g, p, c, 6); g.save(); g.clip(p); g.strokeStyle = c2; g.lineWidth = 4; for (let i = 0; i < 14; i++) for (const q of [-1, 1]) { g.beginPath(); g.moveTo(i * 15 - 30, -130); g.lineTo(i * 15 - 30 + q * 110, 110); g.stroke(); } g.restore(); }
      const holes = [[70, -62, 16], [112, -76, 11], [52, 52, 12], [98, -30, 8]];
      if (st === 'kind') holes.forEach(([x, y, r], i) => { g.save(); g.translate(x, y); g.rotate(i * .7 - .4); g.fillStyle = ['#ff8fb5', '#8fd6ff', '#ffd23f', '#a5e07f'][i]; ink(g, 4); g.beginPath(); g.roundRect(-r * 1.2, -r * 1.1, r * 2.4, r * 2.2, 5); g.fill(); g.stroke(); g.restore(); });
      else for (const [x, y, r] of holes) { oval(g, x, y, r, r * .84, .5); g.fillStyle = '#5b3a55'; g.fill(); ink(g, 4); g.stroke(); g.beginPath(); g.moveTo(x - r * .4, y + r * .8); g.quadraticCurveTo(x - r, y + r * 1.9, x - r * .1, y + r * 2.3); g.lineWidth = 3; g.stroke(); } // нитка висит
      g.restore(); }
    for (const s of [-1, 1]) { ink(g, 13); g.beginPath(); g.moveTo(s * 15, -28); g.lineTo(s * 18, -4); g.lineTo(s * 32, -3); g.stroke(); }
    const BODY = P(FLUFF(0, -84, w, 64, 17, 1.07)); both(g, BODY, '#f6e3bd', 6); g.save(); g.clip(BODY); g.fillStyle = '#d9735f'; for (const y of [-74, -48]) { g.beginPath(); g.moveTo(-80, y); g.quadraticCurveTo(0, y + 18, 80, y); g.lineTo(80, y + 13); g.quadraticCurveTo(0, y + 31, -80, y + 13); g.fill(); } g.restore();
    for (const s of [-1, 1]) { ink(g, 9); const up = eat ? -22 - chew * 8 : 0; g.beginPath(); g.moveTo(s * w * .8, -104); g.quadraticCurveTo(s * (w + 22), -84, s * (eat ? 20 : w * .55), -76 + up * 2.2); g.stroke(); }
    if (st === 'kind') { sock(g, 4, -72, .9, .1, '#5fc6fb'); ink(g, 5); g.beginPath(); g.moveTo(-34, -104); g.lineTo(10, -60); g.moveTo(40, -106); g.lineTo(-2, -62); g.stroke(); } // вяжет обратно
    g.save(); g.translate(0, -136); both(g, RUFF, '#fffaf0', 6); g.restore();
    g.save(); g.translate(0, -178 + chew * 3); g.rotate(o.still || eat ? 0 : Math.sin(t * 1.3) * .05);
    for (const s of [-1, 1]) { ink(g, 7); g.beginPath(); g.moveTo(s * 18, -34); g.quadraticCurveTo(s * 30, -82, s * 74, -88); g.stroke(); g.lineWidth = 5; g.beginPath(); for (let i = 1; i < 7; i++) { const q = i / 6, x = s * lerp(20, 72, q), y = -40 - 48 * Math.sin(q * 1.5); g.moveTo(x, y); g.lineTo(x + s * 6, y - 17); g.moveTo(x, y); g.lineTo(x + s * 13, y + 9); } g.stroke(); }
    both(g, HEAD, '#f6e3bd', 6); const look = o.look || [0, .3], happy = st === 'kind'; for (const s of [-1, 1]) eye(g, s * 23, -8, 21, { look, shut: eat || happy && !o.still && t % 5 < 1.6, lid: happy ? .18 : 0, skin: '#e9c88f', pup: st === 'want' ? .66 : .5 }); blush(g, 37, 16, happy ? 11 : 6);
    if (eat) sock(g, 2, 34, .8, 1.45 + chew * .14); ink(g, 4.5); g.beginPath(); if (happy) { g.moveTo(-17, 17); g.quadraticCurveTo(0, 33, 17, 17); } else { g.moveTo(-12, 20); g.quadraticCurveTo(0, 13 + chew * 9, 12, 20); } g.stroke(); g.fillStyle = '#fff'; for (const s of [-1, 0]) { g.beginPath(); g.roundRect(s * 9, happy ? 24 : 17, 9, 13, 2.5); g.fill(); g.lineWidth = 3; g.stroke(); }
    if (!o.still && st === 'want') { const q = t * .7 % 1; g.fillStyle = '#9fdcff'; oval(g, 20, 30 + q * 34, 4 * (1 - q) + 2, 6 * (1 - q) + 2); g.fill(); ink(g, 2.4); g.stroke(); } g.restore();
  }

  // ---- Сквозняк: пока не завернули, видно только то, что он носит по кругу, и шляпу ----
  const HAT = g => { ink(g, 7); g.fillStyle = '#4a4170'; g.beginPath(); g.moveTo(-34, 0); g.quadraticCurveTo(-38, -48, 0, -48); g.quadraticCurveTo(38, -48, 34, 0); g.closePath(); g.stroke(); g.fill(); g.fillStyle = '#ffb13d'; g.fillRect(-33, -14, 66, 12); g.fillStyle = '#4a4170'; oval(g, 0, 2, 56, 11); g.stroke(); g.fill(); };
  const GUST = P('M-96 0Q-40 -24 10 -6Q60 12 78 -12Q88 -34 66 -40Q46 -42 48 -24'), GHOST = P('M-62 -96Q-64 -190 0 -192Q64 -190 62 -96Q62 -44 84 -14Q60 -20 46 -4Q30 -22 12 0Q-6 -20 -24 -2Q-38 -20 -58 -8Q-50 -44 -62 -96Z');
  function draft(g, o) {
    const { t = 0, st } = o, T = o.still ? .8 : t, look = o.look || [0, 0];
    if (st !== 'kind') {
      const fly = (x, y, k, d) => { g.save(); g.translate(x, y); g.scale(k * d, k); for (const [w, c] of [[17, INK], [8, '#f4fbff']]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(GUST); } g.restore(); };
      fly(-12 + Math.sin(T * 1.7) * 12, -44, .92, 1); fly(16 - Math.sin(T * 1.3) * 14, -92, .78, -1); fly(-4 + Math.sin(T * 1.9 + 2) * 12, -138, .62, 1);
      for (let i = 0; i < 5; i++) { const a = T * 1.5 + i * TAU / 5, x = Math.cos(a) * 86, y = -92 + Math.sin(a) * 26 - i * 9; g.save(); g.translate(x, y); g.rotate(a * 1.4); if (i % 3 === 0) { ink(g, 7); const L = P('M-15 0Q0 -17 15 0Q0 17 -15 0Z'); g.stroke(L); g.fillStyle = '#8ed06a'; g.fill(L); g.lineWidth = 2.5; g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.stroke(); } else if (i % 3 === 1) sock(g, 0, 0, .5, 0, '#5fc6fb'); else { ink(g, 4); oval(g, 0, 0, 10, 10); g.fillStyle = '#ff9fc4'; g.fill(); g.stroke(); g.fillStyle = INK; for (const q of [-3, 3]) { oval(g, q, 0, 1.7, 1.7); g.fill(); } } g.restore(); }
      if (st === 'eat') { g.save(); g.translate(0, -110); g.rotate(T * 5); g.fillStyle = '#fff'; ink(g, 5); g.beginPath(); g.roundRect(-70, -11, 140, 22, 8); g.fill(); g.stroke(); g.restore(); }
      g.save(); g.translate(Math.sin(T * 2.1) * 5, -186 + Math.sin(T * 2.7) * 6); g.rotate(-.16 + Math.sin(T * 1.6) * .07); HAT(g); g.restore(); return;
    }
    const sway = o.still ? .02 : Math.sin(t * 1.8) * .05; g.save(); g.rotate(sway); g.translate(0, o.still ? -6 : -10 - Math.sin(t * 2.2) * 6);
    for (const q of [[9, INK], [0, '#fff']]) { g.strokeStyle = q[1]; g.lineWidth = 22 + q[0]; g.lineCap = 'butt'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(52, -66); g.quadraticCurveTo(96, -88 + Math.sin(T * 3) * 10, 112, -52 + Math.sin(T * 3 + 1) * 10); g.quadraticCurveTo(122, -28, 146, -44 + Math.sin(T * 3 + 2) * 12); g.stroke(); } // хвост размотался
    both(g, GHOST, '#fffdf6', 6); g.save(); g.clip(GHOST); g.strokeStyle = '#c6cde6'; g.lineWidth = 4.5; for (let i = 0; i < 9; i++) { const y = -184 + i * 23, d = i % 2 ? 14 : -12; g.beginPath(); g.moveTo(-90, y + d); g.quadraticCurveTo(0, y + 16, 90, y - d); g.stroke(); } g.setLineDash([5, 7]); ink(g, 3); g.beginPath(); g.moveTo(-20, -62); g.lineTo(-12, -36); g.moveTo(26, -84); g.lineTo(34, -58); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#5d5388'; g.beginPath(); g.ellipse(0, -138, 54, 25, -.06, 0, TAU); g.fill(); ink(g, 5); g.stroke(); g.restore(); // щель, из неё глядят
    for (const s of [-1, 1]) eye(g, s * 22, -138, 18, { look, shut: !o.still && t % 4.6 < 1.1 }); blush(g, 38, -106, 10); ink(g, 5); g.fillStyle = '#5b1233'; g.beginPath(); g.moveTo(-20, -106); g.quadraticCurveTo(0, -98, 20, -106); g.quadraticCurveTo(12, -80, 0, -80); g.quadraticCurveTo(-12, -80, -20, -106); g.fill(); g.stroke();
    g.save(); g.translate(0, -182); g.rotate(-.1); HAT(g); g.restore(); g.restore();
  }

  // ---- Холм: лежит поперёк дороги. Голодный плоский, сытый горой ----
  function hill(g, o) {
    const { t = 0, st } = o, kind = st === 'kind', eat = st === 'eat', growl = o.still || st !== 'want' ? 0 : t % 5 < 1 ? Math.sin(t * 46) * 2.4 : 0, h = (kind ? 190 : 138) + (o.still ? 0 : Math.sin(t * 1.7) * (kind ? 5 : 3)), W = kind ? 158 : 146, chew = eat && !o.still ? Math.abs(Math.sin(t * 9)) : 0;
    g.save(); g.translate(growl, 0); let d = `M${-W - 14} 2`; const n = 13; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n), x = Math.cos(a) * W, y = -Math.pow(Math.sin(a), .72) * h, b = Math.PI * (1 - (i - .5) / n); d += i ? `Q${(Math.cos(b) * W * 1.13).toFixed(1)} ${(-Math.pow(Math.max(0, Math.sin(b)), .72) * h * 1.11).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}` : `L${x.toFixed(1)} 0`; } const BODY = P(d + `L${W + 14} 2Z`);
    both(g, BODY, '#7cb84f', 7); g.save(); g.clip(BODY); g.fillStyle = '#98d065'; oval(g, -20, -h * .82, W * .8, h * .42); g.fill(); g.fillStyle = '#5b9a3c'; oval(g, 0, 12, W * 1.1, 24); g.fill(); g.strokeStyle = '#4b8433'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); for (const [x, y] of [[-108, .3], [-84, .62], [-52, .86], [6, .92], [58, .84], [96, .55], [118, .24], [-122, .14]]) { const X = x * W / 146, Y = -y * h; g.moveTo(X - 9, Y - 9); g.lineTo(X - 2, Y); g.lineTo(X + 3, Y - 13); g.lineTo(X + 6, Y); g.lineTo(X + 13, Y - 8); } g.stroke(); g.restore();
    for (const [x, c] of [[-74, '#fff'], [70, '#ffd0e4']]) { const y = -Math.pow(Math.sqrt(1 - (x / W) ** 2), .72) * h + 2; g.fillStyle = c; ink(g, 3); for (let i = 0; i < 5; i++) { oval(g, x + Math.cos(i * TAU / 5) * 8, y - 8 + Math.sin(i * TAU / 5) * 8, 6, 6); g.fill(); g.stroke(); } g.fillStyle = '#ffc531'; oval(g, x, y - 8, 5, 5); g.fill(); g.stroke(); }
    if (kind) { ink(g, 13); g.beginPath(); g.moveTo(8, -h + 4); g.lineTo(22, -h - 44); g.stroke(); g.strokeStyle = '#cdd6e6'; g.lineWidth = 6; g.stroke(); g.save(); g.translate(25, -h - 56); g.rotate(.28); oval(g, 0, 0, 12, 18); g.fillStyle = '#cdd6e6'; ink(g, 5); g.fill(); g.stroke(); g.restore(); } // ложка воткнута как флаг
    const y = -h * .5, look = o.look || [0, -.3]; for (const s of [-1, 1]) { eye(g, s * 36, y, 22, { look, shut: kind || eat, lid: .42, skin: '#8cc85c' }); if (!kind) { ink(g, 8); g.beginPath(); g.moveTo(s * 18, y - 34); g.lineTo(s * 56, y - 27); g.stroke(); } } if (kind) blush(g, 74, y + 20, 15);
    ink(g, 6); g.fillStyle = '#5b1233'; const m = y + 30; g.beginPath(); if (kind) { g.moveTo(-34, m); g.quadraticCurveTo(0, m + 12, 34, m); g.quadraticCurveTo(22, m + 34, 0, m + 34); g.quadraticCurveTo(-22, m + 34, -34, m); } else { const open = eat ? 8 + chew * 20 : 24; g.ellipse(0, m + 14, 46, open * .8 + 4, 0, 0, TAU); } g.fill(); g.stroke(); g.save(); g.clip(); g.fillStyle = '#ff6f91'; oval(g, 0, m + 34, 28, 14); g.fill(); g.restore();
    if (st === 'want') { const q = o.still ? .4 : t * .5 % 1; g.fillStyle = '#9fdcff'; ink(g, 3.4); g.beginPath(); g.moveTo(34, m + 18); g.quadraticCurveTo(28, m + 30 + q * 10, 36, m + 32 + q * 10); g.quadraticCurveTo(44, m + 30 + q * 10, 40, m + 18); g.fill(); g.stroke(); }
    g.restore();
    if (growl) { ink(g, 6); for (const s of [-1, 1]) for (const r of [0, 18]) { g.beginPath(); g.arc(s * (W - 4 + r), -52, 20, s > 0 ? -.8 : Math.PI - .8, s > 0 ? .8 : Math.PI + .8); g.stroke(); } } // урчит
  }

  const ALL = { moth, draft, hill }, BOX = { moth: [330, 300, 288], draft: [300, 262, 246], hill: [350, 276, 262] };
  const draw = (g, id, o = {}) => { g.save(); g.lineJoin = g.lineCap = 'round'; ALL[id](g, { st: 'want', ...o }); g.restore(); };
  // Готовая картинка для окон. st: want, eat, kind
  function img(id, st = 'want') { const key = id + st; if (made[key]) return made[key]; const [w, h, foot] = BOX[id], c = document.createElement('canvas'), k = .8; c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.scale(k, k); g.translate(w / 2, foot); draw(g, id, { st, still: true }); return made[key] = c.toDataURL(); }
  return { draw, img, sock, ALL, BOX };
})();
