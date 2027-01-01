// Вступление «Крушение»: рисует crash-plan.js на своём холсте поверх города и озвучивает. О сохранении не знает: в конце зовёт done.
// Crash.play({ view, home, finale, calm, mute, onMute, short, done }). Первые пять кадров закрывают город, последние три идут прямо на его карте:
// камеру двигает сцена, корабль и землю рисует сам город, поэтому шва в конце нет.
// Тот же проигрыватель крутит и отлёт (sail.js): reel: { plan, label, scenes, sounds, open, before, hide, end, close }, from: с какой секунды начать. Crash.on значит «идёт сцена», любая. Crash.kit: холст, камера и рубка для других сцен.
// home: город стоит, камера в конце покажет его весь. short: пересмотр, долгое нажатие закрывает сразу, без названия. done(skipped) один раз. Crash.stop(): закрыть молча.
const Crash = (() => {
  const C = CrashPlan, A = CrashArt, { T, ease, at, lerp, clamp, back: pop, rnd } = C, TAU = Math.PI * 2, HOLD = 700, TAP = 420; // мс: сколько держать, чтобы пропустить всё, и сколько длится нажатие
  const IDS = ['kisel', 'valenok', 'glaz'], WY = TOWN.WRECK.y /* сцена у корабля привязана к нему */, MARK = [[572, WY + 76], [737, WY + 74], [655, WY + 82]], SUIT = ['#ff6fae', '#5fc6fb', '#ffd23f'];
  const S = { on: false, t: 0, ms: [], play, stop, seek, go }; let el, cv, g, w, h, dpr, o, raf, was, snd, slow = 0, cam = null, press = null, rate = 1, sky = null, stars = null, plotFree = true, reel = null;

  // ---- холст и камера ----
  function size() { const r = cv.getBoundingClientRect(); w = r.width || innerWidth; h = r.height || innerHeight; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); sky = null; }
  // Кадр: середина x, y и что должно влезть. foot: на какой доле высоты держать y, если экран высокий
  function shot(c, calmShake = 0, foot = .5) { const z = Math.min(w / c.w, h / c.h), k = o.calm ? 0 : calmShake; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.translate(w / 2 + Math.sin(S.t * 47) * k * z, h * foot + Math.cos(S.t * 41) * k * .8 * z); g.scale(z, z); g.translate(-c.x, -c.y); return z; }
  const go2 = (a, b, q) => ({ x: lerp(a[0], b[0], q), y: lerp(a[1], b[1], q), w: a[2] * (b[2] / a[2]) ** q, h: a[3] * (b[3] / a[3]) ** q });
  const flat = () => g.setTransform(dpr, 0, 0, dpr, 0, 0), grad = (...c) => { const q = g.createLinearGradient(0, 0, 0, h); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
  function space(dx = 0, dy = 0) {
    sky ||= { space: grad('#1d1740', '#33265f', '#4b3a86'), pink: grad('#6f4fb0', '#c86fc0', '#ff9fc0', '#ffd9b0') }; flat(); g.fillStyle = sky.space; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const d = .3 + rnd(i, 3) * .7, x = ((rnd(i, 1) * w * 1.1 + dx * d) % (w * 1.1) + w * 1.1) % (w * 1.1), y = ((rnd(i, 2) * h * 1.1 + dy * d) % (h * 1.1) + h * 1.1) % (h * 1.1), r = .8 + d * 1.6; g.fillStyle = i % 7 ? '#fff6d8' : '#ffd1ea'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  }
  const wob = k => o.calm ? 0 : Math.sin(S.t * k); // всё, что само качается, в спокойном варианте стоит

  // ---- 1. космос: ровные ряды спящих, потом весь корабль и планета впереди ----
  function sSpace(u) {
    const q = ease(at(u, 1.5, 3.1)); space(-u * 26 - q * 60); const c = go2([-150, 0, 300, 250], [60, h > w ? 130 : 60, 880, 640], q); c.x += Math.min(u, 1.9) * 26 * (1 - q); shot(c);
    A.planet(g, h > w ? 210 : 400, h > w ? 760 : 430, h > w ? 330 : 270, S.t); g.save(); g.translate(0, wob(1.1) * 4); A.ship(g, { t: S.t, flame: 1 }); g.restore();
  }

  // ---- 2 и 3. рубка ----
  function room(t, tilt) {
    const z = shot({ x: 10, y: 0, w: 470, h: 262 }, 0, h > w ? .66 : .9); g.rotate(tilt); const near = C.scene(t) === 'pass' ? .5 : 0;
    g.fillStyle = '#dfe7f5'; g.fillRect(-1400, -1600, 2800, 1700); g.fillStyle = '#cad5ea'; for (const x of [-700, -460, 480, 720]) g.fillRect(x, -1600, 12, 1600);
    // лобовое стекло: там звёзды и планета, куда все летят
    g.fillStyle = '#271d52'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.roundRect(-226, -620, 472, 590, 46); g.fill(); g.save(); g.clip(); g.fillStyle = '#fff6d8'; for (let i = 0; i < 44; i++) { g.beginPath(); g.arc(-226 + rnd(i, 4) * 472, -620 + rnd(i, 5) * 600, 1.4 + rnd(i, 6) * 1.9, 0, TAU); g.fill(); } A.planet(g, 150, -440 - tilt * 300, 88 + near * 24, S.t); g.restore(); g.lineWidth = 14; g.strokeStyle = '#f4f8ff'; g.beginPath(); g.roundRect(-226, -620, 472, 590, 46); g.stroke(); g.lineWidth = 4.5; g.strokeStyle = INK; for (const d of [-8, 8]) { g.beginPath(); g.roundRect(-226 - d, -620 - d, 472 + 2 * d, 590 + 2 * d, 46 + d); g.stroke(); }
    // пульт
    g.fillStyle = '#8fa3cf'; g.beginPath(); g.roundRect(-262, -52, 544, 60, 12); g.fill(); g.stroke(); for (let i = 0; i < 17; i++) { g.fillStyle = ['#7fe0c8', '#ffd23f', '#fffaf0'][i % 3]; g.beginPath(); g.arc(-240 + i * 31, -30, 6, 0, TAU); g.fill(); g.lineWidth = 3; g.stroke(); }
    // под полом спят остальные: видно, за кого отвечает кнопка
    g.fillStyle = '#f4f8ff'; g.fillRect(-1400, 8, 2800, 1400); g.fillStyle = '#2f9fa6'; g.fillRect(-1400, 14, 2800, 9); g.lineWidth = 5; g.beginPath(); g.moveTo(-1400, 8); g.lineTo(1400, 8); g.stroke();
    for (let r = 0; r < 4; r++) for (let i = -8; i < 9; i++) A.sleeper(g, 10 + i * 78, 72 + r * 82, 30, i + 40 + r * 3); return z;
  }
  function gauge(x, y, tilt, bad) { // прибор над кнопкой: кораблик ровно или носом вниз
    g.save(); g.translate(x, y); g.fillStyle = bad ? '#ffb0a8' : '#c9f2d8'; g.strokeStyle = INK; g.lineWidth = 4.5; g.beginPath(); g.arc(0, 0, 32, 0, TAU); g.fill(); g.stroke(); g.lineWidth = 2.5; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(-29, 0); g.lineTo(29, 0); g.stroke(); g.setLineDash([]); g.rotate(tilt); g.fillStyle = '#fff'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(-20, -8); g.lineTo(8, -8); g.quadraticCurveTo(22, -6, 24, 0); g.quadraticCurveTo(22, 6, 8, 8); g.lineTo(-20, 8); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#e8472b'; g.beginPath(); g.moveTo(-14, -8); g.lineTo(-22, -18); g.lineTo(-20, -8); g.fill(); g.stroke(); g.restore();
  }
  function clock(x, y, ring, turn) {
    g.save(); g.translate(x, y); g.rotate(ring * (o.calm ? .12 : Math.sin(S.t * 42) * .16)); g.strokeStyle = INK; g.lineWidth = 4; g.fillStyle = '#ff5a5f'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 17, -25, 12, 8, s * .6, 0, TAU); g.fill(); g.stroke(); } g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(0, 0, 27, 0, TAU); g.fill(); g.stroke(); g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * TAU / 4); g.beginPath(); g.moveTo(0, -22); g.lineTo(0, -18); g.stroke(); g.restore(); } g.lineWidth = 4.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -12); g.stroke(); g.strokeStyle = '#e8472b'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(turn) * 17, -Math.cos(turn) * 17); g.stroke(); g.restore();
    if (ring) { g.strokeStyle = '#ffd23f'; g.lineWidth = 5; for (const a of [-2.3, -1.9, -1.25, -.85]) { g.beginPath(); g.moveTo(x + Math.cos(a) * 42, y + Math.sin(a) * 42); g.lineTo(x + Math.cos(a) * 54, y + Math.sin(a) * 54); g.stroke(); } }
  }
  const BX = -62, PX = [-163, 76, 190]; // кнопка и трое
  function sCabin(u, t) {
    const up = C.up(t), sl = at(u, C.SLIP, C.SLIP + .5) * (u < C.SLIP + 1.05 ? 1 : 0), slam = u > C.SLIP + .9 && u < C.SLIP + 1.25, tilt = up * .34, wow = up > .1 || slam; room(t, tilt); gauge(BX, -214, up * .9, up > .1); clock(128, -226, 0, -.5 - .25 * (4.2 - u));
    const breath = 1 + wob(2) * .008, knock = !wow && u < 1.5 ? Math.max(0, Math.sin(u * 12)) : 0, hy = -84 - up * 26, tired = at(u, .9, C.SLIP);
    A.button(g, BX, 0, up, 1);
    A.man(g, 'glaz', { x: PX[2], y: 0, sq: breath, lean: -tilt * 1.2, look: wow ? [-1, .2] : [0, -.1], brow: wow ? 1 : 0, mouth: wow ? 'o' : 'flat', dome: [0, 0], L: wow ? [-48, -74] : undefined, R: wow ? [46, -78] : undefined });
    A.man(g, 'valenok', { x: PX[1], y: 0, sq: breath, lean: -tilt * 1.3, look: wow ? [-1, .2] : [.5, .6], brow: wow ? 1 : 0, mouth: wow ? 'o' : 'flat', dome: [0, 0], item: 'hammer', R: wow ? [50, -84] : [44 - knock * 2, -52 + knock * 8], turn: wow ? .3 : .5 + knock * .5, L: wow ? [-50, -76] : undefined });
    A.man(g, 'kisel', { x: PX[0], y: 0, sq: breath - (slam ? .07 : 0), lean: slam ? .14 : sl ? -.06 - tilt : .03, look: sl && !slam ? [-.6, .9] : [.8, .6], brow: wow ? 1 : tired * .5, mouth: wow ? 'o' : 'flat', open: !wow && tired ? 1 - tired * .45 : 1, dome: [0, 0], R: sl && !slam ? [70, hy - 22] : [BX - PX[0] - 6, hy], over: true }); // рука лежит на кнопке; соскользнула, и всё поехало
    if (slam) { const q = at(u, C.SLIP + .9, C.SLIP + 1.25); g.strokeStyle = '#ffd23f'; g.lineWidth = 6; for (let i = 0; i < 6; i++) { const a = -Math.PI + (i + .5) * Math.PI / 6; g.beginPath(); g.moveTo(BX + Math.cos(a) * (48 + q * 12), -76 + Math.sin(a) * (34 + q * 12)); g.lineTo(BX + Math.cos(a) * (60 + q * 20), -76 + Math.sin(a) * (46 + q * 20)); g.stroke(); } }
  }
  function sPass(u, t) {
    const E = C.PASS, up = C.up(t), see = u > E.see, arm = (t0, to, rest) => { const q = pop(at(u, t0, t0 + .22)) * (1 - ease(at(u, E.proud, E.proud + .3))); return [lerp(rest[0], to[0], q), lerp(rest[1], to[1], q)]; }, pt = t0 => u > t0 + .05 && u < E.proud + .1, nod = t0 => Math.sin(at(u, t0, t0 + .4) * Math.PI) * .12, ready = u > E.proud + .25 && !see;
    room(t, 0); gauge(BX, -214, up * .1, up > .6); clock(128, -226, u > E.ring && u < .85 ? 1 : 0, .05);
    const L0 = [-43, -34], R0 = [43, -34], off = at(u, E.off - .35, E.off), sq = 1 + wob(2) * .008 + (ready ? .02 : 0), look = a => see ? a : ready ? [0, -.2] : null, br = see ? pop(at(u, E.see + .25, E.see + .45)) : 0;
    const press1 = [BX - PX[0] - 6, -84], kR = u < E.off ? [lerp(press1[0], 62, off), lerp(press1[1], -112, off)] : arm(E.k, [76, -128], [43, -34]);
    A.button(g, BX, 0, up, 1);
    A.man(g, 'glaz', { x: PX[2], y: 0, sq, nod: nod(E.g), look: look([-1, .5]) || (u < 1 ? [0, -.1] : u < E.g ? [-.8, 0] : [-1, .1]), brow: br || (u > E.v && u < E.g ? .4 : 0), dome: [0, 0], L: arm(E.g, [-88, -104], [-35, -34]), pL: pt(E.g) });
    A.man(g, 'valenok', { x: PX[1], y: 0, sq, nod: nod(E.v), look: look([-1, .6]) || (u < 1 ? [.6, -.9] : u < E.v ? [-.9, 0] : [1, 0]), brow: br || (u > E.k && u < E.v ? .5 : 0), dome: [0, 0], L: L0, R: arm(E.v, [78, -90], R0), pR: pt(E.v) });
    A.man(g, 'kisel', { x: PX[0], y: 0, sq, nod: nod(E.k), look: look([1, .6]) || (u < E.off - .1 ? [1, -.9] : [.9, 0]), brow: br || (u > E.g && u < E.proud ? .5 : 0), dome: [0, 0], R: u < E.off ? kR : arm(E.k, [76, -128], [u < E.k ? 62 : 43, u < E.k ? -112 : -34]), pR: pt(E.k), over: u < E.off });
  }

  // ---- 4. носом вниз ----
  function sFall(u) {
    const F = C.FALL, tip = ease(at(u, F.tip, F.tip + .85)), a = tip * 1.2, d = Math.max(0, u - 1.35), dy = d * d * 520, port = h > w; space(-60, -dy * .35); shot({ x: 0, y: 0, w: 860, h: 620 }, tip > .5 ? 3 : 0, .46);
    A.planet(g, port ? 150 : 330, 860 - dy * .45, port ? 360 : 330, S.t); const X = d * 60, Y = dy * .3, loc = (x, y) => [X + x * Math.cos(a) - y * Math.sin(a), Y + x * Math.sin(a) + y * Math.cos(a)], [hx, hy] = loc(118, 14);
    g.save(); g.translate(X, Y); g.rotate(a); A.ship(g, { t: S.t, flame: u < F.off ? 1 : Math.max(0, 1 - (u - F.off) * 5), hole: pop(at(u, F.hole, F.hole + .2)) }); g.restore();
    for (let i = 0; i < 13; i++) { const s = u - F.hole - .04 - i * .075; if (s < 0) continue; const side = -170 + (i * 5 % 13) * 42 + rnd(i, 1) * 40, x = hx + side * s * 1.25, y = hy - (300 + rnd(i, 2) * 240) * s + 90 * s * s; A.pod(g, x, y, s * (2 + rnd(i, 3) * 3) * (i % 2 ? 1 : -1), 1.15 * pop(s / .2), i); } // капсулы сыплются, как семечки
    A.puff(g, -400, 0, 34, at(u, F.off + .05, F.off + .6), '#cfc6dc'); A.puff(g, hx, hy, 74, at(u, F.hole - .05, F.hole + .55), '#fffaf0');
  }

  // ---- 5. планета трогает вещи ----
  function sChange(u, t) {
    let i = C.SHOTS.findLastIndex(s => u >= s); const q = u - C.SHOTS[i], tc = C.TOUCH, rot = .42 + wob(9) * .012, loc = (x, y) => [x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot)];
    space(); flat(); g.fillStyle = sky.pink; g.fillRect(0, 0, w, h);
    const aim = [loc(-60, -170), loc(-330, 0), [-60, -250], [50, -230]][i], room = [[330, 310], [420, 330], [820, 930], [620, 560]][i]; if (i === 3) { aim[0] += ease(at(q, .5, 1.2)) * 130; } shot({ x: aim[0], y: aim[1], w: room[0], h: room[1] }, 2.5);
    const far = (n, k, sp, seed) => { const W = Math.max(room[0], room[1] * w / h) * 1.5 + 300, H = Math.max(room[1], room[0] * h / w) * 1.3 + 260; for (let j = 0; j < n; j++) { const x = aim[0] + (rnd(j, seed) - .5) * W, y = aim[1] + H / 2 - ((rnd(j, seed + 1) * H + u * sp) % H); A.cloud(g, x - (aim[1] - y) * .2, y, k * (.7 + rnd(j, seed + 2) * .6), '#f7a3d2', '#ffc4e2'); } }; far(9, i > 1 ? 1.1 : .6, 430, 11);
    if (i >= 2) { const k2 = C.turned(t, 2), a0 = loc(-150, -98), open = i > 2 ? 1 : pop(at(q, 0, .22)); g.save(); g.translate(a0[0], a0[1]); g.rotate(.06 + wob(3) * .03); g.translate(0, -196 * open * 1.45); if (k2 < .5) A.chute(g, 0, 0, 1.45 * open * (1 - k2 * .6), wob(8)); else A.rug(g, 0, 0, 1.45 * (.75 + .25 * pop((k2 - .5) * 2)), o.calm ? .4 : S.t); g.restore(); }
    g.save(); g.rotate(rot); A.ship(g, { t: o.calm ? .7 : S.t, lamp: C.turned(t, 0), wash: C.turned(t, 1), hole: 1, flame: i === 1 && q < tc ? .55 : 0 }); g.restore();
    // облако налетело, пуф, и вещь уже другая
    const hit = [loc(-60, -170), loc(-340, 0), [-250, -430], null][i], c = pop(at(q, .06, .2)); if (hit) { const s = [1.0, 1.05, 2.6][i], d = (q - tc) * [620, 680, 1500][i]; A.cloud(g, hit[0] + d * .55 * -1, hit[1] - d, s); A.puff(g, hit[0], hit[1], [92, 110, 250][i], at(q, tc - .04, tc + .5), '#ffc4e2'); }
    if (i === 3) { // кнопка выскочила из крыши, стала пуговицей и ускакала по облакам
      const [bx, by] = loc(170, -92), fly = at(q, .05, tc), k2 = C.turned(t, 3), px = lerp(bx, bx + 10, fly), py = by - Math.sin(Math.min(1, fly) * Math.PI / 2) * 190; if (k2 < .5) { g.save(); g.translate(px, py); g.rotate(fly * .5 - .1); A.button(g, 0, 70, 0, 1, false); g.restore(); A.cloud(g, px + 260 - q * 520, py + 40 - (q - tc) * 60, .8); }
      else { const s = q - tc, hop = .36, n = Math.floor(s / hop), f = s / hop - n, x = px + s * 330, y = py + 52 - Math.sin(f * Math.PI) * (s < .06 ? 20 : 92) + n * 16; for (let j = 0; j < 4; j++) { const lx = px + (j + (j ? 0 : .1)) * hop * 330, sq = n === j && f < .25 ? .1 : 0; A.cloud(g, lx, py + 128 + j * 16 + sq * 90, .62); } A.sewn(g, x, y, 1.25 * pop((k2 - .5) * 2), s * 7); } A.puff(g, px, py, 86, at(q, tc - .04, tc + .45), '#ffc4e2');
    }
    if (i < 2) far(3, .5, 760, 31);
  }

  // ---- 6, 7, 8. на карте города ----
  const mapX = x => (x - cam.x) * cam.z + w / 2, mapY = y => (y - cam.y) * cam.z + h / 2, toMap = () => { flat(); g.translate(w / 2, h / 2); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y); };
  function aim(c, shake = 0, end = null, q = 0) { // камера города: держим в пределах карты
    let z = Math.min(w / c.w, h / c.h), { x, y } = c; if (end) { const e = ease(q); z = z * (end.z / z) ** e; x = lerp(x, end.x, e); y = lerp(y, end.y, e); } z = Math.max(z, w / TOWN.CFG.W, h / TOWN.CFG.H); const a = w / 2 / z, b = h / 2 / z, k = o.calm ? 0 : shake;
    cam = { x: clamp(x, a, TOWN.CFG.W - a) + Math.sin(S.t * 47) * k, y: clamp(y, b, Math.max(TOWN.CFG.H, end?.low ? lerp(TOWN.CFG.H, end.low, ease(q)) : 0) - b) + Math.cos(S.t * 41) * k, z }; Object.assign(o.view.cam, cam);
  }
  // Последний кадр: корабль и место первого дома, а у кого город уже стоит, то и он
  function finale() { const s = o.view.safe(), B = o.home ? [330, 560, 1560, WY + 50] : [330, 740, 1022, WY + 50], W = B[2] - B[0], H = B[3] - B[1]; if (!o.home && h > w && h < 640) return { x: 1018 - w, y: WY, z: .5 }; /* низкий экран: ближе, иначе корабль уйдёт под кнопки */ const z = clamp(Math.min(w / W, (h - s.top - s.bottom) / H), Math.max(.42, o.view.min), 1.1); return { x: (B[0] + B[2]) / 2, y: (B[1] + B[3]) / 2 + (s.bottom - s.top) / 2 / z, z }; }
  function dust(q) { // пыль с ковра закрывает весь экран и оседает
    if (q <= 0 || q >= 1) return; flat(); const cx = mapX(TOWN.WRECK.x), cy = mapY(TOWN.WRECK.y - 30), far = Math.hypot(w, h), B = [], nx = Math.ceil(w / 92) + 1, ny = Math.ceil(h / 92) + 1; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + (j % 2) * .5 + rnd(i * 7 + j, 1) * .4 - .2) * 92 - 20, y = (j + rnd(j * 5 + i, 3) * .4 - .2) * 92, d = Math.hypot(x - cx, y - cy) / far, k = pop(at(q, d * .2, d * .2 + .14)) * (1 - ease(at(q, .36 + (1 - d) * .3 + rnd(i + j * 20, 2) * .12, .74 + (1 - d) * .24))); if (k > .02) B.push([x, y - q * 40, (82 + rnd(i, j) * 30) * k, (i + j) % 3]); }
    g.fillStyle = INK; g.beginPath(); for (const [x, y, r] of B) { g.moveTo(x + r + 4, y); g.arc(x, y, r + 4, 0, TAU); } g.fill(); g.fillStyle = '#e4d8f6'; g.beginPath(); for (const [x, y, r] of B) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill(); g.fillStyle = '#eadffa'; g.beginPath(); for (const [x, y, r] of B) { g.moveTo(x + r * .24, y - r * .34); g.arc(x - r * .18, y - r * .34, r * .42, 0, TAU); } g.fill();
  }
  function sLand(u) {
    const L = C.LAND, { x, y } = TOWN.WRECK, down = at(u, .1, L.hit), e = down * down, sh = u > L.hit ? 13 * Math.max(0, 1 - (u - L.hit) / .7) : 0; aim({ x, y: y - 90, w: 560, h: 420 }, sh); o.view.ship = u >= L.full; o.view.draw(); flat(); g.clearRect(0, 0, w, h);
    if (u < L.full) { toMap(); g.fillStyle = '#33253f55'; g.beginPath(); g.ellipse(x, y + 6, 60 + e * 210, 10 + e * 36, 0, 0, TAU); g.fill(); g.save(); g.translate(x - (1 - e) * 260, y - CrashArt.AT.up - (1 - e) * 1250); g.rotate(CrashArt.AT.lean + (1 - e) * .5); if (u > L.hit) g.scale(1.08, .84); g.scale(CrashArt.AT.k, CrashArt.AT.k); if (u < L.hit) A.rug(g, -40, -350, 1.3, S.t); A.ship(g, { t: S.t, lamp: 1, wash: 1, hole: 1 }); g.restore(); }
    dust(at(u, L.hit, L.clear + .2));
  }

  // Трое у корабля. Люди, вдох, пауза, пуф, пуф... и третий, который до последнего не дышал
  const K0 = .92, shadow = (x, y, r) => { g.fillStyle = '#33253f3d'; g.beginPath(); g.ellipse(x, y + 1, r, r * .36, 0, 0, TAU); g.fill(); };
  function human(i, u) {
    const F = C.FLUFF, id = IDS[i], [mx, my] = MARK[i], [hx, hy] = A.spot(118, 30), s = u - F.out - [0, .42, .84][i], q = at(s, 0, .55); if (q <= 0) return; const x = lerp(hx, mx, ease(q)), y = lerp(hy + 30, my, q * q) - Math.sin(q * Math.PI) * 54, k = K0 * lerp(.45, 1, Math.min(1, q * 1.6)), land = s > .55 && s < .8 ? Math.sin((s - .55) / .25 * Math.PI) * .12 : 0;
    const p = { x, y, k, L: undefined, R: undefined, look: [0, 0] }, lift = ease(at(u, F.helm, F.helm + .3)), side = ease(at(u, F.helm + .3, F.helm + .55)), cb = at(u, F.comb, F.comb + .6), P0 = F.puff, last = i === 2, mine = P0[i], ch = ease(at(u, F.inhale, F.inhale + .7));
    p.sq = 1 - land + (o.calm ? 0 : Math.sin(S.t * 2 + i) * .006); if (q < 1) { p.dome = [0, 0]; p.look = [0, .6]; p.L = [-50, -70]; p.R = [50, -70]; A.man(g, id, p); return; } shadow(mx, my, 34);
    if (u < F.helm + .55) { p.dome = side < 1 ? [-side * 48, -lift * 46 + side * 92, 1 - side * .22] : null; const H = CrashArt.MEN[id].head + 2; p.L = lift ? [lerp(-32, -62, side), lerp(H - lift * 46, -24, side)] : undefined; p.R = lift && side < 1 ? [lerp(34, 43, side), lerp(H - lift * 46, -34, side)] : undefined; if (!lift) p.L = p.R = undefined; p.over = lift > 0 && side < .8; p.look = lift ? [0, -.5] : [0, 0]; } // шлемы снимают разом, как на параде
    else p.carry = true;
    if (cb > 0 && cb < 1) { const H = CrashArt.MEN[id].head - 24; p.R = [lerp(30, -22, ease(at(cb, .25, .8))) + (cb > .8 ? (cb - .8) * 260 : 0), cb < .8 ? H + 4 : lerp(H, -34, (cb - .8) * 5)]; p.over = true; p.look = [-.2, -1]; p.nod = -.06; } // пригладили пробор
    if (ch > 0) { p.chest = ch; p.cheek = ch * .55; p.mouth = u < F.hold ? 'o' : 'puff'; p.open = u < F.hold ? 1 - ch * .85 : 1; p.sq += ch * .05; p.nod = -.09 * Math.sin(ch * Math.PI); } // вдохнули
    if (u > F.hold) { p.brow = .15; const sp = at(u, F.sprout, F.sprout + .16); if (i === 0) { p.sprout = pop(sp); p.look = u > F.sprout + .2 ? [.3, -1] : [0, 0]; p.brow = u > F.sprout + .2 ? .7 : .1; } else p.look = u > F.sprout + .22 && u < P0[0] ? (i === 2 ? [-1, -.5] : [-1, -.3]) : [0, 0]; }
    const seen = P0.filter((v, j) => j !== i && u > v + .14).length; if (seen && u < mine) { p.brow = 1; p.look = i === 1 ? [-1, .5] : seen === 1 ? [-1, .5] : [1, .5]; }
    if (last && u > F.stare) { const r = at(u, F.stare, mine - .12); p.red = r; p.cheek = .55 + r * .75; p.brow = 1 - r * .2; p.look = r < .24 ? [1, .5] : r < .48 ? [-1, .5] : [0, 0]; p.open = r > .8 ? 1 - (r - .8) * 2.4 : 1; p.x += o.calm ? 0 : Math.sin(S.t * 34) * r * 1.5; p.sq += r * .03; } // не дышит. Ещё не дышит
    const pre = at(u, mine - .13, mine); if (pre) { p.sq -= pre * .2; p.mouth = last ? 'o' : p.mouth; } A.man(g, id, p);
  }
  function furry(i, u) {
    const F = C.FLUFF, h1 = World.HEROES[i], [mx, my] = MARK[i], s = u - F.puff[i], k = 1.12 * (o.calm ? 1 : .55 + .45 * pop(s / .32)), jump = s < .5 && !o.calm ? Math.sin(clamp(s / .5) * Math.PI) * 40 : 0, land = s > .5 && s < .78 ? Math.sin((s - .5) / .28 * Math.PI) * .16 : 0, p = { x: mx, y: my - jump, k, sq: 1 - land + wob(2.2 + i * .3) * .012, look: [0, 0], open: 1, bump: pop(at(s, .5, .75)), dir: 1 };
    shadow(mx, my, 34 - jump * .2); const bl = (a, b) => u > a && u < b ? .08 : 1; if (s > .25 && s < 1) p.look = [0, 1];
    if (u > F.puff[1] + .5 && i < 2 && u < F.puff[2]) { p.look = [i ? -1 : 1, 0]; if (u > F.stare + .3) p.look = [i ? -.9 : .9, -.3]; } // оба уставились на третью
    if (u > F.look) { p.look = [[1, 0], [-1, 0], [-1, 0]][i]; if (i === 2 && u > F.look + .35) p.look = [1, 0]; p.open = bl(F.look + .3 + i * .05, F.look + .42 + i * .05); if (u > F.take) p.look = [-1, .2]; }
    const toss = F.toss; if (i === 0 && u > F.take) { p.look = u < F.take + .55 ? [.9, .3] : u < toss - .15 ? [0, .1] : [.2, -.6]; p.open = bl(F.take + .62, F.take + .74); const wind = at(u, toss - .22, toss), go = at(u, toss, toss + .2); p.rot = -.1 * wind + .3 * go * (1 - at(u, toss + .2, toss + .5)); } // расчёска? а зачем
    if (i && u > toss) { p.look = [-.7, -1]; } A.mon(g, h1, p);
    const left = s - .05; if (left > 0) { const r = at(left, 0, .8), x = mx + [-44, 46, 40][i] * r, y = my + 16 - Math.abs(Math.sin(r * Math.PI * 2)) * 26 * (1 - r); A.helmet(g, x, y - 20, r * 5 * (i ? 1 : -1) + .5, .5); } // шлем остался не у дел
    if (i === 0 && u > F.take && u < toss) { const up = pop(at(u, F.take, F.take + .25)), wind = at(u, toss - .22, toss); A.comb(g, mx + 46 - wind * 8, my - 30 - up * 26 + wind * 14, -.35 - wind * .9, .95); }
  }
  function fling(s) { // расчёска летит через плечо в окно
    const [wx, wy] = A.spot(-102, -36), [x0, y0] = [MARK[0][0] + 38, MARK[0][1] - 44], q = s / (C.LEN.fluff - C.FLUFF.toss + C.HOME.knock); if (q <= 0) return null; if (q < 1) return [lerp(x0, wx + 20, q), lerp(y0, wy - 16, q) - Math.sin(q * Math.PI) * 74, -s * 16]; const d = s - (C.LEN.fluff - C.FLUFF.toss + C.HOME.knock); return [wx + 20 + d * 34, wy - 16 - 50 * d + 260 * d * d, -11 - d * 7];
  }
  function sFluff(u) {
    const F = C.FLUFF, z1 = [655, WY + 8, 300, 232], close = [668, WY + 16, 158, 150], q = ease(at(u, .2, 1.5)), c = go2([650, WY - 90, 560, 420], z1, q); let e = 0; if (u > F.stare && u < F.puff[2]) { e = ease(at(u, F.stare, F.puff[2] - .25)); Object.assign(c, go2(z1, close, e)); } // камера подкрадывается к той, что не дышит
    const kick = o.calm ? 0 : Math.max(...F.puff.map(p => u > p && u < p + .3 ? Math.sin((u - p) / .3 * Math.PI) : 0)); c.w *= 1 - kick * .05; c.h *= 1 - kick * .05; aim(c, kick * 2.4); o.view.ship = true; o.view.draw(); flat(); g.clearRect(0, 0, w, h); toMap();
    for (const i of [0, 1, 2]) u < F.puff[i] ? human(i, u) : furry(i, u); for (const i of [0, 1, 2]) A.puff(g, MARK[i][0], MARK[i][1] - 62, 70, at(u, F.puff[i] - .03, F.puff[i] + .62), '#fff4fa', SUIT[i]);
    const f = fling(u - F.toss); if (f) A.comb(g, ...f, .95);
  }

  // Дом: расчёска стукнула в окно, за ним спят. Валенок пнул ящик, ящик стал домиком
  const RUN = [[822, 1004], [985, 1008], [905, 1022]], box0 = [846, WY + 68];
  function heroAt(i, u) { // где герой в последнем кадре и что делает
    const H = C.HOME, a = [[604, WY + 80], [772, WY + 72], [690, WY + 90]][i], t0 = H.kick + .25 + [.1, .35, .25][i], q = at(u, t0, t0 + 2.3), x = lerp(a[0], RUN[i][0], q), y = lerp(a[1], RUN[i][1], q), run = q > 0 && q < 1, oops = u > H.fall + .2 ? Math.sin(at(u, H.fall + .2, H.fall + .75) * Math.PI) * 24 : 0; return { x, y, run, hop: oops, step: u * 17 + i };
  }
  function sHome(u) {
    const H = C.HOME, P = TOWN.PLOTS[0], [wx, wy] = A.spot(-102, -36); o.view.ship = true;
    if (u < H.wide) { const q = ease(at(u, 0, H.wide)), c = go2([wx + 6, wy + 44, 200, 184], [wx + 6, wy + 44, 178, 174], q); aim(c); o.view.draw(); flat(); g.clearRect(0, 0, w, h); toMap(); const jolt = u > H.knock && u < H.knock + .25 && !o.calm ? Math.sin((u - H.knock) * 60) * .05 : 0; g.save(); g.translate(wx, wy); g.scale(A.AT.k, A.AT.k); A.cap(g, 0, 0, o.calm ? 0 : Math.sin(u * 3.2), A.AT.lean * .5 + jolt, u > H.knock + .1 && u < H.knock + .7 ? 1 : 0); g.restore(); // спит как спал, только брови поднял
      const f = fling(C.LEN.fluff - C.FLUFF.toss + u); if (f && u < 1) A.comb(g, ...f, .7); A.puff(g, wx + 20, wy - 16, 13, at(u, H.knock, H.knock + .4), '#fffaf0'); for (const i of [0, 2, 1]) { const q = ease(at(u, H.peek - .15 + i * .1, H.peek + .25 + i * .1)), x = wx + [-52, 62, 6][i] + (1 - q) * [-150, 190, 230][i]; if (q > 0) { shadow(x, WY + 54 + i, 32); A.mon(g, World.HEROES[i], { x, y: WY + 54 + i, k: 1.12, look: [[.5, -.6, 0][i], -1], bump: 1, step: q < 1 ? u * 22 : undefined }); } } return; } // трое подошли и заглянули
    const q = at(u, H.kick + .1, H.kick + 1.35), sh = u > H.box && u < H.box + .25 ? 3 : 0; aim({ x: 740, y: WY, w: 400, h: 292 }, sh, finale(), q); const live = u >= H.swap; o.view.bare(!live); if (live) puppet(u); o.view.draw(); flat(); g.clearRect(0, 0, w, h); toMap();
    if (!live) for (const i of [0, 2, 1]) { const a = heroAt(i, u), v = i === 1, wind = v ? at(u, H.wide + .12, H.kick - .06) : 0, hit = v ? at(u, H.kick - .06, H.kick + .06) * (1 - at(u, H.kick + .12, H.kick + .3)) : 0; shadow(a.x, a.y, 32); A.mon(g, World.HEROES[i], { x: a.x + (v ? -18 * ease(wind) * (1 - hit) + hit * 26 : 0), y: a.y - hit * 12, k: 1.12, rot: -.28 * ease(wind) * (1 - hit) + hit * .42, look: u < H.kick ? [1, v ? .3 : .1] : [.8, -1], bump: 1 - at(u, H.swap - .2, H.swap), step: a.run ? a.step : undefined }); }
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

  const DRAW = { space: sSpace, cabin: sCabin, pass: sPass, fall: sFall, change: sChange, land: sLand, fluff: sFluff, home: sHome };
  function draw(t) { S.t = t; const R = reel.plan, q = o.calm ? R.still(t) : t, k = R.scene(q); S.t = q; reel.before?.(k); reel.scenes[k](q - R.T[k], q); S.t = t; const bare = reel.hide(k, q); if (bare !== S.bare) document.documentElement.classList.toggle('crashing', S.bare = bare); } // кнопки города появляются на месте осыпавшегося названия

  // Что и когда звучит: [секунда, звук]
  const introSounds = ({ tone, noise, bell, pif, boing, hum }) => { const F = C.FLUFF; return [[0, () => { hum(3.6); [523, 659, 784, 659].forEach((f, i) => bell(f, .2 + i * .42, .07)); }], [T.cabin, () => hum(1.8)], ...[.25, .75, 1.25].map(d => [T.cabin + d, () => tone(1500, 1300, .05, .07, 'square')]), [T.cabin + C.SLIP, () => { tone(620, 190, .9, .18, 'sawtooth'); [0, .28, .56].forEach(d => tone(880, 660, .2, .12, 'square', d)); }], [T.cabin + C.SLIP + .92, () => { noise(300, .16, .6); tone(110, 60, .16, .6, 'sine'); }],
      [T.pass + C.PASS.ring, () => { for (let i = 0; i < 9; i++) bell(i % 2 ? 1180 : 1320, i * .075, .1); }], ...['k', 'v', 'g'].map((k, i) => [T.pass + C.PASS[k], () => tone(300 + i * 90, 420 + i * 120, .12, .2, 'triangle')]), [T.pass + 2, () => tone(140, 330, 2, .05, 'sine', 0, .6)], [T.pass + C.PASS.pop, () => { tone(900, 1500, .07, .32, 'sine'); }],
      [T.fall + C.FALL.off, () => { tone(200, 70, .5, .22, 'sawtooth'); }], [T.fall + C.FALL.tip + .2, () => tone(1150, 170, 1.7, .2, 'sine', 0, .1)], [T.fall + C.FALL.hole, () => { pif(.5, 300); for (let i = 0; i < 11; i++) tone(500 + i * 50, 900 + i * 50, .07, .1, 'sine', .08 + i * .1); }],
      [T.change, () => noise(600, 4.8, .1, 'bandpass', 0, .5)], ...C.SHOTS.map((s, i) => [T.change + s + C.TOUCH, () => { pif(.45, 430 + i * 90); i === 3 ? [0, .36, .72].forEach(d => boing(d)) : bell([880, 660, 520][i], .1, .12); }]),
      [T.land, () => tone(900, 130, .75, .22, 'sine', 0, .05)], [T.land + C.LAND.hit, () => { noise(240, 1.1, .95); tone(95, 32, .7, .9, 'sine'); tone(620, 560, .3, .12, 'square', .5); }], ...[0, .42, .84].map(d => [T.fluff + F.out + d + .55, () => { tone(160, 80, .1, .3, 'sine'); }]),
      [T.fluff + F.helm + .3, () => { noise(2600, .16, .2, 'highpass'); bell(740, 0, .08); }], [T.fluff + F.comb + .15, () => noise(3200, .3, .07, 'bandpass', 0, .1)], [T.fluff + F.inhale, () => noise(1300, .75, .3, 'bandpass', 0, .6)], [T.fluff + F.sprout, () => tone(1250, 2100, .14, .22, 'sine')],
      ...F.puff.map((p, i) => [T.fluff + p, () => { pif(.8, [430, 330, 620][i]); tone([520, 390, 760][i], [820, 600, 1250][i], .16, .2, 'triangle', .14); }]), [T.fluff + F.stare, () => tone(190, 520, 1.35, .11, 'sine', 0, .3)], [T.fluff + F.toss, () => noise(1700, .3, .16, 'bandpass', 0, .08)],
      [T.home + C.HOME.knock, () => { tone(900, 700, .06, .3, 'square'); noise(260, 1, .12, 'bandpass', .35, .5); }], [T.home + C.HOME.kick, () => { noise(400, .1, .5); tone(170, 60, .15, .7, 'sine'); tone(300, 950, .9, .12, 'sine', .05); }], [T.home + C.HOME.box, () => { pif(.6, 350); [523, 659, 784, 1047].forEach((f, i) => bell(f, .2 + i * .1, .14)); }], [T.home + C.HOME.fall, () => { noise(700, .35, .35); tone(420, 120, .35, .2, 'triangle'); }]]; };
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
    V.set = v => { V.on = v; if (v) init(); if (ac) out.gain.setTargetAtTime(v ? .7 : 0, ac.currentTime, .02); }; V.hold = v => { try { v ? ac?.suspend() : ac?.resume(); } catch (e) {} }; V.cut = () => { if (!ac) return; const old = out; out = ac.createGain(); out.gain.value = .7; out.connect(ac.destination); old.gain.setTargetAtTime(0, ac.currentTime, .03); setTimeout(() => old.disconnect(), 300); }; // пропустили кадр: его звуки не тянутся в следующий
    V.end = () => { dead = true; if (!ac) return; const x = ac; ac = null; try { out.gain.setTargetAtTime(0, x.currentTime, .12); setTimeout(() => x.close(), 700); } catch (e) {} }; return V;
  }

  // ---- ход и пропуск: нажал, дальше; держишь, кольцо заполнилось, конец ----
  const SKIP = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="rim" cx="32" cy="32" r="27"/><circle class="run" cx="32" cy="32" r="27" pathLength="100"/><path class="one" d="M22 20L38 32L22 44ZM43 20V44"/><path class="all" d="M14 21L28 32L14 43ZM30 21L44 32L30 43ZM50 21V43"/></svg>`;
  function jump(t) { snd.cut(); S.t = t; draw(t); }
  function one() { const t = reel.plan.next(S.t); if (t >= reel.plan.T.end) return finish(true); jump(t); }
  function all() { const { title } = reel.plan; if (o.short || S.t >= title) return finish(true); rate = 1.5; jump(title + .25); } // в первый раз название всё-таки покажем, но быстро
  function down(e) { if (e.button || e.target.closest?.('[data-snd]')) return; e.preventDefault(); release(); press = { id: e.pointerId, at: e.timeStamp }; const mine = press; el.classList.remove('demo'); el.classList.add('hold'); const r = el.querySelector('.ring'); r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; press.timer = setTimeout(() => requestAnimationFrame(() => { if (press === mine) { release(); all(); } }), HOLD); /* кадр ждём, чтобы на медленном телефоне уже поднятый палец не сошёл за долгое нажатие */ }
  function release() { if (!press) return; clearTimeout(press.timer); press = null; el.classList.remove('hold'); }
  function lift(e) { if (!press || e.pointerId !== press.id) return; const quick = e.timeStamp - press.at < TAP; release(); if (quick && e.type === 'pointerup') one(); }
  function key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(F\d+|Shift|Control|Alt|Meta|AltGraph|CapsLock)$/.test(e.key)) return; e.stopImmediatePropagation(); const b = [...el.querySelectorAll('button')];
    if (e.code === 'Tab') { e.preventDefault(); b[(b.indexOf(document.activeElement) + 1) % b.length].focus(); } else if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) all(); } else if (['Space', 'Enter', 'ArrowRight'].includes(e.code) && !(document.activeElement?.matches('[data-snd]') && e.code !== 'ArrowRight')) { e.preventDefault(); if (e.repeat) { if (!press && !S.held) { S.held = true; all(); } } else { S.held = false; one(); } }
  }
  function speaker() { const b = el.querySelector('[data-snd]'), on = snd.on && (snd.live || navigator.userActivation?.hasBeenActive); b.innerHTML = `<img src="${svgURL(ICON[on ? '🔊' : '🔇'])}" alt="">`; b.setAttribute('aria-label', on ? 'Выключить звук' : 'Включить звук'); b.classList.toggle('no', !on); S.loud = on; }
  function loop(now) {
    if (!S.on) return; raf = requestAnimationFrame(loop); const dt = Math.min(.1, Math.max(0, (now - was) / 1000)); was = now; if (document.hidden) return; const a = S.t, b = a + dt * rate, t0 = performance.now(); if (b >= reel.plan.T.end) return finish(false);
    snd.tick(a, b); o.view.step(Math.min(.05, dt)); draw(b); S.ms.push(performance.now() - t0); S.gaps.push(dt * 1000); if (S.loud !== (snd.on && (snd.live || !!navigator.userActivation?.hasBeenActive))) speaker(); slow = dt > .027 ? slow + 1 : Math.max(0, slow - 2); if (slow > 40 && dpr > 1) { slow = 0; dpr = Math.max(1, dpr - .5); size(); }
  }
  function play(opts) {
    if (S.on) return false; o = { calm: false, mute: false, short: false, home: false, ...opts }; reel = o.reel || INTRO; const t0 = o.from || 0; Object.assign(S, { on: true, t: t0, ms: [], gaps: [], held: false, bare: null }); slow = 0; rate = 1; press = null; dpr = Math.min(devicePixelRatio || 1, 2);
    el = document.createElement('section'); el.id = 'crash'; el.className = 'demo'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', reel.label);
    el.innerHTML = `<canvas aria-hidden="true"></canvas><button type="button" class="chip" data-snd></button><button type="button" class="next" aria-label="Следующий кадр. Чтобы пропустить всё, держи или нажми Escape">${SKIP}<span class="tip" aria-hidden="true">${Show.FINGER}</span></button><i class="ring" aria-hidden="true">${SKIP}</i>`; document.body.append(el); cv = el.querySelector('canvas'); g = cv.getContext('2d');
    snd = Sound(!o.mute, reel.sounds); snd.change = () => S.on && speaker(); speaker(); el.querySelector('[data-snd]').onclick = () => { const on = !S.loud; snd.set(on); if (on === o.mute) { o.mute = !on; o.onMute?.(o.mute); } speaker(); }; el.querySelector('.next').onclick = e => { if (!e.detail) one(); }; // с клавиатуры и для чтения с экрана
    el.addEventListener('pointerdown', down); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, lift); el.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('resize', size); document.addEventListener('visibilitychange', hush); addEventListener('keydown', key, true); el.querySelector('.next').focus({ preventScroll: true });
    size(); o.view.user = true; o.view.stop(); reel.open(o); draw(t0); was = performance.now(); raf = requestAnimationFrame(loop); return true;
  }
  // Всё, что своё у вступления
  const INTRO = {
    plan: C, scenes: DRAW, sounds: introSounds, label: 'Вступление: корабль летел, никто не держал кнопку «Не падать», корабль упал на странную планету, и экипаж стал мохнатым',
    open() { plotFree = !o.view.built.some(b => b.plot === 0) && o.view.site?.plot !== 0; o.view.bare(true); }, before(k) { if (k !== 'home') o.view.bare(true); }, hide: (k, t) => k !== 'home' || t - T.home < C.HOME.fall + .35,
    end() { aim({ x: 740, y: WY, w: 400, h: 292 }, 0, finale(), 1); o.view.bare(false); puppet(C.LEN.home); }, close() { o.view.bare(false); o.view.ship = true; },
  };
  S.kit = { shot, flat, space, aim, finale, toMap, dust, room, wob, letters, get g() { return g; }, get w() { return w; }, get h() { return h; }, get cam() { return cam; }, get o() { return o; } };
  const hush = () => { was = performance.now(); release(); snd?.hold(document.hidden); };
  // Всё вернуть городу: настоящих жителей, корабль на месте, троих у первого участка
  function stop() { if (!S.on) return false; S.on = false; document.documentElement.classList.remove('crashing'); cancelAnimationFrame(raf); release(); snd.end(); removeEventListener('resize', size); for (const k of ['pointerup', 'pointercancel']) removeEventListener(k, lift); document.removeEventListener('visibilitychange', hush); removeEventListener('keydown', key, true); reel.close(o); el.remove(); return true; }
  function finish(skipped) { const f = o.done; reel.end(o); o.view.user = true; if (!stop()) return; const eat = e => { e.stopPropagation(); e.preventDefault(); }; if (skipped) { addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 350); } f?.(skipped); } // тот же палец не должен нажать кнопку города под сценой
  // Для проверок: показать миг t и замереть, потом go() дальше
  function seek(t) { cancelAnimationFrame(raf); draw(t); } function go() { was = performance.now(); raf = requestAnimationFrame(loop); }
  return S;
})();
