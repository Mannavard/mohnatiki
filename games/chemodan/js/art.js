// Картинки «Чемодана»: шестнадцать вещей, кубики, знаки героев. Контур строится прямо по клеткам, поэтому вещь читается и по форме, и по рисунку.
// Рисунок делается один раз стоя, остальные позы это поворот и зеркало. Лицо ставится отдельно: оно никогда не лежит на боку. Букв в картинках нет. Клетка это 100 единиц.
const LUGGAGE = (() => {
  const { THINGS, FORMS } = Chemodan, f = v => +v.toFixed(1), I = (w = 6) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  // Контур клеток с отступом m и скруглением r. Обход по часовой, внутренние углы тоже круглые
  function outline(cells, r = 30, m = 5) {
    const has = (x, y) => cells.some(c => c[0] === x && c[1] === y), E = new Map(), put = (a, b) => E.set(a.join(), b); for (const [x, y] of cells) { if (!has(x, y - 1)) put([x, y], [x + 1, y]); if (!has(x + 1, y)) put([x + 1, y], [x + 1, y + 1]); if (!has(x, y + 1)) put([x + 1, y + 1], [x, y + 1]); if (!has(x - 1, y)) put([x, y + 1], [x, y]); }
    const first = [...E.keys()][0]; let l = [], k = first; do { l.push(k.split(',').map(Number)); k = E.get(k).join(); } while (k !== first);
    const sg = (a, b) => [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])]; l = l.filter((p, i) => sg(l.at(i - 1), p).join() !== sg(p, l[(i + 1) % l.length]).join());
    const q = l.map((p, i) => { const a = sg(l.at(i - 1), p), b = sg(p, l[(i + 1) % l.length]); return { x: p[0] * 100 + (-a[1] - b[1]) * m, y: p[1] * 100 + (a[0] + b[0]) * m, a, b }; }); // внутрь: поворот направления направо
    return q.map((p, i) => `${i ? 'L' : 'M'}${f(p.x - p.a[0] * r)} ${f(p.y - p.a[1] * r)}Q${f(p.x)} ${f(p.y)} ${f(p.x + p.b[0] * r)} ${f(p.y + p.b[1] * r)}`).join('') + 'Z';
  }
  const line = (d, w = 5, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`, shape = (d, c, w = 5) => `<path d="${d}" fill="${c}" ${w ? I(w) : ''}/>`, rect = (x, y, w, h, c, r = 0, l = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${l ? I(l) : ''}/>`, dot = (x, y, r, c, l = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${l ? I(l) : ''}/>`;
  // col: цвет, r: скругление, face: где лицо и насколько крупное, in: узор внутри контура, over: что поверх контура
  const LOOK = [
    { col: '#ff6fa5', r: 45, face: [50, 45, .92], in: dot(50, 50, 33, '#ff97bf') + line('M26 32A31 31 0 0 1 44 20', 6, '#fff'), over: dot(39, 69, 4.5, INK) + dot(61, 69, 4.5, INK) + line('M39 69L61 69', 4) },
    { col: '#d9573a', r: 42, face: [58, 46, 1], in: `<path d="M10 24Q100 8 190 24" ${'fill="none" stroke="#f0855f" stroke-width="12" stroke-linecap="round"'}/>` + line('M104 30L122 74M134 28L152 72M162 30L176 66', 8, '#8f2f1c'), over: '' },
    { col: '#dc9a4a', r: 44, face: [60, 50, 1], in: rect(0, 72, 300, 30, '#b87430') + [118, 170, 222].map(x => shape(`M${x} 64Q${x + 2} 34 ${x + 30} 24Q${x + 34} 52 ${x} 64Z`, '#fbe2a8', 4)).join(''), over: '' },
    { col: '#ffc39e', r: 36, face: [50, 138, 1], in: rect(0, 0, 100, 78, '#2fa7a0') + line('M0 24H100M0 50H100', 9, '#c9f2e6') + line('M4 79H96', 6), over: line('M152 126H186M152 146H190M152 166H186', 5) + `<g transform="rotate(-28 78 180)">${rect(60, 172, 36, 14, '#fff0c9', 5, 4)}</g>` },
    { col: '#7cc4f5', r: 40, face: [100, 92, 1.55], in: [20, 62, 126, 168].map(x => rect(x, 0, 16, 200, '#e9f6ff')).join('') + `<ellipse cx="100" cy="98" rx="62" ry="42" fill="#7cc4f5"/>`, over: [[24, 24], [176, 24], [24, 176], [176, 176]].map(([x, y]) => dot(x, y, 11, '#ffd1e4', 5)).join('') },
    { col: '#8b4a2b', r: 30, face: [50, 132, 1.05], in: rect(0, 0, 100, 62, '#f0e2c4') + line('M0 62H100', 6) + line('M22 16V46M42 12V48M62 16V46M80 12V48', 6, '#cdb68c') + rect(0, 268, 200, 40, '#33253f') + line('M108 226Q130 236 126 262M142 232Q160 242 156 262', 5, '#5d2c17'), over: '' },
    { col: '#f6f3fb', r: 34, face: [50, 50, 1], in: shape('M104 128Q150 112 190 140Q184 196 140 190Q112 178 104 128Z', '#d3cbe3', 5) + line('M128 160Q148 164 166 152', 5, '#8f84a6') + rect(100, 258, 100, 50, '#ff8a2b') + line('M100 258H200', 6), over: shape('M24 70Q50 60 76 70Q70 94 50 94Q30 94 24 70Z', '#ff8a2b', 5) + line('M27 76Q50 82 73 76', 4) },
    { col: '#fff1d6', r: 38, face: [150, 142, 1.05], in: rect(0, 0, 300, 97, '#e23b4c') + line('M0 97H300', 7) + [[46, 56, 15], [96, 32, 12], [150, 60, 18], [206, 32, 12], [254, 58, 15]].map(([x, y, r]) => dot(x, y, r, '#fff8ea', 4)).join(''), over: '' },
    { col: '#4fae4a', r: 46, face: [62, 50, 1], in: line('M110 26H372M110 74H372', 10, '#3a8a3c') + line('M104 50H384', 7, '#8fd66f') + [[128, 38], [168, 62], [208, 38], [248, 62], [288, 38], [328, 62]].map(([x, y]) => dot(x, y, 6, '#c6f09a', 3)).join(''), over: '' },
    { col: '#4a6fd0', r: 22, face: [150, 62, 1], in: rect(0, 0, 300, 28, '#7a4a26') + line('M0 29H300', 5) + line('M40 46V190M260 46V190', 4, '#a9c0ff') + rect(0, 172, 300, 40, '#8fabf0') + line('M0 172H300', 5) + line('M210 48Q226 74 262 74', 5, '#a9c0ff'), over: rect(134, 4, 32, 26, '#ffe9a8', 5, 5) },
    { col: '#e9def8', r: 30, face: [150, 52, 1], in: rect(0, 0, 300, 97, '#8f5fd6') + shape('M100 0Q84 50 100 104Q150 74 200 104Q216 50 200 0Z', '#b58cf0', 5) + shape('M-4 110Q50 74 100 104V130H-4ZM304 110Q250 74 200 104V130H304Z', '#e9def8', 5), over: line('M150 102V252Q150 276 168 270', 17) + line('M150 104V252Q150 272 166 268', 8, '#ffb347') },
    { col: '#93a9bf', r: 26, face: [56, 236, 1.1], in: line('M26 40V262', 12, '#d3e1ee') + line('M60 274H270', 12, '#6c839b'), over: rect(3, 6, 94, 26, '#c4d3e0', 8, 6) + rect(268, 203, 26, 94, '#c4d3e0', 8, 6) + line('M116 222V278M78 184H22', 5) },
    { col: '#cdeee8', r: 24, face: [96, 62, 1.35], in: rect(0, 0, 200, 300, '#cdeee8') + rect(0, 250, 200, 60, '#9fd2ca') + line('M0 112H200', 7), over: line('M166 52V92M166 132V190', 13) + line('M166 52V92M166 132V190', 5, '#fff') + shape('M52 190Q24 168 38 154Q50 148 54 162Q60 148 72 156Q82 170 52 190Z', '#ff6fa5', 5) },
    { col: '#2f9a72', r: 40, face: [150, 140, 1.25], in: line('M150 14V90M118 40V92M182 40V92M24 150H88M212 150H276M30 122H88M212 122H270M30 178H88M212 178H270', 6, '#7fd6a6') + rect(96, 222, 110, 90, '#d9673f') + rect(90, 214, 120, 22, '#f0855f', 4, 5), over: dot(133, 15, 11, '#ffb3d5', 5) + dot(167, 15, 11, '#ffb3d5', 5) + dot(150, 10, 10, '#ff6fa5', 5) },
    { col: '#f4c766', r: 40, face: [60, 48, 1], in: [[130, 26, 20], [176, 70, 24], [226, 28, 22], [278, 72, 22], [326, 26, 20], [376, 68, 24], [432, 30, 22], [470, 82, 18]].map(([x, y, r]) => `<path d="M${x - r} ${y}L${x - r * .4} ${y - r}L${x + r * .7} ${y - r * .8}L${x + r} ${y + r * .2}L${x + r * .2} ${y + r}L${x - r * .8} ${y + r * .7}Z" fill="#a8602a" stroke="#a8602a" stroke-width="6" stroke-linejoin="round"/>`).join(''), over: '' },
    { col: '#a8663a', r: 20, face: [150, 118, 2], in: rect(0, 0, 300, 44, '#c98850') + line('M0 44H300', 7) + rect(28, 66, 104, 190, '#c07a47', 10, 5) + rect(168, 66, 104, 190, '#c07a47', 10, 5) + line('M150 46V300', 7) + rect(0, 272, 300, 40, '#7c4523') + line('M0 272H300', 6), over: dot(136, 190, 8, '#ffe08a', 5) + dot(164, 190, 8, '#ffe08a', 5) + shape('M142 214Q118 232 126 262L150 268L150 212Z', '#ff97bf', 5) },
  ];
  const svg = (w, h, b) => `<svg ${XM} viewBox="0 0 ${w * 100} ${h * 100}">${b}</svg>`;
  // Глаза: обычные, зажмуренные (сейчас ужмёт) и сонные у кубика
  function face(x, y, k, mood) {
    const e = mood === 'squeeze' ? line('M-27 -13L-10 -3L-27 7M27 -13L10 -3L27 7', 6) + line('M-10 19Q-5 13 0 19T10 19', 5) : mood === 'cube' ? [-15, 15].map(d => `<circle cx="${d}" cy="-2" r="13" fill="#fff" ${I(4.5)}/><circle cx="${d}" cy="3" r="5.500" fill="#24102e"/><path d="M${d - 13} -3A13 13 0 0 1 ${d + 13} -3Z" fill="#fff0c9" ${I(4.5)}/>`).join('') : [-16, 16].map(d => `<circle cx="${d}" cy="-3" r="14.500" fill="#fff" ${I(4.5)}/><circle cx="${d * 1.06}" cy="-1" r="7" fill="#24102e"/><circle cx="${d * 1.06 - 2.5}" cy="-4" r="2.400" fill="#fff"/>`).join('');
    return `<g transform="translate(${f(x)} ${f(y)}) scale(${k})">${e}</g>`;
  }
  const body = (k, flat) => { const L = LOOK[k], q = FORMS[k][0], d = outline(q.cells, L.r); return flat ? `<path d="${d}" fill="#4b3d5c" ${I(7)}/>` : `<clipPath id="k${k}"><path d="${d}"/></clipPath><path d="${d}" fill="${L.col}"/><g clip-path="url(#k${k})">${L.in}</g><path d="${d}" fill="none" ${I(7)}/>${L.over}`; };
  // Поза: сначала зеркало, потом повороты, ровно как в FORMS
  function pose(k, n) {
    const q = FORMS[k][n], b = FORMS[k][0], L = LOOK[k]; let w = b.w * 100, h = b.h * 100, t = '', [x, y] = L.face; if (q.flip) { t = `translate(${w} 0) scale(-1 1)`; x = w - x; }
    for (let i = 0; i < q.turn; i++) { t = `translate(${h} 0) rotate(90) ` + t; [x, y] = [h - y, x]; [w, h] = [h, w]; } return { q, t, x, y };
  }
  const thing = (k, n = 0, mood = '') => { const p = pose(k, n); return svg(p.q.w, p.q.h, `<g transform="${p.t}">${body(k)}</g>${face(p.x, p.y, LOOK[k].face[2], mood)}`); };
  // Ещё не видели: очертание и глаза, а что это, тайна
  const shade = k => svg(FORMS[k][0].w, FORMS[k][0].h, body(k, true) + face(LOOK[k].face[0], LOOK[k].face[1], LOOK[k].face[2], ''));
  // Кубик: вещь ужали и перевязали верёвкой
  const cube = (k, mood) => svg(1, 1, `<path d="M20 15Q50 10 80 15Q88 17 87 26Q92 52 87 78Q86 87 78 87Q50 92 22 87Q13 86 13 77Q8 50 13 24Q14 16 20 15Z" fill="${{ 7: '#e23b4c', 10: '#8f5fd6' }[k] || LOOK[k].col}" ${I(7)}/><path d="M24 26L36 34M76 26L64 34M22 78L32 68M78 78L68 68" fill="none" stroke="${INK}" stroke-opacity=".35" stroke-width="5" stroke-linecap="round"/><path d="M50 13V89M11 66H89" fill="none" ${I(13)}/><path d="M50 13V89M11 66H89" fill="none" stroke="#fff0c9" stroke-width="5"/>${shape('M50 66Q32 50 30 66Q32 80 50 66Q68 50 70 66Q68 80 50 66Z', '#fff0c9', 4.5)}${face(50, 40, .95, mood || 'cube')}`);
  const s64 = b => `<svg ${XM} viewBox="0 0 64 64">${b}</svg>`, put = (k, x, y, n, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${n})">${body(k)}${face(LOOK[k].face[0], LOOK[k].face[1], LOOK[k].face[2], '')}</g>`;
  const SIGNS = [ // что сделает герой: жижа заливает дырки в ряду; пинок вышибает большое; большое меняется на мелочь
    s64(`${rect(3, 34, 17, 20, '#7cc4f5', 4, 4)}${rect(44, 34, 17, 20, '#4fae4a', 4, 4)}${shape('M8 24Q8 7 32 8Q58 7 56 25Q52 32 46 27Q43 25 43 34V54H21V33Q20 25 16 28Q10 31 8 24Z', '#fff3da', 4)}${line('M17 18Q28 12 42 15', 4, '#e3cba2')}`),
    s64(`${shape('M3 22H20V42Q36 42 36 58H1Z', '#8b4a2b', 4)}${line('M4 28H19', 6, '#f0e2c4')}${put(12, 40, 3, .125, 18)}${line('M40 46L46 50M38 56H46', 4)}`),
    s64(`${put(15, 2, 2, .125)}${line('M33 45L44 45M39 39L45 45L39 51', 4.5)}${put(0, 44, 12, .18)}${put(0, 46, 46, .16)}`)];
  const GOO = svg(1, 1, `<path d="M8 20Q4 4 24 7Q50 0 78 7Q98 6 94 24Q99 50 93 76Q96 96 76 93Q50 99 24 94Q4 96 7 76Q2 48 8 20Z" fill="#fff3da" ${I(5)}/>${line('M24 24Q40 16 58 20', 7, '#e3cba2')}`);
  return { LOOK, outline, thing, cube, shade, SIGNS, GOO };
})();
