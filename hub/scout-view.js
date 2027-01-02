// Карта разведки: туман вокруг лагеря, просветы там, где уже были, отряд в пути и что он принёс. Правила в scout.js, слова и места в scout-config.js, нажатия в hub.js.
// Видно ровно три ступени: найденное, следующее место (из тумана глядят) и одно облако за ним. Остального тут просто нет, поэтому и сосчитать нечего.
const ScoutView = (() => {
  const { CAMP, TREK, W, H, SAY } = SCOUT, E = (w = 3.4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`, f = v => +v.toFixed(1), made = {};
  const svg = (w, h, body) => svgURL(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`), once = (k, fn) => made[k] ??= fn();
  const pin = (s, p) => Ship.space(s).n % 2 ? p : { ...p, x: W - p.x }; // на чётных островах карта зеркальная
  // Плитка и полоска: сложенная карта, край съел туман
  const icon = () => once('icon', () => svg(84, 72, `<path d="M6 16L29 7L54 16L78 7V56L54 65L29 56L6 65Z" fill="#fff4dc" ${E(4)}/><path d="M29 7V56M54 16V65" ${E(3)}/><path d="M14 50Q24 38 36 42T58 30" fill="none" stroke="#ff7fae" stroke-width="4.500" stroke-linecap="round" stroke-dasharray="1 8"/><path d="M60 21l10 10M70 21l-10 10" stroke="#e8472b" stroke-width="5" stroke-linecap="round"/><path d="${puff(20, 24, 17, 11, 8)}" fill="#d3dcf7" ${E(3.4)}/>`));
  // ---- находки ----
  const SOLE = (x, y, r, c) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-7 12Q-11 -4 -6 -10Q0 -16 6 -10Q11 -3 6 12Q0 18 -7 12Z" fill="${c}" ${E(2.6)}/>`;
  const ART = {
    ship: `<ellipse cx="44" cy="52" rx="40" ry="18" fill="#a98a66" ${E()}/><ellipse cx="44" cy="54" rx="27" ry="10" fill="#5b4257"/><path d="M8 40l-5 -9M20 33l-3 -11M68 33l4 -11M80 41l6 -8" ${E()}/><path d="M34 50l9 4 11 -5" fill="none" stroke="#cdd6e6" stroke-width="5" stroke-linecap="round"/>`,
    socks: `<path d="M4 66Q8 34 30 34Q34 14 50 20Q72 20 70 40Q86 48 84 66Z" fill="#ffcd34" ${E()}/><path d="M12 60L26 42M34 62L40 28M54 62L60 30M70 62L72 48" stroke="#ff7fae" stroke-width="7" stroke-linecap="round"/><path d="M42 20Q40 6 52 5L62 7L60 20" fill="#8fd6ff" ${E()}/><path d="M30 66q7 -8 14 0" fill="none" ${E()}/>`,
    lair: `<path d="M3 68Q4 22 40 14Q48 2 56 14Q86 26 85 68Z" fill="#8d7aa8" ${E()}/><path d="M22 68Q20 34 45 32Q68 34 66 68Z" fill="#2c1c3a" ${E()}/><path d="M28 68q16 -12 32 0Z" fill="#ffb3d5" ${E(2.6)}/><path d="M12 44l-5 -9 11 3M76 42l7 -7 -2 11" fill="#8d7aa8" ${E(2.8)}/>`,
    folk: [[24, 46, .9, '#ff6fae'], [64, 50, .8, '#6cc6f5'], [44, 42, 1.1, '#ffb52e']].map(([x, y, k, c]) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-9 0V22Q0 28 9 22V0Z" fill="#fffaf0" ${E()}/><path d="M-23 3Q-20 -22 0 -22Q20 -22 23 3Q0 10 -23 3Z" fill="${c}" ${E()}/><path d="M-10 -10h0M6 -14h0M12 -3h0" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M-4 12h0M4 12h0" ${E(4)}/></g>`).join(''),
    bush: `<path d="M30 66V52M44 68V50M58 66V52" ${E(6)}/><path d="${FLUFF(44, 36, 36, 27, 13, 1.14)}" fill="#37a184" ${E()}/><path d="${FLUFF(44, 38, 25, 14, 10, 1.1)}" fill="#15453b"/>${[[32, 36], [52, 39]].map(([x, y]) => [0, 9].map(d => `<circle cx="${x + d}" cy="${y}" r="4.600" fill="#fff"/><circle cx="${x + d + 1}" cy="${y}" r="2.300" fill="${INK}"/>`).join('')).join('')}`,
    trace2: `<path d="M6 62Q24 30 40 46T80 14" fill="none" ${E(20)}/><path d="M6 62Q24 30 40 46T80 14" fill="none" stroke="#f3cfb4" stroke-width="13" stroke-linecap="round"/><path d="M14 51Q27 36 38 43" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><ellipse cx="52" cy="62" rx="14" ry="7" fill="#8fd6ff" ${E(3)}/>`,
    trace3: `<path d="M6 62Q20 34 38 48" fill="none" ${E(20)}/><path d="M6 62Q20 34 38 48" fill="none" stroke="#f3cfb4" stroke-width="13" stroke-linecap="round"/><path d="M46 10H66V38Q82 40 80 54Q78 62 66 62H54Q45 61 46 50Z" fill="#fff1d2" ${E()}/><path d="M48 18H64M48 29H64M48 41H66" stroke="#ff5a5f" stroke-width="6"/>`,
    trace: `${SOLE(28, 52, -14, '#f3cfb4')}<path d="M-6 -17h0M-1 -20h0M5 -18h0" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></g>${SOLE(58, 32, 12, '#f3cfb4')}<path d="M-6 -17h0M-1 -20h0M5 -18h0" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></g>`,
  };
  ART.trail = [[20, 58, 24], [40, 42, 40], [62, 28, 52]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse rx="9" ry="11" fill="#b98f6a" ${E(2.6)}/><path d="M-7 -14h0M0 -17h0M7 -14h0" stroke="${INK}" stroke-width="6" stroke-linecap="round"/></g>`).join('');
  const art = (kind, lies) => kind === 'wreck' ? CrashArt.remains(lies || SHIP.HAUL.map(p => p.id)) : once('a' + kind, () => svg(88, 74, ART[kind]));
  // Кого раскидало, тех и ведёт: лица отряда. Новенькие, а пока их нет, сами герои
  const squad = s => { const hero = new Set(World.HEROES.map(h => World.toKey(h.m))), k = s.residents.map(r => r.k).filter(k => !hero.has(k)); return [...k.slice(0, 3), ...hero].slice(0, 3); };
  const pack = s => { const k = squad(s); return `<span class="pack">${k.map(k => `<img src="${monURL(World.toMon(k))}" alt="">`).join('')}</span>`; };

  // ---- дорога: одна и та же туда и обратно ----
  const at = (p, c, k) => { const dx = p.x - c.x, dy = p.y - c.y, bx = c.x + dx / 2 - dy * .2, by = c.y + dy / 2 + dx * .2, a = (1 - k) ** 2, b = 2 * k * (1 - k), d = k * k; return [a * c.x + b * bx + d * p.x, a * c.y + b * by + d * p.y]; };
  const way = (p, c) => { let d = ''; for (let i = 0; i <= 16; i++) { const [x, y] = at(p, c, i / 16); d += (i ? 'L' : 'M') + f(x) + ' ' + f(y); } return d; };
  // Туман комьями и ровные островки: пушистое только живое
  const puff = (x, y, a, b, n) => { let d = ''; const p = i => [f(x + a * Math.cos(i / n * 6.283)), f(y + b * Math.sin(i / n * 6.283))]; for (let i = 0; i <= n; i++) { const q = p(i), o = p(i ? i - 1 : 0), r = f(Math.hypot(q[0] - o[0], q[1] - o[1]) * .56); d += i ? `A${r} ${r} 0 0 1 ${q[0]} ${q[1]}` : `M${q[0]} ${q[1]}`; } return d + 'Z'; };
  const LUMP = 'M-62 34Q-74 2 -44 -8Q-40 -40 -18 -34Q-10 -58 6 -38Q18 -50 24 -30Q50 -30 48 -4Q74 6 62 34Q0 52 -62 34Z'; // тот же неясный бугор, что и у островов

  function ground(s, q, skin) { // всё нарисованное: туман, просветы, дороги, следующее место и облако
    const camp = pin(s, CAMP), open = q.open.map(p => pin(s, p)), next = q.next && pin(s, q.next), cloud = q.cloud && pin(s, q.cloud), dark = '#8fa0d6', lite = '#c3cff0', [rug, rug2] = skin.wet, out = [];
    out.push(`<rect width="${W}" height="${H}" fill="${dark}"/>`); for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) { const x = i * 76 + (j % 2 ? -6 : 32), y = j * 56 + 8; out.push(`<path d="${puff(x, y, 40 + (i * 7 + j * 5) % 9, 24, 9)}" fill="${lite}" opacity="${f(.3 + (i * 3 + j * 2) % 4 * .09)}"/>`); }
    const holes = [[camp.x, camp.y, 62, 50], ...open.map(p => [p.x, p.y, 50, 43])], roads = [...open, ...(q.st === 'away' ? [next] : [])], blob = ([x, y, a, b], dy = 0) => `M${x - a} ${y + dy}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`;
    out.push(`<g fill="#e9eefc" opacity=".8">${holes.map(([x, y, a, b]) => `<path d="${puff(x, y + 5, a + 11, b + 11, 13)}"/>`).join('')}</g><g fill="none" stroke="#6f5a52" stroke-linecap="round">${open.map(p => `<path d="${way(p, camp)}" transform="translate(0 9)" stroke-width="34"/>`).join('')}</g>${holes.map(h => `<path d="${blob(h, 9)}" fill="#6f5a52"/>`).join('')}`);
    out.push(`<g fill="none" stroke="${rug}" stroke-linecap="round">${open.map(p => `<path d="${way(p, camp)}" stroke-width="34"/>`).join('')}</g>${holes.map(h => `<path d="${blob(h)}" fill="${rug}"/>`).join('')}${holes.map(([x, y, a, b]) => `<path d="${blob([x - 2, y - 4, f(a * .76), f(b * .7)])}" fill="${rug2}" opacity=".5"/>`).join('')}`);
    out.push(`<g fill="none" stroke="#fff7e8" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 12">${roads.filter(Boolean).map(p => `<path d="${way(p, camp)}"/>`).join('')}</g>`);
    if (cloud) out.push(`<g transform="translate(${cloud.x} ${cloud.y})"><path d="${puff(0, 2, 40, 29, 10)}" fill="#e3eafb"/><path d="${LUMP}" transform="scale(.42)" fill="#5a6bb0" opacity=".4"/><path d="${puff(-12, 20, 20, 9, 8)}" fill="#f4f7ff"/><path d="${puff(16, 23, 17, 8, 8)}" fill="#f4f7ff"/></g>`);
    if (next) out.push(`<g transform="translate(${next.x} ${next.y})"><path d="${puff(0, 0, 49, 35, 12)}" fill="#fff"/><path d="${puff(-3, 4, 38, 24, 10)}" fill="#5a6bb0"/>${[[-17, -3, 7], [14, -9, 9], [5, 14, 5.5]].map(([x, y, r]) => [-1, 1].map(k => `<circle cx="${f(x + k * r * 1.06)}" cy="${y}" r="${r}" fill="#fff" ${E(2.4)}/><circle cx="${f(x + k * r * 1.06 + Math.sign(camp.x - next.x) * r * .32)}" cy="${f(y + Math.sign(camp.y - next.y) * r * .28)}" r="${f(r * .48)}" fill="${INK}"/>`).join('')).join('')}</g>`);
    return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${out.join('')}</svg>`;
  }
  const pos = ({ x, y }) => `style="left:${f(x / W * 100)}%;top:${f(y / H * 100)}%"`, rare = () => svgURL(Rare.svg), clock = () => svgURL(SIGN.clock);
  // c.tow: HaulView.look или null. Пока корабль растаскивают, на его месте лежит то, что осталось, и своя толпа ходит по своей дороге
  // c: { skin, span, pohod (картинка или null), fresh (место, которое только что открылось), card (что показать под картой), mean: [надпись, картинка] }
  const still = tow => (tow?.lies || []).filter(id => id !== tow.id || tow.p < .5); // что ещё лежит на месте: кусок, который уже везут, там не рисуем
  function html(s, q, c) {
    if (c.pohod && !q.open.some(p => p.kind === 'trail')) q = { ...q, open: [TREK, ...q.open] }; // поход открыт, а следов на этом острове нет
    const lies = still(c.tow), kind = p => p.kind === 'ship' && lies.length ? 'wreck' : p.kind, face = p => p.kind === 'trace' ? track(s) : kind(p), spot = p => { const o = pin(s, p), name = SAY[kind(p)][0]; return p.kind === 'trail' && c.pohod ? `<a class="spot trip${c.fresh === p.id ? ' new' : ''}" href="#pohod" ${pos(o)}><img src="${c.pohod}" alt=""><b>Поход</b></a>` : `<button type="button" class="spot${c.fresh === p.id ? ' new' : ''}" data-spot="${p.id}" ${pos(o)} aria-label="${name}"><img src="${art(face(p), lies)}" alt=""></button>`; };
    return `<h2 id="st">Кто в тумане?</h2><div class="atlas"><div class="land1">${ground(s, q, c.skin)}<img class="camp" src="${svgURL(HOUSE.box)}" alt="Лагерь" ${pos(pin(s, CAMP))}>${q.open.map(spot).join('')}
    ${q.cloud ? `<button type="button" class="spot fog" data-fog ${pos(pin(s, q.cloud))} aria-label="Облако"></button>` : ''}${q.next ? `<button type="button" class="spot fog" data-next ${pos(pin(s, q.next))} aria-label="Из тумана кто-то глядит"></button>` : ''}${['away', 'back'].includes(q.st) ? `<div class="troop">${World.aid(s, 'trek') < 1 ? `<img class="push1" src="${MobArt.img('draft', 'kind')}" alt="">` : ''}${pack(s)}</div>` : ''}${c.tow?.id ? `<div class="troop tow"><img class="load" src="${CrashArt.chunkIcon(c.tow.id)}" alt=""><span class="pack">${c.tow.crew.slice(0, 3).map(k => `<img src="${monURL(World.toMon(k))}" alt="">`).join('')}</span></div>` : ''}</div>
    <div class="trek">${c.card || ''}${foot(s, q, c)}</div></div>`;
  }
  function foot(s, q, c) {
    if (q.st === 'back') return '<button type="button" class="go" data-bring>Что принесли?</button>';
    if (q.st === 'away') return `<div class="road"><b data-trek-left>${c.span(q.left)}</b><span class="bar"><i data-trek-bar style="width:${f(q.p * 100)}%"></i></span></div>${c.mean ? `<button type="button" class="mean" data-mean>${c.mean[1] ? `<img src="${c.mean[1]}" alt="">` : ''}<span>${c.mean[0]}</span></button>` : ''}`;
    const cost = q.price ? `<img src="${rare()}" alt="${Rare.count(q.price)}"><b>${q.price}</b>` : '<b>Даром</b>';
    if (q.st === 'idle') return `<div class="fare"><i>${cost}</i><i><img src="${clock()}" alt="Время:">${q.need === q.plain ? '' : `<s>${c.span(q.plain)}</s>`}<b>${c.span(q.need)}</b>${q.need === q.plain ? '' : `<img class="why1" src="${MobArt.img('draft', q.need > q.plain ? 'want' : 'kind')}" alt="Сквозняк">`}</i></div><button type="button" class="go" data-send="${q.next.id}">Отправить!</button>`;
    if (q.st === 'rare') return `<p class="none1"><img src="${rare()}" alt=""><span>Нужен ${Rare.count(q.price)}. Их дают за детали и подарки</span></p>${Slick.friend(s) && Slick.look(s, c.now, c.live).ok ? `<button type="button" class="go" data-slick>К Гладким!</button>` : ''}`;
    return c.card ? '' : '<p class="none1"><span>Дальше туман думает. Не мешай</span></p>';
  }
  // Карточка под картой. find: ответ Scout.take, без него просто рассказ о месте
  const card = (kind, find, s) => { const mark = kind === 'trace' && s ? track(s) : kind, [name, text] = find?.mob ? MONSTER.of(find.mob).find : mark !== kind || kind === 'trace' && s ? Slick.sight(s) : SAY[kind]; return `<div class="find1"><img class="what" src="${find?.mob ? MobArt.img(find.mob, 'want') : art(mark)}" alt=""><p><b>${name}</b>${text}</p>${find && (find.socks || find.who.length) ? `<span class="got1">${find.who.map(k => `<img class="m1" src="${monURL(World.toMon(k))}" alt="новый житель">`).join('')}${find.socks ? `<img src="${svgURL(ICON['🧦'])}" alt="Носки:"><b>+${find.socks}</b>` : ''}</span>` : ''}${find?.mob ? '<button type="button" data-owner>Где хозяин?</button>' : ''}${mark === 'bush' && Slick.place(s) === 'bush' ? '<button type="button" data-bush>Показать куст</button>' : ''}</div>`; };
  // Гладкий след: чем дальше, тем понятнее. На острове, где он привёл к кусту, вместо следа стоит куст
  const track = s => { const q = Slick.shelf(s); return !q || q.st === 'trace' ? 'trace' + (q?.seen > 2 ? 3 : q?.seen > 1 ? 2 : '') : q.n === Monster.isle(s) ? 'bush' : 'trace2'; };
  const words = text => `<p class="none1 puff1"><span>${text}</span></p>`;
  // Раз в секунду: где отряд. Туда лицом туда, обратно обратно
  function move(root, s, q, tow) {
    const t = root.querySelector('.troop.tow'), tb = root.querySelector('[data-haul-bar]'), ship = q.open.find(p => p.kind === 'ship'); if (tb && tow) tb.style.width = tow.p * 100 + '%';
    if (t && tow?.id && ship) { const camp = pin(s, CAMP), to = pin(s, ship), out = tow.p < .5, k = out ? tow.p * 2 : 2 - tow.p * 2, [x, y] = at(to, camp, .22 + k * .56); t.style.left = f(x / W * 100) + '%'; t.style.top = f((y + 10) / H * 100) + '%'; t.classList.toggle('turn', (to.x < camp.x) === out); t.classList.toggle('full', !out); }
    const pic = ship && tow && root.querySelector(`[data-spot="${ship.id}"] img`), left = still(tow); if (pic) { const src = art(left.length ? 'wreck' : 'ship', left); if (pic.getAttribute('src') !== src) pic.src = src; }
    const el = root.querySelector('.troop:not(.tow)'), bar = root.querySelector('[data-trek-bar]'); if (bar) bar.style.width = q.p * 100 + '%'; if (!el || !q.next) return; const camp = pin(s, CAMP), to = pin(s, q.next), out = q.p < .5, k = out ? q.p * 2 : 2 - q.p * 2, [x, y] = q.st === 'back' ? [camp.x, camp.y + 42] : at(to, camp, .3 + k * .58); // вернулись: стоят перед домом
    el.style.left = f(x / W * 100) + '%'; el.style.top = f(y / H * 100) + '%'; el.classList.toggle('turn', (to.x < camp.x) === out);
  }
  return { icon, art, squad, pack, html, card, words, move };
})();
