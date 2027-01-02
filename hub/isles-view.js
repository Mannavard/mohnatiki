// Тайна островов на карте: пыль с глазами над следующим, облако за ним и открытие со сдвигом на ступень. Рисует внутри view.js, что видно, решает isles.js.
// view.isles: ступени от Isles.look. view.shift: идёт открытие, { t, id, from, to, cam, swap, part, done }. Пока его нет, всё стоит на месте.
const IslesView = (() => {
  const { LANDS, FIRE } = TOWN, TAU = Math.PI * 2, calm = window.matchMedia('(prefers-reduced-motion:reduce)'), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), at = (t, a, b) => clamp((t - a) / (b - a)), ease = q => q * q * (3 - 2 * q), land = id => LANDS.find(l => l.id === id);
  // Секунды открытия: остров отряхнулся, земля под пылью сменилась, облако следующего разошлось, новое приплыло
  const T = { rattle: [.9, 2.3], swap: 1.6, fly: 2.9, part: [3.6, 5.1], on: 5.3, come: [5.5, 7.3], back: 7.5, end: 8.5 };

  // ---- облако: комки закрывают весь остров целиком, ни одного просвета. Размеры в долях острова ----
  const PUFF = [[0, -.05, .62, .7], ...Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU + .3; return [Math.cos(a) * .52, Math.sin(a) * .5, .46, .5]; }), ...Array.from({ length: 11 }, (_, i) => { const a = i / 11 * TAU; return [Math.cos(a) * .84, Math.sin(a) * .84, .3 + .05 * Math.sin(i * 4.1), .36 + .04 * Math.sin(i * 2.7)]; })];
  const SHAPE = PUFF.map((p, i) => new Path2D(FLUFF(0, 0, p[2] * 100, p[3] * 100, i % 2 ? 9 : 11, 1.1)));
  // Силуэт один на все облака: бугор с чем-то наверху. По нему не узнать ни остров, ни то, что острова там нет
  const LUMP = new Path2D('M-62 34Q-74 2 -44 -8Q-40 -40 -18 -34Q-10 -58 6 -38Q18 -50 24 -30Q50 -30 48 -4Q74 6 62 34Q0 52 -62 34Z');
  let fog = null; const lump = () => { if (fog) return fog; const c = fog = document.createElement('canvas'); c.width = 340; c.height = 260; const g = c.getContext('2d'); g.translate(170, 138); g.fillStyle = '#7a3a86'; g.globalAlpha = .018; for (let i = 0; i < 24; i++) { g.save(); g.scale(2.35 - i * .045, 2.35 - i * .045); g.fill(LUMP); g.restore(); } return c; }; // мягкие края: много прозрачных слоёв, один раз в холст
  // part: 0 целое, 1 разошлось. squeeze: ёжится. dx, dy: плывёт
  function cloud(v, l, { part = 0, dx = 0, dy = 0, squeeze = 0 } = {}) {
    const g = v.g, t = calm.matches ? 0 : v.time, [dark, lite] = v.skin.cloud, H = l.ry + 30, cy = l.y + 20, k = 1 - squeeze * .16, shake = squeeze && t ? Math.sin(t * 46) * 7 * squeeze : 0;
    const spot = (p, i) => { const q = ease(at(part, i % 5 * .08, .68 + i % 5 * .08)), far = 1 + q * .75; return [l.x + dx + shake + p[0] * l.rx * 1.06 * k * far + Math.sin(t * .45 + i * 1.9) * 5, cy + dy + p[1] * H * 1.06 * k * far + Math.cos(t * .5 + i * 1.3) * 4 - q * 40, (1 - q) * l.rx / 100 * k, (1 - q) * H / 100 * k]; };
    const all = PUFF.map(spot), each = (f, ox = 0, oy = 0, s = 1) => all.forEach(([x, y, a, b], i) => { if (a < .03) return; g.save(); g.translate(x + ox * a, y + oy * b); g.scale(a * s, b * s); f(i); g.restore(); });
    g.save(); g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = INK; each(i => { g.lineWidth = 3.6; g.stroke(SHAPE[i]); }); // контур общий: сначала все обводки, потом заливка поверх
    g.fillStyle = dark; each(i => g.fill(SHAPE[i])); g.fillStyle = lite; each(i => g.fill(SHAPE[i]), -3, -12, .84);
    if (part < .5) { g.save(); g.translate(l.x + dx + shake, cy + dy + 6); g.globalAlpha = 1 - part * 2; const q = l.rx * k * 1.5, b = H * k * 1.5; g.drawImage(lump(), -q / 2 * 1.15, -b / 2 * 1.15, q * 1.15, b * 1.15); g.restore(); // неясный силуэт
      g.fillStyle = lite; g.strokeStyle = dark; g.lineWidth = 5; for (const i of [1, 2, 3]) { const [x, y, a, b] = all[i]; if (a < .03) continue; g.save(); g.translate(x, y + b * 34); g.scale(a * .7, b * .46); g.globalAlpha = .85 * (1 - part * 2); g.fill(SHAPE[i]); g.restore(); } } // передние клочья наползают на него
    g.restore();
  }

  // ---- следующий остров: пыль, а из неё глядят ----
  const DUST = [[-.55, -.3], [.1, -.55], [.6, -.2], [-.2, 0], [.35, .2], [-.6, .3], [-.05, .5], [.62, .42]], EYES = [[-.5, -.02, 15], [.1, .34, 12], [.56, .1, 17]];
  function veil(v, l) {
    const g = v.g, f = v.fade[l.id], t = calm.matches ? 0 : v.time, s = v.shift, q = s?.id === l.id ? Math.sin(at(s.t, ...T.rattle) * Math.PI) : 0, jolt = t && q ? Math.sin(t * 40) * 10 * q : 0; if (f <= 0) return;
    g.globalAlpha = f; DUST.forEach(([a, b], i) => { const w = l.rx * .86, h = w * 150 / 260, out = (1 - f) * 190 + q * 24; v.pic('dust2', l.x + a * l.rx - w / 2 + Math.sin(t * .5 + i) * 9 + a * out + jolt * (i % 2 ? 1 : -1), l.y + b * l.ry * .8 - h * .55 + Math.cos(t * .6 + i * 2) * 5 - out * .5, w, h); });
    const next = v.isles.next?.id === l.id; if (next || s?.id === l.id) eyes(v, l, t, q > .05); g.globalAlpha = 1; if (next) sign(v, l, s ? s.id === l.id ? 1 - ease(at(s.t, .5, .9)) : ease(at(s.t, T.part[1] - .5, T.part[1])) : 1);
  }
  // Смотрят на костёр, моргают по очереди. Тронули остров: все на палец
  function eyes(v, l, t, wide) {
    const g = v.g, poke = v.time - (v.nudge?.[l.id] ?? -9) < 1.6; EYES.forEach(([a, b, r], i) => { const x = l.x + a * l.rx, y = l.y + b * l.ry, shut = t && !poke && !wide && (t * .8 + i * 1.7) % 5.2 < .16, R = r * (poke || wide ? 1.3 : 1), d = poke ? [0, 0] : [Math.sign(FIRE.x - x) * .36, clamp((FIRE.y - y) / 300, -.4, .4)];
      for (const e of [-1, 1]) { const X = x + e * R * 1.15; g.lineWidth = 4; g.strokeStyle = INK; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(X, y, R, shut ? 2 : R * 1.1, 0, 0, TAU); g.fill(); g.stroke(); if (!shut) { g.fillStyle = INK; g.beginPath(); g.arc(X + d[0] * R, y + d[1] * R, R * .5, 0, TAU); g.fill(); } } });
  }
  // Что нужно, чтобы остров открылся: по домику на каждый недостающий дом. Стоит: цветной с галочкой. Ждёт в одеяле: в одеяле. Нет ещё: тень
  let ghost = null; const shade = src => { if (ghost) return ghost; const c = ghost = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .74; g.fillStyle = '#e2d9ec'; g.fillRect(0, 0, c.width, c.height); return c; };
  function sign(v, l, pop) {
    const need = v.isles.need, g = v.g; if (pop <= .02 || !need.length) return; const k = Math.max(1, .62 / v.cam.z) * pop, hop = calm.matches ? 0 : Math.max(0, 1 - (v.time - (v.nudge?.[l.id] ?? -9)) / .6), W = need.length * 84 + 24; g.save(); g.translate(l.x, l.y - l.ry * .52 - Math.sin(hop * Math.PI) * 20); g.scale(k, k); g.lineJoin = g.lineCap = 'round';
    g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.roundRect(-W / 2, -50, W, 98, 26); g.fill(); g.stroke();
    need.forEach((n, i) => { const x = (i - (need.length - 1) / 2) * 84, src = v.housePic('box', n), w = 70; g.drawImage(n === 'off' ? shade(src) : src, x - w / 2, -31, w, w * src.height / src.width); if (n === 'on') { for (const [c, lw] of [[INK, 15], ['#5cc85a', 8]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x + 10, 26); g.lineTo(x + 20, 36); g.lineTo(x + 36, 14); g.stroke(); } } });
    g.restore();
  }

  // ---- всё, что надо добавить в общий порядок отрисовки ----
  const away = l => l.id === 'mist' ? [-1, 0] : Math.abs(l.x - FIRE.x) > 400 ? [Math.sign(l.x - FIRE.x), 0] : [0, Math.sign(l.y - FIRE.y)];
  function collect(v, all) {
    for (const l of LANDS) if (v.fade[l.id] > 0) all.push([l.y + l.ry, 8, () => veil(v, l)]);
    const s = v.shift, q = v.isles, c = q.cloud, new1 = s && s.swapped && s.from.cloud !== c; if (new1 && s.t < T.part[1]) { const l = s.from.cloud; all.push([l.y + l.ry + 40, 8, () => cloud(v, l, { part: at(s.t, ...T.part) })]); }
    if (!c || new1 && s.t < T.come[0]) return; const e = new1 ? 1 - at(s.t, ...T.come) : 0, far = 1 - (1 - e * e * e), [ax, ay] = away(c), age = v.time - (v.nudge?.[c.id] ?? -9), sq = age < .9 && !calm.matches ? Math.sin(age / .9 * Math.PI) : 0;
    all.push([c.y - c.ry, 8, () => cloud(v, c, { dx: ax * far * (c.rx * 2.6 + 200), dy: ay * far * (c.ry * 2.6 + 200), squeeze: sq })]); // всё, что ближе к нам, проходит перед облаком
  }
  // Земля под пылью трясётся, как мокрая собака: тот же холст, вырезанный по острову и чуть сдвинутый
  const whole = (l, p = new Path2D()) => { for (const d of [0, Ground.DEEP / 2, Ground.DEEP]) p.addPath(Ground.BLOB[l.id].fur, new DOMMatrix([1, 0, 0, 1, 0, d])); return p; };
  function rattle(v) {
    const s = v.shift, l = s && land(s.id), f = s?.swapped ? v.fade[s.id] : 0; v.jig = null; const grey = () => { if (f > 0) { v.g.globalAlpha = f * f; v.g.fillStyle = '#b7aebf'; v.g.fill(whole(l)); v.g.globalAlpha = 1; } }; // серое уходит плавно, а не одним кадром
    if (!l || calm.matches || s.t < T.rattle[0] || s.t > T.rattle[1]) return grey(); const q = Math.sin(at(s.t, ...T.rattle) * Math.PI), dx = Math.sin(s.t * 38) * 7 * q, dy = Math.cos(s.t * 31) * 3 * q, g = v.g, S = v.scale, pad = 30, x = l.x - l.rx - pad, y = l.y - l.ry - pad, w = (l.rx + pad) * 2, h = (l.ry + pad) * 2 + Ground.DEEP; v.jig = { id: s.id, dx, dy };
    g.save(); g.translate(l.x + dx, l.y + dy); g.scale(1 + .025 * q, 1 + .025 * q); g.translate(-l.x, -l.y); g.clip(whole(l)); g.drawImage(v.ground, x * S, y * S, w * S, h * S, x, y, w, h); g.restore(); grey();
  }

  // ---- ход открытия ----
  const end = v => { const s = v.shift; v.shift = null; s.done?.(); };
  // from, to: ступени до и после. cam: вести камеру. swap(): отдать карте новые ступени. part(): облако расходится, done(): всё
  function open(v, o) { v.shift = { t: 0, swapped: false, back: { ...v.cam }, ...o }; if (calm.matches) { v.shift.swapped = true; o.swap(); if (o.cam) look(v, land(o.id)); return end(v); } if (o.cam) look(v, land(o.id)); }
  const look = (v, l, sec = 1) => v.fly(l.x, l.y - 10, Math.min(v.cam.z, Math.max(.55, v.w / 900)), sec);
  function step(v, dt) {
    const s = v.shift; if (!s) return; const a = s.t, b = s.t += dt, hit = t => a < t && b >= t, l = land(s.id), C = s.to.cloud, more = s.from.cloud !== C, ride = (to, sec) => { if (s.cam && to) look(v, to, sec); };
    if (b > T.rattle[0] && b < T.rattle[1] - .3 && Math.random() < dt * 34) { const q = Math.random() * TAU, u = 60 + Math.random() * 120; v.bits.push({ x: l.x + Math.cos(q) * l.rx * .8, y: l.y + Math.sin(q) * l.ry * .8, vx: Math.cos(q) * u, vy: Math.sin(q) * u * .6 - 50, t: .9 + Math.random() * .5, c: '#dcd2e6', r: 9 + Math.random() * 12, a: 0, w: 0, puff: true }); }
    if (hit(T.swap)) { s.swapped = true; s.swap(); const [p, q] = (TOWN.BRIDGES[s.id] || []).map(k => TOWN.NODES[k]); if (p) for (let i = 0; i < 12; i++) v.bits.push({ x: p[0] + (q[0] - p[0]) * i / 11, y: p[1] + (q[1] - p[1]) * i / 11 + (i % 3 - 1) * 22, vx: (i % 3 - 1) * 40, vy: -30 - i % 4 * 12, t: .9 + i % 4 * .1, c: '#fffaf0', r: 18 + i % 3 * 6, a: 0, w: 0, puff: true }); /* мостик вырос в клубах пыли */ } if (!more && b > T.swap + 2.4) return end(v); if (!more) return;
    if (hit(T.fly)) ride(s.to.next); if (hit(T.part[0])) s.part?.(); if (hit(T.on)) ride(C); if (hit(T.back)) ride(l); if (b > T.end) end(v);
  }
  // Тронули остров или облако
  const nudge = (v, id) => { (v.nudge ??= {})[id] = v.time; };
  const inside = (l, x, y) => l && Math.hypot((x - l.x) / l.rx, (y - l.y) / l.ry) < 1;
  const hit = (v, x, y) => v.shift ? null : inside(v.isles.next, x, y) ? ['land', v.isles.next] : inside(v.isles.cloud, x, y) ? ['cloud', v.isles.cloud] : null;
  // Облако говорит тем же облачком реплики, что и все
  const talk = v => v.murmur && v.isles.cloud && v.time < v.murmur.end ? [v.murmur] : [];
  function say(v, l, text) { v.murmur = { st: 'cloud', x: l.x, y: l.y - l.ry * .2, z: 0, tall: 30, end: v.time + 3.2, say: { text, t: 3 } }; }
  function sneeze(v, l) { if (!calm.matches) for (let i = 0; i < 18; i++) v.bits.push({ x: l.x + l.rx * .5, y: l.y, vx: 110 + Math.random() * 220, vy: (Math.random() - .5) * 130, t: .7 + Math.random() * .6, c: v.skin.cloud[1], r: 8 + Math.random() * 10, a: 0, w: 0, puff: true }); }
  return { T, PUFF, collect, rattle, open, step, nudge, hit, talk, say, sneeze };
})();
