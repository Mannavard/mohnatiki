// Показ ролика и кнопка бонуса. Правила и потолки в bonus.js, вид в style/look.css (.extra, .reel). Нужны ICON (divan/js/icons.js) и World, monURL.
// Источник показа подменяемый: { video, show(offer) → Promise<true, если досмотрели> }. Игры зовут только Reel.put() и не знают, что именно показали.
//   stub  смешная заглушка на несколько секунд, наружу ничего не отправляет
//   none  без ролика, награда сразу. Для компьютера с мышью
// Настоящая реклама во Flutter: Reel.use({ video: true, show: offer => ... }). Ошибка показа считается недосмотренным роликом.
const Reel = (() => {
  const SEC = 6, plural = (n, [a, b, c]) => { const d = n % 10, h = n % 100; return `${n.toLocaleString('ru')}\u00a0${d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c}`; }, SOCKS = ['носок', 'носка', 'носков'];
  const GOODS = [
    { icon: '🩴', name: 'Левый тапок', text: 'Правый не завезли. И не обещали' },
    { icon: '🎺', name: 'Вчерашний ветер', text: 'Почти не дул. Отдаём вместе с трубой' },
    { icon: '🌋', name: 'Каша для пылесоса', text: 'Он тоже хочет за маму' },
    { icon: '🧀', name: 'Дырки от сыра', text: 'Сыр продаётся отдельно. Мы сами расстроились' },
    { icon: '🛁', name: 'Лужа, почти новая', text: 'Один хозяин. Садился только по праздникам' },
  ];
  let turn = Math.floor(Math.random() * GOODS.length), chosen = null, busy = false;

  function stub(offer) {
    const it = GOODS[turn++ % GOODS.length], who = World.HEROES[turn % 3], d = document.createElement('dialog'); d.className = 'reel'; d.setAttribute('aria-labelledby', 'reelname');
    d.innerHTML = `<section class="window"><p class="reel-tag">Это заглушка. Настоящей рекламы в игре нет, товар выдумали мохнатики</p>
      <div class="reel-stage" aria-hidden="true"><img src="${monURL(who.m)}" alt=""><img src="${svgURL(ICON[it.icon])}" alt=""></div>
      <h2 id="reelname">${it.name}</h2><p>${it.text}</p><span class="bar" aria-hidden="true"><i></i></span><p class="reel-give">После ролика: ${offer.gain}</p>
      <button type="button">Закрыть</button><small>Закроешь раньше: награды не будет, а попытка останется</small></section>`;
    document.body.append(d);
    return new Promise(done => {
      let t = 0, last = performance.now(), end = ok => { if (!end) return; end = null; clearInterval(timer); d.close(); d.remove(); done(ok); };
      const timer = setInterval(() => { const n = performance.now(); if (!document.hidden) t += Math.min(.5, (n - last) / 1000); last = n; d.querySelector('.bar i').style.width = Math.min(100, t / SEC * 100) + '%'; if (t >= SEC) end?.(true); }, 100); // свернули вкладку: ролик ждёт
      d.querySelector('button').onclick = () => end?.(false); d.addEventListener('cancel', e => { e.preventDefault(); end?.(false); }); for (const k of ['keydown', 'keyup', 'click', 'pointerdown']) d.addEventListener(k, e => e.stopPropagation()); // игра под роликом нажатий не слышит
      d.showModal();
    });
  }
  const SOURCES = { stub: { video: true, show: stub }, none: { video: false, show: async () => true } };
  const source = () => chosen || SOURCES[matchMedia('(any-pointer:coarse)').matches && !matchMedia('(hover:hover) and (pointer:fine)').matches ? 'stub' : 'none'];

  // Поставить предложение в элемент box. Нечего предложить: box прячется.
  // o: { db, what, id, text: что написать, gain: что получит, give(s): особая награда (bonus.js), done(r): уже дали, won(r): чем похвалить }
  function put(box, o) {
    const offer = Bonus.offer(o.db.s, o.what, o.id); box.hidden = !offer; box.innerHTML = ''; box.className = 'extra-box'; if (!offer) return false;
    const gain = o.gain || `ещё +${plural(offer.socks, SOCKS)}`, { video } = source();
    box.innerHTML = `<button type="button" class="extra"><span><b>${o.text || `Удвоить: ${gain}`}</b><small>${video ? 'За короткий ролик. ' : ''}Сегодня можно ещё ${plural(offer.left, ['раз', 'раза', 'раз'])}</small></span></button>`;
    const btn = box.firstChild, say = t => { box.innerHTML = `<p class="extra-got" role="status">${t}</p>`; };
    btn.onclick = async () => {
      if (busy) return; busy = true; btn.disabled = true; let seen = false; try { seen = await source().show({ ...offer, gain }) === true; } catch (e) { console.warn('Ролик не показался', e); }
      busy = false; btn.disabled = false; if (!seen) { btn.focus({ preventScroll: true }); return; }
      const r = Bonus.take(o.db, offer, o.give);
      if (r.ok) say((o.won ? o.won(r) : `Удвоили! Ещё +${plural(r.socks, SOCKS)}`) + (r.left ? '' : '. На сегодня бонусы кончились')); else say(r.why === 'cap' ? 'На сегодня бонусы уже кончились. Завтра будут новые' : 'Это уже забрали. Попытка цела');
      o.done?.(r);
    };
    return true;
  }
  return { put, use: s => { chosen = typeof s === 'string' ? SOURCES[s] : s; }, get video() { return source().video; }, get busy() { return busy; } };
})();
