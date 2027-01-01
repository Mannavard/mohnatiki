// Детали корабля: шесть вещей, их контуры на пустых местах и значки для окон. Рисует на canvas кистями из crash-art.js.
// Числа позы приходят снаружи, правил и времени здесь нет. Какая деталь что делает в игре: ship-config.js.
const PartsArt = (() => {
  const { shape, oval, rect, line, put, pen, fill, ball, start, sewn, washer } = CrashArt.ink, TAU = Math.PI * 2;
  // Место на корабле в его точках: нос вправо, середина корпуса в нуле. hit: куда попадать пальцем, [x, y, полширины, полвысоты]
  const AT = {
    patch: { x: 118, y: 14, a: -.1, hit: [118, 14, 66, 60] }, pilot: { x: 170, y: -92, a: 0, hit: [172, -152, 50, 66] }, bell: { x: -178, y: -94, a: 0, hit: [-178, -148, 52, 60] },
    motor: { x: -286, y: 0, a: 0, hit: [-340, 0, 66, 76] }, glass: { x: 272, y: -26, a: .05, hit: [272, -34, 68, 66] }, button: { x: 76, y: -94, a: 0, hit: [76, -96, 50, 48] },
  };
  const BACK = ['motor']; // стоит за корпусом, остальные поверх
  // Контур вещи: тот же силуэт, по нему видно, чего не хватает
  const EDGE = {
    patch: 'M-64 -56H64V58H-64Z', pilot: 'M-35 4V-68Q-35 -80 -24 -82Q-30 -126 4 -128Q36 -126 27 -82Q37 -80 37 -68V4Z',
    bell: 'M-34 2L-24 -12A44 44 0 0 1 -38 -72A22 22 0 0 1 -6 -92A22 22 0 0 1 6 -92A22 22 0 0 1 38 -72A44 44 0 0 1 24 -12L34 2Z',
    motor: 'M-98 -70H0Q14 -70 14 -56V56Q14 70 0 70H-98Q-112 70 -112 56V-56Q-112 -70 -98 -70Z', glass: 'M-54 -50H54Q66 -50 66 -38V38Q66 50 54 50H-54Q-66 50 -66 38V-38Q-66 -50 -54 -50Z', button: 'M46 0A46 46 0 1 1 -46 0A46 46 0 1 1 46 0Z',
  };
  const P = {}; for (const k in EDGE) P[k] = new Path2D(EDGE[k]);

  const DRAW = {
    // вязаный бабушкин квадрат, пришит широкими стежками
    patch() {
      rect(-64, -56, 128, 114, 16, '#ff7fb0', 5.5); rect(-48, -41, 96, 84, 12, '#fff4dc', 3.4); rect(-34, -28, 68, 58, 10, '#2f9fa6', 3.4); rect(-19, -15, 38, 32, 8, '#ffd23f', 3.4); oval(0, 1, 7, 7, '#e8472b', 3);
      const s = (x, y, a) => put(x, y, () => { line([[-11, 0], [11, 0]], 10); line([[-11, 0], [11, 0]], 5, '#fffaf0'); }, 1, a); for (const x of [-38, 0, 38]) { s(x, -57, 1.35); s(x, 59, 1.75); } for (const y of [-26, 26]) { s(-65, y, .2); s(65, y, -.2); }
    },
    // огурец в банке с рассолом: фуражка, взгляд вдаль, руль
    pilot(t) {
      const look = Math.sin(t * .8) > .3 ? 2.5 : 5, nod = Math.sin(t * 1.3) * .03; rect(-35, -72, 72, 76, 12, '#c9f2b8', 0); rect(-35, -52, 72, 56, 10, '#9fdc8c', 0);
      put(2, -4, () => { rect(-21, -96, 42, 98, 21, '#4f9a3f', 4.5); line([[-11, -38], [-11, -30]], 4, '#bfe89a'); line([[10, -22], [10, -14]], 4, '#bfe89a'); line([[-3, -16], [-3, -9]], 4, '#bfe89a'); for (const x of [-7, 11]) { oval(x, -70, 9.5, 9.5, '#fff', 3); oval(x + look, -70, 4.4, 4.4, INK, 0); } line([[-4, -52], [12, -54]], 4.5); shape('M-26 -84Q-32 -116 0 -120Q32 -116 27 -84Z', '#fffaf0', 4.5); shape('M-27 -90H27V-80H-27Z', '#33415f', 4); shape('M8 -81Q34 -84 42 -73Q24 -70 6 -75Z', '#33415f', 4); oval(1, -100, 6.5, 6.5, '#ffc531', 3); }, 1, nod);
      rect(-35, -72, 72, 76, 12, null, 5); line([[-24, -58], [-24, -14]], 6, '#ffffffcc'); rect(-39, -80, 80, 11, 5, '#a9b8d8', 4);
      put(50, -28, () => { line([[-2, 30], [0, 0]], 9); line([[-2, 30], [0, 0]], 4, '#a9b8d8'); oval(0, 0, 9, 24, null, 9); oval(0, 0, 9, 24, null, 4); pen(4, '#e8472b'); g0().beginPath(); g0().ellipse(0, 0, 9, 24, 0, 0, TAU); g0().stroke(); }, 1, .25 + Math.sin(t * 1.3) * .12);
    },
    bell(t, ring = 0) { // будильник на ножках. ring: звенит
      const j = ring ? Math.sin(t * 46) * 4 * ring : 0; put(j, 0, () => {
        for (const s of [-1, 1]) { line([[s * 22, -14], [s * 31, 1]], 11); line([[s * 22, -14], [s * 31, 1]], 5, '#ffc531'); } for (const s of [-1, 1]) put(s * 23, -84, () => { shape('M-20 8Q-20 -15 0 -15Q20 -15 20 8Z', '#ffc531', 4.5); oval(0, -17, 4.5, 4.5, '#ffc531', 3); }, 1, s * .5);
        line([[0, -78], [j * 2, -99]], 8); oval(j * 2, -101, 7, 7, '#e8472b', 3.4); oval(0, -42, 42, 42, '#e8472b', 5.5); oval(0, -42, 32, 32, '#fffaf0', 4); for (let i = 0; i < 4; i++) { const a = i * TAU / 4; line([[Math.sin(a) * 25, -42 - Math.cos(a) * 25], [Math.sin(a) * 28, -42 - Math.cos(a) * 28]], 5); }
        const a = Math.floor(t) * TAU / 60 * 5; line([[0, -42], [12, -30]], 6); line([[0, -42], [Math.sin(a) * 21, -42 - Math.cos(a) * 21]], 4.5, '#e8472b'); oval(0, -42, 4.5, 4.5, INK, 0);
      });
    },
    motor: t => washer(t),
    glass(t) { // телевизор с рогами вместо лобового стекла
      line([[-4, -48], [-30, -92]], 9); line([[-4, -48], [-30, -92]], 3.5, '#cfd8ee'); line([[4, -48], [34, -94]], 9); line([[4, -48], [34, -94]], 3.5, '#cfd8ee'); for (const [x, y] of [[-30, -93], [34, -95]]) oval(x, y, 6, 6, '#ff5a5f', 3.2);
      rect(-66, -50, 132, 100, 14, '#c9702f', 5.5); line([[-54, -41], [30, -41]], 4.5, '#eaa468'); const q = g0(); rect(-55, -38, 88, 76, 16, '#57506e', 4.5); q.save(); q.beginPath(); q.roundRect(-50, -33, 78, 66, 12); q.clip(); fill('#5cc4ee'); q.fillRect(-50, -33, 78, 66);
      const n = Math.floor(t / 3) % 3; if (n === 0) { for (let i = 0; i < 9; i++) { const x = ((i * 37 - t * 34) % 92 + 92) % 92 - 56, y = -28 + i * 23 % 58; oval(x, y, 2.6, 2.6, '#fff', 0); } oval(12, 4, 15, 15, '#a893cf', 3); oval(8, -1, 5, 3.5, '#8ed672', 0); } // небо и планета впереди
      else if (n === 1) { fill('#ffd23f'); q.fillRect(-50, -33, 78, 66); put(-11, 4 + Math.sin(t * 9) * 3, () => { shape('M-12 -24H8V2Q24 2 22 16H-6Q-14 14 -12 2Z', '#ff7fb0', 4); line([[-11, -16], [7, -16]], 5, '#fffaf0'); }); } // реклама носка
      else { ['#fffaf0', '#ffd23f', '#5cc4ee', '#8ed672', '#ff7fb0', '#e8472b'].forEach((c, i) => { fill(c); q.fillRect(-50 + i * 13, -33, 13.5, 66); }); }
      line([[-42, -14], [-28, -27]], 6, '#ffffffaa'); q.restore(); rect(-50, -33, 78, 66, 12, null, 3.4); oval(49, -22, 8, 8, '#ffc531', 3.4); line([[49, -22], [53, -27]], 3); oval(49, 1, 8, 8, '#ffc531', 3.4); line([[49, 1], [45, -4]], 3); for (const y of [19, 27, 35]) line([[42, y], [57, y]], 3.4);
    },
    button() { const q = g0(); q.save(); sewn(q, 0, 0, 1.15, .12); q.restore(); },
  };
  let cur; const g0 = () => cur, on = ctx => { cur = ctx; start(ctx); };
  // Деталь на своём месте. q: 0..1 насколько выскочила
  function part(ctx, id, t = 0, o = {}) { on(ctx); const p = AT[id]; put(p.x, p.y + (o.dy || 0), () => DRAW[id](t, o.ring), o.k ?? 1, p.a + (o.a || 0)); }
  // Пустое место: пунктир по силуэту. hot: эту деталь делают или уже можно делать
  function gap(ctx, id, hot, t = 0) {
    on(ctx); const p = AT[id], b = hot ? .5 + .5 * Math.sin(t * 4) : 0; put(p.x, p.y, () => { ctx.fillStyle = hot ? `rgba(255,212,94,${.35 + b * .3})` : id === 'patch' ? '#0000' : '#ffffff59'; ctx.fill(P[id]); pen(11); ctx.stroke(P[id]); ctx.setLineDash([15, 13]); ctx.lineCap = 'butt'; pen(7, hot ? '#ffd45e' : '#fffaf0'); ctx.stroke(P[id]); ctx.setLineDash([]); ctx.lineCap = 'round'; }, 1, p.a);
  }
  // Делается: снизу вверх контур наливается цветом, сквозь него уже видна вещь
  function half(ctx, id, q, t = 0) { gap(ctx, id, true, t); const p = AT[id]; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.beginPath(); const [lo, hi] = id === 'pilot' ? [8, -132] : id === 'bell' ? [6, -112] : id === 'glass' ? [54, -102] : [76, -76]; ctx.rect(-130, lo + (hi - lo) * q, 260, 400); ctx.clip(); on(ctx); DRAW[id](t); ctx.restore(); }
  // Значок детали для окон. Рисуется один раз
  const ICON1 = {}, BOX = { patch: [0, 1, 74], pilot: [10, -58, 76], bell: [0, -52, 62], motor: [-49, 0, 80], glass: [0, -22, 80], button: [0, 4, 54] };
  function icon(id, ghost) { const k = id + !!ghost; if (ICON1[k]) return ICON1[k]; const c = document.createElement('canvas'), [x, y, r] = BOX[id], n = 168; c.width = c.height = n; const q = c.getContext('2d'); q.scale(n / 2 / r, n / 2 / r); q.translate(r - x, r - y); on(q); if (ghost) { pen(12); q.stroke(P[id]); q.setLineDash([16, 13]); q.lineCap = 'butt'; pen(8, '#fffaf0'); q.stroke(P[id]); } else DRAW[id](.6); return ICON1[k] = c.toDataURL(); }
  const find = (x, y) => { let best = null, near = 1; for (const id in AT) { const [a, b, w, h] = AT[id].hit, d = Math.max(Math.abs(x - a) / w, Math.abs(y - b) / h); if (d < near) { near = d; best = id; } } return best; };
  return { AT, BACK, part, gap, half, icon, find };
})();
