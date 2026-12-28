// Карта похода с ветвлением: кто с кем связан и где стоит. Ни DOM, ни картинок. На Dart переносится как есть.
// Пять рядов испытаний, на любом пути их ровно пять. Привал, сундук и чудо сидят на отдельных тропах между рядами.
const PohodMap = (() => {
  const ROWS = 5, LIGHT = ['chest', 'event', 'rest'], MAX_LANES = 5;

  // Узел: { id, row, kind: 'trial' | 'chest' | 'event' | 'rest' | 'start' | 'city', t: номер испытания, to: [id] }. row 1..5, у лёгких 1.5, 2.5...
  function make(rng = Math.random) {
    const rnd = n => rng() * n | 0, shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const nodes = [{ id: 0, row: 0, kind: 'start', to: [] }], add = o => { nodes.push({ id: nodes.length, to: [], ...o }); return nodes.at(-1); };
    // Ширина рядов: соседние всегда разные, чтобы тропы расходились и сходились
    const width = [2 + rnd(2)]; while (width.length < ROWS) { const p = width.at(-1); width.push(shuffle([2, 3, 4].filter(n => n !== p && n + p <= 6))[0]); }
    const rows = width.map((n, r) => Array.from({ length: n }, () => add({ row: r + 1, kind: 'trial' }))), city = add({ row: ROWS + 1, kind: 'city' });
    nodes[0].to = rows[0].map(n => n.id); for (const n of rows[ROWS - 1]) n.to = [city.id];
    // Связи идут «лесенкой» слева направо: тупиков нет, каждый узел достижим, тропы не пересекаются
    for (let r = 0; r < ROWS - 1; r++) {
      const A = rows[r], B = rows[r + 1]; let i = 0, j = 0, spare = MAX_LANES - Math.max(A.length, B.length); A[0].to.push(B[0].id);
      while (i < A.length - 1 || j < B.length - 1) {
        const a = A.length - 1 - i, b = B.length - 1 - j; let both = a && b;
        if (both && a === b && spare > 0) { both = false; spare--; if (rnd(2)) i++; else j++; } // лишняя тропа: ещё один выбор
        else if (both && a !== b && rnd(2)) { both = false; if (a > b) i++; else j++; }
        else if (!both) { if (a) i++; else j++; }
        if (both) { i++; j++; } A[i].to.push(B[j].id);
      }
    }
    // Испытания: в ряду все разные, подряд не повторяются, на одном пути повтор только если иначе никак
    const used = Array(10).fill(0), past = new Map(rows[0].map(n => [n.id, new Set()]));
    for (const row of rows) for (const n of row) {
      const near = new Set([...row.map(q => q.t), ...nodes.filter(q => q.to.includes(n.id)).map(q => q.t)]), far = past.get(n.id), cost = t => (far.has(t) ? 10 : 0) + used[t];
      const free = shuffle([...Array(10).keys()]).filter(t => !near.has(t)); n.t = free.reduce((b, t) => cost(t) < cost(b) ? t : b); used[n.t]++;
      for (const id of n.to) { const s = past.get(id) || new Set(); for (const t of [...far, n.t]) s.add(t); past.set(id, s); }
    }
    // Лёгкие узлы: один или два на промежуток, и только там, где есть выбор, свернуть или нет
    const deck = [];
    for (let r = 0; r < ROWS - 1; r++) {
      const spots = shuffle(rows[r].flatMap(n => n.to.length > 1 ? [n] : [])), two = 1 + rnd(2);
      for (const n of spots.slice(0, two)) { const k = rnd(n.to.length), next = n.to[k]; if (!deck.length) deck.push(...shuffle([...LIGHT])); n.to[k] = add({ row: r + 1.5, kind: deck.pop(), to: [next] }).id; }
    }
    return { nodes, rows: rows.map(r => r.map(n => n.id)), start: 0, city: city.id };
  }

  // Куда ещё можно попасть из узла (вместе с ним)
  function ahead(map, id) { const seen = new Set([id]), go = [id]; while (go.length) for (const n of map.nodes[go.pop()].to) if (!seen.has(n)) { seen.add(n); go.push(n); } return seen; }

  // Геометрия в пикселях. names: строки подписи по узлу. Нитка выходит сверху узла и кончается под подписью следующего.
  // Между рядами каждая тропа идёт по своей полосе, поэтому лёгкие узлы и подписи никто не задевает.
  function layout(map, W, names, big = false) {
    const S = Math.min(big ? 84 : 68, Math.floor(W / 4 - 10)), s = big ? 58 : 48, line = big ? 17 : 14, gap = 24, high = n => names(n).length * line + 8;
    const step = S + 2 * line + 8 + 2 * gap + s + line + 8 + 20, top = big ? 250 : 215, H = top + ROWS * step + (big ? 170 : 140), at = [];
    const wob = (id, k) => { const v = Math.sin(id * 12.9898 + k * 78.233 + map.nodes[1].t + map.rows[1].length * 3) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }; // постоянная неровность: от перерисовки не прыгает
    const put = (n, x, y, size) => { const h = high(n), wide = Math.max(0, ...names(n).map(q => q.length)) * line * .56 + 10; at[n.id] = { x, y, size, label: { x: x - wide / 2, y: y + size / 2 + 2, w: wide, h }, foot: y + size / 2 + 2 + h }; };
    map.rows.forEach((row, r) => { const slot = W / row.length, free = Math.max(0, slot - S - 14) / 2; row.forEach((id, i) => put(map.nodes[id], slot * (i + .5) + wob(id, 1) * Math.min(free, slot * .24), top + (ROWS - 1 - r) * step + S / 2 + 10 + wob(id, 2) * 9, S)); });
    at[map.start] = { x: W / 2, y: H - 62, size: 0, foot: H }; at[map.city] = { x: W / 2, y: top - 74, size: 0, foot: top - 62 };
    const links = [], bend = (a, b) => ({ a, b, c1: { x: a.x, y: (a.y + b.y) / 2 }, c2: { x: b.x, y: (a.y + b.y) / 2 } }), over = id => at[id].y - at[id].size / 2;
    map.nodes[map.start].to.forEach(id => links.push({ from: map.start, to: id, curves: [bend({ x: at[map.start].x + (at[id].x - W / 2) * .3, y: H - 96 }, { x: at[id].x, y: at[id].foot })] }));
    for (let r = 0; r < ROWS - 1; r++) {
      const lanes = map.rows[r].flatMap(id => map.nodes[id].to.map(n => map.nodes[n].kind === 'trial' ? { a: id, b: n } : { a: id, mid: n, b: map.nodes[n].to[0] }));
      const edge = 34, min = Math.min(s + 16, (W - edge * 2) / Math.max(1, lanes.length - 1)), xs = lanes.map(l => (at[l.a].x + at[l.b].x) / 2);
      for (let i = 0; i < xs.length; i++) xs[i] = Math.max(xs[i], i ? xs[i - 1] + min : edge); for (let i = xs.length - 1; i >= 0; i--) xs[i] = Math.min(xs[i], i < xs.length - 1 ? xs[i + 1] - min : W - edge);
      const floor = Math.max(...map.rows[r + 1].map(id => at[id].foot)), roof = Math.min(...map.rows[r].map(over)), y = (floor + roof - line - 10) / 2;
      lanes.forEach((l, i) => {
        const x = xs[i], up = { x: at[l.a].x, y: over(l.a) }, end = { x: at[l.b].x, y: at[l.b].foot };
        if (l.mid == null) { const m = { x, y: y + 6 }; links.push({ from: l.a, to: l.b, curves: [bend(up, m), bend(m, end)] }); return; }
        put(map.nodes[l.mid], x, y, s); links.push({ from: l.a, to: l.mid, curves: [bend(up, { x, y: at[l.mid].foot })] }, { from: l.mid, to: l.b, curves: [bend({ x, y: y - s / 2 }, end)] });
      });
    }
    for (const id of map.rows[ROWS - 1]) links.push({ from: id, to: map.city, curves: [bend({ x: at[id].x, y: over(id) }, { x: W / 2 + (at[id].x - W / 2) * .25, y: top - 62 })] });
    return { W, H, S, s, step, top, at, links };
  }
  const point = ({ a, c1, c2, b }, t) => { const u = 1 - t, f = k => u ** 3 * a[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t ** 3 * b[k]; return { x: f('x'), y: f('y') }; };
  return { ROWS, LIGHT, make, ahead, layout, point };
})();
if (typeof module !== 'undefined') module.exports = PohodMap;
