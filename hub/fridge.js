// Холодильник с записками: окно ежедневного. Правила в daily.js, числа и тексты в daily-config.js. Здесь только разметка: на входе мир, на выходе HTML.
const Fridge = (() => {
  const E = (() => { const p = (n, [a, b, c]) => { const d = n % 10, h = n % 100; return `${n.toLocaleString('ru')} ${d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c}`; }; return { p, socks: n => p(n, ['носок', 'носка', 'носков']) }; })();
  const img = k => svgURL(PROP[k].svg), hero = id => World.HEROES.find(h => h.id === id), sock = () => svgURL(ICON['🧦']);
  const sofa = () => svgURL(SOFA_BACK.replace('</svg>', '') + SOFA_FRONT.replace(/^<svg[^>]*>/, ''));
  // Записка это нижний зуб: картинка, пара слов, счёт пуговицами. Весь зуб кнопка и ведёт туда, где задание делают. games: [{ id, href, img }]
  const PICS = { build: () => svgURL(SIGN.hat), visits: () => svgURL(HOUSE.box), pokes: () => monURL([0, 2, 1, 0]), socks: sock, found: () => monURL([2, 1, 0, 1]) };
  function picOf(t, games) { const g = games.find(g => g.id === t.id); return PICS[t.id]?.() || (g ? g.img : t.at === 'pohod' ? monURL(hero('valenok').m) : t.at === 'games' && games[0] ? games[0].img : t.at === 'divan' ? sofa() : sock()); }
  function way(t, games) { const g = games.find(g => g.id === t.id); return t.at === 'pohod' ? ['a', 'href="#pohod"'] : t.at === 'town' ? ['button', 'type="button" data-close'] : g ? ['a', `href="${g.href}"`] : t.at === 'games' ? ['button', 'type="button" id="more"'] : ['a', 'href="divan/index.html"']; }
  // Пуговиц столько, сколько шагов, но не больше пяти: метры и носки считаются долями
  const count = t => { const z = Math.min(5, t.n); return Kit.pips(t.have >= t.n ? z : Math.min(z - 1, Math.floor(t.have / t.n * z)), z); };
  function note(t, games) {
    const body = `<img src="${picOf(t, games)}" alt=""><b>${t.short}</b>`, say = `${t.text}: ${t.have.toLocaleString('ru')} из ${t.n.toLocaleString('ru')}`; if (t.done) return `<li class="done" aria-label="${t.text}: готово. ${t.joke}">${body}${Kit.TICK}</li>`;
    const [tag, to] = way(t, games); return `<li><${tag} ${to} aria-label="${say}">${body}${count(t)}</${tag}></li>`;
  }
  // День календаря это верхний зуб. Забранный золотой
  function day(c) {
    const h = c.t === 'hero' && hero(c.id), pic = c.t === 'socks' ? sock() : h ? monURL(h.m) : img('suitcase');
    return `<li class="${c.got ? 'got' : c.now ? 'now' : ''}" aria-label="День ${c.day}: ${h ? `рыбий жир, ${h.name}` : c.t === 'socks' ? 'носки' : 'гость с чемоданом'}${c.got ? ', забрано' : c.now ? ', сегодня' : ''}">${c.got ? Kit.TICK : `<img src="${pic}" alt="">`}<b>${c.day}</b></li>`;
  }
  const thing = (pic, text) => `<div>${pic}<b>${text}</b></div>`, heap = () => `<span class="heap">${`<img src="${sock()}" alt="">`.repeat(3)}</span>`, one = src => `<span class="one"><img src="${src}" alt=""></span>`;
  // Верхние зубы это неделя, на языке одна кнопка на всё, нижние зубы это записки. got: что только что съели
  function html(s, games, got = '') {
    const d = Daily.shelf(s), r = Daily.ready(s), list = Daily.tasks(s), week = Daily.week(s), today = week.find(c => c.now), any = r.gift || r.cal || r.chest, joke = list.filter(t => t.done).at(-1)?.joke;
    const socks = Daily.giftSocks(s) + (today?.t === 'socks' ? today.socks : 0), loot = [socks && thing(heap(), E.socks(socks)), today?.t === 'hero' && thing(one(monURL(hero(today.id).m)), 'Рыбий жир'), today?.t === 'guest' && thing(one(img('suitcase')), 'Гость'), r.chest && thing(one(img('chest0')), d.due > 0 && !(Daily.allDone(s) && !d.chest) ? 'Вчерашний' : 'Сундук')].filter(Boolean).join('');
    const say = got || (r.gift ? DAILY.WHY[d.gift.why] : any ? '' : joke || 'Ням. Завтра принесём ещё');
    const mid = `${loot ? `<div class="loot">${loot}</div>` : ''}${say ? `<p class="crumb"${got ? ' role="status"' : ''}>${say}</p>` : ''}${any ? '<div class="tongue"><button type="button" class="go" data-take="all">Забрать всё</button></div>' : ''}`;
    const left = list.filter(t => !t.done).length, hint = r.chest ? '' : `<p class="prize"><img src="${img(d.chest ? 'chest1' : 'chest0')}" alt=""><span>${d.chest ? 'Сундук открыт. <br>Завтра новые записки' : `${left === 3 ? 'Три золотых зуба' : left === 2 ? 'Ещё два золотых зуба' : 'Ещё один золотой зуб'}, <br>и ${E.socks(Daily.chestSocks(s))} твои`}</span></p>`;
    return `<ol class="upper" aria-label="Подарки по дням">${week.map(day).join('')}</ol><div class="mid">${mid}</div><ul class="lower" aria-label="Записки">${list.map(t => note(t, games)).join('')}</ul>${hint}`;
  }
  return { html, img, hero, socks: E.socks };
})();
