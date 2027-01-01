// Ужасий, его лавочка с бельём и лагерь ополчения на карте города. Рисует внутри view.js, поведение в beast.js.
const BeastView = (() => {
  const { LAIR, BENCH, LINE, PILLOWS } = MONSTER, TAU = Math.PI * 2, soft = window.matchMedia('(prefers-reduced-motion:reduce)'), MINI = {};
  function mini(k) { // ополченец одной картинкой
    if (MINI[k]) return MINI[k]; const c = MINI[k] = document.createElement('canvas'), q = 1.5, [a, e, y, f] = k; c.width = 72 * q; c.height = 96 * q; const g = c.getContext('2d'); g.scale(q, q); for (const s of [0, 1]) g.drawImage(TownView.PIC['f' + a + f + s], s ? 28 : 4, 73, 30, 22); g.drawImage(TownView.PIC['m' + a + e + y], 0, 3, 72, 92); return c;
  }
  // Что нарисовать: список [y, 8, рисовалка] для общей сортировки. seen: попадает ли в кадр
  function collect(v, all, seen) {
    const b = v.life.beast, g = v.g; if (!b || b.st === 'none') return; const t = soft.matches ? 0 : v.time;
    if (b.st === 'here') {
      if (seen(BENCH.x, BENCH.y + 10, 90, 90)) all.push([BENCH.y - 12, 8, () => { const q = b.act === 'bench' ? .72 : 1; v.pic('bench', BENCH.x - 78, BENCH.y - 74 * q, 156, 74 * q); }]);
      if (seen(LINE.x, LINE.y + 10, 120, 130)) all.push([LINE.y, 8, () => { g.save(); g.translate(LINE.x, LINE.y); g.transform(1, 0, b.gust ? Math.sin(t * 22) * .1 * b.gust + b.gust * .16 : Math.sin(t * 1.4) * .012, 1, 0, 0); v.pic('line', -92, -104, 184, 104); g.restore(); }]);
      PILLOWS.forEach(([x, y], i) => { if (!seen(x, y + 10, 60, 60)) return; const who = v.life.list.find(a => a.st === 'train' && a.pillow === i), j = who && t ? Math.sin(t * 17 + i) * .07 : 0; all.push([y, 8, () => pillow(g, x, y, j, !!who, t)]); });
      for (const q of b.troop) if (!(q.wait > 0) && seen(q.x, q.y + 8, 40, 90)) all.push([q.y, 8, () => { const jog = q.go ? Math.abs(Math.sin(v.time * 13 + q.seed * 9)) * 8 : t ? Math.max(0, Math.sin(t * 2.6 + q.i * .9) - .72) * 34 : 0, k = .66; g.drawImage(mini(q.k), q.x - 36 * k, q.y - 92 * k - jog, 72 * k, 96 * k); }]);
    }
    if (seen(b.x, b.y + 30, 230 * b.k, 520 * b.k)) all.push([b.y, 8, () => body(v, b, t)]);
  }
  function pillow(g, x, y, j, busy, t) {
    g.save(); g.translate(x, y); g.fillStyle = '#33253f38'; g.beginPath(); g.ellipse(0, 0, 38, 12, 0, 0, TAU); g.fill(); g.rotate(j); g.scale(1 + j, 1 - j); g.fillStyle = '#ffd0e4'; g.strokeStyle = INK; g.lineWidth = 4; g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(-34, -44); g.quadraticCurveTo(0, -36, 34, -44); g.quadraticCurveTo(28, -22, 34, 2); g.quadraticCurveTo(0, -5, -34, 2); g.quadraticCurveTo(-28, -22, -34, -44); g.fill(); g.stroke();
    g.lineWidth = 3.4; g.beginPath(); if (busy) { g.moveTo(-15, -22); g.quadraticCurveTo(-10, -30, -5, -22); g.moveTo(5, -22); g.quadraticCurveTo(10, -30, 15, -22); g.stroke(); g.fillStyle = '#5b1233'; g.beginPath(); g.moveTo(-10, -16); g.quadraticCurveTo(0, 2, 10, -16); g.closePath(); g.fill(); g.stroke(); } else { g.moveTo(-15, -24); g.lineTo(-6, -24); g.moveTo(6, -24); g.lineTo(15, -24); g.moveTo(-6, -12); g.lineTo(6, -12); g.stroke(); } g.restore();
    if (busy && t) for (let i = 0; i < 3; i++) { const q = (t * .7 + i / 3) % 1; g.globalAlpha = 1 - q; g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.ellipse(x + Math.sin(i * 5 + q * 4) * 26, y - 44 - q * 46, 7, 3.4, q * 5 + i, 0, TAU); g.fill(); g.stroke(); } g.globalAlpha = 1;
  }
  function body(v, b, t) {
    const g = v.g, A = BeastArt, laugh = b.giggle > 0, name = laugh ? (b.st === 'friend' ? 'laugh' : b.giggle > .6 ? 'giggle' : 'evil') : b.mood, to = A.MOOD[name], f = b.face = b.face ? A.mix(b.face, to, soft.matches ? 1 : .16) : { ...to }; // морда догоняет настроение
    const blink = !laugh && t && t % 4.3 < .13 ? { ...f, eye: .05 } : f, swing = t ? Math.sin(t * 2) * 5 : 0; let arms = [[-176, -96 + swing], [176, -96 - swing]];
    if (b.act === 'work') arms = [[-150, -345 + swing * 2], [150, -345 - swing * 2]]; else if (laugh) arms = [[-118, -110 + (t ? Math.sin(t * 20) * 14 : 0)], [118, -110 - (t ? Math.sin(t * 20) * 14 : 0)]]; else if (b.sock) arms[1] = [188, -300 + swing * 2]; else if (b.moving) arms = [[-176, -96 + Math.sin(b.step1) * 30], [176, -96 - Math.sin(b.step1) * 30]];
    g.fillStyle = '#33253f3d'; g.beginPath(); g.ellipse(b.x + 8, b.y + 2, 178 * b.k, 40 * b.k, 0, 0, TAU); g.fill(); g.save(); g.translate(b.x, b.y - (b.act === 'bench' ? 34 : 0)); g.scale(b.k, b.k);
    A.draw(g, { f: blink, t: v.time, look: b.st === 'here' ? [b.dir * .7, .7] : [b.dir * .5, .4], arms, walk: b.moving && !soft.matches, step: b.step1, sit: b.act === 'bench' ? 1 : 0, sq: 1 + (t ? Math.sin(t * (laugh ? 16 : 1.8)) * (laugh ? .03 : .012) : 0), lean: laugh && t ? Math.sin(t * 13) * .05 : 0, sock: b.sock ? TownView.PIC.sock : null, still: !t }); g.restore();
    while (b.fx.length) if (b.fx.shift() === 'sneeze' && t) for (let i = 0; i < 16; i++) v.bits.push({ x: b.x + 60 + Math.random() * 30, y: b.y - 220 + Math.random() * 30, vx: 90 + Math.random() * 190, vy: (Math.random() - .4) * 90, t: .7 + Math.random() * .5, c: '#fffaf0', r: 6 + Math.random() * 9, a: 0, w: 0, puff: true });
  }
  const hit = (v, x, y, near) => { const b = v.life.beast; return b && b.st !== 'none' && Math.abs(x - b.x) < Math.max(near, 150 * b.k) && y < b.y + 8 && y > b.y - 410 * b.k; };
  const camp = (v, x, y) => v.life.beast?.st === 'here' && (y > MONSTER.CAMP.y - 60 && y < MONSTER.CAMP.y + 190 && x > MONSTER.CAMP.x - 40 && x < 2370 || PILLOWS.some(p => Math.abs(x - p[0]) < 48 && Math.abs(y - p[1] + 20) < 34));
  return { collect, hit, camp, LAIR };
})();
