// Вид проводника: что написать на полоске, ярлычок главы над ней и герой, который говорит свою реплику. Правила в quest.js, слова в lines.js, полоску рисует и нажимает hub.js.
const QuestView = (() => {
  const $ = id => document.getElementById(id), CLOUD = `<svg viewBox="0 0 48 40"><path d="M10 34Q2 34 3 26Q3 19 10 19Q11 8 21 8Q29 7 32 15Q44 14 45 25Q45 34 36 34Z"/></svg>`;
  // Что делать, пока ждём. Говорит мелкая строка, нажатие ведёт туда же
  const MEAN = { up: 'Пока разбуди соседей', mend: 'Пока чини корабль', build: 'Пока построй дом', till: 'Пока собери носки', gifts: 'Пока забери подарки', pohod: 'Пока сходи в поход', scout: 'Пока отправь отряд', haul: 'Пока собери корабль', divan: 'Пока слетай на диване', stars: 'Пока собери полоски', meal: 'Каша ещё варится' }, mean = a => a && (MEAN[a.do === 'go' ? a.to : a.do] || '');
  // c: { s, house(b), game(id), sofa, sock, face(), army(), part(look детали), need(w) } картинки и счёт от хаба
  function pic(q, c) {
    const [kind, x] = Quest.row(q.id).act, a = q.act, [what, id] = (a.pic || '').split(':'); if (a.do === 'open') return c.house(TOWN.build(a.b)); if (a.do === 'fit') return PartsArt.icon(a.p); if (['haul', 'tow'].includes(a.do) || kind === 'haul') return HaulView.icon(c.haul()); if (kind === 'home' || kind === 'more' && !a.p && what !== 'part') { const b = x || a.b || (what === 'house' && id) || TOWN.BUILDS[0].id; return c.house(TOWN.build(b)); }
    return { part: () => PartsArt.icon(x), parts: () => PartsArt.icon(a.p || (what === 'part' ? id : SHIP.PARTS[0].id)), more: () => PartsArt.icon(a.p || id), go: () => x === 'divan' ? c.sofa : c.game(x), till: () => c.sock, gifts: () => Fridge.img('fridge'), army: c.army, wake: c.face, stars: () => Depart.sock(Ship.stripes(c.s).length), post: () => ParcelArt.crate, ears: () => Depart.door('ears'), pair: () => a.b ? c.house(TOWN.build(a.b)) : Depart.door('twin'), scout: () => x === 'ship' ? Depart.ship() : ScoutView.icon(), fly: () => Depart.ship(), mob: () => MobArt.img(x, 'want'), slick: () => SlickArt.img('bush') }[kind]();
  }
  const sum = (c, a, b) => `<span class="sum"><img src="${c.sock}" alt="Носки:"><b>${Kit.num(a)}</b> из ${Kit.num(b)}</span>`, tick = `<i class="tick">${Kit.TICK}</i>`;
  // Полоска: { img, title, text, bar, time, go (можно сделать сейчас), more (нажатие куда-то ведёт) }
  function row(q, c) {
    const a = q.act, p = q.prize, m = q.meanwhile; if (a.do === 'open') return { img: pic(q, c), title: 'Открываем!', text: '', go: true, big: true }; if (a.do === 'fit') return { img: pic(q, c), title: 'Ставим!', text: '', go: true, big: true };
    if (a.do === 'haul') return { img: pic(q, c), title: 'Приволокли!', text: '', go: true, big: true };
    if (p) return { img: c.sock, title: 'Забрать!', text: `<span class="sum"><b>+${p.socks}</b>${p.rare ? `<img src="${svgURL(Rare.svg)}" alt="и ${Rare.count(p.rare)}:"><b>+${p.rare}</b>` : ''}</span>`, go: true, big: true };
    if (a.do === 'scout' && a.st === 'back') return { img: ScoutView.icon(), title: 'Отряд вернулся!', text: '', go: true, big: true };
    const now = ['up', 'mend', 'build'].includes(m?.do), kind = Quest.row(q.id).act[0], lack = ['wake', 'part', 'parts'].includes(kind) && (['build', 'site'].includes(a.do) || a.pic?.startsWith('house')), n = q.n > 1 ? `<span class="cnt"><b>${q.have}</b> из ${q.n}</span>` : ''; let text = n, bar = null, time = null;
    if (a.do === 'save') { text = now ? mean(m) : sum(c, a.have, a.cost); bar = q.p; } else if (a.do === 'site' || a.do === 'part') { bar = q.p; time = a.do === 'site' ? 'data-left' : 'data-part-left'; text = m ? mean(m) : a.do === 'site' && c.need() || n; } else if (a.do === 'trek') { bar = q.p; time = 'data-trek-left'; text = m ? mean(m) : ''; } else if (a.do === 'tow') { bar = q.p; time = 'data-haul-left'; text = m ? mean(m) : n; } else if (a.do === 'go' && m) text = mean(m); else if (!Town.built(c.s) && !Town.shelf(c.s).site && a.do === 'build') text = 'Даром';
    if (lack && a.do !== 'site' && !now) text = `<span>Нужен дом</span>${a.do === 'save' ? sum(c, a.have, a.cost) : ''}`;
    return { img: pic(q, c), title: { site: 'Дом строится', part: 'Деталь делают', trek: 'Отряд в тумане', tow: 'Корабль тащат' }[a.do] || q.text, text, bar, time, go: !m && !['save', 'site', 'part', 'trek', 'tow', 'soon', 'army'].includes(a.do) || now, more: !!m || a.do !== 'soon', to: (a.do === 'save' && !now || a.do === 'army') && m ? { up: c.face(), mend: m.p && PartsArt.icon(m.p), build: m.b && c.house(TOWN.build(m.b)), divan: c.sofa, pohod: c.game('pohod'), scout: ScoutView.icon(), till: c.sock, gifts: Fridge.img('fridge') }[m.to || m.do] : null };
  }
  const done = (id, c) => ({ img: pic({ id, act: {} }, c), title: Quest.row(id).text, text: tick, done: true });

  // Ярлычок главы: имя, нитка сделанного и тень того, что будет дальше. Сколько всего глав, он не говорит
  let was = ''; function chap(q, shy) {
    const el = $('chap'), c = q.ch, k = Math.round(q.k * 100); el.hidden = false; el.classList.toggle('shy', !!shy); const key = c.id + k; if (key === was) return; const same = was.startsWith(c.id); was = key;
    if (!same) { const n = c.next; el.innerHTML = `<b>${c.name}</b><span class="thread"><i></i></span><span class="next" aria-hidden="true">${n === '?' ? CLOUD : `<img src="${n === 'ship' ? Depart.ship() : n === 'till' ? svgURL(ICON['🧦']) : PartsArt.icon(n)}" alt="">`}</span>`; void el.offsetWidth; }
    el.querySelector('i').style.width = k + '%'; el.setAttribute('aria-label', `Глава «${c.name}», сделано ${k}%`);
  }

  // Герой выглядывает из-за полоски и говорит. Ничего не перехватывает, уходит сам или от любого касания
  function Voice({ calm }) {
    const root = $('word'), img = root.querySelector('img'), nook = img.parentNode, talk = Speech(root, { calm: calm() }); let t = 0;
    const shut = () => { if (!V.on) return; V.on = false; clearTimeout(t); talk.shut(); root.className = ''; };
    const V = { on: false, shut, say(id) {
      const r = LINES.goals.find(r => r[0] === id); if (!r) return false; const [, who, face, text] = r; shut(); V.on = true; img.src = monURL(World.HEROES.find(h => h.id === who).m); root.className = 'on'; const b = $('slot').getBoundingClientRect(), x = Math.min(innerWidth - 150, b.left + b.width * .5), y = b.top; nook.style.left = x + 'px'; nook.style.top = y + 'px';
      talk.open({ who, face, text }, { wild: [1, 1], name: ['', LINES.names[who][1]] }); talk.step(0, { x, y: y - 62, side: 'above' }, { w: innerWidth, h: y + 80, top: Math.min(60, y * .3), left: 12 }); t = setTimeout(shut, 2400 + text.length * 55); return true;
    } };
    addEventListener('pointerdown', shut, true); addEventListener('resize', shut); return V;
  }
  // Носки летят от полоски в кошелёк. Они уже записаны, это только показ
  function fly(n, sock, calm) {
    const a = $('slot').getBoundingClientRect(), to = $('purse').getBoundingClientRect(); if (calm || !to.width) return; const M = Math.min(8, n), at = (x, y, k, r) => `translate(${x}px,${y}px) scale(${k}) rotate(${r}deg)`;
    for (let i = 0; i < M; i++) { const e = document.createElement('img'), x = a.left + 30 + i * 9, y = a.top; e.src = sock; e.alt = ''; e.className = 'kfly'; document.body.append(e); e.animate([{ transform: at(x, y, .5, 0), easing: 'cubic-bezier(.2,.9,.4,1)' }, { transform: at(x + (i % 3 - 1) * 34, y - 90 - i % 2 * 30, 1.2, i * 40), offset: .4, easing: 'cubic-bezier(.6,0,.9,.6)' }, { transform: at(to.left + 14, to.top + 6, .6, 360) }], { duration: 800, delay: i * 45, fill: 'both' }).onfinish = () => e.remove(); }
  }
  return { row, done, chap, Voice, fly, mean };
})();
