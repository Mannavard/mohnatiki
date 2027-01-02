// Окна монстра: ополчение, пока он злой, и карточка Ужасия, когда подружились. Правила в monster.js. Здесь только разметка: на входе мир, на выходе HTML.
const Army = (() => {
  let pic = null;
  function img() { if (pic) return pic; return pic = {}, pic.evil = shot('evil'), pic.smile = shot('smile'), pic.shy = shot('evil', 330, 290, 280), pic.glad = shot('smile', 330, 290, 280), pic; }
  function shot(mood, w = 220, h = 220, y = 268) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.translate(w / 2, y); g.scale(.6, .6); BeastArt.draw(g, { f: BeastArt.MOOD[mood], t: 0, still: true }); return c.toDataURL(); }
  const face = s => img()[Monster.friend(s) ? 'smile' : 'evil'];
  function muster(s) {
    const n = Monster.count(s), need = Monster.shelf(s).need, ok = Monster.ready(s), left = need - n;
    return `<div class="who1 beast1"><img src="${face(s)}" alt=""><p><b>${MONSTER.NAME.who}</b><br>Рычит от стеснения. Чешется спина, а самому не достать</p></div>
    <section class="muster ${ok ? 'ok' : ''}"><h3>Ополчение<b>${n} из ${need}</b></h3><span class="bar"><i style="width:${n / need * 100}%"></i></span><p>${ok ? 'Все в сборе!' : `Нужно ещё ${left}. Годится любой новенький`}</p>${ok ? '<button type="button" class="go" data-battle>На щекотку!</button>' : n ? '<button type="button" data-camp>Показать лагерь</button>' : ''}</section>
    ${ok ? '' : `<h3 class="where">Где набирать</h3><ul class="where"><li><span><b>Поход</b><small>Приводит весь отряд</small></span><a class="btn" href="#pohod">В поход</a></li><li><span><b>Диван</b><small>Гости, пойманные в полёте</small></span><a class="btn" href="divan/index.html">На диван</a></li><li><span><b>Холодильник</b><small>Седьмой подарок</small></span></li></ul>`}`;
  }
  // Где ему сегодня сидеть: четыре места, помогает только на одном
  const SPOT = { town: () => svgURL(HOUSE.box), ship: () => Depart.ship(), pohod: () => monURL([1, 0, 1, 1]), sofa: () => svgURL(SOFA_BACK.replace('</svg>', '') + SOFA_FRONT.replace(/^<svg[^>]*>/, '')) };
  const seats = s => `<h3 class="where">Где ему сегодня сидеть?</h3><div class="seats4" role="radiogroup" aria-label="Место Ужасия">${World.POSTS.map(p => { const on = World.post(s) === p.id; return `<button type="button" role="radio" aria-checked="${on}" data-seat="${p.id}"><span class="ch"><img src="${SPOT[p.id]()}" alt="">${on ? `<img class="him" src="${face(s)}" alt="">` : ''}</span><b>${p.name}</b><small>${p.gives}</small></button>`; }).join('')}</div>`;
  const friend = s => `<div class="who1 beast1"><img src="${face(s)}" alt=""><p><b>Бывший ужас, теперь сосед</b><br>Триста лет чесалась спина, а попросить стеснялся</p></div>
    ${World.post(s) ? seats(s) : `<div class="perk"><i>Стройка</i><p>Держит крышу: стройка быстрее на ${Math.round(MONSTER.CFG.HELP * 100 - 100)}%</p></div>`}
    <div class="acts1 two"><button type="button" data-find>Где он?</button><button type="button" data-again>Пересмотреть щекотку</button></div>`;
  const greet = s => GreetView.html('beast', img().shy, MONSTER.NAME.who, Log.read(s, 'n6') ? 'В журнале: «Рычу от стеснения»' : MONSTER.of('beast').clue);
  return { muster, greet, friend, face, get kind() { return img().glad; } };
})();
