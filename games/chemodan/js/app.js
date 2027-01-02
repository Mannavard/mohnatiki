// «Чемодан» на экране. Что влезло, что ужалось и когда конец, решает sim.js: он считает ход сразу до конца, а здесь его кадры проигрываются по одному.
// Чужая цепочка никого не держит: взял следующую вещь и положил, остаток доиграется мигом.
{
const { W, H, THINGS, FORMS, SIZE, FIRST, LAST, Case, total, xp } = Chemodan, { LOOK, SIGNS } = LUGGAGE, TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = p => p * p * (3 - 2 * p), rnd = (a, b) => a + Math.random() * (b - a);
const MON = World.HEROES.map(h => h.m), NAME = World.HEROES.map(h => h.name), SKILL = ['жижа: залить дырки в самых полных рядах', 'пинок: вышибить самые большие вещи', 'поменять вещи на мелочь'];
const HEAD = [[15, 'Шкаф поехал. Чемодан остался'], [14, 'Жираф просит вернуть шею'], [13, 'Кактус обнял всех. Зря'], [12, 'Холодильник прошёл как ручная кладь'], [11, 'Труба просила место у окна'], [10, 'Зонтик раскрылся не вовремя'], [9, 'Штаны уехали без хозяина'], [8, 'Огурец предъявил паспорт'], [7, 'Мухомор прикинулся шляпой'], [0, 'Чемодан лопнул. Он терпел']];
const LIFT = 58, GAP = .15; // на сколько точек вещь висит над пальцем; секунд между звеньями цепочки

let d = null, v = {}, back = null, bag = null, V = new Map(), tray = [], hold = null, keyed = null, later = [], marks = [], flyers = [], acts = [], drips = [], T = 0, idle = 0, bite = 0, bv = 0, bye = null, seen = 0, ever = 0, peek = 0, beat = false, roll = 0, shown = 0, heat = { n: 0, cold: 0, k: 0, hop: 0 }, stuck = false, key = '', lids = { x: 0, y: 1, blink: 3, joy: 0 }, aim = null, ghost = null;

const F = Frame({
  id: 'chemodan', title: 'Чемодан', begin: 'Паковать', prop: LUGGAGE.thing(5).replace('<svg ', '<svg style="height:clamp(34px,7vh,60px)" '), score: n => F.plural(n, ['очко', 'очка', 'очков']),
  lead: 'Перетаскивай вещи в чемодан. Полный ряд или столбец утрамбуется.',
  trio: ['Зальёт жижей дырки в самых полных рядах, и они утрамбуются. Раз за партию.', 'Пнёт чемодан, и самые большие вещи вылетят. Раз за партию.', 'Поменяет вещи на мелочь. Раз за партию.'],
  keys: 'Тяни вещь пальцем или мышью. Клавиши: стрелки водят вещь, пробел кладёт, Q берёт другую. 1, 2 и 3 зовут героев.', rest: 'Вещи лежат тихо. Гусь подозрительно тихо.',
  sound: on => Snd.set(on), scenes: lessons, busy: () => !!hold || !!bye || later.length > 0 || acts.length > 0, replay: () => F.hints.replay(),
  start(kind, levels) { Snd.init(); S.clear(); fresh(new Case(Math.random() * 2 ** 32 >>> 0, levels)); if (F.teach) F.hints.guide.force = 'chemodan.put'; },
  pause() { drop(); }, resume() { Snd.init(); },
});
F.peek = () => ({ get d() { return d; }, get v() { return v; }, V, get tray() { return tray; }, get later() { return later; }, call, fresh, lay, ms: () => ms }); // для проверок из консоли, как Frame.now
const S = Stage(document.getElementById('cv'), layout), { g } = S, team = document.getElementById('team'); for (const m of MON) S.mon(m);

function fresh(q) {
  d = q; seen = Number.isFinite(F.mine().top) ? F.mine().top : 0; ever = Math.max(seen, FIRST - 1); V = new Map(); hold = keyed = bye = aim = ghost = null; later = []; marks = []; flyers = []; acts = []; drips = []; idle = bite = bv = peek = roll = shown = 0; beat = stuck = false; heat = { n: 0, cold: 0, k: 0, hop: 0 }; shown2 = 0; key = ''; tray = [null, null, null]; play(d.ev); buttons();
}

// ---- раскладка. Стоя: лоток под чемоданом. Лёжа и на компьютере: лоток слева, окошко с целью справа ----
function layout() {
  const { W: w, H: h } = S, side = w > h && h <= 520, wide = w > h, top = side ? 10 : 64, foot = side ? 10 : 98, lid = side ? 8 : clamp(h * .09, 50, 78), rim = 13;
  const c = Math.min((w - (wide ? 2 * 205 : 2 * rim + 10)) / W, (h - top - foot - lid - 2 * rim - (wide ? 0 : clamp(h * .17, 92, 150))) / H, 78), fw = c * W, x = (w - fw) / 2, spare = h - top - foot - lid - 2 * rim - fw, y = top + lid + rim + (wide ? spare / 2 : Math.max(0, (spare - 128) * .5));
  const under = y + fw + rim + 4, room = h - foot - under, slots = [0, 1, 2].map(i => { if (!wide) { const b = Math.min((w - 16) / 3, room); return [w / 2 + (i - 1) * (w - 12) / 3, under + room / 2, b * .94]; } const hh = (side ? h - 62 : fw) / 3, b = Math.min(hh, x - rim - 16); return [(x - rim) / 2 + (side ? 0 : Math.max(0, (x - rim) / 2 - b * .5 - 24)), (side ? 58 : y) + hh * (i + .5), b * .92]; });
  const lens = side ? [x + fw + rim + 42, y + fw * .36, 27] : wide ? [x + fw + rim + 78, y + 54, 46] : [x + 25, y - rim - lid * .3, Math.min(27, lid * .4)], badge = side ? [x + fw + rim + 42, y + fw * .66] : wide ? [x + fw + rim + 78, y + 170] : [x + fw - 32, y - rim - lid * .36];
  v = { c, x, y, w: fw, rim, lid, side, wide, slots, lens, badge, tc: Math.min(c * .62, slots[0][2] / 5 * 1.25) }; document.body.style.setProperty('--bag', x - rim + 'px'); paint(); pics = {}; for (const q of tray) if (q) home(q, true);
}
function paint() {
  const { c, x, y, w, rim, lid, side } = v; if (!(c > 0)) return;
  back = S.layer(q => { q.fillStyle = '#b5d3c9'; q.fillRect(0, 0, S.W, S.H); q.fillStyle = '#a9cabf'; for (let a = -S.H; a < S.W; a += 64) { q.beginPath(); q.moveTo(a, S.H); q.lineTo(a + S.H, 0); q.lineTo(a + S.H + 26, 0); q.lineTo(a + 26, S.H); q.fill(); } });
  bag = S.layer(q => {
    q.lineJoin = q.lineCap = 'round'; const box = (l, t, a, b, r, f, s = 3.5) => { q.fillStyle = f; q.beginPath(); q.roundRect(l, t, a, b, r); q.fill(); if (s) { q.lineWidth = s; q.strokeStyle = INK; q.stroke(); } };
    if (!side) { const h = Math.min(22, lid * .34); q.lineWidth = 17; q.strokeStyle = INK; q.beginPath(); q.roundRect(x + w * .34, y - rim - lid * .62 - h * .5, w * .32, lid * .7, 14); q.stroke(); q.lineWidth = 10; q.strokeStyle = '#7a2f3c'; q.stroke(); }
    box(x - rim, y - rim - (side ? 0 : lid * .36), w + 2 * rim, w + 2 * rim + (side ? 0 : lid * .36), 20, '#c2485a'); q.strokeStyle = '#e88a8f'; q.lineWidth = 2.5; q.setLineDash([7, 7]); q.beginPath(); q.roundRect(x - rim + 5, y - rim + 5 - (side ? 0 : lid * .36), w + 2 * rim - 10, w + 2 * rim - 10 + (side ? 0 : lid * .36), 15); q.stroke(); q.setLineDash([]);
    const n = 12, a = (w + 8) / n; q.lineWidth = 2.5; q.strokeStyle = INK; q.fillStyle = '#fffaf0'; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const e = s < 0 ? y - 3 : y + w + 3, l = x - 4 + i * a; q.beginPath(); q.moveTo(l + 2, e); q.lineTo(l + a / 2, e + s * (rim - 4)); q.lineTo(l + a - 2, e); q.fill(); q.stroke(); }
    box(x - 3, y - 3, w + 6, w + 6, 9, '#fff3e0', 3.5); q.save(); q.beginPath(); q.roundRect(x, y, w, w, 7); q.clip(); q.fillStyle = '#f7e3c8'; for (let a = 0; a < W; a++) for (let b = 0; b < H; b++) if ((a + b) % 2) q.fillRect(x + a * c, y + b * c, c, c); q.restore();
  });
}
const X = a => v.x + a * v.c, Y = b => v.y + b * v.c;
let pics = {}; const pic = (k, pose, mood = '') => pics[k + '.' + pose + mood] ??= (() => { const q = FORMS[k][pose], n = v.c * 1.1 * S.dpr; return S.pic(`t${k}.${pose}${mood}.${Math.round(n)}`, LUGGAGE.thing(k, pose, mood), Math.ceil(q.w * n), Math.ceil(q.h * n)); })(), lump = (k, mood = '') => pics['c' + k + mood] ??= (() => { const n = Math.ceil(v.c * 1.1 * S.dpr); return S.pic(`c${k}${mood}.${n}`, LUGGAGE.cube(k, mood), n, n); })();
const photo = (k, dark) => S.pic('p' + k + dark, dark ? LUGGAGE.shade(k) : LUGGAGE.thing(k), FORMS[k][0].w * 60, FORMS[k][0].h * 60);
const warm = () => { if (v.c > 0) THINGS.forEach((q, k) => { FORMS[k].forEach((_, p) => { pic(k, p); pic(k, p, 'squeeze'); }); lump(k); lump(k, 'squeeze'); }); };

