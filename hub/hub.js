// Хаб: город на весь экран и двери в игры. Правила города в rules.js, вид в view.js, здесь кнопки, карточки и часы.
{
const $ = id => document.getElementById(id), db = World.open(), pic = k => svgURL(ICON[k]);
const plural = (n, [a, b, c]) => { const d = n % 10, h = n % 100; return `${n.toLocaleString('ru')}\u00a0${d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c}`; };
const SOFA = svgURL(SOFA_BACK.replace('</svg>', '') + SOFA_FRONT.replace(/^<svg[^>]*>/, '')), HOUSES = ['постройка', 'постройки', 'построек'], SOCKS = ['носок', 'носка', 'носков'];
const span = Span.full, sign = k => svgURL(SIGN[k]);
// frame: чужая страница открывается внутри хаба как есть, а кнопку «В город» даёт сам хаб
const GAMES = [
  { id: 'divan', name: 'Диван', href: 'divan/index.html', img: SOFA, note: s => s.games.divan?.best ? `Рекорд ${plural(s.games.divan.best, ['метр', 'метра', 'метров'])}` : 'Приносит носки' },
  { id: 'pohod', name: 'Поход', frame: 'pohod/index.html', img: monURL([1, 0, 1, 1]), note: s => s.games.pohod?.camp?.length ? `В лагере ждут: ${s.games.pohod.camp.length}` : 'Приводит жителей' },
];
// Мини-игры из games/list.js: [{ id, title, path, icon }]. Файла может не быть. У них своя кнопка «В город», поэтому открываем целой страницей, как диван
const MORE = (Array.isArray(window.GAMES) ? window.GAMES : []).filter(g => g?.id && g.title && g.path).map(g => ({ id: g.id, name: g.title, href: g.path, img: g.icon ? svgURL(g.icon) : pic('🎡'), note: () => '' }));
const door = (g, s, id = g.id) => `<a class="door btn" data-door="${id}" href="${g.href || '#' + g.id}"><img src="${g.img}" alt=""><span><b>${g.name}</b>${g.note(s) ? `<small>${g.note(s)}</small>` : ''}</span></a>`;
const label = k => World.TRAITS.map((t, i) => `${t[0]}: ${World.trait(k, i)}`).join(', '), look = k => { const [c, e, y, f] = [0, 1, 2, 3].map(i => World.trait(k, i)); return [`${c[0].toUpperCase()}${c.slice(1)} шкурка`, `уши ${e}, глаза: ${y}, ноги: ${f}`]; };
const PERK = Object.fromEntries(World.PERKS.map(p => [p.id, p])), HELPS = { pohod: 'Поход', divan: 'Диван', games: 'Мини-игры', town: 'Стройка' }, cap = t => t[0].toUpperCase() + t.slice(1), art = k => svgURL(PROP[k].svg), isHero = k => World.HEROES.some(h => World.toKey(h.m) === k), house = b => svgURL(HOUSE[b.id]), now = () => Date.now();

// ---- город ----
const life = new Folk.Life(), beast = new Beast.Mob(life), mobs = new Mobs.Crew(life), slick = new SlickView.Crew(life); let view = null, home1 = null /* экран корабля и переселение, ship-view.js */, treats = [] /* находки, о которых ещё не сказали */, ready = false, isles = null /* ступени островов, как их сейчас видит игрок: isles.js */, isleT = 0, note = null, noteT = 0, mark = performance.now(), saved = 0, picked = null, known = '', fresh = 0, job = null, jump = 0, part = null, leapt = 0; /* part, leapt: то же самое для детали корабля */ // fresh: сколько новеньких ещё не вышло на карту. job: стройка на момент at, чтобы часы шли между подсчётами. jump: рывок, который ещё не показали
// Разговоры города идут через одну панель внизу (chat.js). Сами жители молчат, пока их не тронут: loud включён только на время hear()
const town = Chat(document.body, { calm: () => calm.matches }); let loud = false; life.canSay = () => loud;
function hear(poke, who) { const c = life.calm; loud = true; life.calm = false; poke(); loud = false; life.calm = c; const t = who?.say?.text; for (const a of life.talking()) a.say = null; return t; }
addEventListener('pointerdown', e => { if (town.on && !e.target.closest?.('.chat')) town.shut(); }, true);
let trek = null, tug = null, brew = null; /* trek: отряд разведки на момент at, tug: то же для корабля, который везут */ const isOpen = id => Unlock.open(db.s, id); // что уже открыто: unlock.js
const safe = () => ({ top: Math.max(14, $('purse').getBoundingClientRect().bottom), bottom: innerHeight - $('hold').parentNode.getBoundingClientRect().top });
// Сколько осталось прямо сейчас: одно число для полоски, шапки, низа и карточки
const partLeft = () => part ? Math.max(0, part.left - Math.max(0, now() - part.at)) : 0;
const trekLeft = () => trek ? Math.max(0, trek.left - Math.max(0, now() - trek.at)) : 0;
const haulLeft = () => tug ? Math.max(0, tug.left - Math.max(0, now() - tug.at)) : 0;
const left = () => job ? Math.max(0, job.left - Math.max(0, now() - job.at)) : 0;
// Поля, где таймеру нельзя прятаться под кнопками. bottom: где кончается карта, floor: где начинаются «?» и ополчение
const keep = () => { const { top: t0, bottom } = safe(), tag = $('rare').getBoundingClientRect(), top = tag.width && innerHeight > 480 ? tag.bottom : t0, foot = innerHeight - bottom, side = Math.max(0, ...['army', 'again'].map(id => $(id).offsetHeight ? foot - $(id).getBoundingClientRect().top : 0)); return { top, bottom, floor: bottom + (side ? side + 2 : 0), left: 0, right: $('zoom').offsetWidth ? $('zoom').offsetWidth + 14 : 0 }; };
const passed = () => performance.now() - mark; // сколько игра открыта с прошлого подсчёта: эти часы не переводятся
// Довести стройку до сейчас и записать
function advance() { const live = passed(); mark = saved = performance.now(); const list = db.change(s => { Till.tick(s, now(), live); Energy.tick(s, now(), live); Slick.tick(s, now(), live); return [...Town.tick(s, now(), live), ...Ship.tick(s, now(), live), ...Scout.tick(s, now(), live), ...Haul.tick(s, now(), live), ...Samovar.tick(s, now(), live), ...Dawn.tick(s, now(), live), ...Pals.tick(s, now(), live)]; }); fresh += list.reduce((n, e) => n + (e.t === 'folk' ? e.n : 0), 0); jump += list.reduce((n, e) => n + (e.saved || 0), 0); return list; }
let nooks = []; // где лежат кнопки поверх карты: облачка и крики их обходят
const walls = () => { nooks = [...['rare', 'bumps', 'again', 'army'].map($)].filter(e => e && e.offsetHeight).map(e => e.getBoundingClientRect()).map(r => ({ l: r.left, t: r.top, w: r.width, h: r.height })); };
let full = false; // о том, что сохранить не вышло, уже сказано
function paint(under) { // отдать карте свежее состояние
  if (!ready || scene() && !under) return; if (full === db.saved) { full = !db.saved; return draw(); } /* место кончилось посреди игры: говорим сразу */ walls(); moved(Ship.space(db.s).n); aired(); const s = db.s, o = Ship.space(s), t = Town.shelf(s), w = Town.look(s, now(), passed()), w2 = Town.second(s, now(), passed()), q = Isles.look(t); clock(w); if (!isles || airy(db.s) || !Isles.opened(isles, q)) isles = q; /* остров открылся: карта ждёт, пока unveil() его покажет. Всё прочее видно сразу */
  const h = Ship.shelf(s), pw = Ship.look(s, now(), passed()); partClock(pw); const sc = Scout.look(s, now(), passed()); trek = sc.st === 'away' ? { left: sc.left, at: now() } : null; const tow = HaulView.look(s, now(), passed()); tug = tow?.id ? { left: tow.left, at: now() } : null; if (!$('veil').hidden && $('sheet').querySelector('.troop')) ScoutView.move($('sheet'), s, sc, tow);
  view.ropes = Pals.show(s); view.toys = t.silly || null; view.till = Till.look(s, now(), passed())?.list || null; view.post = Parcel.ready(s);
  const key = JSON.stringify([t.built, w && [w.b, w.plot, w.stage], w2 && [w2.b, w2.stage], pw && [pw.p, pw.stage], s.residents.length, home1?.out.length, isles.reach]); if (key !== known) { known = key; const out = home1?.out || []; life.sync({ built: t.built, site: w && { b: w.b, plot: w.plot, stage: w.stage }, yard: pw && { p: pw.p, stage: pw.stage }, open: isles.reach }, s.residents.map(r => r.k).filter(k => !out.includes(k)), fresh); fresh = 0; }
  const m = Monster.shelf(s), st = m.st === 'here' && !m.shown ? 'none' : m.st; beast.post = World.post(s); if (beast.st !== st || st === 'here' && beast.troop.length !== m.band.length) beast.set({ st, band: m.band, old: m.told }); // до показа прихода его на карте нет, а ополчение уже считается
  mobs.set(Monster.around(s).map(m => ({ id: m.id, st: Monster.friend(s, m.id) ? 'kind' : 'want' }))); slick.set(Slick.around(s), Slick.look(s, now(), passed())?.rest);
  const z = Ship.asleep(s).length, got = Ship.bunk(s) /* спальня на месте: тут уже есть на что смотреть */, used = z ? Ship.rooms(s) : [];
  view.wear = Object.fromEntries(t.built.map(x => [x.b, Town.wearing(s, x.b)?.id])); view.bumps = Math.min(3, o.worlds.length); view.set({ planet: airy(s) ? 'plain' : o.n, seam: Seam.due(s) || Seam.crews(s).length || Seam.friends(s) ? { due: Seam.due(s), plot: tied(s), crew: Seam.here(s), friend: Seam.friends(s), up: Seam.turned(s) } : null, ship: got, tow, nose: o.n === 1, sofa: isOpen('divan') || Dawn.on(s), radar: isOpen('divan') || s.dawn?.radar === 1, dawn: sunrise(s), lights: isOpen('divan') && s.lights ? s.lights.list.length : 0, sam: pot(), yard: { got: tow?.got || null, bumps: o.bumps, parts: h.parts.filter(x => !x.wait).map(x => x.p), wait: Ship.waiting(s)[0]?.p, now: pw?.p || null, p: pw?.done || 0, hot: Ship.waiting(s)[0]?.p || Next.part(s)?.id || null, ready: Next.sail(s) }, cool: isOpen('fridge') || isOpen('daily') ? { done: [0, 1, 2].map(i => Log.read(s, Log.NOTES[i].id)), ready: !!Log.unread(s) } : null, rubble: { list: Rubble.seen(s).filter(onMap), call: Town.idle(s) && !Town.free(s).length ? Rubble.next(s) : null }, eve: evePic(s), built: t.built.map(x => ({ ...x, dark: z > 0 && !x.wait && !used.find(r => r.b === x.b)?.used })), wait: z ? { free: Ship.beds(s).free, face: Pods.face(Ship.asleep(s)[0]) } : null, site: w && { ...w, cut: cut(s, w) }, site2: w2, can: Town.idle(s) && Dawn.step(s) !== 'junk' ? [Fog.spot(spare())?.id].filter(x => x != null) : [] /* место для дома на карте одно: следующее */, sign: airy(s) ? null : beyond(s), isles: airy(s) ? { ...isles, open: TOWN.LANDS.map(l => l.id), next: null, cloud: null } : isles }); /* мир на лицевой стороне: тумана больше нет, видно всё */
}
// Первое утро на карте: что ещё лежит, висит и строится
const sunrise = s => { const q = Dawn.on(s) ? Dawn.land(s) : null, r = q && Dawn.look(s, now(), passed()); return q && { step: Dawn.step(s), junk: [...q.junk], dug: q.dug, socks: [...q.socks], radar: q.radar === 1 ? 1 : r ? { p: r.p, at: performance.now() } : null }; };
// Самовар на сейчас: уровень и, если греется, доля. Первый уровень: холодный и кривой
function pot() { const q = Samovar.look(db.s, now(), passed()); brew = q.up ? { left: q.left, at: now() } : null; return { lv: q.lv, cold: q.lv < 2, p: q.up ? q.p : null, work: q.up ? q.p : null }; }
const brewLeft = () => brew ? Math.max(0, brew.left - Math.max(0, now() - brew.at)) : 0;
// Стройка на сейчас. Время упало сильнее, чем прошло: это рывок, и карта его покажет. Причина любая: новенькие, роли, бонус, Ужасий, соседняя вкладка
function clock(w) {
  if (!w) { job = null; jump = 0; return ticks(); }
  const gone = job?.b === w.b ? left() - w.left : 0, by = jump > 0 ? jump : gone > 1500 ? gone : 0; jump = 0; job = { b: w.b, left: w.left, at: now() }; if (by > 1000) view.marks.leap(by); ticks();
}
function partClock(w) { // то же для детали
  if (!w) { part = null; leapt = 0; return; } const gone = part?.p === w.p ? partLeft() - w.left : 0, by = leapt > 0 ? leapt : gone > 1500 ? gone : 0; leapt = 0; part = { p: w.p, left: w.left, at: now() }; if (by > 1000) view.marks.leap(by, 'part'); const i = $('sheet').querySelector('[data-part-bar]'); if (i) i.style.width = w.done * 100 + '%';
}
// Живые цифры: всё с data-left показывает одно и то же время. Разметку не трогаем, меняем только текст
const put = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
function ticks() { if (job) for (const el of document.querySelectorAll('[data-left]')) put(el, span(left())); if (part) for (const el of document.querySelectorAll('[data-part-left]')) put(el, span(partLeft())); if (trek) for (const el of document.querySelectorAll('[data-trek-left]')) put(el, span(trekLeft())); if (tug) for (const el of document.querySelectorAll('[data-haul-left]')) put(el, span(haulLeft())); if (brew) for (const el of document.querySelectorAll('[data-sam-left]')) put(el, span(brewLeft())); }
// Сколько снимет бонус прямо сейчас, или null, если предложить нечего
const cut = (s, w) => w.left >= Bonus.CFG.SITE_MIN && Bonus.offer(s, 'site', w.b) ? span(Math.min(w.left, Bonus.CFG.SITE)) : null;
function toSite() { const w = Town.shelf(db.s).site; if (!w) return; const p = TOWN.PLOTS[w.plot], h = TOWN.build(w.b).h, room = innerHeight - safe().top - safe().bottom; view.fly(p.x, p.y - h * .45, Math.min(1.1, room / (h + 150))); }
// Чего ждёт следующая земля: самовар потеплее или ещё дома
function beyond(s) { const l = isles.next; if (!l) return null; if (Samovar.level(s) < l.heat) return { heat: l.heat }; return { homes: Math.max(1, l.open - Town.built(s)) }; }
function toHouse(x) { const p = TOWN.PLOTS[x.plot]; view.fly(p.x, p.y - TOWN.build(x.b).h * .5, Math.max(Math.min(view.cam.z, 1.1), .7), .7); }
// Свободные участки на островах, которые игрок уже видит открытыми
const onMap = id => !isles || isles.open.includes(TOWN.PLOTS[id].land), spare = () => Town.free(db.s).filter(p => onMap(p.id));
// Открыть готовый дом: праздник и подарок. Земля ждёт своей очереди в unveil(). Второй раз Town.open вернёт null
function unwrap(id) {
  const r = db.change(s => { Till.tick(s, now(), passed()); /* новый дом начинает сушить с этой минуты */ const r = Town.open(s, id); if (r) World.count(s, 'visits'); if (r && Dawn.on(s)) { Unlock.grow(s, 'till'); Till.tick(s, now(), passed()); } /* первый дом сразу полезен: корзина у двери уже полная */ return r; }); if (!r) return draw(); tie(); hints?.did('city.open'); const gives = Ship.found(db.s) && SHIP.PARTS.find(p => p.house === id && !Ship.has(db.s, p.id)), b = TOWN.build(id), p = TOWN.PLOTS[r.plot]; isleT = performance.now() + 4200; note = null; toHouse(r); view.party(r.plot, id); life.party(r.plot); draw(); if (gives) setTimeout(() => { if (!view.carry && $('play').hidden) view.bring(gives.id, true); }, 1500); // из дома к кораблю летит контур детали: вот зачем он нужен
  tell(`Построили: ${b.name}`, `Внутри ${plural(r.gift, SOCKS)}. ${helps(id) ? 'Что он умеет?' : 'Кто там живёт?'}`, house(b), 8, () => home(id, r.plot)); setTimeout(() => view.shift || told(), 8200);
}
function events(list, away) {
  for (const e of list) {
    if (e.t === 'folk') { const who = e.n === 1 ? 'Новенький пришёл' : `Пришли новенькие: ${e.n}`; tell(e.saved > 1000 ? `${who} на стройку` : who, e.saved > 1000 ? `${e.fit ? `Как раз ${e.n === 1 ? TOWN.WORK.find(w => w.id === e.fit).one : 'те, кого не хватало'}! М` : 'М'}инус ${span(e.saved)}` : 'Теперь тут живут', monURL(World.toMon(db.s.residents.at(-1).k)), 7); }
    if (e.t === 'scout') { note = null; $('live').textContent = 'Отряд вернулся из тумана с находкой'; if (!$('veil').hidden && $('sheet').querySelector('.atlas')) atlas(); }
    if (e.t === 'haul') { const p = Haul.piece(e.id); note = null; $('live').textContent = `Приехал кусок корабля: ${p.name}. Его можно поставить`; if (!$('veil').hidden && $('sheet').querySelector('.tug')) atlas(null, 'wreck'); else home1?.refresh(); }
    if (e.t === 'samovar') hot(e.lv);
    if (e.t === 'radar') reveal();
    if (e.t === 'rare') treats.push(e);
    if (e.t === 'pals' || e.t === 'spat' || e.t === 'peace') gossip.push(e);
    if (e.t === 'part') { const p = SHIP.part(e.p); note = null; $('live').textContent = `Готова деталь: ${p.name}. Её можно поставить на корабль`; paint(); if (!list.some(x => x.t === 'done') && $('veil').hidden && $('play').hidden) home1.near(); else home1.refresh(); }
    if (e.t === 'twins') tell('Двойники на подработке', `Огуречная контора записала ${plural(e.n, ['гостя', 'гостей', 'гостей'])}. Минус ${span(e.saved)}`, house(TOWN.build('jar')), 6);
    if (e.t === 'done') {
      const b = TOWN.build(e.b); note = null; $('live').textContent = `Готово: ${b.name}. ${away ? 'Достроили без тебя. ' : ''}Дом ждёт, когда его откроют`; paint(); toHouse(e); // земля открылась сразу, праздник и подарок ждут нажатия
    }
  }
}
// Полоска под картой: короткая новость, стройка или что делать дальше
// open: что показать по нажатию
function tell(title, text, img, sec = 5, open = null) { note = { title, text, img, open }; noteT = performance.now() + sec * 1000; $('live').textContent = `${title}. ${text}`; slot(); }
// Кого не хватает стройке: черта картинкой и по кружку на место, а когда мест больше пяти, числом. Вслух то же словами
const need = no => `<span class="need"><span class="sr">Нужны ${no.ask}: ${no.have} из ${no.want}</span>${Trait.pic(no.t, no.v)}${no.want > 5 ? `<b aria-hidden="true">${no.have}/${no.want}</b>` : '<i class="got"></i>'.repeat(no.have) + '<i></i>'.repeat(no.want - no.have)}</span>`;
let slotKey = '', foe = false; // foe: Ужасий пришёл и ждёт ополчения
// Жёлтая пуговица со стрелкой (call): у новости есть продолжение. Пока полоска сама говорит про Ужасия, его кнопки сбоку нет
function slot() {
  if (note && performance.now() > noteT) note = null; if (!ready) return; const s = db.s, gold = !Monster.ready(s); /* золотая кнопка одна: когда ополчение в сборе, это щекотка */ let r, q = null;
  if (note) r = { ...note, more: !!note.open, call: !!note.open && (gold || note.open === army) };
  else { q = goal(); while (ticked.length && performance.now() > tickT) { if (ticked[0].on) { ticked.shift(); continue; } ticked[0].on = true; tickT = performance.now() + 1700; } r = ticked.length && !['open', 'fit', 'haul'].includes(q.act.do) ? QuestView.done(ticked[0].id, pics()) : QuestView.row(q, pics()); }
  QuestView.chap(q || goal(), voice?.on); $('army').hidden = !foe || note?.open === army;
  const go = !!r.go && gold, plus = !note && gained > 0 && !r.done ? gained : 0, bar = r.bar ?? null, key = [r.title, r.text, go, r.img.length, bar == null, r.more, r.call, r.done, r.to?.length, plus].join('|');
  if (key !== slotKey) { slotKey = key; $('slot').className = [go && 'go', go && r.big && 'big', r.call ? 'call' : r.more && !go && 'more', r.done && 'done'].filter(Boolean).join(' '); $('slot').innerHTML = `<img src="${r.img}" alt=""><span><b>${r.title}</b>${r.text ? `<small>${r.text}</small>` : ''}${bar == null ? '' : `<span class="run"><span class="bar"><i></i></span><em class="sr" ${r.time || ''}></em></span>`}</span>${r.to ? `<img class="there" src="${r.to}" alt="">` : ''}${plus ? `<em class="plus">+${plus}</em>` : ''}`; ticks(); }
  if (bar != null) $('slot').querySelector('.bar i').style.width = bar * 100 + '%';
}
// ---- проводник: правила quest.js, вид quest-view.js. Одна цель на полоске, глава на ярлычке над ней ----
let voice = null, ticked = [], tickT = 0, gained = 0, gainT = 0, want = null; // ticked: что закрылось само, покажем галочкой. gained: насколько цель продвинула игра. want: куда сейчас ведёт палец
const goal = () => { const q = Quest.look(db.s, now(), passed()); if (db.locked) q.prize = null; return q; };
const pics = () => ({ s: db.s, haul: () => { const q = Haul.look(db.s, now(), passed()); return q?.here[0] || q?.id || 'bunk'; }, house, sofa: SOFA, sock: pic('🧦'), game: id => id === 'pohod' ? GAMES[1].img : (MORE.find(g => g.id === id) || MORE[0]).img, army: () => Army.face(db.s), face: () => Ship.asleep(db.s)[0] ? Pods.face(Ship.asleep(db.s)[0]) : Pods.busy, need: () => { const w = Town.look(db.s, now(), passed()), no = w && isOpen('folk') && Town.lack(db.s, TOWN.build(w.b), Math.min(w.stage, 2))[0]; return no ? need(no) : ''; } });
// Закрыть сделанное, за что не платят, и запомнить, какой счёт игрок видел. Зовёт draw(), пишет, только если есть что
function follow() {
  if (!ready || !entered || db.locked || scene() || !$('play').hidden) return; const probe = Quest.due(db.s); if (probe) for (const id of db.change(Quest.sweep)) if (!['open', 'fit', 'haul'].includes(Quest.row(id).act[0]) && ticked.length < 2) ticked.push({ id });
  const q = goal(), o = Quest.shelf(db.s).told; if (o.id !== q.id || o.n !== q.have) db.change(s => Quest.news(s, q));
}
// Забрать награду: за цель и за главу одним нажатием. Конец главы: праздник у костра, находка следом своим праздником
function claim() {
  const was = db.s.socks, r = db.change(Quest.take); if (!r) return draw(); hints?.did('city.goal'); ticked = []; note = null; QuestView.fly(r.socks, pic('🧦'), calm.matches); if (r.rare) treats.push({ t: 'rare', n: r.rare, why: 'goal' }); draw(); lull = Math.max(lull, performance.now() + (r.end ? 3600 : 1500)); calmT = Math.max(calmT, performance.now() + 3200); $('live').textContent = `Забрали: ${plural(r.socks, SOCKS)}`;
  if (!calm.matches) { const el = $('socks'); el.textContent = Kit.num(was); setTimeout(() => { el.textContent = Kit.num(db.s.socks); $('purse').animate([{ rotate: '0deg' }, { rotate: '5deg' }, { rotate: '-4deg' }, { rotate: '0deg' }], 220); }, 850); }
  if (!r.end) return chime('puff'); const { x, y } = TOWN.FIRE, c = Quest.FIRST.concat(Quest.AGAIN, Quest.PEACE).find(c => c.id === r.end); view.fly(x, y - 70, Math.max(.7, Math.min(view.cam.z, 1)), .7); view.shout(c.cry, x, y - 250); view.confetti(x, y - 130); life.party(null, { x, y }, TALK.hooray); chime('home'); if (c.after === 'growl') growl();
}
// Глава кончилась, и за туманом кто-то есть: камера к самой кромке, рык, трое пугаются
function growl() {
  const ok = () => !scene() && $('play').hidden && $('veil').hidden, x = MONSTER.LAIR.x - 330, y = MONSTER.LAIR.y - 120, k = calm.matches ? 0 : 1.4; lull = performance.now() + 14000;
  setTimeout(() => { if (!ok()) return; town.shut(); note = null; view.fly(x - 20, y + 110, Math.max(.72, view.min), k); setTimeout(() => {
    if (!ok()) return; view.peek = { x, y, t: 0, off: 0 }; view.shout('Р-Р-Р!', x, y - 150); chime('hill'); life.party(null, TOWN.FIRE, TALK.scared); const c = $('map'); c.classList.remove('quake'); void c.offsetWidth; c.classList.add('quake');
    setTimeout(() => { const shut = () => { if (view.peek) view.peek.off ||= .01; }; if (!ok()) return shut(); talk(LINES.city.growl).then(shut); }, 2400);
  }, k * 1000 + 300); }, 3200);
}
// Палец на нужном месте: key из teach.js, at: где оно. Второе нажатие на полоску делает это само
function lead(key, at, then) { if (want && want.key === key && performance.now() < want.until) { const f = want.then; want = null; return f(); } want = { key, at, then, until: performance.now() + 9000 }; if (hints) hints.guide.force = key; }
addEventListener('pointerdown', () => { if (want) want.off = true; }, true);
// Отвести туда, где это делают. a: действие из quest.js или шаг из next.js, слова у них одни
function act(a) {
  const d = a?.do; if (d === 'open') return unwrap(a.b); if (d === 'fit') return fit(a.p); if (d === 'fly') return fly(); if (d === 'haul') return putUp(); if (d === 'tow') return atlas(null, 'wreck'); if (d === 'mend') hints?.did('city.part'); if (['mend', 'up', 'part', 'savePart'].includes(d)) return home1.go(); if (d === 'army') return army(); if (['samovar', 'heat'].includes(d)) { hints?.did('city.sam'); return samCard(); } if (d === 'mob' || a?.pic?.startsWith('mob:')) { const id = a.id || a.pic.slice(4); findMob(id); return mobCard(id); } if (d === 'slick' || a?.pic?.startsWith('slick:')) { findSlick(); return slickCard(); } if (d === 'gifts') return $('daily').onclick();
  if (d === 'build') { hints?.did('city.plot'); const p = close(); return p && shop(p.id, false, a.b); } if (d === 'meal') return $('meal').click();
  if (d === 'till') { const h = Town.shelf(db.s).built.find(x => !x.wait); if (h) toHouse(h); return lead('city.till', () => TillView.spots(view)[0], gather); }
  if (d === 'stars') return sky(); if (d === 'post') return parcel(); if (d === 'ears') return swapping(); if (d === 'seat') return army();
  if (d === 'scout') return a.st === 'back' ? bring() : atlas(); if (d === 'trek') return atlas();
  if (d === 'go' && a.to === 'pohod') { atlas(); const at = () => $('sheet').querySelector('.trip'); return at() && lead('city.pohod', at, () => at()?.click()); }
  if (d === 'seam') return secret(a.id); if (d === 'dawn') return morning(a.k); if (d === 'rubble') return rubble(a.id); if (d === 'log') return page(Log.unread(db.s));
  if (d === 'go') { const g = MORE.find(g => g.id === a.to); if (g) return void (location.href = g.href); return $('games').querySelector('[data-door=divan]')?.click(); }
  if (Town.shelf(db.s).site) return site(); if (a?.pic?.startsWith('part')) return home1.go(); const p = d === 'save' && close(); if (p) shop(p.id, false, a.b || a.pic?.split(':')[1]);
}
$('slot').onclick = () => { if (!ready) return; if (note?.open) { const f = note.open; note = null; slot(); f(); return; } note = null; ticked = []; const q = goal(); if (q.prize && !['open', 'fit', 'haul'].includes(q.act.do)) return claim(); act(q.meanwhile || q.act); };
// Герой даёт цель: один раз, когда вокруг тихо
function speak() { const q = goal(); if (db.locked || q.prize || ticked.length || ['open', 'fit', 'haul'].includes(q.act.do) || !db.change(s => Quest.say(s, q.id))) return false; if (!voice.say(q.id)) return false; walls(); /* облачка жителей обходят реплику героя */ lull = Math.max(lull, performance.now() + 3500); slot(); return true; }
const close = () => Fog.spot(spare()); // место для следующего дома
// Следующий дом: самый дешёвый из открытых
const nextHouse = Next.house;

let aboard = 0; const saved1 = s => s.residents.filter(r => !isHero(r.k)).length - aboard; // трое героев спаслись сами. aboard: кто ещё летит домой на диване
const site = () => { hints?.did('city.site'); note = null; toSite(); slot(); works(); };

let doorKey = '';
function draw() {
  const s = db.s, n = saved1(s); for (const [id, el] of SPOTS) $(el).hidden = !isOpen(id); $('socks').textContent = Kit.num(s.socks); $('purse').title = plural(s.socks, SOCKS); $('purse').setAttribute('aria-label', `Кошелёк: ${plural(s.socks, SOCKS)}. Открыть`); $('folk').innerHTML = `<small>Спасено</small><b>${n}</b>`; $('folk').setAttribute('aria-label', `Спасено: ${n}. Открыть список`);
  $('heroes').innerHTML = World.HEROES.map(h => { const l = World.level(s, h.id); return `<button type="button" data-hero="${h.id}" aria-label="${h.name}, уровень ${l}. Показать на карте"><img src="${monURL(h.m)}" alt=""><b>${l}</b></button>`; }).join('');
  const back1 = Scout.look(s, now(), passed()).st === 'back', doors = (isOpen('divan') ? door(GAMES[0], s) : '') + (isOpen('scout') ? `<button id="atlas" class="door${back1 ? ' wait' : ''}" data-door="scout" type="button" aria-label="Карта разведки${back1 ? '. Отряд вернулся' : ''}"><img src="${ScoutView.icon()}" alt=""><span><b>Карта</b></span><i class="dot" aria-hidden="true">!</i></button>` : '') + ''; if (doors !== doorKey) { doorKey = doors; for (const e of $('games').querySelectorAll('.door')) e.remove(); $('games').insertAdjacentHTML('beforeend', doors); } // зубы: подарки, диван и карта. Игр внизу нет: вечером они у костра, evening()
  $('warn').hidden = db.saved; full = !db.saved; if (full) $('warn').textContent = db.locked ? 'Сохранение из более новой версии игры. Здесь оно не изменится' : 'Браузер не разрешает сохранять. Прогресс пропадёт, когда закроешь страницу';
  const on = Daily.active(s) && Daily.shelf(s).set.length > 0, wait = on ? Daily.waiting(s) : 0; $('daily').hidden = !on; $('daily').className = wait ? 'wait' : ''; $('daily').querySelector('b').textContent = wait || ''; $('daily').setAttribute('aria-label', `Записки на холодильнике, выполнено ${on ? Daily.tasks(s).filter(t => t.done).length : 0} из 3${wait ? `. Можно забрать: ${wait}` : ''}`); $('face').classList.toggle('mum', !on && !doors); // ни одного зуба: рот закрыт
  const sp = Ship.space(s), rr = $('rare'), later = treats.reduce((n, e) => n + e.n, late), seen = sp.rare - later; rr.hidden = !sp.found || !sp.shown && later > 0; /* находку сначала празднуем, потом считаем */ rr.querySelector('b').textContent = seen; rr.setAttribute('aria-label', `${cap(Rare.count(seen))}. Зачем они`);
  const bb = $('bumps'); bb.hidden = !sp.bumps; bb.querySelector('b').textContent = sp.bumps; bb.setAttribute('aria-label', `${cap(Depart.plural(sp.bumps, SHIP.NAME.bumps))}. Карта островов`);
  const m = Monster.shelf(s), here = m.st === 'here' && m.shown, go = here && Monster.ready(s); foe = here; if (here) { $('army').className = go ? 'go' : ''; if (!$('army').firstElementChild.src) $('army').firstElementChild.src = Army.face(s); $('army').querySelector('b').textContent = go ? 'На щекотку!' : `${m.band.length}/${m.need}`; $('army').style.setProperty('--p', m.band.length / m.need * 100 + '%'); $('army').setAttribute('aria-label', go ? 'Ополчение в сборе. Начать щекотку' : `Ополчение против Ужасия: ${m.band.length} из ${m.need}. Где набирать`); }
  follow(); paint(); slot(); meal.draw();
}
function meetFolk(a) { talkTo(a); db.change(s => World.count(s, 'pokes')); told(); }
function talkTo(a) {
  view.poked = a; const t = hear(() => life.poke(a), a), h = World.HEROES.find(h => h.id === a.hero), q = h && World.heroLevel(db.s.heroes[h.id]); tell(h ? `${h.name}, уровень ${q.l}` : look(a.k)[0], doing(a) || skills(a.k), monURL(h ? h.m : World.toMon(a.k)), 10, () => person(a.k)); if (t) town.brief({ who: a.hero || a.k, text: t, face: 'warm' });
}
// Герой из шапки или из списка жителей: камера летит к нему
const toHero = e => { const b = e.target.closest('[data-hero]'), a = b && life.list.find(a => a.hero === b.dataset.hero); if (!a || !ready) return; if (!$('veil').hidden) shut(); if (HaulView.took(view, a.k)) { view.fly(HaulView.at(view) + 60, HaulView.LANE.y - 70, Math.max(view.cam.z, .9), .6); return tell(TOWN_NAMES[a.hero], 'Тащит корабль. Говорит, что главный', b.querySelector('img').src, 5); } view.fly(a.x, a.y - 40, Math.max(view.cam.z, .9), .6); if (a.st === 'in') tell(TOWN_NAMES[a.hero], 'Сейчас в доме, скоро выйдет', b.querySelector('img').src, 5); else meetFolk(a); };
$('heroes').onclick = toHero; $('sheet').addEventListener('click', toHero);
// Чем занят прямо сейчас и что умеет вообще
const doing = a => (a.st === 'work' || a.st === 'yard') && a.job ? `Сейчас ${Folk.jobOf(a.job).one}` : a.fresh > 0 ? 'Только приехал. Чемодан ещё тёплый' : '';
const skills = k => 'Умеет: ' + TOWN.CFG.STAGES.flatMap((_, i) => TOWN.workOf(k, i)).slice(0, 2).map(w => w.one).join(', ') + ' и ещё кое-что';
let noseIcon = ''; const nosePic = () => { if (!noseIcon) { const c = document.createElement('canvas'); c.width = c.height = 128; Space.wreck(c.getContext('2d'), 64, 92, .7, .5); noseIcon = c.toDataURL(); } return noseIcon; };
// Забрать носки со всех домов разом. Уже записано, дальше только показ
function gather() {
  const list = advance(), was = db.s.socks, r = db.change(s => Till.take(s, now(), passed())); hints?.did('city.till'); events(list); if (!r) return draw(); note = null; const got = r.list.map(x => ({ ...x })); draw(); const el = $('socks'); el.textContent = Kit.num(was); chime('puff');
  TillView.fly(view, got, $('purse'), (k, end) => { el.textContent = Kit.num(end ? db.s.socks : was + Math.round(r.socks * k)); if (!calm.matches) $('purse').animate([{ rotate: '0deg' }, { rotate: '5deg' }, { rotate: '-4deg' }, { rotate: '0deg' }], 220); });
  if (Dawn.step(db.s) === 'couch') { lull = Math.max(lull, performance.now() + 2600); setTimeout(() => { if (!scene() && $('veil').hidden && $('play').hidden && Dawn.step(db.s) === 'couch') view.fly(TOWN.HEARTH.sofa.x - 70, TOWN.HEARTH.sofa.y - 50, view.cam.z, calm.matches ? 0 : .9); }, 1400); } // корзина пуста, а рядом заворчала куча: её надо увидеть
  if (r.more) MobView.bring(r.more, $('purse')); if (r.ate) { mobs.feed('moth'); chime('eat'); } tell(`+${plural(r.socks, SOCKS)}`, r.ate ? `Моль отъела ${r.ate}` : r.more ? `Моль принесла ещё ${r.more}` : pickOne(DAILY.WHY), r.ate ? MobArt.img('moth', 'eat') : r.more ? MobArt.img('moth', 'kind') : pic('🧦'), 6, r.ate && Monster.around(db.s).some(m => m.id === 'moth') ? () => mobCard('moth') : null);
}
// Чем заняться, пока каша варится. В городе дело есть всегда
function todo() {
  const s = db.s, q = Next.step(s), t = { open: 'Открыть дом', fit: 'Поставить деталь', haul: 'Поставить кусок', up: 'Разбудить', mend: 'Чинить корабль', build: 'Строить дом', fly: 'К кораблю', stars: 'Собрать полоски' }[q.do], tap = f => () => { note = null; f(); }; if (Till.look(s, now(), passed())?.sum) return { text: 'Собрать носки', go: tap(gather) };
  if (t) return { text: t, go: tap(() => act(q)) }; if (Town.shelf(s).site) return { text: 'Как там стройка?', go: tap(site) }; return { text: 'Кого погладить?', go: tap(() => { const a = pickOne(life.list.filter(a => a.st !== 'in')); if (a) { view.fly(a.x, a.y - 40, Math.max(view.cam.z, .9), .6); meetFolk(a); } }) };
}
const ON = {
  till: () => gather(),
  seam: id => secret(id), crew: id => { const k = id === 'darner' && Seam.turned(db.s) ? 'up' : id, l = Seam.IDLE[k], [who, face, text] = l[pokes++ % l.length]; chime('puff'); town.brief({ who, face, text, up: k === 'up' }); }, spot: id => pick(id), post: () => parcel(), rope: r => { const p = PALS.pair(r.id), [a, b] = [p.a, p.b].map(x => TOWN.build(x)); PalsView.play(view, r); town.brief(view.skit.say.map((text, i) => ({ who: 'house:' + [p.a, p.b][i], text }))); tell(r.row ? 'Дома ссорятся' : 'Дома дружат', r.row ? `Помирятся через ${span(Pals.sulk(db.s, r.id, now(), passed()))}` : `${a.name} и ${b.name}`, house(r.row ? b : a), 6, () => home(p.a, r.a)); },
  ship: () => home1.go(), nose: () => { chime('puff'); town.brief({ who: 'valenok', text: pickOne(SHIP.SAY.nose) }); }, samovar: () => { hints?.did('city.sam'); samCard(); }, junk: i => morning('junk', i), socks: i => morning('socks', i), couch: () => morning('couch'), radar: () => Dawn.on(db.s) ? morning('radar') : beacons(), sofa: () => Dawn.on(db.s) ? morning() : $('games').querySelector('[data-door=divan]')?.click(), lights: () => $('games').querySelector('[data-door=divan]')?.click(), folk: meetFolk, beast: pokeBeast, mob: m => { hints?.did('city.mob'); mobs.poke(m.id); chime(m.id); mobCard(m.id); }, slick: () => { hints?.did('city.bush'); slick.poke(); chime('slick'); slickCard(); }, camp: () => army(), site2: w => tell('Вторая бригада', `${TOWN.build(w.b).name}: готово на ${Math.round(w.p * 100)}%`, house(TOWN.build(w.b)), 6), plot: id => { hints?.did('city.plot'); shop(id); }, site, fit: q => q.away ? home1.near() : fit(q.b.p), haul: q => q?.away ? toPile() : putUp(), tow: () => isOpen('scout') ? atlas(null, 'wreck') : null, partLeft, haulLeft, timer: q => q.away ? toSite() : site(), cut: hurry, ready: q => q.away ? toHouse(q.b) : unwrap(q.b.b), left, keep, nooks: () => nooks, clear: () => $('veil').hidden && $('play').hidden && !Splash.on && !Battle.on && !scene() && !RareShow.on && !document.querySelector('dialog[open]'), empty: () => { if (note) { note = null; slot(); } },
  house: h => { if (h.wait) return unwrap(h.b); db.change(s => World.count(s, 'visits')); home(h.b, h.plot); told(); }, fridge: () => Log.list(db.s).length ? page(Log.unread(db.s) || Log.list(db.s).at(-1).id) : fridge(), rubble: id => rubble(id), eve: () => evening(),
  land: () => { IslesView.nudge(view); chime('puff'); const q = beyond(db.s); if (q) tell('Кто там, в тумане?', q.heat ? `Согрей самовар до ${q.heat}` : `Построй ещё ${plural(q.homes, HOUSES)}`, q.heat ? svgURL(SAMOVAR) : house(TOWN.build('box')), 6, q.heat ? () => act({ do: 'samovar' }) : null); },
  // Туман чихает или несёт чушь. Ни имени, ни условия от него не добиться
  cloud: l => { IslesView.nudge(view); chime('puff'); const k = pokes++ % 3; if (k === 1) setTimeout(() => IslesView.sneeze(view, l), 420); if (k) { const t = k === 1 ? TALK.cloud[0] : TALK.cloud[1 + Math.floor(pokes / 3) % (TALK.cloud.length - 1)]; town.brief({ who: 'cloud', text: t }); } else $('live').textContent = 'Туман поёжился'; },
};
let pokes = 0;
$('zoom').onclick = e => { const z = e.target.closest('[data-z]'); if (z && ready) view.zoom(+z.dataset.z); };

// ---- Ужасий: приход, сбор, щекотка и жизнь после. Правила в monster.js ----
const calm = matchMedia('(prefers-reduced-motion:reduce)'), quiet = () => ready && !note && !meal.on && !fitting && !Splash.on && !voice?.on && !Battle.on && !scene() && !RareShow.on && !view.carry && !view.shift && !document.hidden && $('play').hidden && $('veil').hidden;
// Редкие находки за неделю подарков, дружбу и походы: правила выдают сами, здесь только записать и запомнить, что сказать
const finds = () => events(db.change(s => Ship.tick(s, now(), 0)));
let late = 0; // найдено, но ещё не показано: счётчик вырастет, когда вещь к нему прилетит
// Праздник: город замирает, вещь разматывается в лучах. Откуда она, показывает картинка сверху
const FROM = { goal: () => monURL(World.HEROES.find(h => h.id === 'glaz').m), fly: () => Depart.ship(), friend: () => Army.face(db.s), week: () => Fridge.img('fridge'), trip: () => monURL(World.HEROES.find(h => h.id === 'valenok').m), part: e => PartsArt.icon(e.p) };
function found() {
  const e = treats.shift(); if (!e) return false; const first = !db.s.space.shown; if (first) db.change(s => { Ship.space(s).shown = true; }); note = null; view.stop(); lock(true); late = e.n; if (!Monster.shelf(db.s).mute) Wake.Sound.play('find');
  RareShow.play({ n: e.n, from: FROM[e.why]?.(e), first, calm: calm.matches, folk: [...World.HEROES.map(h => World.toKey(h.m)), ...db.s.residents.map(r => r.k).filter(k => !World.HEROES.some(h => World.toKey(h.m) === k)).slice(-4)].sort((a, b) => a[2] - b[2] || (a < b ? -1 : 1)), to: () => $('rare'), done: () => { late = 0; lock(!$('play').hidden); if ($('play').hidden) view.start(); draw(); const r = $('rare'); r.classList.remove('pop'); void r.offsetWidth; r.classList.add('pop'); $('slot').focus({ preventScroll: true }); e.then?.(); } }); return true;
}
// ---- корабль: чиним, ставим, пробуем завести ----
let calmT = 0; /* до этого мига находку не показываем: пусть сначала станет видно, сколько времени сняли шишки */ const bonk = w => { const k = Town.shelf(db.s).swift || 1; return w && k > 1 ? w.left * (k - 1) : 0; }; // сколько сняли шишки: взлетает над полоской новой стройки
function mend(id) { const was = advance(), ok = db.change(s => Ship.start(s, id, now())); mark = performance.now(); if (ok) { leapt += bonk(Ship.look(db.s, now(), passed())); if (leapt) calmT = performance.now() + 4200; hints?.did('city.part'); hints?.did('city.mend'); shut(); note = null; home1.near(); $('live').textContent = `Делаем: ${SHIP.part(id).name}`; } events(was); draw(); home1.refresh(); }
// Деталь прилетает из своего дома, корабль подпрыгивает и выравнивается. Внутри каждой детали находка
function fit(id) {
  const r = db.change(s => Ship.open(s, id)); if (!r) { draw(); return; } hints?.did('city.fit'); if (!$('veil').hidden) shut(); note = null; home1.near(.7); view.carry = null; late = r.rare; const { x, y } = TOWN.WRECK;
  view.bring(id, false, () => { const p = SHIP.part(id), last = !r.left; CrashArt.thud(); paint(); home1.sound('fit'); view.confetti(...CrashArt.spot(PartsArt.AT[id].x, PartsArt.AT[id].y)); view.shout(last ? 'ЦЕЛЫЙ!' : 'ПРИКРУТИЛИ!', x, y - 250); life.party(null, { x, y }, last ? SHIP.SAY.ready : SHIP.SAY.part); tell(p.name, p.what, PartsArt.icon(id), 6, () => home1.go());
    late = 0; treats.push({ n: r.rare, why: 'part', p: id, then: last ? () => { home1.near(); tell('Корабль целый!', 'Гудит и просится вверх', PartsArt.icon('button'), 8, fly); } : null }); setTimeout(() => { if (note) noteT = Math.min(noteT, performance.now()); }, 3000); }); draw();
}
// Поставить всё, что приехало: куски прыгают из кучки на свои места. Записано сразу, дальше только показ
const toPile = (sec = .55) => { const k = view.on.keep(), room = innerHeight - k.top - k.floor, z = Math.min(1, Math.max(view.min, Math.min(innerWidth / 640, room / 430))); view.fly(560, 1408 + ((k.floor - k.bottom) / 2 - (k.top - view.safe().top) / 2) / z, z, sec); };
function putUp() {
  const was = advance(), r = db.change(s => Haul.take(s)); events(was.filter(e => e.t !== 'haul')); if (!r) return draw(); hints?.did('city.haul'); if (!$('veil').hidden) shut(); note = null; view.carry = null; toPile(); lull = Math.max(lull, performance.now() + 5200 + r.ids.length * 400); const { x, y } = TOWN.WRECK;
  HaulView.put(view, r.ids, () => { CrashArt.thud(.8); home1.sound('fit'); }, () => { view.confetti(x, y - 110); view.shout(r.whole ? 'СОБРАЛИ!' : 'ВСТАЛО!', view.cam.x, y - 250); life.party(null, { x, y }, TALK.haul); paint(); slot(); }); $('live').textContent = r.whole ? 'Корабль собран. Теперь его можно чинить' : `Поставили: ${r.ids.map(id => Haul.piece(id).name).join(', ')}`; draw();
}
$('sheet').addEventListener('click', e => { if (e.target.closest('.atlas [data-put]')) putUp(); });
function spark() { const r = db.change(s => Ship.spark(s, now(), passed())); if (!r) return false; mark = performance.now(); leapt += r.saved; const list = advance(); $('live').textContent = `Учёных осенило. Деталь ближе на ${span(r.saved)}`; draw(); events(list); if (list.some(e => e.t === 'part')) shut(); return true; }
// Отлёт делает шаг 7.11: он заменит эту функцию. Пока корабль честно подпрыгивает и садится, ничего не меняется
// ---- отлёт: экран с двумя кучами, кнопку надо подержать. Запись одна и сразу целиком, сцена идёт по ней. Закрыл игру в любом кадре: мы уже на новом острове ----
let away = null, home2 = 0; /* away: смотрим на колонию. home2: остров, под который сброшено состояние страницы */ const scene = () => Start.on || Crash.on || !!away || WonderView.on || LightsView.on || SeamView.on;
function fly() {
  if (Seam.due(db.s) === 'turn' && Ship.ready(db.s)) return secret('turn'); // сначала мир на место, потом домой
  advance(); draw(); const s = db.s; if (!Ship.ready(s) || db.locked) return; db.change(s => Till.take(s, now(), passed())); /* корзины с собой не возьмём, а носки из них да */ draw(); home1.near(); const was = Ship.space(s).n; show(Depart.sheet(s), $('slot')); $('sheet').classList.add('fly');
  Depart.hold($('sheet'), { calm: calm.matches, hum() { home1.sound('hum'); return null; }, done: () => launch(was, $('sheet').querySelector('[data-isle][aria-checked=true]')?.dataset.isle) }); $('sheet').querySelector('[data-stay]').onclick = shut;
}
$('sheet').addEventListener('click', e => { const b = e.target.closest('[data-isle]'); if (b) for (const x of $('sheet').querySelectorAll('[data-isle]')) x.setAttribute('aria-checked', x === b); if (b) for (const p of $('sheet').querySelectorAll('[data-law]')) p.hidden = p.dataset.law !== b.dataset.isle; });
function launch(n, door) {
  if (!Tales.seen(db.s, 'fly') && Ship.ready(db.s) && Ship.space(db.s).n === n && !told1.includes('fly ')) { told1 += 'fly '; if (tale('fly', { after() { lock(false); view.start(); launch(n, door); } })) return; } // сначала прощаются, потом всё пишется разом
  const live = passed(), was = Ship.space(db.s).bumps, r = db.change(s => Ship.depart(s, now(), n, live, door)); mark = saved = performance.now(); $('veil').hidden = true;
  if (!r) { draw(); return Ship.space(db.s).n !== n || Ship.ended(db.s) ? back() : tell('Ещё не всё готово', 'Загляни к кораблю', PartsArt.icon('button'), 6, () => home1.go()); } // соседняя вкладка успела раньше
  draw(); r.space ? finale(false) : reel(r.colony, was, was + r.bumps, false);
}
// colony: запись колонии, null: только посадка. again: пересмотр, в сохранение не пишет ничего
function reel(colony, was, now1, again) {
  if (Crash.on || Battle.on || !ready) return; if (away) leaveColony(true); $('veil').hidden = true; note = null; paint(); hints?.touch(); film(false); lock(true); CrashArt.load().then(() => {
    if (!$('play').hidden || document.querySelector('#crash')) return lock(!$('play').hidden); const o = Ship.space(db.s), i = colony ? o.worlds.findIndex(w => w.n === colony.n) : o.worlds.length - 1, greetBumps = sec => tell('Это мы уже умеем!', `Шишка на лбу. Строим в ${Depart.speed(Ship.boost(o.bumps))} раза быстрее`, Depart.knob(), sec, () => sky()); if (!again) greetBumps(60); /* полоска сразу своего роста: по ней камера посадки считает середину */ Sail.play({ view, colony, was, now: now1, trip: i, trips: i + 1, rows: [Ship.island(o.n).toUpperCase()], home: Town.built(db.s) > 0, calm: calm.matches, mute: Monster.shelf(db.s).mute === true, onMute: v => db.change(s => { Monster.shelf(s).mute = v; }), short: again, done: () => {
      lock(false); if (again) { view.start(); draw(); return sky(); } db.change(Ship.welcomed); back(); view.start(); life.talkT = 9; if (colony) treats.push({ n: SHIP.RARE.FLY, why: 'fly' }); draw(); note = null; greetBumps(7); /* чудо, с которым проснулись, открывает wonder() */ $('slot').focus({ preventScroll: true });
    } }); Splash.close();
  });
}
// Последний старт: космос, титры и дорога домой. Записано раньше, сцена только показывает. Закрыли посреди: при следующем входе начнётся сначала. again: пересмотр
function finale(again) {
  if (Crash.on || Battle.on || !ready) return; if (away) leaveColony(true); $('veil').hidden = true; note = null; paint(); hints?.touch(); film(false); lock(true); CrashArt.load().then(() => {
    if (!$('play').hidden || document.querySelector('#crash')) return lock(!$('play').hidden); const s = db.s, o = Ship.space(s), t = s.total || {}, sum = { folk: s.residents.length, isles: [...o.worlds.slice(-9).map(w => w.name), Ship.island(o.n)], builds: t.builds || 0, woken: t.woken || 0, bumps: o.bumps, pokes: t.pokes || 0, slick: Slick.shelf(s)?.st === 'friend', pals: [...(Seam.friends(s) ? ['darner'] : []), ...Seam.crews(s).map(id => id === 'clock' ? 'tin' : id)] };
    Sail.finale({ view, colony: { ...Ship.snap(s, now()), plain: airy(s), crew: Seam.crews(s), pal: Seam.friends(s) }, was: o.bumps, now: o.bumps, trip: 9, trips: 3, sum, rows: [LINES.credits.home], home: true, calm: calm.matches, mute: Monster.shelf(s).mute === true, onMute: v => db.change(s => { Monster.shelf(s).mute = v; }), short: again, done: () => {
      lock(false); if (again) { view.start(); draw(); return films(); } db.change(Ship.seen); back(); view.start(); life.talkT = 9; treats.push({ n: SHIP.RARE.END, why: 'fly' }); draw(); tell('Долетели! И вернулись в гости', 'Город стоит, где стоял', Depart.ship(), 12); $('slot').focus({ preventScroll: true });
    } }); Splash.close();
  });
}
const unseen = () => { const e = Ship.space(db.s).end; return !!e && !e.seen; }, landing = () => !entered && !db.locked && (unseen() || Ship.space(db.s).hello === Ship.space(db.s).n), arrive = () => { const o = Ship.space(db.s); unseen() ? finale(false) : reel(null, o.bumps, o.bumps, false); };
// Карта островов и гости. Чужой город только показываем: он из space.worlds, менять там нечего
function sky(feats) { const s = db.s; show(Depart.sky(s, view), $('bumps')); $('sheet').classList.add('starry'); Depart.alive($('sheet'), s, view); if (feats === true) $('sheet').querySelector('.doors').scrollIntoView(); }
$('sheet').addEventListener('click', e => { const b = e.target.closest('[data-world]'); if (b) visit(+b.dataset.world); });
$('bumps').onclick = () => { if (ready && !WonderView.on) sky(); };
function visit(i) {
  const o = Ship.space(db.s), c = o.worlds[i]; if (!c || scene()) return; $('veil').hidden = true; note = null; hints?.touch(); const { x, y } = view.cam, z = view.cam.z, q = Sail.guest({ ...c, slick: Slick.lives(db.s, c.n) ? 'stay' : null }, { folk: a => q.life.poke(a), beast: () => q.life.beast.tickle() }); away = { back: [x, y, z], i }; const got = db.change(s => Ship.stripe(s, i)); /* последняя деталь: колония даёт полоску */ CrashArt.stick(true); view.visit(q); document.documentElement.classList.add('away'); skinned(c.n);
  const n = Sail.stay(c).length, el = document.createElement('section'); el.id = 'guest'; el.setAttribute('aria-label', `В гостях: ${c.name}`); el.innerHTML = `<h2>${c.name}</h2><p>${plural(c.built.length, HOUSES)}, ${[plural(n, ['житель', 'жителя', 'жителей']), ...(c.friend ? ['Ужасий'] : []), ...(Array.isArray(c.mobs) ? c.mobs : []).map(id => MONSTER.of(id)?.name).filter(Boolean), ...(Slick.lives(db.s, c.n) ? ['Гладкие'] : [])].join(', ').replace(/, ([^,]+)$/, ' и $1')}</p>${got ? `<p class="strip"><img src="${Depart.sock(Ship.stripes(db.s).length)}" alt=""><b>Держи полоску!</b></p>` : ''}<div><button type="button" data-reel>Как улетали</button><button type="button" class="go" data-home>Домой</button></div>`; document.body.append(el);
  if (got) { chime('home'); setTimeout(() => { if (away) { view.confetti(TOWN.FIRE.x, TOWN.FIRE.y - 160); q.life.party(null, TOWN.FIRE, TALK.hooray); } }, 300); $('live').textContent = `Колония дала полоску: ${Ship.stripes(db.s).length} из ${SHIP.STRIPES}`; draw(); }
  const s = view.safe(); view.cam.z = Math.max(view.min, Math.min(.6, innerWidth / 1100)); view.cam.x = TOWN.FIRE.x; view.cam.y = TOWN.FIRE.y - 60 + (el.offsetHeight - s.top) / 2 / view.cam.z; view.hold(); view.user = true; view.start();
  el.querySelector('[data-home]').onclick = () => { leaveColony(); sky(); }; el.querySelector('[data-reel]').onclick = () => { const was = o.worlds.slice(0, i).reduce((n, w) => n + (w.bumps || 0), 0); reel(c, was, was + (c.bumps || 0), true); }; el.querySelector('[data-home]').focus({ preventScroll: true });
}
function leaveColony(quick) { if (!away) return; const [x, y, z] = away.back; away = null; $('guest')?.remove(); document.documentElement.classList.remove('away'); view.visit(null); view.cam.x = x; view.cam.y = y; view.cam.z = z; view.hold(); skinned(Ship.space(db.s).n); if (!quick) draw(); }
addEventListener('keydown', e => { if (e.key === 'Escape' && away && $('veil').hidden) { leaveColony(); sky(); } });
const skinned = n => { const q = Planet.look(n); CrashArt.wear(q); document.documentElement.style.setProperty('--land', q.fog); };
// Остров сменился, в этой вкладке или в соседней: забыть всё, что страница помнила о старом
function moved(n) { if (home2 && home2 !== n) { treats.length = 0; ticked = []; gained = 0; want = null; isles = view.shift = null; note = job = part = null; picked = trek = tug = null; unplace(); gossip.length = 0; known = slotKey = ''; fresh = jump = leapt = late = 0; home1?.stop(); life.home = null; for (const a of life.list) { a.say = null; a.fresh = 0; } view.poked = view.cheer = view.carry = null; view.bits = []; CrashArt.pose(Ship.shelf(db.s).parts.length, true); } if (home2 !== n) skinned(n); home2 = n; }
// Бирка с находками: что это и на что их тратят
$('rare').onclick = () => { if (!ready) return; const s = db.s, n = Ship.space(s).rare, R = SHIP.RARE, row = (img, t, c) => `<li><img src="${img}" alt=""><span>${t}</span><i class="pay"><img src="${svgURL(Rare.svg)}" alt="">${c}</i></li>`; show(`${head(cap(Rare.count(n)))}<div class="who1"><img src="${svgURL(Rare.svg)}" alt=""><p>${Rare.what}</p></div>${!Ship.bunk(s) ? '' : `<ul class="spend">${row(Pods.cot, 'Раскладушка: ещё одна кровать', R.COT)}${isOpen('scout') ? row(ScoutView.icon(), 'Отряд в туман: что-нибудь найдёт', SCOUT.CFG.PRICE) : ''}${row(YardArt.icon('sci'), `Озарение: деталь ближе на ${span(R.SPARK_MS)}`, R.SPARK)}</ul><div class="acts1"><button type="button" data-ship>К кораблю</button></div>`}`, $('rare')); };

const pickOne = a => a[Math.floor(Math.random() * a.length)];
const army = () => { hints?.did('city.army'); const s = db.s, fr = Monster.friend(s); if (Monster.here(s) && !Monster.known(s)) return show(Army.greet(s), $('army').hidden ? $('slot') : $('army')); show(head(fr ? MONSTER.NAME.who : 'Ополчение') + (fr ? Army.friend(s) : Army.muster(s)), $('army').hidden ? $('slot') : $('army')); };
$('army').onclick = army;
function pokeBeast() { const t = hear(() => beast.tickle(), beast); if (t) town.brief({ who: 'beast', text: t, mood: Monster.friend(db.s) ? 'smile' : 'evil' }); view.poked = beast; const s = db.change(s => { World.count(s, 'pokes'); return s; }), fr = Monster.friend(s); tell(fr ? 'Ужасий хохочет' : 'Ужасий, очень злой', fr ? 'Пузо сдалось первым' : `Одним пальцем не взять. Нужно ополчение`, Army.face(s), 6, army); }
const findBeast = (up = 1) => view.fly(beast.x, beast.y - 200 * beast.k * up, Math.min(1, innerWidth / 460, (innerHeight - safe().top - safe().bottom) / (560 * beast.k)), 1.2);
const SPOTS = [['purse', 'purse'], ['folk', 'folk'], ['heroes', 'heroes'], ['energy', 'meal'], ['help', 'again'], ['zoom', 'zoom']]; let grown = 0; // где на экране живёт то, что открывается. Нижние плитки рисует draw()
// Очередь новых вещей: по одной, когда всё тихо. Вещь вырастает на своём месте, дальше палец (teach.js) и сам игрок
function sprout() {
  const id = db.locked ? null : Unlock.next(db.s, { tired: performance.now() - grown > 18e4 }); if (!id) return false;
  note = null; db.change(s => { Unlock.grow(s, id); Till.tick(s, now(), passed()); Energy.tick(s, now(), passed()); if (id === 'monster') Monster.arrive(s, now()); }); if (id === 'daily') { today(); db.change(s => { Daily.shelf(s).told = Daily.tasks(s).filter(t => t.done).length; }); } /* сделанное сегодня уже засчитано, но сначала пусть нажмут на саму плитку */ grown = performance.now(); lull = grown + 4500; hints?.touch(); draw();
  if (id === 'till') { const x = Town.shelf(db.s).built.find(x => !x.wait); if (x) toHouse(x); tell('Дома сушат носки', 'Даже ночью', pic('🧦'), 6, gather); chime('puff'); return true; }
  if (id === 'fridge') { db.change(s => { Log.shelf(s); Log.tick(s); }); return foundFridge(); } if (id === 'fire') { view.fly(TOWN.FIRE.x, TOWN.FIRE.y - 60, Math.max(.8, view.min), 1); town.brief({ who: 'kisel', text: 'Вечер. У костра можно и поиграть.', face: 'warm' }); return true; } if (id === 'chemodan') return true;
  const spot = SPOTS.find(x => x[0] === id)?.[1], el = spot ? $(spot) : id === 'daily' ? $('daily') : $('games').querySelector(`[data-door="${id === 'pohod' ? 'scout' : id}"]`); if (!el) return true;
  el.classList.add('born'); setTimeout(() => el.classList.remove('born'), 1300); if (el.offsetWidth) chime('puff'); return true;
}
// Остров открылся: праздник дома кончился, вокруг тихо, и всё сдвигается на ступень одним действием. Закрыли игру раньше: в следующий раз он просто открыт
function unveil() {
  const q = Isles.look(Town.shelf(db.s)), id = Isles.opened(isles, q); if (!id || view.shift || performance.now() < isleT || fitting || voice?.on || meal.on || view.cheer || view.carry || view.trip || !ON.clear()) return false;
  const l = TOWN.LANDS.find(l => l.id === id), site = !!Town.shelf(db.s).site; lull = Math.max(lull, performance.now() + (site ? 3000 : 7500)); calmT = Math.max(calmT, lull); hints?.touch();
  IslesView.open(view, { id, from: isles, to: q, cam: true, swap: () => { isles = Isles.look(Town.shelf(db.s)); paint(); chime('puff'); tell(`Новая земля: ${l.name}`, 'Тут теперь можно строить', house(TOWN.build('box')), 6); }, done: () => paint() }); return true;
}
let lull = 0, sought = false, slept = false; // lull: до этого мига других новостей не начинаем, пусть сначала разглядят корабль
// ---- разведка: карта в тумане. Правила scout.js, вид scout-view.js ----
// r: что только что принесли, kind: о каком месте рассказать, text: слова облака
function atlas(r, kind, text) {
  if (!ready || !isOpen('scout') || scene()) return; if (Unlock.pending(db.s) === 'scout') db.change(s => Unlock.use(s, 'scout')); hints?.did('city.scout'); note = null; const s = db.s, q = Scout.look(s, now(), passed()), g = goal(), m = q.st === 'away' && (g.act.do === 'trek' ? g.meanwhile : g.meanwhile || (['site', 'part', 'save', 'soon', 'tow'].includes(g.act.do) ? null : g.act)), c = pics(), tow = HaulView.look(s, now(), passed());
  trek = q.st === 'away' ? { left: q.left, at: now() } : null; tug = tow?.id ? { left: tow.left, at: now() } : null; if (kind === 'wreck' && !tow?.lies.length && !tow?.here.length) kind = tow ? null : 'ship'; const word = m && !['trek', 'scout'].includes(m.do) ? [QuestView.mean(m), { haul: HaulView.icon(c.haul()), pohod: c.game('pohod'), divan: SOFA, till: c.sock, gifts: Fridge.img('fridge'), up: Depart.ship(), mend: m.p && PartsArt.icon(m.p), build: m.b && house(TOWN.build(m.b)) }[m.to || m.do]] : null;
  show(ScoutView.html(s, q, { skin: view.skin, span, tow, pohod: isOpen('pohod') ? GAMES[1].img : null, fresh: r?.id, mean: word?.[0] ? word : null, now: now(), live: passed(), card: r ? ScoutView.card(r.kind, r, s) : kind === 'wreck' ? HaulView.card(tow, span) : kind ? ScoutView.card(kind, null, s) : text ? ScoutView.words(text) : '' }), $('games').querySelector('[data-door=scout]') || $('slot')); $('sheet').classList.add('map'); ScoutView.move($('sheet'), s, q, tow); $('sheet').onmean = m ? () => { shut(); act(m); } : null;
}
// Отряд уходит за находкой
function sendOff(id) { const list = advance(), ok = db.change(s => Scout.send(s, id, now())); mark = performance.now(); if (ok) { hints?.did('city.send'); chime('puff'); $('live').textContent = 'Отряд ушёл в туман'; } events(list); draw(); atlas(); }
// Забрать, что принесли. Корабль показывает своя сцена, и пишется он в её конце: закрыли посреди, отряд так и стоит у лагеря
function bring() {
  const list = advance(), q = Scout.look(db.s, now(), passed()); if (q.st !== 'back') { events(list); draw(); return atlas(); } if (q.next.kind === 'ship' && !Ship.found(db.s)) { shut(); return discover(); }
  const r = db.change(s => Scout.take(s, now(), passed())); events(list.filter(e => e.t !== 'scout')); if (!r) { draw(); return atlas(); } fresh += r.who.length; draw(); if (r.socks || r.who.length) chime('home'); $('live').textContent = `Нашли: ${(r.kind === 'trace' ? Slick.sight(db.s) : SCOUT.SAY[r.kind])[0]}`; if (r.slick === 'bush') chime('slick'); atlas(r);
}
$('sheet').addEventListener('click', e => {
  const b = e.target.closest('.atlas button'); if (!b) return; if (b.dataset.send) return sendOff(b.dataset.send); if ('bring' in b.dataset) return bring(); if ('mean' in b.dataset) return $('sheet').onmean?.();
  if (b.dataset.spot) { const p = Scout.list(db.s).find(p => p.id === b.dataset.spot); return atlas(null, p.kind === 'ship' && Haul.shelf(db.s) ? 'wreck' : p.kind); } if ('put' in b.dataset || 'owner' in b.dataset || 'bush' in b.dataset || 'slick' in b.dataset) return; chime('puff'); if ('fog' in b.dataset) atlas(null, null, TALK.cloud[pokes++ % TALK.cloud.length]); else if (!calm.matches) b.closest('.land1').animate([{ rotate: '0deg' }, { rotate: '.8deg' }, { rotate: '-.8deg' }, { rotate: '0deg' }], 260);
});
function discover() {
  if (sought || db.locked || view.trip || view.chase || view.cheer || scene()) return false; sought = true; note = null; hints?.touch(); film(false); lock(true);
  CrashArt.load().then(() => {
    if (Crash.on || Battle.on || !$('play').hidden || !$('veil').hidden) { sought = false; return lock(!$('play').hidden); }
    Find.play({ view, calm: calm.matches, mute: Monster.shelf(db.s).mute === true, onMute: v => db.change(s => { Monster.shelf(s).mute = v; }), short: true, guest: db.s.residents.map(r => r.k).find(k => !World.HEROES.some(h => World.toKey(h.m) === k)), done: () => { lock(false); db.change(s => Scout.take(s, now(), passed())); sought = false; const list = advance(); taleT = 0; draw(); view.start(); events(list); atlas(null, 'wreck'); $('live').textContent = 'Корабль нашёлся. Все внутри спят. Его тащат в лагерь по кускам'; } });
  });
  return true;
}
// ---- новые местные: логово, угощение, дружба. Правила в monster.js, вид в mob-view.js. Кто именно, здесь не важно: всё берётся из строки в MONSTER.LIST ----
const findMob = id => { const m = mobs.get(id); if (m) view.fly(m.x, m.y - m.tall * .6, Math.min(1.1, innerWidth / 420, (innerHeight - safe().top - safe().bottom) / 400), 1.1); };
function mobCard(id) { const at = { now: now(), live: passed(), span, divan: isOpen('divan') }; note = null; const html = MobView.html(db.s, id, at); if (html) show(html, $('slot')); }
function meetMob() {
  const m = Monster.near(db.s); if (!m || !db.change(s => Monster.seen(s, m.id))) return false; draw(); findMob(m.id); chime(m.id); setTimeout(() => { if (Battle.on || !$('play').hidden || !mobs.get(m.id)) return; view.shout(m.cry, m.x, m.y - mobs.get(m.id).tall - 20); life.party(null, m, TALK.scared); }, 900); tell(...m.meet, MobArt.img(m.id, 'want'), 7, () => mobCard(m.id)); return true;
}
// Подойти к местному. Промах ничего не стоит: он смешно отвечает, и можно пробовать дальше. Верный записан сразу, окно меняется само
$('sheet').addEventListener('click', e => {
  const b = e.target.closest('[data-way]'); if (!b || b.disabled) return; const { whom: id, way } = b.dataset, root = b.closest('.greet'), ok = db.change(s => Monster.greet(s, id, way)), ms = GreetView.react(root, id, way, ok ? id === 'beast' ? Army.kind : MobArt.img(id, 'kind') : ''); chime(ok ? 'home' : id === 'beast' ? 'puff' : id); if (!ms) return root.querySelector('[data-way]:not(:disabled)')?.focus({ preventScroll: true });
  draw(); setTimeout(() => { if (!root.isConnected || $('veil').hidden) return; id === 'beast' ? army() : mobCard(id); $('sheet').querySelector('.go,[data-camp]')?.focus({ preventScroll: true }); }, ms);
});
// Угостить. Записано сразу, дальше показ. Последняя порция это дружба: праздник на карте и сцена
function treat(b) {
  const id = b.dataset.give, list = advance(), r = db.change(s => Monster.give(s, id, now(), passed(), +b.dataset.at)); events(list); if (!r) { draw(); return mobCard(id); } hints?.did('city.treat'); hints?.did('city.mob'); chime('eat'); mobs.feed(id); const root = $('sheet').querySelector('.mob1')?.parentNode, el = root?.querySelector('.him'); draw();
  MobView.eat(root, id, r.what, () => { if ($('veil').hidden || !el.isConnected) return r.won && friendly(id); if (r.won) { shut(); friendly(id); } else { mobCard(id); $('sheet').querySelector('[data-give]')?.focus({ preventScroll: true }); } });
}
function friendly(id) { const m = MONSTER.of(id); if (!$('play').hidden || scene()) return; draw(); findMob(id); view.shout('ПОДРУЖИЛИСЬ!', m.x, m.y - 190); view.confetti(m.x, m.y - 150); life.party(null, m, TALK.peace); chime('home'); tell(`${m.name}: теперь свои`, m.gives, MobArt.img(id, 'kind'), 4, () => mobCard(id)); taleT = 0; soon(); }
$('sheet').addEventListener('click', e => { const b = e.target.closest('[data-give],[data-mob],[data-mobgo],[data-owner]'); if (!b || b.disabled) return; if (b.dataset.give) treat(b); else if (b.dataset.mob) mobCard(b.dataset.mob); else if (b.dataset.mobgo) { shut(); findMob(b.dataset.mobgo); } else { shut(); note = null; if (!meetMob()) { const m = Monster.near(db.s); if (m) findMob(m.id); } } });
// Всё тихо: показать приход или рассказать о пополнении. Приход записан раньше, поэтому перезагрузка его не потеряет
// ---- самовар: главное здание. Правила samovar.js, рисунок hearth.js ----
let samKey = '', mistURL = ''; const mistPic = () => mistURL ||= (c => { const o = document.createElement('canvas'); o.width = 130; o.height = 75; o.getContext('2d').drawImage(c, 0, 0, 130, 75); return o.toDataURL(); })(Land.cloud(3)); // картинка тумана
function samCard(again) {
  const s = db.s, q = Samovar.look(s, now(), passed()), a = Samovar.ask(s), why = Samovar.why(s), key = [q.lv, q.up, q.free, why, a && Object.values(a.have).join()].join('|'); if (again && key === samKey) { const i = $('sheet').querySelector('.sam .bar i'); if (i) i.style.width = q.p * 100 + '%'; return; } samKey = key; if (!again) { note = null; const p = TOWN.HEARTH.samovar; view.fly(p.x, p.y - 60, Math.max(view.cam.z, .8), .5); }
  const pct = lv => Math.round(Samovar.WARM * (lv - 1) * 100), need1 = (id, img, word) => { if (!a[id]) return ''; const have = Math.min(a.have[id], a[id]), ok = a.have[id] >= a[id], text = `<img src="${img}" alt="${word}:">${ok ? Kit.num(a[id]) : `${Kit.num(have)}/${Kit.num(a[id])}`}`; return `<li>${ok ? `<span class="ok">${text}${Kit.TICK}</span>` : `<button type="button" data-samgo="${id}">${text}</button>`}</li>`; };
  const body = q.up ? `<div class="heat"><span class="bar"><i style="width:${q.p * 100}%"></i></span><em data-sam-left></em>${q.free ? '<button type="button" class="go" data-kick>Пнуть!</button>' : ''}</div>` : a ? `<ul>${need1('homes', house(TOWN.build('box')), 'Дома')}${need1('folk', monURL(World.toMon(Start.GUEST)), 'Спасённые')}${need1('socks', pic('🧦'), 'Носки')}</ul><button type="button" class="go" data-heat ${why ? 'disabled' : ''}>Греть<small>${span(a.ms)}</small></button>` : '';
  const html = `${head('Самовар')}<div class="sam"><div class="pot${q.up ? ' hot' : ''}"><img src="${svgURL(SAMOVAR)}" alt=""><b aria-label="Уровень ${q.lv}">${q.lv}</b></div><p class="gain"><img src="${pic('🧦')}" alt="Носки сохнут быстрее:">+${pct(q.lv)}%${a ? `<i>→ +${pct(a.lv)}%</i>` : ''}</p>${a && isles?.next?.heat === a.lv ? '<p class="gain mist"><img src="' + mistPic() + '" alt="">Туман отступит</p>' : ''}${body}</div>`, scroll = $('sheet').scrollTop; show(html, $('slot')); if (again) $('sheet').scrollTop = scroll; paint(); ticks(); $('sheet').querySelector('[data-kick],[data-heat]:not(:disabled)')?.focus({ preventScroll: true });
}
// Согрелся: праздник у самовара
function hot(lv) { note = null; const p = TOWN.HEARTH.samovar; if (!$('veil').hidden && $('sheet').querySelector('.sam')) shut(); if (scene() || !$('play').hidden) return; paint(); view.fly(p.x, p.y - 80, Math.max(.8, Math.min(view.cam.z, 1)), .6); view.shout('ТЕПЛЕЕ!', p.x, p.y - 200); view.confetti(p.x, p.y - 120); life.party(null, p); chime('home'); tell(`Самовар: уровень ${lv}`, Samovar.level(db.s) < 5 || Isles.opened(isles, Isles.look(Town.shelf(db.s))) ? 'Туман отступает' : `Носки сохнут быстрее на ${Math.round(Samovar.WARM * (lv - 1) * 100)}%`, svgURL(SAMOVAR), 6, samCard); }
$('sheet').addEventListener('click', e => {
  const b = e.target.closest('[data-heat],[data-kick],[data-samgo]'); if (!b || b.disabled) return; const go = b.dataset.samgo;
  if (go) { shut(); if (go === 'homes') return act(Town.waiting(db.s)[0] ? { do: 'open', b: Town.waiting(db.s)[0].b } : Town.shelf(db.s).site ? { do: 'site' } : { do: 'build', b: nextHouse(db.s)?.id }); if (go === 'folk' && isOpen('pohod')) return atlas(); return isOpen('divan') ? act({ do: 'go', to: 'divan' }) : act({ do: 'build', b: nextHouse(db.s)?.id }); }
  hints?.did('city.samup'); if ('heat' in b.dataset) { const list = advance(); events(list); if (!db.change(s => Samovar.start(s, now()))) return samCard(); chime('fit'); draw(); return samCard(true); }
  const r = db.change(s => Samovar.kick(s, now(), passed())); chime('puff'); mark = saved = performance.now(); draw(); if (r?.events.length) return events(r.events); samCard(true); const i = $('sheet').querySelector('.sam .pot'), bar = $('sheet').querySelector('.sam .bar i'); ticks(); if (bar) bar.style.width = Samovar.look(db.s, now(), passed()).p * 100 + '%'; i?.classList.remove('kicked'); void i?.offsetWidth; i?.classList.add('kicked');
});
// ---- Гладкие: куст, обмены, соседи. Правила slick.js, вид slick-view.js ----
let peek = false; // вышли из куста, но показать это ещё не успели
const findSlick = () => view.fly(SLICK.AT.x, SLICK.AT.y - 50, Math.min(1.1, innerWidth / 420, (innerHeight - safe().top - safe().bottom) / 400), 1.1);
function slickCard() { const html = SlickView.html(db.s, { now: now(), live: passed(), divan: isOpen('divan') }); note = null; if (html) show(html, $('slot')); }
// Показать на карте. Знакомому кусту и соседям на новом острове хватает строки на полоске
function meetSlick() {
  if (!Slick.fresh(db.s) || !Town.built(db.s)) return false; const k = db.change(s => Slick.seen(s)); if (!k) return false; draw(); const [t, x] = SLICK.MEET[k], first = k === 'new'; if (first) { findSlick(); chime('slick'); setTimeout(() => { if (!slick.at || !$('play').hidden || scene()) return; const t = hear(() => slick.poke(), slick); if (t) town.brief({ who: 'slick', text: t }); }, 1300); }
  tell(t, x, SlickArt.img(k === 'home' ? 'kind' : k === 'post' ? 'post' : 'bush'), first ? 8 : 6, slickCard); return true;
}
function barter(b) {
  const old = Slick.friend(db.s), list = advance(), r = db.change(s => Slick.trade(s, now(), passed(), +b.dataset.trade)); events(list); if (!r) { draw(); return slickCard(); } if (r.won) peek = true; hints?.did('city.trade'); hints?.did('city.bush'); chime('slick'); slick.shake = 1; const root = $('sheet').querySelector('.slick'); draw();
  SlickView.swap(root, r, old, () => { if ($('veil').hidden || !root.isConnected) return; chime(r.gift[0] === 'rare' ? 'idea' : 'puff'); $('sheet').insertAdjacentHTML('afterbegin', `<h2 id="st">${old ? SLICK.NAME.who : SLICK.NAME.bush}</h2>`); Kit.cap($('sheet'), { close: true, socks: db.s.socks }); $('live').textContent = r.junk ? `Куст вытолкнул: ${SLICK.JUNK[r.junk][0]}` : 'Поменялись'; root.querySelector('[data-got]')?.focus({ preventScroll: true }); });
}
function comeOut() { if (!peek || !$('play').hidden || scene()) return false; peek = false; draw(); findSlick(); view.shout('БЕЗ ШЕРСТИ!', SLICK.AT.x, SLICK.AT.y - 175); view.confetti(SLICK.AT.x, SLICK.AT.y - 130); life.party(null, SLICK.AT, TALK.hooray); chime('home'); tell(...SLICK.MEET.out, SlickArt.img('kind'), 5, slickCard); taleT = 0; soon(); return true; }
$('sheet').addEventListener('click', e => { const b = e.target.closest('[data-trade],[data-got],[data-slick],[data-slickgo],[data-bush]'), d = b?.dataset; if (!b || b.disabled) return; if (d.trade) barter(b); else if ('slick' in d) slickCard(); else { shut(); note = null; if ('got' in d) comeOut(); else if (!meetSlick()) findSlick(); } });
function herald() {
  if (meetMob()) return true; const m = Monster.shelf(db.s); if (m.st !== 'here') return false;
  if (!m.shown) { db.change(s => { Monster.shelf(s).shown = true; }); draw(); findBeast(); setTimeout(() => { if (Battle.on || !$('play').hidden) return; view.shout('Р-Р-Р!', beast.x, beast.y - 470); life.party(null, { x: 1500, y: 950 }, TALK.scared); }, 900); tell('Ужасий пришёл!', 'Злой и в одном носке', Army.face(db.s), Tales.seen(db.s, 'monster') ? 14 : 5, army); taleT = 0; return true; }
  if (m.band.length > m.told) { const n = db.change(Monster.news), go = Monster.ready(db.s); draw(); if (n) tell(go ? 'Ополчение в сборе!' : `В ополчение: +${n}`, go ? 'Пора щекотать' : `Теперь ${Monster.count(db.s)} из ${m.need}`, Army.face(db.s), 7, army); return true; }
  return false;
}
// Катсцена. Итог пишется, когда она кончилась или её пропустили. Закрыли посреди: ополчение на месте, кнопка тоже
function battle(again) {
  const s = db.reload(), m = Monster.shelf(s); if (!again) hints?.did('city.tickle'); if (Battle.on || !ready || (again ? !Monster.friend(s) : !Monster.ready(s))) return draw(); $('veil').hidden = true; note = null; view.stop(); lock(true);
  Battle.play({ band: [...m.band], calm: calm.matches, mute: m.mute === true, onMute: v => db.change(s => { Monster.shelf(s).mute = v; }), done: () => {
    lock(false); const list = advance(), won = !again && db.change(s => Monster.win(s, now())); finds(); draw(); view.start(); if (!won) { events(list); draw(); if (again) $('slot').focus({ preventScroll: true }); return; }
    findBeast(.6); view.shout('ПОДРУЖИЛИСЬ!', beast.x, beast.y - 300); view.confetti(beast.x, beast.y - 200); life.party(null, beast, TALK.peace); tell('Ужасий остаётся жить в городе', `Держит крышу. Стройка быстрее на ${Math.round(MONSTER.CFG.HELP * 100 - 100)}%`, Army.face(db.s), Tales.seen(db.s, 'friend') ? 10 : 5, army); taleT = 0; soon(); $('slot').focus({ preventScroll: true }); if (list.length) setTimeout(() => { events(list); draw(); }, 5000);
  } });
}
$('sheet').addEventListener('click', e => { const b = e.target.closest('[data-seat]'); if (!b || !db.change(s => Monster.seat(s, b.dataset.seat))) return; advance(); chime('fit'); draw(); army(); $('sheet').querySelector('[data-seat][aria-checked=true]')?.focus({ preventScroll: true }); });
$('sheet').addEventListener('click', e => { if (e.target.closest('[data-battle]')) battle(false); else if (e.target.closest('[data-again]')) battle(true); else if (e.target.closest('[data-find]')) { shut(); findBeast(); } else if (e.target.closest('[data-camp]')) { shut(); view.fly(MONSTER.CAMP.x + 170, MONSTER.CAMP.y + 30, Math.max(.85, Math.min(1.1, innerWidth / 800)), 1); } else if (e.target.closest('[data-army]')) army(); });

// Начало игры (start.js). Кому показывать, решает intro.js. Записывается одной правкой в конце или после пропуска: закрыл посреди, в следующий раз начнётся сначала, но уже с кнопкой «Пропустить»
let entered = false; const due = () => !entered && !db.locked && (db.saved || Splash.story) && Intro.need(db.s);
// Чем кончилась первая ночь: первый спасённый и тёплый самовар. Дальше первое утро, dawn.js. Пересмотр ничего не пишет
const firstNight = s => { if (!Intro.done(s)) return false; Unlock.land(s); /* до первого спасённого: иначе игра решит, что это старый город, и откроет всё сразу */ World.meet(s, Start.GUEST); const q = Samovar.shelf(s); q.lv = Math.max(2, q.lv); delete q.up; Unlock.grow(s, 'folk'); Dawn.begin(s); Rubble.land(s); Log.land(s); delete s.quest; /* полка могла завестись под сценой, пока утра ещё не было */ Quest.land(s); Quest.sweep(s); return true; };
function story(again) {
  if (scene() || Battle.on || !ready || !$('play').hidden) return; $('veil').hidden = true; note = null; town.shut(); paint(); hints?.touch(); film(false); lock(true); view.stop(); const tries = again ? 2 : db.change(Intro.begin), fresh1 = !again && !Town.built(db.s) && Ship.space(db.s).n === 1;
  Start.play({ calm: calm.matches, mute: Monster.shelf(db.s).mute === true, onMute: v => db.change(s => { Monster.shelf(s).mute = v; }), skip: tries > 1, ground: fresh1 ? { canvas: view.ground } : null,
    land() { // сцена ещё закрывает город: он встаёт на место под ней, все стоят там же, где стояли
      if (again) return null; db.change(firstNight); entered = true; known = ''; paint(true) /* под сценой */; draw(); for (const a of life.list) { const p = Start.crew[a.hero] || a.k === Start.GUEST && Start.crew.guest; if (!p) continue; life.leave(a); [a.x, a.y] = p; Object.assign(a, { st: 'idle', then: null, pts: [], t: 5, z: 0, moving: false, fresh: 0, dir: p[0] > TOWN.FIRE.x ? -1 : 1 }); a.at = life.close(a); } view.user = false; view.size(true); return { ...view.cam };
    },
    done() { lock(false); if (again) { const list = advance(); draw(); events(list); } else back(); view.start(); $(again ? 'again' : 'slot').focus({ preventScroll: true }); } }); Splash.close();
}
// Пересмотр: «?» показывает, что делать, и рядом ненадолго выезжает кнопка с падающим корабликом
let filmT = 0; const film = on => { clearTimeout(filmT); $('film').hidden = !on; if (on) filmT = setTimeout(() => film(false), 9000); };
$('film').onclick = () => { film(false); Tales.shelf(db.s).length || Ship.ended(db.s) ? films() : story(true); };
// ---- короткие сцены троих: правила tales.js, слова lines.js, показ tales-view.js ----
let told1 = '', taleT = 0; /* told1: какую уже показали в этот заход, даже если запись не удалась. taleT: раньше этого мига следующую не начинать */
// Показать сцену. again: пересмотр, ничего не пишет. after: что дальше вместо возврата в город
function tale(id, { again, after } = {}) {
  if (Crash.on || away || Battle.on || WonderView.on || RareShow.on || !ready || !LINES[id]) return false; $('veil').hidden = true; note = null; paint(); hints?.touch(); film(false); lock(true); const woke = db.s.residents.map(r => r.k).filter(k => !World.HEROES.some(h => World.toKey(h.m) === k));
  CrashArt.load().then(() => {
    if (!$('play').hidden || Crash.on) return lock(!$('play').hidden); TalesView.play(id, { view, guest: woke.at(-1), calm: calm.matches, mute: Monster.shelf(db.s).mute === true, onMute: v => db.change(s => { Monster.shelf(s).mute = v; }), done: () => {
      if (!again) db.change(s => Tales.done(s, id)); if (after) return after(); lock(false); lull = Math.max(lull, performance.now() + 3000); taleT = performance.now() + 45000; const list = advance(); draw(); view.start(); events(list); $(again ? 'again' : 'slot').focus({ preventScroll: true });
    } });
  }); return true;
}
// ---- большая тайна: правила seam.js, сцены с пальцем seam-view.js, идут прямо на карте ----
let side = null; /* side: какой стороной показать мир посреди сцены: true обычной, false мохнатой, null как в сохранении */ const airy = s => side ?? Seam.turned(s); let air = false;
function aired() { const q = airy(db.s); if (q === air) return; air = q; skinned(q ? 'plain' : Ship.space(db.s).n); }
const tied = s => { const l = Town.shelf(s).built.filter(x => !x.wait); return (l[3] || l.at(-1))?.plot ?? null; }; // какой дом завязали: четвёртый, он один и тот же, пока не развяжут
// again: пересмотр, ничего не пишет
function secret(id, again) {
  if (!ready || scene() || Battle.on || RareShow.on || Splash.on || !again && Seam.due(db.s) !== id) return false; if (!$('veil').hidden) shut(); town.shut(); note = null; view.carry = null; side = id === 'turn' ? false : again ? airy(db.s) : null; paint(); hints?.touch(); film(false); lock(true); const plot = tied(db.s), up = again ? false : Seam.turned(db.s);
  CrashArt.load().then(() => {
    if (!$('play').hidden || scene()) { side = null; return lock(!$('play').hidden); }
    SeamView.play(id, { view, plot, up, calm: calm.matches, sound: chime, flip() { side = true; paint(true); }, done(won) {
      const r = won && !again ? db.change(s => Seam.finish(s, id)) : null; side = null; lock(false); lull = Math.max(lull, performance.now() + 4200); taleT = performance.now() + 30000; const list = advance(); draw(); events(list); $(again ? 'again' : 'slot').focus({ preventScroll: true }); if (!r) return again ? films() : undefined;
      const e = Seam.SAY[id], [x, y] = SeamView.spot({ due: id, plot }); hints?.did('city.goal'); view.shout(e.cry, x, y - 130); view.confetti(x, y - 20); chime('home'); life.party(null, { x, y }, TALK.hooray); QuestView.fly(r.socks, pic('🧦'), calm.matches); if (r.rare) treats.push({ t: 'rare', n: r.rare, why: 'goal' }); calmT = Math.max(calmT, performance.now() + 3600); tell(e.name, e.end, SeamArt.icon(id, true), 7); if (id === 'turn') setTimeout(() => { if (quiet() || note) view.fly(x, y, Math.max(view.min, .62), calm.matches ? 0 : 1.6); }, 1200);
    } });
  }); return true;
}
// Праздник дружбы кончился: сцена сразу за ним, без пустых секунд. Открыли окно или ушли в игру: её потом покажет gab()
const soon = () => setTimeout(() => { if (performance.now() < taleT || db.locked || scene() || Battle.on || Splash.on || RareShow.on || treats.length || document.hidden || !$('play').hidden || !$('veil').hidden || view.carry || view.shift || fitting || meal.on) return; note = null; view.cheer = null; gab(); }, 3300);
// Тихая минута: если на повороте есть что сказать, трое говорят
function gab() { const id = db.locked || performance.now() < taleT || treats.length || view.trip || view.chase || view.cheer ? null : Tales.next(db.s, { slept }); if (!id || told1.includes(id + ' ')) return false; told1 += id + ' '; return tale(id); }
// «Как всё было»: виденные сцены по порядку. Открывает та же кнопка, что и раньше
function films() {
  const pic1 = { intro: nosePic, ship: () => Depart.ship(), whole: () => CrashArt.remains(SHIP.HAUL.map(p => p.id)), fly: () => Depart.ship(), space: () => Depart.sock(SHIP.STRIPES), part: () => PartsArt.icon(SHIP.PARTS[0].id), home: () => svgURL(HOUSE.box), monster: () => Army.face(db.s), friend: () => Army.face(db.s), ...Object.fromEntries(MONSTER.LIST.filter(m => !m.walks).map(m => [m.id, () => MobArt.img(m.id, 'kind')])), slick: () => SlickArt.img('kind'), wake: () => Pods.busy, ...Object.fromEntries(Seam.LIST.map(e => [e.id, () => SeamArt.icon(e.id)])), night: () => monURL(World.HEROES.find(h => h.id === 'kisel').m) }, list = ['intro', ...Tales.shelf(db.s), ...Seam.list(db.s), ...(Ship.ended(db.s) ? ['space'] : [])];
  show(`${head('Как всё было')}<ul class="films">${list.map(id => `<li><button type="button" data-film="${id}"><img src="${pic1[id]()}" alt=""><b>${LINES.titles[id] || Seam.SAY[id].name}</b></button></li>`).join('')}</ul>`, $('again'));
}
$('sheet').addEventListener('click', e => { const id = e.target.closest('[data-film]')?.dataset.film; if (id) id === 'intro' ? story(true) : id === 'space' ? finale(true) : Seam.of(id) ? secret(id, true) : tale(id, { again: true }); });

// Подсказки показом: что и когда, решает teach.js. Пока идёт катсцена, открыта игра или камера едет, палец ждёт
let hints = null; const meal = EnergyView.start({ db, el: $('meal'), now, passed, todo, opened: () => hints?.did('city.meal'), helper: () => World.aid(db.s, 'kasha') < 1 ? { img: MobArt.img('hill', 'kind'), text: 'Холм греет плиту' } : null }); const busy = () => !ready || aboard > 0 || document.body.classList.contains('riding') || voice?.on || meal.on || RareShow.on || WonderView.on || !!view.carry || !!view.shift || Splash.on || Battle.on || scene() && !LightsView.on || !$('play').hidden || !!view.trip || !!view.chase || home1?.busy || !!document.querySelector('dialog[open]');
$('again').onclick = () => { film(true); hints?.replay(); };

// ---- окна ----
function show(html, back) { if (WonderView.on) return; /* чудо показывают поверх всего: окно под ним не открываем */ $('sheet').innerHTML = html; $('veil').hidden = false; $('veil').back = back; $('veil').daily = false; $('sheet').scrollTop = 0; $('sheet').classList.remove('log', 'gifts', 'ship', 'starry', 'map', 'fly'); Kit.cap($('sheet'), { close: true, socks: isOpen('purse') || db.s.socks ? db.s.socks : null }); $('veil').querySelector('[data-close]').focus(); }
const head = t => `<h2 id="st">${t}</h2>`;
function album() {
  const c = life.tally(), parts = [c.walk && `гуляют ${c.walk}`, c.work && `строят ${c.work}`, c.home && `по домам ${c.home}`, c.grass && `спят в траве ${c.grass}`].filter(Boolean).join(', ');
  show(`${head(`Спасено: ${saved1(db.s)}`)}<p>${cap(parts)}</p>
  <ul class="team">${World.HEROES.map(h => { const q = World.heroLevel(db.s.heroes[h.id]), max = q.l >= World.HERO_MAX; return `<li><button type="button" data-hero="${h.id}" aria-label="${h.name}, уровень ${q.l}. Показать на карте"><img src="${monURL(h.m)}" alt=""><span><b>${h.name}</b><small>Уровень ${q.l}</small><span class="bar"><i style="width:${max ? 100 : q.xp / q.need * 100}%"></i></span></span></button></li>`; }).join('')}</ul>
  ${beast.st === 'none' ? '' : `<button type="button" class="beastrow" data-army><img src="${Army.face(db.s)}" alt=""><span><b>${MONSTER.NAME.who}</b><small>${Monster.friend(db.s) ? 'Сосед' : 'Злой'}</small></span></button>`}${MobView.rows(db.s)}${SlickView.row(db.s)}
  ${WonderView.row(db.s)}
  <ul class="album">${[...db.s.residents].reverse().map(r => `<li><button type="button" data-who="${r.k}" class="${isHero(r.k) ? 'hero1' : ''}" aria-label="${label(r.k)}, встречен ${r.n}"><img src="${monURL(World.toMon(r.k))}" alt="" loading="lazy">×${r.n}</button></li>`).join('')}</ul>`, $('folk'));
}
$('sheet').addEventListener('click', e => { const b = e.target.closest('[data-who]'); if (b) person(b.dataset.who, true); if (e.target.closest('[data-album]')) album(); });
// Карточка мохнатика: по делу на каждую черту, разложено по стадиям стройки
function person(k, fromAlbum) {
  const h = World.HEROES.find(h => World.toKey(h.m) === k), a = life.list.find(a => a.k === k), w = Town.look(db.s, now(), passed()), [t, d] = look(k), n = World.met(db.s, k), q = h && World.heroLevel(db.s.heroes[h.id]), top = TOWN.CFG.STAGES.map((_, i) => TOWN.workOf(k, i).length), best = top.indexOf(Math.max(...top));
  show(`${head(h ? h.name : t)}<div class="who1"><img src="${monURL(World.toMon(k))}" alt=""><p>${h ? `${t}, ${d}. Уровень ${q.l}${q.l < World.HERO_MAX ? `, опыт ${q.xp} из ${q.need}` : ''}` : `${cap(d)}. Встречен: ${plural(n, ['раз', 'раза', 'раз'])}`}<br><b>${a && doing(a) || (top[best] > 1 ? `Больше всего пользы: ${TOWN.CFG.STAGES[best].name.toLowerCase()}` : 'Мастер на все черты')}</b></p></div>
  <div class="stages">${TOWN.CFG.STAGES.map((x, i) => { const list = TOWN.workOf(k, i); return `<section class="${w && Math.min(w.stage, 2) === i ? 'now' : ''}"><h3>${x.name}${w && Math.min(w.stage, 2) === i ? '<i>сейчас</i>' : ''}</h3>${list.length ? list.map(j => `<p><img src="${art(j.pic)}" alt=""><span>${cap(j.one)}</span></p>`).join('') : '<p class="none"><span>Спит на досках</span></p>'}</section>`; }).join('')}</div>
  ${!h && Ears.on(db.s) ? trader(k) : ''}${fromAlbum ? '<div class="acts1"><button type="button" data-album>Ко всем жителям</button></div>' : ''}`, $('slot'));
}
// Карточка стройки: кто что делает, кого не хватает и куда за ними идти
function works() {
  const s = db.s, w = Town.look(s, now(), passed()); if (!w) return; const b = TOWN.build(w.b), k = Math.min(w.stage, 2), no = Town.lack(s, b, k), slow = Math.round(100 / w.power - 100);
  show(`${head(b.name)}<div class="timer"><img src="${house(b)}" alt=""><div><b data-left>${span(w.left)}</b><span class="bar"><i style="width:${w.p * 100}%"></i></span></div></div>${w.free ? '<button type="button" class="go boot" data-boot>Пнуть!</button>' : ''}<div id="extra"></div>
  ${no.length && isOpen('folk') ? `<div class="ask"><p>${no.slice(0, 2).map(need).join('')}<br>Без них дольше на ${slow}%</p>${WonderView.offer(s, no[0])}${isOpen('pohod') ? '<a class="btn" href="#pohod">В поход</a>' : isOpen('divan') ? '<a class="btn" href="divan/index.html">На диван</a>' : ''}</div>` : ''}
  <details><summary>Кто строит: ${Town.crew(s)}</summary>${Monster.friend(s) && [null, 'town'].includes(World.post(s)) ? `<p class="hands">Ужасий держит крышу: быстрее на ${Math.round((World.post(s) ? World.SEAT : MONSTER.CFG.HELP) * 100 - 100)}%</p>` : ''}<div class="stages">${TOWN.CFG.STAGES.map((x, i) => `<section class="${i === k ? 'now' : ''}"><h3>${x.name}${i === k ? '<i>сейчас</i>' : i < k ? '<i>готово</i>' : ''}</h3>${i < k ? '' : Town.team(s, b, i).map(j => `<p class="${j.have < j.want ? 'few' : ''}"><img src="${art(j.pic)}" alt=""><span>${cap(j.who)} ${j.many}</span><em>${j.have < j.want ? `${j.have} из ${j.want}` : `хватает`}</em></p>`).join('')}</section>`).join('')}</div></details>
  ${useful(b.id, 'Когда достроим')}`, $('slot')); push(b, w.left);
}
// Бонус: подтолкнуть стройку. Сколько снимется, видно до нажатия. Кнопка в карточке и такая же рядом с полоской на карте
const push = (b, ms) => { const by = cut(db.s, { b: b.id, left: ms }); if (!by) return $('extra').hidden = true; offer($('extra'), b.id, by); };
const offer = (box, id, by) => Reel.put(box, { db, what: 'site', id, text: `Подтолкнуть стройку <em class="cut">−${by}</em>`, gain: `стройка минус ${by}`, give: s => Town.hurry(s, id, now(), Bonus.CFG.SITE, passed()), done: r => {
  if (!r.ok) { shut(); draw(); return tell('Уже не нужно', r.why === 'cap' ? 'На сегодня бонусы кончились. Завтра будут новые' : 'Стройка справилась сама. Попытка цела', sign('hat')); }
  jump += r.extra.saved; const list = advance(); shut(); toSite(); draw(); events(list); if (!list.some(e => e.t === 'done')) tell('Толкнули всем городом', r.left ? `Сегодня можно взять ещё ${plural(r.left, ['бонус', 'бонуса', 'бонусов'])}` : 'На сегодня бонусы кончились', sign('hat'), 5); draw();
} });
function hurry() { const w = Town.look(db.s, now(), passed()); if (w?.free) return boot(); hints?.did('city.cut'); const by = w && cut(db.s, w), box = document.createElement('div'); if (by && offer(box, w.b, by)) box.querySelector('button').click(); else draw(); }
// Валенок допинывает последние две минуты даром: с карты и из карточки. Дом вздрагивает, время слетает
function boot() {
  const r = db.change(s => Town.kick(s, now(), passed())); if (!r) return draw(); hints?.did('city.boot'); mark = saved = performance.now(); chime('puff'); const w = Town.look(db.s, now()), q = w || r.events.find(e => e.t === 'done'), p = q && TOWN.PLOTS[q.plot]; if (p) { view.born[q.plot] = view.time; for (let i = 0; i < 5; i++) view.dust(p.x + (i - 2) * 34, p.y + 26); }
  jump += r.saved; if (!w && $('sheet').querySelector('[data-boot]')) shut(); draw(); events(r.events); if (w && !$('veil').hidden && $('sheet').querySelector('[data-boot]')) { works(); $('sheet').querySelector('[data-boot]')?.focus({ preventScroll: true }); }
}
$('sheet').addEventListener('click', e => { if (e.target.closest('[data-boot]')) boot(); });
// Кошелёк: сколько носков, что осталось из бонусов и выключатель предложений
function purse() {
  const s = db.s, off = Bonus.shelf(s).off, any = Bonus.left(s, '', World.today());
  show(`${head('Кошелёк')}<div class="who1"><img src="${pic('🧦')}" alt=""><p><b>${plural(s.socks, SOCKS)}</b><br>${Till.on(s) ? `Дома сушат ${Math.round(Till.rate(s))} в час` : 'Это деньги города'}</p></div>
  <section class="bonus"><h3>Бонусы ${Reel.video ? 'за ролик' : 'по желанию'}</h3><p>${off ? 'Выключены. Город построится и без них' : any ? `Сегодня осталось ${any} из ${Bonus.CFG.DAY}` : 'На сегодня всё. Завтра будут новые'}</p>
  ${off ? '' : `<ul>${Object.keys(Bonus.NAME).filter(k => k === 'site' || isOpen({ flight: 'divan', round: 'fire', again: 'fire' }[k])).map(k => `<li>${cap(Bonus.NAME[k])}<b>${Bonus.left(s, k, World.today())}</b></li>`).join('')}</ul>`}
  <button type="button" role="switch" id="bonusoff" aria-checked="${!off}"><i aria-hidden="true"></i><span>Предлагать бонусы</span></button></section>`, $('purse'));
}
$('purse').onclick = purse; $('sheet').addEventListener('click', e => { if (e.target.closest('#bonusoff')) { Bonus.toggle(db); purse(); $('bonusoff').focus({ preventScroll: true }); } });
// Чем полезен дом. Одинаково до постройки и после. Помогает тому, чего ещё нет: молчим
const helps = id => PERK[id].at === 'town' || isOpen(PERK[id].at === 'games' ? 'fire' : PERK[id].at), useful = (id, when) => !helps(id) ? '' : `<div class="perk"><i>${HELPS[PERK[id].at]}</i><p>${when ? `<b>${when}:</b> ` : ''}${PERK[id].gives}</p></div>`;
function home(id, plot) {
  const b = TOWN.build(id), n = life.list.filter(a => a.st === 'in' && a.plot === plot).length, g = PERK[id].at === 'town' || !helps(id) ? null : { pohod: ['#pohod', 'В поход'], divan: ['divan/index.html', 'На диван'], games: MORE[0] && ['#', 'К костру'] }[PERK[id].at];
  show(`${head(b.name)}<div class="who1 big1"><img src="${house(b)}" alt=""><p>${b.what}<br><b>${n ? `Дома ${n} из ${b.seats}` : 'Дома никого'}</b></p></div>${WonderView.circle(db.s, id)}${ShipView.inside(db.s, id)}${useful(id, 'Уже помогает')}${Town.full(db.s) ? wardrobe(id) : ''}${g ? `<div class="acts1">${g[0] === '#' ? '<button type="button" id="more">К костру</button>' : `<a class="btn" href="${g[0]}">${g[1]}</a>`}</div>` : ''}`, $('slot'));
}
// Наряд для дома: следующий по кругу. Одна кнопка, одна обновка
function wardrobe(id) {
  const s = db.s, w = TOWN.WEAR[Town.nextWear(s, id)], cost = Town.wearPrice(s), lack = cost - s.socks; return `<section class="wear"><img src="${svgURL(WEAR[w.id].svg)}" alt=""><p><b>Дом хочет ${w.on}</b><br>${w.why}</p><button type="button" data-wear="${id}" data-cost="${cost}" ${lack > 0 ? 'disabled' : ''}>${lack > 0 ? `Не хватает: ${plural(lack, SOCKS)}` : `Надеть за ${plural(cost, SOCKS)}`}</button></section>`;
}
$('sheet').addEventListener('click', e => {
  const b = e.target.closest('[data-wear]'); if (!b) return; const id = b.dataset.wear, w = db.change(s => Town.dress(s, id, +b.dataset.cost)), x = Town.shelf(db.s).built.find(x => x.b === id); if (!w) { draw(); return home(id, x.plot); }
  shut(); draw(); const p = TOWN.PLOTS[x.plot], h = TOWN.build(id).h; view.fly(p.x, p.y - h * .6, Math.max(view.cam.z, .9), .5); view.born[x.plot] = view.time; view.confetti(p.x, p.y - h); tell(`${TOWN.build(id).name}: обновка!`, `Дом надел ${w.on}`, svgURL(WEAR[w.id].svg), 7, () => home(id, x.plot));
});
// Длинному слову даём место для переноса, иначе в узкой плитке «поскальзывания» рвётся где попало
const soft = t => t.replace(/([а-яё]{8,}[аеёиоуыэюя])(?=[бвгджзклмнпрстфхцчшщ][аеёиоуыэюя][а-яё]{2})/gi, '$1\u00AD');
// Вечер у костра: одна игра в день, по желанию. Какая, решает день. Открывают её огонь на карте, дома и записки подарков
const EVE = ['orkestr', 'institut', 'katyshki', 'troyka'], tonight = () => MORE.find(g => g.id === EVE[Math.floor(Date.parse(World.today()) / 864e5) % EVE.length]) || null, eveIm = {}, evePic = s => { const g = isOpen('fire') && tonight(); return !g ? null : eveIm[g.id] ||= Object.assign(new Image(), { src: g.img }); };
const evening = () => { const g = tonight(); if (g) show(`${head('Вечер у костра')}<div class="who1 big1"><img src="${g.img}" alt=""><p><b>${soft(g.name)}</b><br>Сегодня играем в это. Завтра в другое.</p></div><div class="acts"><a class="btn go" data-door="${g.id}" href="${g.href}">Сыграть</a></div>`, $('slot')); };
// Карточка участка: выбрать постройку, увидеть цену и время
function shop(plot, keep, want) {
  if (want && Town.buildOpen(db.s, TOWN.build(want))) picked = want; const s = db.s, list = TOWN.BUILDS.filter(b => !Town.taken(s, b.id) && (Town.built(s) || Ship.space(s).worlds.length || Town.buildOpen(s, b))) /* самый первый дом: только то, что можно построить */, open = list.filter(b => Town.buildOpen(s, b)); if (!open.some(b => b.id === picked)) picked = (open.find(b => s.socks >= Town.price(s, b)) || open[0])?.id; const top = keep ? $('sheet').scrollTop : 0;
  const cost = b => { const c = Town.price(s, b), lack = c - s.socks; return `<span class="cost"><i class="${lack > 0 ? 'few' : ''}" title="Цена"><img src="${pic('🧦')}" alt="Носки:">${c ? c.toLocaleString('ru') : 'даром'}</i><i title="Время"><img src="${sign('clock')}" alt="Время:">${Town.shelf(s).swift > 1 ? `<s><span class="sr">без шишек </span>${span(Town.time(s, b) * Town.shelf(s).swift)}</s>` : ''}${span(Town.time(s, b))}</i></span>${lack > 0 ? `<em class="lack">Не хватает ${lack.toLocaleString('ru')}</em>` : ''}`; };
  show(`${head('Что строим?')}${Town.built(s) ? '' : '<p class="have">Первый дом даром</p>'}
  <div class="shop" role="radiogroup" aria-label="Постройки">${list.map(b => { const ok = Town.buildOpen(s, b), lack = b.open - Town.built(s); return `<label class="${ok ? '' : 'shut'}"><input type="radio" name="b" value="${b.id}" ${b.id === picked ? 'checked' : ''} ${ok ? '' : 'disabled'}><img src="${house(b)}" alt=""><span><b>${b.name}</b>${ok ? `${ShipView.offer(s, b)}${cost(b)}${WonderView.near(s, b.id, plot)}<span class="tale"><small>${b.what}</small>${useful(b.id)}</span>` : `${ShipView.offer({ ...s, ship: {} }, b)}<small>Ещё ${plural(lack, HOUSES)}</small>`}</span></label>`; }).join('')}</div>
  <div class="foot"><button id="dobuild" type="button" class="go"></button></div>`, $('slot'));
  const btn = () => { const b = TOWN.build(picked), lack = Town.price(s, b) - s.socks; $('dobuild').disabled = lack > 0; $('dobuild').textContent = lack > 0 ? `Не хватает: ${plural(lack, SOCKS)}` : choose() ? 'Куда?' : 'Строим!'; };
  const choose = () => Pals.on(s) && Town.built(s) > 0 && spare().length > 1; btn(); $('sheet').scrollTop = top; $('sheet').querySelector('.shop').onchange = e => { picked = e.target.value; btn(); };
  $('dobuild').onclick = () => { if (choose()) return place(picked, plot, false); raise(picked, plot); };
}
function raise(b, plot) { advance(); const ok = db.change(s => Town.start(s, plot, b, now())); mark = performance.now(); shut(); note = null; draw(); lull = Math.max(lull, performance.now() + 2500); if (ok) { if (!Town.shelf(db.s).more) jump += bonk(Town.look(db.s, now(), passed())); if (jump) calmT = performance.now() + 4200; hints?.did('city.build'); const p = TOWN.PLOTS[plot]; view.fly(p.x, p.y - 60, Math.max(view.cam.z, .8)); $('live').textContent = 'Стройка началась'; told(); paint(); }
}
const shut = () => { $('veil').hidden = true; if (unsaid) setTimeout(() => $('veil').hidden && said(), 60); lull = Math.max(lull, performance.now() + 2000); /* закрыл окно: сначала город, потом новости */ $('veil').back?.focus({ preventScroll: true }); home1?.march(); };
$('folk').onclick = album; $('veil').addEventListener('click', e => { if (e.target === $('veil') || e.target.closest('[data-close]')) shut(); });
addEventListener('keydown', e => { if (e.code === 'Escape' && !$('veil').hidden) shut(); if (e.code === 'Tab' && !$('veil').hidden) { const f = [...$('veil').querySelectorAll('a,button:not(:disabled):not([hidden]),input:not(:disabled)')], i = e.shiftKey ? 0 : f.length - 1; if (document.activeElement === f[i]) { e.preventDefault(); f[f.length - 1 - i].focus(); } } });

// ---- чудеса: дома дружат, чужие уши, посылка. Правила в pals.js, ears.js, parcel.js, разметка и сценки в wonder-view.js, верёвки в pals-view.js ----
let fitting = null, box3 = null, gossip = []; /* fitting: примеряем место, { b, moving, plot }. box3: какая посылка в окне. gossip: новости пар, о которых ещё не сказали */
const chime = k => { if (!Monster.shelf(db.s).mute) Wake.Sound.play(k); }, tie = () => events(db.change(s => Pals.tick(s, now(), passed())));
// Открыть чудо: один раз, когда всё тихо. Отметка пишется в конце
function wonder() {
  const f = !db.locked && $('veil').hidden && Wonder.fresh(db.s); if (!f) return false; note = null; hints?.touch(); view.stop(); lock(true); WonderView.open(f, { sound: chime, done: () => {
    db.change(s => Wonder.met(s, f.id)); lock(!$('play').hidden); if ($('play').hidden) view.start(); tie(); draw(); $('slot').focus({ preventScroll: true }); tell(f.name, 'Пора попробовать', Depart.door(f.id), 7, f.id === 'parcel' && Parcel.ready(db.s) ? parcel : f.id === 'ears' && WonderView.can(db.s) ? () => swapping() : { rider: army, sofa: gather, mates: album, last: () => sky() }[f.id] || (() => sky(true))); } }); return true;
}
// Пара подружилась, поссорилась или помирилась: одна новость на всех. Камеру не трогаем: верёвка на экране, так покажем, нет, так отведём по нажатию
function chatter() {
  const e = News.pals(gossip); if (!e) return false; const all = Pals.show(db.s).filter(r => e.ids.includes(r.id)), at = r => PalsView.middle(view, r), k = view.on.keep(), here = m => m && view.sx(m[0]) > 30 && view.sx(m[0]) < view.w - 30 && view.sy(m[1]) > k.top && view.sy(m[1]) < view.h - k.bottom, r = all.find(r => here(at(r))) || all[0], m = r && at(r); if (!m) return false;
  const p = PALS.pair(r.id), A = TOWN.build(p.a), B = TOWN.build(p.b), seen = here(m), go = () => { if (seen) return home(p.a, r.a); view.fly(m[0], m[1] - 30, Math.min(innerHeight < 480 ? .5 : .75, Math.max(view.min, innerWidth / 760)), .9); setTimeout(() => { if ($('veil').hidden && $('play').hidden) PalsView.play(view, r); }, 1000); };
  if (seen) PalsView.play(view, r); if (e.t === 'spat') tell('Соседи в ссоре', `Мир через ${span(Pals.sulk(db.s, r.id, now(), passed()))}`, house(B), 7, go); else { if (seen) { view.confetti(...m); life.party(null, { x: m[0], y: m[1] + 120 }, TALK.hooray); } tell(e.t === 'peace' ? 'Помирились!' : all.length > 1 ? `Подружились ${plural(all.length, ['пара', 'пары', 'пар'])}` : 'Дома дружат!', e.t === 'peace' ? `Пирог на мировую: ${plural(e.gift, SOCKS)}` : 'Помогают сильнее', house(A), 6, go); chime('home'); } return true;
}
// Примерка: дом стоит на выбранном месте, верёвки уже видны. Тот же экран для новой постройки и для перестановки
function place(b, plot, moving) {
  const s = db.s; $('veil').hidden = true; note = null; unplace(); fitting = { b, plot, moving, from: plot }; const el = document.createElement('section'); el.id = 'place'; el.setAttribute('aria-label', 'Выбор места'); el.innerHTML = `<h2>${moving ? 'Куда переставим?' : 'Где строим?'}</h2><div class="say" aria-live="polite"></div><div class="acts"><button type="button" data-no>Назад</button><button type="button" class="go" data-yes>${moving ? 'Тут!' : 'Строим!'}</button></div>`; document.body.append(el); document.documentElement.classList.add('placing');
  el.querySelector('[data-no]').onclick = () => { const q = fitting; unplace(); draw(); q.moving ? home(b, q.from) : shop(q.from, false, b); }; el.querySelector('[data-yes]').onclick = settle; const p = TOWN.PLOTS[plot]; fitted(); view.fly(p.x, p.y - 70, Math.max(view.min, Math.min(.62, innerWidth / 1000)), .7); el.querySelector('[data-yes]').focus({ preventScroll: true });
}
function fitted() {
  const s = db.s, { b, plot, moving, from } = fitting, t = Town.shelf(s), v = Pals.preview(s, b, plot), list = moving ? t.built.map(x => x.b === b ? { ...x, plot } : x.plot === plot ? { ...x, plot: from } : x) : [...t.built, { b, plot }], count = id => { const m = Pals.preview(s, b, id).mine; return { id, n: m.filter(r => !r.row).length, row: m.filter(r => r.row).length }; };
  view.place = { b, plot, list, ropes: v.all, spots: (moving ? [from, ...Pals.spots(s, b).filter(onMap)] : spare().map(p => p.id)).map(count) }; const other = r => WonderView.friend(r.id.split('+').find(x => x !== b), r.row), say = $('place').querySelector('.say'), good = v.mine.some(r => !r.row);
  say.innerHTML = v.mine.length ? `${v.mine.map(other).join('')}<span>${good ? 'Подружится!' : 'Поссорятся, потом помирятся'}</span>` : `<span>${v.swap ? `Поменяется с соседом: ${TOWN.build(v.swap).name}` : 'Тут друзей рядом нет'}</span>`; if (moving && v.lost.length) say.insertAdjacentHTML('beforeend', `<span>Порвётся верёвок: ${v.lost.length}</span>`); $('place').querySelector('[data-yes]').disabled = moving && plot === from;
}
const pick = id => { if (!fitting || fitting.plot === id) return; fitting.plot = id; view.born[id] = view.time; chime('puff'); fitted(); };
function unplace() { fitting = null; if (view) view.place = null; $('place')?.remove(); document.documentElement.classList.remove('placing'); }
function settle() {
  const { b, plot, moving } = fitting; hints?.did('city.pals'); unplace(); if (!moving) return raise(b, plot); const list = advance(), r = db.change(s => Pals.move(s, b, plot)); if (!r) { events(list); draw(); return tell('Уже не выйдет', 'Дом сегодня переезжал', house(TOWN.build(b)), 5); }
  life.shifted(r.swap ? { [r.from]: r.to, [r.to]: r.from } : { [r.from]: r.to }); for (const p of [r.to, r.swap && r.from]) if (p || p === 0) { view.born[p] = view.time; const q = TOWN.PLOTS[p]; for (let i = 0; i < 7; i++) view.dust(q.x + (i - 3) * 30, q.y + 26); } events(list); tie(); draw(); chime('fit'); const p = TOWN.PLOTS[r.to]; view.fly(p.x, p.y - 70, view.cam.z, .5); if (!gossip.length) tell('Переехали!', 'Дом отряхнулся и сел', house(TOWN.build(b)), 5); $('slot').focus({ preventScroll: true });
}
// Куда показать палец во время первой примерки
function pointer() {
  if (!fitting || !view.place) return null; const k = view.on.keep(), top = view.place.spots.map(s => ({ ...s, v: s.n * 10 + s.row * 7, x: TOWN.PLOTS[s.id].x, y: TOWN.PLOTS[s.id].y - 30 })).filter(s => s.id === fitting.plot || view.sx(s.x) > 40 && view.sx(s.x) < view.w - 40 && view.sy(s.y) > k.top + 20 && view.sy(s.y) < $('place').getBoundingClientRect().top - 20).sort((a, b) => b.v - a.v || (b.id === fitting.plot) - (a.id === fitting.plot))[0]; return !top || top.id === fitting.plot ? $('place').querySelector('[data-yes]').disabled ? null : { go: true } : top;
}
// Обмен. Без имён: самая полезная пара на сегодня
const wants = () => Ears.needs(db.s, now(), passed());
function swapping(a, b, t) { const s = db.s, p = a ? { a, b, t } : Ears.best(s, wants()); if (!p) return tell('Меняться не с кем', 'Все похожие уже тут', $('folk') && monURL(World.toMon('1120')), 5); show(WonderView.ears(s, p.a, p.b, p.t), $('folk')); for (const k of $('sheet').querySelectorAll('[data-kind]')) k.disabled = !Ears.folk(s).some(x => Ears.mates(s, x, +k.dataset.kind).length); }
const trader = k => { const s = db.s, lent = Town.lent(s)[k], t = Ears.fresh(s) && [1, 2, 3, 0].find(t => Ears.mates(s, k, t).length); return `${lent ? `<div class="ask">${[...lent.t].map(t => Trait.pic(+t, +k[t])).join('')}<p>Чужое! Тут старается <b>за троих</b></p></div>` : ''}${t || t === 0 ? `<div class="acts1"><button type="button" data-swapme="${k}:${t}">Поменяться</button></div>` : ''}`; };
function turn(side, d, [a, b, t]) { // другой житель с той же или с другой стороны
  const s = db.s, need = wants(), mate = side === 'b', from = mate ? a : b, list = Ears.mates(s, from, t, need), i = list.indexOf(mate ? b : a), k = list[(i + d + list.length) % list.length]; if (k) swapping(mate ? a : k, mate ? k : b, t);
}
async function swapNow([a, b, t]) { const list = advance(), r = db.change(s => Ears.swap(s, a, b, t)); events(list); if (!r) { shut(); return draw(); } life.rename({ [r.a]: r.x, [r.b]: r.y }); known = ''; hints?.did('city.ears'); draw(); await WonderView.trade($('sheet'), r, k => chime(k === 'pop' ? 'puff' : k)); }
// Посылка: три коробки, открывается одна. Записано раньше, чем коробка открылась на экране
function parcel() { const need = wants(), p = Parcel.look(db.s, need); if (!p) { draw(); return; } note = null; box3 = { p, need }; show(WonderView.post(db.s, p), $('slot')); }
async function unbox(t) {
  const { p, need } = box3, x = db.change(s => Parcel.take(s, t, p.key, now(), need)); if (!x) { shut(); draw(); return; } hints?.did('city.parcel'); chime('lid'); const here = await WonderView.unpack($('sheet'), t); if (here && !$('veil').hidden) shut(); const list = advance(); tie(); draw(); events(list);
  if (t === 'socks') tell(`Носки: +${x.socks.toLocaleString('ru')}`, `Из города ${x.name}`, pic('🧦'), 7); else if (t === 'guest') tell('Приехал гость!', skills(x.k), monURL(World.toMon(x.k)), 8, () => person(x.k)); else if (t === 'kasha') tell('Рыбий жир доехал', `${World.HEROES.find(h => h.id === x.id).name}: опыт +${x.xp}`, monURL(World.HEROES.find(h => h.id === x.id).m), 7);
  else { const h = Town.shelf(db.s).built.find(q => q.b === x.b), q = TOWN.PLOTS[h.plot]; toHouse(h); view.born[h.plot] = view.time; view.confetti(q.x, q.y - 120); tell(`Подарили ${Parcel.SILLY[x.id][0]}`, 'Дом сутки помогает сильнее', ParcelArt.img(x.id), 9, () => home(x.b, h.plot)); } chime('home');
}
$('sheet').addEventListener('click', e => {
  const q = (k, el = e.target.closest(`[data-${k}]`)) => el && !el.disabled ? el.dataset[k] : null, cur = () => $('sheet').querySelector('[data-doswap]').dataset.doswap.split(':').map((x, i) => i === 2 ? +x : x); let v;
  if (v = q('move')) { const x = Town.shelf(db.s).built.find(x => x.b === v); if (x) place(v, x.plot, true); } else if (v = q('doswap')) swapNow(cur()); else if (v = q('swap')) { const [a, b, t] = v.split(':'); swapping(a, b, +t); } else if (q('ears') != null) swapping(); else if (v = q('swapme')) { const [a, t] = v.split(':'), b = Ears.mates(db.s, a, +t, wants())[0]; if (b) swapping(a, b, +t); }
  else if (v = q('turn')) turn(v[0], v[1] === '-' ? -1 : 1, cur()); else if (v = q('kind')) { const s = db.s, [a, b] = cur(), t = +v, need = wants(), n = Ears.why(s, a, b, t) ? Ears.mates(s, a, t, need)[0] : b; if (n) swapping(a, n, t); else for (const x of Ears.folk(s)) { const m = Ears.mates(s, x, t, need)[0]; if (m) return swapping(x, m, t); } }
  else if (q('done') != null) { const who = $('sheet').querySelector('.fig img').src; shut(); tell('Поменялись!', 'Чужое старается за троих', who, 7); } else if (q('post') != null) parcel(); else if (v = q('pick')) { for (const b of $('sheet').querySelectorAll('[data-pick]')) b.setAttribute('aria-checked', b.dataset.pick === v); const go = $('sheet').querySelector('[data-open]'); go.disabled = false; go.dataset.open = v; go.textContent = 'Открыть!'; } else if (v = q('open')) unbox(v);
});
addEventListener('keydown', e => { if (e.key === 'Escape' && fitting && $('veil').hidden) $('place').querySelector('[data-no]').click(); });

// ---- каждый день: холодильник с записками. Правила в daily.js, разметка в fridge.js ----
const PLAY = MORE.map(g => g.id); let seenDate = '', seenAt = 0;
// Отметиться в городе: новый день. Зовётся при входе, раз в минуту и когда сменилась дата
function today() { seenDate = World.today(); seenAt = performance.now(); if (seenDate > Bonus.shelf(db.s).date) db.change(s => Bonus.see(s, seenDate)); if (!Daily.active(db.s)) return null; const r = db.change(s => Daily.visit(s, now(), seenDate, PLAY)); if (!$('veil').hidden && $('veil').daily && r.day) fridge(); return r; }
// Сказать о выполненных заданиях на полоске, по одному разу
function told() {
  if (!Daily.active(db.s)) return; const list = Daily.tasks(db.s), n = list.filter(t => t.done).length; if (n <= Daily.shelf(db.s).told) return; db.change(s => { Daily.shelf(s).told = n; });
  tell(n === list.length ? 'Все три записки выполнены!' : `Записка выполнена: ${n} из ${list.length}`, n === list.length ? 'Сундук ждёт' : 'Холодильник одобрительно загудел', Fridge.img(n === list.length ? 'chest0' : 'fridge'), 8, () => fridge());
}
// got: что только что забрали, это видно наверху окна
function fridge(got) { show(head('Подарки') + Fridge.html(db.s, MORE, got), $('daily').hidden ? $('slot') : $('daily')); $('sheet').classList.add('gifts'); $('veil').daily = true; }
$('daily').onclick = () => { hints?.did('city.fridge'); db.change(s => Unlock.use(s, 'daily')); if (ready) fridge(); };
$('sheet').addEventListener('click', e => {
  const b = e.target.closest('[data-take]'); if (!b) return; hints?.did('city.take'); const lv = World.HEROES.map(h => World.level(db.s, h.id)), was = db.s.socks, r = db.change(Daily.takeAll); if (!r) { draw(); return fridge(); }
  const h = r.cal?.t === 'hero' && Fridge.hero(r.cal.id), up = h && World.level(db.s, h.id) > lv[World.HEROES.indexOf(h)], got = h ? `${h.name} пьёт рыбий жир: опыт +${r.cal.xp}${up ? `. Теперь уровень ${World.level(db.s, h.id)}!` : ''}` : r.cal?.t === 'guest' ? `Новый житель: ${look(r.cal.k)[0].toLowerCase()}` : '';
  delete b.dataset.take; b.innerHTML = 'Ням!'; $('live').textContent = [r.socks && `Забрали: ${plural(r.socks, SOCKS)}`, got].filter(Boolean).join('. ');
  // Носки уже записаны, дальше только показ. Закрыл окно раньше: ничего не потеряется
  Kit.fly($('sheet'), $('sheet').querySelector('.heap'), was, r.socks, pic('🧦'), () => {
    finds(); const open = b.isConnected && !$('veil').hidden; if (r.cal?.t === 'guest') { const list = advance(); draw(); events(list); } draw(); if (!open) return; if (!r.chests.length) return fridge(got);
    shut(); const { x, y } = TOWN.FRIDGE; view.fly(x + 40, y - 70, Math.max(view.cam.z, .8), .5); view.treat(); life.party(null, TOWN.FRIDGE, TALK.chest); tell(`В сундуке ${plural(r.chests.reduce((n, c) => n + c.socks, 0), SOCKS)}!`, `А ещё ${r.chests.at(-1).loot}`, Fridge.img('chest1'), 10, () => fridge(got));
  });
});
// Вошли в город. Окно открывается само не чаще раза в день и только если больше ничего не происходит. В самый первый день холодильник сам вырастает зубом: sprout()
function greet(r, quiet) {
  if (!r) return; const d = Daily.shelf(db.s), first = d.used.length === 1; if (first && r.day) return;
  if (quiet && !first && d.shown !== d.date && Daily.waiting(db.s) && $('veil').hidden && $('play').hidden) { db.change(s => { const d = Daily.shelf(s); d.shown = d.date; d.told = Daily.tasks(s).filter(t => t.done).length; }); draw(); fridge(); } else if (quiet) told();
}

// ---- игра внутри хаба: адрес #pohod, поэтому кнопка «назад» на телефоне тоже возвращает в город ----
let cameFromHub = false, leaving = false; // leaving: второй клик подряд не должен увести ещё на страницу назад
const lock = on => { for (const el of document.querySelectorAll('header,main,footer,#zoom,#veil')) el.inert = on; };
function route() {
  leaving = false;
  let g = GAMES.find(g => g.frame && '#' + g.id === location.hash); if (g && !isOpen(g.id) && db.saved) { history.replaceState(null, '', location.pathname + location.search); g = null; } /* прямая ссылка на то, что ещё закрыто */ $('play').querySelector('iframe')?.remove(); $('play').hidden = !g;
  if (g) Splash.close(); RareShow.stop(); Battle.stop(); leaveColony(true); Start.stop(); if (Crash.stop()) sought = false; /* сцену находки прервали: покажем потом */ home1?.stop(); town.shut(); lock(!!g); film(false);
  LightsView.shut(true); unplace(); WonderView.close(); if (!g) { cameFromHub = false; if (ready && due()) { view.start(); story(false); } else if (ready && landing()) { view.start(); arrive(); } else if (ready) { back(); view.start(); } else { db.reload(); draw(); } return; }
  view?.stop(); $('veil').hidden = true; $('playname').textContent = g.name; const f = document.createElement('iframe'); f.title = g.name; f.allow = 'autoplay'; f.src = g.frame; $('play').append(f); f.focus();
}
for (const id of ['games', 'sheet']) $(id).addEventListener('click', e => { const to = e.target.closest('a')?.getAttribute('href'); if (to?.startsWith('divan')) { e.preventDefault(); beacons(); } if (to) hints?.did(to === '#pohod' ? e.target.closest('.ask') ? 'city.ask' : 'city.pohod' : to.startsWith('divan') ? 'city.divan' : to.includes('institut') ? 'city.more' : to.includes('katyshki') ? 'city.lint' : to.includes('troyka') ? 'city.trio' : to.includes('chemodan') ? 'city.case' : 'city.games'); if (e.target.closest('a[href^="#"]')) cameFromHub = true; if (e.target.closest('#more')) evening(); if (e.target.closest('#atlas')) Scout.look(db.s, now(), passed()).st === 'back' ? bring() : atlas(); });
$('back').onclick = () => { if (leaving) return; leaving = true; if (cameFromHub) history.back(); else location.replace('#'); };
addEventListener('hashchange', route);
addEventListener('message', e => { if (e.data === 'mohnatiki:home' && e.source === $('play').querySelector('iframe')?.contentWindow) $('back').click(); }); // кнопка «В город» внутри игры

// ---- завалы: правила rubble.js, рисунок rubble-art.js, сама куча в games/troyka ----
const HEAPS = { 2: 'Обшивка корабля и чьё-то бельё.', 0: 'Архив рубки. Папки ещё шуршат.', 3: 'Ванна, зонт и ковёр. Кто-то собирался жить.', 6: 'Трубы и барабан. Внутри что-то крутится.', 8: 'Киль торчит, парашют не раскрылся.' };
function rubble(id) {
  if (!ready || scene() || Rubble.row(id) == null || !Rubble.seen(db.s).includes(id)) return; hints?.did('city.rubble'); note = null; view.fly(TOWN.PLOTS[id].x, TOWN.PLOTS[id].y + 60, Math.max(.8, view.min), calm.matches ? 0 : .7); const r = Rubble.row(id), leaf = id === 0 && Log.met(db.s, 'radist') && !Log.read(db.s, 'n3');
  show(`${head('Завал')}<div class="heap1"><img src="${RubbleArt.icon(id)}" alt=""><p>${leaf ? 'Страница журнала где-то под ним.' : HEAPS[id]}</p></div><ul class="under" aria-label="Что под завалом">${leaf ? `<li><img src="${LogView.icon()}" alt=""><b>Страница</b></li>` : ''}${r.part && !Ship.has(db.s, r.part) ? `<li><img src="${PartsArt.icon(r.part)}" alt=""><b>Деталь корабля</b></li>` : ''}<li><img src="${svgURL(SIGN.hat)}" alt=""><b>Место для дома</b></li><li><img src="${pic('🧦')}" alt="Носки"><b>${r.socks}</b></li></ul><div class="acts"><button type="button" class="go" data-dig="${id}">Разобрать!</button></div>`, $('slot'));
}
$('sheet').addEventListener('click', e => { const b = e.target.closest('[data-dig]'); if (!b || leaving) return; leaving = true; hints?.did('city.dig'); location.href = `games/troyka/index.html?rubble=${b.dataset.dig}`; });
// Вернулись с расчищенным местом. Записано ещё там, здесь куча разлетается на глазах
function cleared() {
  const id = Rubble.fresh(db.s); if (id == null) return false; const r = Rubble.row(id), p = TOWN.PLOTS[id], leaf = id === 0 && Log.unread(db.s) === 'n3'; db.change(s => Rubble.shown(s)); note = null; draw(); view.fly(p.x, p.y - 50, Math.max(.85, Math.min(view.cam.z, 1)), calm.matches ? 0 : .8); lull = Math.max(lull, performance.now() + 4200);
  setTimeout(() => { if (scene() || !$('play').hidden) return; RubbleArt.blow(view, id); view.shout('РАСЧИСТИЛИ!', p.x, p.y - 170); life.party(null, p, TALK.hooray); chime('home'); const part1 = r.part && !Ship.has(db.s, r.part) && SHIP.part(r.part); tell(part1 ? `${part1.name.split(' ')[0]} нашёлся!` : leaf ? 'Страница нашлась!' : 'Место свободно!', `Нашли ${plural(r.socks, SOCKS)}`, part1 ? PartsArt.icon(part1.id) : leaf ? LogView.icon() : svgURL(SIGN.hat), 6, part1 ? () => home1.go() : leaf ? () => page('n3') : null); }, calm.matches ? 0 : 850); return true;
}
// ---- бортовой журнал: правила и слова log.js, вид log-view.js ----
let chatId = 0, unsaid = null; /* unsaid: запись прочли впервые, герои о ней ещё не поговорили */
async function talk(list) { const me = ++chatId; for (const [who, text, face] of list) { await town.say({ who, text, face }); if (me !== chatId || scene() || !$('play').hidden) return false; } lull = Math.max(lull, performance.now() + 900); return true; }
// Конец первой главы: самовар отодвинул туман, а за ним холодильник
function foundFridge() {
  const { x, y } = TOWN.FRIDGE; view.fly(x, y - 70, Math.max(.95, view.min), calm.matches ? 0 : 1.3); chime('puff'); lull = performance.now() + 6000; setTimeout(() => { if (!scene() && $('play').hidden && $('veil').hidden) talk(LINES.city.fridge); }, calm.matches ? 200 : 1500); return true;
}
function page(id) {
  if (!ready || scene() || !id) return; if (Unlock.pending(db.s) === 'fridge') db.change(s => Unlock.use(s, 'fridge')); hints?.did('city.log'); const r = db.change(s => Log.open(s, id)); if (!r) return fridge(); note = null; db.change(s => Lights.fill(s)); if (r.first) unsaid = id; draw(); const l = db.s.lights?.list.find(l => l.who === r.note.find);
  show(LogView.html(db.s, id, { face: w => monURL(World.HEROES.find(h => h.id === w)?.m || World.toMon(w)), lamp: l ? iced(l.k[0]) : SOFA, ship: Depart.ship(), scout: isOpen('scout'), daily: Daily.active(db.s) }), $('slot')); $('sheet').classList.add('log');
}
const iced = k => { const c = document.createElement('canvas'); c.width = c.height = 168; Frost.glass(c.getContext('2d'), People.of(k), 168, { frost: .6, seed: +k }); return c.toDataURL(); };
// Закрыли страницу или нажали кнопку: сначала трое о ней говорят, потом дорога туда, куда она зовёт
function said(then) { const id = unsaid; unsaid = null; if (!id) return then?.(); talk(Log.note(id).talk).then(ok => ok && then?.()); }
$('sheet').addEventListener('click', e => {
  const b = e.target.closest('[data-note],[data-logfly],[data-logrub],[data-logship],[data-gifts]'); if (!b) return; if (b.dataset.note) return page(b.dataset.note); hints?.did('city.logo'); const d = b.dataset, go = 'logfly' in d ? beacons : 'logrub' in d ? () => rubble(Rubble.next(db.s)) : 'logship' in d ? () => atlas() : null; if (!go) { unsaid = null; return $('daily').hidden ? fridge() : $('daily').onclick(); } const id = unsaid; unsaid = null; shut(); unsaid = id; said(go);
});

// ---- первое утро: правила dawn.js, вид dawn-art.js ----
// Нажали на вещь или на полоску. k: что, i: которая. Полоска берёт следующую сама, поэтому застрять нельзя
const EARLY = { socks: ['glaz', 'Высоко. Нам не допрыгнуть.', 'calm'], couch: ['valenok', 'Там кто-то храпит. Пусть пока спит.', 'calm'] };
function morning(k, i) {
  const st = Dawn.step(db.s); if (!ready || !st || scene() || db.locked || $('veil').hidden === false) return; k ||= st; if (st === 'light') return reveal(); if (['home', 'till'].includes(k)) return; const say = (who, text, face) => town.brief({ who, text, face });
  if (k !== st) { chime('puff'); return EARLY[k] && say(...EARLY[k]); } note = null; town.shut(); lull = Math.max(lull, performance.now() + 2500);
  const see = (x, y) => { const b = view.on.keep(), a = view.sx(x), c = view.sy(y); if (a < 50 || a > view.w - 50 || c < b.top + 50 || c > view.h - b.floor - 30) view.fly(x, y, view.cam.z, calm.matches ? 0 : .6); }, left = f => { if (DawnArt.busy(view)) return setTimeout(left, 120, f); f(); };
  if (k === 'junk' || k === 'socks') {
    i ??= db.s.dawn[k][0]; if (!db.change(s => Dawn.pick(s, k, i))) return draw(); DawnArt.take(view, k, i, calm.matches); const a = Dawn[k === 'junk' ? 'JUNK' : 'SOCKS'][i]; see(a.x, a.y - 40); chime(k === 'junk' ? 'fit' : 'puff'); hints?.did('dawn.' + k); draw(); if (db.s.dawn[k].length) return;
    return left(() => { draw(); if (k === 'junk') { const p = TOWN.PLOTS[Dawn.HOME]; for (let n = 0; n < 5; n++) view.dust(p.x + (n - 2) * 34, p.y + 20); chime('home'); } else if (Dawn.step(db.s) === 'radar') { see(Dawn.AT.x, Dawn.AT.y - 60); talk(LINES.city.bows); } });
  }
  if (k === 'couch') { const { x, y } = TOWN.HEARTH.sofa; if (!db.change(Dawn.dig)) return; see(x, y - 40); for (let n = 0; n < 4; n++) view.dust(x + (n - 1.5) * 40, y); chime('fit'); hints?.did('dawn.couch'); draw(); if (Dawn.step(db.s) === 'couch') return; view.confetti(x, y - 80); view.shout('ДИВАН?!', x, y - 150); chime('home'); setTimeout(() => talk(LINES.city.couch), 900); return; }
  if (DawnArt.busy(view)) return; const fresh1 = !db.s.dawn.radar, list = db.change(s => Dawn.kick(s, now(), passed())); mark = performance.now(); see(Dawn.AT.x, Dawn.AT.y - 60); chime('fit'); hints?.did('dawn.radar'); if (!fresh1) view.dust(Dawn.AT.x, Dawn.AT.y + 6); draw(); events(list || []);
}
// Радар готов: круги расходятся, и в тумане загораются огоньки. Закрыли игру посреди: при входе покажет снова
let calling = false;
function reveal() {
  if (calling || Dawn.step(db.s) !== 'light') return; calling = true; note = null; lull = Math.max(lull, performance.now() + 9000); draw(); const { x, y } = Dawn.AT; if (!scene()) { view.fly(TOWN.FIRE.x + 60, TOWN.FIRE.y - 110, Math.max(view.min, view.cam.z * .86, Math.min(view.cam.z, .62)), calm.matches ? 0 : 1.1); DawnArt.wave(view, calm.matches); view.shout('ЛОВИТ!', x, y - 210); view.confetti(x, y - 120); } chime('home');
  setTimeout(() => { calling = false; if (!db.change(s => { if (!Dawn.end(s)) return false; Unlock.grow(s, 'divan'); Lights.fill(s); return true; })) return; grown = performance.now(); draw(); hints?.touch(); const el = $('games').querySelector('[data-door=divan]'); el?.classList.add('born'); setTimeout(() => el?.classList.remove('born'), 1300); if (!scene() && $('play').hidden) talk(LINES.city.beacons); }, calm.matches ? 500 : 1700);
}
// ---- огоньки: правила lights.js, вид lights-view.js ----
// Выбрать, за кем лететь. Сам полёт на своей странице, выбор уходит туда вместе с миром
function beacons() {
  if (!ready || scene() || leaving) return; const list = db.change(s => Lights.fill(s)); if (!list.length) return void (location.href = 'divan/index.html'); if (!$('veil').hidden) shut(); town.shut(); note = null; lock(true); view.stop(); const q = Lights.shelf(db.s);
  LightsView.open({ list, who: Log.WHO, aim: q.aim, first: !q.n, skin: Planet.look(Ship.space(db.s).n), calm: calm.matches, pick: () => hints?.did('lights.pick'), go(id) { leaving = true; hints?.did('lights.fly'); db.change(s => Lights.aim(s, id)); location.href = 'divan/index.html'; }, shut() { lock(false); view.start(); draw(); $('slot').focus({ preventScroll: true }); } }); hints?.touch();
}
// Диван вернулся со спасёнными. В мире они уже живут, здесь сходят на берег по одному, и счётчик растёт с каждым
const CAN = { cart: 'возить песок', plan: 'чертить план', dig: 'копать', clay: 'месить глину', plank: 'носить доски', nail: 'забивать гвозди', saw: 'пилить', hold: 'держать стены', paint: 'красить крышу', climb: 'лазать по крыше', level: 'следить, чтобы ровно', shine: 'светить' };
function ferry() {
  const keys = Lights.waiting(db.s).filter(k => db.s.residents.some(r => r.k === k)); if (!Lights.waiting(db.s).length) return 0; db.change(Lights.meet); if (!keys.length || !view) return 0; aboard = keys.length; document.body.classList.add('riding'); const P = TOWN.HEARTH.sofa; lull = Math.max(lull, performance.now() + 5200 + keys.length * 600); view.fly(P.x - 90, P.y - 70, Math.max(view.min, .78), calm.matches ? 0 : 1);
  life.list.filter(a => a.hero && !['work', 'in', 'yard'].includes(a.st) && !a.ride && !a.train).forEach((a, i) => { life.leave(a); a.say = null; Object.assign(a, { st: 'walk', pts: [[P.x - 214 - i * 44, P.y + 52 + i % 2 * 34]], to: life.close(P), at: life.close(P), then: 'idle', plot: null, job: null, spot: null, t: 0 }); const d = Math.hypot(a.x - P.x, a.y - P.y); if (calm.matches || d > 520) { [a.x, a.y] = a.pts[0]; a.st = 'idle'; a.pts = []; a.t = 9; } }); // герои выходят встречать
  LightsView.Ferry.start(view, keys, { calm: calm.matches, off(k) {
    aboard = Math.max(0, aboard - 1); const i = keys.indexOf(k); let a = life.list.find(a => a.k === k); if (!a) { life.pool = life.pool.filter(q => q !== k); const j = life.list.length >= TOWN.CFG.SHOWN ? life.list.findIndex(a => !a.hero && !a.mate && !keys.includes(a.k)) : -1; if (j >= 0) { life.drop(life.list[j]); life.pool.push(life.list[j].k); life.list.splice(j, 1); } life.enter(k, false); a = life.list.at(-1); }
    life.leave(a); Object.assign(a, { x: P.x - 100 + i % 4 * 54, y: P.y + 40 + (i >> 2) * 30 + i % 2 * 8, st: 'idle', then: null, pts: [], t: 12, z: 0, moving: false, hop: 2.4, fresh: 0, plot: null, dir: -1 }); a.at = life.close(a); view.confetti(a.x, a.y - 60); chime('home'); draw(); const f = $('folk'); f.classList.remove('up'); void f.offsetWidth; f.classList.add('up'); $('live').textContent = `Спасено: ${saved1(db.s)}`;
  }, done() {
    aboard = 0; draw(); life.party(null, P, TALK.met); view.shout('ДОМА!', P.x - 120, P.y - 190, 1.5); const k = keys[0], w = TOWN.CFG.STAGES.flatMap((_, i) => TOWN.workOf(k, i))[0], t = Town.shelf(db.s), go = !t.built.length && !t.site ? 'Построим дом?' : t.site ? 'Где стройка?' : 'Кому помочь?'; setTimeout(() => { document.body.classList.remove('riding'); if (!document.hidden && !scene() && $('veil').hidden && $('play').hidden) town.brief([{ who: 'kisel', text: keys.length > 1 ? 'Проходите. Чай горячий.' : 'Садись к самовару. Чай горячий.', face: 'warm' }, { who: k, name: 'Новенький', text: `Я умею ${CAN[w.id]}. ${go}` }]); }, calm.matches ? 300 : 1500);
  } }); return keys.length;
}
// Вернулись в город: досчитать стройку, встретить новеньких
function back() { entered = true; lull = Math.max(lull, performance.now() + 2000); const away = passed() > 20000 || !ready; db.change(s => { Tales.land(s); slept ||= Tales.slept(s, now()); Tales.leave(s, now()); Tales.sweep(s); }); const crowd = move(), list = (db.change(s => { Ship.land(s, now()); Unlock.land(s); Unlock.skip(s); Scout.land(s); Rubble.land(s); Log.land(s); Dawn.land(s); Quest.land(s); Log.tick(s); }), advance()), daily = today(); db.change(s => { Monster.arrive(s, now()); Monster.call(s, now()); }); finds(); const up = Quest.news(db.s, goal()); if (up) { gained = up; gainT = performance.now() + 2600; lull = Math.max(lull, gainT); } if (isOpen('divan')) db.change(s => Lights.fill(s)); const crew = ferry(); draw(); home1?.march(); events(crew ? list.filter(e => e.t !== 'folk') : list, away); if (crowd) welcome(crowd); draw(); if (Dawn.step(db.s) === 'light') reveal(); greet(daily, !list.length && !crowd); }
// Старая деревня переезжает: один раз. Рывка стройке эта толпа не даёт, просто рук становится больше
const move = () => { const c = db.settle((s, c) => { const t = Town.shelf(s); if (t.folk) t.folk += c.folk.length; }); if (c) fresh += c.folk.length; return c; };
function welcome(c) {
  const [x, y] = TOWN.NODES[TOWN.GATE], n = c.folk.length, bag = c.socks ? ` В чемоданах ${plural(c.socks, SOCKS)}` : ''; view.fly(x - 40, y - 60, Math.max(.75, view.min), 1.2); view.shout('ДОДИКИ ПРИШЛИ!', x, y - 190);
  tell(n ? `Старая деревня переехала: ${n}` : 'Старая деревня переехала', `${n ? 'Остальные додики передумали на трапе.' : 'Все эти лица тут уже живут.'}${bag}`, n ? monURL(World.toMon(c.folk[0])) : pic('🧦'), 12, () => arrived(c));
}
function arrived(c) {
  show(`${head('Додики пришли!')}<p>В старой деревне накопилось ${plural(c.pop, ['додик', 'додика', 'додиков'])}. ${c.folk.length ? `Дошли ${c.folk.length}, остальные зашли в шкаф и остались.` : 'Все они уже живут тут под другими именами.'}</p>
  ${c.folk.length ? `<ul class="album">${c.folk.map(k => `<li><button type="button" data-who="${k}" aria-label="${label(k)}"><img src="${monURL(World.toMon(k))}" alt="">новый</button></li>`).join('')}</ul>` : ''}${c.socks ? `<p>Энергия свалялась в носки: <b>+${c.socks}</b></p>` : ''}`, $('slot'));
}
setInterval(() => { if (ready && !document.hidden && $('play').hidden) { ticks(); if (Dawn.look(db.s, now(), passed())?.p >= 1) { const l = advance(); draw(); events(l); } } }, 200); // цифры не пропускают секунду и везде одинаковые
setInterval(() => { // раз в секунду часы и полоска, запись раз в 10 секунд или когда пора сменить стадию
  if (!ready || Splash.on || Battle.on || RareShow.on || !entered || scene() || document.hidden || !$('play').hidden) return; const s = db.s, w = Town.look(s, now(), passed());
  const q = Ship.look(s, now(), passed()), t = Scout.shelf(s).trip, away1 = t && t.done < t.need, pull = !!Haul.look(s, now(), passed())?.id, boil = Samovar.look(s, now(), passed()); if ((w || q || away1 || pull || boil.up) && (w?.p >= 1 || q?.done >= 1 || away1 && !trekLeft() || pull && !haulLeft() || boil.up && !boil.left || performance.now() - saved > 10000)) { const list = advance(); if (list.length) { db.change(s => Monster.arrive(s, now())); events(list); draw(); } }
  if (seenDate !== World.today() || performance.now() - seenAt > 60000 || !Daily.shelf(s).date && Daily.active(db.s)) { const r = today(); if (r?.day) { draw(); if (Daily.shelf(db.s).used.length === 1) greet(r, false); } } else if (!unveil() && quiet() && !home1.busy && performance.now() > lull && !News.run({ out: comeOut, cleared, wonder, tale: gab, grow: sprout, herald, slick: meetSlick, stroll: () => home1.stroll(), found: () => performance.now() > calmT && found(), goal: speak, pals: chatter }, goal())) News.urgent(goal()) || told();
  if (!db.locked && Log.fresh(db.s) && $('veil').hidden && db.change(Log.tick)) draw(); if (want && !want.off && performance.now() < want.until && hints && !hints.guide.force) hints.guide.force = want.key; /* показываем, пока не тронут экран */ if (gained && performance.now() > gainT) gained = 0; if (voice?.on && !$('veil').hidden) voice.shut(); if (voice?.on && view.cheer) view.cheer.sec = Math.min(view.cheer.sec, view.cheer.t + .4); /* говорят: большое слово уходит */ paint(); slot(); meal.draw(); if (!$('veil').hidden && $('sheet').querySelector('.sam')) samCard(true); if (!$('veil').hidden && $('extra') && !$('sheet').querySelector('[data-boot]') && Town.look(s, now(), passed())?.free) works();
}, 1000);
document.addEventListener('visibilitychange', () => { if (!ready || Splash.on || !entered || !$('play').hidden) return; if (document.hidden) leave(); else if (!Battle.on && !scene()) back(); });
// Уходя, записываем сделанное. Достроенный дом и готовую деталь не трогаем: праздник будет, когда игрок вернётся
const leave = () => { db.reload(); db.change(s => Tales.leave(s, now())); const w = Town.look(db.s, now(), passed()), q = Ship.look(db.s, now(), passed()); db.change(s => { Scout.tick(s, now(), passed()); Haul.tick(s, now(), passed()); }); if ((w || q) && !(w?.p >= 1) && !(q?.done >= 1)) advance(); else db.change(s => { Till.tick(s, now(), passed()); Energy.tick(s, now(), passed()); }); };
addEventListener('pagehide', () => { if (ready && !Splash.on && entered && $('play').hidden) leave(); });
addEventListener('storage', e => { if (ready && $('play').hidden && (e.key === World.KEY || e.key === null)) { db.reload(); draw(); } }); addEventListener('pageshow', e => { if (e.persisted && Splash.on) Splash.close(); else if (e.persisted && ready && entered && !scene() && $('play').hidden) back(); });
$('sockimg').src = pic('🧦'); TillView.load(); $('rare').firstElementChild.src = svgURL(Rare.svg); $('bumps').firstElementChild.src = Depart.knob(); $('dailyimg').src = Fridge.img('fridge'); draw();
// Под заставкой город уже рисуется и живёт, но стройку не досчитывает и ничего не празднует: всё это делает back(), когда она ушла
lock(Splash.on); Splash.after = () => { if (Crash.on || Start.on) return; lock(false); if (ready && $('play').hidden) due() ? story(false) : landing() ? arrive() : back(); }; Splash.show();
const font = Promise.race([document.fonts?.load('500 15px Rubik').catch(() => 0), new Promise(ok => setTimeout(ok, 2500))]); // шрифт завис: город открывается и без него
Promise.all([TownView.load(), font]).then(() => { view = new TownView.View($('map'), life, ON, safe); ready = true; voice = QuestView.Voice(town); home1 = ShipView.start({ db, life, view: () => view, calm: () => calm.matches, mute: () => Monster.shelf(db.s).mute === true, setMute: v => db.change(s => { Monster.shelf(s).mute = v; }), advance, draw, events, mend, fit, fly, stars: () => sky(), spark, put: putUp, far: () => isOpen('scout') ? atlas(null, 'wreck') : toPile(), tell, show: h => show(h, $('slot')), hide: () => { $('veil').hidden = true; }, shut, shop: (plot, want) => shop(plot, false, want), unwrap, site, home, ticks, hints: () => hints, next: () => { const b = nextHouse(db.s), p = b && close(); return p ? { id: b.id, plot: p.id } : null; } });
  hints = Show.start({ db, scenes: () => Teach.scenes({ db, view, life, cut: w => cut(db.s, w), note: () => !!note, place: pointer, want: () => want && performance.now() < want.until ? want : null, goal: () => note ? null : goal() }), busy }); if (Splash.on) { draw(); if (Splash.story && due()) { view.start(); story(false); } else { view.start(); Splash.city(); } } else route(); if (!location.hash) document.body.classList.add('on'); FurText.warm(['ГОРОД', 'МОХНАТИКОВ', 'ПОСТРОИЛИ!', 'ПРИКРУТИЛИ!', 'ЦЕЛЫЙ!', 'ДОДИКИ', 'ПРИШЛИ!', 'СУНДУК!', 'Р-Р-Р!', 'ПОДРУЖИЛИСЬ!', ...MONSTER.LIST.map(m => m.cry).filter(Boolean), 'КОРАБЛЬ!', 'ВСТАЛО!', 'СОБРАЛИ!', ...Quest.FIRST.concat(Quest.AGAIN, Quest.PEACE).map(c => c.cry).filter(Boolean)]); });
globalThis.CITY = { db, life, get hints() { return hints; }, get view() { return view; }, get ship() { return home1; }, refresh: () => back(), tale: id => tale(id, { again: true }), secret: id => secret(id || Seam.due(db.s), !!id) }; // для проверок из консоли
}
