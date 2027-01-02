// Склейка: экраны, ввод, игровой цикл. Правила полёта живут в sim.js, носки, герои и жители в world/world.js.
{
const $ = id => document.getElementById(id), body = document.body;
const START = HEROES.map(h => h.m);
const db = World.open(), world = () => db.s;
// Личное дивана лежит в общем мире отдельной полкой: games.divan
const mine = () => { const d = db.game('divan', { up: {}, guest: null, best: 0, flights: 0, wins: 0, quest: 0, mute: false, aim: [42, .9] }); for (const u of UPS) d.up[u.id] = d.up[u.id] || 0; return d; };
let aim = [...mine().aim]; // прицел меняется каждый кадр, поэтому в мир уходит только вместе с результатом
const isHero = k => START.some(m => m.join('') === k), levels = () => HEROES.map(h => World.level(world(), h.id)), met = k => World.met(world(), k);
const seat = k => k ? { m: World.toMon(k), l: guestLevel(met(k)) } : null, two = () => World.perk(world(), 'yarn'), helper = () => { const g = two() ? seat(mine().guest2) : null; return g && two() === 2 ? { ...g, x: CFG.PAL.yarn } : g; }; // второе место для гостя даёт Клубок-общежитие
const team = () => ({ heroes: levels(), guest: seat(mine().guest), guest2: helper() });
const perks = () => ({ ...Object.fromEntries(World.perks(world(), 'divan').map(p => [p.id, World.perk(world(), p.id)])), push: World.post(world()) === 'sofa', pay: World.rule(world(), 'sofa') }); // push: Ужасий сидит сегодня на диване, pay: порядки острова
// Летим всегда к огоньку: какой выбрали в городе, тот и ждёт. Правила: hub/lights.js. lit: огонёк этого полёта, no: который он по счёту
let lit = null, no = 1, over = null;
const pic = k => svgURL(ICON[k]), any = a => a[Math.floor(Math.random() * a.length)];
const plural = (n, [a, b, c]) => { const d = n % 10, h = n % 100; return `${n.toLocaleString('ru')}\u00a0${d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c}`; };

const meal = EnergyView.start({ db, el: $('meal'), todo: () => ({ text: 'В город', go: () => { location.href = '../index.html'; } }) }); // каша: полёт стоит миску
let f, mode = 'home', sinceEnd = 0, stop = 0, sockN = 0, drag = null, acc = 0, last = 0, bestShown = false;
const v = { t: 0, guests: [], kick: 0, rot: 0, spin: 0, sq: 0, sqv: 0, pull: false, dots: null, crew: START, best: 0, busy: false };

function setMode(m) { mode = body.dataset.mode = m; $('socks').dataset.sock = m === 'home' ? '' : 'bare'; $('socks').hidden = m === 'home' && !world().socks; /* ноль не показываем */ } // в полёте верёвки нет, носок лежит у кнопок
function ready() {
  if (over) return; db.change(s => { lit = { ...Lights.target(s), many: Lights.fill(s).length }; no = Lights.shelf(s).n + 1; Lights.aim(s, lit.id); }); Scene.planet = Lights.shelf(db.s).lap;
  const sv = mine(); f = new Flight({ team: team(), up: sv.up, goal: lit.left, land: lit.land, sure: no === 1, seed: Math.random() * 2 ** 32, known: new Set(world().residents.map(r => r.k)), perks: perks() }); f.id = 'divan:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); meal.draw(); // f.id: за полёт съедаем одну миску, сколько раз ни нажми
  v.guests = [sv.guest, two() && sv.guest2].filter(Boolean).map(World.toMon); v.kick = 0; v.best = sv.best; v.rot = v.spin = v.sq = v.sqv = 0; v.pull = true; v.pods = lit.k.length; v.dots = null; v.busy = false; acc = 0; sockN = 0; bestShown = false; parts = []; pops = [];
  setMode('home'); $('home').classList.remove('aim'); follow(f, 0, 'snap');
  sprout(); toward(); const q = sv.flights > 2 && QUESTS[sv.quest]; $('quest').hidden = !q || q.k === 'dist' && q.n > lit.left; /* в самый первый раз только рогатка; «пролети 300 м» не зовём, когда до огонька 130 */ if (q) $('quest').innerHTML = `<span class="sr">${q.t}, награда: ${q.pay} носков</span><span aria-hidden="true"><img src="${q.i === 'mon' ? monURL([1, 2, 1, 0]) : pic(q.i)}" alt=""><b>${q.s}</b><i>+${q.pay}</i><img class="pay" src="${pic('🧦')}" alt=""></span>`;
  const help = World.perks(world(), 'divan'); if (World.post(world()) === 'sofa') help.unshift({ short: 'Ужасий толкает' }); if (World.rule(world(), 'sofa') > 1) help.unshift({ short: 'форточка открыта, носков вдвое' }); $('help').hidden = !help.length; $('help').innerHTML = `Помогает город: ${help.map(p => p.short).join(', ')}`;
  $('sk').textContent = world().socks; Scene.warm([lit.land, f.room(lit.left)]); hud();
}
// Кнопки прорезаются по одной, как зубы в городе: сначала Мастерская, потом Экипаж. Порядок в hub/unlock.js
function sprout() {
  const sv = mine(), rich = UPS.some(u => sv.up[u.id] < UP_MAX && upCost(u, sv.up[u.id]) <= world().socks), id = Unlock.next(world(), { at: 'divan', rich }); if (id) db.change(s => Unlock.grow(s, id));
  for (const k of ['shop', 'crew']) $('b' + k).hidden = !Unlock.open(world(), k); const face = document.querySelector('#home .kface'), mum = $('bshop').hidden && $('bcrew').hidden; face.classList.toggle('mum', mum); if (!id) return;
  const e = $('b' + id); e.classList.add('born'); face.classList.add('grow'); setTimeout(() => { e.classList.remove('born'); face.classList.remove('grow'); }, 1300);
}
// К кому летим: лицо под инеем и сколько метров. Нажал: следующий огонёк, если их несколько
const faces = {}; function face(k, px = 150) { const c = faces[k] ||= document.createElement('canvas'); if (!c.width || c.dataset.k !== k) { c.width = c.height = px; c.dataset.k = k; Frost.glass(c.getContext('2d'), People.of(k), px, { frost: .85, seed: +k }); } return c; }
function toward() { const b = $('toward'); b.replaceChildren(...lit.k.map(k => face(k)), Object.assign(document.createElement('b'), { textContent: `${f.goal} м` })); b.disabled = lit.many < 2; b.setAttribute('aria-label', `До огонька ${f.goal} метров${lit.many > 1 ? '. Выбрать другой' : ''}`); if (lit.many > 1) b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4L17 12L9 20"/></svg>'); }
$('toward').onclick = () => { if (mode !== 'home' || lit.many < 2) return; Snd.init(); Snd.play('tap'); db.change(s => { const a = Lights.fill(s), i = a.findIndex(l => l.id === lit.id); Lights.aim(s, a[(i + 1) % a.length].id); }); ready(); };
function hud() { const left = Math.max(0, Math.ceil(f.goal - f.s.dist)); if ($('m').textContent !== String(left)) $('m').textContent = left; $('fill').style.width = clamp(f.s.dist / f.goal, 0, 1) * 100 + '%'; if (mode === 'fly') $('sk').textContent = f.s.socks; const n = f.kasha; if ($('pips').childElementCount !== n) { $('pips').innerHTML = '<i></i>'.repeat(n); $('boost').classList.toggle('no', !n); }
  const c = f.carry, act = mode !== 'fly' ? null : c ? [c.k, 1 - c.t / c.dur] : f.bubble > 0 ? ['bubble', f.bubble / 3] : f.wave > 0 ? ['wave', f.wave / 1.8] : f.slick > 0 ? ['slick', f.slick / 3.5] : f.needles ? ['needles', 1] : null;
  $('fxbar').hidden = !act; if (act) { if ($('fxname').textContent !== FXNAME[act[0]]) $('fxname').textContent = FXNAME[act[0]]; $('fxfill').style.width = clamp(act[1], 0, 1) * 100 + '%'; } }

// ---- прицел ----
function aimAt(ang, p) {
  ang = clamp(ang, CFG.ANG_MIN, CFG.ANG_MAX); p = clamp(p, 0, 1); aim = [ang, p];
  const a = ang * Math.PI / 180; f.x = -Math.cos(a) * p * 9; f.y = Math.max(1, CFG.START_Y - Math.sin(a) * p * 9); v.rot = -a * .4;
  if (p < CFG.PULL_MIN) { v.dots = null; return; }
  const [vx, vy] = launchVel(f.st, ang, p); v.dots = []; const gr = CFG.G * f.st.grav; for (let i = 1; i < 60; i++) { const t = i * .12, y = f.y + vy * t - gr * t * t / 2; if (y < 0) break; v.dots.push([f.x + vx * t, y]); }
}
function go() { if (!meal.pay(f.id)) return unaim(); hints.did('divan.pull'); f.launch(...aim); v.dots = null; v.pull = false; v.busy = true; setMode('fly'); Snd.init(); hud(); $('cv').focus?.(); }
// Показ вместо слов: палец оттягивает настоящий диван, в полёте жмёт кнопки. Когда и кому показывать, решает style/show.js
const DEMO = { ang: 38, p: .8 }, DROP = '<span class="sh-drop"><svg viewBox="0 0 48 40"><path d="M24 4V32M9 19L24 34L39 19"/></svg></span>';
function tug({ hand: h, still }) { // диван подаётся под призрачным пальцем, прицел игрока не трогаем
  const keep = aim, p = still ? .75 : h && !h.free ? h.k * DEMO.p : 0; if (p > CFG.PULL_MIN) { aimAt(DEMO.ang, p); v.demo = true; } else if (v.demo) { v.demo = false; unaim(); squash(-.7); } aim = keep;
}
const spot = (x, y) => [X(x), Y(y)], prey = () => f.objs.find(o => !o.used && !o.air && o.k !== 'cactus' && o.x > f.x + 6 && X(o.x) < W - 20);
const PULL = { key: 'divan.pull', beats: [{ pull: 'sofa', to: 'back' }], wait: .9, bare: true, at: n => { const a = DEMO.ang * Math.PI / 180, k = n === 'back' ? DEMO.p * 9 : 0; return spot(-Math.cos(a) * k, Math.max(1, CFG.START_Y - Math.sin(a) * k) + 1); }, play: tug, stop() { if (v.demo) { v.demo = false; if (mode === 'home' && !drag) unaim(); } } };
const DIVE = { key: 'divan.dive', beats: [{ put: 'drop', html: DROP, at: 'prey' }, { hold: '#dive' }], wait: .1, again: .8, at: n => { if (n !== 'prey') return; const o = prey(); return o && spot(o.x, o.y + 11); } }, KASHA = { key: 'divan.kasha', beats: [{ tap: '#boost' }], wait: .1, again: 1 };
const SWIPE = [{ lead: 'low', to: 'high' }], along = n => n === 'low' ? [W / 2, H * .78] : n === 'high' ? [W / 2, H * .4] : undefined; // нужное ниже края окна: палец листает
const inSheet = (key, sel) => { const e = $('sheet').querySelector(sel), r = e?.getBoundingClientRect(); return e && (r.top + r.height / 2 > $('sheet').getBoundingClientRect().bottom - 12 ? { key, tag: 'down', beats: SWIPE, at: along, bare: true } : { key, tag: 'sheet', beats: [{ tap: 'it' }], at: () => $('sheet').querySelector(sel) }); };
function scenes() {
  if (mode === 'fly') { const low = f.kasha > 0 && !f.carry, slow = low && f.vx < 26, down = !f.carry && f.vy < 0 && f.y > 6 && prey(); return [slow && KASHA, down && DIVE, low && !slow && hints.knows('divan.dive') && f.y < 14 && KASHA]; }
  if (mode !== 'home') return []; const sv = mine(), poor = !UPS.some(u => sv.up[u.id] < UP_MAX && upCost(u, sv.up[u.id]) <= world().socks), alone = !sv.guest && world().residents.length > START.length;
  if (!$('veil').hidden) return [inSheet('divan.shop', '[data-a^="buy"]:not(:disabled)'), inSheet('divan.crew', '.album button:not(:disabled):not(.in)')];
  const NEW = { shop: { key: 'divan.shop', tag: 'new', beats: [{ tap: '#bshop' }], wait: 1.2 }, crew: { key: 'divan.crew', tag: 'new', beats: [{ tap: '#bcrew' }], wait: 1.2 } }[Unlock.pending(world(), 'divan')];
  return [NEW, PULL, Unlock.open(world(), 'shop') && !poor && { key: 'divan.shop', beats: [{ tap: '#bshop' }], wait: 2 }, Unlock.open(world(), 'crew') && alone && { key: 'divan.crew', beats: [{ tap: '#bcrew' }], wait: 3 }];
}
const hints = Show.start({ db, scenes, busy: () => meal.on || !!drag || mode === 'home' && $('home').classList.contains('aim') && !v.demo }); $('again').onclick = () => hints.replay();
function unaim() { f.x = 0; f.y = CFG.START_Y; v.rot = 0; v.dots = null; $('home').classList.remove('aim'); }
cv.addEventListener('pointerdown', e => {
  Snd.init(); if (mode === 'home') { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, tick: 0 }; cv.setPointerCapture(e.pointerId); $('home').classList.add('aim'); }
  else if (mode === 'fly') { if (e.clientX < W / 2) dive(true, e.pointerId); else boost(); }
});
cv.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return;
  const dx = drag.x - e.clientX, dy = e.clientY - drag.y, p = Math.hypot(dx, dy) / Math.min(190, Math.min(W, H) * .34);
  if (p < CFG.PULL_MIN) { unaim(); $('home').classList.add('aim'); drag.ok = false; return; }
  drag.ok = true; aimAt(Math.atan2(dy, Math.max(dx, 1)) * 180 / Math.PI, p); const k = Math.round(Math.min(p, 1) * 10); if (k !== drag.tick) { drag.tick = k; Snd.play('pull', k / 10); } });