// ---- герои ----
function buttons() {
  if (!d) return; const on = [0, 1, 2].map(i => d.left[i]), q = on.join() + stuck; if (q === key) return; key = q; team.classList.toggle('help', stuck);
  team.innerHTML = MON.map((m, i) => `<button type="button" data-who="${i}" ${on[i] ? '' : 'disabled'} aria-label="${NAME[i]}: ${SKILL[i]}"><img src="${monURL(m)}" alt=""><img src="${svgURL(SIGNS[i])}" alt=""></button>`).join('');
}
function call(i) { if (F.mode !== 'play' || !d || bye) return; Snd.init(); rush(); drop(); const e = d.use(i); if (!e) { Snd.play('no'); return; } F.hints.did('chemodan.skill' + i); stuck = false; idle = 0; play(e); buttons(); }
team.addEventListener('click', e => { const b = e.target.closest('[data-who]'); if (b) { call(+b.dataset.who); b.blur(); } });

// ---- лоток ----
const size = q => { const f = FORMS[q.k][q.pose]; return [f.w, f.h]; }, mini = q => { const [w, h] = size(q); return Math.min(v.tc, v.slots[q.slot][2] / Math.max(w, h)); };
function home(q, now) { const [x, y] = v.slots[q.slot]; q.to = [x, y, mini(q)]; if (now) { q.x = x; q.y = y; q.c = q.to[2]; } }
const fill = list => { tray = list.map((q, slot) => { if (!q) return null; const o = { ...q, slot, s: 0, vs: 0, wait: S.calm ? 0 : slot * .07 }; home(o, true); if (!S.calm) { o.x += v.wide ? -S.W * .5 : S.W * .6; } return o; }); roomy(); }, roomy = () => { for (const q of tray) if (q) q.ok = d.room(q); };

