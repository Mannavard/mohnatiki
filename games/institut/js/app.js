// Институт на экране: прицел, камера сверху, картинка. Кто куда укатился, решает sim.js.
{
const { DT, W, H, R, START, ROOMS, HERO, RANKS, POWER_MIN, Room, build, total, xp } = Institut, any = a => a[Math.floor(Math.random() * a.length)], TAU = Math.PI * 2;
const MON = World.HEROES.map(h => h.m), NAME = World.HEROES.map(h => h.name), COL = ['#ff4f9a', '#2fb2ff', '#ffc414'];
const CAP = `<svg ${XM} viewBox="0 0 72 40"><path d="M18 16V28Q36 38 54 28V16Z" fill="#4c3578" stroke="${INK}" stroke-width="3"/><path d="M3 14L36 3L69 14L36 26Z" fill="#6b4fa0" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M36 14L62 18V31" fill="none" stroke="#ffc531" stroke-width="3"/><circle cx="62" cy="33" r="4" fill="#ffc531" stroke="${INK}" stroke-width="2"/></svg>`;
const PEEL = `<svg ${XM} viewBox="0 0 72 64"><g stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"><path d="M36 22Q20 24 6 46Q4 52 11 51Q24 42 33 34Q32 48 36 58Q41 60 43 54Q44 42 41 33Q52 42 62 47Q69 47 66 41Q54 24 42 22Z" fill="#ffd21f"/><path d="M33 24L35 7Q40 3 44 8L43 24Q38 28 33 24Z" fill="#ffe66b"/><path d="M35 9L36 4H43L44 9Z" fill="#8b5a1f"/></g><path d="M31 28Q20 34 12 46M39 32Q38 46 39 54M46 28Q55 36 63 43" fill="none" stroke="#fff6b8" stroke-width="3.500" stroke-linecap="round"/></svg>`;
const TIP = ['Тапни: бросит жижу, и всех рядом раскидает', 'Тапни: пнёт сам себя и помчится дальше', 'Тапни туда, куда ей свернуть'];
const CRY = { fall: ['НАУЧНО!', 'ОЙ!', 'ТЕЗИС!', 'ШМЯК!', 'ДОКАЗАНО!'], banana: ['ПОСКОЛЬЗ!', 'ШКУРКА!'], post: ['БОЙНЬ!', 'ПУФ!'], kasha: ['ЖИЖА!'], kick: ['ПИНОК!'], turn: ['ВИЖУ ЦЕЛЬ!'] };
const HEAD = [[5, 'Институт закрыт: стоять некому'], [4, 'Диссертация почти защищена лбом'], [2, 'Наука шаталась, но местами устояла'], [0, 'Учёные доказали: сцепление бывает']];

let game = null, room = null, who = 0, aim = { a: -Math.PI / 2, p: .8 }, trace = null, drag = null, acc = 0, wait = 0, v = {}, back = null, next = null, cap = {}, looks = {}, intro = 0, ghosts = [], T = 0, asked = false; // asked: вторую попытку в этой партии уже предлагали

const F = Frame({
  id: 'institut', title: 'Институт поскальзывания', begin: 'Поступить', score: n => F.plural(n, ['балл', 'балла', 'баллов']),
  lead: 'Урони всю кафедру. Упавший сбивает соседа, сосед соседа, и это уже наука.',
  trio: ['Обычный, но с жижей. Тапни на ходу: жижа раскидает всех вокруг.', 'Тяжёлый, прёт сквозь толпу. Тапни на ходу: пнёт сам себя и ускорится.', 'На колёсах, катится дольше всех. Тапни, куда ей свернуть.'],
  keys: 'Оттяни палец назад и отпусти. Клавиши: стрелки, пробел, 1, 2, 3 для выбора героя.',
  rest: 'Все застыли в позе «я так и стоял». Комиссия делает вид, что верит.',
  sound: on => Snd.set(on), scenes: lessons, busy: () => !!drag || wait > 0 || intro > 0 || hold, replay: () => F.hints.replay(),
  start(kind, levels) { Snd.init(); S.clear(); game = game && !game.rooms.length ? game : fresh(); game.levels = levels; asked = hold = false; enter(); if (F.teach) F.hints.guide.force = 'institut.pull'; },
  pause() { cancel(); }, resume() { Snd.init(); },
});
const S = Stage(document.getElementById('cv'), layout), { g } = S, team = document.getElementById('team');
for (const m of MON) S.mon(m); S.pic('cap', CAP, 144, 80); S.pic('ban', PEEL, 144, 128);
FurText.warm(['ДОЦЕНТ!', 'ПРОФЕССОР!', 'АКАДЕМИК!', 'РЕКТОР!', 'ПАМЯТНИК!', 'ВСЕ ЛЕЖАТ!', 'УСТОЯЛИ!']);

// ---- кабинеты: следующий строится понемногу, пока игрок занят текущим ----
function fresh() { game = { rooms: [], seed: Math.random() * 2 ** 32 >>> 0 }; prepare(); return game; }
function prepare() { const l = game.rooms.length; next = l < ROOMS ? { it: build(l, (game.seed + l * 104729) >>> 0) } : null; }
function grow(ms) { if (!next || next.plan) return; const t = performance.now(); do { const q = next.it.next(); if (q.done) next.plan = q.value.plan; } while (!next.plan && performance.now() - t < ms); }
function enter() {
  grow(1e4); room = new Room(next.plan, game.levels); game.rooms.push(room); prepare(); looks = {}; ghosts = []; acc = wait = 0; intro = 1.5; who = 0; aim = { a: -Math.PI / 2, p: .8 }; trace = null; drag = null;
  const folk = F.db.s.residents.map(r => r.k).filter(k => !MON.some(m => m.join('') === k)); room.mons.forEach((m, i) => { looks[m.id] = folk.length && Math.random() < .8 ? World.toMon(any(folk)) : [i % 3, (i + 1) % 3, (i * 2 + 1) % 3, i % 3]; }); cap = {}; paintFloor(); buttons();
}
function buttons() {
  if (!room || hold) return; const h = room.hero, key = h ? 'go' + h.who + room.skill : 'aim' + who + room.left + room.over; if (team.dataset.k === key) return; team.dataset.k = key;
  team.innerHTML = h ? `<p id="tip">${room.skill ? TIP[h.who] : 'Едет. Наука сама себя не уронит'}</p>` : room.over ? '' : MON.map((m, i) => `<button type="button" data-who="${i}" aria-pressed="${i === who}" ${room.left.includes(i) ? '' : 'disabled'}><img src="${monURL(m)}" alt=""><span>${NAME[i]}<small>${room.left.includes(i) ? HERO[i].skill : 'укатился'}</small></span></button>`).join('');
}
// Вторая попытка: только если стоять остались один-два и только раз за партию. Место обычное, под столом, окон нет, стол ждёт сколько угодно
const ALMOST = 2; let hold = false;
function second() {
  if (asked || room.standing > ALMOST) return false; const last = who, box = document.createElement('div'); asked = true;
  if (!F.again(box, { text: `Ещё бросок: ${NAME[last]}`, gain: `ещё один бросок, ${NAME[last]}`, give: () => room.again(last), won: () => '', done: r => { hold = false; if (r.ok) { who = last; wait = 0; } else wait = .1; team.dataset.k = ''; buttons(); } })) return false;
  hold = true; team.dataset.k = 'second'; team.innerHTML = '<button type="button" class="go" id="next">Дальше</button>'; team.append(box); document.getElementById('next').onclick = () => { hold = false; wait = .01; team.dataset.k = ''; buttons(); }; return true;
}
function choose(i) { if (!room || room.hero || !room.left.includes(i)) return; if (i !== who) F.hints.did('institut.pick'); who = i; Snd.play('pick'); if (trace) look(); buttons(); }
team.addEventListener('click', e => { const b = e.target.closest('[data-who]'); if (b) { choose(+b.dataset.who); S.cv.focus?.(); } });

// ---- вид: на телефоне боком стол лежит набок ----
function layout() {
  const { W: w, H: h } = S, side = w > h && h <= 520, flat = w > h, box = side ? { x: 14, y: 62, w: w - 14 - 160, h: h - 72 } : { x: 12, y: 66, w: w - 24, h: h - 66 - 96 };
  const tw = flat ? H : W, th = flat ? W : H, k = Math.min((box.w - 16) / tw, (box.h - 16) / th); v = { flat, k, x: box.x + (box.w - tw * k) / 2, y: box.y + (box.h - th * k) / 2, w: tw * k, h: th * k }; paintFloor(); if (trace) look();
}
const at = (x, y) => v.flat ? [v.x + (H - y) * v.k, v.y + x * v.k] : [v.x + x * v.k, v.y + y * v.k];
const from = (sx, sy) => v.flat ? [(sy - v.y) / v.k, H - (sx - v.x) / v.k] : [(sx - v.x) / v.k, (sy - v.y) / v.k];
const turn = a => v.flat ? a + Math.PI / 2 : a; // угол стола в угол экрана
function paintFloor() {
  if (!v.k) return; const q0 = room; back = S.layer(q => {
    q.lineJoin = 'round'; q.fillStyle = '#a6d9cd'; q.fillRect(0, 0, S.W, S.H); q.fillStyle = '#99cfc2'; for (let y = 24; y < S.H; y += 48) for (let x = (y / 48 | 0) % 2 * 24 + 12; x < S.W; x += 48) { q.beginPath(); q.arc(x, y, 9, 0, 7); q.fill(); }
    q.fillStyle = INK; q.beginPath(); q.roundRect(v.x - 9, v.y - 9, v.w + 18, v.h + 23, 20); q.fill(); q.fillStyle = '#b9a4dc'; q.beginPath(); q.roundRect(v.x - 6, v.y - 6, v.w + 12, v.h + 12, 17); q.fill(); q.lineWidth = 3; q.strokeStyle = INK; q.beginPath(); q.roundRect(v.x, v.y, v.w, v.h, 10); q.stroke(); q.clip();
    q.fillStyle = '#fbf1dc'; q.fillRect(v.x, v.y, v.w, v.h); const c = 12.5 * v.k; q.fillStyle = '#f0e2c4'; for (let i = 0; i * c < v.w; i++) for (let j = i % 2; j * c < v.h; j += 2) q.fillRect(v.x + i * c, v.y + j * c, c, c);
    const [sx, sy] = at(START.x, START.y); q.fillStyle = '#e97f86'; q.strokeStyle = INK; q.lineWidth = 2.5; q.beginPath(); q.arc(sx, sy, 10.500 * v.k, 0, 7); q.fill(); q.stroke(); q.setLineDash([5, 5]); q.strokeStyle = '#fffaf0'; q.beginPath(); q.arc(sx, sy, 8.6 * v.k, 0, 7); q.stroke(); q.setLineDash([]);
    if (!q0) return;
    for (const p of q0.puddles) { const [x, y] = at(p.x, p.y), r = p.r * v.k; q.fillStyle = '#9fdcf2'; q.strokeStyle = '#4aa7cc'; q.lineWidth = 2.5; q.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, d = r * (1 + .06 * Math.sin(a * 5 + p.x)); q.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } q.closePath(); q.fill(); q.stroke(); q.strokeStyle = '#fff'; q.lineWidth = 4; q.lineCap = 'round'; q.beginPath(); q.arc(x, y, r * .7, 3.5, 4.4); q.stroke(); }
  });
}