function drop(e) { if (drag && e.pointerId === drag.id) { const ok = drag.ok && e.type === 'pointerup'; drag = null; ok ? go() : unaim(); } }
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);

// ---- управление в полёте ----
let diveId = null;
function dive(on, id) { if (on) diveId = id; else if (id !== undefined && id !== diveId) return; if (mode !== 'fly' && on) return; f.dive = on; if (on) hints.did('divan.dive'); $('dive').classList.toggle('held', on); }
function boost() { if (mode === 'fly' && f.boost()) hints.did('divan.kasha'); }
$('dive').addEventListener('pointerdown', e => { e.preventDefault(); Snd.init(); dive(true, e.pointerId); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => dive(false, e.pointerId));
addEventListener('blur', () => dive(false)); addEventListener('contextmenu', e => e.preventDefault());
$('boost').addEventListener('pointerdown', e => { e.preventDefault(); Snd.init(); boost(); });
addEventListener('keydown', e => {
  if (e.code === 'KeyM' && !e.repeat) { mute(); return; }
  if (!$('veil').hidden) { if (e.code === 'Escape' && mode === 'home') close(); return; }
  if (mode === 'home') { const d = { ArrowUp: [3, 0], ArrowDown: [-3, 0], ArrowRight: [0, .05], ArrowLeft: [0, -.05] }[e.code];
    if (d) { e.preventDefault(); $('home').classList.add('aim'); aimAt(aim[0] + d[0], Math.max(.2, aim[1] + d[1])); }
    else if (e.code === 'Space' && !e.repeat && !e.target.closest('button')) { e.preventDefault(); aimAt(...aim); go(); } }
  else if (mode === 'fly') { if (['ArrowDown', 'KeyS', 'KeyA', 'ArrowLeft'].includes(e.code)) { e.preventDefault(); dive(true, 'key'); } if (['Space', 'ArrowRight', 'ArrowUp', 'KeyD', 'KeyW'].includes(e.code)) { e.preventDefault(); if (!e.repeat) boost(); } }
});
addEventListener('keyup', e => { if (['ArrowDown', 'KeyS', 'KeyA', 'ArrowLeft'].includes(e.code)) dive(false, 'key'); });

// ---- события физики превращаются в шум, крошки и крики ----
const shake = k => { cam.shake = Math.max(cam.shake, k); }, squash = k => { v.sqv += k * 9; };
function react(e) {
  const x = e.x, y = e.y + 4;
  if (e.t === 'launch') { Snd.play('launch'); shake(.8); spray(x, y, 16, ['#fff4dc', '#ffc531'], 30); pop(x + 8, y + 12, any(['ПОЕХАЛИ!', 'ЫЫЫЫ!', 'МАМА!', 'НЕ ДЫШИ!']), '#ffc531'); }
  if (e.t === 'boost') { Snd.play('boost'); squash(-.8); shake(.4); spray(x - 6, y - 2, 26, ['#fff6dc', '#f3dfae', '#fffdf4'], 24, { vx: f.vx * .5 - 14, vy: -12, r: 1.3 }); pop(x, y + 9, any(['ПУФ!', 'ПЛЮМБ!', 'ПРРР!', 'ЕЩЁ ЛОЖЕЧКУ!']), '#fff6dc', .85); }
  if (e.t === 'bump') { Snd.play('bump', e.v); squash(Math.min(1, e.v / 45)); shake(Math.min(1, e.v / 70)); spray(x, 1, Math.min(14, e.v / 4), ['#fff', '#ffe9d6'], 14, { vx: f.vx * .5, g: 14 }); }
  if (e.t === 'hit') { Snd.play(e.k); stop = e.slam ? .09 : .04; shake(e.slam ? 1 : .5); squash(e.slam ? 1.1 : .6); if (!e.bad && !['slipper', 'cheese', 'ufo'].includes(e.k)) v.spin -= Math.PI * 2 * (e.slam ? 2 : 1);
    const col = { banana: ['#ffe14d', '#fff3a8'], bath: ['#fff', '#bfe9ff', '#8fd6ff'], slipper: ['#7fc8ff', '#fff'], trumpet: ['#ffc531', '#fff'], volcano: ['#fff6dc', '#f3dfae', '#ff8a3d'], cactus: ['#3f9d52', '#d9f3b6'], cheese: ['#ffd23f', '#fff0a8'], ufo: ['#c8f7ff', '#ff9ec4'] }[e.k];
    spray(e.o.x, e.o.y + 5, e.slam ? 34 : 18, col, e.slam ? 40 : 26, { vx: f.vx * .5, vy: 14 }); if (e.pay) spray(x, y, Math.min(e.pay, 10), ['#fff'], 30, { img: iconSprite('🧦'), vx: f.vx, vy: 16 });
    pop(e.o.x + 6, Math.max(e.o.y, y) + 19, any(OBJ[e.k].word) + (e.combo > 1 ? ` ×${e.combo}` : ''), e.bad ? '#b8f0a0' : e.slam ? '#ffc531' : '#fff', e.slam ? 1.3 : 1); try { navigator.userActivation?.hasBeenActive && navigator.vibrate?.(e.slam ? 40 : 15); } catch (_) {} }
  if (e.t === 'boots') { Snd.play('slipper'); pop(e.o.x, 14, any(['ВАЛЕНКОМ ЕГО!', 'С ДОРОГИ!']), '#ffc531'); v.spin -= Math.PI * 2; }
  if (e.t === 'paws') { Snd.play('paws'); squash(-.7); pop(x, y + 14, any(['ВЫЛЕЗАЙ, ТОЛКАЕМ!', 'НАВАЛИСЬ!', 'И-И-РАЗ!']), '#7fe0c8'); }
  if (e.t === 'hop') { Snd.play('launch'); squash(-.8); spray(x - 6, 1, 14, ['#fff', '#ffe9d6'], 20); pop(x, y + 12, 'ЗАПРЫГИВАЙ!', '#7fe0c8'); }
  if (e.t === 'slap') { Snd.play('slipper'); Snd.play('bump', 60); shake(1.6); stop = .1; squash(1.2); v.spin -= Math.PI * 4; spray(x - 5, y, 26, ['#7fc8ff', '#fff', '#ffc531'], 44, { vx: f.vx * .6 }); }
  if (e.t === 'kick') { v.kick = 1; Snd.play('slipper'); shake(1.2); pop(x + 6, y + 24, 'САПОГОМ!', '#7fc8ff', 1.1); }
  if (e.t === 'soap') { Snd.play('bath'); squash(1); spray(x, 2, 26, ['#fff', '#bfe9ff', '#8fd6ff'], 30, { vx: f.vx * .6, vy: 10 }); pop(x, y + 14, 'ОТЖАЛИ!', '#bfe9ff'); }
  if (e.t === 'steam') { Snd.play('ufo'); squash(-.6); shake(.6); spray(x, 2, 22, ['#fffaf0', '#ffe9b0'], 24); pop(x, y + 16, 'САМОВАР ПОДАН!', '#ffc531', 1.1); }
  if (e.t === 'burst') { Snd.play('sock', 11); spray(x, y, 22, ['#fff', '#d5f4ff', '#ff9ec4'], 34, { vx: f.vx }); pop(x, y + 10, 'ЧПОК!', '#d5f4ff', .9); }
  if (e.t === 'sock') { Snd.play('sock', sockN++); spray(e.x, e.y, 2, ['#fff', '#ffc531'], 9, { vx: f.vx * .7 }); }
  if (e.t === 'stray') { Snd.play('stray'); spray(x, y, 14, ['#ff9ec4', '#fff', '#7fe0c8'], 26, { vx: f.vx }); pop(x, y + 11, e.fresh ? 'НАШЛИ!' : any(['И Я!', 'ПОДВИНЬТЕСЬ!']), '#ff9ec4'); }
  if (e.t === 'end') { dive(false); v.busy = false; sinceEnd = 0; setMode('end'); Snd.play(f.won ? 'win' : 'end'); land(); }
}

// ---- окна ----
function sheet(html, focus = true) { $('sheet').innerHTML = html; Kit.cap($('sheet'), mode === 'home' ? { close, socks: db.s.socks } : {}); $('veil').hidden = false; $('sheet').scrollTop = 0; if (focus) setTimeout(() => $('sheet').querySelector('.go')?.focus({ preventScroll: true }), 500); }
function close() { $('veil').hidden = true; over = null; ready(); }
const sockTag = `<img src="${pic('🧦')}" alt="носков">`;
// Полёт кончился: всё, что он принёс, сразу уходит в мир одной правкой, даже если вкладку закроют на полпути
function land() {
  db.reload(); const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), before = levels(), d = Math.floor(f.s.dist), news = [], l = lit;
  over = { id, l, d, news, ...db.change(s => {
    const sv = mine(), rec = d > sv.best && sv.flights > 2, q = sv.flights > 2 && QUESTS[sv.quest], val = q && (q.k === 'dist' ? d : Math.floor(f.s[q.k] || 0)), won = !!q && val >= q.n, bag = f.won ? Lights.pay(l) : 0, socks = f.s.pay + bag + (won ? q.pay : 0);
    sv.flights++; Unlock.skip(s, 'divan'); sv.best = Math.max(sv.best, d); sv.aim = aim; if (won) sv.quest++; if (f.won) sv.wins++;
    for (const m of f.found) if (World.meet(s, m)) news.push(World.toKey(m)); Lights.bring(s, news); const near = f.won ? null : Lights.miss(s, l.id, d); if (f.won) Lights.win(s, l.id);
    World.earn(s, socks); heroXP(f.s).forEach((x, i) => World.train(s, HEROES[i].id, x));
    World.count(s, 'flights'); World.count(s, 'meters', d); World.count(s, 'kasha', f.s.boosts); World.count(s, 'socks', socks); World.count(s, 'found', f.found.length + (f.won ? l.k.length : 0)); if (f.s.pay > 0) Bonus.slip(s, 'flight', id, f.s.pay); return { rec, q, val, won, socks, near };
  }) }; over.grew = levels().map((x, i) => x > before[i] ? `${HEROES[i].name}: уровень ${x}` : '').filter(Boolean);
}
// Нашли: сначала человек, носки и кнопки потом
async function found() { const o = over; await Wake.run(body, { keys: o.l.k, n: no, calm: CALM, sound: k => { const a = { rub: ['bump', 9], warm: ['stray'], wood: ['bump', 24], fur: ['win'] }[k]; Snd.play(...a); } }); if (over === o) results(); }
function results() {
  const { id, l, d, news, rec, q, val, won, socks, near, grew } = over, good = !near, folk = [...(good ? l.k : []), ...news.filter(k => !l.k.includes(k))], shopOpen = Unlock.open(world(), 'shop'), many = Lights.fill(world()).length > 1;
  const bar = near && `<div class="near" role="img" aria-label="До огонька осталось ${near.left} метров из ${l.way}"><i style="width:${(1 - near.was / l.way) * 100}%"></i><u style="left:${(1 - near.was / l.way) * 100}%;width:${near.gain / l.way * 100}%"></u></div>`;
  $('sheet').classList.toggle('party', good); $('sheet').classList.toggle('found', good);
  sheet(`<h2 id="st">${good ? folk.length > 1 ? 'Нашли!' : 'Нашли ещё одного!' : 'Не долетели'}</h2>
    ${good ? `<div class="new">${folk.map(k => `<img src="${monURL(World.toMon(k))}" alt="Спасённый">`).join('')}</div>` : `<div class="wait">${l.k.map((_, i) => `<span data-face="${i}"></span>`).join('')}<p>${near.gain > 0 ? 'Огонёк светит.<br>Осталось <b>' + near.left + ' м</b>' : 'Огонёк светит.<br>Он совсем рядом'}</p></div>${bar}${news.length ? `<p>Зато подобрали по дороге:</p><div class="new">${news.map(k => `<img src="${monURL(World.toMon(k))}" alt="Спасённый">`).join('')}</div>` : ''}`}
    <p class="got"><img src="${pic('🧦')}" alt="Носков"><b>+${socks}</b></p>
    ${grew.length ? `<p class="grew"><b>Подросли!</b> ${grew.join(', ')}</p>` : ''}
    ${no > 2 || near ? `<details><summary>Подробнее</summary><dl>${rec ? `<dt>Рекорд</dt><dd>${d} м</dd>` : `<dt>Пролетели</dt><dd>${d} м</dd>`}<dt>Высота</dt><dd>${Math.round(f.s.high)} м</dd><dt>Лучшее комбо</dt><dd>×${f.s.combo}</dd><dt>Точных плюхов</dt><dd>${f.s.slam}</dd>${q ? `<dt>${won ? 'Задание выполнено' : 'Задание'}: ${q.t}</dt><dd>${won ? '+' + q.pay : `${Math.min(val, q.n)} из ${q.n}`}</dd>` : ''}</dl></details>` : ''}<div id="extra"></div>
    <div class="acts">${good ? `<a class="btn go" href="../index.html">Домой!</a>${no > 1 && many ? '<button data-a="again" type="button">К другому огоньку</button>' : ''}` : `<button class="go" data-a="again" type="button">Ещё раз</button>${shopOpen ? '<button data-a="shop" type="button">Мастерская</button>' : ''}<a class="btn" href="../index.html">В город</a>`}</div>`);
  for (const e of $('sheet').querySelectorAll('[data-face]')) e.replaceWith(face(l.k[e.dataset.face])); FurText.all($('sheet'));
  // Удваивается только сам полёт: задание и носки из камеры платят один раз
  if (shopOpen) /* новичку сначала сам полёт, предложения потом */ Reel.put($('extra'), { db, what: 'flight', id, text: `Удвоить полёт: ещё +${plural(f.s.pay, ['носок', 'носка', 'носков'])}` });
}
function shop() {
  $('sheet').classList.remove('party', 'found');
  const sv = mine(), socks = world().socks;
  sheet(`<h2 id="st">Мастерская</h2>
  ${UPS.map(u => { const l = sv.up[u.id], c = upCost(u, l), max = l >= UP_MAX; return `<div class="up"><img src="${pic(u.icon)}" alt=""><div><b>${u.name}</b><small>${u.what}</small><span class="lv" aria-label="Уровень ${l} из ${UP_MAX}">${Array.from({ length: UP_MAX }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span></div><button type="button" data-a="buy:${u.id}" ${max || c > socks ? 'disabled' : ''}>${max ? 'Хватит' : c + ' ' + sockTag}</button></div>`; }).join('')}
  <div class="acts"><button class="go" data-a="again" type="button">К рогатке</button></div>`, false);
}
// Нажали на мохнатика: сидящий встаёт, новый садится на свободное место, а если мест нет, вместо первого
function seatGuest(sv, x, pair) {
  if (sv.guest === x) sv.guest = null; else if (pair && sv.guest2 === x) sv.guest2 = null; else if (!pair || !sv.guest) sv.guest = x; else if (!sv.guest2) sv.guest2 = x; else { sv.guest = sv.guest2; sv.guest2 = x; }
}
function crew() {
  $('sheet').classList.remove('party', 'found');
  const { guest, guest2 } = mine(), pair = two();
  const keys = []; for (let i = 0; i < 81; i++) keys.push([i / 27 | 0, (i / 9 | 0) % 3, (i / 3 | 0) % 3, i % 3].join(''));
  const say = k => TRAITS.map((t, i) => t[0] + ': ' + t[1][k[i]]).join(', '), top = $('sheet').scrollTop, st = stats(team(), mine().up), L = levels(), pc = x => '+' + Math.round((x - 1) * 100) + '%';
  const now = [`толкает: ${st.paws} раз за полёт, сила ${pc(st.pawPow)}, жижа ${pc(st.kashaPow)}`, `кактусов за полёт: ${st.boots}, Плюх ${pc(st.slam)}`, `носки тянутся с ${Math.round(st.magnet)} м, носков ${pc(st.sockMul)}`];
  sheet(`<h2 id="st">Экипаж</h2>
  <div class="heroes">${HEROES.map((h, i) => { const q = heroLevel(world().heroes[h.id]), max = q.l >= HERO_MAX; return `<div class="hero"><img src="${monURL(h.m)}" alt=""><div><b>${h.name}, ур. ${L[i]}</b><small>${h.job}</small><span class="xp bar"><i style="width:${max ? 100 : q.xp / q.need * 100}%"></i></span><small>${max ? 'Вырос до предела' : `До уровня: ${q.xp} из ${q.need}`}</small><details><summary>Что умеет</summary><small>${now[i][0].toUpperCase() + now[i].slice(1)}.${max ? '' : ` Растёт ${h.grows}.`}</small></details></div></div>`; }).join('')}</div>
  ${(pair ? [guest, guest2] : [guest]).map((g, i) => { const n = g ? met(g) : 0, gl = guestLevel(n), next = GUEST_AT[gl]; return `<div class="hero guest">${g ? `<img src="${monURL(World.toMon(g))}" alt=""><div><b>${i ? 'Сосед из клубка' : 'Гость'}, уровень ${gl}</b>${TRAITS.map((t, i) => `<small>${t[1][g[i]]}: ${t[2][g[i]]}</small>`).join('')}<small>${next ? `Поймай такого же ещё ${plural(next - n, ['раз', 'раза', 'раз'])}, и он подрастёт` : 'Вырос до предела'}</small></div>` : `<div><b>${i ? 'Клубок-общежитие подселяет соседа' : 'Место гостя свободно'}</b><small>${i ? 'Второе место свободно. ' : ''}Посади сюда любого пойманного мохнатика: он даст свои бонусы. Спасённые сами просятся на диван.</small></div>`}</div>`; }).join('')}
  <div class="acts"><button class="go" data-a="again" type="button">К рогатке</button></div><p><b>Перепись мохнатиков: ${world().residents.length} из 81</b></p>
  <div class="album">${keys.map(k => met(k) ? `<button type="button" data-a="put:${k}" class="${isHero(k) || k === guest || pair && k === guest2 ? 'in' : ''}" ${isHero(k) ? 'disabled' : ''} aria-label="${say(k)}"><img src="${monURL(World.toMon(k))}" alt="" loading="lazy">${isHero(k) ? '' : `<small>ур. ${guestLevel(met(k))}</small>`}</button>` : '<button type="button" disabled aria-label="Ещё не найден">?</button>').join('')}</div>`, false); $('sheet').scrollTop = top;
}
$('sheet').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; Snd.init(); const [a, x] = b.dataset.a.split(':'); Snd.play(a === 'buy' ? 'buy' : 'tap');
  if (a === 'again') close(); if (a === 'shop') shop();
  if (a === 'buy') { db.change(s => { const { up } = mine(); if (up[x] < UP_MAX && World.pay(s, upCost(UPS.find(u => u.id === x), up[x]))) up[x]++; }); const t = $('sheet').scrollTop; hints.did('divan.shop'); shop(); $('sheet').scrollTop = t; }
  if (a === 'put') { db.change(() => { seatGuest(mine(), x, two()); }); hints.did('divan.crew'); crew(); } });
