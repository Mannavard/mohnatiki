// Новая земля: кто глядит из тумана, табличка «что нужно» и само открытие. Туман рисует fog-view.js, какие земли открыты, решает rules.js, ступени isles.js.
// view.isles: ступени от Isles.look. view.sign: чего не хватает следующей земле, { heat: до какого самовара греть } или { homes: сколько домов }. view.shift: идёт открытие, { t, id, from, to, cam, swap, done }. Пока его нет, всё стоит на месте.
const IslesView = (() => {
  const { LANDS, FIRE, HEARTH, BRIDGES, NODES } = TOWN, TAU = Math.PI * 2, calm = window.matchMedia('(prefers-reduced-motion:reduce)'), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), at = (t, a, b) => clamp((t - a) / (b - a)), ease = q => q * q * (3 - 2 * q), land = id => LANDS.find(l => l.id === id);
  // Секунды открытия: от самовара бежит тёплая волна, камера летит следом, туман расступается, звучит имя земли, камера возвращается
  const T = { wave: [0, 2.2], ride: .35, swap: 1.45, name: 2.1, back: 5.2, end: 6.3 };

  // ---- глаза в тумане ----
  const EYES = [[-.42, -.02, 15], [.12, .34, 12], [.52, .06, 17]];
  // Смотрят на костёр, моргают по очереди. Тронули: все на палец
  function pair(v, x, y, r, i, t, poke) {
    const g = v.g, shut = t && !poke && (t * .8 + i * 1.7) % 5.2 < .16, R = r * (poke ? 1.3 : 1), d = poke ? [0, 0] : [Math.sign(FIRE.x - x) * .36, clamp((FIRE.y - y) / 300, -.4, .4)];
    for (const e of [-1, 1]) { const X = x + e * R * 1.15; g.lineWidth = 4; g.strokeStyle = INK; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(X, y, R, shut ? 2 : R * 1.1, 0, 0, TAU); g.fill(); g.stroke(); if (!shut) { g.fillStyle = INK; g.beginPath(); g.arc(X + d[0] * R, y + d[1] * R, R * .5, 0, TAU); g.fill(); } }
  }
  // У кромки тумана, на дороге к следующей земле: глаза и табличка. Их видно от костра, искать не надо
  const way = l => { const p = NODES[(BRIDGES[l.id] || [])[0]] || [l.x, l.y]; return Math.atan2(p[1] - 60 - FIRE.y, p[0] - FIRE.x); };
  const post = v => { const l = v.isles.next, f = v.fog; if (!l || !f || !FogView.on(v)) return null; if (f.postFor !== l.id || f.postKey !== f.key) { const a = way(l); f.post = FogView.edge(v, a); f.post[0] += Math.cos(a) * 46; f.post[1] += Math.sin(a) * 30; f.postFor = l.id; f.postKey = f.key; } return f.post; };
  let pot = null; const samovar = () => pot ||= Object.assign(new Image(), { src: svgURL(SAMOVAR) });
  function sign(v, x, y) { // что нужно: самовар с числом или домики
    const q = v.sign, g = v.g; if (!q || !q.heat && !q.homes) return; const k = Math.max(1, .7 / v.cam.z), hop = calm.matches ? 0 : Math.max(0, 1 - (v.time - (v.nudge ?? -9)) / .6); g.save(); g.translate(x, y - Math.sin(hop * Math.PI) * 18); g.scale(k, k); g.lineJoin = g.lineCap = 'round';
    g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 30); g.lineTo(0, 74); g.stroke(); g.strokeStyle = '#b9824d'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.roundRect(-62, -36, 124, 72, 16); g.fill(); g.stroke();
    const im = q.heat ? samovar() : v.housePic('box'), w = im.naturalWidth || im.width, h = im.naturalHeight || im.height; if (w) { const s = Math.min(56 / w, 58 / h); g.drawImage(im, -28 - w * s / 2, -h * s / 2, w * s, h * s); } g.fillStyle = INK; g.font = '900 38px Bitter,Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q.heat || '+' + q.homes, 29, 3); g.restore();
  }
  // Поверх тумана. Волна тепла идёт и когда земля ещё не показалась
  function draw(v) {
    const g = v.g, t = calm.matches ? 0 : v.time, s = v.shift, l = v.isles.next, p = !s && post(v), poke = v.time - (v.nudge ?? -9) < 1.6;
    if (s && !calm.matches) { const q = at(s.t, ...T.wave); if (q > 0 && q < 1) { const o = HEARTH.samovar, r = 90 + ease(q) * 1500; g.globalAlpha = (1 - q) * .75; const c = g.createRadialGradient(o.x, o.y - 50, r * .55, o.x, o.y - 50, r); c.addColorStop(0, '#ffd76a00'); c.addColorStop(.8, '#ffc95acc'); c.addColorStop(1, '#fff3c000'); g.fillStyle = c; g.beginPath(); g.arc(o.x, o.y - 50, r, 0, TAU); g.fill(); g.globalAlpha = 1; } }
    if (!p || !l) return; EYES.forEach(([a, b, r], i) => { const x = l.x + a * l.rx, y = l.y + b * l.ry; if (FogView.hides(v, x, y)) pair(v, x, y, r, i, t, poke); }); pair(v, p[0] - 78, p[1] - 44, 13, 1, t, poke); pair(v, p[0] + 84, p[1] - 16, 10, 3, t, poke); sign(v, ...p);
  }

  // ---- ход открытия ----
  const end = v => { const s = v.shift; v.shift = null; s.done?.(); };
  // from, to: ступени до и после. cam: вести камеру. swap(): отдать карте новые ступени, done(): всё
  function open(v, o) { v.shift = { t: 0, swapped: false, home: [v.cam.x, v.cam.y, v.cam.z], ...o }; if (calm.matches) { v.shift.swapped = true; o.swap(); if (o.cam) look(v, land(o.id)); v.shout(land(o.id).name.toUpperCase(), land(o.id).x, land(o.id).y - 60); end(v); } }
  const look = (v, l, sec = 1.1) => v.fly(l.x, l.y - 10, Math.min(v.cam.z, Math.max(.5, v.w / 820)), sec);
  function step(v, dt) {
    const s = v.shift; if (!s) return; const a = s.t, b = s.t += dt, hit = t => a < t && b >= t, l = land(s.id);
    if (hit(T.ride) && s.cam) look(v, l); if (hit(T.swap)) { s.swapped = true; s.swap(); for (let i = 0; i < 46; i++) { const q = i / 46 * TAU, u = 130 + i % 5 * 46; v.bits.push({ x: l.x + Math.cos(q) * l.rx * .55, y: l.y + Math.sin(q) * l.ry * .55, vx: Math.cos(q) * u * 1.5, vy: Math.sin(q) * u, t: 1.1 + i % 4 * .18, c: i % 2 ? '#f4f7ff' : '#d3dcf7', r: 20 + i % 5 * 7, a: 0, w: 0, puff: true }); } }
    if (hit(T.name)) v.shout(l.name.toUpperCase(), l.x, l.y - 70); if (hit(T.back) && s.cam) v.fly(FIRE.x + 60, FIRE.y - 50, clamp(s.home[2], .5, 1.1), 1); if (b > T.end) end(v);
  }
  const nudge = v => { v.nudge = v.time; }; // тронули туман: глаза на палец, табличка подпрыгнула
  // Палец в тумане: у таблички или над следующей землёй спрашивает о ней, в остальном месте просто облако
  function hit(v, x, y) { if (v.shift || !FogView.on(v)) return null; const l = v.isles.next, p = post(v); if (p && l && (Math.hypot(x - p[0], y - p[1] - 10) < Math.max(84, 40 / v.cam.z) || FogView.hides(v, x, y) && Math.hypot((x - l.x) / l.rx, (y - l.y) / l.ry) < 1)) return ['land', l]; return FogView.hides(v, x, y) ? ['cloud', { x, y }] : null; }
  function sneeze(v, { x, y }) { if (!calm.matches) for (let i = 0; i < 18; i++) v.bits.push({ x, y, vx: 110 + Math.random() * 220, vy: (Math.random() - .5) * 130, t: .7 + Math.random() * .6, c: '#eef3ff', r: 8 + Math.random() * 10, a: 0, w: 0, puff: true }); }
  return { T, draw, open, step, nudge, hit, sneeze, post };
})();