// ---- ход ----
const at = (t, f) => later.push({ t, f }), rush = () => { while (later.length) { const l = later.sort((a, b) => a.t - b.t).shift(); l.f(); } };
function lay(slot, x, y) {
  rush(); const t = tray[slot], e = d.place(slot, x, y); if (!e) return false; F.hints.did('chemodan.put'); idle = 0; tray[slot] = null; keyed = null; const q = e[0].thing, [w, h] = size(q);
  V.set(q.id, { ...q, w, h, s: -.16, vs: 0, joy: 0, mv: null }); Snd.play('put', SIZE[q.k]); bv += .25; shown = e[0].points; aim = [X(x + w / 2), Y(y + h / 2)]; for (const i of q.cells) S.spray(X(i % W + .5), Y((i / W | 0) + .9), 1, ['#fffaf0', LOOK[q.k].col], 90, { g: 260, r: 3 });
  if (!e.some(x => x.t === 'pack') && heat.n) heat.cold = d.streak ? d.cold : Chemodan.HOT; play(e.slice(1)); roomy(); return true;
}
function play(list) { let t = .07; for (const e of list) t = show(e, t); }
const note = k => heat.n + k - 1;
// Показать кадр правил через t секунд. Ответ: когда можно следующий
function show(e, t) {
  if (e.t === 'pack') {
    at(t, () => { for (const y of e.rows) marks.push({ x: 0, y, w: W, h: 1, t: 0 }); for (const x of e.cols) marks.push({ x, y: 0, w: 1, h: H, t: 0 }); heat.n = e.streak; heat.cold = 0; heat.hop = 1; lids.joy = .9; bv += 2.2 + e.n; S.shake = Math.max(S.shake, .12 + e.n * .16); Snd.play('chomp', e.streak - 1, e.n); });
    e.steps.forEach((q, n) => at(t + .05 + n * GAP, () => link(q, n, e)));
    const end = t + .05 + e.steps.length * GAP; at(end - GAP * .5, () => { shown = e.points; const l = e.steps.flatMap(q => [...q.squash.map(x => x.to), ...q.pop.map(x => x.cells[0])]), m = l.length ? l : e.goo, cx = m.reduce((a, i) => a + i % W, 0) / (m.length || 1), cy = m.reduce((a, i) => a + (i / W | 0), 0) / (m.length || 1); S.pop(X(cx + .5), Y(cy + .2), '+' + e.pts, '#fffaf0', 19 + Math.min(20, e.mul * 2 + e.steps.length * 2));
      if (e.empty) S.cry('ПУСТО!', .4); else if (e.n > 1) S.cry(e.n > 2 ? 'ОБЖОРСТВО!' : 'ДВОЙНОЙ ЧАВК!', .4); else if (e.steps.length > 3) S.cry('ПОНЕСЛОСЬ!', .4); else if (e.streak === 5) S.cry('АППЕТИТ!', .4); }); return end + .05;
  }
  if (e.t === 'cool') { at(t, () => { heat.n = 0; Snd.play('cool'); }); return t; }
  if (e.t === 'deal') { at(t + .1, () => { fill(e.tray); Snd.play('deal'); if (e.fresh >= 0) { const q = tray.find(q => q?.k === e.fresh && q.slot === 2); peek = 1; if (e.fresh > ever) { ever = e.fresh; Snd.play('fresh'); S.spray(v.lens[0], v.lens[1], 12, [LOOK[e.fresh].col, '#fffaf0'], 150, { g: 120, r: 4 }); } if (q) q.fresh = 1.2; } }); return t + .1; }
  if (e.t === 'hero') { acts.push({ who: e.who, t: 0 }); return t + .28; }
  if (e.t === 'kick') { at(t, () => { Snd.play('kick'); S.shake = 1; bv += 5; for (const q of e.gone) { const p = V.get(q.id); if (!p) continue; V.delete(q.id); hurl(p, X(p.x + p.w / 2), Y(p.y + p.h / 2)); } for (const p of V.values()) p.vs += 5; roomy(); }); return t + .15; }
  if (e.t === 'swap') { at(t, () => { Snd.play('bring'); for (const q of tray) if (q) hurl({ ...q, w: size(q)[0], h: size(q)[1] }, q.x, q.y, q.c / v.c); fill(e.tray); }); return t + .1; }
  if (e.t === 'stuck') { at(t + .15, () => { stuck = true; idle = 0; Snd.play('creak'); S.shake = Math.max(S.shake, .35); buttons(); }); return t + .15; }
  if (e.t === 'end') at(t + .35, finale); return t;
}
// Одно звено: эти ужались в кубики, эти лопнули
function link(q, n, e) {
  if (!n && e.goo.length) { for (const i of e.goo) drips.push({ i, t: 0 }); Snd.play('kasha'); }
  for (const { thing, to } of q.squash) { const p = V.get(thing.id); if (!p) continue; p.mv = { t: 0, dur: S.calm ? .01 : .15, x: p.x + p.w / 2, y: p.y + p.h / 2, k: 1 / Math.max(p.w, p.h) }; p.cube = true; p.x = to % W; p.y = to / W | 0; p.w = p.h = 1; p.vs = 9; S.spray(X(p.x + .5), Y(p.y + .5), 3, [LOOK[p.k].col, '#fffaf0'], 120, { g: 200, r: 3.5 }); }
  for (const c of q.pop) { const p = V.get(c.id), x = X(c.x + .5), y = Y(c.y + .5); V.delete(c.id); S.spray(x, y, 9, [LOOK[c.k].col, '#fffaf0', LOOK[c.k].col], 210, { g: 300, r: 5 }); marks.push({ x: c.x + .5, y: c.y + .5, ring: true, t: 0 }); if (e.found?.id === c.id) { Snd.play('sock'); S.spray(x, y, 1, ['#fff'], 200, { img: S.pic('coin', ICON['🧦'], 96, 96), vy: -260, r: 8, g: 500, l: 1.1 }); S.pop(x, y - 22, '+' + Math.round(Chemodan.PAY.find * F.boost), '#9ddcff', 26); } }
  if (q.pop.length) Snd.play('pop', note(n)); else if (n) Snd.play('chomp', note(n), 1); bv += .8; roomy();
}
const hurl = (p, x, y, c = 1) => flyers.push({ p, x, y, c, vx: (x - S.W / 2) * 2 + rnd(-160, 160), vy: rnd(-720, -420), a: 0, w: rnd(-7, 7), t: 0 });

