// Вступление «Крушение»: рисует crash-plan.js на своём холсте поверх города и озвучивает. О сохранении не знает: в конце зовёт done.
// Crash.play({ view, home, finale, calm, mute, onMute, short, done }). Первые семь кадров закрывают город, последние три идут прямо на его карте:
// камеру двигает сцена, шлюпку и землю рисует сам город, поэтому шва в конце нет.
// Тот же проигрыватель крутит и отлёт (sail.js): reel: { plan, label, scenes, sounds, open, before, hide, end, close }, from: с какой секунды начать. Crash.on значит «идёт сцена», любая. Crash.kit: холст, камера и рубка для других сцен.
// Реплики: plan.CUES говорит, какая и когда, слова берутся из say(key) сцены (lines.js), облачко рисует speech.js. Пока реплику читают, время сцены доходит до hold и стоит, а всё живое дышит по часам S.live. Нажатие листает, сама она уходит не раньше Say.auto.
// home: город стоит, камера в конце покажет его весь. short: пересмотр, долгое нажатие закрывает сразу, без названия. done(skipped) один раз. Crash.stop(): закрыть молча.
const Crash = (() => {
  const C = CrashPlan, A = CrashArt, { T, ease, at, lerp, clamp, back: pop, rnd } = C, TAU = Math.PI * 2, HOLD = 700, TAP = 420; // мс: сколько держать, чтобы пропустить всё, и сколько длится нажатие
  const IDS = ['kisel', 'valenok', 'glaz'], WY = TOWN.WRECK.y /* сцена у корабля привязана к нему */, MARK = [[572, WY + 76], [737, WY + 74], [655, WY + 82]], SUIT = ['#ff6fae', '#5fc6fb', '#ffd23f'];
  const S = { on: false, t: 0, live: 0, say: null, heads: {}, ms: [], play, stop, seek, go, line }; let el, cv, g, w, h, dpr, o, raf, was, snd, slow = 0, cam = null, press = null, rate = 1, sky = null, stars = null, plotFree = true, reel = null, talk = null, cue = null, li = 0, rush = 0, alone = true; // talk: облачко, cue: какая реплика на экране, li: следующая по счёту, rush: догоняем её конец, alone: игрок листает пальцем, а не клавишами: реплика может уйти сама

  // ---- холст и камера ----
  function size() { lay = null; const r = cv.getBoundingClientRect(); w = r.width || innerWidth; h = r.height || innerHeight; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); sky = null; }
  // Кадр: середина x, y и что должно влезть. foot: на какой доле высоты держать y, если экран высокий
  function shot(c, calmShake = 0, foot = .5) { const z = Math.min(w / c.w, h / c.h), k = o.calm ? 0 : calmShake; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.translate(w / 2 + Math.sin(S.live * 47) * k * z, h * foot + Math.cos(S.live * 41) * k * .8 * z); g.scale(z, z); g.translate(-c.x, -c.y); return z; }
  const go2 = (a, b, q) => ({ x: lerp(a[0], b[0], q), y: lerp(a[1], b[1], q), w: a[2] * (b[2] / a[2]) ** q, h: a[3] * (b[3] / a[3]) ** q });
  const flat = () => g.setTransform(dpr, 0, 0, dpr, 0, 0), grad = (...c) => { const q = g.createLinearGradient(0, 0, 0, h); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
  function space(dx = 0, dy = 0) {
    sky ||= { space: grad('#1d1740', '#33265f', '#4b3a86'), pink: grad('#6f4fb0', '#c86fc0', '#ff9fc0', '#ffd9b0') }; flat(); g.fillStyle = sky.space; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const d = .3 + rnd(i, 3) * .7, x = ((rnd(i, 1) * w * 1.1 + dx * d) % (w * 1.1) + w * 1.1) % (w * 1.1), y = ((rnd(i, 2) * h * 1.1 + dy * d) % (h * 1.1) + h * 1.1) % (h * 1.1), r = .8 + d * 1.6; g.fillStyle = i % 7 ? '#fff6d8' : '#ffd1ea'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  }
  const wob = k => o.calm ? 0 : Math.sin(S.live * k); // всё, что само качается, в спокойном варианте стоит

  // ---- кто говорит ----
  // Запомнить, где на экране макушка: туда смотрит хвостик облачка. side: облачко под ним. lim: правее этого места облачку нельзя, считая от середины экрана
  function mark(id, x, y, side, lim) { const m = g.getTransform(); S.heads[id] = { x: (m.a * x + m.c * y + m.e) / dpr, y: (m.b * x + m.d * y + m.f) / dpr, side, lim: lim === undefined ? undefined : w / 2 + lim }; }
  const FACES = { calm: {}, warm: { mouth: 'smile', brow: .15 }, wow: { brow: 1 }, firm: { brow: 0 }, sly: { mouth: 'smile', brow: .5 }, sleepy: { open: .45 } }, speaks = id => S.say?.who === id, chat = () => !o.calm && S.say && S.say.age < S.say.talk; // chat: губы ещё двигаются
  function human(id, p) { // человек с репликой: лицо из таблицы, губы шевелятся
    if (speaks(id)) { const f = FACES[S.say.face] || {}; p = { ...p, ...f, mouth: chat() && Math.sin(S.live * 15) > 0 ? 'o' : f.mouth || 'flat', nod: (p.nod || 0) + (chat() ? Math.sin(S.live * 5) * .035 : 0) }; } A.man(g, id, p); const k = p.k || 1; mark(id, p.x + (p.lean || 0) * 120 * k, p.y + (A.MEN[id].head - (p.dome === null || p.dome === undefined ? 32 : 41)) * k);
  }
  function pet(i, p, ground = p.y) { // мохнатик с репликой: подпрыгивает на каждом слове
    const id = IDS[i]; if (speaks(id) && chat()) { const q = Math.sin(S.live * 13); p = { ...p, sq: (p.sq ?? 1) + q * .035, rot: (p.rot || 0) + Math.sin(S.live * 6.5) * .05 }; } A.mon(g, World.HEROES[i], { ...p, ...(speaks(id) && S.say.face === 'sleepy' ? { open: .5 } : {}) }); mark(id, p.x, ground - 92 * (p.k || 1));
  }
  function extra(id, key, p) { const q = speaks(id) && chat() ? Math.sin(S.live * 13) : 0; A.folk(g, key, { ...p, sq: (p.sq ?? 1) + q * .035, rot: q * .05 }); mark(id, p.x, p.y - 92 * (p.k || 1)); } // любой другой житель
  const toward = (x, xs, far = 1) => { const i = IDS.indexOf(S.say?.who); return i < 0 || xs[i] === x ? null : [Math.sign(xs[i] - x) * far, 0]; }; // куда повернуться, чтобы слушать

  // ---- 1. космос: ровные ряды спящих, потом весь корабль и впереди планета, к которой он летит ----
  function sSpace(u) {
    const q = ease(at(u, 1.4, 3)), tall = h > w, turn = tall ? -.62 * q : 0, [px, py, pr] = tall ? [212, -560, 160] : [560, -90, 122]; space(-u * 26 - q * 60); const c = go2([-150, 0, 300, 250], tall ? [30, -190, 820, 1240] : [165, 0, 1180, 560], q); c.x += Math.min(u, 1.9) * 26 * (1 - q); const z = shot(c);
    A.target(g, px, py, pr, at(u, 2.5, 2.9)); g.save(); g.translate(0, wob(1.1) * 4 + (tall ? q * 60 : 0)); g.rotate(turn); A.ship(g, { t: S.live, flame: 1 }); mark('glaz', 262, tall ? -76 : -58, 'above', tall ? undefined : (px - pr - 34 - c.x) * z); g.restore();
  }

  // ---- 2 и 3. рубка ----
  function room(t, tilt) {
    const z = shot({ x: 10, y: 0, w: 470, h: 262 }, 0, h > w ? .66 : .9); g.rotate(tilt); // tilt: наклон. Во вступлении за стеклом планета, к которой летят, при отлёте своя картинка поверх
    g.fillStyle = '#dfe7f5'; g.fillRect(-1400, -1600, 2800, 1700); g.fillStyle = '#cad5ea'; for (const x of [-700, -460, 480, 720]) g.fillRect(x, -1600, 12, 1600);
    // лобовое стекло: там звёзды и планета, куда все летят
    g.fillStyle = '#271d52'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.roundRect(-226, -620, 472, 590, 46); g.fill(); g.save(); g.clip(); g.fillStyle = '#fff6d8'; for (let i = 0; i < 44; i++) { g.beginPath(); g.arc(-226 + rnd(i, 4) * 472, -620 + rnd(i, 5) * 600, 1.4 + rnd(i, 6) * 1.9, 0, TAU); g.fill(); } if (reel === INTRO) h > w ? A.target(g, 110, -480, 66 + t * .8) : A.target(g, 32, -198, 27 + t * .2); /* на лежачем экране от окна виден только низ */ else A.planet(g, 150, -440 - tilt * 300, 88, S.t); g.restore(); g.lineWidth = 14; g.strokeStyle = '#f4f8ff'; g.beginPath(); g.roundRect(-226, -620, 472, 590, 46); g.stroke(); g.lineWidth = 4.5; g.strokeStyle = INK; for (const d of [-8, 8]) { g.beginPath(); g.roundRect(-226 - d, -620 - d, 472 + 2 * d, 590 + 2 * d, 46 + d); g.stroke(); }
    // пульт
    g.fillStyle = '#8fa3cf'; g.beginPath(); g.roundRect(-262, -52, 544, 60, 12); g.fill(); g.stroke(); for (let i = 0; i < 17; i++) { g.fillStyle = ['#7fe0c8', '#ffd23f', '#fffaf0'][i % 3]; g.beginPath(); g.arc(-240 + i * 31, -30, 6, 0, TAU); g.fill(); g.lineWidth = 3; g.stroke(); }
    // под полом спят остальные: видно, за кого отвечает кнопка
    g.fillStyle = '#f4f8ff'; g.fillRect(-1400, 8, 2800, 1400); g.fillStyle = '#2f9fa6'; g.fillRect(-1400, 14, 2800, 9); g.lineWidth = 5; g.beginPath(); g.moveTo(-1400, 8); g.lineTo(1400, 8); g.stroke();
    for (let r = 0; r < 4; r++) for (let i = -8; i < 9; i++) A.sleeper(g, 10 + i * 78, 72 + r * 82, 30, i + 40 + r * 3); return z;
  }
  function gauge(x, y, tilt, bad) { // прибор над кнопкой: кораблик ровно или носом вниз
    g.save(); g.translate(x, y); g.fillStyle = bad ? '#ffb0a8' : '#c9f2d8'; g.strokeStyle = INK; g.lineWidth = 4.5; g.beginPath(); g.arc(0, 0, 32, 0, TAU); g.fill(); g.stroke(); g.lineWidth = 2.5; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(-29, 0); g.lineTo(29, 0); g.stroke(); g.setLineDash([]); g.rotate(tilt); g.fillStyle = '#fff'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(-20, -8); g.lineTo(8, -8); g.quadraticCurveTo(22, -6, 24, 0); g.quadraticCurveTo(22, 6, 8, 8); g.lineTo(-20, 8); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#e8472b'; g.beginPath(); g.moveTo(-14, -8); g.lineTo(-22, -18); g.lineTo(-20, -8); g.fill(); g.stroke(); g.restore();
  }
  function alarm(x, y, on) { // лампа тревоги. Горит ровно и только дышит: ничего не мигает
    const k = on * (o.calm ? 1 : .85 + .15 * Math.sin(S.t * 5)); if (on) { const q = g.createRadialGradient(x, y, 10, x, y, 120); q.addColorStop(0, '#ff3b3bb0'); q.addColorStop(1, '#ff3b3b00'); g.globalAlpha = k; g.fillStyle = q; g.beginPath(); g.arc(x, y, 120, 0, TAU); g.fill(); g.globalAlpha = 1; }
    g.strokeStyle = INK; g.lineWidth = 4.5; g.fillStyle = on ? '#ff4b4f' : '#c98a94'; g.beginPath(); g.moveTo(x - 20, y + 16); g.lineTo(x - 20, y - 4); g.arc(x, y - 4, 20, Math.PI, 0); g.lineTo(x + 20, y + 16); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#57506e'; g.beginPath(); g.roundRect(x - 27, y + 14, 54, 12, 4); g.fill(); g.stroke(); if (on) { g.strokeStyle = '#ffd0d0'; g.lineWidth = 4; g.beginPath(); g.arc(x, y - 4, 11, 3.5, 4.6); g.stroke(); }
  }
  const BX = -62, PX = [-163, 76, 190]; // кнопка и трое
  function sCabin(u, t) { // трое работают молча и всерьёз. Потом загорелась лампа
    const on = at(u, C.ALARM, C.ALARM + .12), wow = u > C.ALARM + .18, all = S.say && ({ crew: [0, 1] })[S.say.key], ear = i => all || (S.say?.who === IDS[i] ? [S.say.key === 'apple' || S.say.key === 'kasha' ? (i === 2 ? -.6 : .6) : i === 0 ? .9 : -.8, S.say.key === 'apple' ? -.8 : 0] : toward(PX[i], PX)), /* 81 спящий внизу: на них и смотрят */ br = 1 + wob(2) * .008, turn = Math.sin(at(u, .5, 1.1) * Math.PI) * .09; room(t, 0); gauge(BX, -214, 0, false); alarm(128, -226, on);
    A.button(g, BX, 0, 0, 1);
    human('glaz', { x: PX[2], y: 0, sq: br, look: wow ? [-.8, -1] : ear(2) || [-.6, -.5], brow: wow ? .6 : 0, dome: [0, 0], L: wow ? undefined : [-44, -58 - turn * 40] });
    human('valenok', { x: PX[1], y: 0, sq: br, look: wow ? [.5, -1] : ear(1) || [-.5, .7], brow: wow ? .6 : 0, dome: [0, 0], L: wow ? undefined : [-48, -50 - turn * 60] });
    human('kisel', { x: PX[0], y: 0, sq: br, lean: .03, look: wow ? [1, -1] : ear(0) || [.8, .5], brow: wow ? .6 : 0, dome: [0, 0], R: [BX - PX[0] - 6, -84], over: true }); // рука лежит на кнопке
  }
  function sPass(u, t) {
    const E = C.PASS, up = C.up(t), see = u > E.see, arm = (t0, to, rest) => { const q = pop(at(u, t0, t0 + .22)) * (1 - ease(at(u, E.proud, E.proud + .3))); return [lerp(rest[0], to[0], q), lerp(rest[1], to[1], q)]; }, pt = t0 => u > t0 + .05 && u < E.proud + .1, nod = t0 => Math.sin(at(u, t0, t0 + .4) * Math.PI) * .12, ready = u > E.proud + .25 && !see;
    room(t, 0); gauge(BX, -214, up * .1, up > .6); alarm(128, -226, 1);
    const L0 = [-43, -34], R0 = [43, -34], off = at(u, E.off - .35, E.off), sq = 1 + wob(2) * .008 + (ready ? .02 : 0), look = a => see ? a : ready ? [0, -.2] : null, br = see ? pop(at(u, E.see + .25, E.see + .45)) : 0;
    const press1 = [BX - PX[0] - 6, -84], kR = u < E.off ? [lerp(press1[0], 62, off), lerp(press1[1], -112, off)] : arm(E.k, [76, -128], [43, -34]);
    A.button(g, BX, 0, up, 1);
    human('glaz', { x: PX[2], y: 0, sq, nod: nod(E.g), look: look([-1, .5]) || (u < 1 ? [0, -.1] : u < E.g ? [-.8, 0] : [-1, .1]), brow: br || (u > E.v && u < E.g ? .4 : 0), dome: [0, 0], L: arm(E.g, [-88, -104], [-35, -34]), pL: pt(E.g) });
    human('valenok', { x: PX[1], y: 0, sq, nod: nod(E.v), look: look([-1, .6]) || (u < 1 ? [.6, -.9] : u < E.v ? [-.9, 0] : [1, 0]), brow: br || (u > E.k && u < E.v ? .5 : 0), dome: [0, 0], L: L0, R: arm(E.v, [78, -90], R0), pR: pt(E.v) });
    human('kisel', { x: PX[0], y: 0, sq, nod: nod(E.k), look: look([1, .6]) || (u < E.off - .1 ? [1, -.9] : [.9, 0]), brow: br || (u > E.g && u < E.proud ? .5 : 0), dome: [0, 0], R: u < E.off ? kR : arm(E.k, [76, -128], [u < E.k ? 62 : 43, u < E.k ? -112 : -34]), pR: pt(E.k), over: u < E.off });
  }

  // ---- 4. носом вниз: мимо своей планеты, на чужую ----
  function sFall(u) {
    const F = C.FALL, tip = ease(at(u, F.tip, F.tip + .85)), a = tip * 1.2, d = Math.max(0, u - 1.35), dy = d * d * 520, port = h > w; space(-60, -dy * .35); shot({ x: 0, y: 0, w: 860, h: 620 }, tip > .5 ? 3 : 0, .46);
    A.target(g, (port ? 190 : 400) + tip * (port ? 60 : 20), (port ? -430 : -200) - tip * (port ? 60 : 10) - dy * .2, port ? 92 : 62, 1 - at(u, F.tip, F.tip + .5)); A.planet(g, port ? 60 : 110, (port ? 900 : 660) - dy * (port ? .5 : .25), port ? 400 : 380, S.t); const X = d * 60, Y = dy * .3, loc = (x, y) => [X + x * Math.cos(a) - y * Math.sin(a), Y + x * Math.sin(a) + y * Math.cos(a)], [hx, hy] = loc(118, 14);
    g.save(); g.translate(X, Y); g.rotate(a); A.ship(g, { t: S.live, flame: u < F.off ? 1 : Math.max(0, 1 - (u - F.off) * 5), hole: pop(at(u, F.hole, F.hole + .2)) }); g.restore();
    for (let i = 0; i < 13; i++) { const s = u - F.hole - .04 - i * .075; if (s < 0) continue; const side = -170 + (i * 5 % 13) * 42 + rnd(i, 1) * 40, x = hx + side * s * 1.25, y = hy - (300 + rnd(i, 2) * 240) * s + 90 * s * s; A.pod(g, x, y, s * (2 + rnd(i, 3) * 3) * (i % 2 ? 1 : -1), 1.15 * pop(s / .2), i); } // капсулы сыплются, как семечки
    A.puff(g, -400, 0, 34, at(u, F.off + .05, F.off + .6), '#cfc6dc'); A.puff(g, hx, hy, 74, at(u, F.hole - .05, F.hole + .55), '#fffaf0');
  }

  // ---- 5. планета трогает вещи ----
  function sChange(u, t) {
    let i = C.SHOTS.findLastIndex(s => u >= s); const q = u - C.SHOTS[i], tc = C.TOUCH, rot = .42 + wob(9) * .012, loc = (x, y) => [x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot)];
    space(); flat(); g.fillStyle = sky.pink; g.fillRect(0, 0, w, h);
    const aim = [loc(-60, -170), loc(-330, 0), [-60, -250]][i], room = [[330, 310], [420, 330], [820, 930]][i]; shot({ x: aim[0], y: aim[1], w: room[0], h: room[1] }, 2.5);
    const far = (n, k, sp, seed) => { const W = Math.max(room[0], room[1] * w / h) * 1.5 + 300, H = Math.max(room[1], room[0] * h / w) * 1.3 + 260; for (let j = 0; j < n; j++) { const x = aim[0] + (rnd(j, seed) - .5) * W, y = aim[1] + H / 2 - ((rnd(j, seed + 1) * H + u * sp) % H); A.cloud(g, x - (aim[1] - y) * .2, y, k * (.7 + rnd(j, seed + 2) * .6), '#f7a3d2', '#ffc4e2'); } }; far(9, i > 1 ? 1.1 : .6, 430, 11);
    if (i >= 2) { const k2 = C.turned(t, 2), a0 = loc(-150, -98), open = pop(at(q, 0, .22)); g.save(); g.translate(a0[0], a0[1]); g.rotate(.06 + wob(3) * .03); g.translate(0, -196 * open * 1.45); if (k2 < .5) A.chute(g, 0, 0, 1.45 * open * (1 - k2 * .6), wob(8)); else A.rug(g, 0, 0, 1.45 * (.75 + .25 * pop((k2 - .5) * 2)), o.calm ? .4 : S.live); g.restore(); }
    g.save(); g.rotate(rot); A.ship(g, { t: o.calm ? .7 : S.live, lamp: C.turned(t, 0), wash: C.turned(t, 1), hole: 1, flame: i === 1 && q < tc ? .55 : 0 }); g.restore();
    // облако налетело, пуф, и вещь уже другая
    const hit = [loc(-60, -170), loc(-340, 0), [-250, -430]][i]; { const s = [1.0, 1.05, 2.6][i], d = (q - tc) * [620, 680, 1500][i]; A.cloud(g, hit[0] + d * .55 * -1, hit[1] - d, s); A.puff(g, hit[0], hit[1], [92, 110, 250][i], at(q, tc - .04, tc + .5), '#ffc4e2'); }
    if (i < 2) far(3, .5, 760, 31);
  }

  // ---- 6. трое в шлюпку. Остальные спят и остаются ----
  const HX = 118, HY = -98; // люк в стене
  function sBoat(u, t) { const B = C.BOAT; u < B.cut ? hatch(u) : drop(u - B.cut, t); }
  function hatch(u) {
    const B = C.BOAT, shut = ease(at(u, B.shut, B.shut + .22)), lean = .11 + wob(7) * .012; shot({ x: 0, y: -30, w: 560, h: 330 }, 2.5, h > w ? .56 : .62); g.rotate(lean);
    g.fillStyle = '#dfe7f5'; g.fillRect(-1600, -1800, 3200, 1810); g.fillStyle = '#cad5ea'; for (const x of [-520, -270, 270, 520]) g.fillRect(x, -1800, 12, 1810); g.fillStyle = '#2f9fa6'; g.fillRect(-1600, -222, 3200, 12); alarm(-34, -258, 1);
    const ring = r => { g.beginPath(); g.arc(HX, HY, r, 0, TAU); }; g.strokeStyle = INK; g.lineWidth = 6; g.fillStyle = '#fffaf0'; ring(92); g.fill(); g.stroke(); g.lineCap = 'butt'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(HX, HY, 80, i * TAU / 4 + .45, i * TAU / 4 + 1.12); g.lineWidth = 20; g.strokeStyle = '#e8472b'; g.stroke(); } g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 5; ring(92); g.stroke(); g.fillStyle = '#57407a'; ring(68); g.fill(); g.stroke();
    g.save(); ring(66); g.clip(); [['kisel', -40, 0], ['glaz', 40, -2], ['valenok', 0, 12]].forEach(([id, dx, dy], j) => { const i = [0, 2, 1][j], q = pop(at(u, B.run[i] + B.go, B.run[i] + B.go + .22)); if (q > 0) A.man(g, id, { x: HX + dx, y: HY + 100 + dy + (1 - q) * 60, k: .86, look: [u < B.shut ? -.3 : 0, .1], brow: .6, dome: [0, 0] }); }); g.restore();
    if (shut) { g.save(); ring(66); g.clip(); g.fillStyle = '#8fd0f055'; g.fillRect(HX - 70, HY - 70, 140 * shut, 140); g.strokeStyle = '#ffffffcc'; g.lineWidth = 6; g.beginPath(); g.arc(HX, HY, 52, 3.5, 4.4); g.stroke(); g.restore(); g.strokeStyle = INK; g.lineWidth = 5; ring(68); g.stroke(); }
    g.fillStyle = '#f4f8ff'; g.fillRect(-1600, 8, 3200, 1400); g.fillStyle = '#2f9fa6'; g.fillRect(-1600, 14, 3200, 9); g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(-1600, 8); g.lineTo(1600, 8); g.stroke(); for (let r = 0; r < 4; r++) for (let i = -9; i < 10; i++) A.sleeper(g, 10 + i * 78, 72 + r * 82, 30, i + 40 + r * 3);
    for (const i of [2, 1, 0]) { const q = at(u, B.run[i], B.run[i] + B.go); if (q >= 1) continue; const e = Math.min(1, q / .72), j = at(q, .72, 1), x = lerp(-330 - i * 40, HX - 46, e) + j * 46, y = -Math.sin(j * Math.PI * .6) * 62; A.man(g, IDS[i], { x, y, k: .92 - j * .14, lean: .1, step: q < .72 ? u * 19 + i : undefined, look: [1, -.1], brow: .5, dome: [0, 0], L: [-50, -56], R: [52, -66] }); }
  }
  function drop(s, t) { // отстегнулись. Корабль летит дальше, шлюпка отстаёт и раскрывает парашют
    const B = C.BOAT, go = Math.max(0, s - B.off), e = ease(at(s, B.off, B.off + 1.5)), open = pop(at(s, B.chute, B.chute + .3)), rot = .3 + wob(9) * .01, bx = 40 - e * 90, by = 128 + e * 150, a = .12 * (1 - open) + wob(2.6) * .07 * open, k2 = at(s, B.pants - .1, B.pants + .3), X = go * go * 230, Y = -go * 46 - go * go * 14;
    space(); flat(); g.fillStyle = sky.pink; g.fillRect(0, 0, w, h); const c = go2([0, 20, 820, 520], [bx + 30, by - 120, 470, 560], ease(at(s, .5, 1.7))); shot(c, s < B.off + .3 ? 3 : 0);
    for (let j = 0; j < 8; j++) { const W = 1500, H = 1500, x = c.x + (rnd(j, 51) - .5) * W, y = c.y + H / 2 - ((rnd(j, 52) * H + s * 210) % H); A.cloud(g, x, y, .6 + rnd(j, 53) * .5, '#f7a3d2', '#ffc4e2'); }
    g.save(); g.translate(X, Y); g.rotate(rot); g.scale(1 - .3 * at(go, 0, 2.4), 1 - .3 * at(go, 0, 2.4)); A.ship(g, { t: o.calm ? .7 : S.live, lamp: 1, wash: 1, hole: 1 }); g.restore();
    g.save(); g.translate(bx, by); g.rotate(a); if (open > 0) { if (k2 < .5) { g.save(); g.translate(0, -62); A.chute(g, 0, -190 * open * .95, .95 * open * (1 - k2 * .6), wob(8)); g.restore(); } else A.pants(g, 0, -62 - 150 * 1.15, 1.15 * (.75 + .25 * pop((k2 - .5) * 2)), o.calm ? 0 : S.live); } A.boat(g, 0, 0, 1, 0, { men: true, look: s < B.pants ? [1, -.5] : [0, -1], brow: s > B.pants ? 1 : .5, mouth: s > B.pants + .2 ? 'o' : 'flat' }); g.restore();
    A.puff(g, 40, 100, 62, at(s, B.off - .05, B.off + .5), '#fffaf0'); const d = (s - B.pants) * 900; if (Math.abs(d) < 900) A.cloud(g, bx - 30 - d * .5, by - 230 - d, 1.5); A.puff(g, bx, by - 235, 150, at(s, B.pants - .04, B.pants + .5), '#ffc4e2');
  }

  // ---- 7. корабль уходит за горизонт и падает где-то там. Шлюпка висит на трусах и смотрит ----
  function sAway(u) {
    const E = C.AWAY, port = h > w, hor = h * (port ? .6 : .66), z = Math.min(w / 420, h / 500), L = A.skin, q = at(u, 0, E.down), pos = q => [lerp(w * .42, w * .8, q), lerp(h * .11, hor + 26 * z, q * .35 + q * q * .65), lerp(.5, .15, ease(q)) * z]; space(); flat(); g.fillStyle = sky.pink; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) A.cloud(g, (rnd(i, 61) * 1.2 - .1) * w + u * 5, hor * (.1 + .75 * rnd(i, 62)), (.3 + .4 * rnd(i, 63)) * z, '#f7a3d2', '#ffc4e2');
    for (let i = 14; i > 0; i--) { const p = u / E.down - i * .05; if (p < 0 || p > 1) continue; const [x, y, k] = pos(p), r = 150 * k * (.25 + i * .035) * (1 - i / 17); g.fillStyle = i % 2 ? '#cfc6dc' : '#b9aecb'; g.beginPath(); g.arc(x - 200 * k, y - 20 * k, Math.max(0, r), 0, TAU); g.fill(); }
    if (q < 1) { const [x, y, k] = pos(q); g.save(); g.translate(x, y); g.rotate(.16 + q * .3); g.scale(k, k); A.rug(g, -40, -350, 1.3, o.calm ? .4 : S.live); A.ship(g, { t: o.calm ? .7 : S.live, lamp: 1, wash: 1, hole: 1 }); g.restore(); }
    const fx = w * .8, s = u - E.smoke; if (s > 0) { const gl = ease(at(s, 0, .3)) * (1 - .65 * at(s, .3, 1.4)), R = 130 * z, G = g.createRadialGradient(fx, hor, 4, fx, hor, R); G.addColorStop(0, '#fff3a8'); G.addColorStop(1, '#fff3a800'); g.globalAlpha = gl; g.fillStyle = G; g.beginPath(); g.arc(fx, hor, R, 0, TAU); g.fill(); g.globalAlpha = 1; for (const [c, e] of [[INK, 3], ['#e4d8f6', 0]]) { g.fillStyle = c; for (let i = 0; i < 7; i++) { const p = ease(at(s, i * .07, .9 + i * .07)); if (!p) continue; g.beginPath(); g.arc(fx + Math.sin(i * 2.1) * 7 * z + wob(1.4) * i * .5, hor + 14 * z - p * i * 22 * z, (15 + (i > 4 ? 15 : 0) + i * 2) * z * p + e, 0, TAU); g.fill(); } } }
    const ridge = (y, amp, c, n, seed) => { g.beginPath(); g.moveTo(-20, h + 20); g.lineTo(-20, y); for (let i = 0; i < n; i++) { const a = -20 + (w + 40) * i / n, b = -20 + (w + 40) * (i + 1) / n; g.quadraticCurveTo((a + b) / 2, y - amp * (.6 + rnd(i, seed) * .9), b, y); } g.lineTo(w + 20, h + 20); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 4 * Math.max(.7, z); g.stroke(); };
    ridge(hor + 6 * z, 24 * z, '#c48ccf', 6, 71); ridge(hor + 52 * z, 34 * z, L.rug[0], 4, 72); ridge(hor + 118 * z, 46 * z, L.wet[0], 3, 73); ridge(hor + 210 * z, 40 * z, L.trim, 3, 74);
    const sx = w * (port ? .36 : .3), sy = h * (port ? .6 : .5) + u * 9 * z, k = (port ? .95 : .82) * z, /* на низком экране выше и мельче: под шлюпкой нужно место облачку */ a = wob(2.2) * .09; g.save(); g.translate(sx, sy); g.scale(k, k); g.rotate(a); A.pants(g, 0, -62 - 150 * 1.15, 1.15, o.calm ? 0 : S.live); mark('glaz', 0, 74, 'below'); A.boat(g, 0, 0, 1, 0, { men: true, look: q < 1 ? [lerp(-.2, 1, q), lerp(-1, -.1, q)] : [1, 0], brow: q < 1 ? .6 : 1, mouth: q < 1 ? 'flat' : 'o' }); g.restore();
  }

  // ---- 8, 9, 10. на карте города ----
  const mapX = x => (x - cam.x) * cam.z + w / 2, mapY = y => (y - cam.y) * cam.z + h / 2, toMap = () => { flat(); g.translate(w / 2, h / 2); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y); };
  function aim(c, shake = 0, end = null, q = 0) { // камера города: держим в пределах ковра, он растёт вместе с островами
    let z = Math.min(w / c.w, h / c.h), { x, y } = c; if (end) { const e = ease(q); z = z * (end.z / z) ** e; x = lerp(x, end.x, e); y = lerp(y, end.y, e); } const [top, low] = o.view.rug; z = Math.max(z, w / TOWN.CFG.W, h / (low - top)); const a = w / 2 / z, b = h / 2 / z, k = o.calm ? 0 : shake;
    cam = { x: clamp(x, a, TOWN.CFG.W - a) + Math.sin(S.t * 47) * k, y: clamp(y, top + b, Math.max(low, end?.low ? lerp(low, end.low, ease(q)) : 0) - b) + Math.cos(S.t * 41) * k, z }; Object.assign(o.view.cam, cam);
  }
  // Последний кадр: шлюпка и место первого дома, а у кого город уже стоит, то и он
  function finale() { const s = o.view.safe(), B = o.home ? [330, 560, 1560, WY + 50] : [500, 740, 1022, WY + 50], W = B[2] - B[0], H = B[3] - B[1]; if (!o.home && h > w && h < 640) return { x: 1018 - w, y: WY, z: .5 }; /* низкий экран: ближе, иначе шлюпка уйдёт под кнопки */ const z = clamp(Math.min(w / W, (h - s.top - s.bottom) / H), Math.max(.42, o.view.min), 1.1); return { x: (B[0] + B[2]) / 2, y: (B[1] + B[3]) / 2 + (s.bottom - s.top) / 2 / z, z }; }
  function dust(q) { // пыль с ковра закрывает весь экран и оседает
    if (q <= 0 || q >= 1) return; flat(); const cx = mapX(TOWN.WRECK.x), cy = mapY(TOWN.WRECK.y - 30), far = Math.hypot(w, h), B = [], nx = Math.ceil(w / 92) + 1, ny = Math.ceil(h / 92) + 1; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + (j % 2) * .5 + rnd(i * 7 + j, 1) * .4 - .2) * 92 - 20, y = (j + rnd(j * 5 + i, 3) * .4 - .2) * 92, d = Math.hypot(x - cx, y - cy) / far, k = pop(at(q, d * .2, d * .2 + .14)) * (1 - ease(at(q, .36 + (1 - d) * .3 + rnd(i + j * 20, 2) * .12, .74 + (1 - d) * .24))); if (k > .02) B.push([x, y - q * 40, (82 + rnd(i, j) * 30) * k, (i + j) % 3]); }
    g.fillStyle = INK; g.beginPath(); for (const [x, y, r] of B) { g.moveTo(x + r + 4, y); g.arc(x, y, r + 4, 0, TAU); } g.fill(); g.fillStyle = '#e4d8f6'; g.beginPath(); for (const [x, y, r] of B) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill(); g.fillStyle = '#eadffa'; g.beginPath(); for (const [x, y, r] of B) { g.moveTo(x + r * .24, y - r * .34); g.arc(x - r * .18, y - r * .34, r * .42, 0, TAU); } g.fill();
  }
  function sLand(u) { // шлюпка падает на ковёр
    const L = C.LAND, { x, y } = TOWN.BOATS[0], down = at(u, .05, L.hit), e = down * down, sh = u > L.hit ? 11 * Math.max(0, 1 - (u - L.hit) / .6) : 0; aim({ x, y: y - 90, w: 460, h: 380 }, sh); o.view.boat = u >= L.full ? 0 : null; o.view.draw(); flat(); g.clearRect(0, 0, w, h);
    if (u < L.full) { toMap(); g.fillStyle = '#33253f55'; g.beginPath(); g.ellipse(x, y + 6, 40 + e * 90, 8 + e * 18, 0, 0, TAU); g.fill(); g.save(); g.translate(x - 6 - (1 - e) * 130, y - 72 - (1 - e) * 900); g.rotate(-.3 * e + (1 - e) * .25); g.scale(1.28, 1.28); if (u > L.hit) g.scale(1.1, .82); A.pants(g, 0, -62 - 150 * 1.15, 1.15, S.t); A.boat(g, 0, 0, 1, 0, { men: true, brow: 1, mouth: 'o', look: [0, 1] }); g.restore(); }
    dust(at(u, L.hit, L.clear + .2));
  }

  // Трое у шлюпки. Люди, вдох, пауза, пуф, пуф... и третий, который до последнего не дышал
  const K0 = .92, MX = MARK.map(m => m[0]), shadow = (x, y, r) => { g.fillStyle = '#33253f3d'; g.beginPath(); g.ellipse(x, y + 1, r, r * .36, 0, 0, TAU); g.fill(); };
  function man(i, u) {
    const F = C.FLUFF, id = IDS[i], [mx, my] = MARK[i], [hx, hy] = [TOWN.BOATS[0].x, TOWN.BOATS[0].y - 78], s = u - F.out - [0, .34, .68][i], q = at(s, 0, .55); if (q <= 0) return; const x = lerp(hx, mx, ease(q)), y = lerp(hy + 30, my, q * q) - Math.sin(q * Math.PI) * 54, k = K0 * lerp(.45, 1, Math.min(1, q * 1.6)), land = s > .55 && s < .8 ? Math.sin((s - .55) / .25 * Math.PI) * .12 : 0;
    const p = { x, y, k, L: undefined, R: undefined, look: [0, 0] }, lift = ease(at(u, F.helm, F.helm + .2)), side = ease(at(u, F.helm + .2, F.helm + .4)), P0 = F.puff, mine = P0[i], ch = ease(at(u, F.inhale, F.inhale + .5)) * (1 - ease(at(u, F.exhale, F.exhale + .25)));
    p.sq = 1 - land + (o.calm ? 0 : Math.sin(S.live * 2 + i) * .006); if (q < 1) { p.dome = [0, 0]; p.look = [0, .6]; p.L = [-50, -70]; p.R = [50, -70]; A.man(g, id, p); return; } shadow(mx, my, 34);
    if (u < F.helm + .4) { p.dome = side < 1 ? [-side * 48, -lift * 46 + side * 92, 1 - side * .22] : null; const H = CrashArt.MEN[id].head + 2; p.L = lift ? [lerp(-32, -62, side), lerp(H - lift * 46, -24, side)] : undefined; p.R = lift && side < 1 ? [lerp(34, 43, side), lerp(H - lift * 46, -34, side)] : undefined; if (!lift) p.L = p.R = undefined; p.over = lift > 0 && side < .8; p.look = lift ? [0, -.5] : [0, 0]; } // шлемы снимают разом, как на параде
    else p.carry = true;
    if (ch > 0) { p.chest = ch; p.cheek = ch * .5; p.mouth = u < F.exhale ? 'o' : 'puff'; p.open = 1 - ch * .8; p.sq += ch * .05; p.nod = -.09 * Math.sin(ch * Math.PI); } // вдохнули и выдохнули
    if (i === 0) p.sprout = pop(at(u, F.sprout, F.sprout + .16)); // первый волосок. Сам он его не заметил
    const gone = P0.filter((v, j) => j !== i && u > v + .14).length; if (gone) { p.brow = 1; p.look = [-1, i === 2 && gone > 1 ? 0 : .5]; }
    if (i === 2 && gone > 1) { p.look = [Math.sin(at(u, P0[1], F.stare) * TAU) > 0 ? 1 : -1, .5]; }
    if (i === 2 && u > F.stare) { const r = at(u, F.stare, F.stare + 1.1); if (!speaks(id)) { p.red = r; p.cheek = .4 + r * .9; p.mouth = 'puff'; p.look = r < .3 ? [1, .5] : r < .6 ? [-1, .5] : [0, 0]; p.open = r > .85 ? .7 : 1; p.x += o.calm ? 0 : Math.sin(S.live * 34) * r * 1.5; } else p.red = .5; } // перестала дышать. Поздно
    const to = toward(mx, MX); if (to) p.look = to; if (speaks(id)) { p.look = id === 'kisel' ? [.7, 0] : [-.8, 0]; const m = S.say.share; if (m) { p.sprout = Math.max(p.sprout || 0, m); p.cheek = m * .5; p.red = m * .45; p.sq += o.calm ? 0 : Math.sin(S.live * 30) * .018 * m; } } // пока слова портятся, портится и он
    const pre = at(u, mine - .13, mine); if (pre) { p.sq -= pre * .2; p.mouth = 'o'; } human(id, p);
  }
  function furry(i, u) {
    const F = C.FLUFF, [mx, my] = MARK[i], s = u - F.puff[i], k = 1.12 * (o.calm ? 1 : .55 + .45 * pop(s / .32)), jump = s < .5 && !o.calm ? Math.sin(clamp(s / .5) * Math.PI) * 40 : 0, land = s > .5 && s < .78 ? Math.sin((s - .5) / .28 * Math.PI) * .16 : 0, p = { x: mx, y: my - jump, k, sq: 1 - land + wob(2.2 + i * .3) * .012, look: [0, 0], open: 1, bump: pop(at(s, .5, .75)), dir: 1 };
    shadow(mx, my, 34 - jump * .2); const bl = (a, b) => u > a && u < b ? .08 : 1; if (s > .25 && s < 1) p.look = [0, 1];
    if (i === 0 && s > 1 && u < F.puff[1]) p.look = [0, -.9]; /* нащупал уши */ if (u > F.stare - .4 && i < 2 && u < F.puff[2]) p.look = [i ? -.9 : .9, -.3]; if (i === 1 && s > .6 && u < F.stare - .4) p.look = [-1, 0]; // оба уставились на третью
    if (u > F.look) { p.look = [[1, 0], [-1, 0], [-1, 0]][i]; if (i === 2 && u > F.look + .35) p.look = [1, 0]; p.open = bl(F.look + .3 + i * .05, F.look + .42 + i * .05); if (u > F.take) p.look = [-1, .2]; }
    const toss = F.toss; if (i === 0 && u > F.take) { p.look = u < F.take + .55 ? [.9, .3] : u < toss - .15 ? [0, .1] : [.2, -.6]; p.open = bl(F.take + .62, F.take + .74); const wind = at(u, toss - .22, toss), go = at(u, toss, toss + .2); p.rot = -.1 * wind + .3 * go * (1 - at(u, toss + .2, toss + .5)); } // расчёска? а зачем
    if (i && u > toss) { p.look = [-.7, -1]; } const to = toward(mx, MX, .9); if (to) p.look = to; pet(i, p, my);
    const left = s - .05; if (left > 0) { const r = at(left, 0, .8), x = mx + [-44, 46, 40][i] * r, y = my + 16 - Math.abs(Math.sin(r * Math.PI * 2)) * 26 * (1 - r); A.helmet(g, x, y - 20, r * 5 * (i ? 1 : -1) + .5, .5); } // шлем остался не у дел
    if (i === 0 && u > F.take && u < toss) { const up = pop(at(u, F.take, F.take + .25)), wind = at(u, toss - .22, toss); A.comb(g, mx + 46 - wind * 8, my - 30 - up * 26 + wind * 14, -.35 - wind * .9, .95); }
  }
  function fling(s) { const [x0, y0] = [MARK[0][0] + 38, MARK[0][1] - 44]; return s > 0 && s < 1 ? [x0 - 560 * s, y0 - 250 * s + 210 * s * s, -s * 16] : null; } // расчёска летит через плечо куда глаза глядят
  // Камера: все трое, потом подкрадывается к тому, кто сейчас испортится, и отходит. Сверху всегда есть место облачку
  const WIDE = [655, WY - 22, 300, 300], NEAR = [[604, WY - 28, 224, 252], [712, WY - 28, 224, 252], [660, WY - 30, 204, 250]], SHOTS = [[.2, [650, WY - 90, 560, 420]], [1.3, WIDE], [3.95, WIDE], [4.3, NEAR[0]], [5.2, NEAR[0]], [5.7, WIDE], [6.3, WIDE], [6.6, NEAR[1]], [7.1, NEAR[1]], [7.6, WIDE], [8.9, NEAR[2]], [9.6, NEAR[2]], [10.2, WIDE]];
  function sFluff(u) {
    const F = C.FLUFF, j = SHOTS.findLastIndex(x => u >= x[0]), c = j < 0 ? go2(SHOTS[0][1], SHOTS[0][1], 0) : j > SHOTS.length - 2 ? go2(SHOTS[j][1], SHOTS[j][1], 0) : go2(SHOTS[j][1], SHOTS[j + 1][1], ease(at(u, SHOTS[j][0], SHOTS[j + 1][0])));
    const kick = o.calm ? 0 : Math.max(...F.puff.map(p => u > p && u < p + .3 ? Math.sin((u - p) / .3 * Math.PI) : 0)); c.w *= 1 - kick * .05; c.h *= 1 - kick * .05; aim(c, kick * 2.4); o.view.boat = 0; o.view.draw(); flat(); g.clearRect(0, 0, w, h); toMap();
    for (const i of [0, 1, 2]) u < F.puff[i] ? man(i, u) : furry(i, u); for (const i of [0, 1, 2]) A.puff(g, MARK[i][0], MARK[i][1] - 62, 70, at(u, F.puff[i] - .03, F.puff[i] + .62), '#fff4fa', SUIT[i]);
    const f = fling(u - F.toss); if (f) A.comb(g, ...f, .95);
  }

  // Вспомнили про корабль. Валенок пнул ящик, ящик стал домиком
  const RUN = [[822, 1004], [985, 1008], [905, 1022]], box0 = [846, WY + 68];
  function heroAt(i, u) { // где герой в последнем кадре и что делает
    const H = C.HOME, a = [[604, WY + 80], [772, WY + 72], [690, WY + 90]][i], t0 = H.kick + .25 + [.1, .35, .25][i], q = at(u, t0, t0 + 2.3), x = lerp(a[0], RUN[i][0], q), y = lerp(a[1], RUN[i][1], q), run = q > 0 && q < 1, oops = u > H.fall + .2 ? Math.sin(at(u, H.fall + .2, H.fall + .75) * Math.PI) * 24 : 0; return { x, y, run, hop: oops, step: u * 17 + i };
  }
  function sHome(u) {
    const H = C.HOME, P = TOWN.PLOTS[0]; if (u < H.swap) o.view.boat = 0;
    if (u < H.wide) { // над тремя вырастает мысль: корабль, в нём спят, а где он, никто не видел
      aim({ x: 664, y: WY - 62, w: 320, h: 330 }); o.view.draw(); flat(); g.clearRect(0, 0, w, h); toMap(); const up = u > H.think + .15; for (const i of [0, 1, 2]) { shadow(...MARK[i], 34); pet(i, { x: MARK[i][0], y: MARK[i][1], k: 1.12, sq: 1 + wob(2.2 + i * .3) * .012, look: up ? [[.6, .1, -.4][i], -1] : toward(MX[i], MX, .9) || [0, -.5], bump: 1 }); }
      const p = i => pop(at(u, H.think + i * .11, H.think + i * .11 + .22)), X = 690, Y = WY - 128, k = p(2) * (1 + wob(2) * .01); for (const [i, x, y, r] of [[0, 664, WY - 24, 7], [1, 672, WY - 46, 12]]) if (p(i) > 0) { g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r * p(i), 0, TAU); g.fill(); g.stroke(); }
      if (k > 0) { g.save(); g.translate(X, Y); g.scale(k, k); A.cloud(g, 0, 0, 1.35, '#fffaf0', '#fffaf0'); g.save(); g.translate(0, 2); g.rotate(.1); g.scale(.235, .235); A.ship(g, { t: .7, lamp: 1, wash: 1, hole: 1, cap: o.calm ? 0 : Math.sin(u * 3) }); g.restore(); g.fillStyle = '#e8472b'; g.strokeStyle = INK; g.lineWidth = 7; g.font = '900 54px Bitter,Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.strokeText('?', 66, -16); g.fillText('?', 66, -16); g.restore(); } return;
    }
    const q = at(u, H.kick + .1, H.kick + 1.35), sh = u > H.box && u < H.box + .25 ? 3 : 0; aim({ x: 740, y: WY, w: 400, h: 292 }, sh, finale(), q); const live = u >= H.swap; o.view.bare(!live); if (live) puppet(u); o.view.draw(); flat(); g.clearRect(0, 0, w, h); toMap();
    if (!live) for (const i of [0, 2, 1]) { const a = heroAt(i, u), v = i === 1, wind = v ? at(u, H.kick - .46, H.kick - .06) : 0, hit = v ? at(u, H.kick - .06, H.kick + .06) * (1 - at(u, H.kick + .12, H.kick + .3)) : 0; shadow(a.x, a.y, 32); pet(i, { x: a.x + (v ? -18 * ease(wind) * (1 - hit) + hit * 26 : 0), y: a.y - hit * 12, k: 1.12, rot: -.28 * ease(wind) * (1 - hit) + hit * .42, look: u < H.kick ? speaks('valenok') && i !== 1 ? [1, 0] : [1, v ? .3 : .1] : [.8, -1], bump: 1 - at(u, H.swap - .2, H.swap), step: a.run ? a.step : undefined }); }
    // ящик: стоит, летит, раскрылся домиком, постоял и сложился
    const fl = at(u, H.kick, H.box), free = plotFree, px = P.x, py = P.y + 30; if (u < H.kick) { shadow(box0[0] + 6, box0[1], 46); A.crate(g, ...box0, .78); } else if (u < H.box) { const e = fl, x = lerp(box0[0], px, e), y = lerp(box0[1], py, e) - Math.sin(e * Math.PI) * 190; A.crate(g, x, y, .78, -e * TAU * 1.5); }
    else if (free) { const s = u - H.box, B = TOWN.BUILDS[0], k = o.calm ? 1 : pop(s / .3), fall = at(u, H.fall, H.fall + .26), wb = u > H.fall - .5 && !o.calm ? Math.sin(u * 40) * .05 * at(u, H.fall - .5, H.fall) : 0; if (fall < 1) { g.fillStyle = '#33253f33'; g.beginPath(); g.ellipse(px + 14, P.y + 16, B.w * .54, 34, 0, 0, TAU); g.fill(); g.save(); g.translate(px, py); g.rotate(wb); g.scale(k * (1 + fall * .35), k * (1 - fall * .96)); g.drawImage(TownView.PIC.hbox, -B.w / 2, -B.h, B.w, B.h); g.restore(); } A.puff(g, px, py - 20, 120, at(u, H.fall + .2, H.fall + .75), '#f3e6bd'); }
    A.puff(g, px, py - 60, 110, at(u, H.box - .03, H.box + .5), '#fff4fa'); title(u);
  }
  // Название: одно на всю сцену, под городом из одной коробки, где у города потом будут кнопки. Домик сложился, и буквы осыпались
  const title = u => letters(['ГОРОД', 'МОХНАТИКОВ'], u - C.HOME.title, u - C.HOME.fall);
  // Две или одна строка пушистых букв внизу экрана. s: секунд с появления, out: секунд с осыпания
  function letters(text, s, out) {
    if (s < 0) return; flat(); const one = text.length < 2, fit = (text, px) => { const L = FurText.cells(text); return Math.min(px, (one && w > h ? w - 230 : w * .9) / 1.34 / (L.at(-1).x - L[0].x + 1)); }, big = fit(text[0], Math.min(h * .115, 120) * (one ? .8 : 1)), sub = one ? 0 : fit(text[1], big * .62), wide = w > h, y0 = h - (wide ? 14 : one ? 142 : 92) - sub * .62, rows = one ? [[text[0], big, y0 - big * .6]] : [[text[0], big, y0 - sub * .62 - big * .68], [text[1], sub, y0]]; let n = 0;
    for (const [line, px, y] of rows) { const L = FurText.cells(line); for (const { c, x } of L) { const i = n++, q = o.calm ? 1 : pop(at(s, i * .035, i * .035 + .28)), f = o.calm ? 0 : Math.max(0, out - .12 - (i * 7 % 5) * .05); if (q <= 0) continue; const Y = y + f * f * 1500 - f * 240; if (Y > h + px || o.calm && out > 0) continue; g.save(); g.translate(w * (wide && !one && h < 560 ? .66 : .5) + x * px * 1.34, Y); g.rotate((i % 2 ? 1 : -1) * (.05 + f * 2.2)); g.scale(q, q); FurText.shout(g, c, 0, 0, px); g.restore(); } }
  }
  // С этого мига на карте живут настоящие жители, а троих ведёт сцена
  function puppet(u) { for (const a of o.view.life.list) { const i = IDS.indexOf(a.hero); if (i < 0) continue; const q = heroAt(i, u); if (a.st !== 'idle') { o.view.life.leave(a); Object.assign(a, { st: 'idle', pts: null, then: null, job: null, spot: null }); } Object.assign(a, { x: q.x, y: q.y, z: 0, t: 3 + i * 1.5, at: 'd0', moving: q.run, step: q.step, dir: q.x > 905 ? -1 : 1, say: null, hop: 0 }); if (q.hop) a.z = q.hop; } }

  const DRAW = { space: sSpace, cabin: sCabin, pass: sPass, fall: sFall, change: sChange, boat: sBoat, away: sAway, land: sLand, fluff: sFluff, home: sHome };
  function draw(t) { S.t = t; const R = reel.plan, q = o.calm ? R.still(t) : t, k = R.scene(q); S.t = q; if (o.calm) S.live = q; S.heads = {}; S.say = cue && { key: cue.key, who: talk.row.who, face: talk.row.face, age: talk.age, talk: Math.max(.5, Say.after(talk.row.text).length / 17), share: talk.share, wild: talk.wild }; reel.before?.(k); reel.scenes[k](q - R.T[k], q); S.t = t; const bare = reel.hide(k, q); if (bare !== S.bare) document.documentElement.classList.toggle('crashing', S.bare = bare); } // кнопки города появляются на месте осыпавшегося названия

  // Что и когда звучит: [секунда, звук]
  const introSounds = ({ tone, noise, bell, pif, boing, hum }) => { const F = C.FLUFF; return [[0, () => { hum(3.6); [523, 659, 784, 659].forEach((f, i) => bell(f, .2 + i * .42, .07)); }], [T.cabin, () => hum(2)], ...[.5, 1.1].map(d => [T.cabin + d, () => tone(1500, 1300, .05, .07, 'square')]), ...[0, .55].map(d => [T.cabin + C.ALARM + d, () => tone(620, 470, .4, .15, 'sawtooth')]), ...[0, .7, 1.4, 2.1].map(d => [T.pass + d, () => tone(620, 470, .4, .07, 'sawtooth')]),
      ...['k', 'v', 'g'].map((k, i) => [T.pass + C.PASS[k], () => tone(300 + i * 90, 420 + i * 120, .12, .2, 'triangle')]), [T.pass + 1.6, () => tone(140, 330, 1.7, .05, 'sine', 0, .6)], [T.pass + C.PASS.pop, () => { tone(900, 1500, .07, .32, 'sine'); }],
      [T.fall + C.FALL.off, () => { tone(200, 70, .5, .22, 'sawtooth'); }], [T.fall + C.FALL.tip + .2, () => tone(1150, 170, 1.7, .2, 'sine', 0, .1)], [T.fall + C.FALL.hole, () => { pif(.5, 300); for (let i = 0; i < 11; i++) tone(500 + i * 50, 900 + i * 50, .07, .1, 'sine', .08 + i * .1); }],
      [T.change, () => noise(600, 3.5, .1, 'bandpass', 0, .5)], ...C.SHOTS.map((s, i) => [T.change + s + C.TOUCH, () => { pif(.45, 430 + i * 90); bell([880, 660, 520][i], .1, .12); }]),
      ...C.BOAT.run.map(d => [T.boat + d + C.BOAT.go, () => tone(260, 520, .12, .2, 'triangle')]), ...C.BOAT.run.flatMap(d => [0, .16, .32, .48].map(q => [T.boat + d + q, () => tone(150, 90, .06, .2, 'sine')])), [T.boat + C.BOAT.shut + .15, () => { noise(500, .12, .4); tone(160, 90, .12, .4, 'sine'); }], [T.boat + C.BOAT.cut + C.BOAT.off, () => pif(.7, 300)], [T.boat + C.BOAT.cut + C.BOAT.chute, () => noise(900, .35, .3, 'bandpass')], [T.boat + C.BOAT.cut + C.BOAT.pants, () => { pif(.45, 520); boing(.1); }],
      [T.away, () => tone(520, 90, 2, .14, 'sine', 0, .2)], [T.away + C.AWAY.smoke, () => { noise(200, 1.2, .5); tone(70, 30, .8, .5, 'sine'); }], [T.land, () => tone(900, 130, .6, .22, 'sine', 0, .05)], [T.land + C.LAND.hit, () => { noise(240, 1.1, .95); tone(95, 32, .7, .9, 'sine'); tone(620, 560, .3, .12, 'square', .5); }], ...[0, .34, .68].map(d => [T.fluff + F.out + d + .55, () => { tone(160, 80, .1, .3, 'sine'); }]),
      [T.fluff + F.helm + .3, () => { noise(2600, .16, .2, 'highpass'); bell(740, 0, .08); }], [T.fluff + F.inhale, () => noise(1300, .75, .3, 'bandpass', 0, .6)], [T.fluff + F.sprout, () => tone(1250, 2100, .14, .22, 'sine')],
      ...F.puff.map((p, i) => [T.fluff + p, () => { pif(.8, [430, 330, 620][i]); tone([520, 390, 760][i], [820, 600, 1250][i], .16, .2, 'triangle', .14); }]), [T.fluff + F.stare, () => tone(190, 520, 1.35, .11, 'sine', 0, .3)], [T.fluff + F.toss, () => noise(1700, .3, .16, 'bandpass', 0, .08)],
      [T.home + C.HOME.think + .2, () => [660, 880, 740].forEach((f, i) => bell(f, i * .16, .1))], [T.home + C.HOME.kick, () => { noise(400, .1, .5); tone(170, 60, .15, .7, 'sine'); tone(300, 950, .9, .12, 'sine', .05); }], [T.home + C.HOME.box, () => { pif(.6, 350); [523, 659, 784, 1047].forEach((f, i) => bell(f, .2 + i * .1, .14)); }], [T.home + C.HOME.fall, () => { noise(700, .35, .35); tone(420, 120, .35, .2, 'triangle'); }]]; };
  // ---- звук. Без него всё понятно ----
  function Sound(on, sounds) {
    let ac, out, buf, dead = false; const V = { on, get live() { return !!ac && ac.state === 'running'; } };
    const may = () => navigator.userActivation ? navigator.userActivation.hasBeenActive : false; // до касания браузер звук не даёт: не просим и не шумим в консоли
    const init = () => { if (ac || dead || !V.on || !may()) return; try { ac = new (window.AudioContext || webkitAudioContext)(); out = ac.createGain(); out.gain.value = .7; out.connect(ac.createDynamicsCompressor()).connect(ac.destination); buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ac.onstatechange = () => V.change?.(); ac.resume(); } catch (e) { ac = null; dead = true; } };
    const env = (s, a, len, v) => { const q = ac.createGain(); q.gain.setValueAtTime(.0001, s); q.gain.linearRampToValueAtTime(v, s + a); q.gain.exponentialRampToValueAtTime(.0001, s + len); q.connect(out); return q; };
    const tone = (f0, f1, len, v, type = 'triangle', d = 0, a = .012) => { const s = ac.currentTime + d, n = ac.createOscillator(); n.type = type; n.frequency.setValueAtTime(f0, s); n.frequency.exponentialRampToValueAtTime(f1, s + len); n.connect(env(s, a, len, v)); n.start(s); n.stop(s + len + .02); };
    const noise = (fr, len, v, type = 'lowpass', d = 0, a = .01) => { const s = ac.currentTime + d, n = ac.createBufferSource(), b = ac.createBiquadFilter(); n.buffer = buf; n.loop = true; b.type = type; b.frequency.value = fr; n.connect(b).connect(env(s, a, len, v)); n.start(s, Math.random()); n.stop(s + len + .02); };
    const bell = (f, d = 0, v = .14) => { tone(f, f * .995, .7, v, 'sine', d, .004); tone(f * 2.76, f * 2.7, .25, v * .35, 'sine', d, .004); }, pif = (v = .5, f = 520) => { noise(900, .22, v, 'bandpass'); tone(f, f * 2.3, .13, v * .5, 'sine'); tone(150, 60, .18, v * .7, 'sine'); }, boing = (d = 0) => { tone(180, 430, .2, .25, 'sine', d); tone(430, 240, .22, .18, 'sine', d + .18); }, hum = n => { for (const f of [130.8, 164.8, 196]) tone(f, f, n, .06, 'triangle', 0, .25); }, plan = sounds({ tone, noise, bell, pif, boing, hum });
    V.tick = (a, b) => { if (!V.on) return; init(); if (!ac) return; try { for (const [t, f] of plan) if (t >= a && t < b) f(); } catch (e) { console.error(e); V.on = false; } };
    V.say = f => { if (!V.on) return; init(); if (!ac) return; try { f({ tone, noise, bell, pif, boing }); } catch (e) { console.error(e); V.on = false; } }; V.set = v => { V.on = v; if (v) init(); if (ac) out.gain.setTargetAtTime(v ? .7 : 0, ac.currentTime, .02); }; V.hold = v => { try { v ? ac?.suspend() : ac?.resume(); } catch (e) {} }; V.cut = () => { if (!ac) return; const old = out; out = ac.createGain(); out.gain.value = .7; out.connect(ac.destination); old.gain.setTargetAtTime(0, ac.currentTime, .03); setTimeout(() => old.disconnect(), 300); }; // пропустили кадр: его звуки не тянутся в следующий
    V.end = () => { dead = true; if (!ac) return; const x = ac; ac = null; try { out.gain.setTargetAtTime(0, x.currentTime, .12); setTimeout(() => x.close(), 700); } catch (e) {} }; return V;
  }

  // ---- реплики ----
  const cues = () => reel.plan.CUES || [];
  const voice = row => snd.say(({ tone }) => { const f = { kisel: 300, valenok: 190, glaz: 430, guest: 360, beast: 90, slick: SLICK.VOICE[0] }[row.who] || MONSTER.of(row.who)?.voice?.[0] || 300, mad = talk.wild > .5, n = Math.min(7, Math.ceil(Say.after(row.text).length / 7)); for (let i = 0; i < n; i++) { const q = f * (1 + .22 * rnd(i, row.key.length)); tone(q, q * (mad ? .7 + rnd(i, 9) * .9 : 1.05), mad ? .11 : .09, .09, mad ? 'triangle' : 'sine', i * .12); } }); // голос это несколько ровных нот, у мохнатика они кувыркаются
  function speak(c) { cue = c; rush = 0; const row = reel.say(c.key); talk.open(row, { wild: c.wild, name: LINES.names[row.who] }); voice(row); }
  function hush1() { if (!cue) return; talk.shut(); rush = (talk.turned || !cue.stay ? cue.stay || cue.hold : cue.hold); cue = null; S.say = null; }
  const skipTo = t => { talk.shut(); cue = null; S.say = null; rush = 0; li = cues().findIndex(c => c.at >= t - .001); if (li < 0) li = 1e9; }; // прыгнули по времени: какая реплика следующая
  function around() { const r = el.querySelector('[data-snd]').getBoundingClientRect(); return { w, h, top: 0, left: r.right + 8 }; }
  // Время сцены через dt: реплика держит его у hold, после подмены слова отпускает до stay
  function tick(dt) {
    const a = S.t; if (cue) { const cap = talk.turned && cue.stay ? cue.stay : cue.hold; if (alone && talk.age >= Say.auto(talk.row.text)) { hush1(); return tick(dt); } return Math.max(a, Math.min(cap, a + dt * rate)); }
    const b = a + dt * rate * (a < rush ? 4 : 1), c = cues()[li]; if (c && b >= c.at) { li++; speak(c); return Math.max(a, c.at); } return b;
  }
  const point = dt => { if (cue) talk.step(dt, S.heads[talk.row.who] || { x: w / 2, y: h * .5 }, lay ||= around()); }; let lay = null;

  // ---- ход и пропуск: нажал, дальше; держишь, кольцо заполнилось, конец ----
  const SKIP = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="rim" cx="32" cy="32" r="27"/><circle class="run" cx="32" cy="32" r="27" pathLength="100"/><path class="one" d="M22 20L38 32L22 44ZM43 20V44"/><path class="all" d="M14 21L28 32L14 43ZM30 21L44 32L30 43ZM50 21V43"/></svg>`;
  function jump(t) { snd.cut(); skipTo(t); S.t = t; draw(t); }
  function one() { if (cue) { if (!talk.hurry()) { hush1(); if (S.t >= rush && cues()[li]?.at - S.t < .35) S.t = cues()[li].at; /* следующая уже рядом: без паузы */ } return; } const t = reel.plan.next(S.t); if (t >= reel.plan.T.end) return finish(true); jump(t); }
  function all() { const { title } = reel.plan; if (o.short || S.t >= title) return finish(true); rate = 1.5; jump(title + .25); } // в первый раз название всё-таки покажем, но быстро
  function down(e) { if (e.button || e.target.closest?.('[data-snd]')) return; e.preventDefault(); release(); press = { id: e.pointerId, at: e.timeStamp }; const mine = press; el.classList.remove('demo'); el.classList.add('hold'); const r = el.querySelector('.ring'); r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; press.timer = setTimeout(() => requestAnimationFrame(() => { if (press === mine) { release(); all(); } }), HOLD); /* кадр ждём, чтобы на медленном телефоне уже поднятый палец не сошёл за долгое нажатие */ }
  function release() { if (!press) return; clearTimeout(press.timer); press = null; el.classList.remove('hold'); }
  function lift(e) { if (!press || e.pointerId !== press.id) return; const quick = e.timeStamp - press.at < TAP; release(); if (quick && e.type === 'pointerup') one(); }
  function key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(F\d+|Shift|Control|Alt|Meta|AltGraph|CapsLock)$/.test(e.key)) return; e.stopImmediatePropagation(); const b = [...el.querySelectorAll('button')];
    if (e.code === 'Tab') { e.preventDefault(); b[(b.indexOf(document.activeElement) + 1) % b.length].focus(); } else if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) all(); } else if (['Space', 'Enter', 'ArrowRight'].includes(e.code) && !(document.activeElement?.matches('[data-snd]') && e.code !== 'ArrowRight')) { e.preventDefault(); alone = false; /* листает сам: торопить не будем */ if (e.repeat) { if (!press && !S.held) { S.held = true; all(); } } else { S.held = false; one(); } }
  }
  function speaker() { const b = el.querySelector('[data-snd]'), on = snd.on && (snd.live || navigator.userActivation?.hasBeenActive); b.innerHTML = `<img src="${svgURL(ICON[on ? '🔊' : '🔇'])}" alt="">`; b.setAttribute('aria-label', on ? 'Выключить звук' : 'Включить звук'); b.classList.toggle('no', !on); S.loud = on; }
  function loop(now) {
    if (!S.on) return; raf = requestAnimationFrame(loop); const dt = Math.min(.1, Math.max(0, (now - was) / 1000)); was = now; if (document.hidden) return; if (!o.calm) S.live += dt; const a = S.t, b = tick(dt), t0 = performance.now(); if (b >= reel.plan.T.end && !cue) return finish(false);
    snd.tick(a, b); o.view.step(Math.min(.05, dt)); draw(b); point(dt); S.ms.push(performance.now() - t0); S.gaps.push(dt * 1000); if (S.loud !== (snd.on && (snd.live || !!navigator.userActivation?.hasBeenActive))) speaker(); slow = dt > .027 ? slow + 1 : Math.max(0, slow - 2); if (slow > 40 && dpr > 1) { slow = 0; dpr = Math.max(1, dpr - .5); size(); }
  }
  function play(opts) {
    if (S.on) return false; o = { calm: false, mute: false, short: false, home: false, ...opts }; reel = o.reel || INTRO; const t0 = o.from || 0; Object.assign(S, { on: true, t: t0, live: t0, say: null, heads: {}, ms: [], gaps: [], held: false, bare: null }); slow = 0; rate = 1; press = null; dpr = Math.min(devicePixelRatio || 1, 2);
    el = document.createElement('section'); el.id = 'crash'; el.className = reel.quiet ? '' : 'demo'; { const mine = el; setTimeout(() => mine.classList.remove('demo'), 6500); } /* палец показал один раз и ушёл, даже когда анимации выключены */ el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', reel.label);
    el.innerHTML = `<canvas aria-hidden="true"></canvas><button type="button" class="chip" data-snd></button><button type="button" class="next" aria-label="Дальше. Чтобы пропустить всё, держи или нажми Escape">${SKIP}<span class="tip" aria-hidden="true">${Show.FINGER}</span></button><i class="ring" aria-hidden="true">${SKIP}</i>`; document.body.append(el); cv = el.querySelector('canvas'); g = cv.getContext('2d'); talk = Speech(el, { calm: o.calm }); talk.onswap = (n, last) => snd.say(({ pif, tone }) => { tone(700 + n * 130, 1500 + n * 200, .12, .18, 'sine'); if (!last) pif(.25, 480 + n * 70); }); alone = true; lay = null; skipTo(t0);
    snd = Sound(!o.mute, reel.sounds); snd.change = () => S.on && speaker(); speaker(); el.querySelector('[data-snd]').onclick = () => { const on = !S.loud; snd.set(on); if (on === o.mute) { o.mute = !on; o.onMute?.(o.mute); } speaker(); }; el.querySelector('.next').onclick = e => { if (!e.detail) { alone = false; one(); } }; // с клавиатуры и для чтения с экрана
    el.addEventListener('pointerdown', down); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, lift); el.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('resize', size); document.addEventListener('visibilitychange', hush); addEventListener('keydown', key, true); el.querySelector('.next').focus({ preventScroll: true });
    size(); o.view.user = true; o.view.stop(); reel.open(o); draw(t0); was = performance.now(); raf = requestAnimationFrame(loop); return true;
  }
  // Всё, что своё у вступления
  const INTRO = {
    plan: C, scenes: DRAW, sounds: introSounds, say: key => Say.row(LINES, 'intro', key), label: 'Вступление: корабль летел к планете KX-2207 c, сломался и упал на другую. Трое спаслись в шлюпке и стали мохнатыми, а корабль с остальными улетел за горизонт',
    open() { plotFree = !o.view.built.some(b => b.plot === 0) && o.view.site?.plot !== 0; o.view.bare(true); }, before(k) { if (k !== 'home') o.view.bare(true); }, hide: (k, t) => k !== 'home' || t - T.home < C.HOME.fall + .35,
    end() { aim({ x: 740, y: WY, w: 400, h: 292 }, 0, finale(), 1); o.view.bare(false); puppet(C.LEN.home); }, close() { o.view.bare(false); },
  };
  S.kit = { mark, chat, human, pet, extra, shot, flat, space, aim, finale, toMap, dust, room, wob, letters, get g() { return g; }, get w() { return w; }, get h() { return h; }, get cam() { return cam; }, get o() { return o; } };
  const hush = () => { was = performance.now(); release(); snd?.hold(document.hidden); };
  // Всё вернуть городу: настоящих жителей, корабль или шлюпку, троих у первого участка
  function stop() { if (!S.on) return false; S.on = false; document.documentElement.classList.remove('crashing'); cancelAnimationFrame(raf); release(); snd.end(); removeEventListener('resize', size); for (const k of ['pointerup', 'pointercancel']) removeEventListener(k, lift); document.removeEventListener('visibilitychange', hush); removeEventListener('keydown', key, true); reel.close(o); el.remove(); return true; }
  function finish(skipped) { const f = o.done; reel.end(o); o.view.user = true; if (!stop()) return; const eat = e => { e.stopPropagation(); e.preventDefault(); }; if (skipped) { addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 350); } f?.(skipped); } // тот же палец не должен нажать кнопку города под сценой
  // Для проверок: показать миг t и замереть, потом go() дальше
  // line: показать реплику и замереть. done: слова уже подменились
  function seek(t) { cancelAnimationFrame(raf); skipTo(t); S.live = t; draw(t); } function line(key, done) { const c = cues().find(c => c.key === key); seek(c.at); speak(c); if (done) for (let i = 0; i < 90; i++) talk.step(.1, { x: 0, y: 0 }, around()); S.t = done && c.stay || c.hold; for (let i = 0; i < 3; i++) { draw(S.t); talk.step(1, S.heads[talk.row.who] || { x: w / 2, y: h / 2 }, around()); } }
  function go() { was = performance.now(); raf = requestAnimationFrame(loop); }
  return S;
})();
