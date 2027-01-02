// Туман на экране: облака закрывают всё, кроме просветов из fog.js. Туман рисуется поверх города, один холст на всю карту, заново складывается, только пока просветы растут.
// sync(view, q): новые просветы, step(view, dt): растут плавно, draw(view): холст, облака по кромке и плывущие клочья, hides(view, x, y): эта точка карты в тумане, edge(view, угол): кромка.
// view.fog = { list, cur: { id: { x, y, rx, ry, k } }, off, dirty }. off: 0 туман есть, 1 его нет совсем.
const FogView = (() => {
  const { W, H } = TOWN.CFG, K = .5, TAU = Math.PI * 2, calm = window.matchMedia('(prefers-reduced-motion:reduce)'), rnd = Land.rnd, SEC = 1.7; let tex = null, comp = null, owner = null;
  const mk = () => { const c = document.createElement('canvas'); c.width = W * K; c.height = H * K; return c; }, puff = (g, x, y, w) => g.drawImage(Land.cloud(3), x - w / 2, y - w * .32, w, w * .577);
  // Сплошная облачная пелена, один раз
  function sheet() { if (tex) return tex; tex = mk(); const g = tex.getContext('2d'); g.scale(K, K); const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#a9b9ea'); q.addColorStop(1, '#8c9fd9'); g.fillStyle = q; g.fillRect(0, 0, W, H); for (let j = 0, i = 0; j < 19; j++) for (let n = 0; n < 15; n++, i++) { g.globalAlpha = .16 + rnd(i) * .2; puff(g, n * 178 - 40 + (j % 2) * 88 + rnd(i + 5) * 50, j * 104 - 20 + rnd(i + 9) * 30, 290 + rnd(i + 3) * 110); } return tex; }
  const now = h => [h.x, h.y, h.rx * h.k, h.ry * h.k], same = (a, b) => ['x', 'y', 'rx', 'ry'].every(k => Math.abs(a[k] - b[k]) < .5);
  function sync(v, q) {
    const first = !v.fog, f = v.fog ||= { cur: {}, off: Fog.clear(q) ? 1 : 0 }, key = JSON.stringify(q); if (f.key === key) return; f.key = key; f.list = Fog.holes(q); f.clear = Fog.clear(q); f.dirty = true; const jump = first || calm.matches; if (jump) f.off = +f.clear;
    for (const h of f.list) { const c = f.cur[h.id]; if (!c) f.cur[h.id] = { ...h, k: jump ? 1 : .15 }; else if (jump) Object.assign(c, h, { k: 1 }); } for (const id in f.cur) if (!f.list.some(h => h.id === id)) { if (jump) delete f.cur[id]; else f.cur[id].gone = true; } f.move = !jump; rim(f);
  }
  function step(v, dt) {
    const f = v.fog; if (!f?.move) return; f.move = false; f.dirty = true; const q = 1 - Math.exp(-dt * 2.6);
    for (const h of f.list) { const c = f.cur[h.id]; delete c.gone; if (c.k < 1) { c.k = Math.min(1, c.k + dt / SEC * (1.35 - c.k)); f.move = true; } if (!same(c, h)) { for (const k of ['x', 'y', 'rx', 'ry']) c[k] += (h[k] - c[k]) * q; f.move = true; } }
    for (const id in f.cur) if (f.cur[id].gone && (f.cur[id].k -= dt / SEC) <= 0) delete f.cur[id]; else if (f.cur[id].gone) f.move = true;
    const to = +f.clear; if (f.off !== to) { f.off = Math.max(0, Math.min(1, f.off + Math.sign(to - f.off) * dt / 2)); f.move = true; } rim(f);
  }
  // Облака сидят по кромке просветов и прячут её форму: овалов не видно
  function rim(f) {
    const all = Object.values(f.cur); f.rim = []; all.forEach((h, j) => { const [x, y, a, b] = now(h), n = Math.max(7, Math.round((a + b) * 3.1 / 125)); for (let i = 0; i < n; i++) { const s = i + j * 40, u = (i + rnd(s) * .5) / n * TAU, r = 1.02 + rnd(s + 7) * .14, px = x + Math.cos(u) * a * r, py = y + Math.sin(u) * b * r; if (all.some(o => o !== h && Math.hypot((px - o.x) / (o.rx * o.k), (py - o.y) / (o.ry * o.k)) < .97)) continue; f.rim.push([px, py, 210 + rnd(s + 3) * 110, s]); } }); f.rim.sort((p, q) => p[1] - q[1]);
  }
  function build(f) {
    comp ||= mk(); const g = comp.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.drawImage(sheet(), 0, 0); g.globalCompositeOperation = 'destination-out';
    Object.values(f.cur).forEach((h, j) => { const [x, y, a, b] = now(h); for (let i = -1; i < 11; i++) { const u = i / 11 * TAU + j, core = i < 0, r = core ? 1 : .36 + rnd(i + j * 20) * .12, d = core ? 0 : .66 + rnd(i + j * 20 + 4) * .1; g.setTransform(K * a * r, 0, 0, K * b * r, (x + Math.cos(u) * a * d) * K, (y + Math.sin(u) * b * d) * K); const q = g.createRadialGradient(0, 0, .5, 0, 0, 1); q.addColorStop(0, '#000'); q.addColorStop(.5, '#000c'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); } });
    g.globalCompositeOperation = 'source-over'; f.dirty = false;
  }
  const on = v => !!v.fog && v.fog.off < 1 && !v.mine && !v.still;
  function draw(v) {
    if (!on(v)) return; const f = v.fog, g = v.g, t = calm.matches ? 0 : v.time, x0 = v.cam.x - v.w / 2 / v.cam.z, y0 = v.cam.y - v.h / 2 / v.cam.z, x1 = x0 + v.w / v.cam.z, y1 = y0 + v.h / v.cam.z; if (f.dirty || owner !== f) { build(f); owner = f; }
    const sx = Math.max(0, x0), sy = Math.max(0, y0), ex = Math.min(W, x1), ey = Math.min(H, y1); g.globalAlpha = 1 - f.off; if (ex > sx && ey > sy) g.drawImage(comp, sx * K, sy * K, (ex - sx) * K, (ey - sy) * K, sx, sy, ex - sx, ey - sy);
    const see = (x, y, w) => x + w / 2 > x0 && x - w / 2 < x1 && y + w / 3 > y0 && y - w / 3 < y1;
    for (const [x, y, w, s] of f.rim) { const px = x + Math.sin(t * .35 + s) * 12, py = y + Math.cos(t * .42 + s * 2) * 6; if (see(px, py, w)) puff(g, px, py, w * (1 + Math.sin(t * .5 + s) * .025)); }
    if (t) for (let i = 0; i < 14; i++) { const x = (rnd(i) * W + t * (9 + rnd(i + 2) * 9)) % (W + 400) - 200, y = rnd(i + 30) * H; if (!see(x, y, 380) || Fog.depth(f.list, x, y) < 1.25) continue; g.globalAlpha = .3 * (1 - f.off); puff(g, x, y, 380); } g.globalAlpha = 1;
  }
  const hides = (v, x, y) => on(v) && !v.fog.clear && Fog.depth(v.fog.list, x, y) > 1.06, edge = (v, a) => Fog.edge(v.fog && !v.fog.clear ? v.fog.list : [{ x: 1200, y: 960, rx: 1050, ry: 720 }], a);
  return { sync, step, draw, hides, edge, on, puff };
})();
