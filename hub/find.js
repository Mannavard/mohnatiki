// Сцена «Корабль нашёлся»: далеко в тумане, там, где он лежит. Расписание find-plan.js, проигрыватель crash.js, город тут не виден и не меняется.
// Find.play({ view, guest: ключ выжившего, calm, mute, onMute, done }). О сохранении не знает: в конце зовёт done, признак ставит хаб. Дальше корабль везут по кускам: haul.js.
const Find = (() => {
  const C = FindPlan, A = CrashArt, { at, lerp, ease, rnd, back: pop } = C, IDS = ['kisel', 'valenok', 'glaz'], TAU = Math.PI * 2, K0 = .8, LEAN = .13, UP = 92; // K0, LEAN, UP: размер, наклон корабля и середина над землёй
  const STAND = { kisel: [-96, 100], glaz: [90, 96], guest: [180, 104], valenok: [0, 114] }, HAND = { kisel: [92, 104], glaz: [164, 100], guest: [236, 106] }; // где стоят и где берутся за верёвку
  let K, g, o, guest; const now = () => o.calm ? 0 : Crash.t, place = (x, y) => { const c = Math.cos(LEAN), s = Math.sin(LEAN); return [(x * c - y * s) * K0, -UP + (x * s + y * c) * K0]; };
  const shadow = (x, y, r) => { g.fillStyle = '#33253f3d'; g.beginPath(); g.ellipse(x, y + 1, r, r * .3, 0, 0, TAU); g.fill(); };
  // Небо и складки ковра. Кадр один на всю сцену, едет только чуть ближе
  function back(z = 1, shake = 0, dx = 0) {
    K.flat(); const s = g.createLinearGradient(0, 0, 0, K.h * .62), L = A.skin; ['#6f4fb0', '#c86fc0', '#ff9fc0', '#ffd9b0'].forEach((c, i) => s.addColorStop(i / 3, c)); g.fillStyle = s; g.fillRect(0, 0, K.w, K.h); K.shot({ x: dx, y: -70, w: 640 / z, h: 480 / z }, shake, K.h > K.w ? .6 : .54); g.lineJoin = g.lineCap = 'round';
    for (const [x, y, k] of [[-330, -520, 1.3], [260, -640, 1.1], [60, -390, .9], [420, -330, 1]]) A.cloud(g, x + K.wob(.3) * 10, y, k, '#f7a3d2', '#ffc4e2');
    const fold = (y, amp, c, seed) => { g.beginPath(); g.moveTo(-2400, 1800); g.lineTo(-2400, y); for (let i = 0; i < 16; i++) { const a = -2400 + i * 300; g.quadraticCurveTo(a + 150, y - amp * (.5 + rnd(i, seed)), a + 300, y); } g.lineTo(2400, 1800); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); };
    fold(-150, 80, '#c48ccf', 71); fold(-74, 44, L.rug[3] || L.rug[0], 72); g.fillStyle = L.rug[0]; g.fillRect(-2400, -60, 4800, 1900);
    for (let j = 0; j < 9; j++) for (let i = -7; i < 8; i++) { const x = i * 150 + j % 2 * 75, y = 20 + j * 78, r = 17 + j; for (const [q, c] of [[r, L.edge], [r * .5, L.trim]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - q * .55); g.lineTo(x + q, y); g.lineTo(x, y + q * .55); g.lineTo(x - q, y); g.fill(); } }
  }
  function zed(x, y, k, a) { g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(k, k); g.beginPath(); g.moveTo(-9, -10); g.lineTo(9, -10); g.lineTo(-9, 10); g.lineTo(9, 10); g.strokeStyle = INK; g.lineWidth = 10; g.stroke(); g.strokeStyle = '#fffaf0'; g.lineWidth = 4.5; g.stroke(); g.restore(); }
  const snore = (x, y, k = 1) => { for (let i = 0; i < 5; i++) { const q = ((o.calm ? .35 : Crash.t) * .4 + i / 5) % 1; zed(x + q * 120 * k + Math.sin(q * 8 + i) * 12, y - q * 190 * k, (.9 + q * 1.3) * k, Math.sin(q * Math.PI)); } };
  // Туман: облака закрывают корабль, потом разъезжаются в стороны. q: насколько разошёлся
  function fog(q) { for (let i = 0; i < 20; i++) { const x = -430 + i % 7 * 145 + rnd(i, 5) * 40, y = -250 + Math.floor(i / 7) * 110 + rnd(i, 6) * 30, d = x < 0 ? -1 : 1, e = ease(at(q, rnd(i, 7) * .3, .7 + rnd(i, 7) * .3)); A.cloud(g, x + d * e * 900 + K.wob(.7 + i % 3 * .2) * 8, y + e * 30, 1.5 + rnd(i, 8) * .5, '#cdbfe6', '#e6dcf7'); } }
  // Целый корабль в складках. breath: весь корпус надувается от храпа, buzz: его трясёт машина
  function ship(buzz = 0, spin = 2) {
    const b = 1 + K.wob(1.9) * .02, j = o.calm ? 0 : Math.sin(Crash.t * 62) * buzz; shadow(6, 8, 260); g.save(); g.translate(j * 5, -UP - Math.abs(j) * 4); g.rotate(LEAN + j * .012); g.scale(K0 * b, K0 * (2 - b)); A.body(g, now(), o.calm); g.translate(-286, 0); g.rotate(j * .05); A.ink.start(g); A.ink.washer(now() * spin); g.restore(); g.save(); g.scale(1.06, 1.1); A.ground(g); g.restore();
  }
  const pet = (id, p) => { shadow(p.x, p.y, 30); if (id === 'guest') return K.extra('guest', guest, { k: 1.1, ...p, dir: p.dir || 1 }); A.mon(g, World.HEROES.find(h => h.id === id), { k: 1.3, bump: o.view.bumps ? 1 : 0, bumps: o.view.bumps, ...p }); };
  const front = fn => Object.keys(STAND).sort((a, b) => STAND[a][1] - STAND[b][1]).forEach(fn);

  function sHear(u) { back(1.12); ship(); fog(0); snore(-30, -150, 1.5); front((id, i) => { const [x, y] = STAND[id], q = at(u, C.HEAR.run + i * .1, C.HEAR.there + i * .1), e = ease(q), walk = q < 1 && !o.calm; pet(id, { x: lerp(x + 470, x, e), y, dir: -1, step: walk ? Crash.t * 15 + i : undefined, look: [0, -.8], rot: q >= 1 ? K.wob(3 + i * .2) * .02 : 0 }); }); }
  function sSee(u) { const S = C.SEE; back(lerp(1.12, 1, ease(at(u, 0, 1.2)))); ship(); snore(-40, -180); fog(at(u, 0, S.open)); front((id, i) => { const [x, y] = STAND[id], j = u - .5 - i * .08; pet(id, { x, y: y - (j > 0 && j < .9 && !o.calm ? Math.abs(Math.sin(j / .45 * Math.PI)) * 34 : 0), dir: -1, look: [0, -1] }); }); K.letters(['КОРАБЛЬ!'], u - S.title, u - S.out); }
  function rope(x0, y0, x1, y1, sag) { for (const [l, c] of [[11, INK], [5.5, '#ffc531']]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag, x1, y1); g.stroke(); } }
  function sPull(u) {
    const P = C.PULL, hit = u - P.crack, grab = ease(at(u, 0, P.grab)), drag = hit > 0 ? ease(at(u, P.drag, C.LEN.pull)) * 560 : 0, heave = o.calm ? .5 : Math.max(0, Math.sin(u * 7)), buzz = hit < 0 ? at(u, P.spin, P.crack) : 0; back(1, hit > 0 && hit < .35 ? 9 * (1 - hit / .35) : buzz * 3, drag * .12);
    if (hit < 0) { ship(buzz, 2 + buzz * 9); snore(-40, -180); } else {
      const [mx, my] = place(-286, 0), q = hit / .36, x = mx - hit * 300, e = o.calm ? 1 : Math.min(1, pop(hit / .5)); shadow(-170, 16, 130); shadow(190, 16, 110);
      for (const [id, dx, dy, r] of [['tail', -44, 26, -.16], ['nose', 44, 12, .16], ['belly', 20, 30, .1]]) { const [a, b] = place(A.CX[id], 0); g.save(); g.translate(a + dx * e, b + dy * e - (o.calm ? 0 : Math.sin(at(hit, 0, .5) * Math.PI) * 46)); g.rotate(LEAN + r * e); g.scale(K0, K0); A.chunk(g, id, now(), o.calm); g.restore(); } g.save(); g.scale(1.06, 1.1); A.ground(g); g.restore();
      if (hit < P.gone) { const y = my + 60 * Math.min(1, hit * 2) - (o.calm ? 0 : Math.abs(Math.sin(q * Math.PI)) * 96); g.save(); g.translate(x, y); g.rotate(o.calm ? 0 : Math.sin(q * TAU) * .13); g.scale(K0, K0); A.ink.start(g); A.ink.washer(now() * 11); g.restore(); } // машина дальше сама, у неё отжим
    }
    // Спальня съехала вперёд и поехала. На ней Валенок: он тут главный
    const [bx, by] = place(A.CX.bunk, 0), e = ease(at(hit, .05, .55)), X = lerp(bx, -66, e) + drag, Y = lerp(by, 18, e), tug = drag && !o.calm ? heave * 7 : 0;
    if (hit >= 0) { shadow(X, 104, 92); g.save(); g.translate(X + tug, Y); g.rotate(lerp(LEAN, -.05, e)); g.scale(K0 * .94, K0 * .94); A.chunk(g, 'bunk', now(), o.calm); g.restore(); snore(X - 60, Y - 110, .8); A.puff(g, 0, -80, 160, at(hit, 0, .55), '#fffaf0'); }
    const end = [250 + drag, 62], tie = hit >= 0 ? [X + 66 + tug, Y + 44] : place(8, 76); if (grab > .6) rope(...tie, ...end, hit > 0 && !drag ? 30 : 8 - heave * 10);
    for (const id of ['glaz', 'kisel', 'guest']) { const [x0, y0] = STAND[id], [x1, y1] = HAND[id], fall = hit > 0 && !o.calm ? Math.sin(at(hit, 0, .55) * Math.PI) : 0, lean = (hit < 0 ? grab : at(hit, .55, .8)) * (.2 + heave * .13), run = u < P.grab || drag; pet(id, { x: lerp(x0, x1, grab) + drag + fall * 34, y: lerp(y0, y1, grab) - fall * 30, dir: 1, rot: lean + fall * 1.1, step: run && !o.calm ? Crash.t * 11 + x1 : undefined, look: [.6, -.2] }); }
    const j = ease(at(hit, .6, 1.1)), [vx, vy] = STAND.valenok, [sx, sy] = [lerp(vx, -128, grab), lerp(vy, 104, grab)]; pet('valenok', { x: lerp(sx, X + tug + 50, j), y: lerp(sy, Y - 72, j) - Math.sin(j * Math.PI) * 70, dir: 1, k: lerp(1.3, 1.05, j), rot: j === 1 ? K.wob(9) * .07 : 0, look: [.8, .3] });
  }

  const sounds = ({ tone, noise, bell, pif, boing }) => { const { T, SEE, PULL } = C, p = T.pull; return [...[.3, 1.3, 2.3, 3.4].map(d => [d, () => { noise(240, .5, .3, 'lowpass', 0, .25); tone(1500, 900, .22, .05, 'sine', .55); }]), [T.see + .1, () => noise(900, .7, .14, 'lowpass', 0, .3)], [T.see + SEE.title, () => [523, 659, 784, 1047].forEach((f, i) => bell(f, i * .12, .12))],
    [p + PULL.spin, () => tone(70, 190, PULL.crack - PULL.spin, .1, 'sawtooth', 0, .3)], [p + PULL.crack, () => { pif(.6, 300); noise(300, .25, .3); [.1, .46, .82, 1.18].forEach(boing); }], [p + PULL.drag, () => tone(160, 120, .5, .1, 'triangle')], [p + PULL.drag + .9, () => tone(160, 120, .5, .1, 'triangle')]]; };
  const REEL = { plan: C, scenes: { hear: sHear, see: sSee, pull: sPull }, sounds, label: 'Корабль нашёлся далеко в тумане, все внутри спят. Его растрясло на куски, и первый потащили в лагерь', hide: () => true, before() { g = K.g; }, open(opts) { o = opts; K = Crash.kit; g = K.g; guest = o.guest || '1012'; A.wear(o.view.skin); }, end() {}, close() {} };
  return { play: opts => Crash.play({ ...opts, reel: REEL }) };
})();
