// Картинки вступления: экипаж до и после, корабль, капсулы, кнопка, облака. Всё рисуется кодом на canvas, внешних картинок нет.
// Числа позы приходят снаружи. Здесь ни времени, ни сюжета. Разбитый корабль отсюда же берёт карта города (wreck).
const CrashArt = (() => {
  const TAU = Math.PI * 2, P = (() => { const M = {}; return d => M[d] ??= new Path2D(d); })();
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, q) => a + (b - a) * q;
  const blend = (a, b, q) => '#' + [1, 3, 5].map(i => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), q)).toString(16).padStart(2, '0')).join('');
  let skin = Planet.look(1); const wear = s => { skin = s || Planet.look(1); }; // окраска острова, под которую рисуем ковёр, складки и облака
  let g; // холст на время одного рисунка
  const pen = (w, c = INK) => { g.lineWidth = w; g.strokeStyle = c; }, fill = c => { g.fillStyle = c; };
  const shape = (d, c, w = 4) => { const p = typeof d === 'string' ? P(d) : d; if (c) { fill(c); g.fill(p); } if (w) { pen(w); g.stroke(p); } };
  const oval = (x, y, rx, ry, c, w = 4, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); if (c) { fill(c); g.fill(); } if (w) { pen(w); g.stroke(); } };
  const rect = (x, y, w, h, r, c, lw = 4) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (c) { fill(c); g.fill(); } if (lw) { pen(lw); g.stroke(); } };
  const line = (pts, w, c = INK) => { pen(w, c); g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke(); };
  const put = (x, y, f, k = 1, a = 0, ky = k) => { g.save(); g.translate(x, y); if (a) g.rotate(a); if (k !== 1 || ky !== 1) g.scale(k, ky); f(); g.restore(); };
  const ball = (x, y, r, c) => { const q = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r * 1.25); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
  const start = ctx => { g = ctx; g.lineJoin = g.lineCap = 'round'; };

  // ---- люди. Ноги в нуле, рост около 150. Цвет, сапоги, монокль и форма те же, что потом у мохнатика ----
  const MEN = {
    kisel: { suit: ['#ffc1dd', '#ff4f9a', '#c41f6c'], skin: '#ffd2b0', hair: '#6b3a26', leg: 15, head: -110, neck: -84, sh: [34, -68], body: [0, -49, 43, 37] },
    valenok: { suit: ['#c4efff', '#2fb2ff', '#0f6fc4'], skin: '#f0b88c', hair: '#33253f', leg: 20, head: -110, neck: -84, sh: [33, -70], body: [-36, -84, 72, 66] },
    glaz: { suit: ['#fff6a8', '#ffc414', '#dd8a00'], skin: '#ffe0cb', hair: '#e8652b', leg: 30, head: -124, neck: -99, sh: [25, -84], body: [-27, -98, 54, 72] },
  };
  function foot(id, x, up) {
    if (id === 'valenok') return put(x, -up, () => { shape('M-11 -24H9V-11Q24 -11 23 1H-11Z', '#8b3f1f', 3.6); line([[-11, -19], [9, -19]], 5, '#ffd93b'); line([[-5, -11], [-5, -5]], 3.5, '#d98a5a'); }); // начищенные
    if (id === 'glaz') return put(x, -up, () => { shape('M-9 -16H7Q17 -14 16 -7H-9Z', '#fff4dc', 3.4); for (const w of [-5, 10]) { oval(w, -3, 5.5, 5.5, '#2b2233', 2.6); oval(w, -3, 1.8, 1.8, '#7dffcf', 0); } });
    oval(x + 2, -5 - up, 14, 7.5, '#fff4dc', 3.6);
  }
  function arm(m, s, to, back) { // рукав и перчатка. s: сторона
    const [x, y] = [m.sh[0] * s, m.sh[1]], bend = [(x + to[0]) / 2 + s * 7, (y + to[1]) / 2 + 9], path = () => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(bend[0], bend[1], to[0], to[1]); g.stroke(); };
    pen(22); path(); pen(14.5, m.suit[back ? 2 : 1]); path();
  }
  function hand(m, s, to, point) {
    if (point) { const [x, y] = [m.sh[0] * s, m.sh[1]], a = Math.atan2(to[1] - y, to[0] - x); put(to[0], to[1], () => { line([[2, -2], [17, -2]], 10.5); line([[2, -2], [17, -2]], 5, '#fffaf0'); oval(0, 0, 9.5, 9, '#fffaf0', 3.4); }, 1, a); return; }
    oval(to[0], to[1], 9.5, 9, '#fffaf0', 3.4);
  }
  // look: куда смотрит, -1..1. open: веки. brow: 0 строго, 1 удивился. mouth: flat, o, puff, smile. cheek: надутые щёки. red: покраснел
  function face(id, p) {
    const m = MEN[id], lx = (p.look?.[0] || 0) * 3.4, ly = (p.look?.[1] || 0) * 3, open = p.open ?? 1, brow = p.brow || 0, ch = p.cheek || 0, skin = p.red ? blend(m.skin, '#ff5a5f', p.red * .6) : m.skin;
    if (id === 'kisel') for (const s of [-1, 1]) { oval(s * 27, 2, 9, 10, skin, 3.4); oval(s * 27, 2, 3.5, 4.5, '#f09a8a', 0); }
    if (id === 'glaz') for (const s of [-1, 1]) oval(s * 13, -28, 8, 12, m.hair, 3.4, s * .22); // два тугих пучка: будущие длинные уши
    if (id === 'kisel') oval(0, 2, 27 + ch * 4, 26, skin); else if (id === 'valenok') rect(-26 - ch * 4, -24, 52 + ch * 8, 51, 18, skin); else oval(0, 1, 23 + ch * 5, 27, skin);
    if (ch) for (const s of [-1, 1]) { g.beginPath(); g.arc(s * (17 + ch * 7), 12, 5 + ch * 8, 0, TAU); fill(skin); g.fill(); pen(3); g.beginPath(); g.arc(s * (17 + ch * 7), 12, 5 + ch * 8, s > 0 ? -1.3 : Math.PI - 1.3, s > 0 ? 1.5 : Math.PI + 1.3); g.stroke(); }
    // причёска: волосок к волоску, ровный пробор
    if (id === 'kisel') { shape('M-27 -2Q-31 -29 0 -29Q31 -29 27 -2Q24 -13 10 -15Q-4 -13 -12 -19Q-22 -14 -27 -2Z', m.hair, 3.4); line([[-12, -19], [-9, -28]], 3, '#ffd9b8'); line([[2, -22], [14, -20]], 2.4, '#a8674a'); }
    if (id === 'valenok') { shape('M-27 -4V-16Q-27 -29 -8 -29H13Q28 -28 27 -4Q23 -15 21 -15H-18Q-23 -15 -27 -4Z', m.hair, 3.4); line([[8, -16], [8, -28]], 3, '#f0b88c'); line([[-16, -22], [-3, -22]], 2.4, '#7a6a90'); }
    if (id === 'glaz') { shape('M-23 0Q-26 -28 0 -28Q26 -28 23 0Q20 -14 1 -18Q-18 -14 -23 0Z', m.hair, 3.4); line([[1, -18], [1, -27]], 3, '#ffe0cb'); }
    const eye = (x, y, r) => { oval(x, y, r, r, '#fff', 2.8); if (open > .3) { oval(x + lx * r / 8, y + ly * r / 8, r * .46, r * .46, INK, 0); oval(x + lx * r / 8 - r * .15, y + ly * r / 8 - r * .17, r * .15, r * .15, '#fff', 0); } if (open < 1) { g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); fill(skin); g.fillRect(x - r, y - r, r * 2, r * 2 * (1 - open)); g.restore(); line([[x - r, y - r + r * 2 * (1 - open)], [x + r, y - r + r * 2 * (1 - open)]], 3); oval(x, y, r, r, null, 2.8); } };
    const by = -brow * 6;
    if (id === 'glaz') { line([[-15, 1], [-6, 1]], 3.4); line([[-16, -7 + by * .3], [-6, -7 + by * .3]], 4, '#b8421a'); oval(9, 0, 13.5, 13.5, '#ffd23f', 2.8); eye(9, 0, 9.5); line([[1, -16 + by], [17, -16 + by]], 4, '#b8421a'); pen(2.4, '#c98a00'); g.beginPath(); g.moveTo(20, 7); g.quadraticCurveTo(29, 18, 19, 27); g.stroke(); }
    else { const d = id === 'valenok' ? 11 : 10; for (const s of [-1, 1]) { eye(s * d, 0, 8); line([[s * d - 8, -11.5 + by], [s * d + 8, -11.5 + by]], id === 'valenok' ? 5.5 : 4, m.hair); } }
    if (id === 'valenok') { rect(-17, -24 + by * .4, 34, 5, 2, '#57506e', 2.4); oval(0, -21 + by * .4, 8, 8, '#8fe0f0', 3); shape('M-12 13Q-7 8 0 11Q7 8 12 13Q6 16 0 14Q-6 16 -12 13Z', m.hair, 2); } // фонарь-лупа на лбу: будущий третий глаз. И усы щёточкой
    const my = id === 'valenok' ? 19 : 15, mo = p.mouth || 'flat';
    if (mo === 'flat') line([[-6, my], [6, my]], 3.4); else if (mo === 'o') oval(0, my, 4.5, 5.5, '#5b1233', 3); else if (mo === 'puff') line([[-4, my], [0, my - 2], [4, my]], 3.4); else { pen(3.4); g.beginPath(); g.moveTo(-8, my - 2); g.quadraticCurveTo(0, my + 5, 8, my - 2); g.stroke(); }
    if (p.sprout) { const k = p.sprout, x = id === 'kisel' ? 6 : 0; pen(3.6, m.hair); g.beginPath(); g.moveTo(x, -28); g.bezierCurveTo(x - 3, -28 - 10 * k, x + 15 * k, -28 - 13 * k, x + 7 * k, -28 - 24 * k); g.stroke(); }
  }
  function dome(r = 39) { oval(0, 0, r, r, '#d8f4ff22', 4); pen(4.5, '#ffffffdd'); g.beginPath(); g.arc(0, 0, r * .78, 3.5, 4.5); g.stroke(); g.beginPath(); g.arc(0, 0, r * .78, 4.75, 4.9); g.stroke(); }
  // p: { x, y, k, sq, lean, L, R: кисти, pL, pR: показывает пальцем, step: шаг, chest: вдох, dome: [x, y, размер] от головы или null, carry: шлем под мышкой, item: что в правой руке }, остальное лицу
  function man(ctx, id, p = {}) {
    start(ctx); const m = MEN[id], L = p.L || [-m.sh[0] - 9, -34], R = p.R || [m.sh[0] + 9, -34], ch = p.chest || 0, sq = p.sq ?? 1, s = p.step === undefined ? 0 : Math.sin(p.step);
    g.save(); g.translate(p.x || 0, p.y || 0); g.scale(p.k || 1, p.k || 1); g.rotate(p.lean || 0); g.scale(2 - sq, sq);
    for (const [i, x] of [[0, -14], [1, 14]]) { const u = Math.max(0, i ? -s : s) * 9; rect(x - 8, -m.leg - 22, 16, m.leg + 14 - u, 4, m.suit[2], 3.6); foot(id, x, u); }
    const far = p.cross ? null : 1; arm(m, -1, L, far); arm(m, 1, R, far);
    g.save(); g.translate(0, -50); g.scale(1 + ch * .17, 1 + ch * .07); g.translate(0, 50); const [x, y, w, h] = m.body, c = ball(0, -60, 56, m.suit);
    if (id === 'kisel') oval(x, y, w, h, c, 4.5); else rect(x, y, w, h, id === 'glaz' ? 22 : 19, c, 4.5);
    // форма: ровная полоса, карман, значок с флажком
    const by = id === 'glaz' ? -52 : -46; pen(4, '#fffaf0'); g.beginPath(); if (id === 'kisel') g.ellipse(0, -60, 40, 22, 0, .35, Math.PI - .35); else { g.moveTo(-w / 2 + 3, by); g.lineTo(w / 2 - 3, by); } g.stroke();
    if (id === 'kisel') { rect(7, -66, 19, 16, 4, '#fffaf0', 3); line([[16, -64], [20, -78]], 5.5); line([[16, -64], [20, -78]], 2, '#dfe6ee'); oval(21, -82, 5, 7, '#dfe6ee', 2.8, .25); rect(7, -62, 19, 12, 4, '#fffaf0', 3); rect(-27, -66, 15, 15, 3, '#fffaf0', 0); line([[-19.5, -63], [-19.5, -54]], 4, '#e8472b'); line([[-24, -58.5], [-15, -58.5]], 4, '#e8472b'); }
    else { rect(id === 'glaz' ? 4 : 8, by - 24, 17, 14, 3, '#fffaf0', 2.8); shape(id === 'glaz' ? 'M8 -73V-64M8 -73L17 -70.500L8 -68Z' : 'M12 -67V-58M12 -67L21 -64.500L12 -62Z', '#e8472b', 2.2); }
    g.restore();
    if (!p.bald) { oval(0, m.neck, 22, 7.5, '#e9eef8', 3.6); }
    put((p.hx || 0), m.head - ch * 3 + (p.hy || 0), () => { face(id, p); }, 1, p.nod || 0);
    if (p.dome) put(p.dome[0], m.head - 2 + p.dome[1], () => dome(39 * (p.dome[2] || 1)));
    if (p.over) { arm(m, 1, R); } hand(m, -1, L, p.pL); if (p.item === 'hammer') put(R[0], R[1], () => { line([[0, 8], [0, -24]], 9); line([[0, 8], [0, -24]], 4, '#c98a4b'); rect(-12, -34, 24, 12, 3, '#cfd8ee', 3.4); }, 1, p.turn || 0); hand(m, 1, R, p.pR);
    if (p.carry) { put(-m.sh[0] - 14, -44, () => dome(30)); hand(m, -1, [-m.sh[0] - 17, -24]); }
    g.restore();
  }
  // Любой житель: те же картинки, что на карте. p: { x, y, k, dir, sq, rot, step, hop, tip: закрыть уши не надо, просто наклон головы }
  function folk(ctx, key, p = {}) {
    const [c, e, y, f] = key, s = p.step === undefined ? 0 : Math.sin(p.step), sq = p.sq ?? 1, k = p.k || 1, roll = f === '2', P = TownView.PIC; if (!P['m' + c + e + y]) return; ctx.save(); ctx.translate(p.x, p.y - (p.hop || 0)); ctx.rotate(p.rot || 0); ctx.scale((p.dir || 1) * k * (2 - sq), k * sq);
    for (const i of [0, 1]) ctx.drawImage(P['f' + c + f + i], i ? -8 : -32, -20 - (roll ? 0 : Math.max(0, i ? -s : s) * 9), 30, 22); ctx.rotate(s * (roll ? .03 : .075) + (p.tip || 0)); ctx.drawImage(P['m' + c + e + y], -36, -89 - (roll ? 0 : Math.abs(s) * 4), 72, 92); ctx.restore();
  }
  const helmet = (ctx, x, y, a = 0, k = .8) => { start(ctx); put(x, y, () => { dome(); oval(0, 33, 24, 7, '#e9eef8', 3.6); }, k, a); };

  // ---- мохнатики крупно: те же картинки, что на карте, только чётче, и живые глаза ----
  const BIG = {}; let wait = null;
  function load() { return wait ||= Promise.all(World.HEROES.flatMap(h => [['b', monSVG(h.m, 'body'), 72, 92], [0, monSVG(h.m, 0), 30, 22], [1, monSVG(h.m, 1), 30, 22]].map(([k, svg, w, q]) => new Promise(ok => { const im = new Image(), c = document.createElement('canvas'); c.width = w * 6; c.height = q * 6; im.onload = () => { c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); BIG[h.id + k] = c; ok(); }; im.onerror = ok; im.src = svgURL(svg.replace('<svg ', `<svg width="${c.width}" height="${c.height}" `)); })))); }
  const EYES = [[[0, 0]], [[-9, 0], [9, 0]], [[-13.5, 0], [0, -4], [13.5, 0]]];
  // p: { x, y, k, dir, sq, rot, step, look, open, bump: шишка с пластырем }
  function mon(ctx, h, p = {}) {
    start(ctx); const [c, , e] = h.m, R = [12, 8.5, 6.3][e], s = p.step === undefined ? 0 : Math.sin(p.step), sq = p.sq ?? 1, k = p.k || 1, dir = p.dir || 1, roll = h.m[3] === 2, src = k => BIG[h.id + k]; if (!src('b')) return;
    g.save(); g.translate(p.x, p.y); g.rotate(p.rot || 0); g.scale(dir * k * (2 - sq), k * sq); for (const i of [0, 1]) g.drawImage(src(i), i ? -8 : -32, -20 - (roll ? 0 : Math.max(0, i ? -s : s) * 9), 30, 22);
    g.rotate(s * .07); g.drawImage(src('b'), -36, -89, 72, 92); const lx = (p.look?.[0] || 0) * dir * R * .38, ly = (p.look?.[1] || 0) * R * .38, open = p.open ?? 1;
    for (const [x, y0] of EYES[e]) { const y = y0 - 38; oval(x, y, R, R, '#fff', 1.6); oval(x + lx, y + ly, R * .58, R * .58, '#24102e', 0); oval(x + lx - R * .2, y + ly - R * .22, R * .22, R * .22, '#fff', 0); if (open < 1) { g.save(); g.beginPath(); g.arc(x, y, R, 0, TAU); g.clip(); fill(MON_C[c][1]); g.fillRect(x - R, y - R, 2 * R, 2 * R * (1 - open)); g.restore(); const q = y - R + 2 * R * (1 - open); line([[x - R * .9, q], [x + R * .9, q]], 2); oval(x, y, R, R, null, 1.6); } }
    if (p.bump > 0) { const n = p.bumps || 1; FORE.slice(0, n).forEach(([x, y, k, a]) => knob(h.m[1] === 2 && n === 1 ? 0 : x, y, p.bump * k, a)); }
    g.restore();
  }
  // Шишка с пластырем крест-накрест. knobs: сколько их на лбу у героя, ear: какие уши, чтобы не спрятались за ними
  const knob = (x, y, k = 1, a = 0, glow = 0) => put(x, y, () => { if (glow) { const q = g.createRadialGradient(0, -6, 6, 0, -6, 26); q.addColorStop(0, '#fff07a'); q.addColorStop(.55, '#fff07acc'); q.addColorStop(1, '#fff07a00'); g.globalAlpha *= glow; g.fillStyle = q; g.beginPath(); g.arc(0, -6, 26, 0, TAU); g.fill(); g.globalAlpha /= glow; } shape('M-9 3Q-10 -12 0 -13Q10 -12 9 3Z', '#ff9ec4', 2); put(0, -6, () => { for (const b of [.7, -.7]) put(0, 0, () => rect(-7, -2.5, 14, 5, 2, '#ffe3b8', 1.5), 1, b); }); }, k, a);
  const FORE = [[9, -61, 1, .1], [-10, -61, .85, -.2], [0, -66, .8, 0]], knobs = (ctx, ear, n) => { start(ctx); FORE.slice(0, n).forEach(([x, y, k, a]) => knob(ear === 2 && n === 1 ? 0 : x, y, k, a)); };
  function comb(ctx, x, y, a = 0, k = 1) { start(ctx); put(x, y, () => { rect(-20, -9, 40, 9, 3, '#2f9fa6', 3); for (let i = 0; i < 8; i++) line([[-17 + i * 4.9, 1], [-17 + i * 4.9, 11]], 2.6); }, k, a); }

  // ---- спящие ----
  const SKIN = ['#ffd2b0', '#f0b88c', '#c98a5e', '#ffe0cb', '#a86c48'], HAIR = ['#33253f', '#6b3a26', '#c9782b', '#8f8a9c', '#3a2a22'];
  function sleeper(x, y, r, i) { // причёсанный, в шлеме, за круглым окошком
    oval(x, y, r, r, '#8fd0f0', 0); g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); put(x, y + r * .12, () => { rect(-15, 13, 30, 20, 8, ['#ff8fc0', '#7cc9ee', '#ffd968'][i % 3], 2.6); oval(0, 0, 14.5, 15, SKIN[i * 3 % 5], 2.6); shape('M-15 0Q-17 -17 0 -17Q17 -17 15 0Q13 -8 4 -9Q-4 -7 -7 -11Q-13 -8 -15 0Z', HAIR[i * 2 % 5], 2); line([[-7, -11], [-5, -16]], 1.8, '#ffe6d0'); pen(2.4); for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 6, 1, 3.6, .3, Math.PI - .3); g.stroke(); } line([[-3, 9], [3, 9]], 2.4); }, r / 24); g.restore();
    oval(x, y, r, r, null, 4); pen(3, '#ffffffcc'); g.beginPath(); g.arc(x, y, r * .76, 3.6, 4.6); g.stroke();
  }
  // Аккуратный человек в колпаке: спит в окне, крушения не заметил. q: дыхание -1..1
  function cap(x, y, q = 0, a = 0, blink = 0) {
    put(x, y, () => {
      oval(0, 0, 42, 42, '#ffe9a8', 0); oval(0, 0, 42, 42, null, 6); pen(4, '#e9eef8'); g.beginPath(); g.arc(0, 0, 39, 0, TAU); g.stroke();
      shape('M-38 10Q-46 24 -36 33Q0 43 37 33Q46 22 37 10Q0 20 -38 10Z', '#fffaf0', 4); // подушка
      put(0, 6, () => {
        oval(0, 0, 21, 22, '#ffd2b0', 3.6); for (const s of [-1, 1]) { pen(3.2); g.beginPath(); g.arc(s * 8.5, 1, 5, .25, Math.PI - .25); g.stroke(); line([[s * 8.5 - 5, -8 - blink * 3], [s * 8.5 + 5, -8 - blink * 3]], 2.8, '#6b3a26'); oval(s * 14, 9, 4, 2.6, '#ff9a8a', 0); }
        shape('M-11 9Q-5 5 0 8Q5 5 11 9Q5 13 0 10.500Q-5 13 -11 9Z', '#6b3a26', 1.6); if (q > 0) oval(0, 15, 1.5 + q * 2.2, 1.5 + q * 2.4, '#5b1233', 2); else line([[-3, 15], [3, 15]], 2.6);
        shape('M-23 -8Q-20 -40 10 -43Q36 -42 41 -18Q31 -27 20 -24Q24 -16 23 -8Z', '#7cc9ee', 3.6); g.save(); g.clip(P('M-23 -8Q-20 -40 10 -43Q36 -42 41 -18Q31 -27 20 -24Q24 -16 23 -8Z')); for (const s of [-16, 0, 16, 32]) line([[s - 5, -46], [s + 5, 0]], 5, '#fffaf0'); g.restore(); shape('M-23 -8Q-20 -40 10 -43Q36 -42 41 -18Q31 -27 20 -24Q24 -16 23 -8Z', null, 3.6);
        rect(-26, -13, 52, 10, 5, '#fffaf0', 3.4); oval(43, -13 + q, 8, 8, '#ff7fb0', 3.2);
      }, 1 + q * .025);
    }, 1, a);
  }

  // ---- корабль. Длина 720, нос вправо, середина в нуле ----
  const HULL = 'M-290 -62Q-296 -96 -250 -98L150 -98Q296 -92 352 6Q296 92 150 98L-250 98Q-296 96 -290 62Z', HOLE = 'M78 -6L92 -28L112 -20L128 -36L142 -14L164 -4L152 16L168 38L140 46L130 66L108 54L84 62L86 34L68 20Z';
  const WIN = []; for (let c = 0; c < 5; c++) for (const y of [-38, 38]) WIN.push([-226 + c * 62, y]);
  const shade = q => ({ k: q < .5 ? 1 - q * 1.2 : .55 + .45 * (q >= 1 ? 1 : 1 + 2.4 * (q * 2 - 2) ** 3 + 1.4 * (q * 2 - 2) ** 2) }); // предмет сжался, стал другим и выскочил
  function antenna() { line([[0, 6], [0, -64]], 11); line([[0, 6], [0, -64]], 5, '#cfd8ee'); put(0, -66, () => { shape('M-30 -24Q-26 16 12 22Z', '#f4f8ff', 4.5); line([[-9, 0], [14, -18]], 5); oval(15, -19, 6, 6, '#ff5a5f', 3.2); }); }
  function lamp(glow = 1) { line([[0, 6], [0, -70]], 13); line([[0, 6], [0, -70]], 6, '#ffc531'); if (glow) { fill('#fff3a055'); g.beginPath(); g.moveTo(-44, -66); g.lineTo(44, -66); g.lineTo(74, 2); g.lineTo(-74, 2); g.fill(); } shape('M-24 -128Q0 -136 24 -128L50 -70Q0 -52 -50 -70Z', '#ff7a5a', 5); line([[-11, -131], [-20, -63]], 4, '#ffe0a8'); line([[11, -131], [20, -63]], 4, '#ffe0a8'); for (let i = 0; i < 9; i++) { const x = -46 + i * 11.5, y = -68 + 9 * Math.sin(i / 8 * Math.PI); line([[x, y], [x, y + 13]], 6.5); line([[x, y], [x, y + 12]], 3, '#ffc531'); } }
  function engine() { shape('M16 -44L-62 -62V62L16 44Z', '#a9b8d8', 5); shape('M-62 -62Q-80 0 -62 62Q-46 0 -62 -62Z', '#57506e', 5); line([[-22, -50], [-22, 50]], 4); line([[2, -42], [2, 42]], 4); }
  function washer(t) { rect(-112, -70, 126, 140, 14, '#f4f8ff', 5.5); line([[-110, -42], [12, -42]], 4); rect(-100, -62, 42, 12, 6, '#7fe0c8', 3.4); oval(-28, -56, 6, 6, '#ff5a5f', 3.2); oval(-6, -56, 7, 7, '#ffc531', 3.2); oval(-49, 14, 45, 45, '#8a93b8', 4.5); oval(-49, 14, 35, 35, '#5cc4ee', 4.5); g.save(); g.beginPath(); g.arc(-49, 14, 33, 0, TAU); g.clip(); g.translate(-49, 14); g.rotate(t * 5); fill('#2f8fd0'); g.beginPath(); g.ellipse(0, 20, 44, 24, 0, 0, TAU); g.fill(); rect(-22, -16, 20, 28, 7, '#ff7fb0', 3); rect(4, 2, 24, 13, 6, '#ffd23f', 3); g.restore(); for (const [x, y, r] of [[-62, 2, 6], [-38, 22, 5], [-50, 34, 4]]) oval(x, y, r, r, '#e6f8ff', 0); }
  function stub() { rect(-306, -40, 30, 80, 8, '#57506e', 5); for (const [y, e, c] of [[-22, -34, '#e8472b'], [2, 12, '#ffc531'], [24, 40, '#5cc4ee']]) { for (const [w, v] of [[9, INK], [4.5, c]]) { pen(w, v); g.beginPath(); g.moveTo(-304, y); g.quadraticCurveTo(-330, y, -336, e); g.stroke(); } } } // мотор отвалился
  function flame(k, t) { if (k <= .02) return; const L = 92 * k * (1 + Math.sin(t * 31) * .07); shape(new Path2D(`M-66 -34Q${-80 - L * .6} -40 ${-72 - L} 0Q${-80 - L * .6} 40 -66 34Z`), '#ffb52e', 4.5); shape(new Path2D(`M-68 -16Q${-76 - L * .4} -18 ${-72 - L * .62} 0Q${-76 - L * .4} 18 -68 16Z`), '#fff3a8', 0); }
  // o: { t, lamp, wash: превращения 0..1, hole: 0..1, flame: 0..1, cap: null или дыхание спящего в колпаке, dirt, bare: мотор отвалился, видны провода }
  function ship(ctx, o = {}) {
    start(ctx); const t = o.t || 0, L = o.lamp || 0, W = o.wash || 0;
    put(-60, -98, () => L < .5 ? antenna() : lamp(), shade(L).k * (L < .5 ? 1 : 1.1)); flame(o.flame || 0, t); if (o.bare) stub(); else put(-286, 0, () => { if (W < .5) engine(); else washer(t); }, shade(W).k);
    if (o.flame && W < .5) put(-286, 0, () => flame(o.flame, t));
    shape('M-210 -96L-262 -150H-214L-130 -96ZM-210 96L-262 150H-214L-130 96Z', '#2f9fa6', 5); const c = g.createLinearGradient(0, -98, 0, 98); c.addColorStop(0, '#ffffff'); c.addColorStop(.55, '#f1f5ff'); c.addColorStop(1, '#b9c7e4'); shape(HULL, c, 6);
    g.save(); g.clip(P(HULL)); fill('#2f9fa6'); g.fillRect(-300, -6, 480, 12); fill('#e8472b'); g.fillRect(-300, 74, 660, 9); for (const x of [-262, 70]) line([[x, -98], [x, 98]], 3, '#c3cfe6'); line([[-240, -84], [120, -84]], 7, '#ffffff'); g.restore();
    shape('M206 -62Q282 -48 316 2Q262 16 206 10Q194 -26 206 -62Z', o.dirt ? '#57506e' : '#5cc4ee', 5); if (!o.dirt) { line([[222, -46], [258, -32]], 6, '#d6f2ff'); } else line([[224, -50], [246, -28], [236, -10], [268, 4]], 3.4, '#cfd8ee');
    WIN.forEach(([x, y], i) => { if (o.cap != null && Math.abs(x + 102) < 40 && y < 0) return; sleeper(x, y, 24, i); }); if (o.cap != null && o.cap !== false) cap(-102, -36, o.cap, o.roll || 0);
    if (o.hole > 0) { put(118, 14, () => { g.translate(-118, -14); shape(HOLE, '#3b2a52', 5.5); g.save(); g.clip(P(HOLE)); oval(104, 40, 30, 20, '#57407a', 0); line([[90, -30], [104, 2], [96, 30]], 5, '#7f69ab'); g.restore(); pen(3.5, '#ffffff'); }, clamp(o.hole)); } else { rect(78, -46, 82, 96, 14, '#e4ebf8', 4); oval(146, 2, 5, 5, '#ffc531', 3); }
  }
  // Капсула со спящим
  function pod(ctx, x, y, a, k, i) { start(ctx); put(x, y, () => { rect(-36, -23, 72, 46, 23, ['#fffaf0', '#dff2fe', '#fff0c8'][i % 3], 4); line([[-20, -21], [-20, 21]], 3, '#a9b8d8'); sleeper(6, 0, 17, i); }, k, a); }

  // ---- кнопка «Не падать»: палец вниз, корабль вверх. up: насколько отжата ----
  function button(ctx, x, y, up, k = 1, ped = true) {
    start(ctx); put(x, y, () => {
      const lift = up * 26; if (ped) { shape('M-42 0L-34 -62H34L42 0Z', '#a9b8d8', 4.5); line([[-36, -30], [36, -30]], 4, '#dbe5f8'); oval(0, -62, 52, 15, '#ffc531', 4.5); g.save(); g.beginPath(); g.ellipse(0, -62, 51, 14, 0, 0, TAU); g.clip(); for (let i = -4; i < 5; i++) line([[i * 22 - 10, -40], [i * 22 + 10, -84]], 8, INK); g.restore(); oval(0, -62, 52, 15, null, 4.5); oval(0, -65, 39, 11, '#57506e', 4); }
      shape(new Path2D(`M-36 ${-66 - lift}V-65Q0 -50 36 -65V${-66 - lift}Z`), '#a3203c', 4.5); put(0, -70 - lift, () => top(ped ? .52 : 1));
    }, k);
  }
  function top(flat = 1) { g.save(); g.scale(1, flat); oval(0, 0, 37, 37, ball(0, 0, 37, ['#ff9a92', '#ff4b4f', '#d42a3c']), 4.5 / Math.sqrt(flat)); shape('M0 -24L20 -1H9V20H-9V-1H-20Z', '#fffaf0', 3.4); g.restore(); }
  // Она же, когда до неё дотронулась планета: обычная пуговица, только огромная
  function sewn(ctx, x, y, k, a) { start(ctx); put(x, y, () => { oval(0, 5, 40, 40, '#a3203c', 4.5); oval(0, 0, 40, 40, ball(0, 0, 40, ['#ff9a92', '#ff5a5f', '#e03a48']), 4.5); oval(0, 0, 27, 27, '#f4525a', 3.4); for (const [p, q] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) oval(p, q, 5, 5, INK, 0); line([[-9, -9], [9, 9]], 5, '#fff4dc'); line([[9, -9], [-9, 9]], 5, '#fff4dc'); pen(4, '#fff4dc'); g.beginPath(); g.moveTo(9, 9); g.quadraticCurveTo(24, 20, 20, 44); g.stroke(); }, k, a); }

  // ---- куда летели: KX-2207 c. Нормальная планета, единственная во всей игре. Вокруг прицел с именем ----
  function target(ctx, x, y, r, name = 1) {
    start(ctx); put(x, y, () => {
      for (const [a, b, r] of [[-142, -66, 15], [146, 42, 10]]) { oval(a, b, r, r, '#e9eef8', 4); oval(a - r * .25, b - r * .2, r * .3, r * .3, '#c3cfe6', 0); } // две луны
      oval(0, 0, 108, 108, '#bfe6ff33', 0); oval(0, 0, 100, 100, ball(0, 0, 100, ['#d5f1ff', '#5aa9dc', '#1f5c98']), 4); g.save(); g.beginPath(); g.arc(0, 0, 98, 0, TAU); g.clip();
      shape('M-70 -50Q-40 -76 -8 -58Q16 -40 -6 -22Q-30 -18 -38 4Q-62 10 -76 -14Z', '#7fae8c', 0); shape('M14 2Q44 -12 66 8Q78 34 50 52Q34 78 16 56Q20 30 14 2Z', '#7fae8c', 0); shape('M-60 44Q-36 34 -22 52Q-34 74 -56 66Z', '#7fae8c', 0);
      for (const [a, b, l, w] of [[-90, -30, 80, 9], [-20, -72, 70, 7], [6, -14, 86, 8], [-70, 30, 74, 8], [-16, 74, 60, 6]]) line([[a, b], [a + l, b - 5]], w, '#ffffffcc'); g.restore(); oval(0, 0, 100, 100, null, 4);
      if (!name) return; g.globalAlpha *= name; for (const [s, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) line([[s * 122, v * 92], [s * 122, v * 122], [s * 92, v * 122]], 4, '#ffffff'); g.font = '900 36px Bitter,Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; fill('#ffffff'); g.fillText('KX-2207 c', 0, 162); g.globalAlpha /= name;
    }, r / 100);
  }

  // ---- спасательная шлюпка. Ширина около 130, середина в нуле. Окно в спасательном круге: сразу видно, зачем она ----
  const POD = 'M-60 46Q-70 -12 -38 -50Q0 -78 38 -50Q70 -12 60 46Q0 70 -60 46Z';
  // o: { men: [куда смотрят] или null, look, fire: 0..1, broken }
  function boat(ctx, x, y, k = 1, a = 0, o = {}) {
    start(ctx); put(x, y, () => {
      if (o.fire) put(0, 56, () => { shape(`M-26 0Q-30 ${26 * o.fire} 0 ${60 * o.fire}Q30 ${26 * o.fire} 26 0Z`, '#ffb52e', 4); });
      for (const s of [-1, 1]) line([[s * 44, 48], [s * 58, 72], [s * 70, 72]], 9); for (const s of [-1, 1]) line([[s * 44, 48], [s * 58, 72], [s * 70, 72]], 3.6, '#cfd8ee');
      const c = g.createLinearGradient(-60, 0, 60, 0); c.addColorStop(0, '#ffffff'); c.addColorStop(.6, '#f1f5ff'); c.addColorStop(1, '#b9c7e4'); shape(POD, c, 5.5); g.save(); g.clip(P(POD)); fill('#2f9fa6'); g.fillRect(-80, 36, 160, 12); fill('#e8472b'); g.fillRect(-80, -62, 160, 9); g.restore(); shape(POD, null, 5.5);
      oval(0, -4, 40, 40, '#fffaf0', 5); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, -4, 34, i * TAU / 4 + .45, i * TAU / 4 + 1.12); pen(11, '#e8472b'); g.lineCap = 'butt'; g.stroke(); g.lineCap = 'round'; } oval(0, -4, 40, 40, null, 4);
      oval(0, -4, 28, 28, o.broken ? '#3b2a52' : '#5cc4ee', 4);
      if (o.men) { g.save(); g.beginPath(); g.arc(0, -4, 27, 0, TAU); g.clip(); for (const [id, dx, dy] of [['kisel', -17, 0], ['glaz', 17, -1], ['valenok', 0, 7]]) man(g, id, { x: dx, y: 41 + dy, k: .36, look: o.look || [0, 0], brow: o.brow || 0, mouth: o.mouth || 'flat' }); start(ctx); g.restore(); oval(0, -4, 28, 28, null, 4); }
      if (o.broken) { shape('M-20 -12L-6 -10L-10 2L4 6L-4 20Q-26 16 -27 -4Z', '#8fd0f0', 3); line([[28, 20], [40, 8], [48, 20], [58, 8]], 3.6, '#8a93b8'); put(-44, 14, () => { for (const b of [.7, -.7]) put(0, 0, () => rect(-13, -4.5, 26, 9, 4, '#ffe3b8', 3), 1, b); }); }
    }, k, a);
  }
  // Парашют шлюпки после облака: семейные трусы. Низ строп в (0, 150)
  function pants(ctx, x, y, k = 1, t = 0, a = 0, ropes = true) {
    start(ctx); put(x, y, () => {
      const w = Math.sin(t * 6) * 4; if (ropes) for (const s of [-106, -24, 24, 106]) line([[s, 48], [0, 150]], 3.2);
      const d = new Path2D(`M-74 -62Q0 -84 74 -62Q112 -20 ${120 + w} 46Q70 ${70 + w} 16 48L0 4L-16 48Q-70 ${70 - w} ${-120 + w} 46Q-112 -20 -74 -62Z`); shape(d, '#ffd6e8', 5.5); g.save(); g.clip(d); for (const [p, q] of [[-78, -12], [-42, -34], [-44, 20], [-92, 30], [0, -30], [44, -34], [78, -12], [46, 20], [94, 30]]) oval(p, q, 9, 9, '#ff4f9a', 0); line([[-16, 48], [-10, 30]], 4); g.restore(); shape(d, null, 5.5);
      const b = new Path2D('M-74 -62Q0 -84 74 -62L78 -44Q0 -66 -78 -44Z'); shape(b, '#5cc4ee', 5); line([[-4, -62], [-12, -40]], 4, '#fffaf0'); line([[4, -62], [12, -42]], 4, '#fffaf0');
    }, k, a);
  }
  // Она же разбитая, на карте: лежит в складках, на мачте сушатся трусы. i: которое из мест, kick: подпрыгнула
  let nudged = -9; const nudge = t => { nudged = t; };
  function stranded(ctx, i, t, calm) {
    const { x, y } = TOWN.BOATS[i], s = t - nudged, hop = !calm && s >= 0 && s < .5 ? Math.sin(s * TAU) : 0; start(ctx); put(x, y, () => { fill(skin.shade); g.beginPath(); g.ellipse(4, 8, 150, 30, 0, 0, TAU); g.fill(); });
    const sway = calm ? .05 : Math.sin(t * 1.5) * .06; put(x + 52, y - 6 - Math.max(0, hop) * 14, () => { for (const [w, c] of [[11, INK], [5, '#cfd8ee']]) line([[0, 0], [30, -196]], w, c); put(30, -190, () => { start(ctx); pants(ctx, 46, 26, .46, calm ? 0 : t * .5, .28, false); line([[0, 0], [16, 2]], 5); }, 1, sway); start(ctx); });
    boat(ctx, x - 6, y - 72 - Math.max(0, hop) * 18, 1.28, -.3 + hop * .06, { broken: true }); start(ctx); put(x, y + 2, () => ground(ctx), .52); start(ctx);
  }

  // Её столкнули: перелетает с места корабля к краю ковра. q от 0 до 1
  function flung(ctx, q, t) { const [a, b] = TOWN.BOATS; ctx.save(); ctx.translate(a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q - 72 - Math.sin(q * Math.PI) * 300); ctx.rotate(-.3 - q * TAU); ctx.scale(1.28, 1.28); pants(ctx, 30, -150, .5, t, .28, false); boat(ctx, 0, 0, 1, 0, { broken: true }); ctx.restore(); }

  // Парашют: был белый купол в полоску, стал ковёр. wave: как полощется
  function chute(ctx, x, y, k, wave) { start(ctx); put(x, y, () => { for (const s of [-1, -.35, .35, 1]) line([[s * 150, 4], [0, 190]], 3.4, '#33253f'); shape(new Path2D(`M-170 10Q-160 ${-130 + wave * 6} 0 -134Q160 ${-130 - wave * 6} 170 10Q142 -14 113 8Q85 -16 57 8Q28 -16 0 8Q-28 -16 -57 8Q-85 -16 -113 8Q-142 -14 -170 10Z`), '#fffaf0', 5); for (const s of [-1, 1]) shape(new Path2D(`M${s * 57} 8Q${s * 62} -90 ${s * 14} -132Q${s * 120} -126 ${s * 113} 8Q${s * 85} -16 ${s * 57} 8Z`), '#ff6a5a', 4); }, k); }
  function rug(ctx, x, y, k, t) {
    start(ctx); put(x, y, () => {
      const dy = u => Math.sin(u * 5 + t * 7) * 12 - Math.sin(u * Math.PI) * 46, W = 380, H = 92, X = u => (u - .5) * W, top = [], bot = []; for (let i = 0; i <= 16; i++) { const u = i / 16; top.push([X(u), dy(u) - H / 2]); bot.push([X(u) * 1.06, dy(u) + H / 2]); }
      for (const u of [.03, .35, .65, .97]) line([[X(u), dy(u) + 30], [0, 196]], 3.4); const p = new Path2D(); top.forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](...q)); bot.reverse().forEach(q => p.lineTo(...q)); p.closePath(); shape(p, skin.rug[0], 6);
      g.save(); g.clip(p); for (let i = 0; i < 4; i++) { const u = .125 + i * .25, a = X(u), b = dy(u); for (const [r, c] of [[44, skin.edge], [29, skin.trim], [13, skin.edge]]) { fill(c); g.beginPath(); g.moveTo(a, b - r); g.lineTo(a + r, b); g.lineTo(a, b + r); g.lineTo(a - r, b); g.fill(); } } g.restore(); shape(p, null, 6);
      for (const s of [0, 1]) for (let i = 0; i < 6; i++) { const yy = dy(s) - H / 2 + 8 + i * 15, xx = X(s) * (1 + .06 * i / 5); line([[xx, yy], [xx + (s ? 24 : -24), yy + 3]], 8); line([[xx, yy], [xx + (s ? 23 : -23), yy + 3]], 4, '#ffd968'); }
    }, k);
  }
  // Облако планеты: розовое и пухлое
  function cloud(ctx, x, y, k, c = skin.cloud[0], hi = skin.cloud[1]) { start(ctx); put(x, y, () => { const B = [[-62, 8, 30], [-30, -16, 38], [14, -24, 44], [54, -2, 34], [78, 16, 22], [0, 16, 36], [-84, 22, 18]]; fill(INK); g.beginPath(); for (const [a, b, r] of B) { g.moveTo(a + r + 5, b); g.arc(a, b, r + 5, 0, TAU); } g.fill(); fill(c); g.beginPath(); for (const [a, b, r] of B) { g.moveTo(a + r, b); g.arc(a, b, r, 0, TAU); } g.fill(); fill(hi); g.beginPath(); for (const [a, b, r] of B.slice(0, 4)) { g.moveTo(a, b - r * .3); g.arc(a - r * .2, b - r * .3, r * .5, 0, TAU); } g.fill(); }, k); }
  // Пуф: комок вырос и разлетелся клочьями. q от 0 до 1
  function puff(ctx, x, y, r, q, c = '#fff4fa', tuft) {
    if (q <= 0 || q >= 1) return; start(ctx); const e = 1 - (1 - q) ** 3, n = 11, B = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + .3, v = .8 + (i * 7 % 5) * .1, d = r * (.58 + .62 * e) * v, s = r * .46 * (q < .1 ? .8 + q * 2 : 1 - ((q - .18) / .82) ** 1.6) * (.75 + (i * 5 % 4) * .13); if (s > 1) B.push([x + Math.cos(a) * d, y + Math.sin(a) * d * .86, s]); } if (q < .42) B.push([x, y, r * .74 * (1 - (q / .42) ** 4)]);
    fill(INK); g.beginPath(); for (const [a, b, s] of B) { g.moveTo(a + s + 4, b); g.arc(a, b, s + 4, 0, TAU); } g.fill(); fill(c); g.beginPath(); for (const [a, b, s] of B) { g.moveTo(a + s, b); g.arc(a, b, s, 0, TAU); } g.fill();
    if (tuft) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .1, d = r * (.6 + 1.5 * e), s = (1 - q) * r * .16; put(x + Math.cos(a) * d, y + Math.sin(a) * d + q * q * r * .8, () => shape('M-10 6Q-8 -8 0 -12Q-1 -4 9 -8Q5 4 10 7Q0 3 -10 6Z', tuft, 3), s / 8, a + q * 5); }
  }
  function crate(ctx, x, y, k, a = 0) { start(ctx); put(x, y, () => { shape('M-40 -66L-26 -82H52L40 -66Z', '#f0c98f', 4.5); shape('M40 -66L52 -82V-16L40 0Z', '#b97f45', 4.5); rect(-40, -66, 80, 66, 3, '#e0a868', 4.5); line([[-40, -52], [40, -52]], 3.4, '#b97f45'); line([[-40, -14], [40, -14]], 3.4, '#b97f45'); rect(-26, -47, 52, 29, 4, '#fffaf0', 3); for (const s of [-1, 1]) { line([[s * 11, -22], [s * 11, -42]], 4); line([[s * 11 - 6, -36], [s * 11, -43], [s * 11 + 6, -36]], 4); } }, k, a); } // на ящике строго: верх вот тут

  // ---- планета издалека: клубок в коврах и мхе ----
  function planet(ctx, x, y, r, t = 0, look) {
    const was = skin; if (look) skin = look; const moss = skin.wet[0]; start(ctx); put(x, y, () => {
      oval(0, 0, 100, 100, ball(0, 0, 100, [skin.trim, skin.rug[0], skin.shade]), 4); g.save(); g.beginPath(); g.arc(0, 0, 98, 0, TAU); g.clip();
      for (const [a, b, s] of [[-52, -30, 20], [10, 34, 24], [58, -46, 15], [-20, 74, 16]]) { fill(skin.edge); g.beginPath(); g.moveTo(a, b - s); g.lineTo(a + s * 1.3, b); g.lineTo(a, b + s); g.lineTo(a - s * 1.3, b); g.fill(); fill(skin.trim); g.beginPath(); g.moveTo(a, b - s * .5); g.lineTo(a + s * .6, b); g.lineTo(a, b + s * .5); g.lineTo(a - s * .6, b); g.fill(); }
      shape('M18 -68Q44 -84 66 -66Q86 -40 64 -30Q40 -20 24 -34Q2 -50 18 -68Z', moss, 3.4); shape('M-84 14Q-60 0 -42 18Q-26 40 -48 52Q-76 60 -90 40Z', moss, 3.4); shape('M40 50Q62 40 74 54Q70 74 48 78Q30 66 40 50Z', moss, 3.4);
      g.restore(); oval(0, 0, 100, 100, null, 4); cloud(g, -54 + Math.sin(t * .5) * 3, -62, .42); cloud(g, 62 - Math.sin(t * .5) * 3, 22, .5); cloud(g, -30 + Math.sin(t * .4 + 1) * 3, 70, .36);
    }, r / 100); skin = was;
  }

  // ---- корабль на карте города. Он же в сцене, поэтому переход без шва ----
  // yard: null (сразу после падения, контуров нет) или { parts: [что стоит], now: что делают, p: доля, hot: что можно начать, ready: можно лететь }
  // lean, up: наклон и середина корпуса над землёй. Чем больше деталей, тем ровнее и выше: pose(n) задаёт цель, wreck к ней плавно подходит
  const LEAN = .15, UP = 66, AT = { lean: LEAN, k: .66, up: UP, W: 620, H: 360, FX: 330, FY: 300 }, goal = { lean: LEAN, up: UP }, N = 6;
  let bed = null, jolt = 0, last = 0; const hulls = {};
  const pose = (n, now) => { goal.lean = LEAN * (1 - n / N); goal.up = UP + 30 * n / N; if (now) Object.assign(AT, goal); };
  const spot = (lx, ly) => { const { x, y } = TOWN.WRECK, c = Math.cos(AT.lean), s = Math.sin(AT.lean); return [x + (lx * c - ly * s) * AT.k, y - AT.up + (lx * s + ly * c) * AT.k]; }; // точка корабля в точку карты
  const FOLDS = 'M-262 20Q-236 -6 -190 2Q-150 12 -112 -2Q-60 -12 -10 4Q50 14 96 -4Q150 -20 196 2Q236 -22 268 6Q286 22 262 32Q120 44 0 42Q-150 44 -250 34Q-272 30 -262 20Z';
  function ground(c) { start(c); shape(FOLDS, skin.rug[2], 5); line([[-214, 18], [-176, 14], [-140, 22]], 4, '#8d76b8'); line([[-50, 12], [-4, 20], [44, 16]], 4, '#8d76b8'); line([[120, 12], [164, 6], [204, 16]], 4, '#8d76b8'); line([[-90, 28], [-30, 31], [40, 29]], 5, '#c9b8e6'); } // ковёр собрался складками
  // Неподвижный корпус рисуется один раз на каждый набор деталей
  const HB = [-420, -250, 800, 420];
  // Корабль везут по кускам (SHIP.HAUL): куски стоят рядом, стык рваный зубцами и у соседей один и тот же. ids: какие куски есть
  const CX = { bunk: -40, belly: 121, nose: 262, tail: -228 }, teeth = (p, x, up, from) => { const n = 23, z = [0, 9, -7, 6, -9, 8, -4]; for (let i = 0; i < n; i++) { const j = up ? n - 1 - i : i; p[from && !i ? 'moveTo' : 'lineTo'](x + (Math.abs(x) > 395 ? 0 : z[j % 7]), -260 + j * 20); } };
  const runs = ids => [...SHIP.HAUL].sort((a, b) => a.x[0] - b.x[0]).filter(p => ids.includes(p.id)).reduce((l, p) => { if (l.length && l.at(-1)[1] === p.x[0]) l.at(-1)[1] = p.x[1]; else l.push([...p.x]); return l; }, []);
  const area = ids => { const p = new Path2D(); for (const [a, b] of runs(ids)) { teeth(p, a, false, true); teeth(p, b, true); p.closePath(); } return p; };
  // Рваные края и пунктир там, где куска ещё нет
  function torn(x, ids, ghost) {
    const rest = SHIP.HAUL.map(p => p.id).filter(id => !ids.includes(id)); start(x); if (ghost && rest.length) { x.save(); x.clip(area(rest)); x.fillStyle = '#fffaf03d'; x.fill(P(HULL)); pen(12); x.stroke(P(HULL)); x.setLineDash([22, 17]); x.lineCap = 'butt'; pen(7, '#fffaf0'); x.stroke(P(HULL)); x.restore(); }
    start(x); x.save(); x.clip(P(HULL)); for (const r of runs(ids)) for (const e of r) if (Math.abs(e) < 395) { const p = new Path2D(); teeth(p, e, false, true); pen(13); x.stroke(p); } x.restore();
  }
  function hull(parts, got) {
    const key = [...parts].sort().join() + (got ? ':' + got : ''); if (hulls[key]) return hulls[key]; for (const k in hulls) { hulls[k].width = 0; delete hulls[k]; } return hulls[key] = paintHull(parts, got, true, 1.6);
  }
  const bits = {}, bit = id => bits[id] ||= paintHull([], [id], false, 1.3);
  // Один кусок серединой в точке 0, 0. Спящий в спальне дышит
  function chunk(ctx, id, t = 0, calm) { ctx.drawImage(bit(id), HB[0] - CX[id], HB[1], HB[2], HB[3]); start(ctx); if (id === 'bunk') cap(-102 - CX.bunk, -36, calm ? 0 : Math.sin(t * 1.7), 0); start(ctx); }
  // Картинки для кнопок и карты: кусок отдельно и всё, что ещё лежит вдали
  const shots = {}, shoot = (key, w, h, fn) => { if (shots[key]) return shots[key]; const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); return shots[key] = c.toDataURL(); };
  const chunkIcon = id => shoot(id, 168, 168, x => { const [dy, r] = { bunk: [66, 168], belly: [0, 112], nose: [0, 112], tail: [0, 160] }[id]; x.translate(84, 84); x.scale(84 / r, 84 / r); x.translate(0, dy); chunk(x, id, 0, true); });
  const remains = ids => shoot('r' + ids, 300, 200, x => { x.translate(150, 118); x.rotate(.13); x.scale(.39, .39); const c = paintHull([], ids.length < SHIP.HAUL.length ? ids : null, false, .8); x.drawImage(c, HB[0], HB[1], HB[2], HB[3]); c.width = 0; start(x); if (ids.includes('bunk')) cap(-102, -36, 0, 0); });
  function paintHull(parts, got, ghost, q) {
    const c = document.createElement('canvas'), n = parts.length, has = id => parts.includes(id); c.width = HB[2] * q; c.height = HB[3] * q; const x = c.getContext('2d'); x.scale(q, q); x.translate(-HB[0], -HB[1]); x.save(); if (got) x.clip(area(got));
    ship(x, { t: .7, lamp: 1, bare: !has('motor'), wash: 1, hole: 1, cap: false, dirt: true }); if (has('glass')) { start(x); shape('M206 -62Q282 -48 316 2Q262 16 206 10Q194 -26 206 -62Z', '#8a93b8', 5); }
    start(x); x.save(); x.clip(P(HULL)); fill(`rgba(104,88,120,${.2 * (1 - n / N)})`); x.fillRect(-300, -100, 660, 200); x.restore(); // грязь сходит с каждой деталью
    if (n < 3) put(-196, -58, () => { for (const a of [.75, -.75]) put(0, 0, () => { rect(-30, -9, 60, 18, 8, '#ffe3b8', 4); }, 1, a); }, .8); if (n < 5) line([[186, 60], [204, 44], [222, 62], [244, 50]], 4, '#8a93b8'); if (n < 2) line([[-40, 84], [-22, 66], [-2, 82]], 4, '#8a93b8'); x.restore(); if (got) torn(x, got, ghost); return c; // пластырь крест-накрест и вмятины
  }
  // Корабль в своих точках: корпус, детали, пустые места. skip: эту деталь рисует кто-то другой, пока она летит. y.got: какие куски корпуса уже привезли, нет его: корабль целый
  function body(ctx, t, calm, y, o = {}) {
    const parts = y?.parts || [], got = y?.got?.length < SHIP.HAUL.length ? y.got : null, A = typeof PartsArt !== 'undefined' ? PartsArt : null, tt = calm ? .7 : t, draw = back => { if (!A || !y) return; for (const id in A.AT) { if (A.BACK.includes(id) !== back || id === o.skip) continue; if (parts.includes(id)) A.part(ctx, id, tt, { ring: id === 'bell' && !calm && (o.ring || t % 9 < .7 && !y.quiet) ? 1 : 0 }); else if (id === y.now) A.half(ctx, id, y.p || 0, tt); else if (!got) A.gap(ctx, id, id === y.hot, tt); } };
    start(ctx); if (y?.ready) { if (!calm) put(-334, 0, () => flame(.5 + .12 * Math.sin(t * 9), t)); bunting(tt); } draw(true); if (y?.dents || y?.bumps) dents(ctx, y.dents ?? dented(y.bumps)); ctx.drawImage(hull(parts, got), HB[0], HB[1], HB[2], HB[3]); start(ctx); if (!got || got.includes('bunk')) cap(-102, -36, calm ? 0 : Math.sin(t * 1.7), 0); draw(false); start(ctx);
  }
  // Можно лететь: от торшера к фуражке штурмана натянуты носки
  function bunting(t) { const str = (x0, y0, x1, y1, n, dip) => { pen(4); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + dip * 2, x1, y1); g.stroke(); for (let i = 1; i <= n; i++) { const q = i / (n + 1), x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * q + dip * 4 * q * (1 - q); put(x, y, () => shape('M-8 -1H7V14Q20 15 18 25H-3Q-9 23 -8 14Z', ['#ff5a5f', '#ffd23f', '#5cc4ee', '#8ed672'][i % 4], 3.4), 1.1, Math.sin(t * 2.4 + i) * .16); } }; str(-8, -214, 176, -206, 3, 12); }
  // Шишки на борту: торчат по всему краю. Чем больше набили, тем больше видно, но сколько ни набей, корабль под ними не пропадёт
  const DENTS = [[-20, -98, 0], [30, -98, 0], [226, -82, .5], [-120, -98, 0], [130, 99, 3.14], [290, -54, .8], [20, 98, 3.14], [-236, -98, 0], [300, 62, 2.5], [-90, 98, 3.14], [200, 92, 2.9], [122, -98, 0], [-150, 98, 3.14], [330, -22, 1.2], [76, 98, 3.14], [5, -98, 0], [258, 80, 2.7], [-35, 98, 3.14], [326, 42, 2], [-238, 98, 3.14], [-95, -98, 0], [170, 97, 3.05], [-120, 98, 3.14], [262, -68, .65]];
  const dented = n => n > 0 ? Math.min(DENTS.length, Math.max(1, Math.round(Math.sqrt(n) * 1.6))) : 0;
  function dents(ctx, n) { start(ctx); for (const [x, y, a] of DENTS.slice(0, n)) knob(x, y, 2.1, a); }
  // Место, где лежал корабль, после отлёта: складки и шест с носком. Чтобы было видно, где ждать
  let pole = true; const stick = on => { pole = on; };
  function left(ctx, t) { const { x, y } = TOWN.WRECK; start(ctx); put(x, y, () => { ground(ctx); if (!pole) return; line([[-30, 24], [-30, -112]], 11); line([[-30, 24], [-30, -112]], 5, '#e8a45a'); put(-28, -110, () => shape('M0 -8H46Q52 20 88 20Q104 36 84 46H34Q20 42 22 28H0Z', '#8fd6ff', 5), 1, Math.sin(t * 1.8) * .07); put(-28, -110, () => { line([[0, -8], [0, 28]], 7, '#ffcd34'); }, 1, Math.sin(t * 1.8) * .07); }); start(ctx); }
  const thud = (k = 1) => { jolt = k; }, hop = t => { leap = t; }; // деталь встала: корабль подпрыгнул. hop(t): в миг t взлетит, повисит и сядет
  let leap = -99;
  function wreck(ctx, t, calm, y = null) {
    const { x: X, y: Y } = TOWN.WRECK, dt = Math.max(0, Math.min(.05, t - last)); last = t; const e = calm ? 1 : 1 - Math.exp(-dt * 3.2); AT.lean += (goal.lean - AT.lean) * e; AT.up += (goal.up - AT.up) * e; jolt = Math.max(0, jolt - dt * 1.1);
    start(ctx); put(X, Y, () => { fill(skin.shade); g.beginPath(); g.ellipse(6, 10, 282, 46, 0, 0, TAU); g.fill(); });
    if (AT.up > UP + 1) props(ctx); const up = t - leap, high = calm || up < 0 || up > 2.6 ? 0 : Math.sin(up / 2.6 * Math.PI) ** 1.4 * 150, fly = y?.ready && !calm ? 7 + Math.sin(t * 2.2) * 5 + high : 0, hum = y?.ready && !calm ? Math.sin(t * 40) * .7 : 0, hit = calm ? 0 : Math.sin(jolt * 22) * jolt;
    ctx.save(); ctx.translate(X + hum, Y - AT.up - fly - Math.abs(hit) * 20); ctx.rotate(AT.lean + hit * .05); ctx.scale(AT.k, AT.k); body(ctx, t, calm, y); ctx.restore(); start(ctx); put(X, Y, () => ground(ctx)); start(ctx);
    const [wx, wy] = spot(-102, -36), [sx, sy] = spot(-300, -66), motor = y?.parts.includes('motor'), n = y?.parts.length || 0, no = id => y?.got && !y.got.includes(id);
    if (motor) { if (!calm) for (let i = 0; i < 5; i++) { const q = (t * .22 + i / 5) % 1, r = (4 + q * 11) * Math.min(1, (1 - q) * 5), [bx, by] = spot(-400, -20); g.globalAlpha = .95; oval(bx - q * 54 + Math.sin(q * 6 + i * 2) * 8, by - q * 74, r, r, '#e6f8ff', 2.4); } g.globalAlpha = 1; } // мыльные пузыри вместо дыма
    else if (!no('tail')) for (let i = 0; i < 4; i++) { const q = calm ? .2 + i * .19 : (t * .16 + i / 4) % 1, r = (7 + q * 21) * (1 - n * .12) * Math.min(1, q * 6) * Math.min(1, (1 - q) * 4); if (r < 1) continue; g.globalAlpha = .92; oval(sx + Math.sin(q * 5 + i) * 10 - q * 26, sy - 6 - q * 118, r, r, ['#cfc6dc', '#b9aecb'][i % 2], 3); } g.globalAlpha = 1;
    if (!calm && !no('bunk')) for (let i = 0; i < 2; i++) { const q = (t * .38 + i / 2) % 1; g.globalAlpha = Math.sin(q * Math.PI); put(wx + 26 + q * 16, wy - 24 - q * 34, () => line([[-5, -6], [5, -6], [-5, 6], [5, 6]], 4), .7 + q * .6); } g.globalAlpha = 1;
  }
  // Под нос подложили книги и чемодан: чем ровнее корабль, тем выше стопка
  function props(ctx) { const [x, top] = spot(206, 92), y0 = TOWN.WRECK.y + 12, C = [['#e8472b', 84], ['#2f9fa6', 74], ['#ffc531', 80], ['#a893cf', 70], ['#ff7fb0', 76], ['#5cc4ee', 68]]; start(ctx); for (let i = 0, y = y0; y > top + 2 && i < C.length; i++, y -= 13) { const h = Math.min(13, y - top), [c, w] = C[i], d = (i % 2 ? 5 : -4); rect(x - w / 2 + d, y - h, w, h, 3, c, 3.4); if (h > 8) line([[x - w / 2 + d + 9, y - h / 2], [x - w / 2 + d + 22, y - h / 2]], 3, '#fffaf0'); } }
  return { wear, get skin() { return skin; }, ground, left, stick, knobs, knob: (c, ...a) => { start(c); knob(...a); }, dented, DENTS, folk, bunting: (c, t) => { start(c); bunting(t); }, flame: (c, k, t) => { start(c); flame(k, t); }, MEN, man, helmet, mon, load, comb, ship, pod, button, sewn, chute, rug, cloud, puff, crate, planet, target, boat, pants, stranded, chunk, chunkIcon, remains, CX, flung, nudge, POD: [134, 130], wreck, body, pose, thud, hop, spot, AT, ink: { shape, oval, rect, line, put, pen, fill, ball, start, washer, sewn }, cap: (c, ...a) => { start(c); cap(...a); }, sleeper: (c, ...a) => { start(c); sleeper(...a); } };
})();