// ---- прицел ----
const canAim = () => F.mode === 'play' && room && !room.hero && !room.over && !(wait > 0);
function look() { trace = room.trace(who, aim.a, aim.p); }
function cancel() { drag = null; trace = null; }
function go() { if (!canAim() || !room.launch(who, aim.a, aim.p)) return; F.hints.did('institut.pull'); trace = null; drag = null; Snd.play('launch'); buttons(); }
S.cv.addEventListener('pointerdown', e => {
  e.preventDefault(); if (F.mode !== 'play' || !room) return; Snd.init();
  if (room.hero) { trick(...from(e.clientX, e.clientY)); return; }
  if (!canAim() || drag) return; intro = Math.min(intro, .3); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, tick: 0, ok: false }; S.cv.setPointerCapture(e.pointerId);
});
S.cv.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return;
  const dx = drag.x - e.clientX, dy = drag.y - e.clientY, p = Math.hypot(dx, dy) / Math.min(150, Math.min(S.W, S.H) * .36); drag.ok = p >= POWER_MIN; if (!drag.ok) { trace = null; return; }
  aim = { a: Math.atan2(dy, dx) - (v.flat ? Math.PI / 2 : 0), p: Math.min(1, p) }; drag.dirty = true; const k = Math.round(aim.p * 10); if (k !== drag.tick) { drag.tick = k; Snd.play('pull', k / 10); } });
