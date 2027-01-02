// «Катышки» на экране: лапа, барабан, живые рожицы. Кто с кем слипся и когда конец, решает sim.js.
{
const { DT, W, H, KINDS, LAST, Drum, total, xp } = Katyshki, { LOOK, BOX, PAW, GOO, still, shade } = LINT, any = a => a[Math.floor(Math.random() * a.length)], TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const MON = World.HEROES.map(h => h.m), NAME = World.HEROES.map(h => h.name), SKILL = ['жижа: этот комок слипнется с любым', 'пинок: встряхнуть барабан', 'увезти мелочь'];
const I = (w = 4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`, SIGNS = [ // что сделает герой, картинкой
  `<svg ${XM} viewBox="0 0 64 64"><circle cx="21" cy="40" r="17" fill="#b7afc9" ${I()}/><circle cx="45" cy="40" r="15" fill="#5dbb57" ${I()}/><path d="M6 34Q4 12 32 13Q60 12 59 34Q54 42 50 32Q44 26 42 40Q38 52 34 36Q28 28 24 40Q20 48 17 34Q10 30 6 34Z" fill="#fff3da" ${I()}/></svg>`,
  `<svg ${XM} viewBox="0 0 64 64"><path d="M20 8H42V34Q60 34 58 52H18Z" fill="#8b3f1f" ${I()}/><path d="M20 15H42" stroke="#ffe08a" stroke-width="6"/><path d="M4 22L12 27M2 38H11M5 54L12 49" fill="none" ${I(5)}/></svg>`,
  `<svg ${XM} viewBox="0 0 64 64"><path d="M6 32Q22 30 30 12L46 20Q42 44 6 46Z" fill="#8fd6ff" ${I()}/><circle cx="47" cy="45" r="7" fill="#b7afc9" ${I(3.5)}/><circle cx="57" cy="32" r="5" fill="#9a6fe0" ${I(3.5)}/><circle cx="57" cy="56" r="4.500" fill="#ff86b6" ${I(3.5)}/></svg>`];
const HEAD = [[10, 'Мохнатище не вылезает. Моемся в тазу'], [9, 'Шапка по размеру только барабану'], [8, 'Пуфик просит не садиться'], [7, 'Мочалка мыла всех без спроса'], [6, 'Дедушка ищет причёску'], [4, 'Бельё чистое, катышки грязные'], [0, 'Машинка чихнула и извинилась']];

let d = null, x = 50, hold = null, queued = 0, acc = 0, T = 0, v = {}, back = null, vis = new Map(), gone = [], acts = [], bye = null, idle = 0, show = 0, ever = 0, peek = 0, fear = 0, key = '', away = 0, keys = 0, seen = null, beat = false;

const F = Frame({
  id: 'katyshki', title: 'Катышки', begin: 'Загрузить', prop: still(1), score: n => F.plural(n, ['очко', 'очка', 'очков']),
  lead: 'Бросай комки в барабан. Два одинаковых слипаются в один побольше.',
  trio: ['Обмакнёт комок в жижу, и тот слипнется с любым. Раз за партию.', 'Пнёт машинку, и куча подпрыгнет. Раз за партию.', 'Увезёт самую мелочь. Раз за партию.'],
  keys: 'Веди пальцем и отпусти. Клавиши: стрелки влево и вправо, пробел бросает, 1, 2 и 3 зовут героев.', rest: 'Барабан стоит. Комки переглядываются.',
  sound: on => Snd.set(on), scenes: lessons, busy: () => !!hold || !!bye || acts.length > 0, replay: () => F.hints.replay(),
  start(kind, levels) { Snd.init(); S.clear(); d = new Drum(Math.random() * 2 ** 32 >>> 0, levels); seen = Number.isFinite(F.mine().top) ? F.mine().top : 0; ever = Math.max(seen, 0); x = show = 50; hold = bye = null; beat = false; queued = acc = idle = peek = fear = away = keys = 0; vis = new Map(); gone = []; acts = []; key = ''; buttons(); if (F.teach) F.hints.guide.force = 'katyshki.drop'; },
  pause() { hold = null; keys = 0; queued = 0; }, resume() { Snd.init(); },
});
F.peek = () => ({ d, v, call }); // для проверок из консоли, как Frame.now
const S = Stage(document.getElementById('cv'), layout), { g } = S, team = document.getElementById('team'); for (const m of MON) S.mon(m);

// ---- раскладка. Стоя: окошко с целью и лоток над барабаном. Лёжа: по бокам, барабан во всю высоту ----
function layout() {
  const { W: w, H: h } = S, side = w > h && h <= 520, wide = w > h, top = side ? 6 : 64, foot = side ? 10 : 98, up = wide ? 31 : 50, room = w - (side ? 2 * 150 : 20), k = Math.min((h - top - foot) / (H + up + 7), room / (wide ? W + 62 : W + 10));
  const y = top + up * k + Math.max(0, (h - top - foot - (H + up + 7) * k) / 2), x0 = w / 2 - W * k / 2; v = { k, x: x0, y, wide, goal: wide ? [x0 - 19 * k, y + 2 * k, 11.5 * k] : [x0 + 12 * k, y - 39 * k, 9.5 * k], tray: wide ? [x0 + (W + 19) * k, y + 2 * k, 11.5 * k] : [x0 + 88 * k, y - 39 * k, 9.5 * k] }; paint(); pics = [];
}
const at = (a, b) => [v.x + a * v.k, v.y + b * v.k];
function paint() {
  const { k, x: X, y: Y } = v; if (!k) return; const w = W * k, h = H * k, c = Katyshki.CORNER * k, tub = (q, o) => { q.beginPath(); q.moveTo(X - o, Y - 17 * k); q.lineTo(X - o, Y + h - c); q.arc(X + c, Y + h - c, c + o, Math.PI, Math.PI / 2, true); q.lineTo(X + w - c, Y + h + o); q.arc(X + w - c, Y + h - c, c + o, Math.PI / 2, 0, true); q.lineTo(X + w + o, Y - 17 * k); };
  back = S.layer(q => {
    q.lineJoin = q.lineCap = 'round'; q.fillStyle = '#a6d9cd'; q.fillRect(0, 0, S.W, S.H); q.fillStyle = '#99cfc2'; for (let y = 24; y < S.H; y += 48) for (let x = (y / 48 | 0) % 2 * 24 + 12; x < S.W; x += 48) { q.beginPath(); q.arc(x, y, 9, 0, 7); q.fill(); }
    // корпус машинки
    const m = (v.wide ? 33 : 5) * k, t = Y - (v.wide ? 13 : 50) * k, b = Y + h + 6 * k, box = (l, t, w, h, r, f) => { q.fillStyle = f; q.beginPath(); q.roundRect(l, t, w, h, r); q.fill(); q.lineWidth = 3.5; q.strokeStyle = INK; q.stroke(); };
    for (const s of [.12, .8]) box(X - m + (w + 2 * m) * s, b - 6, (w + 2 * m) * .08, 12, 4, '#6b5a78'); box(X - m, t, w + 2 * m, b - t, 22, '#fdf3e4'); q.strokeStyle = '#e6d5bd'; q.lineWidth = 3; q.beginPath(); q.moveTo(X - m + 9, t + 26); q.lineTo(X - m + 9, b - 26); q.stroke();
    // барабан: дырочки стоят на месте
    q.fillStyle = '#8fa3c4'; q.strokeStyle = INK; q.lineWidth = 3.5; tub(q, 2.6 * k); q.closePath(); q.fill(); q.stroke(); q.fillStyle = '#dfe9f6'; tub(q, 0); q.closePath(); q.fill(); q.save(); tub(q, 0); q.closePath(); q.clip(); q.fillStyle = '#cbd9ec'; for (let i = 0; i < 11; i++) for (let j = 0; j < 15; j++) { q.beginPath(); q.arc(X + (i * 10 + (j % 2 ? 5 : 0)) * k, Y + (j * 9 - 8) * k, 1.5 * k, 0, 7); q.fill(); } q.restore(); q.lineWidth = 3; q.strokeStyle = INK; tub(q, 0); q.stroke();
  });
}
// Картинка комка нужного размера: рисуется один раз на раскладку
let pics = []; const pic = (k, kind = 0) => pics[k + kind * 20] ??= (() => { const n = Math.min(900, Math.ceil(KINDS[k].r * v.k * 2 * BOX * S.dpr)), m = Math.max(n, kind ? 96 : 24); return S.pic(['k', 's', 'f'][kind] + k + '.' + m, kind === 1 ? shade(k) : kind === 2 ? still(k) : LOOK[k].svg, m, m); })();
const lens = ([x, y, r]) => { g.fillStyle = '#8fa3c4'; g.strokeStyle = INK; g.lineWidth = 3.5; g.beginPath(); g.arc(x, y, r + 4, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fffaf0'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); }; // окошко лежит поверх лапы: лапа уходит за него
const warm = () => { for (let k = 0; k <= LAST; k++) { pic(k); } };

// ---- герои: лицо и картинка того, что будет. Слов нет ----
function buttons() {
  if (!d) return; const q = d.left.join() + d.glue; if (q === key) return; key = q;
  team.innerHTML = MON.map((m, i) => `<button type="button" data-who="${i}" ${d.left[i] ? '' : 'disabled'} aria-label="${NAME[i]}: ${SKILL[i]}"><img src="${monURL(m)}" alt=""><img src="${svgURL(SIGNS[i])}" alt=""></button>`).join('');
}
function call(i) { if (F.mode !== 'play' || !d || bye) return; Snd.init(); if (!d.use(i)) return; F.hints.did('katyshki.skill' + i); acts.push({ who: i, t: 0 }); idle = 0; buttons(); }
team.addEventListener('click', e => { const b = e.target.closest('[data-who]'); if (b) { call(+b.dataset.who); b.blur(); } });

// ---- ввод: палец ведёт, отпустил и бросил. Поторопился: бросок подождёт долю секунды ----
const aim = e => { x = clamp((e.clientX - v.x) / v.k, 0, W); idle = 0; };
function drop() { if (!d || F.mode !== 'play' || bye) return; if (!d.can) { queued = .45; return; } queued = 0; if (d.drop(x)) { F.hints.did('katyshki.drop'); away = .22; idle = 0; } }
S.cv.addEventListener('pointerdown', e => { e.preventDefault(); if (F.mode !== 'play' || !d || bye || hold || e.button > 0) return; Snd.init(); hold = e.pointerId; S.cv.setPointerCapture(hold); aim(e); });
S.cv.addEventListener('pointermove', e => { if (F.mode === 'play' && (e.pointerId === hold || hold === null && e.pointerType === 'mouse')) aim(e); });
S.cv.addEventListener('pointerup', e => { if (e.pointerId !== hold) return; hold = null; aim(e); drop(); }); S.cv.addEventListener('pointercancel', e => { if (e.pointerId === hold) hold = null; });
addEventListener('keydown', e => {
  if (F.mode !== 'play' || !d) return; if (/^Digit[123]$/.test(e.code)) { if (!e.repeat) call(+e.code[5] - 1); return; }
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { e.preventDefault(); keys = e.code === 'ArrowLeft' ? -1 : 1; if (!e.repeat) x = clamp(x + keys * 2, 0, W); idle = 0; } if ((e.code === 'Space' || e.code === 'ArrowDown') && !e.target.closest('button')) { e.preventDefault(); if (!e.repeat) { Snd.init(); drop(); } }
});
addEventListener('keyup', e => { if (e.code === 'ArrowLeft' && keys < 0 || e.code === 'ArrowRight' && keys > 0) keys = 0; }); addEventListener('blur', () => { keys = 0; hold = null; });

// ---- подсказки показом ----
const spot = () => { let best = null; for (const b of d.list) if (b.k === d.now && d.list.every(q => q === b || Math.abs(q.x - b.x) > q.r + 2 || q.y > b.y) && (!best || b.y < best.y)) best = b; return best ? best.x : x > 50 ? 28 : 72; }; let demo = null;
function lessons() {
  if (!d || !v.k || bye) return []; const btn = i => () => team.querySelector(`[data-who="${i}"]:not(:disabled)`), small = d.list.filter(b => b.k <= 2).length;
  return [d.can && { key: 'katyshki.drop', beats: [{ lead: 'paw', to: 'spot' }], bare: true, wait: .7, again: 4, at: n => n === 'paw' ? at(demo ?? x, 30) : at(spot(), 30), play({ hand }) { demo ??= x; if (hand) x = demo + (spot() - demo) * hand.k; }, stop() { if (demo !== null && hold === null && F.mode === 'play') x = demo; demo = null; } },
    d.left[1] && d.fill > .86 && { key: 'katyshki.skill1', beats: [{ tap: 'it' }], wait: .4, again: 3, at: btn(1) }, d.left[2] && d.fill > .7 && small > 3 && { key: 'katyshki.skill2', beats: [{ tap: 'it' }], wait: 1.4, at: btn(2) }, d.left[0] && d.fill > .6 && { key: 'katyshki.skill0', beats: [{ tap: 'it' }], wait: 1.6, at: btn(0) }];
}

// ---- события физики ----
const look = b => { let q = vis.get(b.id); if (!q) vis.set(b.id, q = { s: 0, vs: 0, dx: 0, dy: 1, joy: 0, blink: 2 + Math.random() * 5, px: b.x, py: b.y, pa: b.a, wide: 0, ex: 0, ey: 0 }); return q; };
const poke = (b, nx, ny, f) => { const q = look(b); q.dx = nx; q.dy = ny; q.vs += f; };
function react() {
  for (const e of d.ev.splice(0)) {
    const [X, Y] = at(e.x, e.y);
    if (e.t === 'drop') { Snd.play('drop'); look(e.b).px = e.b.x; }
    if (e.t === 'merge') {
      const c = [LOOK[e.k].col, '#fffaf0'], R = KINDS[e.k].r * v.k; Snd.play('merge', e.gen, e.k); for (const b of e.from) { gone.push({ b, x: e.x, y: e.y, t: 0, how: 'in' }); vis.delete(b.id); } const q = look(e.b); q.joy = .7 + e.k * .05; q.vs = 7; q.s = .1; q.dx = 0;
      S.spray(X, Y, 4 + e.k + e.gen * 2, c, 70 + R * 1.6, { g: 160, r: 3 + e.k * .5 }); S.shake = Math.max(S.shake, e.k > 5 ? .15 + (e.k - 5) * .12 : 0); if (e.gen > 1 || e.k > 4) S.pop(X, Y - R * .4, '+' + e.pts, '#fffaf0', 17 + Math.min(12, e.gen * 2 + e.k * .6));
      if (e.gen === 5 || e.gen === 8) S.cry(e.gen === 5 ? 'СЛИПЛОСЬ!' : 'КОМ В ГОРЛЕ!', .36); if (e.rec && e.k > ever) { if (e.k > 4) { Snd.play('fresh'); S.spray(...v.goal, 12, c, 130, { g: 100, r: 4 }); } ever = e.k; peek = 1; }
    }
    if (e.t === 'burst') { Snd.play('merge', 11, 10); S.cry('ЛОПНУЛИ!', .36); S.shake = 1; for (let i = 0; i < 4; i++) S.spray(X + (i - 1.5) * 40, Y, 20, ['#1fb5a8', '#fffaf0', '#a8f0dd'], 320); }
    if (e.t === 'sock') { Snd.play('sock'); S.spray(X, Y, 1, ['#fff'], 200, { img: S.pic('sock', ICON['🧦'], 96, 96), vy: -260, r: 8, g: 500, l: 1.1 }); S.pop(X, Y - 20, '+' + Math.round(Katyshki.PAY.find * F.boost), '#9ddcff', 26); }
    if (e.t === 'gulp') { gone.push({ b: e.b, x: e.x, y: e.y, t: -.25 - Math.random() * .15, how: 'suck' }); vis.delete(e.b.id); } if (e.t === 'kasha') Snd.play('kasha'); if (e.t === 'kick') { Snd.play('kick'); S.shake = 1; for (const b of d.list) poke(b, 0, 1, 6); }
    if (e.t === 'end') finale(e.b);
  }
}
function hits() { for (const b of d.list) if (b.hit > 45) { poke(b, b.hx, b.hy, Math.min(8, b.hit / 45)); Snd.play('hit', b.hit, b.k); } }
// Кто торчал, тот и чихнул: всё вылетает из барабана. Потом итог
function finale(b) { bye = { b, t: 0, blown: false }; hold = null; Snd.play('sneeze'); db(); }
const db = () => { if (d.best > seen) F.save(m => { m.top = Math.max(Number.isFinite(m.top) ? m.top : 0, d.best); }); };
function blow() { bye.blown = true; S.shake = 1; S.cry('АПЧХИ!', .4); for (const b of d.list) { b.vx = (b.x - bye.b.x) * 2.2 + (Math.random() - .5) * 90; b.vy = -260 - Math.random() * 190 - (H - b.y) * .6; b.w = (Math.random() - .5) * 14; } }
function done() {
  const t = total(d, F.boost), k = d.best, up = k < LAST ? `<span class="arrow"></span><img src="${svgURL(k + 1 > Math.max(seen, k) ? shade(k + 1) : still(k + 1))}" alt="">` : ''; bye = null;
  F.finish({ head: HEAD.find(h => k >= h[0])[1], big: `<span class="lump"><img src="${svgURL(still(k))}" alt="${KINDS[k].name}">${up}</span>${F.plural(t.points, ['очко', 'очка', 'очков']).replace(/\s([а-я]+)$/, ' <small>$1</small>')}`, text: `Самый большой комок: ${KINDS[k].name.toLowerCase()}.`, socks: t.socks, score: t.points, xp: xp(d), rows: [['Бросков', d.drops], ['Слиплось', d.merges], ['Самая длинная цепочка', d.top], ...(d.found ? [['Носков нашлось в комке', d.found]] : [])] });
}

// ---- рожица. Глаза смотрят на того, кто падает или висит в лапе ----
function face(b, q, R, X, Y, rot, dt, eye) {
  const L = LOOK[b.k], scare = b.over > 0 || b.y - b.r < 7 && b.met && !(b.y - b.r < -30), joy = q.joy > 0, ca = Math.cos(rot), sa = Math.sin(rot); q.wide += ((scare ? 1 : 0) - q.wide) * Math.min(1, dt * 9); q.blink -= dt; if (q.blink < -.13) q.blink = 2.5 + Math.random() * 5;
  const tx = eye[0] - X, ty = eye[1] - Y, td = Math.hypot(tx, ty) || 1, m = Math.min(1, dt * 12); q.ex += ((tx * ca + ty * sa) / td - q.ex) * m; q.ey += ((-tx * sa + ty * ca) / td - q.ey) * m; g.strokeStyle = INK; g.lineCap = g.lineJoin = 'round'; const lw = Math.max(1.3, Math.min(3.4, R * .055)); g.lineWidth = lw;
  for (let i = 0; i < L.eyes.length; i++) {
    const [ex, ey, er] = L.eyes[i], r = er * R * (1 + q.wide * .22), x0 = ex * R, y0 = ey * R;
    if (joy && !scare) { g.lineWidth = lw * 1.5; g.beginPath(); g.arc(x0, y0 + r * .35, r * .75, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); g.lineWidth = lw; continue; }
    if (q.blink < 0 && !scare) { g.beginPath(); g.moveTo(x0 - r * .8, y0); g.lineTo(x0 + r * .8, y0); g.stroke(); continue; }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x0, y0, r, 0, TAU); g.fill(); g.stroke(); const p = r * (.56 - q.wide * .2), o = r - p - lw * .3; g.fillStyle = '#24102e'; g.beginPath(); g.arc(x0 + q.ex * o, y0 + q.ey * o, p, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x0 + q.ex * o - p * .3, y0 + q.ey * o - p * .35, p * .32, 0, TAU); g.fill();
    if (L.ring === i) { g.strokeStyle = '#e0a43a'; g.lineWidth = lw * 1.3; g.beginPath(); g.arc(x0, y0, r * 1.16, 0, TAU); g.stroke(); g.strokeStyle = INK; g.lineWidth = lw; }
    if (L.brow && !scare) { const s = ex < 0 ? 1 : -1; g.lineWidth = lw * 2.2; g.beginPath(); g.moveTo(x0 - s * r, y0 - r * 1.5); g.lineTo(x0 + s * r * .9, y0 - r * .75); g.stroke(); g.lineWidth = lw; }
  }
  const [mx, my, mw, kind] = L.mouth, x1 = mx * R, y1 = my * R, w = mw * R / 2; g.fillStyle = '#5b1233';
  if (scare) { g.beginPath(); g.ellipse(x1, y1 + w * .2, Math.max(R * .1, w * .45), Math.max(R * .12, w * .55), 0, 0, TAU); g.fill(); g.stroke(); return; }
  if (kind === 'huge') { g.beginPath(); g.moveTo(x1 - w, y1); g.quadraticCurveTo(x1, y1 + w * .35, x1 + w, y1); g.quadraticCurveTo(x1 + w * .8, y1 + w * 1.25, x1, y1 + w * 1.25); g.quadraticCurveTo(x1 - w * .8, y1 + w * 1.25, x1 - w, y1); g.fill(); g.stroke(); g.fillStyle = '#ff6f91'; g.beginPath(); g.ellipse(x1 + w * .1, y1 + w * .98, w * .45, w * .2, 0, 0, TAU); g.fill(); g.fillStyle = '#fffaf0'; for (const s of [-.62, -.2, .22, .6]) { const ty = y1 + w * .17 * (1 - s * s); g.beginPath(); g.moveTo(x1 + (s - .15) * w, ty); g.lineTo(x1 + s * w, ty + w * .3); g.lineTo(x1 + (s + .15) * w, ty); g.closePath(); g.fill(); g.stroke(); } return; }
  if (joy) { g.beginPath(); g.moveTo(x1 - w, y1 - w * .1); g.quadraticCurveTo(x1, y1 + w * .1, x1 + w, y1 - w * .1); g.quadraticCurveTo(x1 + w * .7, y1 + w * 1.1, x1, y1 + w * 1.1); g.quadraticCurveTo(x1 - w * .7, y1 + w * 1.1, x1 - w, y1 - w * .1); g.fill(); g.stroke(); return; }
  g.beginPath(); if (kind === 'line') { g.moveTo(x1 - w, y1); g.lineTo(x1 + w, y1 + w * .12); } else if (kind === 'wave') { g.moveTo(x1 - w, y1); g.quadraticCurveTo(x1 - w * .5, y1 - w * .4, x1, y1); g.quadraticCurveTo(x1 + w * .5, y1 + w * .4, x1 + w, y1); } else { g.moveTo(x1 - w, y1); g.quadraticCurveTo(x1, y1 + w * .9, x1 + w, y1); }
  if (kind === 'teeth') { g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x1 - R * .11, y1 + w * .4, R * .11, R * .2, R * .02); g.roundRect(x1, y1 + w * .4, R * .11, R * .2, R * .02); g.fill(); g.stroke(); return; }
  if (kind === 'fangs') { g.quadraticCurveTo(x1, y1 + w * .25, x1 - w, y1); g.fill(); g.stroke(); g.fillStyle = '#fff'; for (const s of [-.5, .5]) { g.beginPath(); g.moveTo(x1 + (s - .16) * w, y1 + w * .3); g.lineTo(x1 + s * w, y1 - w * .12); g.lineTo(x1 + (s + .16) * w, y1 + w * .3); g.closePath(); g.fill(); g.stroke(); } return; }
  g.stroke(); if (kind === 'tongue') { g.fillStyle = '#ff6f91'; g.beginPath(); g.ellipse(x1 + w * .3, y1 + w * .62, w * .32, w * .42, 0, 0, TAU); g.fill(); g.stroke(); }
}
function lump(b, q, X, Y, R, rot, dt, eye, goo) {
  const s = S.calm ? 0 : clamp(q.s, -.3, .3), side = R * 2 * BOX; g.save(); g.translate(X, Y); if (s) { const a = Math.atan2(q.dy, q.dx); g.rotate(a); g.scale(1 - s, 1 + s * .8); g.rotate(-a); } g.rotate(rot);
  if (b.sock) { const n = R * 1.5; g.drawImage(S.pic('sock', ICON['🧦'], 96, 96), R * .1, -R * 1.45, n, n); }
  g.drawImage(pic(b.k), -side / 2, -side / 2, side, side); const p = clamp(b.over / Katyshki.HOLD); if (p > 0) { g.globalAlpha = p * .62; g.fillStyle = '#f0324a'; g.beginPath(); g.arc(0, 0, R * .98, 0, TAU); g.fill(); g.globalAlpha = 1; }
  if (goo) g.drawImage(S.pic('goo', GOO, 272, 272), -side / 2, -side / 2, side, side); face(b, q, R, X, Y, rot, dt, eye); g.restore();
}
const puff = b => 1 + (S.calm ? .5 : 1) * .2 * clamp(b.over / Katyshki.HOLD) ** 2; // торчит и раздувается: вот-вот чихнёт

function draw(dt) {
  T += dt; S.begin(dt); g.drawImage(back, 0, 0, S.W, S.H); const { k } = v, mix = acc / DT, fly = d.flying, X0 = Drum.clampX(d.now, show), hx = v.x + X0 * k, drop = [hx, v.y - (KINDS[d.now].r + 3) * k]; let eye = d.list[d.list.length - 1] === fly && fly ? at(fly.x, fly.y) : drop;
  if (bye && !bye.blown) eye = at(bye.b.x, bye.b.y); const glas = acts.find(a => a.who === 2); if (glas) eye = [v.x + W * k * .5, v.y - 20 * k];
  // черта: верёвочка поперёк барабана. Чем ближе куча, тем заметнее
  const hot = clamp((d.fill - .62) / .38), dang = clamp(d.danger); g.lineCap = 'round'; g.setLineDash([k * 2.4, k * 3.4]); g.lineWidth = 2 + hot * 1.5; g.strokeStyle = dang > 0 ? '#e2374f' : `rgba(226,55,79,${.28 + hot * .6})`; g.beginPath(); g.moveTo(v.x + 2 * k, v.y); g.lineTo(v.x + (W - 2) * k, v.y); g.stroke(); g.setLineDash([]);
  // куда упадёт
  if (!bye && d.can && F.mode !== 'pause') { let y = H; for (const b of d.list) { const r = b.r + KINDS[d.now].r, dx = X0 - b.x; if (dx < r && dx > -r) y = Math.min(y, b.y - Math.sqrt(r * r - dx * dx) + KINDS[d.now].r); } g.strokeStyle = 'rgba(51,37,63,.28)'; g.lineWidth = 3; g.setLineDash([1, 9]); g.beginPath(); g.moveTo(hx, v.y + 3 * k); g.lineTo(hx, v.y + y * k); g.stroke(); g.setLineDash([]); }
  for (const b of d.list) {
    const q = look(b); q.joy = Math.max(0, q.joy - dt); q.vs += (-260 * q.s - 15 * q.vs) * dt; q.s += q.vs * dt; const m = bye ? 1 : mix, px = q.px + (b.x - q.px) * m, py = q.py + (b.y - q.py) * m, [X, Y] = at(px, py); lump(b, q, X, Y, b.r * k * puff(b), q.pa + (b.a - q.pa) * m, dt, eye, b.glue > 0);
  }
  gone = gone.filter(q => (q.t += dt) < (q.how === 'in' ? .1 : .5)); for (const q of gone) { const p = clamp(q.t / (q.how === 'in' ? .1 : .5)), e = p * p, tx = q.how === 'in' ? q.x : 50 + Math.sin(p * 9) * 6, ty = q.how === 'in' ? q.y : -20, [X, Y] = at(q.b.x + (tx - q.b.x) * e, q.b.y + (ty - q.b.y) * e); lump(q.b, { s: 0, dx: 1, dy: 0, joy: 0, blink: 9, wide: q.how === 'in' ? 0 : 1, ex: 0, ey: 0 }, X, Y, q.b.r * k * (1 - e * (q.how === 'in' ? .25 : .6)), q.b.a + p * (q.how === 'in' ? 0 : 7), 0, eye); }
  // лапа с комком
  if (!bye) {
    const r = KINDS[d.now].r * k, has = d.can || away <= 0 && !d.flying, lift = away > 0 ? Math.sin(clamp(away / .22) * Math.PI) * -6 : 0, grip = S.pic('paw', PAW, 200, 260), pw = clamp(r * 1.15, 26, 15 * k), ph = pw * 1.3, held = { k: d.now, x: X0, y: -20, r: KINDS[d.now].r, over: 0, met: false, sock: d.drops === d.lucky, glue: 0 }, yy = drop[1] - r - ph * .52 + lift, sway = S.calm ? 0 : Math.sin(T * 2.2) * .03;
    g.fillStyle = '#ff6fae'; g.strokeStyle = INK; g.lineWidth = 3; const aw = pw * .36; g.beginPath(); g.rect(hx - aw / 2, -20, aw, Math.max(0, yy + ph * .1 + 20)); g.fill(); g.stroke();
    if (has) { paw.s = Math.min(1, paw.s + dt * 7); lump(held, paw.q, hx, drop[1] + lift, r * (.5 + .5 * paw.s), sway, dt, [hx, v.y + H * k], d.glue); } else paw.s = 0; g.drawImage(grip, hx - pw / 2, yy, pw, ph);
  }
  // окошки: слева кого ещё не было, справа следующий
  lens(v.goal); lens(v.tray); const want = Math.min(LAST, d.best + 1), [gx, gy, gr] = v.goal, [nx, ny, nr] = v.tray; peek = Math.max(0, peek - dt * 1.6); const big = gr * 1.55 * (1 + (S.calm ? 0 : Math.sin(peek * Math.PI) * .3)); g.drawImage(pic(want, want > ever ? 1 : 2), gx - big / 2 * BOX * .82, gy - big / 2 * BOX * .82, big * BOX * .82, big * BOX * .82);
  const nk = .55 + .45 * Math.sqrt(KINDS[d.next].r / KINDS[4].r), ns = nr * 1.5 * nk * 1.1; g.drawImage(pic(d.next, 2), nx - ns / 2 * BOX * .8, ny - ns / 2 * BOX * .8, ns * BOX * .8, ns * BOX * .8);
  heroes(dt); S.fx(dt);
}
const paw = { s: 1, q: { s: 0, vs: 0, dx: 0, dy: 1, joy: 0, blink: 4, wide: 0, ex: 0, ey: 1 } };
// Герой выходит, делает своё и уходит
function heroes(dt) {
  acts = acts.filter(a => (a.t += dt) < .95); const { k } = v; for (const a of acts) {
    const p = a.t / .95, io = Math.sin(Math.min(1, p) * Math.PI), h = 34 * k, w = h * 72 / 92, put = (X, Y, r = 0, f = 1) => { g.save(); g.translate(X, Y); g.rotate(r); g.scale(f, 1); g.drawImage(S.mon(MON[a.who]), -w / 2, -h / 2, w, h); g.restore(); };
    if (a.who === 0) put(v.x + Drum.clampX(d.now, show) * k + w * .8, v.y - 26 * k - (1 - io) * 40 * k, -.25 * io); if (a.who === 1) put(v.x + W * k + w * .9 - io * w * .7, v.y + (H - 18) * k, -.5 * io); if (a.who === 2) put(v.x + W * k * .5, v.y - 20 * k - (1 - Math.min(1, io * 1.6)) * 50 * k, S.calm ? 0 : Math.sin(a.t * 22) * .07);
  }
}
S.loop(dt => {
  if (!v.k) return; if (F.mode === 'home') { warm(); return; } if (!d) return;
  if (F.mode === 'play') {
    idle += dt; away = Math.max(0, away - dt); if (keys) { x = clamp(x + keys * dt * 75, 0, W); idle = 0; } show += (x - show) * Math.min(1, dt * (S.calm ? 60 : 32));
    if (queued > 0) { queued -= dt; if (d.can) drop(); }
    if (!bye) { acc += dt; while (acc >= DT && !bye) { for (const b of d.list) { const q = look(b); q.px = b.x; q.py = b.y; q.pa = b.a; } d.step(); acc -= DT; hits(); react(); } if (vis.size > d.list.length + 20) { const ids = new Set(d.list.map(b => b.id)); for (const i of vis.keys()) if (!ids.has(i)) vis.delete(i); } }
    else { bye.t += dt; if (S.calm ? bye.t > 1 : bye.t > 2) { done(); return; } if (bye.t > .55 && !bye.blown) S.calm ? (bye.blown = true, S.cry('АПЧХИ!', .4)) : blow(); if (bye.blown && !S.calm) for (const b of d.list) { const q = look(b); b.vy += 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; q.px = b.x; q.py = b.y; } }
    fear -= dt; if (d.danger > .15 && !bye && fear <= 0) { fear = .5 - d.danger * .2; Snd.play('fear', d.danger); }
    const t = total(d, F.boost), rec = F.best; F.hud(String(t.points), t.points ? t.socks : 0, rec ? clamp(t.points / rec) : 0); buttons(); document.body.classList.toggle('first', !rec); if (rec && t.points > rec && !beat) { beat = true; Snd.play('fresh'); S.cry('РЕКОРД!', .36); } document.body.classList.toggle('beat', beat);
  }
  draw(F.mode === 'play' ? dt : 0);
});
}
