// Оркестр на экране: ввод, картинка, звук. Что считать попаданием, решает rules.js.
{
const { HIT, HEAT, SONGS, score, fresh, Concert, Clock, tapDelay } = Orkestr, any = a => a[Math.floor(Math.random() * a.length)];
const H = World.HEROES.map(h => h.m), KIND = ['k', 'v', 'g'], COL = [['#ffc1dd', '#ff4f9a'], ['#c4efff', '#2fb2ff'], ['#fff6a8', '#ffc414']];
const EGG = `<svg ${XM} viewBox="0 0 80 48"><path d="M8 26Q2 12 18 11Q24 2 38 7Q54 0 62 11Q80 12 74 28Q78 42 60 41Q48 50 36 43Q18 49 14 38Q6 36 8 26Z" fill="#fffdf4" stroke="${INK}" stroke-width="3"/><circle cx="40" cy="25" r="13" fill="#ffc414" stroke="${INK}" stroke-width="2.500"/><path d="M33 21Q36 16 42 17" fill="none" stroke="#fff6a8" stroke-width="3" stroke-linecap="round"/></svg>`;
const PEA = `<svg ${XM} viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#5cc85a" stroke="${INK}" stroke-width="3"/><path d="M12 20Q15 11 24 11" fill="none" stroke="#d2f7a4" stroke-width="4" stroke-linecap="round"/><circle cx="19" cy="27" r="2.500" fill="${INK}"/><circle cx="30" cy="27" r="2.500" fill="${INK}"/><path d="M21 33Q25 36 28 33" fill="none" stroke="${INK}" stroke-width="2.500" stroke-linecap="round"/></svg>`;
const SAY = { nose: ['В НОС!', 'ТУ-ДУ!', 'НОЗДРЯ!', 'ТОЧНО!'], ok: ['Сойдёт', 'Ну, почти', 'Фальшиво, зато громко'], miss: ['Мимо носа', 'Упало в тубу', 'Это был приём', 'Никто не слышал'], early: ['АПЧХИ!', 'Чихнул раньше', 'Рано! Апчхи!'], heat: ['РАСКАЧАЛИ!', 'НОСОГРЕЙКА!', 'ЗАЛ СОПИТ!', 'БИС ИЗ НОСА!', 'ТУБА ПЛАЧЕТ!'], bite: ['Откусил', 'Доем потом'] };
const HEAD = [[.95, 'Носы признаны народным достоянием'], [.8, 'Соседи снизу вызвали бис'], [.6, 'Критик чихнул в такт'], [.35, 'Музыка была, свидетели есть'], [0, 'Оркестр доказал: ноты необязательны']];

let FALL = 1.75, sheet, con = null, clock = new Clock(), t0 = 0, now = 0, tail = 0, moved = false, lag = 0, back, lay = {}, folk = [], startRaw = null, knock = null, warm = null; // startRaw: ждём, пока звуковые часы пойдут
const act = H.map(() => ({ hop: 0, puff: 0, sad: 0, down: 0 })); let heat = 0;

const F = Frame({
  id: 'orkestr', late: true /* сначала распевка: каша за неё не берётся */, title: 'Оркестр носовых труб', begin: 'Дунуть', prop: GAMES.find(g => g.id === 'orkestr').icon, kinds: SONGS, score: n => n + '%',
  lead: 'Ноты падают прямо в носы. Нажимай, когда нота долетела до раструба.',
  trio: ['Левая рука. Тянет макаронину: держи до конца. Его каша залепляет промахи.', 'Правая рука. Нюхает горошины. Попал точно, и комбо растёт вдвое быстрее.', 'Обе руки разом. Ловит яичницу и находит в ней носки.'],
  keys: 'Клавиши: F и J или стрелки, пробел за всех сразу. Мышью: жми куда угодно.',
  rest: 'Музыканты продувают трубы. Не стой напротив.',
  setup: { name: 'Задержка звука', open: delaySheet, on: delayAct },
  sound: on => Snd.set(on), scenes: ask,
  start(id, levels) { const todo = KIND.filter(k => F.teach || !F.hints.knows('orkestr.' + k)); if (todo.length) warmUp(todo, () => this.song(id, levels)); else this.song(id, levels); },
  song(id, levels) {
    if (!F.eat()) return;
    warm = null; layout(); knock = null; const song = SONGS.find(s => s.id === id); sheet = song.seed === null ? fresh(song, Math.random) : score(song); con = new Concert({ sheet, levels, boost: F.boost }); S.clear(); tail = 0; heat = 0; moved = false; act.forEach(a => { a.hop = a.puff = a.sad = a.down = 0; }); touches.clear();
    const all = F.db.s.residents.map(r => r.k).filter(k => !H.some(m => m.join('') === k)).sort(() => Math.random() - .5); folk = Array.from({ length: 9 }, (_, i) => all.length ? World.toMon(all[i % all.length]) : [i % 3, (i + 1) % 3, 1, 0]);
    Snd.stop(); Snd.init(); Snd.hold(false); clock.off = null; startRaw = null; t0 = Snd.play(sheet, .35); lag = Snd.auto() + F.mine().delay / 1000;
  },
  pause() { release(); Snd.hold(true); }, resume() { Snd.hold(false); if (warm) return; clock.off = null; moved = false; startRaw = null; },
});
const S = Stage(document.getElementById('cv'), layout), { g } = S;
FurText.warm(SAY.heat.concat('КАША СПАСЛА!'));

// ---- раскладка: дорожки посередине, большие кнопки под пальцами ----
// Две вязаные кнопки, розовая и голубая. Рисует kit.js, здесь только память на один размер
const wool = []; function pad(i, w, h) { const key = w + 'x' + h; if (wool[i]?.key !== key) wool[i] = { key, ...Kit.patch(Math.round(w), Math.round(h), ['pink', 'blue'][i]) }; return wool[i]; }
function layout() {
  const { W, H: hh } = S, wide = W > hh, u = wide ? Math.min(hh / 4.6, 120) : Math.min(W / 4, hh / 7.6, 130), gap = wide ? Math.min(u * 1.75, W * .17) : W * .31, cx = W / 2;
  const foot = wide ? hh - 8 : hh - Math.max(112, hh * .17), hit = foot - u * (wide && hh < 520 ? 1.56 : 1.98); FALL = wide && hh < 520 ? 1.35 : 1.75; // hit: где раструб
  lay = { W, H: hh, wide, u, x: [cx - gap, cx + gap, cx], foot, hit, cry: (foot - u * .8) / hh, top: 62, pad: wide ? { w: Math.max(78, cx - gap - u * .95), h: 92, y: hh - 104 } : { w: W / 2 - 18, h: Math.max(76, hh * .125), y: hh - Math.max(76, hh * .125) - 14 } };
  back = S.layer(q => {
    q.fillStyle = '#a6d9cd'; q.fillRect(0, 0, W, hh); q.fillStyle = '#99cfc2'; for (let y = 20; y < hh; y += 48) for (let x = (y / 48 | 0) % 2 * 24 + 12; x < W; x += 48) { q.beginPath(); q.arc(x, y, 9, 0, 7); q.fill(); }
    const fy = foot - u * .3; q.fillStyle = '#b9a4dc'; q.fillRect(0, fy, W, hh); q.fillStyle = '#d8c8f0'; for (let x = 8; x < W; x += 26) { q.beginPath(); q.arc(x, fy + 12, 4, 0, 7); q.fill(); } q.strokeStyle = INK; q.lineWidth = 4; q.beginPath(); q.moveTo(0, fy); q.lineTo(W, fy); q.stroke();
    // занавес из бабушкиного полотенца
    for (const s of [0, 1]) { q.save(); if (s) { q.translate(W, 0); q.scale(-1, 1); } const w = Math.max(10, lay.x[0] - u * .78); if (w > 26) { q.fillStyle = '#e97f86'; q.beginPath(); q.moveTo(0, 0); q.lineTo(w, 0); q.quadraticCurveTo(w * .9, fy * .5, w * .35, fy * .72); q.lineTo(0, fy * .76); q.closePath(); q.fill(); q.lineWidth = 3.5; q.stroke(); q.lineWidth = 2; q.strokeStyle = '#b8525c'; for (const k of [.3, .6]) { q.beginPath(); q.moveTo(w * k, 0); q.quadraticCurveTo(w * k, fy * .4, w * k * .4, fy * .7); q.stroke(); } q.strokeStyle = INK; } q.restore(); }
    // дорожки: спокойные полосы, чтобы ноты читались
    KIND.forEach((k, i) => { const w = u * .84; q.fillStyle = 'rgba(255,250,240,.62)'; q.beginPath(); q.roundRect(lay.x[i] - w / 2, -20, w, hit + 20, 20); q.fill(); q.lineWidth = 2.5; q.strokeStyle = 'rgba(51,37,63,.35)'; q.stroke(); });
  });
}

// ---- распевка вместо объяснений: по две медленные ноты каждого вида. Первую дует сам герой, вторая зависает над раструбом и ждёт игрока ----
// Очков и носков не даёт: концерт у неё свой. Настоящая песня начинается следом. warm: { then, ask, rest, pad }
function warmUp(kinds, then) {
  let t = 2; const P = { k: 50, v: 62, g: 74 }, notes = []; for (const k of kinds) for (const own of [true, false]) { notes.push({ id: notes.length, k, t, len: k === 'k' ? 1 : 0, bar: 1, p: P[k] + (own ? 0 : 2), own }); t += k === 'k' ? 2 : 1.5; }
  sheet = { song: SONGS[0], step: .5, end: Infinity, notes }; con = new Concert({ sheet }); FALL = 2.2; now = 0; tail = 0; heat = 0; moved = true; S.clear(); touches.clear(); act.forEach(a => { a.hop = a.puff = a.sad = a.down = 0; }); Snd.stop(); Snd.init(); Snd.hold(false); warm = { then, ask: null, rest: .9, pad: 0 };
}
function sing(dt) {
  let t = now + dt; const n = con.notes.find(n => !n.s); warm.ask = null;
  if (n && t >= n.t) { t = n.t; if (n.own) { const side = n.k === 'v' ? 'r' : 'l'; touches.set('own', { side, any: n.k === 'g' }); warm.pad = .3 + n.len; con.down(side, t, n.k === 'g'); react(); } else { warm.ask = n.k; if (F.teach && warm.told !== n) { warm.told = n; F.hints.guide.force = 'orkestr.' + n.k; } } }
  if (warm.pad > 0 && (warm.pad -= dt) <= 0) touches.delete('own'); now = t; con.update(now); react(); F.hud('', 0, con.notes.filter(n => n.s > 1).length / con.notes.length);
  if (con.notes.every(n => n.s > 1) && (warm.rest -= dt) <= 0) warm.then();
}
// Куда жать: своя большая кнопка, а яичницу можно ловить и одним пальцем, прямо на Глазунье
function ask() { const { pad: p, W, x, u, hit, foot } = lay, k = warm?.ask; return k ? [{ key: 'orkestr.' + k, beats: [k === 'k' ? { hold: 'pad' } : { tap: 'pad' }], at: () => k === 'g' ? [x[2] - u * .5, hit - u * .1, u, foot - hit + u * .1] : [k === 'k' ? 12 : W - 12 - p.w, p.y, p.w, p.h], wait: .15, again: .7 }] : []; }

// ---- нажатия ----
const songAt = perf => clock.at(perf / 1000) - t0 - lag, touches = new Map();
function press(id, side, anyKey, stamp) { if (F.mode !== 'play' || !con || con.done || !moved) return; touches.set(id, { side, any: anyKey }); if (warm) { const n = con.notes.find(n => !n.s); con.down(side, n && Math.abs(n.t - now) < .45 ? n.t : now, anyKey); react(); return; } con.down(side, songAt(stamp), anyKey); react(); }
function lift(id, stamp) { const p = touches.get(id); if (!p) return; touches.delete(id); if (con && F.mode === 'play') { con.up(p.side, warm ? now : songAt(stamp), p.any); react(); } }
function release() { for (const id of [...touches.keys()]) lift(id, performance.now()); touches.clear(); }
// Время касания берём у события: на медленном телефоне кадр опаздывает, а палец нет
const stamp = e => { const p = performance.now(); return e.timeStamp > p - 250 && e.timeStamp <= p ? e.timeStamp : p; };
S.cv.addEventListener('pointerdown', e => { e.preventDefault(); const eggy = Math.abs(e.clientX - lay.x[2]) < lay.u * .5 && con?.notes.some(n => n.k === 'g' && !n.s && Math.abs(n.t - now) < HIT.early); press(e.pointerId, e.clientX < S.W / 2 ? 'l' : 'r', e.pointerType === 'mouse' || eggy, stamp(e)); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => lift(e.pointerId, stamp(e)));
const KEY = { KeyF: 'l', KeyD: 'l', KeyA: 'l', ArrowLeft: 'l', KeyJ: 'r', KeyK: 'r', KeyL: 'r', ArrowRight: 'r', Space: '*', ArrowDown: '*' };
addEventListener('keydown', e => { const k = KEY[e.code]; if (!k || F.mode !== 'play') return; e.preventDefault(); if (!e.repeat) press(e.code, k === 'r' ? 'r' : 'l', k === '*', stamp(e)); });
addEventListener('keyup', e => { if (KEY[e.code]) lift(e.code, stamp(e)); }); addEventListener('blur', release);

// ---- события правил: звук, крошки, крики ----
function react() {
  for (const e of con.ev.splice(0)) {
    if (warm && (e.t === 'hit' || e.t === 'slurp') && !e.n.own) F.hints.did('orkestr.' + e.n.k);
    const n = e.n, i = n ? KIND.indexOf(n.k) : -1, x = i < 0 ? 0 : lay.x[i], y = lay.hit, a = act[i];
    if (e.t === 'hit' || e.t === 'slurp') { Snd.say[e.t === 'slurp' ? 'slurp' : n.k](n); a.hop = 1; a.puff = 1; S.pop(x, y + lay.u * .95, any(SAY[e.q]), e.q === 'nose' ? COL[i][0] : '#fffaf0', e.q === 'nose' ? 21 : 17); S.spray(x, y - 6, e.q === 'nose' ? 9 : 4, [COL[i][0], COL[i][1], '#fff'], 190, { vy: -120 }); }
    if (e.t === 'slurped') { Snd.say.slurped(n); a.hop = 1; S.pop(x, y + lay.u * .95, 'ХЛЮП!', COL[0][0], 22); S.spray(x, y, 6, ['#ffe9b0', '#ff4f9a'], 170, { vy: -100 }); }
    if (e.t === 'bite') { Snd.say.bite(); S.pop(x, y + lay.u * .95, any(SAY.bite), '#fffaf0', 17); }
    if (e.t === 'halfhit') { Snd.say.blow(); a.hop = .6; S.pop(x, y + lay.u * .95, 'Полглаза. Нужны обе руки', '#fffaf0', 16); }
    if (e.t === 'miss') { e.early ? Snd.say.sneeze() : Snd.say.miss(); a.sad = 1; if (e.early) a.puff = 1.6; S.pop(x, y + lay.u * .95, any(SAY[e.early ? 'early' : 'miss']), '#e8e0f0', 17); if (e.early) S.spray(x, y - 6, 10, ['#d5f4ff', '#fff'], 230, { vy: -160 }); }
    if (e.t === 'kasha') { Snd.say.bite(); S.cry('КАША СПАСЛА!', lay.cry); S.spray(x, y - 6, 20, ['#fff6dc', '#f3dfae'], 210, { r: 9, vy: -80 }); act[0].hop = 1; }
    if (e.t === 'found') S.spray(x, y - 10, Math.min(5, e.k + 1), ['#fff'], 230, { img: sock(), vy: -210, r: 6, l: .9 });
    if (e.t === 'heat') { Snd.say.heat(); heat = Math.min(folk.length, e.k * 2 + 1); S.shake = .5; S.cry(SAY.heat[(e.k - 1) % SAY.heat.length], lay.cry); }
    if (e.t === 'blow') { Snd.say.blow(); act[e.side === 'l' ? 0 : 1].puff = .5; }
    if (e.t === 'end') { Snd.say.end(); tail = 1.6; for (let k = 0; k < 4; k++) S.spray(lay.W * (.2 + k * .2), lay.H * .35, 14, ['#ffc531', '#ff6fa8', '#5cc85a', '#27b8d6'], 260); S.cry(con.quality > .6 ? 'БРАВО!' : 'АПЧХИ!', lay.cry); act.forEach(a => { a.hop = 1; }); }
  }
}
const sock = () => S.pic('sock', ICON['🧦'], 96, 96);
function done() {
  const q = Math.round(con.quality * 100), s = con.s; Snd.stop();
  F.finish({ head: HEAD.find(h => con.quality >= h[0])[1], big: q + '%', text: q > 97 ? 'Больше в нос не влезет.' : `Столько музыки попало в носы. Остальное подметёт Валенок.`, socks: con.socks, score: q, xp: con.xp,
    rows: [['Точно в нос', s.nose], ['Сойдёт', s.ok + s.half], ['Мимо носа', s.miss], ['Лучшее комбо', s.combo], ...(s.saved ? [['Каша Киселя спасла комбо', s.saved]] : []), ...(s.found ? [['Глазунья нашла носков', s.found]] : [])] });
}

// ---- картинка ----
const yAt = t => lay.hit - (t - now) / FALL * (lay.hit - lay.top + 60);
function hero(i, beat, dt) {
  const a = act[i], { u } = lay, x = lay.x[i], w = u * .98, h = w * 92 / 72; for (const k of ['hop', 'puff', 'sad']) a[k] = Math.max(0, a[k] - dt * (k === 'sad' ? 1.6 : 5)); if (con?.held && i === 0) a.puff = Math.max(a.puff, .6 + Math.sin(now * 40) * .3);
  const bob = S.calm ? 0 : Math.abs(Math.sin(beat * Math.PI)) * u * .05, jump = S.calm ? 0 : Math.sin(a.hop * Math.PI) * u * .13, sq = 1 + a.puff * .06, fy = lay.foot - bob - jump;
  g.fillStyle = 'rgba(51,37,63,.25)'; g.beginPath(); g.ellipse(x, lay.foot + 2, w * .42, u * .09, 0, 0, 7); g.fill();
  g.save(); g.translate(x, fy); g.rotate(a.sad * Math.sin(now * 30) * .07); g.scale(sq, 2 - sq); g.drawImage(S.mon(H[i]), -w / 2, -h, w, h); g.restore();
  // нос: хоботом вбок, вокруг уха и вверх в раструб
  const nx = x, ny = fy - h * .3, r = u * .1, bx = x, by = lay.hit + u * .3 - jump * .5, side = 1, ox = x + side * u * .56, path = () => { g.beginPath(); g.moveTo(nx, ny); g.bezierCurveTo(nx + side * u * .3, ny + u * .24, ox + side * u * .06, ny + u * .1, ox, ny - u * .3); g.bezierCurveTo(ox - side * u * .04, by + u * .34, bx, by + u * .42, bx, by); };
  g.lineCap = 'round'; g.lineWidth = r * 2 + 6; g.strokeStyle = INK; path(); g.stroke(); g.lineWidth = r * 2; g.strokeStyle = COL[i][1]; path(); g.stroke(); g.lineWidth = r * .6; g.strokeStyle = COL[i][0]; path(); g.stroke();
  const p = 1 + a.puff * .22, mw = u * .39 * p, my = lay.hit - jump * .5; g.fillStyle = '#ffc531'; g.strokeStyle = INK; g.lineWidth = 3.5; g.beginPath(); g.moveTo(bx - r * 1.2, by + 4); g.quadraticCurveTo(bx - r * 1.3, my + u * .14, bx - mw, my); g.lineTo(bx + mw, my); g.quadraticCurveTo(bx + r * 1.3, my + u * .14, bx + r * 1.2, by + 4); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#7a4300'; g.beginPath(); g.ellipse(bx, my, mw, u * .12, 0, 0, 7); g.fill(); g.stroke();
}
function noteAt(n) {
  const i = KIND.indexOf(n.k), x = lay.x[i], y = yAt(n.t), { u } = lay; if (n.s > 1) return;
  if (n.k === 'k') { // макаронина: пока Кисель тянет, нижний конец сидит в раструбе
    const y0 = n.s === 1 ? lay.hit : y, y1 = yAt(n.t + n.len), w = u * .3, line = () => { g.beginPath(); g.moveTo(x, y0); for (let k = 1; k <= 14; k++) { const yy = y0 + (y1 - y0) * k / 14; g.lineTo(x + Math.sin((yy - y) * .09 + (n.s ? now * 30 : 0)) * u * .06, yy); } };
    g.lineCap = g.lineJoin = 'round'; g.lineWidth = w + 6; g.strokeStyle = INK; line(); g.stroke(); g.lineWidth = w; g.strokeStyle = n.s ? '#ffd76b' : '#ffe9b0'; line(); g.stroke(); g.lineWidth = w * .2; g.strokeStyle = '#d99a3a'; line(); g.stroke();
    if (!n.s) { g.fillStyle = COL[0][1]; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y0, u * .29, u * .17, 0, 0, 7); g.fill(); g.stroke(); } return;
  }
  const w = n.k === 'g' ? u * .98 : u * .5, h = n.k === 'g' ? w * .6 : w;
  if (n.k === 'g') { g.strokeStyle = n.half ? '#ff4f9a' : '#d99a00'; g.lineWidth = 4; g.setLineDash([3, 9]); g.beginPath(); g.moveTo(lay.x[0], y); g.lineTo(lay.x[1], y); g.stroke(); g.setLineDash([]); }
  g.save(); g.translate(x, y); if (!S.calm) g.rotate(Math.sin(n.t * 9 + now * 5) * .16); g.drawImage(n.k === 'g' ? S.pic('egg', EGG, 240, 144) : S.pic('pea', PEA, 144, 144), -w / 2, -h / 2, w, h); g.restore();
}
function pads() {
  const { pad: p, W } = lay, on = s => [...touches.values()].some(t => t.any || t.side === s);
  [['l', 12, 0, 'Тяни'], ['r', W - 12 - p.w, 1, 'Нюхай']].forEach(([s, x, i, t]) => { const d = on(s) ? 4 : 0; const k = pad(i, p.w, p.h); if (k.img.complete) g.drawImage(k.img, x - k.pad, p.y + d - k.pad, p.w + 2 * k.pad, p.h + 2 * k.pad);
    g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${Math.min(26, p.w * .26)}px Bitter,Rubik,sans-serif`; g.fillText(t, x + p.w / 2, p.y + d + p.h / 2); });
}
function crowd(beat) { // зал: чем длиннее комбо, тем больше жителей высовывается посмотреть
  const w = Math.min(56, lay.W / 8), n = folk.length; g.save(); for (let i = 0; i < n; i++) { const up = Math.max(0, Math.min(1, heat - i)), x = lay.W * (i + .5) / n, y = lay.foot - lay.u * .3; if (up <= 0) continue; const j = S.calm ? 0 : Math.abs(Math.sin((beat + i * .5) * Math.PI)) * 8; g.save(); g.beginPath(); g.rect(0, 0, lay.W, y); g.clip(); g.drawImage(S.mon(folk[i]), x - w / 2, y - w * 1.0 * up - j + 6, w, w * 92 / 72); g.restore(); } g.restore();
}
S.loop((dt, perf) => {
  if (F.mode === 'home' || !con || !lay.W) return;
  if (F.mode === 'play' && warm) sing(dt);
  else if (F.mode === 'play') {
    const raw = Snd.time(); if (!moved) { if (Snd.alive()) { if (startRaw === null) startRaw = raw; else if (raw !== startRaw) { moved = true; startRaw = null; clock.off = null; } } }
    if (moved) { const p = performance.now() / 1000; clock.sync(p, raw); now = clock.at(p) - t0 - lag; con.update(now); react(); F.hud(con.combo > 1 ? `Комбо ${con.combo}` : now < 0 ? 'Вдохнули' : 'Дуем', con.socks, Math.min(1, now / sheet.end)); }
    else now = Snd.time() - t0 - lag;
  }
  if (tail > 0 && F.mode === 'play' && (tail -= dt) <= 0) done();
  const beat = now / sheet.step / 2; S.begin(dt); g.drawImage(back, 0, 0, S.W, S.H); crowd(beat);
  // раструбы ждут ноту: кольцо подсказывает момент, когда звука не слышно
  for (let i = 0; i < 3; i++) hero(i, beat + i * .33, dt);
  g.save(); g.beginPath(); g.rect(0, 0, S.W, lay.hit + 2); g.clip(); for (let i = con.notes.length - 1; i >= con.head; i--) { const n = con.notes[i]; if (n.t < now + FALL + .1) noteAt(n); } g.restore();
  for (let i = con.head; i < con.notes.length; i++) { const n = con.notes[i], d = n.t - now; if (d > .5) break; if (n.s || d < 0) continue; const x = lay.x[KIND.indexOf(n.k)]; g.strokeStyle = COL[KIND.indexOf(n.k)][1]; g.lineWidth = 5; g.beginPath(); g.ellipse(x, lay.hit, lay.u * (.42 + d * 1.1), lay.u * (.14 + d * .4), 0, 0, 7); g.stroke(); }
  pads();
  if (!warm && now < sheet.step * 8 && now > -1) { const n = 4 - Math.floor(now / sheet.step / 2); if (n > 0 && n < 5) S.text(String(n), S.W / 2, lay.top + (lay.hit - lay.top) * .45, 64, '#ffc531'); }
  if (con.gifts.kasha && !con.done && !warm) { g.font = '700 15px Rubik,system-ui,sans-serif'; const t = `Каша: ${con.kasha}`, w = 82, x = lay.x[0] - w / 2, y = lay.foot + (lay.wide ? -22 : -6); g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x, y, w, 24, 12); g.fill(); g.stroke(); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + w / 2, y + 13); }
  S.fx(dt);
});

// ---- задержка звука: вручную или настучать под щелчки ----
function delaySheet() {
  const d = F.mine().delay;
  F.sheet(`<h2 id="st">Задержка звука</h2><p>Нужна для беспроводных наушников. Если ноты долетают раньше, чем слышна музыка, прибавь. Без звука ничего крутить не надо.</p>
    <div class="delay"><button type="button" data-a="less" aria-label="Меньше на 10">−</button><b aria-live="polite">${d > 0 ? '+' : ''}${d} мс</b><button type="button" data-a="more" aria-label="Больше на 10">+</button></div>
    <button id="knock" type="button" data-a="listen">${knock ? 'Стучи сюда в такт' : 'Настучать: слушай щелчки и жми в такт'}</button><p id="knocked" role="status"></p><div class="acts"><button class="go" type="button" data-a="close">Готово</button></div>`);
}
function setDelay(ms) { F.save(g => { g.delay = Math.max(-150, Math.min(400, ms)); }); }
function delayAct(a) {
  if (a === 'less' || a === 'more') { setDelay(F.mine().delay + (a === 'more' ? 10 : -10)); delaySheet(); }
  if (a === 'close') { if (knock) clearTimeout(knock.end); knock = null; F.home(); }
  if (a === 'listen' && !knock) {
    Snd.init(); Snd.hold(false); const from = Snd.time() + .7, beats = Array.from({ length: 10 }, (_, i) => from + i * .55); clock.off = null; beats.forEach(b => Snd.say.click(b)); knock = { beats, taps: [] }; const k = knock, el = document.getElementById('knock'); el.textContent = 'Стучи сюда в такт';
    el.onpointerdown = e => { if (knock !== k) return; clock.sync(performance.now() / 1000, Snd.time()); k.taps.push(clock.at(stamp(e) / 1000)); el.textContent = 'Стук ' + k.taps.length; };
    k.end = setTimeout(() => { if (knock !== k) return; knock = null; const d = tapDelay(k.taps, k.beats); if (d !== null) setDelay(d - Math.round(Snd.auto() * 100) * 10); delaySheet(); document.getElementById('knocked').textContent = d === null ? 'Мало стуков. Попробуй ещё раз: щелчков десять.' : 'Готово, запомнили.'; }, 7000);
  }
}
}
