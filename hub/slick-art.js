// Гладкие: куст с глазами, три капли в носках игрока и нелепые вещи. Один рисунок на карту, окно, полёт и сцену. Буквы в рисунках не пишем.
// SlickArt.bush(g, { t, st, still, wob }): начало координат под кустом, вверх минус, рост около 210. st: bush прячутся, rest примеряют, post из куста торчит рука в носке, home в нём дверца и никого. wob: тряска 0..1, думает.
// SlickArt.drop(g, i, { t, look, lean, still, shut, blink, cold }): капля номер i (0 старшая, 1 широкая, 2 маленькая), начало под ней. cold: без носков, синяя.
// Для сцен и полёта все трое стоят в MobArt под именем slick. На Flutter это CustomPainter: те же Path и Paint.
const SlickArt = (() => {
  const TAU = Math.PI * 2, P = d => new Path2D(d), made = {}, ink = (g, w = 7) => { g.strokeStyle = INK; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; }, both = (g, p, c, w = 6) => { ink(g, w * 2); g.stroke(p); g.fillStyle = c; g.fill(p); }, oval = (g, x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); };
  // ---- капля ----
  // w: полуширина, h: рост, tip: куда загнулась макушка, skin: кожа, lite: блик, knit: носок снизу, hat: носок сверху или null
  const WHO = [
    { w: 47, h: 172, tip: 13, skin: '#ffd3bd', dark: '#f3b49a', knit: ['#ff5a5f', '#fff1d2'], hat: null },
    { w: 62, h: 122, tip: -12, skin: '#ffc4c0', dark: '#ee9f9d', knit: ['#3f8fe0', '#fff1d2'], hat: null },
    { w: 37, h: 88, tip: 8, skin: '#ffe2bf', dark: '#f0c08e', knit: ['#8a63d2', '#ffe08a'], hat: ['#2fae7d', '#fff1d2'] },
  ];
  const BODY = WHO.map(({ w, h, tip }) => P(`M${tip} ${-h}C${tip * .2 + w * .34} ${-h * .8} ${w} ${-h * .62} ${w} ${-h * .3}C${w} ${-h * .06} ${w * .62} 0 0 0C${-w * .62} 0 ${-w} ${-h * .06} ${-w} ${-h * .3}C${-w} ${-h * .62} ${tip * .2 - w * .34} ${-h * .8} ${tip} ${-h}Z`));
  // Носок вместо штанов: капля стоит в нём целиком, а пятка и мысок едут впереди
  const PANTS = WHO.map(({ w, h }) => P(`M${-w - 5} ${-h * .36}Q0 ${-h * .28} ${w + 5} ${-h * .36}L${w + 4} ${-h * .2}Q${w + 30} ${-h * .16} ${w + 27} ${-4}Q${w + 20} 6 ${w * .5} 5H${-w * .5}Q${-w - 6} 4 ${-w - 5} ${-h * .36}Z`));
  const stripes = (g, p, [a, b], y0, y1, step = 17) => { both(g, p, b); g.save(); g.clip(p); g.fillStyle = a; for (let y = y0; y < y1; y += step) g.fillRect(-140, y, 300, step * .56); g.restore(); };
  function drop(g, i, { t = 0, look = [0, 0], lean = 0, still, shut, cold, dir = 1 } = {}) {
    const q = WHO[i], { w, h } = q, wob = still ? 0 : Math.sin(t * 1.5 + i * 2.1) * .02; g.save(); g.scale(dir, 1); g.rotate(lean); g.scale(1 + wob, 1 - wob);
    both(g, BODY[i], cold ? '#bcd9f5' : q.skin); g.save(); g.clip(BODY[i]); g.fillStyle = cold ? '#93bce4' : q.dark; g.globalAlpha = .55; oval(g, -w * .75, -h * .2, w * .62, h * .5, .2); g.fill(); g.globalAlpha = 1; g.restore();
    g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * .42, -h * .69); g.quadraticCurveTo(w * .68, -h * .58, w * .7, -h * .47); g.stroke(); g.fillStyle = '#fff'; oval(g, w * .3, -h * .78, 4, 4); g.fill(); // блеск: гладкий, хоть смотрись
    if (!cold) { stripes(g, PANTS[i], q.knit, -h * .36 + 6, 8); ink(g, 4); g.beginPath(); g.moveTo(-w - 2, -h * .3); g.quadraticCurveTo(0, -h * .22, w + 2, -h * .3); g.stroke(); }
    if (q.hat && !cold) { const H = P(`M${-w * .8} ${-h * .66}Q0 ${-h * .84} ${w * .8} ${-h * .66}Q${w * .74} ${-h * 1.1} 6 ${-h * 1.2}Q${-w * .9} ${-h * 1.34} ${-w * 1.16} ${-h * .98}Q${-w * .9} ${-h * .9} ${-w * .6} ${-h * 1}Q${-w * .8} ${-h * .86} ${-w * .8} ${-h * .66}Z`); stripes(g, H, q.hat, -h * 1.3, -h * .6, 14); }
    // Лицо маленькое и серьёзное: два тёмных глаза без белков. У мохнатиков и монстров глаза большие и белые
    const ey = -h * (i === 2 ? .5 : .5), dx = w * .3, lx = look[0] * 5, ly = look[1] * 4, closed = shut || !still && (t + i * 1.7) % 5.3 < .16; for (const s of [-1, 1]) { const x = s * dx + lx; if (closed) { ink(g, 4); g.beginPath(); g.moveTo(x - 6, ey + ly); g.quadraticCurveTo(x, ey + ly + 5, x + 6, ey + ly); g.stroke(); } else { g.fillStyle = INK; oval(g, x, ey + ly, 6, 8.5); g.fill(); g.fillStyle = '#fff'; oval(g, x + 2, ey + ly - 3, 2.2, 2.6); g.fill(); } }
    g.fillStyle = cold ? '#7fa9dd' : '#ff8f9c'; g.globalAlpha = .6; for (const s of [-1, 1]) { oval(g, s * dx * 1.9 + lx, ey + 12, 7, 4.5); g.fill(); } g.globalAlpha = 1; ink(g, 4); g.beginPath(); g.moveTo(lx - 6, ey + 15 + ly); g.lineTo(lx + 6, ey + 15 + ly); g.stroke();
    if (i === 0 && !cold) { g.fillStyle = '#ffcf3f'; ink(g, 3.4); for (const k of [0, 1]) { oval(g, -7 + k * 15, -h * .36 + 1, 5, 5); g.fill(); g.stroke(); } } // пуговицы старшего
    g.restore();
  }
  // ---- куст ----
  const LEAF = [[0, -92, 104, 84, 19, '#2f8f76'], [-58, -62, 62, 56, 14, '#37a184'], [62, -58, 60, 54, 14, '#37a184'], [4, -128, 66, 50, 14, '#43b394']].map(([x, y, a, b, n, c]) => [P(FLUFF(x, y, a, b, n, 1.13)), c]), DARK = P(FLUFF(0, -74, 74, 44, 13, 1.1)), DARK2 = P('M-31 -4V-62Q-30 -98 0 -98Q30 -98 31 -62V-4Z');
  const PAIRS = [[-34, -84, 10], [30, -94, 12], [2, -56, 8.5]];
  function bush(g, { t = 0, st = 'bush', still, wob = 0 } = {}) {
    const sway = still ? 0 : Math.sin(t * .9) * .012 + Math.sin(t * 26) * .035 * wob; g.save(); g.transform(1, 0, sway * 2, 1, 0, 0); g.scale(1 + Math.abs(sway) * .6, 1);
    ink(g, 12); for (const x of [-26, 4, 30]) { g.beginPath(); g.moveTo(x, -34); g.lineTo(x * 1.1, -2); g.stroke(); } g.strokeStyle = '#a8713f'; g.lineWidth = 5; for (const x of [-26, 4, 30]) { g.beginPath(); g.moveTo(x, -34); g.lineTo(x * 1.1, -2); g.stroke(); }
    for (const [p] of LEAF) { ink(g, 13); g.stroke(p); } for (const [p, c] of LEAF) { g.fillStyle = c; g.fill(p); }
    g.strokeStyle = '#1f6f5c'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); for (const [x, y] of [[-84, -84], [-60, -126], [-18, -158], [34, -154], [74, -112], [92, -70], [-92, -44], [86, -34]]) { g.moveTo(x - 8, y - 4); g.quadraticCurveTo(x, y + 7, x + 9, y - 4); } g.stroke();
    for (const [x, y] of [[-72, -104], [52, -134], [88, -52]]) { oval(g, x, y, 8, 8); g.fillStyle = '#ff7fae'; ink(g, 4); g.fill(); g.stroke(); }
    if (st === 'home') { ink(g, 7); g.fillStyle = '#15453b'; g.fill(DARK2); g.stroke(DARK2); g.fillStyle = '#ffe9a8'; g.globalAlpha = .9; oval(g, 0, -62, 15, 15); g.fill(); g.globalAlpha = 1; }
    else {
      g.fillStyle = '#15453b'; g.fill(DARK); const sly = still ? 0 : Math.sin(t * .6) * .8, n = st === 'post' ? 1 : 3; // глядят спокойно, моргают по очереди и редко
      for (let i = 0; i < n; i++) { const [x, y, r] = PAIRS[i], shut = st === 'rest' && i !== 1 || !still && (t + i * 1.9) % 6 < .2; for (const s of [-1, 1]) { const ex = x + s * r * 1.15; if (shut) { g.strokeStyle = '#ffe9d6'; g.lineWidth = 4; g.beginPath(); g.moveTo(ex - r * .7, y); g.quadraticCurveTo(ex, y + 5, ex + r * .7, y); g.stroke(); } else { oval(g, ex, y, r, r * 1.08); g.fillStyle = '#fff'; g.fill(); g.fillStyle = INK; oval(g, ex + sly * r * .34, y + r * .1, r * .5, r * .56); g.fill(); } } }
      if (st === 'rest' || st === 'post') { const k = st === 'post' ? 1.3 : 1, up = still ? 0 : Math.sin(t * 1.4) * 4; g.save(); g.translate(st === 'post' ? 84 : 70, st === 'post' ? -104 + up : -30); g.rotate(st === 'post' ? 2.5 + up * .02 : -.5); MobArt.sock(g, 0, 0, k, 0, '#ff5a5f'); g.restore(); } // пятка наружу
    }
    g.restore();
  }
  // ---- нелепое: 64 на 64 ----
  const E = (w = 3.6) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`, svg = b => svgURL(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${b}</svg>`);
  const JUNK = {
    comb: () => svg(`<g transform="rotate(-18 32 32)"><path d="M6 20Q6 13 13 13H51Q58 13 58 20V28H6Z" fill="#8fd6ff" ${E()}/><path d="M10 28V50M18 28V50M26 28V50M34 28V50M42 28V50M54 28V50" ${E(5)}/><path d="M13 19H36" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`),
    umbrella: () => svg(`<path d="M5 46H59Q57 60 44 60H20Q7 60 5 46Z" fill="#fff4dc" ${E()}/><ellipse cx="32" cy="46" rx="27" ry="6" fill="#ffb13d" ${E()}/><path d="M32 46V10" ${E(5)}/><path d="M10 29Q12 8 32 8Q52 8 54 29Q48 23 43 29Q38 23 32 29Q26 23 21 29Q16 23 10 29Z" fill="#ff7fae" ${E()}/>`),
    bell: () => svg(`<path d="M10 44Q17 38 17 27Q18 12 32 12Q46 12 47 27Q47 38 54 44Z" fill="#43b394" ${E()}/><path d="M24 24Q25 18 31 18" fill="none" stroke="#c9f2b8" stroke-width="4" stroke-linecap="round"/><path d="M26 50Q32 58 38 50" fill="#ffb13d" ${E()}/><path d="M32 12V5M25 5Q32 -1 39 5" fill="none" ${E()}/><path d="M6 24Q2 30 6 36M58 24Q62 30 58 36" fill="none" ${E(3)}/>`),
  };
  const TRIO = [[1, -84, -2, 1], [2, 92, 0, -1], [0, 8, 6, 1]]; // кто, где, ниже, куда лицом
  function trio(g, o = {}) { for (const [i, x, y, dir] of TRIO) { g.save(); g.translate(x, y - 4); g.fillStyle = '#33253f30'; oval(g, 6, 5, WHO[i].w + 12, 9); g.fill(); drop(g, i, { t: o.t, still: o.still, look: [(o.look?.[0] || 0) * dir, o.look?.[1] || 0], dir, lean: o.still ? 0 : Math.sin((o.t || 0) * 1.1 + i) * .02 }); g.restore(); } }
  MobArt.ALL.slick = trio; MobArt.BOX.slick = [350, 226, 206];
  const junk = id => made[id] ||= JUNK[id]();
  function img(st) { if (st === 'kind') return MobArt.img('slick', 'kind'); return made['b' + st] ||= (() => { const c = document.createElement('canvas'); c.width = 640; c.height = 484; const g = c.getContext('2d'); g.scale(2, 2); g.translate(154, 226); bush(g, { st, still: true }); return c.toDataURL(); })(); }
  return { bush, drop, junk, img, WHO };
})();
