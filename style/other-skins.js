// Невыбранные варианты «Лоскуты» и «Космач». Нужны только странице сравнения style/index.html, игры этот файл не подключают.
{
  const { INK, G, n, bones, rim, near, lock, disc, eye } = FurText.tools, cache = {}, TAU = Math.PI * 2;
  // 2. Лоскуты: каждая палочка буквы это отдельный кусок шкурки с рваным краем, пришитый нитками к светлому войлоку
  const COAT = [['#ff9cc8', '#ff6dab', '#a80f58'], ['#8fd6ff', '#43b4f7', '#0a4f98'], ['#ffe27a', '#ffc72e', '#a85400']];
  function patches(ch) {
    const key = ch + 'patch'; if (cache[key]) return cache[key];
    const res = [];
    for (const b of bones(ch)) {
      if (b.length < 4) { const [x, y] = b[0]; res.push([[x - 6, y], [x, y], [x + 6, y]]); continue; }
      const cut = [0]; let run = 0;
      for (let i = 2; i < b.length - 2; i++) {
        const a = Math.atan2(b[i][1] - b[i - 1][1], b[i][0] - b[i - 1][0]), c = Math.atan2(b[i + 1][1] - b[i][1], b[i + 1][0] - b[i][0]), turn = Math.abs(Math.atan2(Math.sin(c - a), Math.cos(c - a)));
        run += 3; if (turn > .6 || run > 118) { cut.push(i); run = 0; }
      }
      cut.push(b.length - 1); for (let i = 1; i < cut.length; i++) res.push(b.slice(cut[i - 1], cut[i] + 1));
    }
    return cache[key] = res;
  }
  function loskut(ch, o) {
    const r = o.r, R = 14, c = o.i % 3, tooth = o.shout ? 6 : 3.6, shapes = patches(ch).map((b, k) => {
      const tan = i => { const p = b[Math.max(0, i - 1)], q = b[Math.min(b.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
      const side = (s, w) => b.map((p, i) => { const t = tan(i), e = i === 0 ? -9 : i === b.length - 1 ? 9 : 0; return [p[0] - t[1] * s * w + t[0] * e, p[1] + t[0] * s * w + t[1] * e]; });
      const skew = (r() - .5) * 3, loop = [...side(-1, R + skew), ...side(1, R - skew).reverse()]; let d = '', carry = 0;
      loop.forEach((p, i) => { // рваный край: зубчик меха примерно каждые 5 единиц
        const q = loop[(i + 1) % loop.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(L / 5)); if (!d) d = `M${n(p[0])} ${n(p[1])}`;
        if (L < 4 && (carry ^= 1)) return;
        for (let j = 1; j <= m; j++) { const t = (j - .5) / m, e = j / m, z = tooth * (.6 + r() * .7); d += `L${n(p[0] + (q[0] - p[0]) * t + (q[1] - p[1]) / (L || 1) * -z)} ${n(p[1] + (q[1] - p[1]) * t + (q[0] - p[0]) / (L || 1) * z)}L${n(p[0] + (q[0] - p[0]) * e)} ${n(p[1] + (q[1] - p[1]) * e)}`; }
      });
      const seam = [-1, 1].map(s => 'M' + side(s, R - 5).filter((_, i, l) => i % 3 === 0 || i === l.length - 1).map(p => n(p[0]) + ' ' + n(p[1])).join('L')).join('');
      let mark = ''; const kind = (k + o.i) % 3; // пятна, тигровые полоски или гладкий мех
      for (let i = 3; i < b.length - 3; i += kind === 0 ? 5 : 4) { const p = b[i], t = tan(i), s = i % 2 ? 1 : -1;
        if (kind === 0) mark += disc(p[0] - t[1] * s * 3, p[1] + t[0] * s * 3, 2.6 + r() * 1.6); else if (kind === 1) mark += lock(p[0] - t[1] * s * 8, p[1] + t[0] * s * 8, Math.atan2(t[0], -t[1]) + (s > 0 ? Math.PI : 0), 12, 4.5, 0); }
      const guest = k === 1 && o.i % 4 === 1; return { d, seam, mark, coat: COAT[guest ? (c + 1) % 3 : c], tone: k % 2 };
    });
    const all = shapes.map(s => s.d).join('');
    const button = ch === 'О' || ch === 'Г' || ch === 'Т' ? (x => [{ d: disc(x, 3, 8), f: '#e8472b', s: INK, w: 2.6 }, { d: `M${x - 3} 0L${x + 3} 6M${x + 3} 0L${x - 3} 6`, s: '#fff4dc', w: 1.8 }])({ 'О': 38, 'Г': 10, 'Т': 35 }[ch]) : [];
    return [{ d: all, f: INK, s: INK, w: 19, dy: 5 }, { d: all, f: '#fff4dc', s: '#fff4dc', w: 15 }, { d: all, f: INK, s: INK, w: 6 },
      ...shapes.flatMap(s => [{ d: s.d, f: s.coat[s.tone], s: s.coat[2], w: 1.6 }, { d: s.mark, f: s.coat[2] + '66' }, { d: s.seam, s: '#fffaf0', w: 2.4, dash: [5, 4.5] }]), ...button];
  }

  // 3. Космач: слово это один длинный лохматый зверь. Цвет перетекает по всему слову, длинная шерсть свисает, спереди глаза и уши, сзади хвост
  const FLOW = [[['#ffc9e3', '#d9c8ff', '#b5ecff', '#c8f7c4', '#fff3a0']], [['#ff5aa3', '#a86bf0', '#35b4ff', '#5fd08a', '#ffc92e']], [['#a81560', '#5a2ca8', '#0f5cb0', '#1c7f55', '#c46a00']]].map(a => a[0]);
  function kosmach(ch, o) {
    const r = o.r, R = 12, pts = bones(ch).flat(), body = G[ch][1], W = G[ch][0], end = pts.reduce((a, p) => p[0] + p[1] > a[0] + a[1] ? p : a), long = o.shout ? 1.45 : 1, wide = t => ({ x: [-o.x, o.total - o.x], c: FLOW[t] });
    const free = (x, y) => !pts.some(p => Math.abs(p[0] - x) < R + 4 && p[1] > y + R);
    const hair = (x, y) => { const a = o.shout ? Math.atan2(y - 50, x - W / 2) + (r() - .5) * .5 : 1.25 + (r() - .5) * .9; let L = y < -8 ? 7 : (13 + r() * 10) * long; const out = free(x, y) ? 9 * long : 1.5;
      while (L > 6 && near(pts, x + Math.cos(a) * L, y + Math.sin(a) * L) > R + out) L -= 2; return lock(x, y, a, L, 5.5, (r() - .5) * 8); };
    const roots = [], step = Math.max(1, Math.round(pts.length / 130)); for (let i = 0; i < pts.length; i += step) for (let k = 0; k < 3; k++) { const a = r() * TAU, q = Math.sqrt(r()) * R; roots.push([pts[i][0] + Math.cos(a) * q, pts[i][1] + Math.sin(a) * q]); }
    roots.sort((p, q) => q[1] - p[1]);
    const tufts = roots.map(p => hair(...p)), edge = rim(ch, R - 2, 5).map(p => lock(p.x, p.y, p.a + (o.shout ? 0 : .5), (4.5 + r() * 4) * p.room * long + 1, 6.5, 3 * p.room)).join(''), hull = tufts.join('') + edge, ops = [];
    if (o.last && !o.shout) { const x = end[0], y = Math.min(end[1], 96) - 6, tail = `M${x} ${y}Q${x + 56} ${y + 12} ${x + 36} ${y - 48}`; let t = ''; for (let i = 0; i < 26; i++) { const q = i / 25, u = 1 - q, tx = u * u * x + 2 * u * q * (x + 56) + q * q * (x + 36), ty = u * u * y + 2 * u * q * (y + 12) + q * q * (y - 48); t += lock(tx, ty, -1.6 + (r() - .5) * 2.6, 9 + q * 9, 7, 3); }
      ops.push({ d: tail, s: INK, w: 17 }, { d: t, f: INK, s: INK, w: 7 }, { d: tail, s: wide(1), w: 10 }, { d: t, f: wide(1) }); }
    if (o.first) for (const s of [-1, 1]) { const x = W / 2 + s * 19, e = `M${n(x - 9)} 4Q${n(x + s * 3 - 7)} -30 ${n(x + s * 9)} -32Q${n(x + s * 4 + 9)} -16 ${n(x + 9)} 4Z`; ops.push({ d: e, f: wide(1), s: INK, w: 7 }, { d: e, f: wide(1) }, { d: `M${n(x - 4)} 0Q${n(x + s * 3 - 2)} -20 ${n(x + s * 7)} -24Q${n(x + 5)} -10 ${n(x + 4)} 0Z`, f: '#ff9ec4' }); }
    ops.push({ d: body, s: INK, w: 2 * R + 7 }, { d: hull, f: INK, s: INK, w: 7 }, { d: body, s: wide(2), w: 2 * R }, { d: edge, f: wide(2) });
    const N = 7, sz = Math.ceil(tufts.length / N); for (let b = 0; b < N; b++) { const t = tufts.slice(b * sz, b * sz + sz); [1, 2, 1, 0].forEach((tone, k) => ops.push({ d: t.filter((_, i) => i % 9 === k || (tone === 1 && i % 9 > 3 && i % 2 === k / 2)).join(''), f: wide(tone) })); }
    if (o.first) ops.push(...eye(W / 2 - 11, -3, 11, .15, .12), ...eye(W / 2 + 11, -5, 13, .15, .12));
    return ops;
  }
  FurText.add('loskut', { f: loskut, gap: 17, pad: 48, room: 26, tilt: 5, whole: true });
  FurText.add('kosmach', { f: kosmach, gap: 16, pad: 60, room: 74, tilt: 3, whole: true });
}
