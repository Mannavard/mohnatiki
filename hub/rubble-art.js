// Завал на карте и в карточке: у каждого участка своя куча из того, что было на корабле. Мохнатого тут ничего: мохнатые только живые. Правила в rubble.js.
// collect(view, all): положить в общий порядок рисования. hit(view, x, y, near): на какой нажали. box(view): где он на экране, для пальца. blow(view, участок, calm): разлетается. step(view, dt).
// view.rubble = { list: [участки], call: какой зовёт }, view.blown = { plot, t }.
const RubbleArt = (() => {
  const W = 260, H = 176, P = TOWN.PLOTS, o = w => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`, p = (d, f, w = 5) => `<path d="${d}" fill="${f}" ${o(w)}/>`;
  const sock = (x, y, r, a, b) => `<g transform="translate(${x} ${y}) rotate(${r})">${p('M-11 -26H11V2Q12 10 24 12Q36 15 33 25Q30 32 14 31H-2Q-13 30 -12 16Z', a, 4)}<path d="M-11 -16H11M-11 -7H11" stroke="${b}" stroke-width="5"/></g>`;
  const mound = (d, c) => `<ellipse cx="130" cy="156" rx="122" ry="18" fill="#33253f40"/>${p(d, c)}`, L = (d, c, w = 5) => `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  // У каждого участка своя куча: из чего она, видно по силуэту. Рядом лежат разные
  const HEAP = {
    // обшивка корабля, доски и бельё
    2: `<ellipse cx="130" cy="156" rx="122" ry="18" fill="#33253f40"/>${p('M8 150Q14 112 48 112Q52 74 92 78Q104 40 142 48Q178 42 184 80Q226 78 228 116Q254 122 252 152Q190 172 130 168Q62 172 8 150Z', '#8a7668')}
    ${p('M28 138L60 54L104 70L82 146Z', '#8d9db0')}<path d="M58 72L88 83M46 108L82 120" stroke="#c9d6e4" stroke-width="6" stroke-linecap="round"/><circle cx="66" cy="96" r="8" fill="#1b2434" ${o(4)}/>${p('M150 150L176 46L222 62L214 154Z', '#a63a32')}<path d="M178 64L208 74M170 98L210 108" stroke="#e88a7a" stroke-width="6" stroke-linecap="round"/>
    ${p('M84 62L96 50L206 122L194 136Z', '#d99a58')}${p('M14 128L20 112L150 92L152 108Z', '#c98a4b')}<path d="M104 68l18 12M150 98l18 12M44 118l24-4" stroke="#8a5a2c" stroke-width="4" stroke-linecap="round"/>
    ${p('M62 156Q56 116 96 112Q116 94 138 112Q176 110 178 156Q120 170 62 156Z', '#fffaf0')}<path d="M82 120Q86 142 78 158M104 112Q106 140 102 162M128 112Q130 140 130 162M152 118Q158 138 156 158" stroke="#7ec8ef" stroke-width="7" fill="none"/>${p('M62 156Q56 116 96 112Q116 94 138 112Q176 110 178 156Q120 170 62 156Z', 'none')}
    ${sock(118, 54, -24, '#ff7fae', '#fffaf0')}${sock(206, 132, 14, '#ffc531', '#e8472b')}${sock(34, 134, -12, '#5fc6fb', '#fffaf0')}`,
    // архив рубки: шкаф с ящиками, папки и листы. Под ним вырванная страница журнала
    0: `${mound('M10 152Q12 122 40 116L56 96L196 92L222 118Q250 126 250 152Q190 172 130 168Q62 172 10 152Z', '#7d6f86')}
      ${p('M52 140L70 26L150 38L134 152Z', '#5f8f8a')}${p('M76 42L138 51L134 78L72 69Z', '#7fb3ab', 4)}${p('M71 78L132 87L128 114L67 105Z', '#7fb3ab', 4)}${p('M40 96L66 90L126 108L112 126L46 116Z', '#9cc9c0', 4)}${L('M98 56L114 58M93 92L109 94M74 112L92 116', '#33253f')}
      ${p('M58 96L64 70L92 74L90 102Z', '#fffaf0', 4)}${p('M84 100L96 66L124 76L112 108Z', '#ffe6b0', 4)}${L('M70 80L84 82M69 88L82 90M100 80L114 85M97 90L110 94', '#9a8fa8', 3)}
      ${p('M150 152L142 96L176 84L238 104L232 156Z', '#c9633f')}${p('M142 96L176 84L238 104L204 114Z', '#e58a5e', 4)}${L('M152 118L160 146M176 122L180 150', '#8a3a26')}${p('M186 108L190 62L226 68L220 110Z', '#fffaf0', 4)}${L('M197 76L216 79M196 86L214 89M195 96L208 98', '#9a8fa8', 3)}
      ${p('M14 148L30 124L70 134L60 158Z', '#fffaf0', 4)}${p('M104 162L112 140L160 144L156 166Z', '#ffe6b0', 4)}${L('M30 136L56 142M120 149L148 152', '#9a8fa8', 3)}${sock(168, 62, 20, '#8ed672', '#fffaf0')}`,
    // хозяйство: ванна вверх ногами, зонт, ковёр трубой
    3: `${mound('M8 152Q18 128 54 124Q84 96 130 100Q180 94 206 122Q248 128 252 152Q190 172 130 168Q62 172 8 152Z', '#927a5c')}
      ${p('M36 128Q40 62 78 56L170 50Q206 56 214 118L198 132L50 142Z', '#e9eef8')}${L('M58 120Q62 78 86 74', '#ffffff', 8)}${p('M30 124L216 110L220 126L34 142Z', '#c3cee2', 4)}${p('M84 56L76 32L96 30L102 54Z', '#e0a13a', 4)}${p('M152 51L150 26L170 27L174 52Z', '#e0a13a', 4)}
      ${p('M196 150L214 60Q184 58 168 82Q190 74 200 92Q212 76 228 90Q236 78 252 92Q246 66 214 60', '#e0527f')}${L('M214 62L200 150Q196 162 186 156', '#33253f', 7)}
      ${p('M10 156L22 128L120 138L118 166Z', '#4f9fb8')}${L('M44 132L38 158M76 135L72 162', '#ffd15c', 7)}${p('M120 138Q104 140 104 152Q106 166 118 166Q132 164 132 152Q132 140 120 138Z', '#8fcfdd', 4)}${L('M119 146Q112 148 113 153Q116 158 121 155', '#33253f', 3)}${sock(140, 122, 62, '#ff8f5a', '#fffaf0')}`,
    // машинное: барабан мотора, трубы и шестерня. Под ним мотор
    6: `${mound('M8 152Q20 120 52 112Q70 72 120 78Q176 66 202 104Q246 118 252 152Q190 172 130 168Q62 172 8 152Z', '#68677c')}
      ${p('M72 140L70 52L96 34L176 38L196 58L192 144Z', '#eef1f8')}${p('M70 52L196 58L195 76L70 70Z', '#7fe0c8', 4)}<circle cx="131" cy="108" r="31" fill="#8a93b8" ${o(5)}/><circle cx="131" cy="108" r="21" fill="#2f6fae" ${o(4)}/>${L('M119 100Q128 92 140 97', '#bfe6ff', 5)}<circle cx="172" cy="68" r="5" fill="#e8472b"/>
      ${p('M14 150L16 92L40 92L40 126L74 130L72 154Z', '#c98a4b')}${p('M10 78H46V94H10Z', '#e6b06e', 4)}${L('M20 104V138', '#f1cb95', 5)}
      ${p('M196 152L204 118L190 104L204 92L218 100L228 86L242 94L240 110L254 118L246 134L250 150Z', '#8d9db0')}<circle cx="223" cy="124" r="10" fill="#33253f"/>${p('M92 36L84 12L104 6L114 32Z', '#a63a32', 4)}${L('M58 158Q92 138 126 156T196 156', '#33253f', 12)}${L('M58 158Q92 138 126 156T196 156', '#ffc531', 5)}`,
    // киль корабля торчком, канат и парашют
    8: `${mound('M6 152Q22 126 58 122Q90 104 134 106Q186 100 210 124Q248 130 254 152Q190 172 130 168Q62 172 6 152Z', '#7a8a6a')}
      ${p('M86 148L112 12L158 8L206 142Z', '#a63a32')}${p('M104 52L110 22L154 18L166 48Z', '#fffaf0', 4)}${L('M128 62L120 134M158 60L176 132', '#e88a7a', 6)}
      ${p('M4 150Q16 88 62 84Q108 88 112 156Q60 172 4 150Z', '#ffc531')}${p('M34 158Q34 104 62 84Q86 106 84 162Q58 166 34 158Z', '#fffaf0', 4)}${L('M62 84L62 70', '#33253f')}
      ${p('M178 158Q170 130 196 124Q236 118 246 142Q246 162 214 164Q188 166 178 158Z', '#d9a45f')}${L('M188 150Q190 136 208 135Q232 134 232 146M198 154Q204 146 216 149', '#8a5a2c')}${sock(150, 132, -40, '#5fc6fb', '#fffaf0')}`,
  };
  const ART = id => `<svg ${XM} viewBox="0 0 ${W} ${H}">${HEAP[id] || HEAP[2]}</svg>`;
  const im = {}, icon = id => svgURL(ART(id)), pic = id => im[id] ||= Object.assign(new Image(), { src: svgURL(ART(id).replace('<svg ', `<svg width="${W * 2}" height="${H * 2}" `)) });
  const BITS = ['#8d9db0', '#a63a32', '#d99a58', '#fffaf0', '#ff7fae', '#5fc6fb', '#ffc531'], calm = matchMedia('(prefers-reduced-motion:reduce)');
  // Золотая табличка с сапогом: сюда можно нажать. Такая же величина, что у места для дома
  const signAt = (v, q) => { const r = Math.max(30, 23 / v.cam.z); return [q.x, q.y - 128 - r, r]; };
  function pile(v, id) {
    const g = v.g, q = P[id], m = pic(id), call = v.rubble.call === id, t = calm.matches ? 0 : v.time, j = call && t % 3.4 < .4 ? Math.sin(t * 42) * 2.4 : 0; if (m.naturalWidth) g.drawImage(m, q.x - W / 2 + j, q.y - H + 50, W, H); if (!call) return;
    const [x, y0, r] = signAt(v, q), y = y0 - (t ? Math.abs(Math.sin(t * 2.4)) * 5 : 0); g.fillStyle = '#ffc531'; g.strokeStyle = INK; g.lineWidth = r * .12; g.beginPath(); g.roundRect(x - r * 1.25, y - r * .8, r * 2.5, r * 1.6, r * .4); g.moveTo(x - r * .25, y + r * .8); g.lineTo(x, y + r * 1.12); g.lineTo(x + r * .25, y + r * .8); g.fill(); g.stroke(); // три одинаковых в ряд: чем разбирают
    ['#ff7fae', '#ff7fae', '#ff7fae'].forEach((c, i) => { const k = r / 46; g.save(); g.translate(x + (i - 1) * r * .68 - r * .1, y); g.scale(k, k); g.fillStyle = c; g.lineWidth = 5; g.beginPath(); g.moveTo(-9, -24); g.lineTo(9, -24); g.lineTo(9, 3); g.quadraticCurveTo(24, 6, 23, 16); g.quadraticCurveTo(21, 23, 8, 22); g.quadraticCurveTo(-10, 22, -10, 8); g.closePath(); g.fill(); g.stroke(); g.restore(); });
  }
  const collect = (v, all) => { for (const id of v.rubble?.list || []) all.push([P[id].y + 30, 8, () => pile(v, id)]); };
  function hit(v, x, y, near) { const r = v.rubble; if (!r) return null; if (r.call != null) { const [a, b, k] = signAt(v, P[r.call]); if (Math.abs(x - a) < k * 1.35 && Math.abs(y - b) < k * 1.1) return r.call; } return r.list.find(id => Math.abs(x - P[id].x) < Math.max(W * .46, near) && y < P[id].y + 50 && y > P[id].y - H + 56) ?? null; }
  const box = v => { const id = v.rubble?.call; if (id == null) return null; const [x, y, r] = signAt(v, P[id]), z = v.cam.z; return [v.sx(x - r * 1.25), v.sy(y - r * .8), r * 2.5 * z, r * 1.6 * z]; };
  // Куча разлетелась: обломки вверх и в стороны, под ними чистое место
  function blow(v, id) { const q = P[id]; for (let i = 0; i < (calm.matches ? 8 : 34); i++) { const a = -Math.PI * (.08 + .84 * Land.rnd(i + 3)), s = 240 + Land.rnd(i + 60) * 420; v.bits.push({ x: q.x + (Land.rnd(i + 9) - .5) * 150, y: q.y - 30 - Land.rnd(i + 20) * 70, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 9 + Land.rnd(i + 30) * 13, a: i, w: (Land.rnd(i + 40) - .5) * 14, c: BITS[i % BITS.length], t: 1.5 }); } for (let i = 0; i < 7; i++) v.dust(q.x + (i - 3) * 36, q.y + 24); }
  return { icon, collect, hit, box, blow };
})();