// Чемодан лопнул: всё наружу, потом итог
function finale() { bye = { t: 0 }; hold = keyed = null; stuck = false; const top = d.known - 1; if (top > seen) F.save(m => { m.top = Math.max(Number.isFinite(m.top) ? m.top : 0, top); }); Snd.play('creak'); }
function burst() { bye.blown = true; Snd.play('burst'); S.shake = 1; S.cry('ЛОПНУЛ!', .4); if (S.calm) return; for (const p of V.values()) hurl(p, X(p.x + p.w / 2), Y(p.y + p.h / 2)); for (const q of tray) if (q) hurl({ ...q, w: size(q)[0], h: size(q)[1] }, q.x, q.y, q.c / v.c); V.clear(); tray = [null, null, null]; bv += 9; }
function done() {
  const t = total(d, F.boost), n = d.known - 1, next = Math.min(LAST, n + 1), img = (k, dark) => svgURL(dark ? LUGGAGE.shade(k) : LUGGAGE.thing(k)), up = n < LAST ? `<span class="arrow"></span><img src="${img(next, next > Math.max(seen, n))}" alt="">` : ''; bye = null;
  F.finish({ head: HEAD.find(h => n >= h[0])[1], big: `<span class="lump"><img src="${img(n)}" alt="${THINGS[n].name}">${up}</span>${F.plural(t.points, ['очко', 'очка', 'очков']).replace(/\s([а-я]+)$/, ' <small>$1</small>')}`, text: `Последняя новая вещь: ${THINGS[n].name.toLowerCase()}.`, socks: t.socks, score: t.points, xp: xp(d), rows: [['Вещей уложено', d.moves], ['Утрамбовано', d.packed], ['Самая длинная цепочка', d.chain], ['Чавков подряд', d.long], ...(d.best > 1 ? [['Рядов за один раз', d.best]] : []), ...(d.found ? [['Носков нашлось в вещах', d.found]] : [])] });
}

