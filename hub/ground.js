// Земля города: ковёр, подушки мха, мостики, тропинки, трава и хлам. Рисуется один раз в большой холст и заново, когда что-то построили.
// Правил нет: на входе список построек, на выходе холст и расставленные предметы.
const Ground = (() => {
  const { W, H } = TOWN.CFG, { LANDS, PLOTS, FOOT, FIRE, FRIDGE, NODES, EDGES, BRIDGES, GATE } = TOWN, SQ = .6, DEEP = 46;
  const seeded = n => () => (n = n * 16807 % 2147483647) / 2147483647, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  // Край подушки: овал с мягкими неровностями и мхом по кромке
  const edge = (l, a, k = 1) => { const s = l.x * .01, r = k * (1 + .028 * Math.sin(3 * a + s) + .018 * Math.sin(5 * a + s * 2)); return [l.x + Math.cos(a) * l.rx * r, l.y + Math.sin(a) * l.ry * r]; };
  function blob(l, k = 1, fur = 0) {
    const p = new Path2D(), n = fur ? Math.round((l.rx + l.ry) / 6) : 60, d = Math.PI * 2 / n; p.moveTo(...edge(l, 0, k));
    for (let i = 0; i < n; i++) { const a = i * d; if (fur) { const o = 1 + fur * (1 + .5 * Math.sin(i * 7.3)) / Math.min(l.rx, l.ry) * 1.6, m = edge(l, a + d * .2, k * o), t = edge(l, a + d * .95, k * o), e = edge(l, a + d, k); p.quadraticCurveTo(...m, ...t); p.quadraticCurveTo(...edge(l, a + d * .7, k), ...e); } else p.lineTo(...edge(l, a + d, k)); }
    p.closePath(); return p;
  }
  const BLOB = Object.fromEntries(LANDS.map(l => [l.id, { flat: blob(l), fur: blob(l, 1, 9), inner: blob(l, .955) }]));

  // Чья земля насколько приведена в порядок: 0 пустырь, 1 город
  function tidy(land, built) { const all = PLOTS.filter(p => p.land === land).length, here = built.filter(b => PLOTS[b.plot].land === land).length; return clamp(.75 * here / all + .25 * built.length / PLOTS.length, 0, 1); }
  // Мощёные тропинки: от каждого дома до костра
  function paved(built) { const out = new Set(); for (const b of built) { const r = Folk.route('d' + b.plot, 'c', k => k !== GATE && !!NODES[k]); for (let i = 1; r && i < r.length; i++) out.add([r[i - 1], r[i]].sort().join(' ')); } if (built.length > 1) for (const e of ['a c', 'b c', 'a d', 'b d']) out.add(e); if (built.length > 1) { out.add('d in1'); out.add('in0 in1'); } return out; }

  // ---- предметы: у каждого места две жизни, хлам на пустыре и зелень в городе ----
  const WILD = ['dry1', 'dry2', 'bump1', 'bump2', 'dry1', 'dry2', 'bump1', 'dry2', 'can', 'twig', 'sock', 'cup', 'trash', 'dry1', 'spring', 'fork', 'twig', 'chair', 'dry2', 'bump2'];
  const CITY = ['tree1', 'flower1', 'bush', 'tree2', 'flower2', 'grass', 'light', 'tree3', 'flower1', 'bench', 'fir', 'bush', 'tree4', 'shroom', 'flower2', 'tree1', 'light', 'line', 'fir', 'flower1'], TALL = /tree|fir|light|line|twig|chair/;
  const SPOTS = (() => {
    const r = seeded(4242), out = [], seg = EDGES.map(e => e.map(k => NODES[k])), dist = (x, y, [a, b]) => { const dx = b[0] - a[0], dy = (b[1] - a[1]) / SQ, px = x - a[0], py = (y - a[1]) / SQ, t = clamp((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(px - dx * t, py - dy * t); };
    for (const l of LANDS) { const want = Math.round(l.rx * l.ry / 2150); let i = 0;
      for (let q = 0; q < 1500 && i < want; q++) {
        const a = r() * 7, k = Math.sqrt(r()) * .93, x = l.x + Math.cos(a) * l.rx * k, y = l.y + Math.sin(a) * l.ry * k;
        if (PLOTS.some(p => ((x - p.x) / 150) ** 2 + ((y - p.y - 14) / 74) ** 2 < 1) || ((x - FIRE.x) / 165) ** 2 + ((y - FIRE.y) / 92) ** 2 < 1 || seg.some(s => dist(x, y, s) < 44) || out.some(o => Math.abs(o.x - x) < 46 && Math.abs(o.y - y) < 21)) continue;
        // высокое не ставим там, где оно закроет калитку, тропинку или участок
        const hides = PLOTS.some(p => Math.abs(p.x - x) < 135 && y > p.y && y - 150 < p.y + 70) || seg.some(s => dist(x, y - 60, s) < 40), low = list => { let k = list[Math.floor(r() * list.length)]; for (let t = 0; hides && TALL.test(k) && t < 30; t++) k = list[Math.floor(r() * list.length)]; return hides && TALL.test(k) ? 'grass' : k; };
        const plot = PLOTS.filter(p => p.land === l.id).sort((a, b) => Math.hypot(a.x - x, (a.y - y) / SQ) - Math.hypot(b.x - x, (b.y - y) / SQ))[0];
        out.push({ x, y, land: l.id, plot: plot.id, rank: 3 + Math.floor(r() * 6), wild: low(WILD), city: (() => { let k; for (let t = 0; t < 12; t++) { k = low(CITY); if (!out.some(o => o.city === k && Math.hypot(o.x - x, o.y - y) < 210)) break; } return k; })(), k: .85 + r() * .3, flip: r() < .5 }); i++;
      } }
    return out.filter(o => Math.abs(o.x - FRIDGE.x) > 88 || o.y < FRIDGE.y - 40 || o.y > FRIDGE.y + 46); // у холодильника чисто
  })();
  // Что стоит на каждом месте сейчас. isles: ступени из isles.js, на невидимых землях пусто
  const seen = isles => new Set([...isles.open, isles.next?.id]);
  const props = (built, isles) => SPOTS.map(s => { if (!seen(isles).has(s.land)) return { ...s, kind: null }; const n = built.length, neat = built.some(b => b.plot === s.plot) || n >= s.rank && PLOTS.some(p => p.land === s.land && built.some(b => b.plot === p.id)); return { ...s, kind: neat ? s.city : s.wild }; });

  // skin: окраска планеты из planet.js
  function paint(built, scale, canvas = document.createElement('canvas'), skin = Planet.look(1), isles = Isles.look({ built })) {
    const { rug, dry, wet, lawn } = skin;
    canvas.width = W * scale; canvas.height = H * scale; const g = canvas.getContext('2d', { alpha: false }), r = seeded(99), n = built.length, pave = paved(built), here = LANDS.filter(l => seen(isles).has(l.id)), isOpen = id => isles.open.includes(id); // here: открытые и следующая. Облака рисует isles-view.js, об остальных холст не знает
    g.scale(scale, scale); g.lineJoin = g.lineCap = 'round';
    const oval = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
    // бабушкин ковёр
    g.fillStyle = rug[0]; g.fillRect(0, 0, W, H); const dia = (x, y, q, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - q * .56); g.lineTo(x + q, y); g.lineTo(x, y + q * .56); g.lineTo(x - q, y); g.fill(); };
    for (let y = -40, j = 0; y < H + 90; y += 112, j++) for (let x = j % 2 ? 0 : 200; x < W + 200; x += 400) { [170, 120, 74, 30].forEach((q, i) => dia(x, y, q, rug[i + 1])); }
    const segs = keys => { const p = new Path2D(); for (const e of keys) { const [a, b] = e.split(' ').map(k => NODES[k]); p.moveTo(a[0], a[1] / SQ); p.lineTo(b[0], b[1] / SQ); } return p; };
    const flat = f => { g.save(); g.scale(1, SQ); f(); g.restore(); };
    // половик: контур, полотно, цветные полоски поперёк
    const runner = p => flat(() => { const s = (c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(d || []); g.lineCap = d ? 'butt' : 'round'; g.stroke(p); }; s(INK, 58); s('#fff1d2', 50); s('#ff8f7a', 50, [11, 45]); g.lineDashOffset = -20; s('#5fc3b8', 50, [7, 49]); g.lineDashOffset = -36; s('#ffd15c', 50, [9, 47]); g.lineDashOffset = 0; s('#fff1d2', 7, [4, 10]); g.setLineDash([]); g.lineCap = 'round'; });

    // тени подушек на ковре
    for (const l of here) { g.save(); g.translate(16, DEEP + 26); g.fillStyle = skin.shade; g.fill(BLOB[l.id].flat); g.restore(); }
    for (const l of [...here].sort((a, b) => a.y - b.y)) {
      const on = isOpen(l.id), t = on ? tidy(l.id, built) : 0, P = BLOB[l.id], top = on ? mix(dry[0], wet[0], t) : '#b7aebf', lit = on ? mix(dry[1], wet[1], t) : '#c6bdce', side = on ? mix(dry[2], wet[2], t) : '#8d809f';
      const layer = (c, w) => { for (let d = DEEP; d >= 0; d -= 4) { g.save(); g.translate(0, d); if (w) { g.strokeStyle = c; g.lineWidth = w; g.stroke(P.flat); } else { g.fillStyle = c; g.fill(P.flat); } g.restore(); } };
      layer(INK, 11); layer(side); g.lineWidth = 4; for (const [d, c] of [[17, mix(side, '#ffffff', .3)], [32, mix(side, '#33253f', .28)]]) { g.save(); g.translate(0, d); g.strokeStyle = c; g.setLineDash([13, 11]); g.stroke(P.flat); g.restore(); } g.setLineDash([]);
      g.fillStyle = top; g.strokeStyle = INK; g.lineWidth = 7; g.stroke(P.fur); g.fill(P.fur); g.save(); g.clip(P.flat);
      g.strokeStyle = lit; g.lineWidth = 9; g.stroke(P.inner);
      if (on) {
        // проплешины пустыря бледнеют, светлые полянки прибавляются
        for (let i = 0; i < l.rx / 26; i++) { const a = r() * 7, k = Math.sqrt(r()) * .9, x = l.x + Math.cos(a) * l.rx * k, y = l.y + Math.sin(a) * l.ry * k, q = 34 + r() * 62; g.globalAlpha = i % 2 ? (1 - t) * .75 : .25 + t * .5; oval(x, y, q, q * .42, i % 2 ? skin.patch : lit); } g.globalAlpha = 1;
        for (const b of built) { const p = PLOTS[b.plot]; if (p.land !== l.id) continue; g.fillStyle = lawn[0]; g.fill(new Path2D(FLUFF(p.x, p.y + 12, 186, 98, 44, 1.05))); g.fillStyle = lawn[1]; g.fill(new Path2D(FLUFF(p.x, p.y + 10, 160, 80, 40, 1.04))); }
        // травинки
        g.lineWidth = 3; for (let i = 0; i < l.rx * l.ry / 330; i++) { const a = r() * 7, k = Math.sqrt(r()) * .95, x = l.x + Math.cos(a) * l.rx * k, y = l.y + Math.sin(a) * l.ry * k, green = r() < t; g.strokeStyle = (green ? skin.blades : skin.wilt)[i % 3 ? 0 : 1]; g.beginPath(); g.moveTo(x - 5, y - 6); g.lineTo(x, y); g.lineTo(x + 5, y - 8); g.stroke(); }
      }
      g.restore();
    }
    // протоптанное: пока тут пустырь, это просто пыльные следы
    const inside = ([a, b]) => isOpen(NODES[a][2]) && isOpen(NODES[b][2]) && !Object.values(BRIDGES).some(q => q[0] === a && q[1] === b);
    const dirt = segs(EDGES.filter(inside).filter(e => !e.includes(GATE)).map(e => e.join(' '))); flat(() => { g.globalAlpha = .55; g.strokeStyle = mix(skin.path[0], skin.path[1], n / 10); g.lineWidth = 34; g.stroke(dirt); g.globalAlpha = .6; g.strokeStyle = skin.path[2]; g.lineWidth = 6; g.setLineDash([3, 21]); g.stroke(dirt); g.setLineDash([]); g.globalAlpha = 1; });
    // мостики: линейка, с делениями
    for (const [land, [a, b]] of Object.entries(BRIDGES)) if (isOpen(land)) { const A = NODES[a], B = NODES[b], L = Math.hypot(B[0] - A[0], (B[1] - A[1]) / SQ); g.save(); g.translate(0, 12); flat(() => { g.strokeStyle = INK; g.lineCap = 'butt'; g.lineWidth = 76; g.beginPath(); g.moveTo(A[0], A[1] / SQ); g.lineTo(B[0], B[1] / SQ); g.stroke(); }); g.restore();
      flat(() => { g.translate(A[0], A[1] / SQ); g.rotate(Math.atan2((B[1] - A[1]) / SQ, B[0] - A[0])); g.lineWidth = 6; g.strokeStyle = INK; g.fillStyle = '#ffd968'; g.beginPath(); g.rect(-6, -36, L + 12, 72); g.fill(); g.stroke(); g.lineWidth = 3; g.beginPath(); for (let i = 0, x = 6; x < L; x += 13, i++) { g.moveTo(x, -34); g.lineTo(x, i % 5 ? -24 : -14); } g.stroke(); g.strokeStyle = '#fff0b0'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 26); g.lineTo(L, 26); g.stroke(); }); }
    // трап для новеньких
    { const [a, b] = [NODES.in1, NODES[GATE]]; if (!pave.has('in0 in1')) flat(() => { g.lineCap = 'butt'; for (const [c, w] of [[INK, 58], ['#c9a878', 50]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a[0] + 40, (a[1] + 46) / SQ); g.lineTo(b[0], b[1] / SQ); g.stroke(); } g.strokeStyle = INK; g.lineWidth = 50; g.setLineDash([4, 18]); g.stroke(); g.setLineDash([]); }); }
    // дощечка от корабля
    { const [, , , a, b] = TOWN.WAY; flat(() => { g.lineCap = 'butt'; for (const [c, w] of [[INK, 56], ['#e0a868', 48]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1] / SQ); g.lineTo(b[0], b[1] / SQ); g.stroke(); } g.strokeStyle = '#8a5a2c'; g.lineWidth = 48; g.setLineDash([4, 26]); g.stroke(); g.setLineDash([]); }); }
    if (pave.size) runner(segs([...pave]));
    // круглый коврик у костра: на пустыре зола, в городе вязаный
    if (n > 1) { const rings = ['#e8576a', '#fff1d2', '#5fc3b8', '#ffd15c', '#fff1d2', '#c79be8']; oval(FIRE.x, FIRE.y, 176, 98, INK); rings.forEach((c, i) => oval(FIRE.x, FIRE.y, 171 - i * 21, 94 - i * 11.6, c)); g.strokeStyle = '#33253f44'; g.lineWidth = 3; g.setLineDash([9, 9]); for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(FIRE.x, FIRE.y, 161 - i * 21, 88 - i * 11.6, 0, 0, 7); g.stroke(); } g.setLineDash([]); }
    else { oval(FIRE.x, FIRE.y, 150, 82, skin.ash[0]); oval(FIRE.x, FIRE.y, 92, 48, skin.ash[1]); }
    oval(FIRE.x, FIRE.y + 2, 58, 30, '#57506e');
    return canvas;
  }
  // Кайма ковра: едет вместе с краем карты, поэтому рисуется каждый кадр, а не в холст
  function hem(g, skin, [y0, y1]) { const r = [34, y0 + 34, W - 68, y1 - y0 - 68]; g.lineJoin = 'round'; g.lineCap = 'butt'; g.strokeStyle = skin.edge; g.lineWidth = 26; g.strokeRect(...r); g.strokeStyle = skin.trim; g.lineWidth = 7; g.setLineDash([22, 22]); g.strokeRect(...r); g.setLineDash([]); }
  return { paint, hem, props, tidy, BLOB, DEEP };
})();