function drop(e) { if (!drag || e.pointerId !== drag.id) return; const ok = drag.ok && e.type === 'pointerup'; drag = null; ok ? go() : cancel(); }
S.cv.addEventListener('pointerup', drop); S.cv.addEventListener('pointercancel', drop);
addEventListener('keydown', e => {
  if (F.mode !== 'play' || !room) return; const d = { ArrowLeft: [-.035, 0], ArrowRight: [.035, 0], ArrowUp: [0, .05], ArrowDown: [0, -.05] }[e.code];
  if (/^Digit[123]$/.test(e.code)) { choose(+e.code[5] - 1); return; }
  if (e.code === 'Space' && !e.target.closest('button')) { e.preventDefault(); if (e.repeat) return; Snd.init(); if (room.hero) { const h = room.hero, m = room.mons.filter(m => !m.down).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0]; trick(m ? m.x : 50, m ? m.y : 50); } else go(); return; }
  if (d && canAim()) { e.preventDefault(); aim = { a: aim.a + d[0] * (e.shiftKey ? .25 : 1), p: Math.max(.2, Math.min(1, aim.p + d[1])) }; look(); }
});

// ---- подсказки показом: палец оттягивает героя, виден настоящий прицел, потом всё возвращается. На ходу палец касается там, где сработает приём ----
function trick(x, y) { const w = room.hero.who; if (room.use(x, y)) F.hints.did('institut.skill' + w); }
let demo = null; const DEMO = { a: -Math.PI / 2 + .12, p: .8 }, reach = () => Math.min(150, Math.min(S.W, S.H) * .36) * DEMO.p; // reach: сколько точек тянуть, как в прицеле
function lessons() {
  if (!room || !v.k) return []; const h = room.hero;
  if (h) return room.skill ? [{ key: 'institut.skill' + h.who, beats: [{ tap: 'it', sec: .9 }], wait: .2, again: .3, at: () => { const near = h.who === 2 && room.mons.filter(m => !m.down).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0]; return at((near || h).x, (near || h).y); } }] : [];
  if (!canAim()) return []; const s = at(START.x, START.y), a = turn(DEMO.a);
  return [{ key: 'institut.pull', beats: [{ pull: 'hero', to: 'back' }], bare: true, wait: .7, at: n => n === 'hero' ? s : [s[0] - Math.cos(a) * reach(), s[1] - Math.sin(a) * reach()],
    play({ hand }) { const p = hand && !hand.free ? hand.k * DEMO.p : 0; demo ??= { ...aim }; if (p >= POWER_MIN) { aim = { a: DEMO.a, p }; look(); } else trace = null; }, stop() { if (demo && !drag) { aim = demo; trace = null; } demo = null; } },
  room.left.length < 3 && room.left.some(i => i !== who) && { key: 'institut.pick', beats: [{ tap: '#team [aria-pressed="false"]:not(:disabled)' }], wait: 2.5 }];
}

