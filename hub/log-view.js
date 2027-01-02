// Бортовой журнал на экране: дверца холодильника, на ней страница под магнитом. Правила и слова в log.js. На входе мир, на выходе HTML.
// c: { face(герой или ключ) → адрес картинки, page, daily (есть ли подарки), seek }.
const LogView = (() => {
  const INK1 = '#33253f', o = `stroke="${INK1}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  const PAGE = `<svg ${XM} viewBox="0 0 84 96"><path d="M12 14L70 8L76 84L60 90L46 84L32 91L16 86Z" fill="#fffaf0" ${o}/><path d="M24 32L62 28M25 46L64 42M26 60L50 57" stroke="#9b8fb0" stroke-width="5" stroke-linecap="round"/><circle cx="42" cy="13" r="9" fill="#e8472b" ${o}/></svg>`, icon = () => svgURL(PAGE);
  // Страницы внизу: прочитанные открываются снова, следующая спрятана
  function tabs(s, at) { const got = Log.list(s), all = Log.NOTES; return `<nav class="pages" aria-label="Страницы">${all.map((n, i) => got.includes(n) ? `<button type="button" data-note="${n.id}" ${n.id === at ? 'aria-current="true"' : ''} aria-label="Страница ${i + 1}: ${n.from}">${i + 1}</button>` : `<i aria-hidden="true">?</i>`).join('')}</nav>`; }
  const whole = t => t.replace(/\S+-\S+/g, w => `<span style="white-space:nowrap">${w}</span>`); // «кто-то» не рвём на две строки
  function html(s, id, c) {
    const n = Log.note(id), done = n.find && Log.met(s, n.find), crews = n.id === 'n5' ? Seam.crews(s) : [], live = Log.list(s).at(-1) === n && !done, who = n.find && Log.WHO[n.find];
    const go = !live ? '' : n.find ? `<button type="button" class="go" data-logfly>Искать!</button>` : n.go === 'rubble' && Rubble.next(s) != null ? `<button type="button" class="go" data-logrub>К завалу!</button>` : n.go === 'ship' && !Ship.found(s) && c.scout ? `<button type="button" class="go" data-logship>Искать корабль</button>` : '';
    return `<h2 id="st">Бортовой журнал</h2><article class="leaf ${n.id === 'n3' ? 'torn' : ''} ${n.id === 'n6' ? 'guest' : ''}"><small>${n.from}</small><p>${n.text.map(whole).join('</p><p>')}</p>${crews.length ? `<div class="marks">${crews.map(k => `<img src="${SeamArt.icon(k)}" alt="${k === 'paper' ? 'Бумажная команда' : 'Заводная команда'}">`).join('')}</div>` : ''}</article><div class="clue"><img src="${done && /^\d{4}$/.test(s.log.met[n.find]) ? c.face(s.log.met[n.find]) : n.find ? c.lamp : n.go === 'rubble' ? RubbleArt.icon(0) : n.go === 'ship' ? c.ship : c.face('glaz')}" alt=""><p>${done ? `${who} уже с нами.` : crews.length ? 'Кое-кого уже нашли!' : n.tip}</p></div><div class="acts">${go}${c.daily ? `<button type="button" data-gifts>Подарки</button>` : ''}</div>${tabs(s, id)}`;
  }
  return { icon, html };
})();
