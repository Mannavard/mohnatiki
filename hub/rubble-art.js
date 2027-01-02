// Завал на карте и в карточке: обшивка корабля, доски и чужое бельё. Мохнатого тут ничего: мохнатые только живые. Правила в rubble.js.
// collect(view, all): положить в общий порядок рисования. hit(view, x, y, near): на какой нажали. box(view): где он на экране, для пальца. blow(view, участок, calm): разлетается. step(view, dt).
// view.rubble = { list: [участки], call: какой зовёт }, view.blown = { plot, t }.
const RubbleArt = (() => {
  const W = 260, H = 176, P = TOWN.PLOTS, o = w => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`, p = (d, f, w = 5) => `<path d="${d}" fill="${f}" ${o(w)}/>`;
  const sock = (x, y, r, a, b) => `<g transform="translate(${x} ${y}) rotate(${r})">${p('M-11 -26H11V2Q12 10 24 12Q36 15 33 25Q30 32 14 31H-2Q-13 30 -12 16Z', a, 4)}<path d="M-11 -16H11M-11 -7H11" stroke="${b}" stroke-width="5"/></g>`;
  const ART = `<svg ${XM} viewBox="0 0 ${W} ${H}"><ellipse cx="130" cy="156" rx="122" ry="18" fill="#33253f40"/>${p('M8 150Q14 112 48 112Q52 74 92 78Q104 40 142 48Q178 42 184 80Q226 78 228 116Q254 122 252 152Q190 172 130 168Q62 172 8 150Z', '#8a7668')}
    ${p('M28 138L60 54L104 70L82 146Z', '#8d9db0')}<path d="M58 72L88 83M46 108L82 120" stroke="#c9d6e4" stroke-width="6" stroke-linecap="round"/><circle cx="66" cy="96" r="8" fill="#1b2434" ${o(4)}/>${p('M150 150L176 46L222 62L214 154Z', '#a63a32')}<path d="M178 64L208 74M170 98L210 108" stroke="#e88a7a" stroke-width="6" stroke-linecap="round"/>
    ${p('M84 62L96 50L206 122L194 136Z', '#d99a58')}${p('M14 128L20 112L150 92L152 108Z', '#c98a4b')}<path d="M104 68l18 12M150 98l18 12M44 118l24-4" stroke="#8a5a2c" stroke-width="4" stroke-linecap="round"/>
    ${p('M62 156Q56 116 96 112Q116 94 138 112Q176 110 178 156Q120 170 62 156Z', '#fffaf0')}<path d="M82 120Q86 142 78 158M104 112Q106 140 102 162M128 112Q130 140 130 162M152 118Q158 138 156 158" stroke="#7ec8ef" stroke-width="7" fill="none"/>${p('M62 156Q56 116 96 112Q116 94 138 112Q176 110 178 156Q120 170 62 156Z', 'none')}
    ${sock(118, 54, -24, '#ff7fae', '#fffaf0')}${sock(206, 132, 14, '#ffc531', '#e8472b')}${sock(34, 134, -12, '#5fc6fb', '#fffaf0')}</svg>`;
  const icon = () => svgURL(ART); let im = null; const pic = () => im ||= Object.assign(new Image(), { src: svgURL(ART.replace('<svg ', `<svg width="${W * 2}" height="${H * 2}" `)) });
  const BITS = ['#8d9db0', '#a63a32', '#d99a58', '#fffaf0', '#ff7fae', '#5fc6fb', '#ffc531'], calm = matchMedia('(prefers-reduced-motion:reduce)');
  // Золотая табличка с сапогом: сюда можно нажать. Такая же величина, что у места для дома
  const signAt = (v, q) => { const r = Math.max(30, 23 / v.cam.z); return [q.x, q.y - 128 - r, r]; };
  function pile(v, id) {
    const g = v.g, q = P[id], m = pic(), call = v.rubble.call === id, t = calm.matches ? 0 : v.time, j = call && t % 3.4 < .4 ? Math.sin(t * 42) * 2.4 : 0; if (m.naturalWidth) g.drawImage(m, q.x - W / 2 + j, q.y - H + 50, W, H); if (!call) return;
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
