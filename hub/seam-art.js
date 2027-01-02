// Кто и что в большой тайне, кистью: Штопальщик, бумажный капитан и его корабль, жестяная команда, бант, пара носков, стежки, отогнутый край мира, Большая Стирка. Правил нет, слова и события в seam.js.
// Местные и чужие команды сложены из прямых граней: ни шерсти, ни капель. Мохнатые и гладкие уже есть, эти не спутать.
// Начало координат у всех под ногами, вверх минус. talk: говорит, still: замереть, t: время. На Flutter это CustomPainter: те же Path и Paint.
const SeamArt = (() => {
  const TAU = Math.PI * 2, M = new Map(), P = d => M.get(d) || (M.set(d, new Path2D(d)), M.get(d)), rnd = i => { const v = Math.sin(i * 91.7 + 3.1) * 43758.5; return v - Math.floor(v); }, mix = (a, b, q) => a + (b - a) * q, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = q => { q = cl(q); return q * q * (3 - 2 * q); };
  const pen = (g, c = INK, w = 5) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; };
  const F = (g, d, c, w = 5) => { const p = typeof d === 'string' ? P(d) : d; if (w) { pen(g, INK, w); g.stroke(p); } g.fillStyle = c; g.fill(p); if (w) { g.lineWidth = w * .8; g.stroke(p); } }, L = (g, d, c, w) => { pen(g, c, w); g.stroke(P(d)); };
  const limb = (g, pts, c, w) => { for (const [col, k] of [[INK, w + 7], [c, w]]) { pen(g, col, k); g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke(); } };
  const shadow = (g, r, x = 0) => { g.fillStyle = '#33253f3d'; g.beginPath(); g.ellipse(x, 2, r, r * .26, 0, 0, TAU); g.fill(); };
  const RED = '#e8472b', GOLD = '#ffc531';

  // ---- бант: тот же, что на парах носков. open 0..1: развязывается, pull: потянули за правый конец ----
  function bow(g, k = 1, { open = 0, c = RED, tail = 1, t = 0 } = {}) {
    const s = 1 - ease(open * 1.2) * .96, w = Math.sin(t * 2) * 3 * (1 - open), d = open * 90; g.save(); g.scale(k, k);
    F(g, new Path2D(`M-3 4L${-26 + w} ${50 * tail}L${-15 + w} ${46 * tail}L${-8 + w} ${56 * tail}L6 8Z`), '#b8311c', 4.5); F(g, new Path2D(`M3 4L${24 + w} ${46 * tail + d}L${15 + w} ${44 * tail + d}L${8 + w} ${56 * tail + d}L-6 8Z`), '#c93a22', 4.5);
    for (const q of [-1, 1]) { g.save(); g.scale(q * s, 1); F(g, 'M4 0L42 -26L52 -2L44 24Z', c, 4.5); F(g, 'M8 0L34 -11L37 12Z', '#b8311c', 0); L(g, 'M14 -6L40 -19', '#ff8f6e', 4); g.restore(); } if (open < .9) F(g, 'M-10 -10H10L12 10H-12Z', GOLD, 4.5); g.restore();
  }
  // ---- носок для пары: угловатая пятка, полоски ----
  function sock(g, k, a = '#ff7fae', b = '#fffaf0', r = 0) { g.save(); g.rotate(r); g.scale(k, k); const d = 'M-15 -44H15V-2L40 8Q48 22 36 30H-4Q-20 26 -17 8Z'; F(g, d, a, 5); g.save(); g.clip(P(d)); g.fillStyle = b; for (const y of [-44, -24, -4]) g.fillRect(-22, y, 46, 9); g.fillRect(30, 0, 30, 40); g.restore(); pen(g, INK, 4); g.stroke(P(d)); g.restore(); }

  // ---- Штопальщик ----
  // Тонкий, в лубяной накидке, лицо вырезано из дощечки, за спиной игла с красной лентой, на одной ноге носок: второй потерян триста лет назад.
  // up 0: стоит на руках, потому что мир вверх ногами. up 1: мир на месте, стоит на ногах. bust: для портрета, без ног. step: шаг, walk
  const BARK = ['#d7a25c', '#b97f42', '#8e5b30'], SLAT = [-34, -23, -12, 0, 12, 23, 34];
  function mask(g, { talk, t = 0, blink, kind, still }) {
    F(g, 'M-25 -31L-8 -37L10 -37L26 -30L30 -6L21 20L6 33L-7 33L-22 19L-30 -7Z', '#e9c48d', 6); F(g, 'M0 -37L10 -37L26 -30L30 -6L21 20L6 33L0 33Z', '#cf9f63', 0); L(g, 'M-19 -24L-22 -8M-16 14L-9 23M20 -22L23 -8M15 15L9 23', '#9a6a3c', 3.2);
    F(g, 'M-4 -20L5 -20L8 9L0 14L-8 9Z', '#f6dcae', 3.4); // нос клином
    for (const q of [-1, 1]) { g.save(); g.translate(q * 15, -7); g.rotate(q * (kind ? -.12 : .2)); F(g, 'M-9 -5L9 -7L9 6L-8 6Z', '#33253f', 0); if (!blink) { g.fillStyle = '#ffe27a'; g.beginPath(); g.moveTo(-4, -4); g.lineTo(4, -4.5); g.lineTo(4, 4); g.lineTo(-4, 4); g.fill(); g.fillStyle = '#33253f'; g.fillRect(-1.5 + (still ? 0 : Math.sin(t * .9) * 1.4), -3, 3, 6); } g.restore(); }
    L(g, kind ? 'M-26 -19L-8 -22M8 -22L25 -19' : 'M-25 -22L-7 -17M7 -17L24 -22', INK, 4.5); if (talk) F(g, 'M-9 20L9 20L6 29L-6 29Z', '#7a2b22', 3.2); else L(g, kind ? 'M-9 21L-3 25L4 25L9 21' : 'M-8 24L8 24', INK, 4);
    F(g, 'M-27 -32L-7 -39L10 -39L28 -31L25 -24L8 -31L-7 -31L-24 -24Z', RED, 4); // повязка
  }
  function darner(g, { t = 0, up = 0, talk = false, still = false, bust = false, walk = 0, kind = up > .5, arms = 0, step = 0 } = {}) {
    const a = still ? 0 : Math.sin(t * 1.7) * .03, blink = !still && t % 4.1 < .14, q = still ? 0 : Math.sin(t * (walk ? 11 : 2)) * (walk ? 13 : 3); g.save(); if (!bust) shadow(g, 40);
    if (up > .5) { // на ногах: накидка вниз, руки вверх
      g.rotate(a); limb(g, [[-13, -62], [-15, -34], [-13, -4]], '#c98f56', 9); limb(g, [[13, -62], [16, -34], [14, -4]], '#c98f56', 9); F(g, 'M8 -26L23 -26L23 -6L34 0L32 7L8 7Z', '#5fc6fb', 4.5); L(g, 'M10 -18H22M10 -9H22', '#fffaf0', 4); F(g, 'M-20 -6L-6 -6L-4 6L-28 6Z', '#a06a3a', 4.5); if (!bust) needle(g, -1);
      for (const s of [-1, 1]) limb(g, [[s * 22, -128], [s * (40 + arms * 6), -138 - arms * 26], [s * (46 - arms * 8) + q, -160 - arms * 40]], '#c98f56', 9); SLAT.forEach((x, i) => { const w = still ? 0 : Math.sin(t * 2 + i) * 2; F(g, new Path2D(`M${x * .62 - 8} -136L${x * .62 + 8} -136L${x * 1.25 + 10 + w} -58L${x * 1.25 + w} -46L${x * 1.25 - 9 + w} -58Z`), BARK[i % 3], 4.5); }); F(g, 'M-25 -140L25 -140L28 -126L-28 -126Z', RED, 4.5); g.translate(0, -172); g.scale(1.02, 1.02); mask(g, { talk, t, blink, kind, still }); return g.restore();
    }
    // на руках: ладони на земле, лицо вверх тормашками, накидка свисает к голове, ноги в небе
    const sway = a * 1.4; g.rotate(sway); const hx = walk ? q : 0; if (!bust) { limb(g, [[-9, -128], [-20, -156 - q * .3], [-10, -184]], '#c98f56', 9); limb(g, [[9, -128], [22, -152 + q * .3], [20, -182]], '#c98f56', 9); g.save(); g.translate(20, -182); F(g, 'M-9 22L8 22L9 -2L24 -10L20 -18L-9 -16Z', '#5fc6fb', 4.5); L(g, 'M-7 12H7M-7 3H7', '#fffaf0', 4); g.restore(); F(g, 'M-20 -182L-2 -182L-5 -194L-26 -192Z', '#a06a3a', 4.5); }
    if (!bust) needle(g, 1); for (const s of [-1, 1]) { const x = s * 34 + hx * s * .6; limb(g, [[s * 17, -86], [s * 37, -48], [x, -6]], '#c98f56', 10); F(g, new Path2D(`M${x - 12} -8L${x + 11} -8L${x + 15} 2L${x + 6} 5L${x - 14} 5L${x - 17} -1Z`), '#e0ad73', 4.5); L(g, `M${(x - 5).toFixed(1)} -4V3M${(x + 4).toFixed(1)} -4V3`, INK, 2.6); }
    g.save(); g.translate(0, -52); g.rotate(Math.PI + sway); mask(g, { talk, t, blink, kind, still }); g.restore();
    SLAT.forEach((x, i) => { const w = still ? 0 : Math.sin(t * 2 + i) * 2.4, far = Math.abs(x) / 34, y = -80 + far * 22; F(g, new Path2D(`M${x * .5 - 8} -134L${x * .5 + 8} -134L${x * 1.3 + 10 + w} ${y - 10}L${x * 1.3 + w} ${y + 3}L${x * 1.3 - 9 + w} ${y - 10}Z`), BARK[i % 3], 4.5); }); F(g, 'M-22 -140L22 -140L24 -127L-24 -127Z', RED, 4.5); g.restore();
  }
  function needle(g, s) { g.save(); g.translate(0, s > 0 ? -104 : -100); g.rotate(.75); g.lineJoin = 'round'; F(g, 'M-5 -84Q0 -92 5 -84L4 62L0 82L-4 62Z', '#dfe8ee', 4.5); L(g, 'M0 -78V-64', INK, 4); L(g, 'M0 -72Q34 -84 42 -58Q48 -38 66 -48', INK, 8.5); L(g, 'M0 -72Q34 -84 42 -58Q48 -38 66 -48', RED, 4); g.restore(); }

  // ---- бумажный капитан: сложен из чертежа, лицо нарисовано ручкой ----
  const BLUE = '#8fb6e8';
  function paper(g, { t = 0, talk = false, still = false, bust = false } = {}) {
    const a = still ? 0 : Math.sin(t * 2.2) * .03, w = still ? 0 : Math.sin(t * 3) * 3, hide = still ? 0 : t % 3.9 < .13; g.save(); if (!bust) shadow(g, 42); g.rotate(a);
    F(g, 'M-20 -40L-8 -40L-6 0L-30 2L-26 -6L-18 -8Z', '#dfe9f6', 4.5); F(g, 'M20 -40L8 -40L6 0L30 2L26 -6L18 -8Z', '#c8d8ec', 4.5); // ноги гармошкой
    F(g, new Path2D(`M-36 -92L-62 ${-70 + w}L-54 ${-46 + w}L-46 ${-64 + w}L-28 -72Z`), '#dfe9f6', 4.5); F(g, new Path2D(`M36 -92L64 ${-106 - w}L74 ${-130 - w}L58 ${-122 - w}L30 -104Z`), '#c8d8ec', 4.5);
    F(g, 'M-38 -104L38 -104L26 -36L0 -26L-26 -36Z', '#fdfdff', 5.5); F(g, 'M0 -104L38 -104L26 -36L0 -26Z', '#d3e0f1', 0); L(g, 'M-28 -90H-6M-25 -76H-6M-22 -62H-6M-16 -102V-44', BLUE, 2.4); L(g, 'M8 -84L26 -70L10 -56', '#6f97cc', 3);
    F(g, 'M-36 -152L36 -156L42 -112L0 -96L-42 -112Z', '#fdfdff', 5.5); F(g, 'M0 -154L36 -156L42 -112L0 -96Z', '#e3ecf8', 0); L(g, 'M-33 -140H-25M-37 -122H-29M33 -142H27M38 -122H31', BLUE, 2.4);
    for (const s of [-1, 1]) { pen(g, '#2c4a86', 4.2); g.beginPath(); if (hide) { g.moveTo(s * 15 - 6, -128); g.lineTo(s * 15 + 6, -128); } else { g.moveTo(s * 15 - 6, -134); g.lineTo(s * 15 + 6, -123); g.moveTo(s * 15 + 6, -134); g.lineTo(s * 15 - 6, -123); } g.stroke(); } // глаза крестиками от ручки
    if (talk) F(g, 'M-10 -114L10 -114L0 -103Z', '#2c4a86', 0); else L(g, 'M-9 -110L-3 -113L3 -109L9 -112', '#2c4a86', 3.6);
    F(g, 'M-54 -150L54 -156L34 -174L0 -210L-30 -172Z', '#fdfdff', 5.5); F(g, 'M0 -210L34 -174L54 -156L4 -153Z', '#c8d8ec', 0); L(g, 'M0 -208L2 -154M-30 -172L34 -174', '#9db7da', 3); F(g, 'M-5 -182L5 -182L8 -168L-7 -167Z', RED, 3); g.restore();
  }
  // Их корабль: open 0 смятый комок, 1 бумажный пароход
  const BALL = Array.from({ length: 15 }, (_, i) => { const a = i / 15 * TAU, r = .8 + rnd(i) * .32; return [Math.cos(a) * 92 * r, -74 + Math.sin(a) * 74 * r]; }), BOAT = [[150, -66], [112, 0], [74, 2], [30, 2], [-10, 2], [-60, 2], [-112, 0], [-150, -66], [-106, -58], [-62, -66], [-34, -104], [0, -196], [34, -104], [62, -66], [106, -58]];
  function ship(g, { open = 1, t = 0, still = false, glow = 0 } = {}) {
    const e = ease(open), pts = BALL.map((p, i) => [mix(p[0], BOAT[i][0], e), mix(p[1], BOAT[i][1], e)]), r = still || open >= 1 ? 0 : Math.sin(t * 13) * .02 * (t % 2.4 < .5 ? 1 : .15), d = new Path2D(); shadow(g, mix(86, 140, e)); g.save(); g.rotate(r); pts.forEach((p, i) => d[i ? 'lineTo' : 'moveTo'](...p)); d.closePath(); F(g, d, '#fbfcff', 7); g.save(); g.clip(d);
    for (let i = 0; i < 15; i++) { const a = pts[i], b = pts[(i + 1) % 15], m = [mix(0, 0, e) + (rnd(i) - .5) * 60 * (1 - e), mix(-74, -52, e) + (rnd(i + 9) - .5) * 46 * (1 - e)]; g.fillStyle = ['#ffffff', '#d5e1f2', '#eaf1fa', '#bfd1ea'][i % 4]; g.globalAlpha = mix(1, .55, e); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...m); g.fill(); pen(g, '#9db7da', 2.5); g.stroke(); } g.globalAlpha = 1;
    g.strokeStyle = BLUE; g.lineWidth = 2; g.globalAlpha = .7 * e; g.beginPath(); for (let x = -140; x < 150; x += 20) { g.moveTo(x, -200); g.lineTo(x, 4); } for (let y = -190; y < 4; y += 20) { g.moveTo(-150, y); g.lineTo(150, y); } g.stroke(); g.globalAlpha = 1; g.restore(); pen(g, INK, 5.5); g.stroke(d);
    if (e > .8) { g.globalAlpha = (e - .8) * 5; L(g, 'M-108 -58L-62 -66L62 -66L108 -58', INK, 4.5); for (const x of [-52, 0, 52]) { F(g, new Path2D(`M${x - 12} -44L${x + 12} -44L${x + 12} -22L${x - 12} -22Z`), '#2c4a86', 4); } g.globalAlpha = 1; } else if (open < .3) { for (const x of [-16, 14]) { g.fillStyle = '#33253f'; g.beginPath(); g.moveTo(x - 9, -64); g.lineTo(x + 9, -67); g.lineTo(x + 6, -52); g.lineTo(x - 7, -52); g.fill(); if (t % 3.3 > .2) { g.fillStyle = '#ffe27a'; g.fillRect(x - 3, -62, 5, 7); } } } g.restore();
  }

  // ---- жестяная команда: крашеные коробочки на пружине, ключ в спине ----
  // wind 0..1: сколько завода. key: угол ключа. i: который из них
  const TIN = [['#e8472b', '#b8311c', '#ffc531'], ['#2f8f9d', '#1f6672', '#ffd98a'], ['#5b6fb8', '#3f4f8c', '#ff9f7a']];
  function key(g, x, y, k, a) { g.save(); g.translate(x, y); g.scale(k, k); F(g, 'M-4 -5H22V5H-4Z', '#c9a24a', 4); g.translate(26, 0); g.scale(1, Math.cos(a) * .86 + (Math.cos(a) < 0 ? -.14 : .14)); F(g, 'M0 -7L8 -30L32 -34L40 -18L26 0L40 18L32 34L8 30L0 7Z', '#ffd45e', 5); F(g, 'M14 -11L26 -23L30 -17L20 -4ZM14 11L26 23L30 17L20 4Z', '#8a6a1e', 3); g.restore(); }
  function tin(g, { t = 0, talk = false, still = false, bust = false, wind = 1, keyA = null, i = 0 } = {}) {
    const on = wind > .95 && !still, [A, B, C] = TIN[i % 3], j = on ? Math.sign(Math.sin(t * 7 + i)) * 2 : 0, arm = on ? Math.sign(Math.sin(t * 3.5 + i * 2)) * 9 : 0, droop = (1 - ease(wind)) * .16, a = keyA ?? (on ? t * 2.4 : 0); g.save(); if (!bust) shadow(g, 42);
    F(g, 'M-24 -30H-6V-6L-4 2H-32V-6L-24 -8Z', '#4a4658', 4.5); F(g, 'M6 -30H24V-8L32 -6V2H4L6 -6Z', '#3a3748', 4.5); key(g, 30, -66, .9, a); g.translate(0, j);
    F(g, new Path2D(`M-34 -90L-52 ${-72 + arm}L-50 ${-44 + arm}L-40 ${-44 + arm}L-30 -74Z`), B, 4.5); F(g, 'M-34 -98H34L38 -30H-38Z', A, 5.5); F(g, 'M8 -98H34L38 -30H10Z', B, 0); F(g, 'M-38 -44H38V-34H-38Z', C, 4); L(g, 'M-26 -88V-54', '#ffffffaa', 4.5); for (const y of [-86, -72, -58]) F(g, new Path2D(`M-5 ${y - 4}H5V${y + 4}H-5Z`), C, 3);
    F(g, new Path2D(`M34 -92L54 ${-94 - arm}L62 ${-118 - arm}L52 ${-122 - arm}L36 -104Z`), A, 4.5); pen(g, INK, 9); g.beginPath(); for (let k = 0; k < 4; k++) g.lineTo(k % 2 ? 9 : -9, -98 - k * 5); g.stroke(); pen(g, '#c8d2de', 4); g.stroke(); // шея на пружине
    g.translate(0, -114); g.rotate(droop + (on ? Math.sin(t * 7 + i) * .035 : 0)); F(g, 'M-31 -52H31L34 0H-34Z', '#ffe3c2', 5.5); F(g, 'M10 -52H31L34 0H12Z', '#f0c39c', 0); F(g, 'M-36 -58H36V-48H-36Z', B, 4.5); F(g, i % 3 === 1 ? 'M-20 -58L-14 -82H14L20 -58Z' : i % 3 ? 'M-26 -58L-26 -74L26 -74L26 -58Z' : 'M-24 -58L-16 -96H16L24 -58Z', A, 5); L(g, 'M-13 -66L-10 -76', '#ffffffaa', 4);
    for (const s of [-1, 1]) { F(g, new Path2D(`M${s * 14 - 8} -36H${s * 14 + 8}V-20H${s * 14 - 8}Z`), '#fff', 3.6); const shut = wind < .5 || on && t % 3.1 < .12; g.fillStyle = INK; shut ? g.fillRect(s * 14 - 8, -30, 16, 4) : g.fillRect(s * 14 - 3, -33, 6, 9); g.fillStyle = '#ff7f6e'; g.fillRect(s * 22 - 5, -16, 10, 6); }
    const o = talk ? 8 : 0; L(g, `M-13 -14V${-2 + o}M13 -14V${-2 + o}`, INK, 3.4); F(g, new Path2D(`M-12 -14H12V${-4 + o}H-12Z`), o ? '#7a2b22' : '#fffaf0', 3.4); if (!o) L(g, 'M-4 -14V-4M4 -14V-4', INK, 2.4); g.restore();
  }

  // ---- стежки по земле у корабля. cut 0..1: сколько уже распорото ----
  function stitches(g, pts, cut, t = 0) { const n = pts.length; pts.forEach(([x, y, a], i) => { const gone = cut * n - i; g.save(); g.translate(x, y); g.rotate(a); g.scale(1.3, 1.45); if (gone > 0) { const q = Math.min(1, gone * .7); if (q >= 1) { F(g, 'M-26 -3L-18 -6L-16 3L-24 5ZM17 -5L25 -3L24 5L16 3Z', '#8f6a45', 0); } else { g.translate(0, -46 * Math.sin(q * Math.PI)); g.rotate(q * 3 * (i % 2 ? 1 : -1)); g.globalAlpha = 1 - q; L(g, 'M-20 0Q0 -14 22 2', INK, 11); L(g, 'M-20 0Q0 -14 22 2', RED, 6); } } else { F(g, 'M-26 -4H-16V5H-26ZM16 -4H26V5H16Z', '#6b4a33', 0); const w = i === Math.floor(cut * n) ? Math.sin(t * 9) * 3 : 0; L(g, `M-21 0Q0 ${(-15 + w).toFixed(1)} 21 0`, INK, 12); L(g, `M-21 0Q0 ${(-15 + w).toFixed(1)} 21 0`, RED, 7); L(g, `M-12 -6Q0 ${(-13 + w).toFixed(1)} 8 -8`, '#ff9a7c', 2.6); } g.restore(); }); }

  // ---- отогнутый лист: весь экран это ткань мира. Нижний правый угол поднят к точке (x, y) ----
  // under(g): что открылось под листом, front(g): что на обороте. Ответ: линия сгиба или null
  const half = (poly, a, b, c) => { const out = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], u = a * p[0] + b * p[1] - c, v = a * q[0] + b * q[1] - c; if (u >= 0) out.push(p); if (u * v < 0) { const k = u / (u - v); out.push([mix(p[0], q[0], k), mix(p[1], q[1], k)]); } } return out; }, path = pts => { const p = new Path2D(); pts.forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](...q)); p.closePath(); return p; };
  function curl(g, w, h, x, y, { under, front, top }) {
    const nx = w - x, ny = h - y, len = Math.hypot(nx, ny); if (len < 4) return top?.(g), null; const a = nx / len, b = ny / len, c = a * (x + w) / 2 + b * (y + h) / 2, screen = [[0, 0], [w, 0], [w, h], [0, h]], gone = half(screen, a, b, c); if (gone.length < 3) return top?.(g), null;
    if (top) { const rest = half(screen, -a, -b, -c); if (rest.length > 2) { g.save(); g.clip(path(rest)); top(g); g.restore(); } } if (under) { g.save(); g.clip(path(gone)); under(g); g.restore(); } const back = gone.map(([p, q]) => { const d = 2 * (a * p + b * q - c); return [p - a * d, q - b * d]; }), B = path(back); g.save(); g.shadowColor = '#120a24aa'; g.shadowBlur = 34; g.shadowOffsetX = a * 10; g.shadowOffsetY = b * 10; g.fillStyle = '#7fc35e'; g.fill(B); g.restore();
    g.save(); g.clip(B); front(g); const R = Math.min(len / 2, 150), cx = a * c, cy = b * c, q = g.createLinearGradient(cx, cy, cx - a * R, cy - b * R); q.addColorStop(0, '#12351f88'); q.addColorStop(.18, '#ffffff55'); q.addColorStop(.42, '#ffffff00'); q.addColorStop(1, '#12351f22'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.restore();
    pen(g, INK, 5); g.stroke(B); // шов по краю: красная нитка
    pen(g, RED, 5); g.setLineDash([16, 13]); const inn = back.map(([p, q]) => { const mx = back.reduce((s, v) => s + v[0], 0) / back.length, my = back.reduce((s, v) => s + v[1], 0) / back.length, d = Math.hypot(mx - p, my - q) || 1; return [p + (mx - p) / d * 16, q + (my - q) / d * 16]; }); g.stroke(path(inn)); g.setLineDash([]); return [a, b, c];
  }
  // Лицевая сторона мира: обычная трава с ромашками. Никакой шерсти
  function meadow(g, w, h) { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#a6d977'); q.addColorStop(1, '#6db557'); g.fillStyle = q; g.fillRect(0, 0, w, h); pen(g, '#4f9a45', 2.6); g.beginPath(); for (let i = 0; i < w * h / 900; i++) { const x = rnd(i) * w, y = rnd(i + 999) * h; g.moveTo(x, y); g.lineTo(x - 3, y - 9); g.moveTo(x + 3, y); g.lineTo(x + 6, y - 11); } g.stroke(); for (let i = 0; i < w * h / 9000; i++) daisy(g, rnd(i + 50) * w, rnd(i + 850) * h, .8 + rnd(i) * .5); }
  function daisy(g, x, y, k) { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); g.beginPath(); g.moveTo(-2, -3); g.lineTo(-3.6, -11); g.lineTo(0, -13); g.lineTo(3.6, -11); g.lineTo(2, -3); g.fill(); } g.fillStyle = '#f2b632'; g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fill(); g.restore(); }
  // Под миром: вода Большой Стирки
  function water(g, w, h, t) { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#234a8c'); q.addColorStop(1, '#0f1f52'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { pen(g, ['#4f86cf', '#86c5ea', '#2f62b0'][i % 3], 7); g.beginPath(); for (let x = -30; x <= w + 30; x += 30) { const y = h * (.1 + i * .11) + Math.sin(x * .018 + t * 1.6 + i) * 16; x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); } }

  // ---- Большая Стирка: крышка в небе, за стеклом крутятся вода и чужие носки. near 0..1 ----
  const foam = (g, x, y, r, s) => { const d = new Path2D(); for (let i = 0; i <= 9; i++) { const a = i / 9 * TAU, b = a + TAU / 18, q = r * (.82 + rnd(i % 9 + s) * .3); i ? d.quadraticCurveTo(...c0, x + Math.cos(a) * q * .8, y + Math.sin(a) * q * .7) : d.moveTo(x + Math.cos(a) * q * .8, y + Math.sin(a) * q * .7); var c0 = [x + Math.cos(b) * q * 1.25, y + Math.sin(b) * q * 1.1]; } return d; };
  function wash(g, w, h, t, near, still) {
    const R = Math.min(w * .46, h * .3) * (.55 + near * .6), x = w / 2, y = mix(-R * .9, R * .78, ease(near)) + 20, T = still ? 1 : t; g.save(); g.fillStyle = `rgba(22,20,70,${.5 * near})`; g.fillRect(0, 0, w, h);
    F(g, new Path2D(`M${x - R * 1.5} ${-R * 3}H${x + R * 1.5}L${x + R * 1.3} ${y + R * 1.06}L${x + R * 1.1} ${y + R * 1.22}H${x - R * 1.1}L${x - R * 1.3} ${y + R * 1.06}Z`), '#dfe6f2', 8); F(g, new Path2D(`M${x + R * .9} ${-R * 3}H${x + R * 1.5}L${x + R * 1.3} ${y + R * 1.06}L${x + R * 1.1} ${y + R * 1.22}H${x + R * .8}Z`), '#b9c5dc', 0);
    g.beginPath(); g.arc(x, y, R * 1.04, 0, TAU); g.fillStyle = '#8b98b8'; g.fill(); pen(g, INK, 8); g.stroke(); g.beginPath(); g.arc(x, y, R * .84, 0, TAU); g.save(); g.clip(); water(g, w, h, T); g.translate(x, y); g.rotate(T * 1.7);
    for (let i = 0; i < 5; i++) { pen(g, ['#86c5ea', '#d8f1ff', '#4f86cf'][i % 3], R * .09); g.beginPath(); for (let a = 0; a < 4.4; a += .3) { const r = R * (.08 + a * .17); g.lineTo(Math.cos(a + i * 1.257) * r, Math.sin(a + i * 1.257) * r); } g.stroke(); } for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * 1.05); g.translate(R * (.36 + rnd(i) * .28), 0); sock(g, R * .0048, ['#ff7fae', '#ffc531', '#5fc6fb', '#9be08a', '#c9a4ff', '#e8472b'][i], '#fffaf0', i * 2); g.restore(); } g.restore();
    g.beginPath(); g.arc(x, y, R * .84, 0, TAU); pen(g, INK, 7); g.stroke(); pen(g, '#ffffffbb', R * .06); g.beginPath(); g.arc(x, y, R * .72, 3.5, 4.5); g.stroke(); F(g, new Path2D(`M${x + R * .96} ${y - R * .2}L${x + R * 1.2} ${y - R * .13}V${y + R * .13}L${x + R * .96} ${y + R * .2}Z`), '#dfe6f2', 6);
    for (let i = 0; i < 16; i++) { const a = i / 15, q = still ? .4 : (t * .35 + rnd(i)) % 1, d = foam(g, x + (a - .5) * w * 1.25 + Math.sin(t + i) * 8, y + R * 1.12 + q * h * .2 * near, (22 + rnd(i + 4) * 30) * (1 - q * .5), i); g.globalAlpha = (1 - q) * near; pen(g, INK, 7); g.stroke(d); g.fillStyle = i % 2 ? '#fff' : '#dff0ff'; g.fill(d); } g.restore();
  }
  // Палец-подсказка, тот же, что по всей игре
  const pics = {}, img = (id, draw, w = 300, h = 300) => { if (pics[id]) return pics[id]; const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return pics[id] = c.toDataURL(); };
  const at = (k, x, y, f) => g => { g.translate(x, y); g.scale(k, k); f(g); };
  const icon = (id, up) => img(id + (up ? 'u' : ''), { knot: at(2.3, 150, 120, g => bow(g, 1)), paper: at(1, 150, 250, g => ship(g, { open: 1, still: true })), sewn: at(2.6, 150, 160, g => { stitches(g, [[-30, -18, .1], [28, -4, .1], [-18, 30, .1]], 0); }), edge: g => { meadow(g, 300, 300); g.globalCompositeOperation = 'destination-in'; g.fill(P('M30 60Q150 10 270 50L250 250Q120 280 40 240Z')); g.globalCompositeOperation = 'source-over'; pen(g, INK, 9); g.stroke(P('M30 60Q150 10 270 50L250 250Q120 280 40 240Z')); pen(g, RED, 9); g.setLineDash([24, 20]); g.stroke(P('M54 80Q150 36 248 72L232 228Q120 252 60 218Z')); }, clock: at(1.35, 130, 268, g => tin(g, { still: true })), pairs: g => { g.save(); g.translate(108, 160); sock(g, 2.1, '#5fc6fb', '#fffaf0', .2); g.restore(); g.save(); g.translate(196, 166); sock(g, 2.1, '#5fc6fb', '#fffaf0', -.16); g.restore(); g.translate(150, 74); bow(g, 1.5); }, wash: g => { g.beginPath(); g.roundRect(8, 8, 284, 284, 50); g.clip(); wash(g, 300, 300, 1, 1, true); }, turn: g => { g.beginPath(); g.roundRect(8, 8, 284, 284, 50); g.save(); g.clip(); g.fillStyle = '#a893cf'; g.fillRect(0, 0, 300, 300); curl(g, 300, 300, 70, 80, { under: q => meadow(q, 300, 300), front: q => meadow(q, 300, 300) }); g.restore(); pen(g, INK, 9); g.stroke(); }, darner: at(1.35, 150, 285, g => darner(g, { still: true, up: up ? 1 : 0 })), tin: at(1.35, 130, 268, g => tin(g, { still: true })), captain: at(1.3, 150, 285, g => paper(g, { still: true })) }[id]);
  const WHO = { darner: [darner, 3.15, 0], paper: [paper, 2.6, 46], tin: [tin, 2.6, 46] };
  // Портрет для разговора, кадр 440×440
  function face(g, who, { t, talk, calm, up }) { const [f, k, dy] = WHO[who]; g.save(); g.translate(220, 438); const q = who === 'darner' && up ? 2.55 : k; g.scale(q, q); g.translate(0, who === 'darner' && up ? 42 : dy); f(g, { t, talk, still: calm, bust: true, up: up ? 1 : 0, kind: up }); g.restore(); }
  return { bow, sock, darner, paper, ship, tin, key, stitches, curl, meadow, daisy, water, wash, icon, face, WHO, ease, rnd, F, L, pen, shadow };
})();
