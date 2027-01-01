// Шесть экранов и набор деталей. Разметка одна на все варианты, разница только в css: так же будет и в играх.
// Картинки, названия, цены и шутки настоящие: берём из world/, hub/, divan/, games/. Сохранение страница не читает и не пишет.
const UIScreens = (() => {
  const I = UIArt.I, pic = k => svgURL(ICON[k]), house = b => svgURL(HOUSE[b]), prop = k => svgURL(PROP[k].svg), hero = i => monURL(World.HEROES[i].m), img = (src, c = '') => `<img src="${src}" alt="" class="${c}" draggable="false">`;
  const sock = pic('🧦'), SOFA = svgURL(SOFA_BACK.replace('</svg>', '') + SOFA_FRONT.replace(/^<svg[^>]*>/, '')), SOCKS = 348, n = x => x.toLocaleString('ru');
  const BOWL = svgURL(`<svg ${XM} viewBox="0 0 80 52"><path d="M6 18Q10 4 24 8Q34 -2 46 6Q62 0 74 18Z" fill="#fff1c9" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/><path d="M20 15q5 -4 10 -1M44 13q6 -3 11 1" stroke="#e9c27a" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="33" y="7" width="13" height="9" rx="2" fill="#ffc931" stroke="${INK}" stroke-width="2.500" transform="rotate(-10 40 11)"/><path d="M3 18H77Q76 44 54 49H26Q4 44 3 18Z" fill="#4aa8ff" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/><path d="M12 25Q15 37 26 42" stroke="#c9e8ff" stroke-width="4.500" fill="none" stroke-linecap="round"/><circle cx="42" cy="33" r="4" fill="#fff"/><circle cx="56" cy="31" r="4" fill="#fff"/><circle cx="31" cy="28" r="3" fill="#fff"/></svg>`);
  const TIME = { jar: '20 ч', clock: '1 д 10 ч', washer: '2 д 4 ч', tv: '2 д 16 ч', lamp: '3 д' };

  // ---- детали ----
  const b = (cls, text, more = '') => `<button type="button" class="b ${cls}" ${more}><span>${text}</span></button>`;
  const price = v => `${img(sock, 'sk')}<em>${n(v)}</em>`;
  const purse = (v = SOCKS) => `<div class="purse" role="img" aria-label="Носков: ${v}">${img(sock)}<b class="num" data-purse>${n(v)}</b></div>`;
  const bar = (a, z, t = `${a}/${z}`) => `<span class="track"><i style="width:${a / z * 100}%"></i><b class="o num">${t}</b></span>`;
  const sw = (on, label) => `<button type="button" class="sw" role="switch" aria-checked="${on}" aria-label="${label}"><i></i></button>`;
  const X = '<button type="button" class="b shut" aria-label="Закрыть">' + I.x + '</button>';
  const win = (cls, title, body, foot, { x = X, top = purse(), loud = false } = {}) => `<div class="veil1"></div>${top ? `<div class="top1">${top}</div>` : ''}<section class="win ${cls}"><i class="d1"></i><i class="d2"></i><i class="d3"></i><i class="d4"></i><header class="ttl">${loud ? `<h2 class="live" data-fur>${title}</h2>` : `<h2 class="o">${title}</h2>`}</header>${x}<div class="in">${body}</div>${foot ? `<footer class="ft"><i class="d5"></i>${foot}</footer>` : ''}</section>`;

  const S = {};
  // ---- город ----
  S.city = () => `<div class="top2"><div class="heroes">${World.HEROES.map((h, i) => `<button type="button" class="ava" aria-label="${h.name}, уровень ${[3, 2, 2][i]}">${img(hero(i))}<b class="lvl num">${[3, 2, 2][i]}</b></button>`).join('')}</div><div class="purse crew" role="img" aria-label="Бригада ждёт">${img(svgURL(SIGN.hat))}<b>Ждёт</b></div>${purse()}</div>
    <div class="dock"><i class="d1"></i><i class="d2"></i><i class="d3"></i>
    <button type="button" class="fridge" aria-label="Подарки и записки, можно забрать: 2">${img(prop('fridge'))}<b class="badge num">2</b></button>
    <button type="button" class="b main slot" data-go="shop">${img(house('jar'), 'hs')}<span>Строим!<small>Огуречная контора</small></span>${I.next}</button>
    <nav>${[[SOFA, 'Диван'], [monURL([1, 0, 1, 1]), 'Поход'], [svgURL(GAMES[0].icon), 'Игры']].map(([p, t]) => `<button type="button" class="door">${img(p)}<b class="o">${t}</b></button>`).join('')}</nav></div>`;

  // ---- подарки и записки ----
  // Порядок новый: одна куча подарков и одна кнопка, под ней неделя, потом записки плитками и дорожка к сундуку
  S.gift = () => {
    const week = [['s', 1], ['h0'], ['s'], ['h1'], ['s'], ['h2'], ['g']].map(([k], i) => `<li class="cell ${i < 1 ? 'got' : i === 1 ? 'now' : ''}" aria-label="День ${i + 1}">${img(k === 's' ? sock : k === 'g' ? prop('suitcase') : hero(+k[1]))}<small class="num">${i < 1 ? I.tick : i + 1}</small></li>`).join('');
    const tile = (p, t, a, z, full) => `<button type="button" class="tile ${a >= z ? 'done' : ''}" aria-label="${full}: ${a} из ${z}"><span class="pit">${img(p)}</span><b>${t}</b>${a >= z ? `<span class="track full"><i style="width:100%"></i>${I.tick}</span>` : bar(a, z)}</button>`;
    return win('w-gift', 'Подарки', `<div class="stage" data-burst><i class="rays"></i><div class="rw"><span class="heap">${img(sock)}${img(sock)}${img(sock)}</span><b class="o num">16</b></div><div class="rw kasha"><span class="eat">${img(hero(0))}${img(BOWL)}</span><b class="o">Каша</b></div><p class="say">Налог с лужи. Лужа не спорила</p></div>
      ${b('main big', 'Забрать всё', 'data-take="16"')}
      <ol class="week">${week}</ol>
      <div class="card notes"><div class="tiles">${tile(hero(1), 'Привал', 2, 3, 'Отдохни в походе')}${tile(svgURL(GAMES[0].icon), 'Оркестр', 1, 1, 'Сыграй в Оркестр')}${tile(monURL([2, 1, 0, 1]), 'Находки', 1, 4, 'Найди мохнатиков')}</div>
      <div class="road"><span class="track long"><i style="width:33.300%"></i><b class="o">1 из 3</b></span><span class="box">${img(prop('chest0'))}<b class="o num">45</b></span></div></div>`, '');
  };

  // ---- выбор постройки ----
  let pick = 'jar';
  S.shop = () => {
    const B = TOWN.build(pick), built = 4, perk = World.PERKS.find(p => p.id === pick).gives, lack = B.open - built, poor = B.cost - SOCKS;
    const cells = ['jar', 'clock', 'washer', 'tv', 'lamp'].map(id => { const q = TOWN.build(id), shut = q.open > built; return `<button type="button" class="cell pick ${id === pick ? 'now' : ''} ${shut ? 'shut1' : ''}" data-pick="${id}" aria-label="${q.name}${shut ? ', закрыто' : ''}">${img(house(id))}${shut ? I.lock : ''}</button>`; }).join('');
    return win('w-shop', 'Стройка', `<div class="stage"><i class="rays"></i>${img(house(pick), 'hs')}</div>
      <div class="card about"><h3>${B.name}</h3><p>${B.what}</p><p class="perk">${img(svgURL(SIGN.hat))}<span>${perk}</span></p></div>
      <div class="chips"><span class="chip ${poor > 0 ? 'few' : ''}">${img(sock)}<b class="num">${n(B.cost)}</b></span><span class="chip">${img(svgURL(SIGN.clock))}<b class="num">${TIME[pick]}</b></span></div>
      <div class="picks">${cells}</div>`, lack > 0 ? b('off big', `${I.lock} Ещё ${lack === 1 ? '1 дом' : lack + ' дома'}`, 'aria-disabled="true"') : poor > 0 ? b('off big', `Ещё ${n(poor)} ${img(sock, 'sk')}`, 'aria-disabled="true"') : b('main big', `Строить ${price(B.cost)}`, 'data-pop'));
  };

  // ---- итог полёта ----
  S.fly = () => win('w-fly', 'Рекорд!', `<div class="stage" data-burst><i class="rays"></i><b class="o far num">876<small> м</small></b><div class="rw wide"><span class="heap">${img(sock)}${img(sock)}${img(sock)}</span><b class="o num">+64</b></div></div>
      <div class="card news"><span class="two">${img(monURL([0, 2, 2, 1]))}${img(monURL([1, 0, 0, 2]))}</span><p><b>Новенькие: 2</b><br>Уже едут в город</p></div>
      <div class="card news"><span class="two one">${img(hero(0))}</span><p><b>Кисель подрос</b>${bar(8, 42, 'уровень 4')}</p></div>`, `${b('main big', `Забрать ${price(64)}`, 'data-take="64" data-then="Ещё раз"')}<div class="pair">${b('', `<i class="play"></i> ×2`, 'data-pop aria-label="Удвоить за ролик"')}${b('', 'Мастерская', 'data-go="work"')}</div>`, { x: '', loud: true });

  // ---- мастерская ----
  const UP = { sling: 3, spring: 2, kasha: 1, wax: 6, magnet: 4 }, UPIC = { sling: 'fork', spring: '🎡', kasha: '🌋', wax: '✨', magnet: '🧦' };
  S.work = () => win('w-work', 'Мастерская', UPS.map(u => { const l = UP[u.id], c = upCost(u, l), max = l >= UP_MAX; return `<div class="card up"><span class="pit">${img(UPIC[u.id] === '🧦' ? sock : pic(UPIC[u.id]))}</span><div><h3>${u.name}</h3><p>${u.what}</p><span class="pips" role="img" aria-label="Уровень ${l} из 6">${Array.from({ length: 6 }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span></div>${max ? `<span class="maxed">${I.tick}</span>` : b(c > SOCKS ? 'off' : '', price(c), c > SOCKS ? 'aria-disabled="true"' : 'data-pop')}</div>`; }).join(''), b('main big', 'К рогатке', 'data-pop'));

  // ---- пауза ----
  S.stop = () => win('w-stop', 'Пауза', `<div class="card opts">${[['🔊', 'Звук', true], ['🎺', 'Музыка', true], ['🎯', 'Подсказки', true], ['🛁', 'Без тряски', false]].map(([p, t, on]) => `<div class="opt">${img(pic(p))}<b>${t}</b>${sw(on, t)}</div>`).join('')}</div>`, `${b('main big', 'Летим дальше', 'data-pop')}<div class="pair">${b('', 'Заново', 'data-pop')}${b('', 'В город', 'data-go="city"')}</div>`);

  // ---- набор деталей ----
  S.kit = () => win('w-kit', 'Детали', `<div class="kit1">${b('main', 'Главная', 'data-pop')}${b('', 'Обычная', 'data-pop')}${b('off', `${I.lock} Закрыта`, 'aria-disabled="true"')}${b('main held', 'Нажата')}</div>
      <div class="kit2">${X}${`<button type="button" class="b round" aria-label="Назад">${I.back}</button>`}${`<button type="button" class="b round main" aria-label="Добавить">${I.plus}</button>`}${purse()}<span class="lone"><b class="badge num">3</b></span></div>
      <div class="kit3"><span class="cell">${img(sock)}</span><span class="cell now">${img(hero(2))}</span><span class="cell got">${img(sock)}<small>${I.tick}</small></span><span class="cell shut1">${img(house('tv'))}${I.lock}</span></div>
      <div class="card">${bar(1, 4)}${bar(3, 4)}<span class="track full"><i style="width:100%"></i>${I.tick}</span></div>
      <div class="card opts"><div class="opt"><b>Включено</b>${sw(true, 'Пример')}</div><div class="opt"><b>Выключено</b>${sw(false, 'Пример')}</div></div>`, '');

  const LIST = [['city', 'Город'], ['gift', 'Подарки и записки'], ['shop', 'Выбор постройки'], ['fly', 'Итог полёта'], ['work', 'Мастерская'], ['stop', 'Пауза'], ['kit', 'Детали']];
  const html = (v, s) => `<div class="ph v-${v} s-${s}" data-v="${v}" data-s="${s}"><div class="bg ${s === 'fly' || s === 'work' || s === 'stop' ? 'room' : ''}"></div>${S[s]()}</div>`;
  return { LIST, html, sock, SOCKS, n, choose(id) { pick = id; } };
})();