// ---- ввод. Вещь висит над пальцем, у нижнего края экрана подъём сходит на нет, чтобы достать до нижнего ряда ----
const lift = h => h.touch ? Math.min(LIFT, Math.max(0, S.H - h.py) * .8) : 0;
function where() { const q = tray[hold.slot], [w, h] = size(q), up = hold.touch ? h * v.c / 2 + lift(hold) : 0; return [hold.px - hold.gx * (hold.touch ? 0 : 1), hold.py - up - hold.gy * (hold.touch ? 0 : 1)]; }
// Ближайшее место, куда вещь правда влезет. Промах до трёх четвертей клетки прощается
function spot(q, x, y) { const [w, h] = size(q), a = (x - v.x) / v.c - w / 2, b = (y - v.y) / v.c - h / 2; let best = null, most = .78; for (let i = Math.floor(a); i <= a + 1; i++) for (let j = Math.floor(b); j <= b + 1; j++) { const r = Math.hypot(i - a, j - b); if (r < most && d.fits(q, i, j)) { most = r; best = [i, j]; } } return best; }
function drop() { const q = hold && tray[hold.slot]; hold = null; if (q) home(q); }
const take = (x, y) => { let best = -1, most = 1e9; tray.forEach((q, i) => { if (!q) return; const [a, b, s] = v.slots[i], dx = Math.abs(x - a), dy = Math.abs(y - b); if (dx < s * .56 + 4 && dy < s * .56 + 8 && dx + dy < most) { most = dx + dy; best = i; } }); return best; };
S.cv.addEventListener('pointerdown', e => {
  e.preventDefault(); if (F.mode !== 'play' || !d || bye || hold || e.button > 0) return; Snd.init(); let i = take(e.clientX, e.clientY); if (i < 0) return; rush(); if (!tray[i] || bye) return; const q = tray[i]; keyed = null; stuck || (idle = 0);
  const k = v.c / q.c; hold = { pid: e.pointerId, slot: i, px: e.clientX, py: e.clientY, touch: e.pointerType !== 'mouse', gx: clamp((e.clientX - q.x) * k, -size(q)[0] * v.c / 2, size(q)[0] * v.c / 2), gy: clamp((e.clientY - q.y) * k, -size(q)[1] * v.c / 2, size(q)[1] * v.c / 2), far: 0 }; S.cv.setPointerCapture(e.pointerId); q.vs += 4; Snd.play('grab', SIZE[q.k]);
});
S.cv.addEventListener('pointermove', e => { if (!hold || e.pointerId !== hold.pid) return; hold.far += Math.abs(e.clientX - hold.px) + Math.abs(e.clientY - hold.py); hold.px = e.clientX; hold.py = e.clientY; idle = 0; });
S.cv.addEventListener('pointerup', e => {
  if (!hold || e.pointerId !== hold.pid) return; hold.px = e.clientX; hold.py = e.clientY; const i = hold.slot, q = tray[i], [x, y] = where(), p = hold.far > 8 && spot(q, x, y), far = hold.far; hold = null; if (p && lay(i, ...p)) return; home(q); q.vs += 5; if (far > 30) Snd.play('no');
});
S.cv.addEventListener('pointercancel', e => { if (hold?.pid === e.pointerId) drop(); }); addEventListener('blur', drop);
addEventListener('keydown', e => {
  if (F.mode !== 'play' || !d || bye) return; if (/^Digit[123]$/.test(e.code)) { if (!e.repeat) call(+e.code[5] - 1); return; } const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code], next = i => { for (let n = 1; n <= 3; n++) if (tray[(i + n) % 3]) return (i + n) % 3; return -1; }, set = i => { if (i < 0) return; const q = tray[i], [w, h] = size(q), a = keyed || { x: (W - w) / 2 | 0, y: (H - h) / 2 | 0 }; keyed = { slot: i, x: clamp(a.x, 0, W - w), y: clamp(a.y, 0, H - h) }; Snd.play('grab', SIZE[q.k]); };
  if (m || e.code === 'KeyQ') { e.preventDefault(); idle = 0; rush(); if (bye) return; if (!keyed) return set(next(2)); if (!m) return set(next(keyed.slot)); const [w, h] = size(tray[keyed.slot]); keyed.x = clamp(keyed.x + m[0], 0, W - w); keyed.y = clamp(keyed.y + m[1], 0, H - h); }
  if ((e.code === 'Space' || e.code === 'Enter') && !e.target.closest('button')) { e.preventDefault(); if (e.repeat) return; Snd.init(); rush(); if (bye) return; if (!keyed) return set(next(2)); const k = { ...keyed }; if (!lay(k.slot, k.x, k.y)) { Snd.play('no'); return; } rush(); if (!bye && tray.some(Boolean)) { keyed = k; set(next(k.slot + 2)); } }
});

