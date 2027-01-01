// Экран перед отлётом, звёздная карта и чудеса: разметка и удержание кнопки. Правила в ship.js, слова в ship-config.js, сцена в sail.js.
// Depart.sheet(s): две кучи, шишки, скорость, тень чуда, что ещё прибавит, если остаться. Depart.hold(корень, { on, hum, done }): кнопку надо подержать.
// Depart.sky(s, photo): звёздная карта. Depart.feats(s): пять дверей.
const Depart = (() => {
  const HOLD = 1400, B = SHIP.BUMPS, mon = k => monURL(World.toMon(k)), sr = t => `<span class="sr">${t}</span>`, num = n => n.toLocaleString('ru'), sock = () => svgURL(ICON['🧦']), made = {};
  const plural = (n, [a, b, c]) => { const d = n % 10, h = n % 100; return `${num(n)} ${d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c}`; };
  const HOUSES = ['дом', 'дома', 'домов'], FOLK = ['житель', 'жителя', 'жителей'], BUMP = SHIP.NAME.bumps, speed = k => k.toLocaleString('ru', { maximumFractionDigits: 1 });
  // Картинка, нарисованная кистями корабля
  function pic(id, w, h, f) { if (made[id]) return made[id]; const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return made[id] = c.toDataURL(); }
  const knob = () => pic('knob', 120, 110, g => { g.translate(60, 88); g.scale(4.7, 4.7); CrashArt.knob(g, 0, 0, 1, 0); });
  const ship = () => pic('ship', 560, 300, g => { g.translate(276, 186); g.scale(.62, .62); CrashArt.body(g, 1, true, { parts: SHIP.PARTS.map(p => p.id), ready: true }); });
  const button = () => pic('button', 180, 180, g => { g.translate(90, 90); CrashArt.sewn(g, 0, 0, 1.5, 0); });
  const house = id => svgURL(HOUSE[id]), beast = () => pic('beast', 200, 220, g => { g.translate(100, 208); g.scale(.46, .46); BeastArt.draw(g, { f: BeastArt.MOOD.smile, t: 0, look: [0, 0], arms: [[-176, -96], [150, -330]], still: true }); });
  // Тени чудес: пять силуэтов. Открытое того же вида, но цветное
  const SHAPE = {
    pals: 'M8 88V46L30 24L52 46V88ZM68 88V46L90 24L112 46V88ZM50 62Q60 78 70 62L66 56Q60 64 54 56Z', ears: 'M56 20Q56 8 66 10Q74 14 64 24V34L106 56H14L56 34ZM24 58Q14 94 30 96Q44 92 38 58ZM54 58Q46 104 60 106Q76 104 68 58ZM82 58Q78 92 92 96Q106 94 98 58Z',
    parcel: 'M14 42L60 26L106 42V92L60 108L14 92ZM48 26Q30 4 40 8Q54 8 60 24Q68 6 80 8Q90 6 72 28Z', rider: 'M22 104Q8 60 30 38L22 14L44 28Q60 20 76 28L98 14L90 38Q112 60 98 104Z', choice: 'M8 104V40Q8 24 22 24Q36 24 36 40V104ZM46 104V30Q46 14 60 14Q74 14 74 30V104ZM84 104V40Q84 24 98 24Q112 24 112 40V104Z',
  }, TINT = { pals: '#ff7fb0', ears: '#ffcb3d', parcel: '#e0a868', rider: '#1fa996', choice: '#6cc6f5' };
  const shade = (id, open) => `<svg class="shade${open ? ' open' : ''}" viewBox="0 0 120 116" aria-hidden="true"><path d="${SHAPE[id]}" fill="${open ? TINT[id] : '#33253f'}" stroke="#33253f" stroke-width="5" stroke-linejoin="round"/>${open ? '' : '<g fill="#fff"><circle cx="48" cy="62" r="7"/><circle cx="72" cy="62" r="7"/></g><g fill="#33253f"><circle cx="50" cy="63" r="3"/><circle cx="74" cy="63" r="3"/></g>'}</svg>`;

  const door = id => svgURL(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 116"><path d="${SHAPE[id]}" fill="${TINT[id]}" stroke="#33253f" stroke-width="5" stroke-linejoin="round"/></svg>`);

  // ---- перед отлётом ----
  const WHY = { fly: () => knob(), house: () => house('box'), folk: () => mon('1012'), friend: beast, socks: sock }, WORDS = { fly: 'за сам полёт', house: 'за дома', folk: 'за жителей', friend: 'за дружбу с Ужасием', socks: 'за носки' };
  function wait(s, p) { // чего ещё можно дождаться
    const line = { house: q => [`Построить ещё ${plural(q.need, HOUSES)}`, house('yarn')], friend: () => ['Подружиться с Ужасием', beast()], folk: q => [`Позвать ещё ${plural(q.need, FOLK)}`, mon('2201')], socks: q => [`Накопить ещё ${num(q.need)} носков`, sock()] };
    return p.more.length ? `<section class="stay"><h3>Можно пожить ещё. Прибавит:</h3><ul>${p.more.map(q => { const [t, i] = line[q.id](q); return `<li><img src="${i}" alt=""><span>${t}</span><b class="plus1">+${q.n}<img src="${knob()}" alt="${plural(q.n, BUMP)}"></b></li>`; }).join('')}</ul></section>` : '<section class="stay"><h3>Больше шишек тут уже не набить. Но суп ещё есть</h3></section>';
  }
  function sheet(s) {
    const p = Ship.promise(s), t = Town.shelf(s), rest = s.residents.filter(r => !World.HEROES.some(h => World.toKey(h.m) === r.k)), rolls = p.rolls, row = (i, n, a) => `<i><img src="${i}" alt="${a}">${n}</i>`, all = p.bumps.all, k = p.was / p.will;
    const pile = t.built.slice(-4).map(b => `<img src="${house(b.b)}" alt="">`).join(''), faces = [1, 5, 9, 14].map(i => rest[i % Math.max(1, rest.length)]).filter((r, i, a) => r && a.indexOf(r) === i).map(r => `<img src="${mon(r.k)}" alt="">`).join('');
    return `<h2 id="st">Летим на «${p.to}»?</h2>
    <div class="heaps"><section class="ours"><h3>С нами</h3><div class="pile"><img class="hull" src="${ship()}" alt=""><span class="crew3">${World.HEROES.map(h => `<img src="${monURL(h.m)}" alt="${h.name}">`).join('')}</span></div><p class="nums">${row(sock(), num(p.bag), 'Носки:')}${rolls ? row(svgURL(Rare.svg), '×' + rolls, Rare.count(rolls)) : ''}</p></section>
    <section class="theirs"><h3>Колонии</h3><div class="pile town">${pile}<span class="crowd">${p.friend ? `<img class="big" src="${beast()}" alt="Ужасий">` : ''}${faces}</span></div><p class="nums">${row(house('box'), p.built, 'Дома:')}${row(mon('1012'), p.folk, 'Жители:')}${row(sock(), num(p.left), 'Носки:')}</p></section></div>
    <section class="gain"><div class="sum1"><img src="${knob()}" alt=""><b>+${all}</b><span>${plural(all, BUMP).replace(/^\S+ /, '')}</span></div>
      <div class="race"><p>Строим <b>в ${speed(p.will)}&nbsp;раза быстрее</b></p><span class="lane"><em>${p.was > 1 ? 'Сейчас' : 'Тут было'}</em><i style="--k:1"></i></span><span class="lane new"><em>Там будет</em><i style="--k:${k.toFixed(3)}"></i></span></div><ul>${p.bumps.list.map(q => `<li title="${WORDS[q.id]}"><img src="${WHY[q.id]()}" alt="${WORDS[q.id]}:"><b>${q.n}</b></li>`).join('')}</ul></section>
    ${p.feat ? `<section class="door1">${shade(p.feat.id)}<p><b>И одно новое чудо</b>${p.feat.hint}</p></section>` : ''}
    ${wait(s, p)}
    <details class="whole"><summary>Весь список, до последнего носка</summary><div><h4>С нами</h4><ul>${SHIP.KEEP.map(x => `<li>${x}</li>`).join('')}<li>Носки: ${num(p.bag)}, больше в узелок не лезет</li></ul><h4>Колонии</h4><ul>${SHIP.LEAVE.map(x => `<li>${x}</li>`).join('')}</ul><h4>Заново</h4><ul>${SHIP.AGAIN.map(x => `<li>${x}</li>`).join('')}</ul></div></details>
    <div class="launch"><button type="button" data-stay>Остаёмся</button><button type="button" class="go" data-launch aria-describedby="holdtip"><i class="fill"></i><img src="${button()}" alt=""><span class="lbl">${Kit.hop('Держи!')}</span></button><p id="holdtip" role="status">Держи, пока не взлетим</p></div>`;
  }
  // Кнопка «Не падать»: держать HOLD мс пальцем, мышью, пробелом или Enter. Отпустил раньше: ничего не было. Помощник без удержания (чтение с экрана): два нажатия подряд
  function hold(root, { done, hum, calm }) {
    const b = root.querySelector('[data-launch]'), fill = b.querySelector('.fill'), tip = root.querySelector('#holdtip'), first = tip.textContent; let t0 = 0, raf = 0, over = false, armed = 0, sound = null;
    const paint = q => { fill.style.width = q * 100 + '%'; if (!calm) root.style.translate = q ? `${Math.sin(performance.now() / 19) * q * 3}px ${Math.cos(performance.now() / 23) * q * 2}px` : ''; };
    function tick() { if (!t0) return; if (!b.isConnected || document.hidden) return up(); const q = Math.min(1, (performance.now() - t0) / HOLD); paint(q); if (q >= 1) return fire(); raf = requestAnimationFrame(tick); }
    function fire() { if (over) return; over = true; t0 = 0; off(); paint(0); sound?.(); b.disabled = true; done(); }
    function down() { if (t0 || over || b.disabled) return; t0 = performance.now(); b.classList.add('held'); tip.textContent = 'Держи, держи…'; sound = hum?.(); tick(); }
    function up() { if (!t0) return; t0 = 0; cancelAnimationFrame(raf); paint(0); b.classList.remove('held'); sound?.(); sound = null; tip.textContent = 'Не улетели. Держи дольше'; }
    b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); b.focus({ preventScroll: true }); try { b.setPointerCapture(e.pointerId); } catch (_) {} down(); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(k, up); b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('keydown', e => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (!e.repeat) down(); }); b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); up(); } });
    b.addEventListener('click', e => { if (e.detail || over || t0) return; if (performance.now() - armed < 6000 && performance.now() - armed > 400) return fire(); armed = performance.now(); tip.textContent = `${first}. Нажми ещё раз, чтобы улететь`; });
    const off = () => { b.classList.remove('held'); root.style.translate = ''; }; return off;
  }

  const soft = t => t.replace(/^(Некрутись|Посмотри|Ладноновое)(?=.)/, '$1<wbr>'); // длинное имя переносим там, где оно склеено

  // ---- звёздная карта ----
  // Посылка из колонии: сегодня шлёт одна, кнопка в её карточке, [data-parcel]
  function sky(s, photo) {
    const post = Parcel.ready(s) ? Parcel.look(s)?.i : -1, o = Ship.space(s), all = o.bumps, team = [1, 2, 3], n = o.worlds.length;
    return `<h2 id="st">Звёздная карта</h2><div class="brow"><span class="trio3">${World.HEROES.map((h, i) => `<canvas width="132" height="150" data-knobs="${i}"></canvas>`).join('')}</span><p><b>${plural(all, BUMP)}</b>Строим в ${speed(Ship.boost(all))} раза быстрее</p></div>
    <ul class="sky">${o.worlds.map((c, i) => [c, i]).reverse().sort((a, b) => (b[1] === post) - (a[1] === post)).map(([c, i]) => `<li><button type="button" data-world="${i}" aria-label="Навестить ${c.name}: ${plural(c.built.length, HOUSES)}, ${plural(Sail.stay(c).length, FOLK)}${c.friend ? ', Ужасий' : ''}"><span class="orb" data-orb="${i}"></span><b>${soft(c.name)}</b><span class="has"><i><img src="${house('box')}" alt="">${c.built.length}</i><i><img src="${mon('1012')}" alt="">${Sail.stay(c).length}</i>${c.friend ? `<i><img src="${beast()}" alt=""></i>` : ''}</span></button>${post === i ? `<span data-parcel="${i}"><button type="button" data-post><img src="${ParcelArt.crate}" alt="">Посылка!</button></span>` : `<span data-parcel="${i}" hidden></span>`}</li>`).join('')}
      <li class="here"><span class="orb"><img src="${ship()}" alt=""></span><b>${soft(Ship.planet(o.n))}</b><small>Мы тут</small></li></ul>${feats(s)}`;
  }
  function feats(s) { const o = Ship.space(s), next = SHIP.FEATS.find(f => !o.feats.includes(f.id)); return `<section class="doors"><h3>Чудеса</h3><ul>${SHIP.FEATS.map(f => { const on = o.feats.includes(f.id); return `<li class="${on ? 'on' : ''}">${shade(f.id, on)}<span><b>${on ? f.name : f === next ? 'Следующее' : 'Потом'}</b><small>${on ? f.what : f === next ? f.hint : 'Тень пока спит'}</small>${on && f.soon ? `<em>${SHIP.SOON}</em>` : ''}</span></li>`; }).join('')}</ul></section>`; }
  function alive(root, s, view) { // дорисовать то, что рисуется кистями. Снимки городов по одному за кадр: окно открывается сразу
    const o = Ship.space(s), n = Math.min(3, o.worlds.length); root.querySelectorAll('[data-knobs]').forEach(c => { const g = c.getContext('2d'); g.translate(66, 136); CrashArt.mon(g, World.HEROES[+c.dataset.knobs], { k: 1.5, bump: 1, bumps: n, look: [0, -.4] }); });
    const list = [...root.querySelectorAll('[data-orb]')]; (function some() { const e = list.shift(); if (!e || !e.isConnected) return; const c = o.worlds[+e.dataset.orb]; try { e.append(view.photo(Sail.guest(c), 420)); } catch (x) { console.error(x); } requestAnimationFrame(some); })();
  }
  return { HOLD, sheet, hold, sky, alive, feats, shade, door, knob, ship, button, plural, speed };
})();