// ---- события физики ----
function react() {
  for (const e of room.ev.splice(0)) {
    const [x, y] = at(e.x, e.y);
    if (e.t === 'hit') { Snd.play('hit', e.v); S.spray(x, y, Math.min(9, 2 + e.v / 25), ['#fff', '#ffe9b0'], 90 + e.v, { g: 0 }); S.shake = Math.max(S.shake, Math.min(.7, e.v / 260)); }
    if (e.t === 'fall') { Snd.play('fall', e.chain); const [cx, cy] = at(e.m.x, e.m.y); S.spray(cx, cy - 20, 1, ['#fff'], 260, { img: S.pic('cap', CAP, 144, 80), vy: -260, r: 7, g: 700, l: 1 }); S.pop(cx, cy - R * v.k * 2, `${any(CRY.fall)} +${e.pts}`, e.chain > 2 ? '#ffc531' : '#fffaf0', 17 + Math.min(6, e.chain)); }
    if (e.t === 'banana') { Snd.play('banana'); S.spray(x, y, 1, ['#fff'], 240, { img: S.pic('ban', PEEL, 144, 128), vy: -160, r: 7, l: .8 }); S.pop(x, y - 14, any(CRY.banana), '#ffe14d', 19); }
    if (e.t === 'post') { Snd.play('post'); e.p.puff = 1; if (e.v > 150) S.pop(x, y - 10, any(CRY.post), '#e6d8ff', 16); }
    if (e.t === 'wall') Snd.play('wall', e.v);
    if (e.t === 'skill') { const k = ['kasha', 'kick', 'turn'][e.who]; Snd.play(k); S.pop(x, y - 30, CRY[k][0], COL[e.who], 24); S.shake = .8; if (e.who === 0) { ghosts.push({ x: e.x, y: e.y, r: e.r, t: 0 }); S.spray(x, y, 26, ['#fff6dc', '#f3dfae', '#fffdf4'], 300, { g: 0, r: 9 }); } else S.spray(x, y, 14, [COL[e.who], '#fff'], 220, { g: 0 }); buttons(); }
    if (e.t === 'rest') {
      if (room.clear) { S.cry('ВСЕ ЛЕЖАТ!'); Snd.play('clear'); for (let i = 0; i < 4; i++) S.spray(v.x + v.w * (.2 + i * .2), v.y + v.h * .4, 12, ['#ffc531', '#ff6fa8', '#5cc85a', '#27b8d6'], 280); wait = 1.9; }
      else if (e.chain > 2) { S.cry(RANKS[Math.min(e.chain, RANKS.length) - 1].toUpperCase() + '!'); wait = .9; } else wait = .35;
      if (room.over && !room.clear) { S.cry('УСТОЯЛИ!'); Snd.play('sad'); wait = 1.9; second(); } if (!room.over) who = room.left.includes(who) ? who : room.left[0]; buttons();
    }
  }
}
function done() {
  const t = total(game.rooms, F.boost), clears = game.rooms.filter(r => r.clear).length, best = Math.max(...game.rooms.map(r => r.best)), sum = k => game.rooms.reduce((a, r) => a + r[k], 0);
  F.finish({ head: HEAD.find(h => clears >= h[0])[1], big: F.plural(t.points, ['балл', 'балла', 'баллов']).replace(/\s([а-я]+)$/, ' <small>$1</small>'), text: best ? `Учёная степень: ${RANKS[Math.min(best, RANKS.length) - 1].toLowerCase()}. Выдана за цепочку ×${best}.` : 'Степень не выдана. Зато пол теперь чистый.', socks: t.socks, score: t.points, xp: xp(game.rooms), rows: [['Кабинетов уронили', `${clears} из ${ROOMS}`], ['Упало учёных', sum('felled')], ['Бросков', sum('throws')], ['Приёмов героев', sum('skills')]] });
}

