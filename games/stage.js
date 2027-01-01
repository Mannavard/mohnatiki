// Сцена на canvas, общая для мини-игр: размер, картинки, крошки, подписи, цикл. Правил здесь нет.
function Stage(cv, onsize) {
  const g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, S = { cv, g, W: 0, H: 0, dpr: 1, shake: 0, calm };
  const cache = {}; let parts = [], pops = [], cries = [];
  function size() {
    const r = cv.getBoundingClientRect(); if (!r.width) return; S.dpr = Math.min(devicePixelRatio || 1, 2); S.W = r.width; S.H = r.height;
    cv.width = Math.round(r.width * S.dpr); cv.height = Math.round(r.height * S.dpr); onsize?.();
  }
  S.size = size; new ResizeObserver(size).observe(cv);
  // SVG растрируем один раз, дальше рисуем готовую картинку
  S.pic = (key, svg, w, h) => { let c = cache[key]; if (c) return c; c = cache[key] = document.createElement('canvas'); c.width = w; c.height = h; const im = new Image(); im.onload = () => c.getContext('2d').drawImage(im, 0, 0, w, h); im.src = svgURL(svg.replace('<svg ', `<svg width="${w}" height="${h}" `)); return c; };
  S.mon = m => S.pic('m' + m.join(''), monSVG(m), 216, 276);
  S.layer = draw => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const q = c.getContext('2d'); q.scale(S.dpr, S.dpr); draw(q); return c; };
  S.spray = (x, y, n, cols, v = 160, o = {}) => { if (calm) n = Math.min(n, 4); for (let i = 0; i < n && parts.length < 140; i++) { const a = Math.random() * 6.283, k = v * (.3 + Math.random() * .7); parts.push({ x, y, vx: Math.cos(a) * k + (o.vx || 0), vy: Math.sin(a) * k + (o.vy || 0), r: (o.r || 5) * (.5 + Math.random() * .7), c: cols[i % cols.length], g: o.g ?? 420, img: o.img, a, t: 0, l: o.l || .55 + Math.random() * .35 }); } };
  S.pop = (x, y, text, col = '#fffaf0', px = 19) => { pops = pops.filter(p => Math.hypot(p.x - x, p.y0 - y) > 26); pops.push({ x, y, y0: y, text, col, px, t: 0 }); if (pops.length > 7) pops.shift(); };
  S.cry = (text, y = .3) => { cries = [{ text, y, t: 0 }]; };
  S.clear = () => { parts = []; pops = []; cries = []; S.shake = 0; };
  S.text = (text, x, y, px, col = '#fffaf0', line = INK) => { g.font = `700 ${px}px Rubik,system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = px * .3; g.strokeStyle = line; g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y); };
  S.begin = dt => { S.shake *= Math.exp(-dt * 9); const k = calm ? 0 : S.shake; g.setTransform(S.dpr, 0, 0, S.dpr, (Math.random() - .5) * k * 12 * S.dpr, (Math.random() - .5) * k * 12 * S.dpr); };
  S.fx = dt => {
    parts = parts.filter(p => (p.t += dt) < p.l);
    for (const p of parts) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.t / p.l; if (p.img) { const s = p.r * 5 * Math.min(1, k * 2); g.save(); g.translate(p.x, p.y); g.rotate(p.a + p.t * 5); g.drawImage(p.img, -s / 2, -s / 2, s, s * p.img.height / p.img.width); g.restore(); } else { g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * k + .5, 0, 7); g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke(); } }
    pops = pops.filter(p => (p.t += dt) < .95);
    for (const p of pops) { const k = Math.min(1, p.t * 9), w = p.text.length * p.px * .33 + 8; g.globalAlpha = Math.min(1, (0.95 - p.t) * 4); S.text(p.text, Math.max(w, Math.min(S.W - w, p.x)), p.y - (calm ? 0 : p.t * 34), p.px * (calm ? 1 : 1.35 - .35 * k), p.col); g.globalAlpha = 1; }
    cries = cries.filter(c => (c.t += dt) < 1.25);
    for (const c of cries) { const k = calm ? 1 : Math.min(1, c.t * 6), px = Math.min(62, S.H * .13) * (1.5 - .5 * k); g.globalAlpha = Math.min(1, (1.25 - c.t) * 5); FurText.shout(g, c.text, S.W / 2, S.H * c.y, px, S.W * .9); g.globalAlpha = 1; }
  };
  // draw(dt, now): dt в секундах, now в миллисекундах performance.now()
  S.loop = draw => { let last = 0; (function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.05, Math.max(0, (now - last) / 1000 || 0)); last = now; draw(dt, now); })(performance.now()); };
  return S;
}
