// Чем живёт лагерь с первой ночи: самовар (бывший реактор), ворчливый диван (бывшее кресло капитана) и нос упавшего корабля. Рисунок общий для вступления (start.js) и города (view.js), поэтому между ними нет шва.
// Hearth.samovar(g, t, { x, y, lv, cold, work, still }): work 0..1 полоска починки. lv: чем выше, тем больше самовар и гуще пар.
const Hearth = (() => {
  const TAU = Math.PI * 2, INK = '#33253f', at = TOWN.HEARTH, NOSE = TOWN.NOSE, pics = {};
  const pic = (key, svg) => pics[key] ||= Object.assign(new Image(), { src: svgURL(svg()) }), pot = () => pic('pot', () => SAMOVAR), sofa0 = () => pic('sofa', () => SOFA_BACK.replace('</svg>', '') + SOFA_FRONT.replace(/^<svg[^>]*>/, ''));
  const load = () => Promise.all([pot(), sofa0()].map(i => i.decode().catch(() => 0)));
  const shadow = (g, x, y, k = 1) => { g.fillStyle = '#12352a44'; g.beginPath(); g.ellipse(x, y, 28 * k, 9 * k, 0, 0, TAU); g.fill(); }, size = lv => .46 + lv * .02;
  const pill = (g, x, y, q) => { g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.roundRect(x - 62, y - 11, 124, 22, 11); g.fill(); g.stroke(); g.fillStyle = '#35c46b'; g.beginPath(); g.roundRect(x - 57, y - 6, Math.max(12, 114 * q), 12, 6); g.fill(); };
  function samovar(g, t, { x = at.samovar.x, y = at.samovar.y, lv = 2, cold = false, work = null, still = false } = {}) {
    const k = size(cold ? 1 : lv), T = still ? .4 : t, H = 344 * k, j = work !== null && !still ? Math.sin(t * 34) * 1.6 : 0;
    if (!cold) { const r = 90 + lv * 12, q = g.createRadialGradient(x, y - 10, 0, x, y - 10, r); q.addColorStop(0, `rgba(255,190,90,${.34 + Math.sin(T * 3) * .03})`); q.addColorStop(1, 'rgba(255,180,80,0)'); g.fillStyle = q; g.fillRect(x - r, y - 10 - r, r * 2, r * 2); } shadow(g, x, y, 4 * k);
    g.save(); g.translate(x + j, y); if (cold) g.rotate(-.16); g.drawImage(pot(), -136 * k, -H, 272 * k, H); g.restore();
    if (!cold) { const n = 3 + Math.round(lv / 2); for (let i = 0; i < n; i++) { const q = (T * .35 + i / n) % 1, r = (7 + lv * .7) + q * (16 + lv * 2); g.fillStyle = `rgba(255,255,255,${.72 * (1 - q) * Math.min(1, q * 8)})`; g.beginPath(); g.arc(x + 20 * k + Math.sin(q * 5 + i) * 12 + q * 18, y - H + 8 - q * (80 + lv * 8), r, 0, TAU); g.fill(); } }
    if (work !== null) { for (let i = 0; i < 3; i++) { const a = (T * 1.6 + i / 3) % 1; g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(x + Math.sin(i * 7 + Math.floor(T * 1.6)) * 60, y - 20 - a * 70, 7 * (1 - a), 0, TAU); g.fill(); } }
  }
  // Куски реактора: труба с вентилем, бак, колпак с трещиной, горловина. i: какой, r: поворот на лету
  function part(g, i, x, y, r = 0) { const f = (d, c) => { g.fillStyle = c; g.fill(new Path2D(d)); }, k = [-.3, .35, .12, -.15][i]; g.save(); g.translate(x, y - 16); g.rotate(r + k); g.scale(1.1, 1.1);
    if (i === 0) { f('M-36 -9H20V9H-36Z', '#8d9db0'); f('M-36 3H20V9H-36Z', '#4a5a70'); f('M-36 -7H20V-3H-36Z', '#dde6ec'); f('M14 -15H26V15H14Z', '#5d7186'); f('M-14 -28H-8V-8H-14Z', '#4a5a70'); f('M-30 -36H8V-28H-30Z', '#a63a32'); f('M-30 -36H8V-33H-30Z', '#e0705e'); }
    if (i === 1) { f('M-24 -26Q0 -34 24 -26V22Q0 32 -24 22Z', '#8d9db0'); f('M-24 -26Q-16 -29 -8 -30V27Q-18 25 -24 22Z', '#4a5a70'); f('M10 -28L16 -27V24L10 26Z', '#dde6ec'); f('M-24 -8Q0 0 24 -8V2Q0 10 -24 2Z', '#a63a32'); f('M-5 10H7V20H-5Z', '#ffd27a'); }
    if (i === 2) { f('M-34 14Q-34 -28 0 -28Q34 -28 34 14L20 8L10 18L-2 9L-14 19L-22 10Z', '#8d9db0'); f('M-34 14Q-34 -28 -4 -28Q-22 -14 -16 17L-22 10Z', '#4a5a70'); f('M8 -24Q24 -18 28 0Q18 -12 4 -16Z', '#dde6ec'); f('M-4 -36H6V-26H-4Z', '#5d7186'); }
    if (i === 3) { f('M-30 -10H30L22 16H-22Z', '#5d7186'); f('M-30 -10H-10L-6 16H-22Z', '#33465a'); f('M-34 -18H34V-8H-34Z', '#8d9db0'); f('M-34 -18H34V-15H-34Z', '#dde6ec'); for (const u of [-24, -4, 16]) f(`M${u} -15h8v5h-8z`, '#33465a'); f('M-8 0H10V8H-8Z', '#8dffd0'); } g.restore(); }
  const top = lv => 344 * size(lv);
  // junk: сколько обломков ещё лежит сверху (3..0), ноль: диван висит в воздухе
  function sofa(g, t, { x = at.sofa.x, y = at.sofa.y, junk = 0, still = false } = {}) {
    shadow(g, x, y, 1.9); if (!junk) return g.drawImage(sofa0(), x - 78, y - 104 + (still ? 0 : Math.sin(t * 2.6) * 7), 156, 98);
    const j = still ? 0 : Math.sin(t * 20) * (t % 2 < .35 ? 4 : 0); g.drawImage(sofa0(), x - 70 + j, y - 74, 140, 88); for (let i = 3 - junk; i < 3; i++) { g.save(); g.translate(x + [-38, 34, 0][i] + j, y - [24, 30, 58][i]); g.rotate([-.3, .25, .08][i]); g.fillStyle = ['#8d9db0', '#a63a32', '#5d7186'][i]; g.beginPath(); g.moveTo(-48, -16); g.lineTo(-20, -24); g.lineTo(44, -20); g.lineTo(50, 14); g.lineTo(12, 25); g.lineTo(-44, 20); g.fill(); g.fillStyle = '#ffffff33'; g.fillRect(-40, -14, 80, 5); g.fillStyle = '#1b243466'; g.fillRect(-36, 10, 70, 5); g.restore(); }
  }
  const nose = (g, t, still) => Space.wreck(g, NOSE.x, NOSE.y, 1.05, still ? .5 : t);
  const fire = (g, t, k = 1) => Land.fire(g, TOWN.FIRE.x, TOWN.FIRE.y, k, t);
  // Что под пальцем: 'samovar', 'sofa', 'nose' или null
  function hit(x, y, { lv = 0, sofa: s, nose: n } = {}) { const a = at.samovar, b = at.sofa; if (lv && Math.abs(x - a.x) < 62 && y < a.y + 14 && y > a.y - top(lv)) return 'samovar'; if (s && Math.abs(x - b.x) < 80 && y < b.y + 14 && y > b.y - 112) return 'sofa'; return n && Math.abs(x - NOSE.x) < 78 && y < NOSE.y + 18 && y > NOSE.y - 98 ? 'nose' : null; }
  return { part, load, samovar, sofa, nose, fire, hit, top, pill, shadow, at, NOSE };
})();
