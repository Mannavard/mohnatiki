// «Тройка носков» на экране. Что с чем сошлось и когда конец, решает sim.js: он считает ход сразу до конца, а здесь его кадры проигрываются по одному.
// Носок, который уже улёгся, можно тянуть, не дожидаясь чужой цепочки. Поторопился: ход запомнится и сыграет сам, а цепочка пойдёт быстрее.
{
const { W, H, N, KINDS, GUESTS, IRON, WASH, VAC, Field, total, xp, col, row } = Troyka, { SOCK, WILD, LUMP } = KNIT, TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = p => p * p * (3 - 2 * p), rnd = (a, b) => a + Math.random() * (b - a), LAST = GUESTS.length - 1;
const MON = World.HEROES.map(h => h.m), NAME = World.HEROES.map(h => h.name), SKILL = ['жижа: куча не растёт', 'пинок: вышибить бельё', 'привезти утюги'];
const HEAD = [[9, 'Сороконожка отозвана из отпуска'], [8, 'Забор пошёл по своим делам'], [7, 'Расчёска больше не мёрзнет'], [6, 'Электричка ушла. В носках'], [5, 'Батарея согрелась первой'], [4, 'Рояль топает в такт'], [3, 'Диван-многоножка обут'], [2, 'Запасная нога тоже довольна'], [1, 'Жук списал носки на расходы'], [0, 'Бельё победило. Оно не хотело']];
const CRY = { 11: 'ПАРОВОЗ!', 12: 'УТЮЖКА!', 13: 'ВСЁ ГЛАДИТЬ!', 22: 'ОТЖИМ!', 23: 'НОСКОВОРОТ!', 33: 'ПУСТОТА!' };
const G = 78, BACK = .24; // клеток в секунду за секунду: как быстро падают

let d = null, v = {}, back = null, T = 0, V = new Map(), Q = [], cur = null, turn = 0, hv = [], shown = {}, hold = null, sel = null, want = null, cursor = null, keyed = false, idle = 0, tip = null, ghosts = [], rags = [], rides = [], acts = [], host = null, leavers = [], bye = null, seen = 0, beat = false, key = '', later = [], glueV = 0, shakeT = 0, soon = [];

const dig = typeof DIG !== 'undefined' && DIG || null, DONE = 1.9; // разбираем завал: куча участка, hub/rubble.js
if (dig) document.body.classList.add('dig');
const F = Frame({
  quick: !!dig, id: 'troyka', title: 'Тройка носков', begin: 'Разобрать', prop: SOCK[0].joy, score: n => F.plural(n, ['очко', 'очка', 'очков']),
  lead: 'Меняй соседние носки местами. Три одинаковых в ряд уходят сами.',
  trio: ['Зальёт кучу жижей, и она не растёт несколько ходов. Раз за партию.', 'Пнёт кучу, и бельё вылетит. Раз за партию.', 'Привезёт утюги. Раз за партию.'],
  keys: 'Тяни носок к соседу или нажми два соседних. Клавиши: стрелки водят рамку, пробел берёт носок, стрелка меняет его. 1, 2 и 3 зовут героев.', rest: 'Носки построились и молчат.',
  sound: on => Snd.set(on), scenes: lessons, busy: () => !!hold || !!bye || !!cur || Q.length > 0 || acts.length > 0, replay: () => F.hints.replay(),
  start(kind, levels) { Snd.init(); S.clear(); fresh(new Field(Math.random() * 2 ** 32 >>> 0, levels, dig?.heap)); if (F.teach) F.hints.guide.force = 'troyka.swap'; },
  pause() { drop(); want = null; }, resume() { Snd.init(); },
});
F.peek = () => ({ get d() { return d; }, v, V, get Q() { return Q; }, get cur() { return cur; }, call, go, fresh, spot, ms: () => ms }); // для проверок из консоли, как Frame.now
const S = Stage(document.getElementById('cv'), layout), { g } = S, team = document.getElementById('team'); for (const m of MON) S.mon(m);

function fresh(field) {
  d = field; seen = Number.isFinite(F.mine().top) ? F.mine().top : 0; V = new Map(); Q = []; cur = bye = hold = sel = want = cursor = tip = null; keyed = beat = false; turn = idle = glueV = 0; ghosts = []; rags = []; rides = []; acts = []; leavers = []; later = []; key = '';
  hv = [...d.h]; shown = { points: 0, guest: 0, found: 0, h: [...d.h], socks: 0 }; host = { n: 0, kinds: [], t: 0 }; soon = d.next;
  d.g.forEach((p, i) => { if (p) { const q = put(p, i); q.y = row(i) - H - 1; fall(q, row(i), col(i) * .03); } }); buttons();
}
const put = (p, i) => { const q = { id: p.id, k: p.k ?? -1, sp: p.sp || 0, dir: p.dir || 0, x: col(i), y: row(i), i, s: 0, vs: 0, joy: 0, mv: null, lean: 0 }; V.set(p.id, q); return q; };

// ---- раскладка. Стоя: гость над полем. Лёжа и на компьютере: сбоку ----
function layout() {
  const { W: w, H: h } = S, side = w > h && h <= 520, wide = w > h, foot = side ? 8 : 98, top = side ? 8 : 64, band = wide ? 10 : 74, c = Math.min((w - (side ? 2 * 196 : 14)) / W, (h - top - foot - band) / H, 78), fw = c * W, fh = c * H;
  const spare = h - top - foot - fh - (wide ? 10 : 0), x = (w - fw) / 2, y = wide ? top + spare / 2 + 5 : h - foot - fh - Math.min(12, spare * .1) - 3, room = side ? x - 34 : wide ? x - 104 : w - 92, tall = wide ? Math.min(fh * .5, room * .9) : Math.min((y - 92) / 1.1, 168);
  v = { c, x, y, w: fw, h: fh, wide, side, gx: wide ? 14 + room / 2 + (side ? 0 : 34) : w / 2 + 32, gy: wide ? y + fh : y - 9, gs: tall, room: Math.min(room, 460) }; paint(); pics = {};
}
const X = a => v.x + a * v.c, Y = b => v.y + b * v.c, mid = i => [X(col(i) + .5), Y(row(i) + .5)];
// Завал стоит на острове: тот же шерстяной лес и туман, что в городе (hub/land.js)
function meadow(q, y) {
  const w = S.W, sky = q.createLinearGradient(0, 0, 0, y); sky.addColorStop(0, '#8fa6e0'); sky.addColorStop(1, '#dfeafb'); q.fillStyle = sky; q.fillRect(0, 0, w, S.H); for (let i = 0, x = -60; x < w + 60; i++, x += 78) q.drawImage(Land.cloud(3), x - 40, y - 128 + i * 37 % 40, 210, 121);
  const ground = q.createLinearGradient(0, y, 0, S.H); ground.addColorStop(0, '#6fae5c'); ground.addColorStop(1, '#4c9560'); const kinds = [[0, 'pine'], [1, 'moss'], [0, 'moss'], [1, 'rose'], [0, 'pine'], [2, 'amber']], row = []; for (let i = 0, x = 4; x < w + 50; i++, x += 46 + i * 31 % 20) row.push([x, y + 4 + i * 7 % 9, .62 + i * 29 % 30 / 100, ...kinds[i % 6], i]);
  for (const p of row) Land.plant(q, p, 1); q.fillStyle = ground; q.fillRect(0, y + 6, w, S.H - y); for (let x = -6, i = 0; x < w + 10; x += 9, i++) Land.lock(q, x, y + 12, -Math.PI / 2 + (Land.rnd(i) - .5) * .8, 13 + Land.rnd(i + 9) * 9, 11, i % 3 ? '#6fae5c' : '#8cc46c', .4);
  for (let i = 0; i < w * (S.H - y) / 2600; i++) { const x = Land.rnd(i + 50) * w, b = y + 26 + Land.rnd(i + 250) * Math.max(20, S.H - y - 20); for (const s of [-.5, 0, .5]) Land.lock(q, x + s * 7, b, -Math.PI / 2 + s, 9 + Land.rnd(i) * 7, 5, i % 2 ? '#86c26a' : '#3f8655', s); }
  for (let i = 0, x = 30; x < w; i++, x += 120 + i * 47 % 60) Land.plant(q, [x, y + 20, .55, 3, i % 2 ? 'rose' : 'moss', i + 3], 1);
}
function paint() {
  const { c, x, y, w, h } = v; if (!c) return;
  back = S.layer(q => {
    if (dig) meadow(q, v.wide ? y + h * .74 : y - 46); else { q.fillStyle = '#f5cfc0'; q.fillRect(0, 0, S.W, S.H); q.fillStyle = '#efc2b2'; for (let a = 20; a < S.W; a += 56) q.fillRect(a, 0, 20, S.H); }
    if (v.wide && !dig) { q.fillStyle = '#a987c9'; q.fillRect(0, y + h - 2, S.W, S.H); q.fillStyle = INK; q.fillRect(0, y + h - 3, S.W, 3); }
    const box = (l, t, w, h, r, f, s = 3.5) => { q.fillStyle = f; q.beginPath(); q.roundRect(l, t, w, h, r); q.fill(); if (s) { q.lineWidth = s; q.strokeStyle = INK; q.stroke(); } };
    box(x - 7, y - 9, w + 14, h + 17, 14, '#c98d5a'); q.fillStyle = '#e2ad79'; q.beginPath(); q.roundRect(x - 2, y - 6.5, w + 4, 3.5, 2); q.fill(); box(x - 1.5, y - 1.5, w + 3, h + 3, 9, '#dbe9f6', 3);
    q.save(); q.beginPath(); q.roundRect(x, y, w, h, 8); q.clip(); q.fillStyle = '#cbdef0'; for (let r = 0; r < H; r++) for (let a = 0; a < W; a++) if ((a + r) % 2) q.fillRect(x + a * c, y + r * c, c, c); q.restore();
  });
}
// Картинка рисуется один раз на раскладку
let pics = {}; const pic = (name, svg, tall = 1) => pics[name] ??= (() => { const n = Math.ceil(v.c * 1.12 * S.dpr); return S.pic(name + '.' + n, svg, n, Math.round(n * tall)); })();
const face = (q, joy) => q.sp ? pic('w' + q.sp, WILD[q.sp]) : pic((joy ? 'j' : 's') + q.k, joy ? SOCK[q.k].joy : SOCK[q.k].svg);
const warm = () => { SOCK.forEach((s, k) => { pic('s' + k, s.svg); pic('j' + k, s.joy); }); [1, 2, 3].forEach(w => pic('w' + w, WILD[w])); LUMP.forEach((l, i) => pic('l' + i, l, 1.25)); };

// ---- герои: лицо и картинка того, что будет. Слов нет ----
function buttons() {
  if (!d) return; const q = d.left.join(); if (q === key) return; key = q;
  team.innerHTML = MON.map((m, i) => `<button type="button" data-who="${i}" ${d.left[i] ? '' : 'disabled'} aria-label="${NAME[i]}: ${SKILL[i]}"><img src="${monURL(m)}" alt=""><img src="${svgURL(KNIT.SIGNS[i])}" alt=""></button>`).join('');
}
function call(i) { if (F.mode !== 'play' || !d || bye) return; Snd.init(); const e = d.use(i); if (!e) return; F.hints.did('troyka.skill' + i); acts.push({ who: i, t: 0 }); push(e); sel = null; idle = 0; buttons(); }
team.addEventListener('click', e => { const b = e.target.closest('[data-who]'); if (b) { call(+b.dataset.who); b.blur(); } });

// ---- ход ----
const spot = id => d.g.findIndex(p => p?.id === id), push = list => { turn++; for (const e of list) Q.push({ e, turn }); };
// Носок улёгся и чужая цепочка его больше не тронет: можно ходить прямо сейчас
function calm(q) {
  if (!q || q.mv || spot(q.id) !== q.i) return false; for (const { e } of cur ? [cur, ...Q] : Q) { if (['spin', 'mix', 'deal', 'merge'].includes(e.t)) return false; if (e.move?.some(m => m.id === q.id) || e.list?.some(m => m.id === q.id) || e.a === q.id || e.b === q.id) return false; } return true;
}
// Сыграть: поменять носок id с соседом в сторону s, s = 0 нажать на дичь. Ещё не время: вернёт false
function go(id, s) {
  const i = spot(id), q = V.get(id); if (i < 0 || d.over) return true; const j = i + s; if (s && (j < 0 || j >= N || !Troyka.near(i, j))) return true; const p = s ? d.g[j] : null; if (s && !p) { if (calm(q)) nudge(q, s); return calm(q); } if (!calm(q) || p && !calm(V.get(p.id))) return false;
  const e = d.play(i, j); if (!e) return true; idle = 0; tip = null; sel = null; if (e[0].t === 'back' || e[0].t === 'swap') { const o = V.get(p.id), no = e[0].t === 'back'; slide(q, col(j), row(j), no); slide(o, col(i), row(i), no); Snd.play(no ? 'no' : 'swap'); if (!no) { q.i = j; o.i = i; F.hints.did('troyka.swap'); e.shift(); push([{ t: 'wait', dur: .1 }, ...e]); } return true; }
  F.hints.did('troyka.wild'); push(e); return true;
}
const nudge = (q, s) => { Snd.play('no'); slide(q, q.x + (Math.abs(s) === 1 ? s * .3 : 0), q.y + (Math.abs(s) > 1 ? Math.sign(s) * .3 : 0), true); };
function ask(id, s) { if (F.mode !== 'play' || !d || bye) return; Snd.init(); idle = 0; if (!go(id, s)) want = { id, s, t: 1.6 }; }
// Движения одной фишки
function slide(q, x, y, home) { q.mv = { t: 0, x0: q.x, y0: q.y, x1: x, y1: y, dur: home ? BACK : .11, home: home ? [q.i % W, row(q.i)] : null }; }
function fall(q, y, wait = 0) { const h = y - q.y; q.mv = { t: -wait, x0: q.x, y0: q.y, x1: q.x, y1: y, dur: Math.sqrt(2 * Math.abs(h) / G), fall: true }; return q.mv.dur + wait; }
function glide(q, x, y, dur, o = {}) { q.mv = { t: 0, x0: q.x, y0: q.y, x1: x, y1: y, dur, soft: true, ...o }; }
function motion(q, dt) {
  q.joy = Math.max(0, q.joy - dt); q.vs += (-420 * q.s - 19 * q.vs) * dt; q.s += q.vs * dt; const m = q.mv; if (!m) return; m.t += dt; if (m.t < 0) return; const p = clamp(m.t / m.dur || 1);
  if (m.home) { const k = Math.sin(p * Math.PI); q.x = m.home[0] + (m.x1 - m.home[0]) * k * .62 + (m.x0 - m.home[0]) * (1 - p); q.y = m.home[1] + (m.y1 - m.home[1]) * k * .62 + (m.y0 - m.home[1]) * (1 - p); }
  else if (m.orbit && !S.calm) { const a = ease(p) * TAU, x = m.x0 + (m.x1 - m.x0) * p - 3, y = m.y0 + (m.y1 - m.y0) * p - 3.5, k = 1 - Math.sin(p * Math.PI) * .25; q.x = 3 + (x * Math.cos(a) - y * Math.sin(a)) * k; q.y = 3.5 + (x * Math.sin(a) + y * Math.cos(a)) * k; }
  else { const k = m.fall ? p * p : ease(p); q.x = m.x0 + (m.x1 - m.x0) * k; q.y = m.y0 + (m.y1 - m.y0) * k; }
  if (p >= 1) { if (m.fall) q.vs += Math.min(9, 3 + m.dur * 11); q.mv = null; if (m.home) { q.x = m.home[0]; q.y = m.home[1]; } }
}

// ---- кадры правил: что видно и слышно ----
const ragAt = i => { const [x, y] = mid(i); rags.push({ x, y, vx: rnd(-130, 130), vy: rnd(-330, -190), a: rnd(-1, 1), w: rnd(-9, 9), t: 0, v: (i * 7) % 4 }); if (rags.length > 40) rags.shift(); };
// Носок ушёл к гостю. Картинок в воздухе не больше сорока, но дойдут все
function leave(k, x, y, wait, via) { const e = { k, x, y, t: -wait, via, w: rnd(0, 6), side: rnd(-1, 1) }; if (S.calm) { e.t = -wait - .2; e.quiet = true; } e.quiet ||= ghosts.length > 40; ghosts.push(e); }
function begin(s) {
  const e = s.e; s.t = 0; s.dur = .01; s.fast = 1;
  if (e.t === 'wait') s.dur = e.dur; if (e.t === 'rest') { glueV = e.glue; }
  if (e.t === 'glue') { glueV = e.n; Snd.play('kasha'); s.dur = .25; }
  if (e.t === 'merge') { const a = V.get(e.a), b = V.get(e.b); if (a) glide(a, col(e.j), row(e.j), .16); if (b) b.vs += 8; s.dur = .18; s.end = () => { V.delete(e.a); S.cry(CRY[e.combo.join('')], .34); S.shake = .8; }; }
  if (e.t === 'turn' || e.t === 'bring') { Snd.play('bring'); s.dur = .3; e.list.forEach((m, n) => { const q = V.get(m.id); if (q) later.push({ t: Math.min(.2, n * .03), f() { q.k = -1; q.sp = IRON; q.dir = m.dir; q.vs += 7; const [x, y] = mid(m.i); S.spray(x, y, 3, ['#fffaf0', '#ffb3d5'], 110, { g: 120, r: 4 }); } }); }); }
  if (e.t === 'fall') { let most = 0; for (const m of e.move) { const q = V.get(m.id); if (q) { q.i = m.j; most = Math.max(most, fall(q, row(m.j))); } } for (const f of e.fresh) { const q = put({ id: f.id, k: f.k }, f.j); q.y = f.from; most = Math.max(most, fall(q, row(f.j))); } tower(e.h); s.dur = most; s.end = () => Snd.play('land', e.move.length + e.fresh.length); }
  if (e.t === 'spin') { Snd.play('wash'); S.shake = Math.max(S.shake, .3); s.dur = S.calm ? .3 : .55; for (const m of e.move) { const q = V.get(m.id); if (q) { q.i = m.j; glide(q, col(m.j), row(m.j), s.dur, { orbit: true }); } } }
  if (e.t === 'mix') { Snd.play('mix'); s.dur = .36; for (const m of e.move) { const q = V.get(m.id); if (q) { q.i = m.j; glide(q, col(m.j), row(m.j), .36); } } }
  if (e.t === 'deal') { Snd.play('mix'); V.clear(); let most = 0; for (const f of e.fresh) { const q = put({ id: f.id, k: f.k }, f.j); q.y = f.from; most = Math.max(most, fall(q, row(f.j))); } s.dur = most; }
  if (e.t === 'grow') { Snd.play('grow'); for (const m of e.list) { const q = V.get(m.id); if (q) { q.sunk = 0; q.sp || (q.k >= 0 && sunk.push({ k: q.k, x: col(m.i), y: row(m.i), t: 0 })); V.delete(m.id); } } tower(e.h); const top = Math.max(...e.h); if (top >= H - 1 && top < H) Snd.play('fear'); s.dur = .06; }
  if (e.t === 'end') finale(e.c); if (e.t === 'won') clean();
  if (e.gen) burst(s, e);
}
let sunk = []; const first = Array(W).fill(0);
// Куча стала другой. Снизу прибавилось: растёт плавно. Ком вылетел: верхушки нет сразу. first: номер нижнего кома, чтобы у каждого своя картинка держалась до конца
function tower(h) { h.forEach((x, a) => { const was = shown.h[a]; if (x > was) first[a] -= x - was; else if (x < was) hv[a] = Math.min(hv[a], x); }); shown.h = [...h]; }
function burst(s, e) {
  const boom = e.t === 'boom', fires = e.fires || [], delay = i => { if (!boom) return 0; let b = .2; for (const f of fires) { const c = Math.abs(col(f.i) - col(i)), r = Math.abs(row(f.i) - row(i)); if (f.sp === IRON && !(f.dir ? c : r)) b = Math.min(b, (c + r) * .035); if (f.combo) b = Math.min(b, Math.max(c, r) * .035); } return b; }; let far = 0, cx = 0, cy = 0;
  for (const f of fires) { V.delete(f.id); V.delete(f.with); const [x, y] = mid(f.i), c = f.combo?.join(''); if (f.sp === IRON || c === '11' || c === '12' || c === '13') { Snd.play('iron'); for (const o of c === '11' ? [-1, 0, 1] : [0]) for (const dir of c ? [0, 1] : [f.dir]) for (const s of [-1, 1]) rides.push({ dir, s, x: col(f.i) + (dir ? o : 0), y: row(f.i) + (dir ? 0 : o), t: 0 }); } if (f.sp === VAC || c === '33' || c === '23') { Snd.play('vac'); acts.push({ vac: true, x, y, t: 0 }); f.suck = [x, y]; } if (f.sp === WASH || c === '22' || c === '12' || c === '23') { Snd.play('wash'); acts.push({ drum: true, x, y, t: 0, big: !!c }); } }
  const suck = fires.find(f => f.suck)?.suck;
  for (const m of e.gone) { const [x, y] = mid(m.i); cx += x; cy += y; const t = delay(m.i); far = Math.max(far, t); const q = V.get(m.id); if (q) { q.joy = 1; q.vs += 9; } later.push({ t: t + (boom ? 0 : .09), f() { V.delete(m.id); if (m.k >= 0) { leave(m.k, x, y, Math.random() * .08, boom && suck); S.spray(x, y, 2, [SOCK[m.k].col, '#fffaf0'], 120, { g: 260, r: 3.4 }); } } }); }
  for (const m of e.make) later.push({ t: .1, f() { const q = put(m, m.i); q.s = -.5; q.vs = 4; const [x, y] = mid(m.i); S.spray(x, y, 7, ['#fffaf0', '#ff7fae'], 170, { g: 200, r: 4 }); Snd.play('make'); } });
  for (const i of e.lumps) { const t = delay(i) * .9 + (boom ? 0 : .09); later.push({ t, f: () => ragAt(i) }); }
  if (e.lumps.length) later.push({ t: .1, f: () => Snd.play('lump', e.lumps.length) }); if (!boom && e.gen) Snd.play('clear', e.gen, e.gone.length); if (e.t === 'kick' || e.t === 'slip') { Snd.play('kick'); S.shake = 1; for (const q of V.values()) q.vs += 7; }
  const n = e.gone.length; if (n) { cx /= n; cy /= n; if (!dig && (e.gen > 1 || n > 4)) S.pop(cx, cy, '+' + e.pts, '#fffaf0', 17 + Math.min(15, e.gen * 2.5 + n * .5)); } if (e.gen === 4 || e.gen === 7) S.cry(e.gen === 4 ? 'НОСКОПАД!' : 'СТИХИЯ!', .34); S.shake = Math.max(S.shake, boom ? .45 : e.gen > 2 ? Math.min(.6, e.gen * .1) : 0);
  if (e.found !== undefined) { const [x, y] = mid(e.found); Snd.play('sock'); S.spray(x, y, 1, ['#fff'], 200, { img: S.pic('coin', ICON['🧦'], 96, 96), vy: -260, r: 8, g: 500, l: 1.1 }); S.pop(x, y - 20, '+' + Math.round(Troyka.PAY.find * F.boost), '#9ddcff', 26); shown.found++; }
  for (const q of e.guests) { shown.guest = q.n + 1; later.push({ t: .12, f() { for (const i of q.lumps) { const [x, y] = mid(i); rags.push({ x, y, vx: 0, vy: 0, a: 0, w: 5, t: 0, v: i % 4, to: true }); } } }); }
  s.dur = boom ? .16 + far : .17; s.end = () => tower(e.h); shown.points = e.points;
}
// Носок дошёл и наделся. Последний: гость обулся и убегает
function wear(k) { if (dig) { host.hop = .25; return; } host.kinds.push(k); host.hop = .25; const q = GUESTS[Math.min(host.n, LAST)]; if (host.kinds.length < q.legs * 3) return; leavers.push({ ...host, t: 0 }); host = { n: host.n + 1, kinds: [], t: 0 }; Snd.play('guest'); if (host.n > seen) S.spray(v.gx, v.gy - v.gs * .5, 14, ['#ff7fae', '#fffaf0', '#5fc6fb'], 190, { g: 220, r: 5 }); }

// Разобрали: записано сразу, дальше крик и дорога в город. Вторая вкладка успела раньше: просто уходим
function clean() { bye = { won: true, t: 0 }; hold = sel = want = null; F.db.change(s => Rubble.clear(s, dig.plot)); Snd.play('guest'); S.shake = .6; S.cry('РАСЧИСТИЛИ!', .4); for (let i = 0; i < 5; i++) S.spray(v.x + v.w * (i + .5) / 5, v.y + v.h * .7, 9, ['#ff7fae', '#fffaf0', '#5fc6fb', '#ffc531'], 260, { g: 420, r: 6, vy: -160 }); for (const q of V.values()) { q.joy = 9; q.vs += 7; } }
// Бельё победило: куча вылезла через край, потом итог
function finale(c) { bye = { c, t: 0 }; hold = sel = want = null; Snd.play('fall'); S.shake = 1; S.cry('ЗАВАЛИЛО!', .4); if (d.guest > seen) F.save(m => { m.top = Math.max(Number.isFinite(m.top) ? m.top : 0, d.guest); }); }
function done() {
  const t = total(d, F.boost), n = Math.min(d.guest, LAST + 1) - 1, next = Math.min(LAST, d.guest), img = (i, shade) => KNIT.photo(i, shade), up = n < LAST ? `<span class="arrow"></span><img src="${img(next, next >= Math.max(seen, d.guest))}" alt="">` : ''; bye = null;
  F.finish({ head: n < 0 ? 'Куча съела всех и не поперхнулась' : HEAD.find(h => n >= h[0])[1], big: `<span class="lump">${n < 0 ? '' : `<img src="${img(n)}" alt="${GUESTS[n].name}">`}${up}</span>${F.plural(t.points, ['очко', 'очка', 'очков']).replace(/\s([а-я]+)$/, ' <small>$1</small>')}`, text: n < 0 ? 'Никого обуть не успели.' : `Последний, кто ушёл обутым: ${GUESTS[n].name.toLowerCase()}.`, socks: t.socks, score: t.points, xp: xp(d), rows: [['Ходов', d.moves], ['Носков ушло', d.gone], ['Гостей обуто', d.guest], ['Самая длинная цепочка', d.top], ...(d.combos ? [['Дичь сложилась', d.combos]] : []), ...(d.found ? [['Носков нашлось в белье', d.found]] : [])] });
}

// ---- ввод ----
const cell = e => { const x = (e.clientX - v.x) / v.c, y = (e.clientY - v.y) / v.c; return x < 0 || y < 0 || x >= W || y >= H ? null : [x, y]; }, under = ([x, y]) => { for (const q of V.values()) if (Math.abs(q.x + .5 - x) <= .5 && Math.abs(q.y + .5 - y) <= .5 && !(q.mv && !q.mv.fall)) return q; return null; };
function drop() { const q = hold && V.get(hold.id), o = hold?.o && V.get(hold.o); hold = null; for (const p of [q, o]) if (p && !p.mv && (p.x !== col(p.i) || p.y !== row(p.i))) glide(p, col(p.i), row(p.i), .12); }
S.cv.addEventListener('pointerdown', e => { e.preventDefault(); if (F.mode !== 'play' || !d || bye || hold || e.button > 0) return; Snd.init(); keyed = false; const at = cell(e), q = at && under(at); if (!q) { sel = null; return; } hold = { pid: e.pointerId, id: q.id, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; idle = 0; tip = null; S.cv.setPointerCapture(e.pointerId); q.vs += 3; Snd.play('grab'); });
S.cv.addEventListener('pointermove', e => {
  if (!hold || e.pointerId !== hold.pid) return; const q = V.get(hold.id); if (!q) { drop(); return; } const dx = (e.clientX - hold.x) / v.c, dy = (e.clientY - hold.y) / v.c, a = Math.abs(dx) >= Math.abs(dy); hold.dx = a ? clamp(dx, -1, 1) : 0; hold.dy = a ? 0 : clamp(dy, -1, 1); idle = 0;
  if (Math.abs(a ? dx : dy) > .46) { const id = hold.id, s = a ? Math.sign(dx) : Math.sign(dy) * W; if (q.mv === null) { q.x = col(q.i) + hold.dx; q.y = row(q.i) + hold.dy; } hold = null; ask(id, s); if (want && !q.mv) glide(q, col(q.i), row(q.i), .12); }
});
S.cv.addEventListener('pointerup', e => {
  if (!hold || e.pointerId !== hold.pid) return; const { id, dx, dy } = hold, q = V.get(id); if (!q) { hold = null; return; } const far = Math.max(Math.abs(dx), Math.abs(dy)); if (far > .24) { hold = null; ask(id, dx ? Math.sign(dx) : Math.sign(dy) * W); if (want && !q.mv) glide(q, col(q.i), row(q.i), .12); return; } drop(); tap(q);
});
S.cv.addEventListener('pointercancel', e => { if (hold?.pid === e.pointerId) drop(); });
// Нажал: выбранный сосед меняется, дичь срабатывает, остальное просто выбирается
function tap(q) { const o = sel !== null && V.get(sel); if (o && o !== q && Troyka.near(o.i, q.i)) { sel = null; ask(o.id, q.i - o.i); return; } if (q.sp) { sel = null; ask(q.id, 0); return; } sel = o === q ? null : q.id; if (sel !== null) Snd.play('grab'); }
addEventListener('keydown', e => {
  if (F.mode !== 'play' || !d || bye) return; if (/^Digit[123]$/.test(e.code)) { if (!e.repeat) call(+e.code[5] - 1); return; } const s = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -W, ArrowDown: W }[e.code], at = () => [...V.values()].find(q => q.i === cursor);
  if (s) { e.preventDefault(); idle = 0; if (!keyed || cursor === null) { keyed = true; cursor ??= 3 * W + 3; return; } const q = sel !== null && V.get(sel); if (q) { const j = q.i + s; sel = null; if (j >= 0 && j < N && Troyka.near(q.i, j)) { cursor = j; ask(q.id, s); } return; } const j = cursor + s; if (j >= 0 && j < N && Troyka.near(cursor, j)) cursor = j; }
  if ((e.code === 'Space' || e.code === 'Enter') && !e.target.closest('button')) { e.preventDefault(); if (e.repeat) return; Snd.init(); if (!keyed || cursor === null) { keyed = true; cursor ??= 3 * W + 3; return; } const q = at(); if (q) tap(q); }
});
addEventListener('blur', drop);

// ---- подсказки показом ----
function lessons() {
  if (!d || !v.c || bye || cur || Q.length) return []; const btn = i => () => team.querySelector(`[data-who="${i}"]:not(:disabled)`), wild = [...V.values()].find(q => q.sp), h = d.hint(), hi = Math.max(...d.h), cent = i => mid(i); let m = h; if (h && d.g[h[0]]?.sp && h[0] !== h[1]) m = h;
  return [hi >= H - 1 && d.left[1] && { key: 'troyka.skill1', beats: [{ tap: 'it' }], wait: .5, again: 3, at: btn(1) }, wild && { key: 'troyka.wild', tag: 'w', beats: [{ tap: 'it' }], wait: 1, again: 4, at: () => { const q = V.get(wild.id); return q && !q.mv ? [X(q.x), Y(q.y), v.c, v.c] : null; } },
    m && m[0] !== m[1] && { key: 'troyka.swap', tag: m.join(), beats: [{ lead: 'a', to: 'b' }], bare: true, wait: .7, again: 3, at: n => cent(n === 'a' ? m[0] : m[1]), play({ hand }) { const a = V.get(d.g[m[0]]?.id), b = V.get(d.g[m[1]]?.id), k = hand ? hand.k : 0; for (const [q, o, z] of [[a, b, .95], [b, a, .95]]) if (q && o && !q.mv) { q.x = col(q.i) + (col(o.i) - col(q.i)) * k * z; q.y = row(q.i) + (row(o.i) - row(q.i)) * k * z; } }, stop() { for (const q of V.values()) if (!q.mv && hold?.id !== q.id) { q.x = col(q.i); q.y = row(q.i); } } },
    hi >= H - 2 && d.left[1] && { key: 'troyka.skill1', tag: 'b', beats: [{ tap: 'it' }], wait: 1.4, at: btn(1) }, hi >= H - 3 && d.moves > 12 && d.left[0] && { key: 'troyka.skill0', beats: [{ tap: 'it' }], wait: 1.6, at: btn(0) }, d.moves > 18 && d.left[2] && { key: 'troyka.skill2', beats: [{ tap: 'it' }], wait: 2, at: btn(2) }];
}

// ---- рисование ----
function knit(q, x, y, k = 1, joy = q.joy > 0, turn = 0) {
  const c = v.c, n = c * 1.06 * k, s = S.calm ? 0 : clamp(q.s, -.28, .3), img = face(q, joy); g.save(); g.translate(x, y + c * .5 * k); g.scale(1 + s * .8, 1 - s); g.translate(0, -c * .5 * k); if (q.ax) { g.rotate(q.aa); g.scale(1 + q.ax, 1 - q.ax * .5); g.rotate(-q.aa); } g.rotate(turn + (q.sp === IRON && q.dir ? Math.PI / 2 : 0)); g.drawImage(img, -n / 2, -n / 2, n, n); g.restore();
}
let ms = 0;
function draw(dt) {
  T += dt; S.begin(dt); g.drawImage(back, 0, 0, S.W, S.H); const { c } = v; guests(dt);
  g.save(); g.beginPath(); g.roundRect(v.x, v.y, v.w, v.h, 8); g.clip();
  // тянем: носок растянут к пальцу, сосед уступает место
  const hq = hold && V.get(hold.id); if (hq && !hq.mv) { const m = hold.dx || hold.dy, s = hold.dx ? Math.sign(hold.dx) : Math.sign(hold.dy) * W; hq.x = col(hq.i) + hold.dx; hq.y = row(hq.i) + hold.dy; const o = m ? [...V.values()].find(p => p.i === hq.i + s && Troyka.near(p.i, hq.i)) : null; if (hold.o !== undefined && hold.o !== o?.id) { const p = V.get(hold.o); if (p && !p.mv) { p.x = col(p.i); p.y = row(p.i); } } hold.o = o?.id; if (o && !o.mv) { o.x = col(o.i) - hold.dx * .8; o.y = row(o.i) - hold.dy * .8; } hq.ax = Math.abs(m) * .32; hq.aa = hold.dx ? 0 : Math.PI / 2; }
  const lean = tip && !S.calm ? Math.sin(clamp((idle - tip.t) % 3.2 / 1.1) * Math.PI) * .16 * Math.abs(Math.sin((idle - tip.t) % 3.2 * 8.5)) : 0;
  for (const q of sunk) { q.t += dt; g.globalAlpha = 1; knit({ ...q, sp: 0, s: 0 }, X(q.x + .5), Y(q.y + .5 + q.t * 2.4), 1, false); } sunk = sunk.filter(q => q.t < .22);
  if (sel !== null || keyed && cursor !== null) { const q = sel !== null && V.get(sel), [a, b] = q ? [q.x, q.y] : [col(cursor ?? 0), row(cursor ?? 0)]; g.fillStyle = q ? '#ff9cc3' : 'rgba(255,250,240,.75)'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.roundRect(X(a) + 2, Y(b) + 2, c - 4, c - 4, c * .24); g.fill(); g.stroke(); }
  let top = null; for (const q of V.values()) { motion(q, dt); if (q.id !== hold?.id && q.ax) { q.ax *= Math.exp(-dt * 24); if (q.ax < .01) q.ax = 0; } if (q.id === hold?.id) { top = q; continue; } let x = q.x + .5, y = q.y + .5; if (lean && (q.id === tip.a || q.id === tip.b)) { const o = V.get(q.id === tip.a ? tip.b : tip.a); if (o && o !== q) { x += Math.sign(o.i % W - q.i % W) * lean; y += Math.sign(row(o.i) - row(q.i)) * lean; } else y -= lean; } knit(q, X(x), Y(y)); }
  heap(dt); if (top) knit(top, X(top.x + .5), Y(top.y + .5), 1.1);
  rides = rides.filter(r => (r.t += dt) < .34); for (const r of rides) { const p = r.t / .034 * r.s, [x, y] = r.dir ? [r.x + .5, r.y + .5 + p] : [r.x + .5 + p, r.y + .5]; g.fillStyle = 'rgba(255,250,240,.55)'; const w = Math.abs(p) * c, l = Math.min(w, c * 3); g.fillRect(...(r.dir ? [X(r.x + .1), r.s > 0 ? Y(y) - l : Y(y), c * .8, l] : [r.s > 0 ? X(x) - l : X(x), Y(r.y + .1), l, c * .8])); g.save(); g.translate(X(x), Y(y)); if (r.dir) g.rotate(Math.PI / 2); g.scale(r.s, 1); const n = c * 1.25; g.drawImage(pic('w1', WILD[1]), -n / 2, -n / 2, n, n); g.restore(); }
  g.restore();
  rags = rags.filter(r => (r.t += dt) < (r.to ? .42 : .95)); for (const r of rags) { let x, y, n = c * .9, a = 1; if (r.to) { const p = ease(clamp(r.t / .42)); x = r.x + (v.gx - r.x) * p; y = r.y + (v.gy - v.gs * .5 - r.y) * p - Math.sin(p * Math.PI) * 40; n *= 1 - p * .5; } else { r.vy += 900 * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.a += r.w * dt * (S.calm ? 0 : 1); x = r.x; y = r.y; n *= 1 - r.t * .5; a = clamp((.95 - r.t) * 4); } g.globalAlpha = a; g.save(); g.translate(x, y); g.rotate(r.a); g.drawImage(pic('r' + r.v, KNIT.RAG[r.v]), -n / 2, -n / 2, n, n); g.restore(); g.globalAlpha = 1; }
  walk(dt); heroes(dt); S.fx(dt);
}
// Куча: комья стопкой, снизу лезет следующий. Чем выше, тем злее
function heap(dt) {
  const { c } = v, low = dt ? 1 - Math.exp(-dt * 16) : 0; for (let a = 0; a < W; a++) {
    const goal = bye && !bye.won ? H + 1.2 : shown.h[a]; hv[a] += (goal - hv[a]) * (bye ? 1 - Math.exp(-dt * 5) : low); const peek = !bye && !Q.length && soon.includes(a) ? .2 + (S.calm ? 0 : Math.sin(T * 3 + a) * .03) : 0; pk[a] += (peek - pk[a]) * low; const h = hv[a] + pk[a], n = Math.ceil(h);
    for (let j = 0; j < n; j++) { const y = H - h + j, i = Math.abs((first[a] + shown.h[a] - 1 - j) * 5 + a * 3) % LUMP.length, s = c * 1.2; if (y < H + .2) g.drawImage(pic('l' + i, LUMP[i], 1.25), X(a + .5) - s / 2, Y(y + .5) - s / 2, s, s * 1.25); }
    tops[a] = H - h; if (a && Math.abs(tops[a] - tops[a - 1]) > .2) { g.strokeStyle = INK; g.lineWidth = c * .045; g.beginPath(); g.moveTo(X(a) + (tops[a] < tops[a - 1] ? -1 : 1) * c * .08, Y(Math.min(tops[a], tops[a - 1]) + .36)); g.lineTo(X(a) + (tops[a] < tops[a - 1] ? -1 : 1) * c * .08, Y(Math.max(tops[a], tops[a - 1]) + .24)); g.stroke(); }
  } for (let a = 0; a < W; a++) { const h = H - tops[a], hot = clamp((hv[a] - 5) / 2.6); if (hot > 0) { g.globalAlpha = hot * .34; g.fillStyle = '#e2374f'; g.fillRect(X(a), Y(H - h + .1), c + .5, h * c); g.globalAlpha = 1; } if (glueK > 0) { g.globalAlpha = glueK; const s = c * 1.24; g.drawImage(pic('goo' + a % 2, KNIT.GOO[a % 2]), X(a + .5) - s / 2, Y(H - h + .32) - s / 2, s, s); g.globalAlpha = 1; }
    if (hv[a] > 5.4 || bye && a === bye.c) KNIT.glare(g, X(a + .5), Y(H - h + .62), c, hot, T, S.calm);
  } glueK += ((glueV > 0 && !bye ? 1 : 0) - glueK) * low;
}
const pk = Array(W).fill(0), tops = Array(W).fill(H); let glueK = 0;
// Носки идут к гостю своими ногами
function walk(dt) {
  const q = GUESTS[Math.min(host.n, LAST)], near = []; for (const e of ghosts) { e.t += dt; if (e.t < 0) continue; const p = clamp(e.t / (e.via ? .72 : .5)); if (p >= 1 || e.quiet && e.t > .2) { near.push(e); continue; } if (e.quiet) continue;
    let x0 = e.x, y0 = e.y, k = p; if (e.via) { if (p < .4) { const z = ease(p / .4), n = 1 - z * .5; knit({ k: e.k, sp: 0, s: 0 }, e.x + (e.via[0] - e.x) * z, e.y + (e.via[1] - e.y) * z, n, true, z * 4); continue; } x0 = e.via[0]; y0 = e.via[1]; k = (p - .4) / .6; }
    const [lx, ly] = dig ? [v.gx - (v.wide ? 56 : 32) + Math.min(v.gs, v.wide ? 190 : 150) * .56, v.gy - Math.min(v.gs, v.wide ? 190 : 150) * .5] : KNIT.leg(host.n, Math.min(q.legs - 1, Math.floor(host.kinds.length / 3)), v.gx, v.gy, v.gs, v.room), z = k * k * (2 - k), x = x0 + (lx - x0) * z + Math.sin(k * Math.PI) * e.side * 46, y = y0 + (ly - y0) * z - Math.sin(k * Math.PI) * 26, s = .92 - k * .5; if (!S.calm) KNIT.feet(g, x, y, v.c * s, e.t * 26 + e.w); knit({ k: e.k, sp: 0, s: 0 }, x, y, s, true, Math.sin(e.t * 26 + e.w) * .16); }
  if (near.length) { ghosts = ghosts.filter(e => !near.includes(e)); for (const e of near) wear(e.k); }
}
// Завал: вместо гостя Валенок, он забирает носки в мешок. Слева то, ради чего копаем: место под дом
function digger(dt) { host.t += dt; host.hop = Math.max(0, (host.hop || 0) - dt); const h = Math.min(v.gs, v.wide ? 190 : 150), w = h * 72 / 92, up = S.calm ? 0 : Math.abs(Math.sin(host.hop * 12)) * 12, y = v.gy, x = v.gx - (v.wide ? 56 : 32); if (h < 64) return; /* на низком экране ему негде стоять */ g.drawImage(S.mon(MON[1]), x - w / 2, y - h - up, w, h); const b = h * .5; g.fillStyle = '#d99a58'; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(x + w * .42, y - b); g.quadraticCurveTo(x + w * .3, y, x + w * .5, y); g.lineTo(x + w * .95, y); g.quadraticCurveTo(x + w * 1.15, y, x + w * 1.02, y - b); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#7a5230'; g.beginPath(); g.ellipse(x + w * .72, y - b, w * .3, b * .14, 0, 0, TAU); g.fill(); g.stroke(); }
function guests(dt) {
  if (dig) return digger(dt);
  const show = (q, x, o) => KNIT.guest(g, q.n, x, v.gy, v.gs, v.room, { kinds: q.kinds, t: T, calm: S.calm, ...o }); if (!v.side && host.n < LAST) { const c = KNIT.shot(host.n + 1, host.n + 1 >= seen), k = Math.min(62 / c.width, 62 / c.height); g.drawImage(c, v.wide ? 10 : 6, v.gy - c.height * k, c.width * k, c.height * k); } host.t += dt; host.hop = Math.max(0, (host.hop || 0) - dt); const p = S.calm ? 1 : 1 - (1 - clamp(host.t / .45)) ** 3;
  if (v.wide) { g.save(); g.beginPath(); g.rect(0, 0, v.x - 8, S.H); g.clip(); } show(host, v.gx - (1 - p) * (v.room + 90), { hop: host.hop, run: p < 1 }); leavers = leavers.filter(q => (q.t += dt) < (S.calm ? .5 : .95)); for (const q of leavers) { const z = clamp((q.t - .3) / .65), dir = v.wide ? -1 : 1; if (!S.calm || q.t < .5) show(q, v.gx + dir * (S.calm ? 0 : z * z * (v.room + S.W * .6)), { happy: true, hop: .25 * Math.abs(Math.sin(q.t * 16)), run: true }); } if (v.wide) g.restore();
}
function heroes(dt) {
  acts = acts.filter(a => (a.t += dt) < (a.vac ? .6 : a.drum ? .55 : .95)); const { c } = v; for (const a of acts) {
    if (a.vac || a.drum) { const p = a.t / (a.vac ? .6 : .55), n = c * (a.big ? 2.6 : 1.9) * Math.sin(Math.min(1, p * 1.3 + .15) * Math.PI * .5) * (p > .8 ? (1 - p) * 5 : 1); g.save(); g.translate(a.x, a.y); if (!S.calm) g.rotate(Math.sin(a.t * 46) * .1); g.drawImage(pic('w' + (a.vac ? 3 : 2), WILD[a.vac ? 3 : 2]), -n / 2, -n / 2, n, n); g.restore(); continue; }
    const p = a.t / .95, io = Math.sin(Math.min(1, p) * Math.PI), h = c * 2.5, w = h * 72 / 92, put = (x, y, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.drawImage(S.mon(MON[a.who]), -w / 2, -h / 2, w, h); g.restore(); };
    if (a.who === 0) put(v.x + v.w * (.12 + p * .76), v.y + v.h * .36 - io * c, Math.sin(a.t * 14) * .1); if (a.who === 1) put(v.x + v.w + w * .5 - io * w, v.y + v.h - h * .55, -.5 * io); if (a.who === 2) put(v.x - w + p * (v.w + w * 2), v.y + v.h * .3, Math.sin(a.t * 20) * .07);
  }
}
S.loop(dt => {
  if (!v.c) return; if (F.mode === 'home') { warm(); return; } if (!d) return; const t0 = performance.now();
  if (F.mode === 'play') {
    idle += dt; const busy = want || Q.length && Q[Q.length - 1].turn !== (cur || Q[0]).turn, rate = busy ? 2 : 1; let left = dt * rate; // игрок уже ходит дальше: догоняем
    later = later.filter(l => (l.t -= dt * rate) > 0 || (l.f(), false)); for (let n = 0; n < 40 && (cur || Q.length); n++) { if (!cur) { cur = Q.shift(); begin(cur); if (bye) { cur = null; break; } } const s = Math.min(left, cur.dur - cur.t); cur.t += s; left -= s; if (cur.t < cur.dur - 1e-6) break; cur.end?.(); cur = null; }
    if (!Q.length && !cur) { soon = d.next; } if (want) { want.t -= dt; if (go(want.id, want.s) || want.t <= 0) want = null; }
    if (!tip && idle > 5.5 && !cur && !Q.length && !bye && !hold && !F.hints.now) { const h = d.hint(); if (h) tip = { a: d.g[h[0]].id, b: d.g[h[1]].id, t: idle }; }
    if (bye?.won) { bye.t += dt; if (bye.t > DONE && !bye.out) { bye.out = true; F.leave(); } }
    else if (bye) { bye.t += dt; if (bye.t > 1.5 && !ghosts.length || bye.t > 2.6) { done(); return; } }
    if (dig) { const left = shown.h.reduce((a, b) => a + b, 0); F.hud(left ? `Ещё ${left}` : 'Чисто!', 0, 1 - left / d.heap); buttons(); draw(dt); ms = performance.now() - t0; return; } const t = total({ points: shown.points, guest: shown.guest, found: shown.found }, F.boost), rec = F.best; shown.roll = S.calm ? t.points : Math.min(t.points, (shown.roll || 0) + Math.max(1, Math.ceil((t.points - (shown.roll || 0)) * dt * 12))); F.hud(String(shown.roll), t.points ? t.socks : 0, rec ? clamp(t.points / rec) : 0); buttons(); document.body.classList.toggle('first', !rec); if (rec && t.points > rec && !beat) { beat = true; Snd.play('fresh'); S.cry('РЕКОРД!', .34); } document.body.classList.toggle('beat', beat);
  }
  draw(F.mode === 'play' ? dt : 0); ms = performance.now() - t0;
});
}