// ---- картинка ----
function mon(m, look, x, y, o = {}) { // спрайт стоит в точке касания пола, упавший лежит и крутится
  const w = R * 2.55 * v.k, h = w * 92 / 72; g.fillStyle = 'rgba(51,37,63,.24)'; g.beginPath(); g.ellipse(x, y + R * .35 * v.k, w * .4, w * .2, 0, 0, 7); g.fill();
  g.save(); g.globalAlpha = o.fade ?? 1; g.translate(x, y); if (o.down) { g.rotate(o.rot); g.drawImage(S.mon(look), -w / 2, -h * .56, w, h); } else { g.rotate(o.rot || 0); g.scale(1 / (o.sq || 1), o.sq || 1); g.drawImage(S.mon(look), -w / 2, -h * .84, w, h); if (o.cap) g.drawImage(S.pic('cap', CAP, 144, 80), -w * .3, -h * .63, w * .6, w * .333); }
  if (o.down) for (let i = 0; i < 3 && !o.fast; i++) { const a = T * 5 + i * 2.1; g.fillStyle = '#ffc531'; g.strokeStyle = INK; g.lineWidth = 1.5; g.rotate(-o.rot); g.beginPath(); g.arc(Math.cos(a) * w * .42, Math.sin(a) * w * .16 - h * .3, 3.5, 0, 7); g.fill(); g.stroke(); g.rotate(o.rot); }
  g.restore();
}
function draw(dt) {
  T += dt; S.begin(dt); g.drawImage(back, 0, 0, S.W, S.H); const k = v.k, items = [];
  for (const q of ghosts) { q.t += dt; const [x, y] = at(q.x, q.y), p = Math.min(1, q.t * 5); g.globalAlpha = Math.max(0, 1 - q.t / 2.2); g.fillStyle = '#f3dfae'; g.strokeStyle = '#c9a55e'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 44; i++) { const a = i / 44 * TAU, d = q.r * k * p * (.86 + .14 * Math.sin(a * 7)); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.fill(); g.stroke(); g.globalAlpha = 1; } ghosts = ghosts.filter(q => q.t < 2.2);
  for (const b of room.bananas) if (!b.used) { const [x, y] = at(b.x, b.y), w = 11 * k; g.fillStyle = 'rgba(51,37,63,.18)'; g.beginPath(); g.ellipse(x, y + w * .25, w * .42, w * .16, 0, 0, 7); g.fill(); g.drawImage(S.pic('ban', PEEL, 144, 128), x - w / 2, y - w / 2, w, w * .89); }
  for (const p of room.posts) items.push([p, () => { const [x, y] = at(p.x, p.y); p.puff = Math.max(0, (p.puff || 0) - dt * 4); const r = p.r * k * (1 + .14 * Math.sin(p.puff * Math.PI)); g.lineWidth = 3; g.strokeStyle = INK; g.fillStyle = '#7d5fb8'; g.beginPath(); g.arc(x, y + r * .22, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#a98fe0'; g.beginPath(); g.arc(x, y - r * .1, r, 0, 7); g.fill(); g.stroke(); g.lineWidth = 2; g.strokeStyle = '#7d5fb8'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.beginPath(); g.moveTo(x, y - r * .1); g.lineTo(x + Math.cos(a) * r * .8, y - r * .1 + Math.sin(a) * r * .8); g.stroke(); } g.fillStyle = '#ffc531'; g.strokeStyle = INK; g.beginPath(); g.arc(x, y - r * .1, r * .2, 0, 7); g.fill(); g.stroke(); }]);
  for (const m of room.mons) { const c = cap[m.id] ??= { rot: 0, fade: 1 }; if (m.gone && (c.fade -= dt * 1.6) <= 0) continue; const s = Math.hypot(m.vx, m.vy); if (m.down) c.rot += (S.calm ? 0 : s * dt * .11) + (c.rot === 0 ? 1.2 : 0); items.push([m, () => { const [x, y] = at(m.x, m.y), lean = trace?.hit?.id === m.id; mon(m, looks[m.id], x, y, m.down ? { down: true, rot: c.rot, fast: s > 40, fade: Math.max(0, c.fade) } : { cap: true, rot: lean ? Math.sin(T * 30) * .06 : 0, sq: S.calm ? 1 : 1 + Math.sin(T * 3 + m.id) * .025 }); }]); }
  const h = room.hero; if (h) items.push([h, () => { const [x, y] = at(h.x, h.y), s = Math.hypot(h.vx, h.vy); if (s > 60 && !S.calm && Math.random() < .5) S.spray(x, y, 1, [COL[h.who]], 40, { g: 0, r: 4 }); mon(h, MON[h.who], x, y, { rot: S.calm ? 0 : Math.sin(T * 22) * Math.min(.3, s / 500), sq: 1 - Math.min(.12, s / 2200) }); }]);
  else if (!room.over) items.push([START, () => { const [x, y] = at(START.x, START.y), p = trace ? aim.p : 0, a = turn(aim.a); mon(null, MON[who], x - Math.cos(a) * p * 5 * k, y - Math.sin(a) * p * 5 * k, { sq: 1 - p * .16 + (S.calm || p ? 0 : Math.sin(T * 5) * .04) }); }]);
  if (trace && !h) { // путь до первого касания и куда полетит задетый
    const dots = trace.dots; g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 2; for (const [i, d] of dots.entries()) { const [x, y] = at(...d); g.beginPath(); g.arc(x, y, Math.max(2.4, 5 - i * .08), 0, 7); g.fill(); g.stroke(); }
    if (trace.end) { const [x, y] = at(...trace.end); g.lineWidth = 3; g.setLineDash([6, 5]); g.strokeStyle = COL[who]; g.beginPath(); g.arc(x, y, R * k, 0, 7); g.stroke(); g.setLineDash([]); }
  }
  items.sort((a, b) => at(a[0].x, a[0].y)[1] - at(b[0].x, b[0].y)[1]).forEach(i => i[1]());
  if (trace?.hit && !h) { const [x, y] = at(trace.hit.x, trace.hit.y), a = turn(trace.dir), l = 15 * k, ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l, line = () => { g.beginPath(); g.moveTo(x + Math.cos(a) * R * k, y + Math.sin(a) * R * k); g.lineTo(ex, ey); g.moveTo(ex - Math.cos(a - .6) * 11, ey - Math.sin(a - .6) * 11); g.lineTo(ex, ey); g.lineTo(ex - Math.cos(a + .6) * 11, ey - Math.sin(a + .6) * 11); g.stroke(); }; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = INK; line(); g.lineWidth = 4.5; g.strokeStyle = '#ffc531'; line(); }
  if (!h && !room.over && trace) { const [x, y] = at(START.x, START.y); g.lineCap = 'round'; g.lineWidth = 11; g.strokeStyle = INK; g.beginPath(); g.arc(x, y, 13 * k, -Math.PI / 2, -Math.PI / 2 + TAU * aim.p); g.stroke(); g.lineWidth = 6; g.strokeStyle = aim.p > .97 ? '#ff5a5f' : '#ffc531'; g.stroke(); }
  if (intro > 0 && F.mode === 'play') { intro -= dt; const t = `Кабинет ${game.rooms.length} из ${ROOMS}`, px = Math.min(22, S.W * .055), y = v.y + v.h * .47; g.globalAlpha = Math.min(1, Math.max(0, intro * 3)); g.font = `700 ${px}px Rubik,system-ui,sans-serif`; const w = Math.max(g.measureText(room.plan.name).width, 190) + 44; g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.roundRect(S.W / 2 - w / 2 - (S.W / 2 - v.x - v.w / 2), y - 38, w, 76, 22); g.fill(); g.stroke(); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; const cx = v.x + v.w / 2; g.fillText(room.plan.name, cx, y + 13); g.font = '700 16px Rubik,system-ui,sans-serif'; g.fillText(t, cx, y - 15); g.globalAlpha = 1; }
  S.fx(dt);
}
S.loop(dt => {
  if (F.mode === 'home') { if (!game || game.rooms.length) fresh(); grow(3); return; } // первый кабинет готов ещё до кнопки
  if (!room || !v.k) return;
  if (F.mode === 'play') {
    grow(3); if (drag?.dirty) { drag.dirty = false; look(); }
    if (room.hero) { acc += dt; while (acc >= DT && room.hero) { room.step(); acc -= DT; } }
    react(); if (!hold && wait > 0 && (wait -= dt) <= 0 && room.over) { if (game.rooms.length < ROOMS) enter(); else done(); }
    const t = total(game.rooms, F.boost); F.hud(`Кабинет ${game.rooms.length}/${ROOMS}`, t.points ? t.socks : 0, (game.rooms.length - 1 + (room.over ? 1 : 1 - room.standing / room.mons.length)) / ROOMS); buttons();
  }
  draw(F.mode === 'play' ? dt : 0);
});
}
