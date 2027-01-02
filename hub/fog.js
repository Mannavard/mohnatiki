// Туман над землями: где он расступился. Ни DOM, ни картинок, в сохранение ничего не пишет: просветы всегда считаются заново. Рисует fog-view.js.
// Какие земли открыты, решает rules.js (дома и самовар), тут только то, что из этого видно глазами.
const Fog = (() => {
  const T = typeof TOWN !== 'undefined' ? TOWN : require('./config.js'), M = typeof MONSTER !== 'undefined' ? MONSTER : require('./monster-config.js');
  const { LANDS, PLOTS, BRIDGES, NODES, WRECK, NOSE, FIRE } = T;
  const CAMP = [[300, 235], [345, 285], [445, 330]], FULL = 4; // просвет у костра: самовар 1, 2, 3. С четвёртого видна вся поляна
  const ORDER = [1, 2, 0, 4, 3, 5, 6, 7, 8, 9]; // где строить дальше: сначала у самого костра, потом вширь
  // Какое место предложить сейчас. free: свободные участки открытых земель
  const spot = free => ORDER.map(id => free.find(p => p.id === id)).find(Boolean) || null;
  // q: { lv, open: id земель, homes: участки домов и строек, spot, ship, nose, seam, rubble: [участки], beast, mobs: id, slick: [x, y], all: свободные места на примерке }
  function holes(q) {
    const out = [], add = (id, x, y, rx, ry) => out.push({ id, x, y, rx, ry }), far = q.open.length > 1, mid = far || q.lv >= FULL, at = (id, pre) => { const p = PLOTS[id]; add(pre + id, p.x, p.y - 50, 215, 185); };
    const [a, b] = mid ? [630, 430] : CAMP[Math.max(1, q.lv) - 1]; add('camp', mid ? 1215 : 1290, mid ? 975 : 1055, a, b); if (!mid) add('sofa', T.HEARTH.sofa.x + 10, T.HEARTH.sofa.y - 40, 200, 150); // диван виден целиком
    for (const id of q.open) { if (id === 'mid') continue; const l = LANDS.find(l => l.id === id), [p, r] = (BRIDGES[id] || []).map(k => NODES[k]); add(id, l.x, l.y - 10, l.rx + 120, l.ry + 130); if (p) add('to-' + id, (p[0] + r[0]) / 2, (p[1] + r[1]) / 2, 190, 150); }
    for (const id of q.homes || []) at(id, 'p'); if (q.spot != null && !(q.homes || []).includes(q.spot)) at(q.spot, 'p'); for (const id of q.all || []) if (!out.some(h => h.id === 'p' + id)) at(id, 'p');
    for (const id of q.rubble || []) if (!out.some(h => h.id === 'p' + id)) add('r' + id, PLOTS[id].x, PLOTS[id].y - 70, 235, 200); if (q.nose) add('nose', NOSE.x, NOSE.y - 30, 190, 135); if (q.seam) add('seam', NOSE.x + 90, NOSE.y - 40, 300, 170); /* чужая команда, Штопальщик или то, что ждёт игрока */ if (q.ship) { add('ship', WRECK.x - 50, WRECK.y - 90, 440, 265); add('way', 960, 1310, 210, 160); }
    if (q.beast) { add('lair', M.LAIR.x - 20, M.LAIR.y - 170, 380, 350); /* Ужасий огромный: виден целиком */ add('troop', M.CAMP.x + 290, M.CAMP.y + 40, 470, 210); }
    for (const id of q.mobs || []) { const m = M.LIST.find(m => m.id === id); if (m?.x) add('mob-' + id, m.x, m.y - m.tall * .4, 230, 185); } if (q.slick) add('slick', q.slick[0], q.slick[1] - 50, 210, 155); return out;
  }
  const clear = q => q.open.length === LANDS.length; // все земли открыты: тумана больше нет
  // Насколько глубоко в тумане точка: меньше 1 видно, больше 1 туман
  const depth = (list, x, y) => { let d = 9; for (const h of list) d = Math.min(d, Math.hypot((x - h.x) / h.rx, (y - h.y) / h.ry)); return d; };
  // Идём от костра под углом a до кромки тумана. Отсюда светят огоньки
  function edge(list, a, max = 1100) { const c = Math.cos(a), s = Math.sin(a); let r = 120; while (r < max && depth(list, FIRE.x + c * r, FIRE.y + s * r) < 1.08) r += 16; return [FIRE.x + c * r, FIRE.y + s * r]; }
  return { holes, clear, depth, edge, spot, FULL };
})();
if (typeof module !== 'undefined') module.exports = Fog;