// ---- подсказки показом ----
let demo = null;
function lessons() {
  if (!d || !v.c || bye || later.length) return []; const btn = i => () => team.querySelector(`[data-who="${i}"]:not(:disabled)`), h = d.hint(), can = [2, 0, 1].filter(i => d.can(i)), q = h && tray[h.slot];
  const put = q && { key: 'chemodan.put', tag: [h.slot, h.x, h.y].join(), beats: [{ lead: 'a', to: 'b' }], bare: true, wait: .6, again: 3, at: n => n === 'a' ? v.slots[h.slot].slice(0, 2) : [X(h.x + size(q)[0] / 2), Y(h.y + size(q)[1] / 2)], play({ hand }) { if (!hand || tray[h.slot] !== q) return; const k = clamp(hand.k), [a, b, c] = v.slots[h.slot], m = mini(q); demo = q; q.x = a + (X(h.x + size(q)[0] / 2) - a) * k; q.y = b + (Y(h.y + size(q)[1] / 2) - b) * k; q.c = m + (v.c - m) * Math.min(1, k * 2); ghost = k > .7 ? [q, h.x, h.y] : null; }, stop() { if (demo) home(demo); demo = ghost = null; } };
  return [...(stuck ? can.map(i => ({ key: 'chemodan.skill' + i, tag: 's' + d.moves, beats: [{ tap: 'it' }], wait: .5, again: 4, at: btn(i) })) : []), put, d.fill > .55 && d.can(0) && { key: 'chemodan.skill0', beats: [{ tap: 'it' }], wait: 1.6, at: btn(0) }, d.fill > .6 && d.can(1) && { key: 'chemodan.skill1', beats: [{ tap: 'it' }], wait: 1.8, at: btn(1) }];
}

