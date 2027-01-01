// Сцена «Корабль нашёлся»: рисует find-plan.js поверх настоящего города. Играет тот же проигрыватель crash.js.
// Find.play({ view, calm, mute, onMute, done }). О сохранении не знает: в конце зовёт done, признак ставит хаб. Временно корабль приходит сам, с разведкой (шаг 12 в ROADMAP.md) сцену можно звать, когда его нашли.
const Find = (() => {
  const C = FindPlan, A = CrashArt, { at, lerp, clamp, ease, back: pop } = C, { x: WX, y: WY } = TOWN.WRECK, IDS = ['kisel', 'valenok', 'glaz'], MARK = [[572, WY + 82], [737, WY + 80], [655, WY + 90]], TAU = Math.PI * 2;
  let K, g, o, from, seat, old;
  const wob = k => o.calm ? 0 : Math.sin(Crash.t * k), men = () => o.view.life.list.filter(a => IDS.includes(a.hero));
  const shadow = (x, y, r) => { g.fillStyle = '#33253f3d'; g.beginPath(); g.ellipse(x, y + 1, r, r * .36, 0, 0, TAU); g.fill(); };
  const wide = () => ({ x: 560, y: WY - 70, w: 620, h: 440 });
  // Куда приехать в конце: корабль целиком между верхними и нижними кнопками
  function goal() { const v = o.view, s = v.safe(), B = [285, WY - 250, 890, WY + 104], z = clamp(Math.min(K.w / (B[2] - B[0]), (K.h - s.top - s.bottom) / (B[3] - B[1])), Math.max(.4, v.min), 1); return { x: (B[0] + B[2]) / 2, y: (B[1] + B[3]) / 2 + (s.bottom - s.top) / 2 / z, z, low: v.low(z) }; }
  // Троих ведёт сцена: сначала бегут, откуда были, потом стоят у шлюпки и подпрыгивают. u: секунд с начала сцены
  function lead(t) {
    const H = C.HEAR; for (const a of men()) {
      const i = IDS.indexOf(a.hero), q = at(t, H.run + i * .12, H.there + i * .12), [x0, y0] = from[i], hop = t > C.T.come && t < C.T.stop + 1.6 && !o.calm ? Math.abs(Math.sin(t * 9 + i * 1.3)) * 15 : 0;
      if (a.st !== 'idle') { o.view.life.leave(a); Object.assign(a, { st: 'idle', pts: null, then: null, job: null, spot: null }); } Object.assign(a, { x: lerp(x0, MARK[i][0], ease(q)), y: lerp(y0, MARK[i][1], ease(q)), z: hop, t: 2.5 + i * 1.4, at: 's1', moving: q > 0 && q < 1, step: t * 17 + i, dir: q < 1 ? MARK[i][0] < x0 ? -1 : 1 : t < C.T.come + 1.6 ? -1 : 1, say: null, hop: 0 });
    }
  }
  const city = () => { o.view.draw(); K.flat(); g.clearRect(0, 0, K.w, K.h); K.toMap(); g.lineJoin = g.lineCap = 'round'; };
  function zed(x, y, k, a) { g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(k, k); g.beginPath(); g.moveTo(-9, -10); g.lineTo(9, -10); g.lineTo(-9, 10); g.lineTo(9, 10); g.strokeStyle = INK; g.lineWidth = 10; g.stroke(); g.strokeStyle = '#fffaf0'; g.lineWidth = 4.5; g.stroke(); g.restore(); }
  function snore(u) { const left = K.cam.x - K.w / 2 / K.cam.z; for (let i = 0; i < 6; i++) { const q = (u * .5 + i / 6) % 1; zed(left + 20 + q * 210, WY - 90 - q * 120 + Math.sin(q * 9 + i) * 10, .9 + q * 1.1, Math.sin(q * Math.PI)); } } // храп приплыл из-за края раньше корабля

  function sHear(u) { lead(u); const e = ease(at(u, 0, 1)), c = wide(), z = Math.min(K.w / c.w, K.h / c.h); K.aim({ x: lerp(old.x, c.x, e), y: lerp(old.y, c.y, e), w: K.w / (old.z * (z / old.z) ** e), h: K.h / (old.z * (z / old.z) ** e) }); o.view.ship = false; o.view.boat = seat; city(); if (u > .9) snore(u - .9); }
  // Где корабль в доле пути q: скачок за скачком
  const leap = q => { const n = Math.min(q, 1) * C.HOPS, f = n % 1; return { x: q < C.COME.bump ? lerp(K.cam.x - K.w / 2 / K.cam.z - 270, 350, clamp(q / C.COME.bump)) : lerp(350, WX, clamp((q - C.COME.bump) / (1 - C.COME.bump))), up: q >= 1 ? 0 : Math.sin(f * Math.PI) * 74, rot: q >= 1 ? 0 : Math.sin(f * TAU) * .07, sq: q > 0 && q < 1 && f < .2 ? 1 - Math.sin(f / .2 * Math.PI) * .09 : 1, f }; };
  function hull(p, wash = 1) {
    shadow(p.x + 6, WY + 8, 250 - p.up * .7); g.save(); g.translate(p.x, WY - A.AT.up - p.up); g.rotate(.15 + p.rot); g.scale(A.AT.k * (2 - p.sq), A.AT.k * p.sq); A.ship(g, { t: o.calm ? .7 : Crash.t * 2, lamp: 1, wash, hole: 1, dirt: true, cap: o.calm ? 0 : Math.sin(Crash.t * 1.7) }); g.restore();
    for (let i = 0; i < 6 && !o.calm; i++) { const q = (Crash.t * .9 + i / 6) % 1, r = 5 + q * 13; g.globalAlpha = 1 - q; g.fillStyle = '#e6f8ff'; g.strokeStyle = INK; g.lineWidth = 2.6; g.beginPath(); g.arc(p.x - 250 - q * 110, WY - 70 - q * 90 + Math.sin(i * 5) * 24, r, 0, TAU); g.fill(); g.stroke(); } g.globalAlpha = 1;
  }
  function crew() { for (const a of men()) { const i = IDS.indexOf(a.hero); shadow(a.x, a.y, 34); A.mon(g, World.HEROES[i], { x: a.x, y: a.y - a.z, k: 1.12, look: [a.dir * .9, -.4], bump: o.view.bumps ? 1 : 0, bumps: o.view.bumps }); } } // стоят перед кораблём, поэтому рисуем их поверх
  function flung(q) { // шлюпку подбросило, и она перелетела через корабль к краю ковра
    const [a, b] = TOWN.BOATS, e = at(q, 0, 1); g.save(); g.translate(lerp(a.x, b.x, e), lerp(a.y, b.y, e) - 72 - Math.sin(e * Math.PI) * 300); g.rotate(-.3 - e * TAU); g.scale(1.28, 1.28); A.pants(g, 30, -150, .5, Crash.t, .28, false); A.boat(g, 0, 0, 1, 0, { broken: true }); g.restore();
  }
  function sCome(u) {
    const q = at(u, 0, C.LEN.come), hit = C.COME.bump, t = C.T.come + u; lead(t); K.aim(wide(), q * C.HOPS % 1 < .18 && q > .25 ? 5 : 0); const p = leap(q); o.view.ship = false; o.view.boat = seat === 0 && q < hit ? 0 : null; city(); const f = (q - hit) / (1 - hit) * .62; if (seat === 0 && f > 0) flung(f); hull(p); crew(); snore(u + 1.2);
    if (seat === 0) A.puff(g, TOWN.BOATS[0].x - 40, WY - 60, 90, at(f, 0, .5), '#fffaf0');
  }
  function sStop(u) {
    const S = C.STOP, rip = u > S.rip, f = .62 + u / .6 * .38; lead(C.T.stop + u); K.aim(wide(), u < .25 ? 9 * (1 - u * 4) : 0, goal(), at(u, 1.2, 2.6)); const sit = seat === 0 && f >= 1; o.view.ship = rip; o.view.boat = sit ? 1 : seat === 0 ? null : seat; city(); if (seat === 0 && !sit) flung(f); if (!rip) { const d = at(u, 0, S.rip); hull({ x: WX, up: 0, rot: o.calm ? 0 : Math.sin(u * 60) * .012, sq: 1 - Math.sin(d * Math.PI) * .06 }); crew(); } else crew();
    const [mx, my] = A.spot(-286, 0); if (rip) { const s = u - S.rip, n = s / .34, x = mx - s * 330, y = my - Math.abs(Math.sin(n * Math.PI)) * 90 + Math.min(1, s * 3) * 30; if (s < S.gone) { shadow(x - 30, WY + 30, 44); g.save(); g.translate(x, y); g.rotate(-.1 + (o.calm ? 0 : Math.sin(n * TAU) * .12)); g.scale(A.AT.k, A.AT.k); A.ink.start(g); A.ink.washer(o.calm ? .7 : Crash.t * 2); g.restore(); } } // мотор дальше сам, у него отжим
    A.puff(g, mx, my, 74, at(u, S.rip - .04, S.rip + .5), '#e6f8ff'); K.letters(['КОРАБЛЬ!'], u - S.title, u - S.out);
  }

  const sounds = ({ tone, noise, bell, pif, boing }) => { const { T, LEN, STOP, COME, HOPS } = C; return [...[.9, 1.7].map(d => [d, () => { noise(240, .5, .3, 'lowpass', 0, .25); tone(1500, 900, .22, .05, 'sine', .55); }]), [T.come, () => tone(70, 150, LEN.come, .1, 'sawtooth', 0, .4)],
    ...Array.from({ length: HOPS }, (_, i) => [T.come + LEN.come * (i + 1) / HOPS - .02, () => { tone(130, 45, .2, .2 + i * .07, 'sine'); noise(300, .12, .1 + i * .04); }]), [T.come + LEN.come * COME.bump, () => { pif(.6, 300); boing(.05); }], [T.stop + STOP.rip, () => { tone(900, 300, .12, .25, 'square'); [0, .34, .68].forEach(boing); }], [T.stop + STOP.title, () => [523, 659, 784, 1047].forEach((f, i) => bell(f, i * .12, .12))]]; };
  const REEL = {
    plan: C, scenes: { hear: sHear, come: sCome, stop: sStop }, sounds, label: 'Корабль нашёлся: прискакал сам на стиральной машине, все внутри спят', hide: (k, t) => k !== 'stop' || t - C.T.stop < C.STOP.out + .25, before() { g = K.g; },
    open(opts) { o = opts; K = Crash.kit; g = K.g; const v = o.view; seat = v.boat; old = { ...v.cam }; v.life.home = null; v.life.talkT = 12; for (const a of v.life.list) a.say = null; from = [null, null, null]; for (const a of men()) from[IDS.indexOf(a.hero)] = [a.x, a.y]; o.was = [v.ship, v.boat]; A.pose(0, true); },
    end() { lead(C.T.stop + C.LEN.stop); K.aim(wide(), 0, goal(), 1); }, close() { [o.view.ship, o.view.boat] = o.was; for (const a of men()) a.z = 0; }, // что на карте дальше, решает сохранение
  };
  return { play: opts => Crash.play({ ...opts, reel: REEL }) };
})();
