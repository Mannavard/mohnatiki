// Дружба домов на карте: глаза, верёвка, сценки пар и примерка места. Рисует на холсте view.js, правил нет: они в pals.js, слова в pals-config.js.
// view.ropes: [{ id, a, b, row }] от Pals.show. view.place: примерка { b, list, ropes, spots: [{ id, n, row }], plot } или null. view.toys: { дом: глупость из посылки }.
const PalsView = (() => {
  const { PLOTS, BASE } = TOWN, TAU = Math.PI * 2, I = '#33253f', calm = window.matchMedia('(prefers-reduced-motion:reduce)'), size = id => TOWN.build(id);
  // Глаза: где они у дома на картинке и какие большие. Чаще всего это его же окна
  const EYES = { box: [[72, 52, 15], [108, 56, 15]], boot: [[74, 100, 16], [108, 100, 16]], teapot: [[70, 124, 19], [162, 124, 19]], yarn: [[64, 126, 17], [150, 118, 17]], jar: [[62, 46, 15], [98, 46, 15]], clock: [[52, 52, 17], [156, 52, 17]], washer: [[56, 150, 17], [96, 150, 17]], tv: [[62, 146, 17], [104, 146, 17]], lamp: [[74, 84, 18], [116, 84, 18]], samovar: [[88, 206, 20], [184, 206, 20]] };
  const spot = (h, x, y) => { const b = size(h.b), p = PLOTS[h.plot]; return [p.x + x - b.w / 2, p.y + BASE + y - b.h]; };
  function eyes(g, h, t, at, cross) { // at: куда смотреть, [x, y] на карте или null. cross: сердится
    const seed = h.plot * 1.7, blink = !calm.matches && (t + seed) % 4.3 < .14; EYES[h.b].forEach(([ex, ey, r], i) => {
      const [x, y] = spot(h, ex, ey); g.lineWidth = 4; g.strokeStyle = I; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, r, blink ? 2 : r, 0, 0, TAU); g.fill(); g.stroke(); if (blink) return;
      const a = at ? Math.atan2(at[1] - y, at[0] - x) : Math.sin(t * .7 + seed) * 3, d = at ? r * .42 : r * .2; g.fillStyle = '#24102e'; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * .52, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + Math.cos(a) * d - r * .16, y + Math.sin(a) * d - r * .18, r * .17, 0, TAU); g.fill();
      if (cross) { g.lineWidth = 8; g.beginPath(); g.moveTo(x - r * 1.1, y - r * (i ? .7 : 1.35)); g.lineTo(x + r * 1.1, y - r * (i ? 1.35 : .7)); g.stroke(); }
    });
  }
  // Верёвка от a к b. Соседи по бокам связаны стенами, соседи сверху и снизу крышей нижнего
  function line(list, r, t) {
    const A = list.find(h => h.plot === r.a), B = list.find(h => h.plot === r.b); if (!A || !B) return null; const end = (h, o) => { const p = PLOTS[h.plot], q = PLOTS[o.plot], b = size(h.b), dx = q.x - p.x, dy = q.y - p.y, s = Math.sign(dx) || 1, high = Math.abs(dy) > Math.abs(dx); return high ? dy < 0 ? [p.x + s * b.w * .2, p.y + BASE - b.h * .84] : [p.x + s * b.w * .3, p.y + BASE - b.h * .25] : [p.x + s * b.w * .4, p.y + BASE - Math.min(150, b.h * .55)]; };
    const [x0, y0] = end(A, B), [x1, y1] = end(B, A), sway = calm.matches ? 0 : Math.sin(t * 1.4 + r.a) * 5, sag = r.row ? 4 : 34 + Math.hypot(x1 - x0, y1 - y0) * .07 + sway; return { A, B, x0, y0, x1, y1, at: q => [x0 + (x1 - x0) * q + (r.row && !calm.matches ? Math.sin(t * 31 + q * 9) * 2.5 : 0), y0 + (y1 - y0) * q + sag * 4 * q * (1 - q)] };
  }
  function heart(g, x, y, k, c = '#ff5fa2') { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = c; g.strokeStyle = I; g.lineWidth = 3.4; g.beginPath(); g.moveTo(0, 13); g.bezierCurveTo(-24, -3, -14, -19, 0, -7); g.bezierCurveTo(14, -19, 24, -3, 0, 13); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  // Ссора: чёрные каракули и молния
  function storm(g, x, y, k, t) { g.save(); g.translate(x, y); g.scale(k, k); if (!calm.matches) g.rotate(Math.sin(t * 9) * .08); g.fillStyle = '#7d6f94'; g.strokeStyle = I; g.lineWidth = 3.4; g.beginPath(); for (let i = 0; i <= 9; i++) { const a = i / 9 * TAU, r = 17; g.ellipse(Math.cos(a) * r, Math.sin(a) * r * .62 - 5, 10, 9, 0, 0, TAU); g.closePath(); } g.stroke(); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(3, -7); g.lineTo(-10, 12); g.lineTo(-1, 11); g.lineTo(-5, 28); g.lineTo(11, 6); g.lineTo(2, 7); g.lineTo(9, -7); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  function rope(g, list, r, t, ghost) {
    const q = line(list, r, t); if (!q) return; const path = () => { g.beginPath(); for (let i = 0; i <= 18; i++) g[i ? 'lineTo' : 'moveTo'](...q.at(i / 18)); g.stroke(); }; g.save(); g.lineJoin = g.lineCap = 'round'; if (ghost) g.globalAlpha = .9;
    g.strokeStyle = I; g.lineWidth = 15; path(); g.strokeStyle = r.row ? '#a79bbd' : '#ffd15c'; g.lineWidth = 8; path(); g.lineCap = 'butt'; g.strokeStyle = r.row ? '#7d6f94' : '#ff7fb0'; g.setLineDash([13, 15]); path(); g.setLineDash([]); g.lineCap = 'round';
    for (const [x, y] of [[q.x0, q.y0], [q.x1, q.y1]]) { g.fillStyle = r.row ? '#a79bbd' : '#ff7fb0'; g.strokeStyle = I; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 10, 0, TAU); g.fill(); g.stroke(); }
    const [mx, my] = q.at(.5); r.row ? storm(g, mx, my - 6, ghost ? 1.5 : 1.25, t) : heart(g, mx, my + 7, (ghost ? 1.75 : 1.35) * (calm.matches ? 1 : 1 + Math.sin(t * 3.2) * .06)); g.restore();
  }

  // ---- что ездит по верёвке ----
  const S = (g, c, w = 3.4) => { g.fillStyle = c; g.strokeStyle = I; g.lineWidth = w; }, done = g => { g.fill(); g.stroke(); }, el = (g, x, y, a, b) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); }, poly = (g, ...p) => { g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); };
  const ITEM = {
    horn(g) { S(g, '#ffc531'); poly(g, [-26, -5], [6, -7], [25, -19], [25, 19], [6, 7], [-26, 5]); done(g); S(g, '#ff8fb5'); el(g, 25, 0, 6, 19); done(g); }, ball(g) { S(g, '#ff5fa2'); el(g, 0, 0, 20, 20); done(g); g.lineWidth = 2.6; for (const a of [-9, 0, 9]) { g.beginPath(); g.ellipse(0, 0, 20, 7, a / 8, .3, 2.8); g.stroke(); } },
    sock(g) { S(g, '#2fb2ff'); g.beginPath(); g.moveTo(-10, -24); g.lineTo(9, -24); g.lineTo(9, 4); g.quadraticCurveTo(28, 9, 22, 22); g.lineTo(-4, 22); g.quadraticCurveTo(-12, 20, -10, 8); g.closePath(); done(g); g.strokeStyle = '#fffaf0'; g.lineWidth = 5; g.beginPath(); g.moveTo(-7, -14); g.lineTo(6, -14); g.stroke(); }, moth(g, t) { const f = calm.matches ? 1 : .55 + Math.abs(Math.sin(t * 17)) * .5; g.fillStyle = '#fff3a080'; el(g, 0, 0, 34, 34); g.fill(); S(g, '#fff3a0'); for (const s of [-1, 1]) { el(g, s * 14 * f, -5, 14 * f, 16); done(g); } S(g, '#a96a34'); el(g, 0, 0, 6, 15); done(g); },
    slipper(g) { S(g, '#9b6be0'); g.beginPath(); g.moveTo(-26, 12); g.quadraticCurveTo(-28, -4, -8, -6); g.quadraticCurveTo(6, -22, 22, -6); g.quadraticCurveTo(32, 12, 18, 12); g.closePath(); done(g); S(g, '#ffd15c'); el(g, 14, -12, 7, 7); done(g); }, towel(g) { S(g, '#8fe3d2'); poly(g, [-20, -4], [20, -4], [22, 34], [-18, 32]); done(g); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(-15, 20); g.lineTo(17, 21); g.stroke(); },
    bagel(g) { S(g, '#e0a050'); el(g, 0, 0, 22, 20); done(g); S(g, '#fff2d6'); el(g, 0, 0, 8, 7); done(g); g.fillStyle = '#fff2d6'; for (const [x, y] of [[-13, -7], [12, -9], [-10, 11], [13, 7]]) { el(g, x, y, 2.6, 2.6); g.fill(); } }, pickle(g) { S(g, '#5fb04a'); g.save(); g.rotate(.5); el(g, 0, 0, 13, 26); done(g); g.fillStyle = '#b6e38f'; for (const [x, y] of [[-4, -12], [5, -3], [-3, 8]]) { el(g, x, y, 2.6, 2.6); g.fill(); } g.restore(); },
    bell(g, t) { g.save(); if (!calm.matches) g.rotate(Math.sin(t * 22) * .3); S(g, '#ffc531'); g.beginPath(); g.moveTo(-20, 14); g.quadraticCurveTo(-14, 6, -13, -6); g.quadraticCurveTo(-11, -24, 0, -24); g.quadraticCurveTo(11, -24, 13, -6); g.quadraticCurveTo(14, 6, 20, 14); g.closePath(); done(g); S(g, '#e8472b'); el(g, 0, 18, 6, 6); done(g); g.restore(); }, pillow(g) { S(g, '#fffaf0'); g.beginPath(); g.moveTo(-28, -17); g.quadraticCurveTo(0, -10, 28, -17); g.quadraticCurveTo(21, 0, 28, 17); g.quadraticCurveTo(0, 11, -28, 17); g.quadraticCurveTo(-21, 0, -28, -17); done(g); g.fillStyle = '#7cc4ee'; for (const x of [-12, 0, 12]) { el(g, x, 0, 3.4, 3.4); g.fill(); } },
    bubble(g) { S(g, '#bfe9ffb0'); el(g, 0, 0, 22, 22); done(g); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 13, 3.4, 4.6); g.stroke(); S(g, '#ff8fb5cc', 2.6); el(g, 24, -18, 9, 9); done(g); },
  };
  const ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }, LEN = 5.4, FLY = [.7, 2.5];

  // ---- сценки: иногда одна пара на экране играет своё ----
  function step(v, dt) {
    const k = v.skit; if (v.place || v.cheer || v.carry) { v.skit = null; return; } if (k) { if ((k.t += dt) > LEN || !v.ropes?.some(r => r.id === k.id && r.row === k.row)) v.skit = null; return; }
    if ((v.skitT = (v.skitT ?? 3) - dt) > 0) return; const [a, b] = PALS.CFG.SKIT; v.skitT = a + Math.random() * (b - a); const s = v.safe(), seen = (v.ropes || []).filter(r => [r.a, r.b].every(p => { const x = v.sx(PLOTS[p].x), h = v.built.find(q => q.plot === p), y = h && v.sy(PLOTS[p].y + BASE - size(h.b).h); return h && x > 20 && x < v.w - 20 && y > s.top + 40 && v.sy(PLOTS[p].y) < v.h - s.bottom; })); if (!seen.length) return; play(v, seen[Math.floor(Math.random() * seen.length)]);
  }
  function play(v, r) { const p = PALS.pair(r.id), list = r.row ? p.row : p.say; v.skit = { id: r.id, r, row: r.row, t: 0, say: list[v.skitN = ((v.skitN ?? -1) + 1) % list.length] }; }
  // Насколько дом сейчас присел или трясётся: множитель и наклон
  function mood(v, h) {
    const k = v.skit; if (!k || calm.matches) return [1, 0]; const first = k.r.a === h.plot, second = k.r.b === h.plot; if (!first && !second) return [1, 0]; const t0 = k.row ? first ? .1 : 2.3 : first ? .45 : FLY[1], q = k.t - t0; if (q < 0 || q > .8) return [1, 0]; return k.row ? [1, Math.sin(q * 42) * .03 * (1 - q / .8)] : [1 + Math.sin(q / .8 * Math.PI * 3) * .08 * (1 - q / .8), 0];
  }
  function item(v) { const k = v.skit, p = k && PALS.pair(k.id); if (!k || k.row || k.t < FLY[0] || k.t > LEN - .4) return; const g = v.g, q = line(v.built, k.r, v.time); if (!q) return; const e = calm.matches ? .5 : ease((k.t - FLY[0]) / (FLY[1] - FLY[0])); let [x, y] = q.at(Math.min(.96, .04 + e * .92)), rot = 0;
    if (p.way === 'toss') { y -= Math.sin(e * Math.PI) * 120; rot = e * TAU * 1.5; } if (p.way === 'flit') { y -= 46 + Math.sin(e * 15) * 16; x += Math.sin(e * 11) * 12; } if (p.way === 'roll') { y -= 20; rot = e * TAU * 2; } if (p.way === 'slide') y += p.item === 'towel' ? 4 : -16; if (calm.matches) rot = 0; const out = k.t > FLY[1] + .5 && !calm.matches ? Math.max(0, 1 - (k.t - FLY[1] - .5) / .3) : 1; if (!out) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(1.25 * out, 1.25 * out); g.lineJoin = g.lineCap = 'round'; ITEM[p.item](g, v.time); g.restore(); }
  // Облачка домов: те же, что у жителей, только растут от крыши
  function talk(v) { const k = v.skit; if (!k) return []; return [[k.r.a, 0, 0, 2.5], [k.r.b, 1, 2.3, LEN]].flatMap(([plot, i, from, to]) => { const h = v.built.find(q => q.plot === plot); if (!h || k.t < from || k.t > to) return []; const a = (k.who ??= [])[i] ??= { st: 'roof', roof: true, x: PLOTS[plot].x, y: PLOTS[plot].y + BASE, z: 0, tall: size(h.b).h - 6, say: { text: k.say[i], t: 9 } }; return [a]; }); }

  // ---- на карту ----
  function collect(v, all) {
    const P = v.place, list = P ? P.list : v.built, g = v.g; for (const r of (P ? P.ropes : v.ropes) || []) all.push([Math.max(PLOTS[r.a].y, PLOTS[r.b].y) + 5.5, 8, () => rope(g, list, r, v.time, !!P)]); if (v.skit && !P) all.push([Math.max(PLOTS[v.skit.r.a].y, PLOTS[v.skit.r.b].y) + 5.6, 8, () => item(v)]);
    if (P) for (const s of P.spots) { const p = PLOTS[s.id]; g.save(); g.fillStyle = s.id === P.plot ? '#ffe9a8' : '#fff4d08c'; g.strokeStyle = s.id === P.plot ? '#ffc531' : '#fffaf0'; g.lineWidth = s.id === P.plot ? 11 : 8; if (s.id !== P.plot) g.setLineDash([18, 15]); g.beginPath(); g.ellipse(p.x, p.y, 128, 62, 0, 0, TAU); g.fill(); g.stroke(); g.restore(); }
  }
  // Поверх всего: на каждом месте видно, сколько верёвок натянется. Кружок крупный, его же и нажимают
  function pins(v) { const P = v.place, g = v.g; if (!P) return; for (const s of P.spots) { if (s.id === P.plot) continue; const p = PLOTS[s.id], k = Math.max(1, .62 / v.cam.z), y = p.y - 34 * k + (calm.matches ? 0 : Math.sin(v.time * 3 + s.id) * 5); g.save(); g.lineJoin = 'round'; if (!s.n && !s.row) { if (P.list.some(h => h.plot === s.id)) { g.restore(); continue; } g.fillStyle = '#fffaf0'; g.strokeStyle = I; g.lineWidth = 5 * k; g.beginPath(); g.arc(p.x, y, 17 * k, 0, TAU); g.fill(); g.stroke(); g.restore(); continue; } const n = s.n + s.row; for (let i = 0; i < n; i++) { const x = p.x + (i - (n - 1) / 2) * 62 * k; i < s.n ? heart(g, x, y, 1.9 * k) : storm(g, x, y, 1.35 * k, v.time); } g.restore(); } }
  function face(v, h) { // глаза дома: к другу, к врагу или просто по сторонам, если его веселит глупость
    const r = (v.place ? v.place.ropes : v.ropes || []).find(r => r.a === h.plot || r.b === h.plot), mine = h.pal || r; if (!mine || h.wait) return; const o = r && (v.place ? v.place.list : v.built).find(q => q.plot === (r.a === h.plot ? r.b : r.a)), glance = o && (calm.matches || v.place || v.skit?.id === r.id || (v.time + Math.min(r.a, r.b) * 2.3) % 7 < 4.6); eyes(v.g, h, v.time, glance ? spot(o, size(o.b).w / 2, size(o.b).h / 2) : null, !!r?.row && !h.pal);
  }
  function toy(v, h) { const id = v.toys?.[h.b]; if (!id || h.wait) return; const b = size(h.b), p = PLOTS[h.plot]; v.g.drawImage(ParcelArt.toy(id), p.x - b.w / 2 - 34, p.y + BASE - 62, 68, 68); }
  function hit(v, x, y) { let top = null, d = 1; for (const s of v.place.spots) { const p = PLOTS[s.id], q = Math.hypot((x - p.x) / 150, (y - (p.y - 30)) / 120); if (q < d) { d = q; top = s.id; } } return top; }
  const ropeAt = (v, x, y, near) => (v.ropes || []).find(r => { const q = line(v.built, r, v.time), [mx, my] = q ? q.at(.5) : [1e9, 0]; return Math.hypot(x - mx, y - my) < Math.max(36, near * 1.2); });
  const middle = (v, r) => line(v.built, r, v.time)?.at(.5);
  return { EYES, collect, pins, face, toy, step, play, mood, talk, hit, ropeAt, middle, rope, eyes, ITEM };
})();
