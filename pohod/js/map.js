// Карта похода: кто с кем связан, где что стоит и как идут нитки. Ни DOM, ни картинок. Один seed всегда даёт одну карту.
// Пять рядов испытаний, на любом пути их ровно пять. Привал, сундук и чудо сидят на тропах между рядами.
const PohodMap = (() => {
  const ROWS = 5, KINDS = 10, MAX_LANES = 5, LIGHT = ['chest', 'event', 'rest'];
  const SOCKS = { rest: [3, 3], chest: [8, 14], event: [0, 18] }; // носков от и до
  // Короткие подписи под узлами, по ним layout() считает место. Полное название пишет карточка
  const NAMES = { 0: 'Норы', 1: 'Сова', 2: 'Лодка', 3: 'Цепочка', 4: 'Заказ', 5: 'Светляки', 6: 'Плот', 7: 'Водопад', 8: 'Фото', 9: 'Трио', chest: 'Сундук', event: 'Чудо', rest: 'Привал' };
  const name = n => NAMES[n.kind === 'trial' ? n.t : n.kind] || '';
  const random = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // Узел: { id, row, i, kind: 'start' | 'trial' | 'rest' | 'chest' | 'event' | 'city', t: номер испытания, to: [id], socks }.
  // row 1..5 у испытаний, 1.5..4.5 у лёгких. lanes[r]: тропы между рядами r и r+1 слева направо: { a: [откуда], mid: лёгкий узел или null, b: [куда] }
  function make(seed) {
    const rng = random(seed), rnd = n => rng() * n | 0, shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const nodes = [], add = o => { nodes.push({ id: nodes.length, to: [], ...o }); return nodes.at(-1); }, start = add({ row: 0, i: 0, kind: 'start' });
    const width = [2 + rnd(2)]; while (width.length < ROWS) { const p = width.at(-1); width.push(shuffle([2, 3, 4].filter(n => n !== p))[0]); } // соседние ряды всегда разной ширины
    const rows = width.map((n, r) => Array.from({ length: n }, (_, i) => add({ row: r + 1, i, kind: 'trial' }))), city = add({ row: ROWS + 1, i: 0, kind: 'city' });
    start.to = rows[0].map(n => n.id); for (const n of rows[ROWS - 1]) n.to = [city.id];

    // Тропы идут лесенкой слева направо, поэтому не пересекаются и не бросают узлы. Троп больше, чем узлов в любом из двух рядов:
    // значит, на каждом перегоне есть и развилка, и слияние.
    const lanes = [], deck = [];
    for (let r = 0; r < ROWS - 1; r++) {
      const A = rows[r], B = rows[r + 1], total = Math.min(MAX_LANES, Math.max(A.length, B.length) + 1), both = A.length + B.length - 1 - total;
      const steps = shuffle([...Array(both).fill([1, 1]), ...Array(A.length - 1 - both).fill([1, 0]), ...Array(B.length - 1 - both).fill([0, 1])]);
      let i = 0, j = 0, list = [{ a: [A[0].id], b: [B[0].id] }]; for (const [x, y] of steps) { i += x; j += y; list.push({ a: [A[i].id], b: [B[j].id] }); }
      // Иногда две соседние тропы встречаются в одном лёгком узле: там путь ещё раз сходится или расходится
      const pairs = list.slice(1).flatMap((l, k) => l.a[0] === list[k].a[0] || l.b[0] === list[k].b[0] ? [k] : []);
      if (list.length > 3 && rnd(2)) { const k = pairs[rnd(pairs.length)], [p, q] = list.slice(k, k + 2); list.splice(k, 2, { a: [...new Set([...p.a, ...q.a])], b: [...new Set([...p.b, ...q.b])], knot: true }); }
      const wide = list.filter(l => l.knot), rest = shuffle(list.filter(l => !l.knot)), light = [...wide, ...rest].slice(0, Math.min(list.length - 1, 1 + rnd(2)));
      for (const l of list) {
        l.mid = null;
        if (light.includes(l)) {
          if (!deck.length) deck.push(...shuffle([...LIGHT])); const kind = deck.pop(), [lo, hi] = SOCKS[kind];
          const n = add({ row: r + 1.5, i: list.indexOf(l), kind, to: l.b, socks: lo + rnd(hi - lo + 1), look: rnd(1000) }); l.mid = n.id;
        }
        for (const id of l.a) nodes[id].to.push(...(l.mid == null ? l.b : [l.mid]));
      }
      lanes.push(list.map(({ a, mid, b }) => ({ a, mid, b })));
    }
    // Испытания: в ряду все разные, подряд не повторяются, на одном пути повтор только если иначе никак
    const used = Array(KINDS).fill(0), past = new Map(rows[0].map(n => [n.id, new Set()]));
    rows.forEach((row, r) => { for (const n of row) {
      const from = r ? lanes[r - 1].filter(l => l.b.includes(n.id)).flatMap(l => l.a) : [], near = new Set([...row.map(q => q.t), ...from.map(id => nodes[id].t)]);
      const far = new Set(from.flatMap(id => [...past.get(id), nodes[id].t])), cost = t => (far.has(t) ? 10 : 0) + used[t];
      n.t = shuffle([...Array(KINDS).keys()]).filter(t => !near.has(t)).reduce((b, t) => cost(t) < cost(b) ? t : b); used[n.t]++; past.set(n.id, far);
    } });
    return { seed, nodes, rows: rows.map(r => r.map(n => n.id)), lanes, start: start.id, city: city.id };
  }

  // Куда ещё можно попасть из узла (вместе с ним)
  function ahead(map, id) { const seen = new Set([id]), go = [id]; while (go.length) for (const n of map.nodes[go.pop()].to) if (!seen.has(n)) { seen.add(n); go.push(n); } return seen; }

  // Место каждого узла и нитки для ширины W, в пикселях. big: крупные узлы, для невысокого экрана не нужны. Снизу вверх: старт, ряды, город.
  // Ряд занимает полосу по высоте. Внутри чужой полосы нитка идёт только прямо вверх по своей дорожке, вбок сворачивает в просвете между полосами,
  // поэтому чужие узлы и подписи она не задевает при любой ширине.
  function layout(map, W, big = W >= 520) {
    const S = big ? 84 : Math.min(66, Math.floor(W / 4) - 14), s = big ? 60 : 50, font = big ? 16 : W < 310 ? 13 : W < 340 ? 14 : 15, tag = Math.round(font * 1.2) + 4, gap = big ? 58 : 50;
    const at = [], nodes = map.nodes, roll = random(map.seed ^ 0x5eed), jit = k => (roll() * 2 - 1) * k;
    const wide = n => name(n).length * font * .62 + 8, edge = wide({ kind: 'chest' }) / 2 + 2;
    const put = (n, x, y, size) => { const w = wide(n), h = tag; at[n.id] = { x, y, size, top: y - size / 2, label: { x: x - w / 2, y: y + size / 2 + 4, w, h }, foot: y + size / 2 + 4 + h }; };
    const top = big ? 300 : 250, bottom = big ? 210 : 180, bands = []; // bands[r]: полоса ряда, r = 0..4 испытания, r + .5 лёгкие
    let y = top;
    for (let r = ROWS - 1; r >= 0; r--) {
      const row = map.rows[r].map(id => nodes[id]), slot = W / row.length, wave = big ? 20 : 15, sway = roll() < .5 ? 1 : -1;
      row.forEach((n, i) => { const free = Math.max(0, slot - Math.max(S, wide(n)) - 20) / 2; put(n, slot * (i + .5) + jit(Math.min(free, slot * .2)), y + S / 2 + wave / 2 + (i % 2 ? sway : -sway) * wave / 2 * (.6 + roll() * .4), S); });
      bands[r] = { top: Math.min(...row.map(n => at[n.id].top)), foot: Math.max(...row.map(n => at[n.id].foot)) }; y = bands[r].foot + gap;
      if (r) { const tall = s + 4 + tag; bands[r - .5] = { top: y, foot: y + tall }; y += tall + gap; }
    }
    const H = y + bottom, links = [], line3 = (a, b) => ({ a, c1: { x: a.x, y: (a.y * 2 + b.y) / 3 }, c2: { x: b.x, y: (a.y + b.y * 2) / 3 }, b }), bend = (a, b) => ({ a, c1: { x: a.x, y: a.y * .45 + b.y * .55 }, c2: { x: b.x, y: a.y * .55 + b.y * .45 }, b });
    at[map.start] = { x: W / 2, y: H - bottom / 2 + 14, size: big ? 100 : 84, top: H - bottom / 2 - 34 }; at[map.city] = { x: W / 2, y: top * .52, size: big ? 150 : 124, foot: top - gap - 6 };
    // Нитка из узла a в узел b: прямо до края своей полосы, дуга в просвете, прямо под подпись
    const rise = (from, x, y0, y1) => y0 - y1 > .5 ? [line3({ x, y: y0 }, { x, y: y1 })] : [];
    const up = map.start; for (const id of nodes[up].to) { const e = at[id], x = at[up].x + (e.x - W / 2) * .22; links.push({ from: up, to: id, curves: [bend({ x, y: at[up].top }, { x: e.x, y: bands[0].foot }), ...rise(id, e.x, bands[0].foot, e.foot)] }); }
    map.lanes.forEach((list, r) => {
      const low = bands[r], mid = bands[r + .5], high = bands[r + 1], mean = q => q.reduce((a, v) => a + v, 0) / q.length, step = Math.min(s + 20, (W - edge * 2) / Math.max(1, list.length - 1));
      const xs = list.map(l => mean([...l.a, ...l.b].map(id => at[id].x)));
      for (let i = 0; i < xs.length; i++) xs[i] = Math.max(xs[i], i ? xs[i - 1] + step : edge); for (let i = xs.length - 1; i >= 0; i--) xs[i] = Math.min(xs[i], i < xs.length - 1 ? xs[i + 1] - step : W - edge);
      list.forEach((l, i) => {
        const x = xs[i], out = a => [...rise(a, at[a].x, at[a].top, low.top), bend({ x: at[a].x, y: low.top }, { x, y: mid.foot })], into = b => [bend({ x, y: mid.top }, { x: at[b].x, y: high.foot }), ...rise(b, at[b].x, high.foot, at[b].foot)];
        if (l.mid == null) { links.push({ from: l.a[0], to: l.b[0], curves: [...out(l.a[0]), line3({ x, y: mid.foot }, { x, y: mid.top }), ...into(l.b[0])] }); return; }
        put(nodes[l.mid], x, mid.top + s / 2, s); for (const a of l.a) links.push({ from: a, to: l.mid, curves: out(a) }); for (const b of l.b) links.push({ from: l.mid, to: b, curves: into(b) });
      });
    });
    for (const id of map.rows[ROWS - 1]) links.push({ from: id, to: map.city, curves: [...rise(id, at[id].x, at[id].top, bands[ROWS - 1].top), bend({ x: at[id].x, y: bands[ROWS - 1].top }, { x: W / 2 + (at[id].x - W / 2) * .2, y: at[map.city].foot })] });
    return { W, H, S, s, font, big, top, at, links, bands };
  }
  const point = ({ a, c1, c2, b }, t) => { const u = 1 - t, f = k => u ** 3 * a[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t ** 3 * b[k]; return { x: f('x'), y: f('y') }; };
  return { ROWS, LIGHT, SOCKS, NAMES, name, make, ahead, layout, point };
})();
if (typeof module !== 'undefined') module.exports = PohodMap;
