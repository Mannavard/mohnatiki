// Экран корабля: капсулы, кровати, пробуждение и переселение. Правила в ship.js, картинки в pods-art.js, первое пробуждение крупно в wake.js.
// Сверху вниз: сколько спит и сколько свободных кроватей, капсулы, снизу одна жёлтая кнопка. Между кроватями и капсулами ремонт: yard-view.js. Что делает жёлтая кнопка, решает next.js.
const ShipView = (() => {
  const $ = id => document.getElementById(id), pick = a => a[Math.floor(Math.random() * a.length)], mon = k => monURL(World.toMon(k)), sr = t => `<span class="sr">${t}</span>`, many = (n, src, cls = '') => `<img src="${src}" alt="" class="${cls}">`.repeat(Math.max(0, n));
  const name = k => World.TRAITS.map((t, i) => `${t[0]}: ${t[1][k[i]]}`).join(', '), note = k => SHIP.SAY.note[parseInt(k, 3) % SHIP.SAY.note.length];
  const house = id => svgURL(HOUSE[id]);
  // Спящие лица в ряд, остальные числом
  const faces = (list, top) => `${list.slice(0, top).map(k => `<img src="${Pods.face(k)}" alt="">`).join('')}${list.length > top ? `<b>+${list.length - top}</b>` : ''}`;
  // Дом в списке построек: сколько в нём кроватей и кого из спящих он заберёт
  function offer(s, b) { if (!Ship.found(s)) return ''; const who = Ship.guests(s, b.id); return `<span class="seats"><i><img src="${Pods.bed}" alt="Кроватей:">${b.seats}</i>${who.length ? `<span class="wait">${sr(`Заселятся с корабля: ${who.length}`)}${faces(who, 4)}</span>` : ''}</span>`; }
  // Дом изнутри: кто из разбуженных где спит и какие кровати свободны
  function inside(s, id) {
    if (!Ship.found(s)) return ''; const list = Ship.rooms(s), i = list.findIndex(r => r.b === id), r = list[i]; if (!r) return ''; const from = list.slice(0, i).reduce((n, x) => n + x.used, 0), who = Ship.shelf(s).up.slice(from, from + r.used), all = r.seats + (r.cots || 0), cots = r.cots ? Ship.shelf(s).up.slice(from + r.used, from + r.used + r.cots) : [];
    const cell = (k, cot) => `<li class="${k ? 'on' : ''}"><img src="${cot ? Pods.cot : k ? Pods.busy : Pods.bed}" alt="">${k ? `<img class="in" src="${mon(k)}" alt="">` : ''}</li>`, free = all - who.length - cots.length, call = free > 0 && Ship.asleep(s).length > 0;
    return `<section class="rooms">${sr(`Кроватей ${all}, свободно ${free}`)}<ul>${Array.from({ length: r.seats }, (_, j) => cell(who[j])).join('')}${Array.from({ length: r.cots || 0 }, (_, j) => cell(cots[j], true)).join('')}</ul>${call ? `<button type="button" data-ship>${faces(Ship.asleep(s), 3)}<span>Позвать с корабля</span></button>` : ''}</section>`;
  }

  // ---- окно ----
  function strip(s, mute) {
    const b = Ship.beds(s), n = Ship.asleep(s).length, pics = b.free ? many(Math.min(b.free, 4), Pods.bed) : b.all ? many(Math.min(b.all, 3), Pods.busy, 'full') : many(1, Pods.none);
    return `${n ? `<span class="ber"><img src="${Pods.face(Ship.asleep(s)[0])}" alt=""><b>${n}</b>${sr(' спят на корабле')}</span><svg class="arr" viewBox="0 0 40 24" aria-hidden="true"><path d="M3 12H32M22 3L34 12L22 21"/></svg>` : ''}<span class="ber to ${b.free ? 'free' : 'zero'}"><b>${b.free}</b>${sr(` свободных кроватей, всего ${b.all}`)}<span class="row">${pics}</span></span><button type="button" class="chip" data-mute aria-label="${mute ? 'Включить звук' : 'Выключить звук'}"><img src="${svgURL(ICON[mute ? '🔇' : '🔊'])}" alt=""></button>`;
  }
  const pod = (k, st, i) => `<li><button type="button" class="pod ${st}" data-pod="${k}" style="--d:${-(i * 7 % 10) / 3}s;--c:${['#ff8fc0', '#6cc6f5', '#ffcb3d'][k[0]]}" ${st === 'up' ? 'disabled' : ''} aria-label="${st === 'z' ? `Спит. Станет мохнатиком: ${name(k)}` : st === 'up' ? 'Капсула пуста: уже в городе' : 'Капсула пуста: вышел во сне сам'}"><span class="win"><img class="who" src="${st === 'z' ? Pods.face(k) : Pods.gone}" alt="" loading="lazy"><i class="lid"></i></span>${st.startsWith('walk') ? `<span class="note">${note(k)}<img src="${Pods.feet}" alt=""></span>` : ''}<img class="tag" src="${mon(k)}" alt="" loading="lazy"></button></li>`;
  // next: { id, plot } следующий дом или null. site: стройка идёт. wait: готовый дом под одеялом
  const thing = id => `<img class="pp" src="${PartsArt.icon(id)}" alt="">`, mend = id => `<button type="button" class="go" data-mend="${id}">${thing(id)}${Kit.hop('Чиним!')}<span class="sum"><img src="${svgURL(ICON['🧦'])}" alt="Носки:">${Ship.cost(World.open().s, SHIP.part(id)).toLocaleString('ru')}</span></button>`;
  // Корабль цел, но дела в городе ещё есть: лететь можно и сейчас, маленькой кнопкой рядом с главной
  const foot = (s, q) => (Next.sail(s) && Next.step(s).do !== 'fly' ? `<button type="button" data-fly class="side" aria-label="Лететь в космос"><img src="${PartsArt.icon('button')}" alt=""><em>Отлёт</em></button>` : '') + main(s, q);
  function main(s, { next, site, wait }) {
    const step = Next.step(s), at = YardView.sel(s), n = Ship.asleep(s).length, b = Ship.beds(s); if (step.do === 'haul') return `<button type="button" class="go" data-put><img class="pp" src="${HaulView.icon(Haul.waiting(s)[0])}" alt="">${Kit.hop('Ставим!')}</button>`; if (step.do === 'fit') return `<button type="button" class="go" data-fit="${step.p}">${thing(step.p)}${Kit.hop('Ставим!')}</button>`; if (step.do === 'mend') return mend(YardView.state(s, at) === 'hot' ? at : step.p); if (step.do === 'fly') return `<button type="button" class="go" data-fly>${Kit.hop('Заводим!')}</button>`; if (step.do === 'stars') return `<button type="button" class="go" data-stars><img class="pp" src="${Depart.sock(Ship.stripes(s).length)}" alt="">${Kit.hop('Нужен носок')}</button>`; if (!n) return ''; const plus = id => `<img class="hs" src="${house(id)}" alt=""><span class="plus"><b>+${TOWN.build(id).seats}</b><img src="${Pods.bed}" alt="кроватей"></span>`;
    if (b.free) { const q = Math.min(n, b.free); return `<button type="button" class="go" data-up>${Kit.hop('Подъём!')}${q > 1 ? `<b class="x">×${q}</b>` : ''}</button>`; }
    const cot = Ship.space(s).rare >= SHIP.RARE.COT ? `<button type="button" data-cot aria-label="Раскладушка: одна кровать за ${SHIP.RARE.COT} ${Rare.acc}"><img src="${Pods.cot}" alt=""><i class="pay"><img src="${svgURL(Rare.svg)}" alt="">${SHIP.RARE.COT}</i></button>` : '';
    const word = t => cot ? sr(t) : Kit.hop(t); // рядом с раскладушкой хватает картинки
    const big = wait ? `<button type="button" class="go" data-house="open">${plus(wait.b)}${word('Открыть')}</button>` : site ? `<button type="button" data-knit data-house="site">${cot ? `<img class="hs" src="${house(site.b)}" alt="${TOWN.build(site.b).name}">` : plus(site.b)}<em data-left></em></button>` : next ? `<button type="button"${step.do === 'build' ? ' class="go"' : ''} data-house="shop">${plus(next.id)}${word('Строим!')}</button>` : '';
    return cot + big;
  }
  function html(s, o) {
    const walk = Ship.walkers(s), fresh = walk.slice(Ship.shelf(s).seen), old = walk.slice(0, Ship.shelf(s).seen), rows = [...fresh.map(k => [k, 'walk new']), ...Ship.asleep(s).map(k => [k, 'z']), ...old.map(k => [k, 'walk']), ...Ship.shelf(s).up.map(k => [k, 'up'])];
    return `<h2 id="st">${SHIP.NAME.ship}</h2><div class="berths">${strip(s, o.mute)}</div><section class="yard" aria-label="Ремонт">${YardView.html(s, Next.step(s).do)}</section>${Ship.asleep(s).length ? '' : `<p class="awake">${rows.length ? 'Все проснулись!' : 'Тут никого. Все уже в городе!'}</p>`}<ul class="pods">${rows.length ? rows.map(([k, st], i) => pod(k, st, i)).join('') : [...'012'].map(c => pod(c + c + c + c, 'up', +c)).join('')}</ul><div class="foot bunks">${foot(s, o)}</div>`;
  }

  // ---- работа ----
  // o: { db, life, view(), calm(), mute(), setMute(v), advance(), draw(), events(list), mend(id), fit(id), fly(), spark(), tell(...), show(html), shut(), shop(plot, house), unwrap(id), site(), home(id, plot), next(), hints() }
  function start(o) {
    const { db, life } = o, sheet = $('sheet'), V = Wake.Sound; let pend = [], later = [], yard = null, left = 0, open_ = false, auto = 0, fin = 0;
    const state = () => { const s = db.s; return { mute: o.mute(), next: o.next(), site: Town.shelf(s).site, wait: Town.waiting(s)[0] }; }, on = () => open_ && !$('veil').hidden && !!sheet.querySelector('.pods');
    function open() {
      const s = db.s; if (!Ship.shelf(s).asleep || !Ship.found(s)) return; if (!Ship.bunk(s)) return o.far(); /* спальню ещё не притащили: корабль смотрят на карте */ V.mute(o.mute()); if (Ship.asleep(s).length && Ship.beds(s).free) o.hints()?.did('city.ship'); const body = html(s, state()), n = Ship.walkers(s).length; if (Ship.shelf(s).seen !== n || Ship.shelf(s).told !== n) db.change(s => { const h = Ship.shelf(s); h.seen = h.told = n; });
      o.show(body); sheet.classList.add('ship'); open_ = true; yard?.stop(); yard = YardView.run(sheet.querySelector('.yard'), () => ({ s: db.s, yard: o.view().yard || { parts: [] } }), o.calm); o.ticks(); if (innerHeight <= 480 && Next.step(s).do !== 'up') sheet.scrollTop = sheet.querySelector('.yard').offsetTop - 6; // на низком экране сразу ремонт
    }
    // Камера к кораблю и сразу экран: одно нажатие, откуда бы ни нажали
    let going = 0; function go() { if (going) return; if (Ship.found(db.s) && !Ship.bunk(db.s)) return o.far(); const v = o.view(); near(); going = setTimeout(() => { going = 0; if ($('play').hidden && $('veil').hidden) open(); }, o.calm() ? 0 : Math.hypot(v.cam.x - 760, v.cam.y - 1330) < 260 ? 120 : 620); }
    const near = (sec = .55, side = 0) => { const v = o.view(), k = v.on.keep(), room = innerHeight - k.top - k.floor, z = Math.min(1, Math.max(.5, Math.min(innerWidth / 600, room / 400))); v.fly(TOWN.WRECK.x - 12 + side, TOWN.WRECK.y - 104 + ((k.floor - k.bottom) / 2 - (k.top - v.safe().top) / 2) / z, z, sec); }; // весь корабль и бригада перед ним между шапкой и кнопками
    const mending = () => { const q = sheet.querySelector('.yard'), y = sheet.scrollTop; if (!q) return; const cv = q.querySelector('canvas'); q.innerHTML = YardView.html(db.s, Next.step(db.s).do); if (cv) q.querySelector('canvas').replaceWith(cv); sheet.scrollTop = y; };
    function refresh() { if (!on()) return; mending(); sheet.querySelector('.berths').innerHTML = strip(db.s, o.mute()); sheet.querySelector('.bunks').innerHTML = foot(db.s, state()); o.ticks(); }
    const wiggle = el => el?.animate?.([{ rotate: '0deg' }, { rotate: '-4deg' }, { rotate: '4deg' }, { rotate: '-2deg' }, { rotate: '0deg' }], { duration: o.calm() ? 0 : 360 });
    function wake(list) {
      if (!list.length) return; const first = !(db.s.total?.woken > 0), was = o.advance(), plots = Ship.way(db.s, list.length), r = db.change(s => Ship.wake(s, list, Date.now())); later.push(...was); if (!r) return refresh();
      later.push(...r.events); pend.push(...list.map((k, i) => ({ k, plot: plots[i] }))); o.hints()?.did('city.pod'); o.draw(); clearTimeout(auto);
      if (first) { const k = list[0]; o.hide(); open_ = false; return Wake.play({ k, calm: o.calm(), says: [SHIP.SAY.woke[0], SHIP.SAY.fluff[0]], done: march }); }
      const step = o.calm() ? 0 : 130; list.forEach((k, i) => setTimeout(() => { const p = sheet.querySelector(`[data-pod="${k}"]`); if (!p || !on()) return; p.disabled = true; p.className = 'pod out'; p.setAttribute('aria-label', 'Проснулся'); p.querySelector('.win').insertAdjacentHTML('beforeend', `<i class="poof"></i><img class="fur" src="${mon(k)}" alt="">`); p.querySelector('.who').src = Pods.gone; V.play('puff', i); if (list.length < 4 || !i) p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, i * step));
      refresh(); if (!Ship.beds(db.s).free || !Ship.asleep(db.s).length) auto = setTimeout(() => { if (on()) o.shut(); }, list.length * step + 1250); // будить больше некого или некуда: пора бежать домой
    }
    // Окно закрыли: разбуженные выходят из пробоины и бегут по домам
    function march() {
      clearTimeout(auto); open_ = false; if (!pend.length) return; const list = pend; pend = []; const v = o.view(), lead = list[0].k; left = list.length; near(.5, 100); life.depart(list, o.calm() ? .1 : .7); o.draw(); $('live').textContent = `Идут домой: ${list.length}`;
      v.follow(() => life.list.find(a => a.k === lead), o.calm() ? 0 : 1.5); clearTimeout(fin); fin = setTimeout(() => settle(list), 20000);
      life.home = a => { const i = list.findIndex(x => x.k === a.k); if (i < 0) return; v.glow[a.plot] = v.time; if (left > list.length - 3) V.play('home'); if (!--left) settle(list); };
    }
    function settle(list) {
      clearTimeout(fin); life.home = null; left = 0; const ids = [...new Set(list.map(x => x.plot))], h = Town.shelf(db.s).built.find(x => x.plot === ids[0]), ev = later; later = []; if (!$('play').hidden || $('veil').hidden === false) return ev.length && o.events(ev);
      if (h) o.tell(list.length > 1 ? `Заселились: ${list.length}` : 'Заселился!', ids.length > 1 ? 'Окна горят. Кто-то уже храпит' : TOWN.build(h.b).name, mon(list[0].k), 6, () => o.home(h.b, h.plot)); if (ev.length) setTimeout(() => { o.events(ev); o.draw(); }, h ? 3000 : 0);
    }
    sheet.addEventListener('click', e => {
      if (e.target.closest('[data-ship]')) return open(); if (!on()) return; const at = q => e.target.closest(q);
      const p = at('.pod'); if (p && !p.disabled) { if (!p.classList.contains('z')) return wiggle(p); if (Ship.beds(db.s).free) return wake([p.dataset.pod]); V.play('no'); wiggle(p); wiggle(sheet.querySelector('.to')); wiggle(sheet.querySelector('.bunks .go,.bunks [data-house]')); $('live').textContent = 'Нет свободной кровати. Нужен следующий дом'; return; }
      const spot = at('.dock') ? yard?.hit(e) : at('[data-part]')?.dataset.part; if (spot) { YardView.pick(spot); refresh(); sheet.querySelector(`[data-part="${spot}"]`)?.focus({ preventScroll: true }); return; }
      const m = at('[data-mend]'); if (m) { V.play('work'); YardView.pick(null); return o.mend(m.dataset.mend); } const f = at('[data-fit]'); if (f) { YardView.pick(null); return o.fit(f.dataset.fit); } if (at('[data-put]')) return o.put(); if (at('[data-fly]')) return o.fly(); if (at('[data-stars]')) return o.stars(); 
      if (at('[data-spark]')) { if (o.spark()) V.play('idea'); else { V.play('no'); wiggle(at('[data-spark]')); $('rare').animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: o.calm() ? 0 : 400 }); } return refresh(); }
      const w = at('[data-way]'); if (w) { const h = SHIP.part(w.dataset.way).house; if (Town.shelf(db.s).site) { o.shut(); return o.site(); } const q = state(); if (q.wait) { o.shut(); return o.unwrap(q.wait.b); } if (q.next) { open_ = false; o.shop(q.next.plot, h); } return; }
      if (at('[data-up]')) return wake(Ship.asleep(db.s).slice(0, Ship.beds(db.s).free));
      if (at('[data-mute]')) { o.setMute(!o.mute()); V.mute(o.mute()); return refresh(); }
      if (at('[data-cot]')) { if (db.change(s => Ship.cot(s))) { V.play('bed'); $('live').textContent = 'Поставили раскладушку. Одна кровать свободна'; } refresh(); return wiggle(sheet.querySelector('.to')); }
      const h = at('[data-house]'); if (!h) return; o.hints()?.did('city.beds'); const t = h.dataset.house, q = state(); if (t === 'open' && q.wait) { o.shut(); o.unwrap(q.wait.b); } else if (t === 'site') { o.shut(); o.site(); } else if (q.next) { open_ = false; o.shop(q.next.plot); }
    });
    // Кто вышел во сне сам: сказать один раз, когда на карте тихо
    function stroll() {
      if (Ship.walkers(db.s).length <= Ship.shelf(db.s).told) return false; const list = db.change(s => Ship.news(s)); if (!list.length) return false;
      o.tell(list.length > 1 ? `Вышли во сне сами: ${list.length}` : 'Вышел во сне сам', list.length > 1 ? 'Капсулы пусты. Одеяла тёплые' : pick(SHIP.SAY.walker), mon(list.at(-1)), 8, go); return true;
    }
    return { near, sound(k) { V.mute(o.mute()); V.play(k); }, open, go, march, stroll, refresh, wake, get out() { return pend.map(x => x.k); }, get busy() { return Wake.on || left > 0; }, stop() { yard?.stop(); Wake.stop(); clearTimeout(auto); clearTimeout(going); going = 0; } };
  }
  return { start, html, offer, inside, strip, foot };
})();
