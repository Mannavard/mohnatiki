// Ужасий: один рисунок на город и на катсцену. Морда складывается из чисел, поэтому злость перетекает в хохот без отдельных картинок.
// Начало координат между ног, вверх минус. Рост около 430. На Flutter это CustomPainter: те же Path и Paint.
const BeastArt = (() => {
  const TAU = Math.PI * 2, C = { hi: '#a8f5dd', mid: '#25bfa6', low: '#0a6b74', belly: '#d9fff0', horn: '#ffb13d', brow: '#0b4f5c' };
  const P = d => new Path2D(d), BODY = P(FLUFF(0, -150, 158, 138, 30, 1.09)), HEAD = P(FLUFF(0, -272, 146, 134, 28, 1.1)), BELLY = P(FLUFF(0, -112, 92, 78, 22, 1.07)), MITT = P(FLUFF(0, 0, 32, 30, 11, 1.17)), FOOT = P('M-52 0Q-58 -40 -12 -42Q44 -42 52 -12Q54 0 40 0Z'), BROW = P('M-64 10Q-60 -20 -34 -18Q-20 -34 2 -22Q24 -32 38 -16Q62 -16 64 8Q50 18 34 12Q16 22 0 13Q-20 22 -34 12Q-52 20 -64 10Z');
  const TUFT = P('M-34 -392Q-62 -436 -30 -446Q-34 -420 -14 -402Q-24 -462 8 -470Q-6 -436 12 -404Q24 -444 50 -440Q30 -420 34 -390Z'), HORN = P('M-26 14Q-36 -26 -8 -62Q-2 -30 26 -6Q10 18 -26 14Z');
  // Настроения. brow: наклон бровей (плюс злой), lift: брови вверх, lid: веко режет глаз, eye: открытость (0 значит дуга ^), pup: зрачок,
  // open: пасть, wide: её ширина, curve: углы вверх плюс, teeth: сколько зубов видно, wave: дрожь губ, puff: щёки, blush, tear, tongue
  const M = (brow, lift, lid, eye, pup, open, wide, curve, teeth, wave, puff, blush, tear, tongue) => ({ brow, lift, lid, eye, pup, open, wide, curve, teeth, wave, puff, blush, tear, tongue });
  const MOOD = {
    evil:   M(1, 0, .42, 1, .55, 26, 84, -34, 1, 0, 0, 0, 0, 0),
    roar:   M(1.15, -4, .3, 1, .42, 112, 98, -8, 1, 0, 0, 0, 0, .7),
    what:   M(.15, 26, 0, 1.14, .4, 24, 30, 0, .3, 0, 0, .1, 0, 0),
    hold:   M(-.35, 14, .05, 1.05, .5, 6, 74, -16, 0, 1, 1, .7, 0, 0),
    giggle: M(-.45, 20, .1, .62, .62, 34, 78, 30, 1, .25, .5, .9, .3, .2),
    laugh:  M(-.6, 30, 0, 0, .6, 108, 104, 44, .8, 0, .25, 1, 1, 1),
    pant:   M(-.6, 10, .35, .8, .7, 48, 60, 18, .4, 0, 0, .9, .7, 1),
    smile:  M(-.5, 18, 0, 1.05, .86, 30, 88, 42, .9, 0, .2, .9, 0, .3),
    sneeze: M(-.3, 24, 0, 0, .5, 58, 52, 0, .4, 0, .4, .2, 0, 0),
    sly:    M(.35, 8, .4, 1, .6, 16, 82, 26, 1, 0, 0, .3, 0, 0),
  };
  const lerp = (a, b, t) => a + (b - a) * t, mix = (a, b, t) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], t); return o; };

  function face(g, f, o) {
    const t = o.t || 0, [lx, ly] = o.look || [0, 0]; g.lineJoin = g.lineCap = 'round';
    // щёки
    if (f.puff > .55) for (const s of [-1, 1]) { g.fillStyle = C.mid; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.ellipse(s * 98, -232, 38 * f.puff + 6, 32 * f.puff + 4, 0, 0, TAU); g.stroke(); g.fill(); }
    if (f.blush > .02) { g.globalAlpha = f.blush * .9; g.fillStyle = '#ff7fb0'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 104, -240, 27, 17, 0, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    // глаза
    for (const s of [-1, 1]) {
      const x = s * 54, y = -304, r = 43; if (f.eye < .3) { g.strokeStyle = INK; g.lineWidth = 13; g.beginPath(); g.moveTo(x - 36, y + 14); g.quadraticCurveTo(x, y - 46 + f.eye * 60, x + 36, y + 14); g.stroke(); }
      else {
        const h = r * Math.min(1.14, f.eye); g.save(); g.beginPath(); g.ellipse(x, y, r, h, 0, 0, TAU); g.fillStyle = '#fffdf0'; g.fill(); g.save(); g.clip();
        const pr = 27 * f.pup + 4, px = x - s * 7 + lx * 13, py = y + 5 + ly * 11; g.fillStyle = '#24102e'; g.beginPath(); g.arc(px, py, pr, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(px - pr * .3, py - pr * .35, pr * .3, 0, TAU); g.fill();
        if (f.lid > .01) { const cut = y - h + h * 2 * f.lid; g.fillStyle = C.low; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 60, y - 70); g.lineTo(x + 60, y - 70); g.lineTo(x + 60, cut - s * f.brow * 20); g.lineTo(x - 60, cut + s * f.brow * 20); g.closePath(); g.fill(); g.stroke(); }
        g.restore(); g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.ellipse(x, y, r, h, 0, 0, TAU); g.stroke(); g.restore();
      }
      g.save(); g.translate(x + s * 2, y - 48 - f.lift + Math.max(0, f.brow) * 20); g.rotate(s * -f.brow * .42); g.scale(s, 1); g.fillStyle = C.brow; g.strokeStyle = INK; g.lineWidth = 5; g.stroke(BROW); g.fill(BROW); g.restore();
    }
    // нос
    g.fillStyle = '#ff7f9f'; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.ellipse(0, -262, 21, 14, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#ffd0dc'; g.beginPath(); g.ellipse(-6, -267, 6, 3.4, 0, 0, TAU); g.fill();
    // пасть: верхняя и нижняя губа гнутся отдельно
    const w = f.wide, top = -236, yc = top + 6 - f.curve * .5, wob = f.wave ? Math.sin(t * 34) * 5 * f.wave : 0, mid = top + f.curve * .55, low = mid + f.open * 1.55 + 4, line = () => { g.beginPath(); g.moveTo(-w, yc); if (f.wave > .5) { g.bezierCurveTo(-w * .6, mid - 16 + wob, -w * .3, mid + 26 - wob, 0, mid + 4); g.bezierCurveTo(w * .3, mid - 18 + wob, w * .6, mid + 24 - wob, w, yc); } else g.bezierCurveTo(-w * .5, mid + wob, w * .5, mid - wob, w, yc); g.bezierCurveTo(w * .72, low, -w * .72, low, -w, yc); g.closePath(); };
    g.save(); line(); g.fillStyle = '#4c0f2e'; g.fill(); g.clip(); if (f.tongue > .02) { g.fillStyle = '#ff6f91'; g.beginPath(); g.ellipse(4, mid + f.open * 1.18, w * .56, f.open * .5 * f.tongue, 0, 0, TAU); g.fill(); g.strokeStyle = '#d1446c'; g.lineWidth = 5; g.beginPath(); g.moveTo(4, mid + f.open * .8); g.lineTo(4, mid + f.open * 1.2); g.stroke(); }
    if (f.teeth > .02) { g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 4; const n = 5, tw = w * 2 / n, th = Math.min(26, 10 + f.open * .3) * f.teeth; for (let i = 0; i < n; i++) { const x = -w + i * tw, u = (i + .5) / n * 2 - 1, y = lerp(mid, yc, u * u) - 12; g.beginPath(); g.roundRect(x + 2, y, tw - 4, th + 12, 7); g.fill(); g.stroke(); } for (const s of [-1, 1]) { const x = s * w * .5, y = mid + f.open * 1.0 + 6; g.beginPath(); g.moveTo(x - 13, y + 24); g.lineTo(x, y - 14 * f.teeth); g.lineTo(x + 13, y + 24); g.closePath(); if (f.curve < 10) { g.fill(); g.stroke(); } } }
    g.restore(); line(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
    // слёзы от смеха
    if (f.tear > .05) { g.fillStyle = '#7fd4ff'; g.strokeStyle = INK; g.lineWidth = 3.5; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const q = o.still ? .3 + i * .3 : (t * 1.5 + i * .5 + (s > 0 ? .2 : 0)) % 1, x = s * (100 + q * 46), y = -300 + q * q * 110 - q * 20, r = 11 * f.tear * Math.sin(Math.PI * Math.min(1, q + .15)); if (r < 1) continue; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); } }
  }
  function arm(g, s, [hx, hy]) { // hx, hy: где ладонь. Плечо у края туловища
    const x = s * 128, y = -206, ex = (x + hx) / 2 + s * 34, ey = (y + hy) / 2 + 14, line = (c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(ex, ey, hx, hy); g.stroke(); }; line(INK, 58); line('#1fa996', 47); g.save(); g.translate(hx, hy); g.fillStyle = '#2cc9af'; g.strokeStyle = INK; g.lineWidth = 9; g.stroke(MITT); g.fill(MITT); g.fillStyle = '#ffe9c2'; g.lineWidth = 3.5; for (const a of [-.7, 0, .7]) { g.beginPath(); g.ellipse(Math.sin(a) * 26, 24 * Math.cos(a), 7, 9, -a, 0, TAU); g.fill(); g.stroke(); } g.restore();
  }
  // Поза. f: лицо, t: секунды, arms: [[x, y], [x, y]] левая и правая на экране, front: руки поверх морды, step: фаза шага, walk: идёт, sq: сплющивание, lean: наклон, sit: сидит, sock: что в правой руке (картинка)
  function draw(g, o) {
    const f = o.f, sq = o.sq || 1, step = o.walk ? Math.sin(o.step) : 0, arms = o.arms || [[-176, -96], [176, -96]], sit = o.sit || 0; g.save(); g.lineJoin = g.lineCap = 'round'; g.rotate((o.lean || 0) + step * .035); g.scale(2 - sq, sq);
    // ступни: правая в носке, левый носок потерян ещё в том веке
    [[-70, Math.max(0, step)], [70, Math.max(0, -step)]].forEach(([x, up], i) => { g.save(); g.translate(x * (1 + sit * .5), -up * 24 + sit * 4); g.scale(i ? 1 : -1, 1 + sit * .25); g.strokeStyle = INK; g.lineWidth = 11; g.stroke(FOOT); g.fillStyle = i ? '#fff1d2' : '#1fa996'; g.fill(FOOT); if (i) { g.save(); g.clip(FOOT); g.fillStyle = '#ff5a5f'; for (const q of [-40, -8, 24]) g.fillRect(q, -50, 14, 60); g.restore(); } else { g.fillStyle = '#ffe9c2'; g.lineWidth = 3.5; for (const q of [14, 30, 44]) { g.beginPath(); g.ellipse(q, -7, 7, 7, 0, 0, TAU); g.fill(); g.stroke(); } } g.restore(); });
    g.translate(0, -8 + sit * 26); if (!o.front) arm(g, -1, arms[0]);
    for (const s of [-1, 1]) { g.save(); g.translate(s * 98, -378); g.scale(s, 1); g.rotate(s < 0 ? .5 : .28); g.fillStyle = C.horn; g.strokeStyle = INK; g.lineWidth = 10; g.stroke(HORN); g.fill(HORN); g.strokeStyle = '#d9701a'; g.lineWidth = 5; g.beginPath(); g.moveTo(-18, -14); g.lineTo(8, -10); g.moveTo(-12, -32); g.lineTo(2, -30); g.stroke(); g.restore(); }
    g.strokeStyle = INK; g.lineWidth = 12; g.stroke(TUFT); g.stroke(BODY); g.stroke(HEAD); const c = g.createRadialGradient(-50, -330, 20, 0, -210, 300); c.addColorStop(0, C.hi); c.addColorStop(.42, C.mid); c.addColorStop(1, C.low); g.fillStyle = c; g.fill(TUFT); g.fill(BODY); g.fill(HEAD); g.fillStyle = C.belly; g.globalAlpha = .82; g.fill(BELLY); g.globalAlpha = 1;
    g.strokeStyle = '#0a6b7466'; g.lineWidth = 5; g.beginPath(); for (const [x, y] of [[-120, -150], [-110, -110], [118, -140], [104, -96], [-122, -250], [126, -290], [-20, -386], [22, -384], [-14, -104], [16, -92], [-2, -128]]) { g.moveTo(x - 8, y - 10); g.quadraticCurveTo(x - 2, y, x, y + 4); g.quadraticCurveTo(x + 3, y - 4, x + 9, y - 9); } g.stroke();
    face(g, f, o); if (o.front) arm(g, -1, arms[0]); arm(g, 1, arms[1]); if (o.sock) g.drawImage(o.sock, arms[1][0] - 46, arms[1][1] - 10, 92, 72); g.restore();
  }
  return { MOOD, mix, lerp, draw };
})();