$('veil').addEventListener('click', e => { if (e.target === $('veil') && mode === 'home') close(); });
const open1 = id => { if (Unlock.pending(world(), 'divan') === id) db.change(s => Unlock.use(s, id)); };
$('bshop').onclick = () => { open1('shop'); Snd.init(); Snd.play('tap'); shop(); }; $('bcrew').onclick = () => { open1('crew'); Snd.init(); Snd.play('tap'); crew(); };
function icon() { const sv = mine(); $('mute').innerHTML = `<img src="${pic(sv.mute ? '🔇' : '🔊')}" alt="">`; $('mute').setAttribute('aria-pressed', sv.mute); }
function mute() { const off = db.change(() => { const sv = mine(); return sv.mute = !sv.mute; }); Snd.set(!off); icon(); } $('mute').onclick = mute; Snd.set(!mine().mute); icon();
// Мир изменился в другой вкладке или игрок вернулся кнопкой «назад»
const refresh = () => { db.reload(); if (mode === 'home' && !drag && $('veil').hidden) ready(); };
// Вернулись кнопкой «назад» из города: прошлый полёт уже записан, начинаем с рогатки
addEventListener('storage', refresh); addEventListener('pageshow', e => { if (e.persisted) { Wake.off(); mode === 'home' ? refresh() : close(); } });
 $('sockimg').src = pic('🧦'); $('bcrew').firstChild.src = monURL(HEROES[0].m); $('bshop').firstChild.src = pic('fork');

