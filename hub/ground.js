// Земля города: море, изломанный берег, песок, низина и поднятые поляны с обрывом, мостики, тропинки, шерстяной лес. Рисуется один раз в большой холст и заново, когда что-то построили.
// Правил нет: на входе список построек, на выходе холст и расставленные предметы. Из чего всё сделано (пряди, камни, грани), знает land.js. Этот же остров видит новичок во вступлении: start.js.
const Ground = (() => {
  const { W, H } = TOWN.CFG, { LANDS, PLOTS, FIRE, FRIDGE, NODES, EDGES, BRIDGES, GATE, WRECK, WAY, NOSE } = TOWN, SQ = .6, DEEP = 46, TAU = Math.PI * 2, rnd = Land.rnd;
  const seeded = n => () => (n = n * 16807 % 2147483647) / 2147483647, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  // Поляны: верхняя кромка и подошва обрыва. fur и flat: силуэт, по нему же трясётся земля при открытии (isles-view.js)
  const RING = Object.fromEntries(LANDS.map((l, i) => [l.id, Land.shore(l.x, l.y, l.rx, l.ry, i * 31 + 5, l.rx > 400 ? 24 : 18, .13)])), FOOT = Object.fromEntries(LANDS.map(l => [l.id, Land.shift(RING[l.id], [l.x, l.y], 1.02, DEEP)]));
  const BLOB = Object.fromEntries(LANDS.map(l => { const p = Land.smooth(RING[l.id]); return [l.id, { flat: p, fur: p, inner: Land.smooth(Land.shift(RING[l.id], [l.x, l.y], .95)) }]; }));
  // Весь остров: берег держится внутри карты, за ним море
  const CX = W / 2, CY = H / 2 + 10, COAST = Land.shore(CX, CY, W * .5, H * .485, 77, 30, .1).map(([x, y]) => { const a = Math.atan2((y - CY) / H, (x - CX) / W), q = Math.pow(Math.pow(Math.abs(Math.cos(a)), 4) + Math.pow(Math.abs(Math.sin(a)), 4), -.25) * .93; return [CX + (x - CX) * q, CY + (y - CY) * q]; }); // почти прямоугольник с мятыми углами: так на нём помещается всё
  const coast = (k, dy = 0) => Land.smooth(Land.shift(COAST, [CX, CY], k, dy));

  // Чья земля насколько приведена в порядок: 0 пустырь, 1 город
  function tidy(land, built) { const all = PLOTS.filter(p => p.land === land).length, here = built.filter(b => PLOTS[b.plot].land === land).length; return clamp(.75 * here / all + .25 * built.length / PLOTS.length, 0, 1); }
  // Хоженые тропинки: от каждого дома до костра. Они шире и с камешками
  function paved(built) { const out = new Set(); for (const b of built) { const r = Folk.route('d' + b.plot, 'c', k => k !== GATE && !!NODES[k]); for (let i = 1; r && i < r.length; i++) out.add([r[i - 1], r[i]].sort().join(' ')); } if (built.length > 1) for (const e of ['a c', 'b c', 'a d', 'b d', 'd in1', 'in0 in1']) out.add(e); return out; }

  // ---- предметы: у каждого места две жизни, хлам на пустыре и зелень в городе ----
  const WILD = ['dry1', 'dry2', 'bump1', 'bump2', 'dry1', 'dry2', 'bump1', 'dry2', 'can', 'twig', 'sock', 'cup', 'trash', 'dry1', 'spring', 'fork', 'twig', 'chair', 'dry2', 'bump2'];
  const CITY = ['tree1', 'flower1', 'bush', 'tree2', 'flower2', 'grass', 'light', 'tree3', 'flower1', 'bench', 'fir', 'bush', 'tree4', 'shroom', 'flower2', 'tree1', 'light', 'line', 'fir', 'flower1'], TALL = /tree|fir|light|line|twig|chair/;
  // Что из предметов шерстяное: [порода из land.js, расцветка, насколько крупно]
  const WOOL = { tree1: [1, 'moss', .95], tree2: [1, 'rose', .95], tree3: [2, 'amber', 1], tree4: [0, 'moss', .95], fir: [0, 'pine', 1], bush: [3, 'moss', 1], dry1: [3, 'amber', .62], dry2: [3, 'moss', .58], bump1: [3, 'pine', .8], bump2: [3, 'rose', .7], grass: [3, 'pine', .6] };
  const seg = EDGES.map(e => e.map(k => NODES[k])), dist = (x, y, [a, b]) => { const dx = b[0] - a[0], dy = (b[1] - a[1]) / SQ, px = x - a[0], py = (y - a[1]) / SQ, t = clamp((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(px - dx * t, py - dy * t); };
  const SPOTS = (() => {
    const r = seeded(4242), out = [];
    for (const l of LANDS) { const want = Math.round(l.rx * l.ry / 2150); let i = 0;
      for (let q = 0; q < 1500 && i < want; q++) {
        const a = r() * 7, k = Math.sqrt(r()) * .88, x = l.x + Math.cos(a) * l.rx * k, y = l.y + Math.sin(a) * l.ry * k;
        if (PLOTS.some(p => ((x - p.x) / 150) ** 2 + ((y - p.y - 14) / 74) ** 2 < 1) || ((x - FIRE.x) / 200) ** 2 + ((y - FIRE.y) / 105) ** 2 < 1 || Object.values(TOWN.HEARTH).some(h => ((x - h.x) / 130) ** 2 + ((y - h.y) / 70) ** 2 < 1) || seg.some(s => dist(x, y, s) < 44) || out.some(o => Math.abs(o.x - x) < 46 && Math.abs(o.y - y) < 21)) continue;
        // высокое не ставим там, где оно закроет калитку, тропинку или участок
        const hides = PLOTS.some(p => Math.abs(p.x - x) < 135 && y > p.y && y - 150 < p.y + 70) || seg.some(s => dist(x, y - 60, s) < 40), low = list => { let k = list[Math.floor(r() * list.length)]; for (let t = 0; hides && TALL.test(k) && t < 30; t++) k = list[Math.floor(r() * list.length)]; return hides && TALL.test(k) ? 'grass' : k; };
        const plot = PLOTS.filter(p => p.land === l.id).sort((a, b) => Math.hypot(a.x - x, (a.y - y) / SQ) - Math.hypot(b.x - x, (b.y - y) / SQ))[0];
        out.push({ x, y, land: l.id, plot: plot.id, rank: 3 + Math.floor(r() * 6), wild: low(WILD), city: (() => { let k; for (let t = 0; t < 12; t++) { k = low(CITY); if (!out.some(o => o.city === k && Math.hypot(o.x - x, o.y - y) < 210)) break; } return k; })(), k: .85 + r() * .3, flip: r() < .5 }); i++;
      } }
    return out.filter(o => Math.hypot((o.x - 1290) / 260, (o.y - 1140) / 90) > 1 /* у костра, самовара и дивана чисто */ && (Math.abs(o.x - FRIDGE.x) > 88 || o.y < FRIDGE.y - 40 || o.y > FRIDGE.y + 46)); // у холодильника чисто
  })();
  // Что стоит на каждом месте сейчас. isles: ступени из isles.js, в тумане пусто
  const seen = isles => new Set(isles.open);
  const props = (built, isles) => SPOTS.map(s => { if (!seen(isles).has(s.land)) return { ...s, kind: null }; const n = built.length, neat = built.some(b => b.plot === s.plot) || n >= s.rank && PLOTS.some(p => p.land === s.land && built.some(b => b.plot === p.id)); return { ...s, kind: neat ? s.city : s.wild }; });

  // ---- лес: рощи в низине и по кромкам полян. Стоит там, где никто не ходит, поэтому нарисован прямо на земле ----
  const KEEP = [[WRECK.x - 40, WRECK.y - 60, 330, 190], [NOSE.x, NOSE.y - 30, 170, 120], ...WAY.map(([x, y]) => [x, y, 95, 62]), [2030, 1400, 380, 170], [2085, 640, 250, 130], [1980, 668, 420, 60], ...[...MONSTER.LIST.filter(m => m.x), SLICK.AT].map(m => [m.x, m.y, 190, 110]), [1520, 1215, 150, 110], [1735, 1215, 130, 60]];
  const inland = (l, x, y, k = 1) => Math.hypot((x - l.x) / (l.rx * k), (y - l.y) / (l.ry * k)), sock = document.createElement('canvas').getContext('2d');
  const tree = (x, y, i) => { const grove = Math.sin(x * .009 + 1) + Math.cos(y * .012), pal = grove > .8 && rnd(i + 3) > .4 ? 'rose' : grove < -.2 && rnd(i + 3) > .55 ? 'amber' : rnd(i + 4) > .45 ? 'pine' : 'moss', r = rnd(i + 6), kind = r < .46 ? 0 : r < .72 ? 1 : r < .84 ? 2 : 3; return [x, y, .8 + rnd(i + 8) * .5, kind, pal, i % 3]; };
  let forest = null; function wood() { // [дерево, земля или null]
    if (forest) return forest; const out = [], inner = coast(.955), free = (x, y, d) => !out.some(([o]) => Math.hypot(o[0] - x, (o[1] - y) * 1.5) < d);
    for (let i = 0; i < 5200 && out.length < 210; i++) { const x = 70 + rnd(i) * (W - 140), y = 90 + rnd(i + 9000) * (H - 150); if (!sock.isPointInPath(inner, x, y) || KEEP.some(([a, b, p, q]) => Math.hypot((x - a) / p, (y - b) / q) < 1) || LANDS.some(l => inland(l, x, y) < 1.16 || inland(l, x, y - DEEP) < 1.16 || inland(l, x, y - 105) < 1.02) || seg.some(s => dist(x, y, s) < 70 || dist(x, y - 60, s) < 50)) continue; if (Math.sin(x * .011 + 2) + Math.cos(y * .013 + x * .004) < -.15 && rnd(i + 7) > .16 || !free(x, y, 50)) continue; out.push([tree(x, y, i), null]); }
    for (const l of LANDS) for (let i = 0, n = 0; i < 400 && n < l.rx / 22; i++) { const a = rnd(i + l.x) * TAU, k = .8 + rnd(i + l.y) * .13, x = l.x + Math.cos(a) * l.rx * k, y = l.y + Math.sin(a) * l.ry * k; if (y > l.y + l.ry * .55 && rnd(i) > .35 || PLOTS.some(p => Math.hypot((x - p.x) / 150, (y - p.y) / 74) < 1 || Math.abs(p.x - x) < 130 && y > p.y && y - 130 < p.y + 74) || Math.hypot((x - FIRE.x) / 230, (y - FIRE.y) / 130) < 1 || Object.values(TOWN.HEARTH).some(h => Math.hypot((x - h.x) / 130, (y - h.y) / 80) < 1) || Math.hypot((x - FRIDGE.x) / 130, (y - FRIDGE.y) / 80) < 1 || seg.some(s => dist(x, y, s) < 56 || dist(x, y - 55, s) < 50) || SPOTS.some(s => Math.hypot(s.x - x, (s.y - y) * 1.6) < 30) || !free(x, y, 40)) continue; n++; out.push([tree(x, y, i + l.x), l.id]); }
    return forest = out.sort((a, b) => a[0][1] - b[0][1]);
  }

  // Какие тропинки рисовать: только те, что куда-то ведут. doors: участки с домом, стройкой или место для следующего дома
  function trails(isles, doors) { const open = new Set(isles.open), keep = k => ['a', 'b', 'c', 'd'].includes(k) || /^d\d/.test(k) && doors.includes(+k.slice(1)); let list = EDGES.filter(e => e.every(k => k !== GATE && k !== 'in1' && open.has(NODES[k][2]) && (!/^d\d/.test(k) || doors.includes(+k.slice(1))))); for (;;) { const n = {}; for (const e of list) for (const k of e) n[k] = (n[k] || 0) + 1; const next = list.filter(e => e.every(k => n[k] > 1 || keep(k))); if (next.length === list.length) return list; list = next; } }
  // skin: окраска острова из planet.js. trees: false, когда деревья поставят потом стоймя (вид с неба, tilt)
  function paint(built, scale, canvas = document.createElement('canvas'), skin = Planet.look(1), isles = Isles.look({ built }), trees = true, { doors = built.map(b => b.plot), ship = true } = {}) {
    canvas.width = W * scale; canvas.height = H * scale; const g = canvas.getContext('2d', { alpha: false }), r = seeded(99), n = built.length, pave = paved(built), here = LANDS.filter(l => seen(isles).has(l.id)).sort((a, b) => a.y - b.y), isOpen = id => isles.open.includes(id), lanes = trails(isles, doors); // here: открытые. Об остальных холст не знает: они в тумане
    g.scale(scale, scale); g.lineJoin = g.lineCap = 'round'; const fade = (x0, y0, x1, y1, c) => { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
    // море и мель
    const { sea, sand, low } = skin; g.fillStyle = sea[0]; g.fillRect(0, 0, W, H); g.lineWidth = 5; for (let i = 0; i < 150; i++) { const x = rnd(i) * W, y = rnd(i + 99) * H; g.strokeStyle = sea[3] + '55'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 18, y - 8, x + 36, y); g.stroke(); }
    for (const [k, c, a] of [[1.05, sea[1], .45], [1.03, sea[1], .8], [1.016, sea[2], 1], [1.003, sea[3], 1]]) { g.globalAlpha = a; g.fillStyle = c; g.fill(coast(k, 8)); } g.globalAlpha = 1;
    // песок и низина: светлая кайма, внутри мятая трава
    g.fillStyle = fade(0, 100, 0, H - 80, [sand[1], sand[0], sand[0]]); g.fill(coast(.99)); const meadow = coast(.945, -6); g.save(); g.translate(10, 12); g.globalAlpha = .28; g.fillStyle = sand[2]; g.fill(meadow); g.restore(); g.fillStyle = fade(200, 100, W - 300, H - 100, low); g.fill(meadow); g.save(); g.clip(meadow);
    for (let i = 0; i < 46; i++) { const x = rnd(i + 11) * W, y = rnd(i + 71) * H, q = 90 + rnd(i) * 130; g.globalAlpha = .3; Land.patch(g, x, y, q * 1.3, q * .6, i % 3 ? i % 2 ? low[0] : low[2] : sand[0], i * 13); } g.globalAlpha = 1;
    for (let i = 0; i < 900; i++) { const x = rnd(i + 500) * W, y = rnd(i + 2500) * H; for (const s of [-.5, 0, .5]) Land.lock(g, x + s * 6, y, -Math.PI / 2 + s, 9 + rnd(i) * 7, 4.5, i % 2 ? skin.tuft[0] : skin.tuft[1], s); } g.restore();
    // протоптанное. Рисуется в сплющенной плоскости, как всё, что лежит на земле
    const flat = f => { g.save(); g.scale(1, SQ); f(); g.restore(); }, segs = keys => { const p = new Path2D(); for (const e of keys) { const [a, b] = e.split(' ').map(k => NODES[k]), bend = (rnd(a[0] + b[1]) - .5) * 34; p.moveTo(a[0], a[1] / SQ); p.quadraticCurveTo((a[0] + b[0]) / 2 + bend * .4, (a[1] + b[1]) / 2 / SQ + bend, b[0], b[1] / SQ); } return p; };
    const road = (p, wide, c, a = 1) => flat(() => { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = wide; g.lineCap = 'round'; g.stroke(p); g.globalAlpha = 1; });
    if (ship) { const p = segs(['in0 in1']); road(p, 74, sand[1], .6); road(p, 48, sand[0]); const q = new Path2D(); WAY.forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](x, y / SQ)); road(q, 54, sand[1], .55); road(q, 34, sand[0], .9); }

    for (const l of here) {
      const on = isOpen(l.id), t = on ? tidy(l.id, built) : 0, a = RING[l.id], P = BLOB[l.id], col = i => on ? mix(skin.worn[i], skin.top[i], .35 + t * .65) : ['#d3cad9', '#bdb3c6', '#a79bb2'][i];
      g.save(); g.translate(30, DEEP + 22); g.globalAlpha = .24; g.fillStyle = '#12352a'; g.fill(P.flat); g.restore(); g.globalAlpha = .55; g.fillStyle = sand[1]; g.fill(Land.smooth(Land.shift(a, [l.x, l.y], 1.06, DEEP + 2))); g.globalAlpha = 1; // тень и осыпь под обрывом
      Land.cliff(g, a, FOOT[l.id], on ? skin.cliff : ['#6f6580', '#a99fb8'], l.x); g.fillStyle = fade(l.x - l.rx, l.y - l.ry, l.x + l.rx * .5, l.y + l.ry, [col(0), col(1), col(2)]); g.fill(P.flat);
      g.save(); g.clip(P.flat);
      if (on) {
        for (let i = 0; i < l.rx / 30; i++) { const u = r() * 7, k = Math.sqrt(r()) * .9, x = l.x + Math.cos(u) * l.rx * k, y = l.y + Math.sin(u) * l.ry * k, q = 50 + r() * 70; g.globalAlpha = i % 2 ? .1 + (1 - t) * .22 : .32; Land.patch(g, x, y, q * 1.4, q * .6, i % 2 ? skin.sand[1] : col(0), i * 17 + l.x); } g.globalAlpha = 1;
        // у готового дома трава гуще
        for (const b of built) { const p = PLOTS[b.plot]; if (p.land !== l.id) continue; g.globalAlpha = .5; Land.patch(g, p.x, p.y + 14, 190, 92, skin.top[1], b.plot * 9); Land.patch(g, p.x, p.y + 12, 150, 70, skin.top[0], b.plot * 9 + 40); g.globalAlpha = 1; }
      }
      g.restore();
      if (on) { // шерсть свисает с обрыва, по верху пучки
        a.forEach((p, i) => { const q = a[(i + 1) % a.length]; for (let j = 0; j < 7; j++) { const u = j / 7, x = p[0] + (q[0] - p[0]) * u, y = p[1] + (q[1] - p[1]) * u; Land.lock(g, x + (rnd(i * 4 + j) - .5) * 10, y - 3, Math.PI / 2 + (rnd(i + j) - .5) * .8, 15 + rnd(i * 3 + j) * 13, 12, j % 3 ? col(1) : col(2), .3); } });
        for (let i = 0; i < l.rx * l.ry / 1500; i++) { const u = r() * 7, k = Math.sqrt(r()) * .93, x = l.x + Math.cos(u) * l.rx * k, y = l.y + Math.sin(u) * l.ry * k; if (Math.hypot((x - FIRE.x) / 150, (y - FIRE.y) / 82) < 1) continue; const c = r() < .3 + t ? skin.tuft : [skin.worn[2], skin.worn[0]]; for (const s of [-.5, 0, .5]) Land.lock(g, x + s * 6, y, -Math.PI / 2 + s, 10 + rnd(i) * 7, 5, c[i % 2], s); if (i % 9 === 0 && t > .1) for (let j = 0; j < 4; j++) { g.fillStyle = ['#fff6e0', '#ffd76a', '#f79cbd'][i % 27 / 9]; g.beginPath(); g.arc(x + 10 + rnd(i + j) * 26, y - rnd(i + j * 5) * 14, 3, 0, TAU); g.fill(); } }
      }
      const inside = lanes.filter(([p, q]) => NODES[p][2] === l.id && NODES[q][2] === l.id).map(e => [...e]); if (!on || !inside.length) continue;
      const keys = inside.map(e => e.join(' ')), worn = inside.filter(e => pave.has([...e].sort().join(' '))).map(e => e.join(' ')); road(segs(keys), 50, skin.worn[2], .34); road(segs(keys), 30, sand[1], .75); if (worn.length) { road(segs(worn), 58, sand[1], .9); road(segs(worn), 42, sand[0]); }
      if (worn.length) for (const e of worn) { const [p, q] = e.split(' ').map(k => NODES[k]), L = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let i = 0; i < L / 15; i++) { const u = rnd(i + p[0]), s = i % 2 ? 1 : -1, d = 16 + rnd(i + q[0]) * 7, nx = -(q[1] - p[1]) / L, ny = (q[0] - p[0]) / L; g.fillStyle = i % 3 ? sand[2] : '#fff6df'; g.beginPath(); g.ellipse(p[0] + (q[0] - p[0]) * u + nx * d * s, p[1] + (q[1] - p[1]) * u + ny * d * s * .7, 4.5, 3, 0, 0, TAU); g.fill(); } }
      if (l.id === 'mid') { Land.patch(g, FIRE.x, FIRE.y + 4, 176, 92, sand[1], 300); Land.patch(g, FIRE.x, FIRE.y, 156, 80, sand[0], 300); Land.patch(g, FIRE.x - 8, FIRE.y - 6, 104, 52, mix(sand[0], '#ffffff', .35), 340); for (let i = 0; i < 46; i++) { const u = rnd(i) * TAU, d = .35 + rnd(i + 60) * .7; g.fillStyle = i % 3 ? sand[2] : '#f6e8c4'; g.fillRect(FIRE.x + Math.cos(u) * d * 138, FIRE.y + Math.sin(u) * d * 72, 4 + rnd(i) * 4, 3); } }
    }
    // мостики: линейка, с делениями
    for (const [land, [a, b]] of Object.entries(BRIDGES)) if (isOpen(land)) { const A = NODES[a], B = NODES[b], L = Math.hypot(B[0] - A[0], (B[1] - A[1]) / SQ); g.save(); g.translate(14, 30); g.globalAlpha = .25; flat(() => { g.strokeStyle = '#12352a'; g.lineCap = 'butt'; g.lineWidth = 76; g.beginPath(); g.moveTo(A[0], A[1] / SQ); g.lineTo(B[0], B[1] / SQ); g.stroke(); }); g.restore();
      flat(() => { g.translate(A[0], A[1] / SQ); g.rotate(Math.atan2((B[1] - A[1]) / SQ, B[0] - A[0])); if (skin.plain) { for (let x = -4, i = 0; x < L + 4; x += 17, i++) { g.fillStyle = '#6b4a2e'; g.fillRect(x, -28 + rnd(i) * 5, 16, 74); g.fillStyle = ['#b98a58', '#a97a4a', '#c79a68'][i % 3]; g.fillRect(x, -36 + rnd(i) * 5, 15, 72); } return; /* обычные доски */ } g.fillStyle = '#c98f2c'; g.fillRect(-6, -28, L + 12, 76); g.fillStyle = '#f2c65a'; g.fillRect(-6, -36, L + 12, 72); g.lineWidth = 3; g.strokeStyle = '#7a5418'; g.beginPath(); for (let i = 0, x = 6; x < L; x += 13, i++) { g.moveTo(x, -34); g.lineTo(x, i % 5 ? -24 : -14); } g.stroke(); g.strokeStyle = '#ffe9a6'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 26); g.lineTo(L, 26); g.stroke(); }); }
    for (let i = 0; i < 26; i++) { const p = COAST[i * 7 % COAST.length]; Land.rock(g, CX + (p[0] - CX) * .965, CY + (p[1] - CY) * .965, .7 + rnd(i) * 1, i); }
    if (trees) { const list = wood().filter(([, land]) => !land || isOpen(land)); for (const q of [0, 1]) for (const [p] of list) Land.plant(g, p, q, skin); }
    return canvas;
  }
  // Остров сверху под углом: земля ложится, деревья стоят. base: холст от paint(..., false) в масштабе s
  function tilt(g, base, x, y, k, f, skin) { g.drawImage(base, x, y, W * k, H * k * f); for (const [p] of wood()) Land.plant(g, [x + p[0] * k, y + p[1] * k * f, p[2] * k * 1.5, p[3], p[4], p[5]], 1, skin); }
  // То же одной картинкой для полёта: 200 деревьев за кадр телефону тяжело. Края моря растворены, иначе видна прямоугольная заплатка. up: запас над землёй под макушки
  function aerial(skin, k = .6, f = .5) { const up = 130 * k, c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k * f + up); const g = c.getContext('2d'), base = paint([], k * .75, undefined, skin, undefined, false); g.drawImage(base, 0, up, W * k, H * k * f); g.globalCompositeOperation = 'destination-in'; for (const [x1, y1, a, b] of [[c.width, 0, .07, 0], [0, c.height, (up + 46 * k) / c.height, up / c.height]]) { const q = g.createLinearGradient(0, 0, x1, y1); for (const [p, v] of [[0, 0], [b, 0], [a, 1], [.93, 1], [1, 0]]) q.addColorStop(p, `rgba(0,0,0,${v})`); g.fillStyle = q; g.fillRect(0, 0, c.width, c.height); } g.globalCompositeOperation = 'source-over'; for (const [p] of wood()) Land.plant(g, [p[0] * k, up + p[1] * k * f, p[2] * k * 1.5, p[3], p[4], p[5]], 1, skin); return { canvas: c, k, up }; }
  // Край того, что видно: туман вместо пустоты. Едет вместе с краем карты, поэтому рисуется каждый кадр, а не в холст
  function hem(g, skin, [y0, y1]) { const D = 110, T = skin.fog; for (const [y, d] of [[y0, 1], [y1, -1]]) { if (d > 0 && y <= 0 || d < 0 && y >= H) continue; const q = g.createLinearGradient(0, y, 0, y + d * D); q.addColorStop(0, T); q.addColorStop(1, T + '00'); g.fillStyle = q; g.fillRect(0, d > 0 ? y : y - D, W, D); } }
  // Шерстяной предмет стоит на карте сам: за ним можно пройти
  function wool(g, p, k, skin) { const [kind, pal, s] = WOOL[p.kind]; for (const q of [0, 1]) Land.plant(g, [0, 0, k * s, kind, pal, p.plot % 3], q, skin); }
  return { paint, hem, props, tidy, tilt, aerial, wood, wool, WOOL, BLOB, DEEP };
})();
