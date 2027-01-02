// Сцены старта, которые идут уже в небе: подъём с линейкой, девять помех, падение, а для последнего старта граница, рубка, тишина, носок и титры. Расписание в sail-plan.js, помощники и корабль даёт sail.js через use().
// Каждая помеха это один предмет и три миссии: pose(u) куда делся корабль, back(u) что за ним, front(u) что перед ним. Остальное общее. Слов в сценах нет, титры берутся из LINES.credits.
const SailStops = (() => {
  const C = SailPlan, A = CrashArt, I = A.ink, { ease, at, lerp, clamp, back: pop, rnd } = C, S = C.STOP, TAU = Math.PI * 2, TAPE = '#fff3c4', HUE = ['#ff7fb0', '#ffd15c', '#6cc6f5']; let K, g, o, E, trip = 0;
  const use = e => { E = e; K = e.K; o = e.o; trip = clamp(e.trip || 0, 0, SHIP.STARTS.length - 1); g = K.g; }, ctx = () => { g = K.g; }, now = () => SHIP.STARTS[trip], was = () => trip ? SHIP.STARTS[trip - 1].high : 0;
  const wob = (k, d = 0) => o.calm ? 0 : Math.sin(Crash.live * k + d), mix = (a, b, q) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), q)).toString(16).padStart(2, '0')).join('');

  // ---- небо ----
  // Цвет зависит только от высоты. Звёзды и ковёр стоят, едут одни облака: глазу есть за что держаться
  const TINT = [[0, '#9adcf4'], [230, '#b5e3f8'], [330, '#a9cdf3'], [440, '#8da9e6'], [560, '#4a4790'], [690, '#33265f'], [830, '#271d52'], [1000, '#171033']], tint = H => { const i = Math.max(1, TINT.findIndex(t => t[0] >= Math.max(1, Math.min(1000, H)))), [a, c] = TINT[i - 1], [b, d] = TINT[i]; return mix(c, d, clamp((H - a) / (b - a), 0, 1)); };
  const stars = a => { if (a <= 0) return; const { w, h } = K; g.globalAlpha = a; for (let i = 0; i < 70; i++) { g.fillStyle = i % 7 ? '#fff6d8' : '#ffd1ea'; g.beginPath(); g.arc(rnd(i, 1) * w, rnd(i, 2) * h, .8 + rnd(i, 3) * 1.5, 0, TAU); g.fill(); } g.globalAlpha = 1; };
  function air(H, span = 250) {
    const { w, h } = K, U = h / span, q = g.createLinearGradient(0, 0, 0, h); K.flat(); q.addColorStop(0, tint(H + 110)); q.addColorStop(1, tint(H - 110)); g.fillStyle = q; g.fillRect(0, 0, w, h); stars(clamp((H - 560) / 240, 0, 1));
    for (let i = 0; i < 8; i++) { const y = h * .5 - (70 + i * 52 - H) * U, x = (i % 2 ? .12 : .86) * w + (rnd(i, 4) - .5) * w * .2; if (y > -90 && y < h + 90) A.cloud(g, x, y, Math.min(w, h) / 620 * (1 + rnd(i, 5) * .5), '#ffffff', '#eef8ff'); } I.start(g);
  }

  // ---- линейка: портняжный метр. Розовая черта с шишкой: докуда долетели в прошлый раз ----
  function ruler(H, { end, num = true, only, span = 250 } = {}) { // only: одна жёлтая бирка с числом, она поверх корабля
    K.flat(); I.start(g); const { w, h } = K, U = h / span, tall = h > w, X = Math.max(12, w * (tall ? .05 : .13)), W = tall ? 50 : 54, y = v => h * .5 - (v - H) * U, top = Math.max(-20, end === undefined ? -20 : y(end)), low = Math.min(h + 20, y(0)); if (!only && low > top) { I.rect(X, top, W, low - top, 4, TAPE, 4); g.textBaseline = 'middle'; g.textAlign = 'right'; g.font = `900 ${tall ? 15 : 17}px Bitter,Georgia,serif`; for (let v = Math.ceil((H - span / 2) / 10) * 10; v < H + span / 2; v += 10) if (v >= 0 && (end === undefined || v < end)) { const big = v % 50 === 0; I.line([[X + 2, y(v)], [X + (big ? 15 : 9), y(v)]], big ? 4 : 2.5); if (big && v) { g.fillStyle = INK; g.fillText(v, X + W - 4, y(v)); } } }
    if (!only && was()) { const Y = y(was()); if (Y > -40 && Y < h + 40) { g.setLineDash([13, 9]); I.line([[X + W, Y], [w + 9, Y]], 5, '#ff5a8a'); g.setLineDash([]); g.save(); g.translate(X + W + 30, Y - 15); g.scale(.1, .1); A.body(g, 1, true, { parts: E.ALL, quiet: true }); g.restore(); I.start(g); A.knob(g, X + W + 76, Y + 1, 1.05, 0); } } // маленький корабль стоит на своей прошлой отметке
    if (num) { const t = String(Math.round(H)), cw = 34 + 62, x = X + W + 12; I.start(g); I.shape(`M${X + W + 1} ${h * .5}l13 -11v22Z`, '#ffd23f', 4); I.rect(x, h * .5 - 20, cw, 40, 13, '#ffd23f', 4); E.sock(x + 19, h * .5 - 15, .78, '#ff7fb0', 0); g.font = '900 23px Bitter,Georgia,serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText(t, x + 36, h * .5 + 2); }
  }

  // ---- корабль крупно, трое едут на крыше ----
  const box = () => { const { w, h } = K, tall = h > w; return { x: w * (E.space ? .5 : tall ? .565 : .57), y: h * (tall ? .6 : .6), k: Math.min(w * (tall ? .67 : .46), h * (tall ? .42 : .7)) / 700 }; };
  const local = f => { const b = box(); K.flat(); g.save(); g.translate(b.x, b.y); g.scale(b.k, b.k); I.start(g); f(b); g.restore(); };
  function vessel(p = {}) {
    g.save(); g.translate(p.x || 0, p.y || 0); g.rotate(p.rot || 0); g.scale(2 - (p.sq ?? 1), p.sq ?? 1); if (p.stretch) g.scale(1 + p.stretch, 1 - p.stretch * .5);
    if (p.flame !== 0) g.save(), g.translate(-334, 0), A.flame(g, p.flame ?? 1, Crash.live), g.restore(); A.body(g, Crash.live, o.calm, { parts: E.ALL.filter(x => x !== p.lost), dents: E.dents, quiet: true }); if (E.space) E.nose(p.sockOut || 0); [[0, -132], [2, 8], [1, 172]].forEach(([i, x], n) => A.mon(g, World.HEROES[i], { x, y: -74 - (p.hop || 0) * (1 + n * .3), k: 1.3, bump: E.marks ? 1 : 0, bumps: E.marks, look: p.look || [.3, -.5], open: p.open ?? 1, rot: (p.lean || 0) + wob(3, n) * .03, air: true })); I.start(g); g.restore(); I.start(g);
  }
  const drop = u => { const f = Math.max(0, u - S.go); return 760 * f * f; };

  function sUp(u) { const H = C.climb(u, was(), now().high), rising = 1 - at(u, C.UP.to - 1, C.UP.to + .3); air(H); ground(H); ruler(H, { num: false }); const over = was() && at(C.climb(u, was(), now().high), was(), was() + 16); local(() => vessel({ rot: -.42 * rising - .12, y: wob(2) * 8, look: [.5, -1], hop: over > 0 && over < 1 ? Math.sin(over * Math.PI) * 34 : 0 })); ruler(H, { only: true }); } // перелетели прошлую отметку: все подпрыгнули
  function ground(H) { const { w, h } = K, U = h / 250, y = h * .5 + H * U + h * .2; if (y > h + 60) return; K.flat(); I.start(g); g.beginPath(); g.ellipse(w / 2, y + w * 1.4, w * 1.9, w * 1.4, 0, 0, TAU); g.fillStyle = A.skin.rug[0]; g.fill(); I.pen(5); g.stroke(); }

  // ---- помехи ----
  const SHADE = 'M-170 -230Q0 -262 170 -230L300 40Q0 92 -300 40Z', eye = (x, y, r, look, open = 1, c = '#ffffff') => { if (open < .12) return I.line([[x - r, y], [x + r, y]], 7); I.oval(x, y, r, r * open, c, 6); I.oval(x + look[0] * r * .4, y + look[1] * r * .4 * open, r * .42, r * .42 * open, INK, 0); };
  const WAY = {
    // верхушка торшера: стукнулись, щёлкнула цепочка, стало темно. Значит, ночь. Корабль лёг спать
    lamp: {
      pose: u => ({ y: lerp(330, 60, ease(at(u, 0, S.hit))) + drop(u), rot: -.12 - at(u, S.react, S.go) * .1, open: 1 - ease(at(u, S.react, S.react + .7)) * .93, look: [0, -1], flame: 1 - at(u, S.react, S.react + .6), lean: at(u, S.react, S.go) * .25 }),
      back(u) { const on = u < S.hit + .35; I.rect(-16, -120, 32, 2600, 8, '#e8a45a', 6); if (on) { g.fillStyle = '#fff3a077'; g.beginPath(); g.moveTo(-290, -150); g.lineTo(290, -150); g.lineTo(620, 900); g.lineTo(-620, 900); g.fill(); I.oval(0, -170, 54, 60, '#fffbd0', 5); } },
      front(u) { const on = u < S.hit + .35, sw = o.calm ? 0 : Math.sin(Math.max(0, u - S.hit) * 9) * Math.exp(-Math.max(0, u - S.hit) * 1.5), tug = Math.sin(at(u, S.hit, S.hit + .5) * Math.PI) * 30; I.put(0, -190, () => { I.shape(SHADE, on ? '#ffe27a' : '#a98bc4', 7); for (const x of [-190, -95, 0, 95, 190]) I.line([[x * .6, -236], [x * 1.05, 58 - Math.abs(x) * .06]], 4, on ? '#eebc3f' : '#8a6fab'); for (let i = -6; i < 7; i++) I.oval(i * 46, 66 - Math.abs(i) * 3.6, 11, 14, '#ff7fb0', 4); }, 1, sw * .06); I.line([[345, -250], [345 + sw * 20, -40 + tug]], 7); I.oval(345 + sw * 20, -26 + tug, 17, 17, '#ffd23f', 5); I.line([[200, -268], [345, -250]], 7); },
      dark: u => at(u, S.hit + .3, S.hit + .6) * .42, puffs: u => u > S.react + .4,
    },
    // облако обиделось: толкнули снизу, оно посмотрело, надулось и село сверху
    cloud: {
      pose: u => { const sit = ease(at(u, S.react + .3, S.go)); return { y: lerp(330, 60, ease(at(u, 0, S.hit))) + sit * 90 + drop(u), rot: -.1 + sit * .1, sq: 1 - Math.sin(at(u, S.react + .5, S.go) * Math.PI) * .12, look: u > S.react ? [0, -1] : [.2, -1], lean: wob(6) * .04 }; },
      front(u) { const bump = Math.sin(at(u, S.hit - .05, S.hit + .5) * Math.PI), cross = ease(at(u, S.hit + .4, S.react + .2)), sit = ease(at(u, S.react + .3, S.go)), y = lerp(-330, -180, sit) - bump * 34 + drop(u) + sit * 60; I.put(30, y, () => { A.cloud(g, 0, 0, 3.5, mix('#ffffff', '#b9bfe0', cross), mix('#eef8ff', '#cfd4ee', cross)); I.start(g); const l = [u < S.hit ? .1 : -.1, 1]; eye(-70, -16, 30, l, 1 - cross * .45); eye(58, -16, 30, l, 1 - cross * .45); if (cross) { I.line([[-112, -66 + 12 * cross], [-38, -52 + 26 * cross]], 11); I.line([[100, -66 + 12 * cross], [26, -52 + 26 * cross]], 11); } cross > .5 ? I.line([[-34, 50], [-10, 38], [14, 38], [34, 50]], 9) : I.oval(-6, 44, 13 + bump * 9, 11 + bump * 14, '#33253f', 0); for (const s of [-1, 1]) I.oval(s * 122 - 6, 32, 24 + cross * 10, 16 + cross * 10, '#ffb3cf', 0); }, 1 - bump * .05, 0, 1 - bump * .14); },
    },
    // выше облака нашла посылка: спускается на трусах и садится на нос
    post: {
      pose: u => { const t = pop(at(u, S.hit, S.hit + .4)), f = Math.max(0, u - S.go); return { y: lerp(200, 90, ease(at(u, 0, 1))) + t * 30 + drop(u), rot: -.14 + t * .34 + f * .5, look: u > S.hit ? [1, -.1] : [.9, -1] }; },
      front(u) { const q = ease(at(u, .1, S.hit)), t = pop(at(u, S.hit, S.hit + .4)), f = Math.max(0, u - S.go), y = lerp(-760, -50, q) + t * 74 + drop(u) + f * 130, x = lerp(360, 268, q) - f * 90, fold = at(u, S.hit, S.hit + .5); if (fold < 1) { g.globalAlpha = 1 - fold; A.pants(g, x, y - 300 + fold * 70, 1.5, o.calm ? 0 : Crash.live, 0, fold === 0); g.globalAlpha = 1; } I.start(g); A.crate(g, x, y + 40, 2, wob(2) * .04 * (1 - q) + t * .2 + f * .5); I.start(g); I.put(x - 4, y - 24, () => { I.oval(0, 0, 25, 25, null, 6); I.line([[0, -14], [0, 0], [-11, 5]], 6); I.line([[-24, -20], [-36, -18], [-31, -6]], 6); }, 1, t * .2 + f * .5); }, // на ящике часы, которые идут назад: адрес «вчера»
    },
    // птица в сапогах: прошлась, вытерла ноги, нашла нитку
    bird: {
      pose: u => { const q = at(u, S.react + .5, S.go); return { y: lerp(330, 130, ease(at(u, 0, 1))) + drop(u), rot: -.08 + wob(40) * .008 * q, look: u > S.hit ? [-.2, -1] : [.9, -.9], lost: u > S.go - .05 ? 'button' : null, flame: 1 - at(u, S.go, S.go + .2) }; },
      front(u) {
        const land = ease(at(u, .2, 1)), step = at(u, 1, S.react), wipe = u > S.react - .4 && u < S.react + .2, pull = ease(at(u, S.react + .5, S.go)), popd = u > S.go - .05, f = Math.max(0, u - S.go), x = lerp(620, lerp(330, 205, step), land) + pull * 60 + f * 220, y = lerp(-560, -2, land) - Math.sin(land * Math.PI) * 20 - f * 330, by = 130 - 100, flap = land < 1 || f > 0 ? wob(16) : 0;
        if (pull > 0 && !popd) { for (const [q, c] of [[11, INK], [5, '#fff4dc']]) I.line([[100, by], [x - 104, y - 148]], q, c); } if (popd) A.sewn(g, 100 + f * 190, by - 420 * f + 640 * f * f, 1, f * 8); I.start(g);
        I.put(x, y, () => { for (const [i, s] of [[0, -30], [1, 26]]) { const up = land < 1 ? 16 : wipe ? (i ? 0 : Math.abs(wob(12)) * 20) : step > 0 && step < 1 ? Math.max(0, wob(9, i * Math.PI)) * 26 : 0; I.line([[s, -70], [s, -34 - up]], 9, '#ff9f3d'); I.shape(`M${s - 17} ${-46 - up}H${s + 15}V${-2 - up}H${s - 48}Q${s - 50} ${-25 - up} ${s - 17} ${-25 - up}Z`, '#e8472b', 5.5); I.line([[s - 15, -38 - up], [s + 13, -38 - up]], 6, '#ffd23f'); }
          I.put(0, -66, () => { I.shape('M84 -64L150 -92L128 -44L156 -30L84 -22Z', '#5cc4ee', 6); I.shape('M-86 -46Q-92 -148 -10 -152Q92 -144 98 -60Q86 12 0 12Q-76 8 -86 -46Z', '#fffaf0', 6.5); I.shape(`M10 -70Q60 ${-96 - flap * 50} 92 ${-46 - flap * 60}Q62 -14 18 -30Z`, '#9adcf4', 5.5); I.shape('M-82 -104L-136 -84L-80 -74Z', '#ff9f3d', 5.5); eye(-44, -102, 21, [-.8, u > S.react ? .8 : .3]); I.shape('M-26 -150L-34 -184L-10 -160L2 -188L10 -152Z', '#5cc4ee', 5); }, 1, pull * .25 - (wipe ? .1 : 0)); });
      },
    },
    // холодно: замёрзли вместе с кубиком
    cold: {
      pose: u => ({ x: u > 1 && u < S.hit ? wob(34) * 5 : 0, y: lerp(230, 60, ease(at(u, 0, 1))) + drop(u), rot: -.1 + Math.max(0, u - S.go) * .35, look: u > S.hit ? [0, 0] : [-.5, -.3], open: u > S.hit ? 1 : .6, flame: 1 - at(u, S.hit - .3, S.hit) }),
      back() { for (let i = 0; i < 16; i++) { const x = (rnd(i, 7) - .5) * 1300, y = (rnd(i, 8) - .5) * 1500 + wob(.8, i) * 12; I.put(x, y, () => { for (let a = 0; a < 3; a++) { const c = Math.cos(a * TAU / 6), s = Math.sin(a * TAU / 6); I.line([[-c * 17, -s * 17], [c * 17, s * 17]], 6, '#ffffff'); } }); } },
      front(u) { const q = pop(at(u, S.hit, S.hit + .35)), f = Math.max(0, u - S.go); if (!q) return; I.put(0, 40 + drop(u), () => { I.rect(-450, -262, 900, 430, 44, '#d4f3ff88', 9); I.line([[-410, -180], [-410, -60]], 17, '#ffffffcc'); I.line([[-380, -222], [-250, -222]], 17, '#ffffffcc'); for (const [x, l] of [[-360, 90], [-210, 130], [-40, 74], [130, 142], [300, 96]]) I.shape(`M${x - 34} 166H${x + 34}L${x} ${166 + l}Z`, '#d4f3ff', 6); }, q, -.1 + f * .35); },
    },
    // темнеет: темнота посмотрела в ответ. Извинились и попятились
    dark: {
      pose: u => { const q = ease(at(u, S.react, S.react + 1)), f = Math.max(0, u - S.react - .7); return { x: -q * 50, y: lerp(250, 100, ease(at(u, 0, 1.1))) + f * f * 260, rot: -.14 + q * .16, look: u > S.hit ? [.1, -1] : [wob(1.4), -.3], flame: 1 - q, hop: Math.sin(at(u, S.hit, S.hit + .4) * Math.PI) * 26 }; },
      back(u) { const a = ease(at(u, S.hit, S.hit + .3)), shut = Math.sin(at(u, S.hit + .55, S.hit + .8) * Math.PI), look = [-.2, .5 + Math.min(.5, Math.max(0, u - S.react) * .5)]; if (!a) return; for (const x of [-110, 210]) eye(x, -330, 120, look, Math.max(.05, a * (1 - shut)), '#fff6c9'); const m = at(u, S.react + .2, S.react + .7); if (m) { I.pen(13, '#fff6c9'); g.beginPath(); g.arc(50, -190, 62, .35, Math.PI - .35); g.globalAlpha = m; g.stroke(); g.globalAlpha = 1; } },
      dark: () => .3, under: true,
    },
    // край ковра: зацепились за бахрому, она пружинит
    edge: {
      pose: u => { const p = ease(at(u, .9, S.react)), f = Math.max(0, u - S.react - .5), e = f * f; return { x: lerp(-130, 130, p) - e * 420, y: lerp(160, -30, p) + e * 430, rot: -.3 + p * .06 - f * .6, stretch: p * .1 * (f ? 0 : 1), look: u > S.hit ? [-1, .4] : [.6, -.8] }; },
      back(u) { // ковёр кончается тут: слева внизу край, на нём кисточки
        I.put(-470, 390, () => { g.beginPath(); g.ellipse(-420, 560, 960, 700, 0, 0, TAU); g.fillStyle = A.skin.rug[0]; g.fill(); I.pen(8); g.stroke(); g.beginPath(); g.ellipse(-420, 560, 900, 645, 0, 0, TAU); I.pen(13, A.skin.trim || '#fff4dc'); g.stroke(); for (let i = 0; i < 9; i++) { const a = -2.1 + i * .22, c = Math.cos(a), s = Math.sin(a), x = -420 + c * 960, y = 560 + s * 700; I.put(x, y, () => { for (const d of [-15, 0, 15]) I.line([[0, 0], [d + wob(1.6, i) * 7, -92]], 9, '#fff4dc'); I.oval(0, -22, 15, 12, '#ff7fb0', 5); }, 1, a + Math.PI / 2); } });
        const p = this.pose(u), loose = u > S.react + .5, a = p.rot, tx = p.x - 335 * Math.cos(a), ty = p.y - 335 * Math.sin(a); if (u > .9) { const taut = at(u, .9, S.hit); for (const [q, c] of [[17, INK], [9, '#fff4dc']]) { I.pen(q, c); g.beginPath(); g.moveTo(-500, 300); g.quadraticCurveTo((tx - 500) / 2, (ty + 300) / 2 + (1 - taut) * 160, tx, ty); g.stroke(); } if (!loose) I.oval(tx, ty, 30, 24, '#ff7fb0', 6); } },
      fast: true,
    },
    // звёзды пришиты. Загадали желание, и она упала. Вместе с нами
    stars: {
      pose: u => { const f = drop(u); return { y: lerp(260, 120, ease(at(u, 0, 1))) + f, rot: -.16 + at(u, S.go - .3, S.go) * .2 + Math.max(0, u - S.go) * .3, open: u > S.hit - .2 && u < S.react + .2 ? .08 : 1, look: u > S.react ? [.9, -.8] : [.8, -.9] }; },
      front(u) { const f = Math.max(0, u - S.go), snap = u > S.react + .4, slip = ease(at(u, S.react + .4, S.go)) * 190, y = -300 + slip + drop(u), x = 300 - slip * .2, sw = snap ? 0 : wob(1.6) * .05; I.line([[300, -1400], [snap ? 330 : x, snap ? -760 : y - 84]], 9); I.line([[300, -1400], [snap ? 330 : x, snap ? -760 : y - 84]], 4, '#fff4dc'); I.put(x, y, () => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, r = i % 2 ? 62 : 124; d += (i ? 'L' : 'M') + Math.cos(a) * r + ' ' + Math.sin(a) * r; } I.shape(d + 'Z', '#ffd23f', 9); eye(-26, -8, 15, [-.5, .6], u > S.react + .4 ? 1 : .7); eye(28, -8, 15, [-.5, .6], u > S.react + .4 ? 1 : .7); snap ? I.oval(0, 28, 12, 14, INK, 0) : I.line([[-16, 24], [0, 32], [16, 24]], 6); }, 1, sw + slip * .002 + f * .5); },
    },
    // не хватило одного носка: до границы оставался ровно один
    sock: {
      pose: u => { const r = ease(at(u, .8, S.hit)), t = at(u, S.hit, S.go); return { x: -56, y: lerp(250, 80, r) - Math.sin(Math.min(1, t * 1.2) * Math.PI / 2) * 34 + drop(u), rot: -.5 + t * .1 + Math.max(0, u - S.go) * .6, stretch: t && u < S.go ? .07 + wob(18) * .006 : 0, look: [.9, -1], flame: 1 - at(u, S.react + .5, S.go) }; },
      back() { const y = -410; g.fillStyle = '#0d0820'; g.fillRect(-3000, -3000, 6000, 3000 + y); for (let i = 0; i < 26; i++) { g.fillStyle = '#fff6d8'; g.beginPath(); g.arc((rnd(i, 1) - .5) * 1500, y - 20 - rnd(i, 2) * 700, 3 + rnd(i, 3) * 3, 0, TAU); g.fill(); } g.setLineDash([46, 26]); I.line([[-3000, y], [3000, y]], 10, '#ffffff'); g.setLineDash([]); },
      front(u) { // столбик из носков и пустое место наверху
        const a = .55 + .45 * (o.calm ? 1 : Math.sin(Crash.live * 3) * .5 + .5); for (let i = 0; i < 9; i++) long(352, -258 + i * 142, HUE[i % 3]); g.globalAlpha = a; g.setLineDash([13, 10]); long(352, -400, null); g.setLineDash([]); g.globalAlpha = 1; },
    },
  };
  const LONG = 'M-25 0H25V82L56 98Q72 112 56 128Q46 138 24 132L-10 122Q-25 116 -25 98Z', long = (x, y, c) => I.put(x, y, () => { if (!c) { I.pen(8, '#ffd45e'); g.stroke(new Path2D(LONG)); return; } I.shape(LONG, c, 6); I.line([[-22, 24], [22, 24]], 10, '#fffaf0'); I.line([[-22, 54], [22, 54]], 10, '#fffaf0'); });
  function sStop(u) {
    const q = WAY[now().stop] || WAY.lamp, { w, h } = K, last = now().stop === 'sock'; air(now().high); local(() => q.back?.(u)); ruler(now().high, { end: last ? 999 : undefined, num: false }); if (q.under) shade1(q.dark(u), w, h), local(() => q.back?.(u)); local(() => { vessel(q.pose(u)); q.front?.(u); }); if (!q.under && q.dark) shade1(q.dark(u), w, h);
    ruler(now().high, { only: true });
    if (q.puffs?.(u)) local(() => { for (let i = 0; i < 3; i++) { const f = o.calm ? .3 + i * .25 : (u * .5 + i / 3) % 1; g.globalAlpha = Math.sin(f * Math.PI); I.oval(190 + f * 120, -150 + drop(u) - f * 230, 15 + f * 26, 15 + f * 26, '#ffffff', 5); } g.globalAlpha = 1; });
  }
  const shade1 = (a, w, h) => { if (a <= 0) return; K.flat(); g.fillStyle = '#1d1740'; g.globalAlpha = a; g.fillRect(0, 0, w, h); g.globalAlpha = 1; };

  // ---- вниз: линейки нет, только небо светлеет, а снизу подходит другой остров ----
  function sFall(u) {
    const q = u / C.LEN.fall, e = q * q, H = now().high * (1 - e), { w, h } = K; K.flat(); const c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, tint(H + 110)); c.addColorStop(1, tint(Math.max(0, H - 110))); g.fillStyle = c; g.fillRect(0, 0, w, h); stars(clamp((H - 560) / 240, 0, 1)); const r = Math.max(w, h) * lerp(.16, .95, e); A.planet(g, w * .5, h * lerp(1.02, 1.1, e) + r * .62, r, 0, E.next); I.start(g);
    for (let i = 0; i < 3; i++) { const y = lerp(1.25, -.35, clamp(e * 1.5 - i * .28, 0, 1)) * h; if (y < h * 1.2) A.cloud(g, w * [.12, .88, .2][i], y, Math.min(w, h) / 560, '#ffffff', '#eef8ff'); }
    local(() => vessel({ y: lerp(-380, 60, ease(at(u, 0, 1.4))), rot: .5 + Math.sin(u * 1.6) * .24, flame: 0, look: [.3, 1], hop: 14 + Math.abs(wob(7)) * 10, lost: now().stop === 'bird' ? 'button' : null })); const d = at(u, C.FALL.dark, C.LEN.fall); if (d) { K.aim({ x: 690, y: TOWN.WRECK.y - 20, w: 420, h: 330 }); K.dust(d * .3); }
  }

  // ---- последний старт ----
  // Носок на носу. out: насколько ещё не надели
  function nose(out = 0) { I.put(out * 330, -out * 40, () => { const d = 'M226 -92Q322 -74 384 -26Q430 10 462 -26Q494 -62 522 -36Q540 2 494 46Q440 92 380 54Q320 92 226 98Z', p = new Path2D(d); I.start(g); I.shape(d, '#fffaf0', 0); g.save(); g.clip(p); for (let i = 0; i < 9; i++) I.rect(226 + i * 35, -110, 35, 230, 0, HUE[i % 3], 0); g.restore(); I.shape(d, null, 6.5); }, 1, out * .2); }
  // Граница: выше неё всё настоящее. Корабль проходит её носом вверх, черта идёт по нему сверху вниз
  const quiet = () => { const { w, h } = K; K.flat(); g.fillStyle = '#0d0820'; g.fillRect(0, 0, w, h); stars(1); };
  function sEdge(u) {
    const { w, h } = K, b = box(), q = ease(at(u, C.EDGE.in, C.EDGE.out)), y0 = b.y - 250 * b.k, y1 = b.y + 210 * b.k, Y = u < C.EDGE.in ? lerp(-30, y0, ease(u / C.EDGE.in)) : lerp(y0, y1, q) + ease(at(u, C.EDGE.out, C.LEN.edge)) * (h - y1 + 60), sway = wob(1.1) * 5; quiet(); local(() => { g.translate(0, sway); A.ship(g, { t: Crash.live, flame: 1 }); I.start(g); });
    g.save(); K.flat(); g.beginPath(); g.rect(0, Y, w, h - Y + 9); g.clip(); air(905); local(() => { g.save(); g.translate(0, sway); vessel({ look: [0, -1], hop: 0 }); g.restore(); }); g.restore(); K.flat(); const s = g.createLinearGradient(0, Y - 34, 0, Y + 34); s.addColorStop(0, '#ffffff00'); s.addColorStop(.5, '#ffffffcc'); s.addColorStop(1, '#ffffff00'); g.fillStyle = s; g.fillRect(0, Y - 34, w, 68); g.fillStyle = '#ffffff'; g.fillRect(0, Y - 2, w, 4);
  }
  // Рубка: сначала граница проходит по экрану, потом трое говорят, и слова встают на место вместе с лицами
  const IDS = ['kisel', 'valenok', 'glaz'], PX = [-163, 62, 184], BX = -58; let turned = {};
  function telly() { // телевизор вместо лобового стекла
    const W = 472, X = -226, Y = -620; I.line([[-60, Y - 20], [-170, Y - 190]], 11); I.line([[60, Y - 20], [150, Y - 210]], 11); g.fillStyle = '#c98a4b'; g.beginPath(); g.roundRect(X - 46, Y - 40, W + 170, 682, 40); g.roundRect(X + 8, Y + 8, W - 16, 574, 60); g.fill('evenodd'); I.rect(X - 46, Y - 40, W + 170, 682, 40, null, 7); I.rect(X + 8, Y + 8, W - 16, 574, 60, '#8fd8c4', 7); for (const y of [-470, -340, -210]) I.line([[X + 30, y], [X + W - 30, y]], 7, '#a9e6d6'); I.put(20, -330, () => { I.shape('M-74 0Q-20 -58 50 -14L92 -46V46L50 14Q-20 58 -74 0Z', '#ff9f6b', 7); I.oval(-36, -8, 9, 9, INK, 0); }, 1, wob(1.2) * .06); for (const y of [-520, -430]) { I.oval(302, y, 28, 28, '#fff3c4', 6); I.line([[302, y - 20], [302, y]], 7); } // единственный канал: рыба
  }
  const pickle = () => I.put(-176, -124, () => { I.rect(-46, 0, 92, 9, 4, '#8d9cc4', 4); I.rect(-30, -92, 60, 92, 14, '#d8f4ffcc', 5); I.shape('M-15 -66Q0 -84 15 -66Q21 -36 13 -12Q0 -2 -13 -12Q-21 -36 -15 -66Z', '#6fbf4a', 4.5); I.oval(-6, -46, 3.6, 3.6, INK, 0); I.oval(7, -46, 3.6, 3.6, INK, 0); I.rect(-34, -104, 68, 15, 5, '#e8472b', 4.5); }), chip = () => I.put(-176, -124, () => { I.rect(-46, 0, 92, 9, 4, '#8d9cc4', 4); I.rect(-42, -78, 84, 66, 9, '#f4f8ff', 5); I.rect(-32, -68, 64, 42, 5, '#1f5c98', 4); I.line([[-22, -48], [-8, -48], [-1, -58], [7, -38], [13, -48], [22, -48]], 4, '#7fe0c8'); I.rect(-20, -12, 40, 12, 3, '#a9b8d8', 4.5); });
  function sCabin(u) {
    const B = C.CABIN, line = lerp(-700, 30, ease(at(u, B.in, B.glass))), br = 1 + wob(2) * .008; K.room(0, 0); g.save(); g.beginPath(); g.roundRect(-218, -612, 456, 574, 40); g.clip(); g.fillStyle = '#0d0820'; g.fillRect(-226, -620, 472, 590); for (let i = 0; i < 30; i++) { g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(-226 + rnd(i, 4) * 472, -620 + rnd(i, 5) * 580, 1.5 + rnd(i, 6) * 1.6, 0, TAU); g.fill(); } g.restore(); I.start(g);
    if (line < 20) { g.save(); g.beginPath(); g.rect(-1400, line, 2800, 1500); g.clip(); telly(); g.restore(); if (line > -690) { g.fillStyle = '#ffffffb0'; g.fillRect(-1400, line - 3, 2800, 6); } }
    const p = at(u, B.pickle, B.pickle + .5); p > .25 ? chip() : pickle(); A.puff(g, -176, -168, 54, p, '#fff4fa'); I.start(g); A.button(g, BX, 0, 0, 1);
    IDS.forEach((id, i) => { if (Crash.say?.who === id && Crash.say.share >= 1 && !turned[id]) turned[id] = Crash.live + .001; if (u > C.CABIN.talk + C.CABIN.gap * 2 + .5 && !Crash.say) turned[id] ||= Crash.live + .001; const s = turned[id] ? o.calm ? 9 : Crash.live - turned[id] : -1 /* без движения часы сцены стоят: человек встаёт на место сразу */, who = IDS.indexOf(Crash.say?.who), look = who >= 0 && who !== i ? [Math.sign(PX[who] - PX[i]), 0] : who === i ? [0, 0] : s >= 0 ? [i === 0 ? .6 : -.4, -.8] : [.1, -.7]; if (s >= 0) { K.human(id, { x: PX[i], y: 0, sq: br * (o.calm ? 1 : .75 + .25 * pop(s / .35)), look, brow: s < 1.4 ? .5 : 0, mouth: 'smile', dome: [0, 0] }); A.puff(g, PX[i], -60, 84, o.calm ? 1 : s / .6, '#fff4fa'); I.start(g); } else K.pet(i, { x: PX[i], y: 4, k: 1.3, sq: br, look, bump: E.marks ? 1 : 0, bumps: E.marks }); });
  }
  // Тишина: маленький ровный корабль, впереди то, куда летели
  function sHush(u) { const { w, h } = K, tall = h > w, q = ease(at(u, 0, C.LEN.hush)), k = Math.min(w, h) / (tall ? 1150 : 1250); quiet(); const r = Math.min(w, h) * (tall ? .2 : .19) * lerp(.86, 1.05, q) / 100; A.target(g, w * (tall ? .6 : .72), h * (tall ? .27 : .42), r * 100, at(u, C.HUSH.in, C.HUSH.in + 1)); g.save(); K.flat(); g.translate(w * lerp(tall ? .24 : .2, tall ? .42 : .38, q), h * lerp(tall ? .82 : .7, tall ? .66 : .58, q)); g.rotate(tall ? -.9 : -.24); g.scale(k, k); A.ship(g, { t: Crash.live, flame: 1 }); g.restore(); I.start(g); const a = 1 - at(u, 0, .7); if (a) { g.globalAlpha = a; g.fillStyle = '#0d0820'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; } }
  // Трое стоят ровно и смотрят вперёд. Взгляд опускается, и у одной из-под штанины торчит полосатый носок
  function sSock(u) {
    const Q = C.SOCK, d = ease(at(u, Q.down, Q.feet)), { w, h } = K, wide = lerp(w > h ? 430 : 330, 78, d), up = pop(at(u, Q.lift, Q.lift + .5)), tap = u > Q.lift + .7 && u < Q.lift + 1.7 && !o.calm ? Math.abs(Math.sin((u - Q.lift - .7) * Math.PI * 2)) * .16 : 0, X = [-92, 0, 92];
    K.flat(); g.fillStyle = '#cad5ea'; g.fillRect(0, 0, w, h); K.shot({ x: lerp(0, 104, d), y: lerp(-74, -19, d), w: wide, h: wide * (h > w ? .8 : .44) }); I.start(g); g.fillStyle = '#dfe7f5'; g.fillRect(-1400, -900, 2800, 902); g.fillStyle = '#cad5ea'; for (const x of [-210, 0, 210]) g.fillRect(x - 5, -900, 10, 902); g.fillStyle = '#f4f8ff'; g.fillRect(-1400, 0, 2800, 900); g.fillStyle = '#2f9fa6'; g.fillRect(-1400, 6, 2800, 6); I.line([[-1400, 0], [1400, 0]], 4);
    IDS.forEach((id, i) => K.human(id, { x: X[i], y: 0, look: [0, -.4], mouth: 'flat', sq: 1 + wob(1.6) * .006 })); I.start(g); // носок: между ботинком и штаниной
    I.put(X[2] + 14, -12, () => { const top = -5 - up * 15; g.save(); g.beginPath(); g.rect(-9, top, 18, -top + 2); g.clip(); for (let i = 0; i < 6; i++) I.rect(-7.5, -26 + i * 4.6, 15, 4.7, 0, HUE[i % 3], 0); g.restore(); if (up > .05) { I.line([[-7.5, top], [-7.5, 0]], 2.6); I.line([[7.5, top], [7.5, 0]], 2.6); I.rect(-9.5, top - 5, 19, 6.5, 2.5, '#dd8a00', 2.8); } }, 1, tap * .2); shade1(ease(at(u, Q.dark, C.LEN.sock)), w, h);
  }
  // Титры: короткие карточки, ничего не едет
  function sCredits(u) {
    const { w, h } = K, L = C.LEN.credits / C.CARDS, i = Math.min(C.CARDS - 1, Math.floor(u / L)), q = u - i * L, a = Math.min(1, at(q, .05, .5), 1 - at(q, L - .4, L - .05)), c = LINES.credits.cards[i], sum = o.sum || {}; quiet(); g.globalAlpha = o.calm ? 1 : a; g.fillStyle = '#fff6d8'; g.textAlign = 'center'; g.textBaseline = 'middle'; const W = Math.min(w * .86, 640), put = (t, y, px, big) => { do g.font = `${big ? 900 : 500} ${px}px Bitter,Georgia,serif`; while (g.measureText(t).width > W && --px > 12); g.fillStyle = big ? '#ffd45e' : '#fff6d8'; g.fillText(t, w / 2, y); }, head = Math.min(w * .1, 52, h * .13), body = Math.min(w * .058, 27, h * .075), pals = c[1] === '{pals}' ? sum.pals || [] : null, NAMES = { darner: 'Штопальщики', paper: 'Бумажный капитан', tin: 'Заводная команда' }, list = c[1] === '{isles}' ? pack(sum.isles || [], W, body) : pals ? pals.length ? pals.map(k => NAMES[k]) : ['все, кто проснулся'] : c.slice(1).map(t => t.replace(/\{(\w+)\}/g, (_, k) => (sum[k] ?? 0).toLocaleString('ru'))), H = head * 1.5 + list.length * body * 1.5, pk = pals?.length ? Math.min(w / pals.length * .86, h * .2, 190) / 440 : 0, y = h * .5 - H / 2 + 230 * pk; put(c[0], y + head * .6, head, true); list.forEach((t, n) => put(t, y + head * 1.7 + n * body * 1.5, body));
    if (pk) { const k = pk, top = y - 575 * k; pals.forEach((id, n) => { g.save(); g.translate(w / 2 + (n - pals.length / 2) * 470 * k, top); g.scale(k, k); SeamArt.face(g, id, { t: Crash.live, calm: o.calm, up: 1 }); g.restore(); }); } // портреты стоят над именами
    if (i === 2 && sum.slick) { const side = w > h * 1.3, k = side ? Math.min(w / 1100, h / 420, 1) : Math.min(w / 430, h / 760, 1), low = side ? h * .5 + 100 * k : y + H + 175 * k; if (low < h - 8) { g.save(); g.translate(side ? w * .16 : w / 2, low); g.scale(k, k); MobArt.ALL.slick(g, { still: true }); g.restore(); } } g.globalAlpha = 1; // Гладкие летели с нами: стоят под карточкой «В полёте», молча
  }
  function pack(l, W, px) { g.font = `500 ${px}px Bitter,Georgia,serif`; const out = ['']; for (const [i, t] of l.entries()) { const s = t + (i < l.length - 1 ? ',' : ''), n = out.at(-1) ? out.at(-1) + ' ' + s : s; if (g.measureText(n).width > W) out.push(s); else out[out.length - 1] = n; } return out; }
  return { use, ctx, nose, WAY, reset() { turned = {}; }, scenes: { up: sUp, stop: sStop, fall: sFall, edge: sEdge, cabin: sCabin, hush: sHush, sock: sSock, credits: sCredits } };
})();