// ---- цикл ----
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; tick(dt); paint(f, v, dt); }
function tick(dt) { v.t += dt; v.kick = Math.max(0, v.kick - dt * 1.5);
  if (mode === 'fly') {
    if (stop > 0) stop -= dt; else { acc += dt; while (acc >= DT && !f.done) { f.step(); acc -= DT; } }
    for (const e of f.ev.splice(0)) react(e);
    if (!bestShown && v.best > 100 && f.x > v.best && !(f.goal - f.x < 40) && mine().flights > 2) { bestShown = true; pop(f.x, f.y + 16, 'РЕКОРД!', '#ffc531', 1.4); Snd.play('stray'); }
    const tilt = -Math.atan2(f.vy, Math.max(f.vx, 12)) * .5 + (f.dive ? .35 : 0), base = f.y > .1 ? tilt : 0; v.tilt = (v.tilt ?? 0) + (base - (v.tilt ?? 0)) * (1 - Math.exp(-dt * 9)); v.spin *= Math.exp(-dt * 4.2); v.rot = v.tilt + (CALM ? 0 : v.spin); hud();
  } else if (mode === 'end') { sinceEnd += dt; v.rot *= Math.exp(-dt * 8); if (f.won) { f.y *= Math.exp(-dt * 5); f.x += (f.goal - 13 - f.x) * (1 - Math.exp(-dt * 4)); } if (over && !over.shown && sinceEnd > (f.won ? CALM ? .6 : 1.5 : .8)) { over.shown = true; f.won ? found() : results(); } }
  else v.tilt = 0;
  v.sqv += (-v.sq * 260 - v.sqv * 13) * dt; v.sq = clamp(v.sq + v.sqv * dt, -.4, .4);
  follow(f, dt, mode === 'home' ? (drag ? 'aim' : 'home') : false); if (mode === 'home') { cam.x = -W * cam.lead / cam.s; cam.y = 0; }
}
FurText.all(); FurText.warm(['САПОГОМ!', 'ОТЖАЛИ!', 'САМОВАР', 'ПОДАН!', 'ПОЕХАЛИ!', 'ЫЫЫЫ!', 'МАМА!', 'НЕ ДЫШИ!', 'ПУФ!', 'ПЛЮМБ!', 'ПРРР!', ...Object.values(OBJ).flatMap(o => o.word)]); ready(); requestAnimationFrame(frame);
window.__game = { hints, get f() { return f; }, get world() { return db.s; }, get lit() { return lit; }, get mode() { return mode; }, pump(sec, each) { for (let i = 0; i < sec * 60; i++) { each?.(f); tick(1 / 60); paint(f, v, 1 / 60); } } }; // pump: прокрутить полёт вперёд, для проверки
}