// ---- рисование ----
// Вещь с серединой в x, y, клетка c. s: насколько сплющена
function item(p, x, y, c, mood = '', turn = 0, grey = 1) {
  const k = S.calm ? 0 : clamp(p.s || 0, -.3, .3), w = (p.cube ? 1 : size(p)[0]) * c, h = (p.cube ? 1 : size(p)[1]) * c; g.save(); g.globalAlpha = grey; g.translate(x, y + h / 2); g.scale(1 + k * .7, 1 - k); g.translate(0, -h / 2); if (turn) g.rotate(turn); if (p.sock) { const n = c * .95; g.drawImage(S.pic('coin', ICON['🧦'], 96, 96), w / 2 - n * .75, -h / 2 - n * .42, n, n); } g.drawImage(p.cube ? lump(p.k, mood) : pic(p.k, p.pose, mood), -w / 2, -h / 2, w, h); g.restore();
}
const spring = (p, dt) => { p.vs += (-420 * p.s - 19 * p.vs) * dt; p.s += p.vs * dt; };
let ms = 0;
function draw(dt) {
  T += dt; S.begin(dt); g.drawImage(back, 0, 0, S.W, S.H); const { c, x, y, w } = v, cx = x + w / 2, cy = y + w / 2; bv += (-300 * bite - 15 * bv) * dt; bite += bv * dt; const b = S.calm ? 0 : clamp(bite, -.5, .5) * .09, tight = stuck && !S.calm ? Math.sin(T * 26) * 1.2 * Math.max(0, Math.sin(T * 2.4)) : bye && !bye.blown && !S.calm ? Math.sin(T * 50) * 3 : 0, puff = bye && !bye.blown && !S.calm ? bye.t * .1 : 0;
  g.save(); g.translate(cx + tight, cy); g.scale(1 + b + puff, 1 - b + puff); g.translate(-cx, -cy); g.drawImage(bag, 0, 0, S.W, S.H); lid(dt);
  // куда ляжет: клетки, а если ряд заполнится, то весь ряд. Кого ужмёт, тот уже жмурится
  let q = hold && tray[hold.slot], p = null; if (q) { const [a, b] = where(); p = spot(q, a, b); aim = [a, b]; } else if (keyed && tray[keyed.slot]) { q = tray[keyed.slot]; p = [keyed.x, keyed.y]; } else if (ghost) { q = ghost[0]; p = ghost.slice(1); }
  const fear = new Set(), ok = p && d.fits(q, ...p); if (p) { const cells = d.cells(q, ...p), l = ok ? d.full(cells) : { rows: [], cols: [] }; g.fillStyle = '#ffb3d5'; for (const r of l.rows) { g.fillRect(x, Y(r), w, c); for (let i = 0; i < W; i++) fear.add(d.g[r * W + i]); } for (const r of l.cols) { g.fillRect(X(r), y, c, w); for (let i = 0; i < H; i++) fear.add(d.g[i * W + r]); } g.fillStyle = ok ? LOOK[q.k].col : '#8a7f95'; g.globalAlpha = .5; for (const i of cells) { g.beginPath(); g.roundRect(X(i % W) + 2, Y(i / W | 0) + 2, c - 4, c - 4, c * .2); g.fill(); } g.globalAlpha = 1; const s = p.join() + hold?.slot; if (hold && s !== hold.was) { hold.was = s; Snd.play('snap'); } }
  for (const o of V.values()) { spring(o, dt); let a = X(o.x + o.w / 2), e = Y(o.y + o.h / 2); if (o.mv) { const m = o.mv; m.t += dt; const k = ease(clamp(m.t / m.dur)); if (m.t >= m.dur) o.mv = null; else { item({ ...o, cube: false, s: 0 }, X(m.x) + (a - X(m.x)) * k, Y(m.y) + (e - Y(m.y)) * k, c * (1 + (m.k - 1) * k), 'squeeze'); continue; } } item(o, a, e, c, fear.has(o.id) ? 'squeeze' : ''); }
  for (const o of drips) { o.t += dt; const k = clamp(o.t / .12), f = clamp((.55 - o.t) * 5); g.globalAlpha = f; const n = c * (.4 + .7 * k); g.drawImage(S.pic('goo', LUGGAGE.GOO, 120, 120), X(o.i % W + .5) - n / 2, Y((o.i / W | 0) + .5) - n / 2, n, n); g.globalAlpha = 1; } drips = drips.filter(o => o.t < .55);
  marks = marks.filter(m => (m.t += dt) < .3); for (const m of marks) { const k = m.t / .3; if (m.ring) { g.strokeStyle = '#fffaf0'; g.lineWidth = (1 - k) * c * .22; g.beginPath(); g.arc(X(m.x), Y(m.y), c * (.4 + k * .75), 0, TAU); g.stroke(); } else { g.globalAlpha = (1 - k) * .75; g.fillStyle = '#fffaf0'; const z = k * .5; g.fillRect(X(m.x) + (m.w === 1 ? z * c / 2 : 0), Y(m.y) + (m.h === 1 ? z * c / 2 : 0), m.w * c - (m.w === 1 ? z * c : 0), m.h * c - (m.h === 1 ? z * c : 0)); g.globalAlpha = 1; } }
  g.restore(); goal(dt); score(dt);
  // лоток: что не влезает, побледнело. Вещь в руке растёт до настоящего размера и висит над пальцем
  let top = null; const calls = idle > 7 && !hold && !later.length && !F.hints.now && !S.calm ? d.hint()?.slot : -1; for (const o of tray) { if (!o) continue; spring(o, dt); o.fresh = Math.max(0, (o.fresh || 0) - dt); if (hold?.slot === o.slot) { const [a, b] = where(), k = 1 - Math.exp(-dt * 30); o.x += (a - o.x) * k; o.y += (b - o.y) * k; o.c += (c - o.c) * k; top = o; continue; } if (o === demo) { top = o; continue; } if ((o.wait -= dt) > 0) continue; const k = S.calm ? 1 : 1 - Math.exp(-dt * 15); o.x += (o.to[0] - o.x) * k; o.y += (o.to[1] - o.y) * k; o.c += (o.to[2] - o.c) * k; const sway = calls === o.slot ? Math.sin(idle * 9) * .09 * Math.max(0, Math.sin(idle * 1.6)) : 0; item(o, o.x, o.y, o.c * (1 + Math.sin(clamp(o.fresh / 1.2) * Math.PI) * .22), '', sway, o.ok || keyed?.slot === o.slot ? 1 : .38); } if (top) { g.fillStyle = 'rgba(51,37,63,.16)'; item(top, top.x, top.y, top.c); }
  flyers = flyers.filter(f => (f.t += dt) < 1.3); for (const f of flyers) { f.vy += 1500 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.w * dt; item(f.p, f.x, f.y, v.c * f.c, '', f.a); }
  heroes(dt); S.fx(dt);
}
// Глаза на крышке: следят за вещью в руке, радуются чавку, пугаются, когда не лезет ничего
function lid(dt) {
  if (v.side) return; const r = clamp(v.lid * .25, 12, 19), y = v.y - v.rim - v.lid * .2, goal = aim || [v.x + v.w / 2, v.y + v.w / 2]; lids.joy = Math.max(0, lids.joy - dt); if ((lids.blink -= dt) < -.13) lids.blink = 2.5 + Math.random() * 4; const sad = stuck || bye;
  for (const s of [-1, 1]) {
    const x = v.x + v.w / 2 + s * r * 1.5; g.strokeStyle = INK; g.lineWidth = 3.5; g.lineCap = 'round'; if (lids.joy > 0 && !sad || lids.blink < 0) { g.fillStyle = '#c2485a'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); g.beginPath(); if (lids.joy > 0) g.arc(x, y + r * .4, r * .55, Math.PI * 1.1, Math.PI * 1.9); else { g.moveTo(x - r * .6, y); g.lineTo(x + r * .6, y); } g.stroke(); continue; }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); const dx = goal[0] - x, dy = goal[1] - y, n = Math.hypot(dx, dy) || 1, p = r * (sad ? .34 : .5); lids.x += (dx / n - lids.x) * Math.min(1, dt * 7); lids.y += (dy / n - lids.y) * Math.min(1, dt * 7); g.fillStyle = '#24102e'; g.beginPath(); g.arc(x + lids.x * (r - p - 3), y + lids.y * (r - p - 3), p, 0, TAU); g.fill();
    if (sad) { g.lineWidth = 4.5; g.beginPath(); g.moveTo(x - s * r * 1.1, y - r * 1.5); g.lineTo(x + s * r * .8, y - r * .95); g.stroke(); }
  }
}
// Окошко с целью: следующая невиданная вещь тенью, ободок заполняется, пока утрамбовываешь
function goal(dt) {
  const [x, y, r] = v.lens, n = d.next; peek = Math.max(0, peek - dt * 1.2); const k = n ? n.k : LAST, part = n ? clamp(n.have / n.need) : 1; shown2 += (part - shown2) * (part < shown2 ? 1 : Math.min(1, dt * 8)); g.lineCap = 'butt'; g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(x, y, r + 3.5, 0, TAU); g.fill(); g.lineWidth = 7; g.strokeStyle = '#d8cfe0'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.strokeStyle = '#2f9ff0'; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * shown2); g.stroke(); g.strokeStyle = INK; g.lineWidth = 3; for (const q of [r - 3.5, r + 3.5]) { g.beginPath(); g.arc(x, y, q, 0, TAU); g.stroke(); }
  const f = FORMS[k][0], dark = k > ever, b = (r - 7) * 1.8 / Math.hypot(f.w, f.h) * (1 + (S.calm ? 0 : Math.sin(peek * Math.PI) * .35)); g.drawImage(photo(k, dark), x - f.w * b / 2, y - f.h * b / 2, f.w * b, f.h * b);
}
let shown2 = 0;
// Серия: во сколько раз дороже и сколько вещей ещё можно положить без чавка
function score(dt) {
  heat.k += ((heat.n > 1 ? 1 : 0) - heat.k) * Math.min(1, dt * 12); heat.hop = Math.max(0, heat.hop - dt * 2.6); if (heat.n > 1) heat.say = Math.min(heat.n, Chemodan.HEAT); if (heat.k < .03 || !heat.say) return; const [x, y] = v.badge, k = heat.k * (1 + (S.calm ? 0 : Math.sin(heat.hop * Math.PI) * .3)), px = v.wide && !v.side ? 40 : 27, left = heat.n ? Chemodan.HOT - heat.cold : 0;
  g.save(); g.translate(x, y); g.scale(k, k); S.text('×' + heat.say, 0, -5, px, '#ff9cc3'); for (let i = 0; i < Chemodan.HOT; i++) { g.fillStyle = i < left ? '#ff6fae' : '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.arc((i - 1) * 13, px * .62 + 3, 4.6, 0, TAU); g.fill(); g.stroke(); } g.restore();
}
function heroes(dt) { acts = acts.filter(a => (a.t += dt) < .95); const { c } = v; for (const a of acts) { const io = Math.sin(clamp(a.t / .95) * Math.PI), h = Math.min(c * 2.9, 190), w = h * 72 / 92, put = (x, y, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.drawImage(S.mon(MON[a.who]), -w / 2, -h / 2, w, h); g.restore(); }; if (a.who === 0) put(v.x + v.w / 2, v.y - h * .9 + io * h * .9, Math.sin(a.t * 14) * .1); if (a.who === 1) put(v.x + v.w + w * .6 - io * w, v.y + v.w - h * .5, -.5 * io); if (a.who === 2) put(v.slots[1][0] + (a.t / .95 - .5) * S.W * (v.wide ? .5 : 1.3), v.slots[1][1] - h * .25, Math.sin(a.t * 20) * .07); } }
S.loop(dt => {
  if (!(v.c > 0)) return; if (F.mode === 'home') { warm(); return; } if (!d) return; const t0 = performance.now();
  if (F.mode === 'play') {
    idle += dt; if (later.length) { for (const l of later) l.t -= dt; for (const l of later.filter(l => l.t <= 0).sort((a, b) => a.t - b.t)) { later.splice(later.indexOf(l), 1); l.f(); } }
    if (bye) { bye.t += dt; if (!bye.blown && bye.t > .75) burst(); if (bye.t > 2.3) { done(); return; } }
    const t = total({ points: shown, known: d.known, found: d.found }, F.boost), rec = F.best; roll = S.calm ? shown : Math.min(shown, roll + Math.max(1, Math.ceil((shown - roll) * dt * 12))); F.hud(String(roll), shown ? t.socks : 0, rec ? clamp(shown / rec) : 0); buttons(); document.body.classList.toggle('first', !rec); if (rec && shown > rec && !beat) { beat = true; Snd.play('fresh'); S.cry('РЕКОРД!', .4); } document.body.classList.toggle('beat', beat);
  }
  draw(F.mode === 'play' ? dt : 0); ms = performance.now() - t0;
});
}
