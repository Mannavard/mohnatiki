// Страница выбора: вкладки, «все рядом», экран крупно и оживление кнопок. Адрес: #a, #b, #c, #all, крупно #a-gift.
{
const $ = id => document.getElementById(id), { LIST, html, n, sock, SOCKS } = UIScreens, calm = matchMedia('(prefers-reduced-motion:reduce)');
const V = {
  a: { l: 'А', name: 'Диван', plus: 'самый свой: окно и есть наш диван, такого нет ни у кого', minus: 'красного много, зелёной кнопке приходится с ним спорить' },
  b: { l: 'Б', name: 'Буфет', plus: 'уютный, текст на фарфоре читается легче всего', minus: 'дерево есть в каждой второй игре, и он темнее остальных' },
  c: { l: 'В', name: 'Конфета', plus: 'самый яркий, награду хочется схватить', minus: 'меньше всего похож на бабушкину квартиру, глаз устаёт первым' },
};
const BEST = 'a';
UIArt.paint();

const mount = (box, v, s) => { box.innerHTML = html(v, s); FurText.all(box); };
function thumb(v, s, cap) { const f = document.createElement('figure'), t = document.createElement('div'); t.className = 'thumb'; t.tabIndex = 0; t.setAttribute('role', 'button'); t.setAttribute('aria-label', `${V[v].name}: ${LIST.find(x => x[0] === s)[1]}. Открыть крупно`); mount(t, v, s); t.firstChild.inert = true; t.onclick = () => { location.hash = `${v}-${s}`; }; t.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t.click(); } }; f.append(t); if (cap) f.insertAdjacentHTML('beforeend', `<figcaption>${cap}</figcaption>`); size.observe(t); return f; }
const size = new ResizeObserver(l => { for (const e of l) e.target.style.setProperty('--k', e.contentRect.width / 360); });
const words = v => `<p>＋ ${V[v].plus}</p><p>－ ${V[v].minus}</p>${v === BEST ? '<span class="pick1">Советую</span>' : ''}`;
const TRICKS = `<details class="tricks"><summary>Что взято у известных игр</summary><ul>
  <li>Заголовок на вещи, которая вылезает за рамку: Hay Day, Coin Master, Candy Crush.</li><li>Окно сделано из предмета: в Hay Day лавка это правда лавка с навесом.</li><li>Кнопка толстая, с бликом и нижней гранью, главная зелёная: Coin Master, Gardenscapes, Township.</li><li>Белые буквы с тёмным контуром читаются на любом цвете: Brawl Stars, Royal Match.</li><li>Задания плитками: картинка, полоска, число. Coin Master.</li><li>Счётчик всегда виден, награда летит в него: Royal Match, Gardenscapes.</li><li>За наградой лучи, вокруг темнее: Coin Master.</li></ul>
  <p>Взяты приёмы. Вся графика своя.</p></details>`;
let mode = 'all', big = null;
function page() {
  const m = $('main'); m.innerHTML = ''; size.disconnect(); $('tabs').innerHTML = [['all', 'Все рядом'], ...Object.entries(V).map(([k, v]) => [k, v.l])].map(([k, t]) => `<button type="button" data-m="${k}" aria-pressed="${k === mode}">${t}</button>`).join('');
  if (mode === 'all') {
    m.insertAdjacentHTML('beforeend', `<div class="row3 names">${Object.keys(V).map(v => `<section><h2>${V[v].l}. «${V[v].name}»</h2>${words(v)}</section>`).join('')}</div>`);
    for (const [s, t] of LIST) { m.insertAdjacentHTML('beforeend', `<h3>${t}</h3>`); const r = document.createElement('div'); r.className = 'row3'; for (const v in V) r.append(thumb(v, s, V[v].l)); m.append(r); }
  } else { m.insertAdjacentHTML('beforeend', `<div class="about1"><h2>${V[mode].l}. «${V[mode].name}»</h2>${words(mode)}</div>`); const g = document.createElement('div'); g.className = 'grid'; for (const [s, t] of LIST) g.append(thumb(mode, s, t)); m.append(g); }
  m.insertAdjacentHTML('beforeend', TRICKS);
}
function open(v, s) {
  big = { v, s }; mount($('stand'), v, s); const i = LIST.findIndex(x => x[0] === s), at = d => LIST[(i + d + LIST.length) % LIST.length][0];
  $('ctl').innerHTML = `<button type="button" data-h="${v}-${at(-1)}" aria-label="Предыдущий экран">‹</button>${Object.keys(V).map(k => `<button type="button" data-h="${k}-${s}" aria-pressed="${k === v}" aria-label="${V[k].name}">${V[k].l}</button>`).join('')}<button type="button" data-h="${v}-${at(1)}" aria-label="Следующий экран">›</button><button type="button" data-h="${mode}">Назад</button>`;
  if (!$('big').open) $('big').showModal();
}
function route() {
  const [a, s] = location.hash.slice(1).split('-'); if (V[a] && LIST.some(x => x[0] === s)) { if (!$('main').firstChild) page(); return open(a, s); }
  big = null; if ($('big').open) $('big').close(); const was = mode; mode = V[a] ? a : 'all'; if (was !== mode || !$('main').firstChild) { page(); scrollTo(0, 0); }
}
addEventListener('hashchange', route); $('tabs').onclick = e => { const b = e.target.closest('[data-m]'); if (b) location.hash = b.dataset.m; };
$('ctl').onclick = e => { const b = e.target.closest('[data-h]'); if (b) location.hash = b.dataset.h; }; $('big').addEventListener('cancel', e => { e.preventDefault(); location.hash = mode; });

// ---- носки летят в счётчик ----
// Летят максимум 10 картинок по дуге, число догоняет их. Цифры одной ширины, глаз у них нет
function burst(ph, from, sum, done) {
  const out = ph.querySelector('[data-purse]'), purse = out.closest('.purse'), P = ph.getBoundingClientRect(), a = from.getBoundingClientRect(), z = purse.querySelector('img').getBoundingClientRect(), start = SOCKS, N = Math.min(10, sum);
  const end = () => { out.textContent = n(start + sum); done(); }; if (calm.matches) return end();
  const x0 = a.left - P.left + a.width / 2 - 20, y0 = a.top - P.top + a.height / 2 - 20, x1 = z.left - P.left + z.width / 2 - 20, y1 = z.top - P.top + z.height / 2 - 20; let got = 0;
  for (let i = 0; i < N; i++) {
    const s = document.createElement('img'); s.src = sock; s.className = 'fly'; s.alt = ''; ph.append(s); const t = i / N * Math.PI * 2, dx = Math.cos(t) * (46 + i % 3 * 16), dy = Math.sin(t) * (34 + i % 2 * 16);
    const k = [], put = (x, y, q, r) => `translate(${x}px,${y}px) scale(${q}) rotate(${r}deg)`; k.push({ transform: put(x0, y0, .3, 0), offset: 0, easing: 'cubic-bezier(.2,.9,.4,1)' }, { transform: put(x0 + dx, y0 + dy, 1.15, dx), offset: .38, easing: 'cubic-bezier(.6,0,.9,.6)' }, { transform: put(x1, y1, .75, 360), offset: 1 });
    s.animate(k, { duration: 720, delay: i * 45, fill: 'both' }).onfinish = () => { s.remove(); if (!out.isConnected) return; got++; out.textContent = n(start + Math.round(sum * got / N)); purse.classList.remove('hit'); void purse.offsetWidth; purse.classList.add('hit'); if (got === N) end(); };
  }
}
$('stand').addEventListener('click', e => {
  const ph = $('stand').firstChild, b = e.target.closest('button'); if (!b) return;
  if (b.matches('.sw')) return b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true');
  if (b.dataset.pick) { UIScreens.choose(b.dataset.pick); return mount($('stand'), big.v, 'shop'); }
  if (b.dataset.go) { location.hash = `${big.v}-${b.dataset.go}`; return; } if (b.matches('.fridge')) { location.hash = `${big.v}-gift`; return; }
  if (b.matches('.shut') && big.s !== 'kit') { location.hash = `${big.v}-city`; return; }
  if (b.dataset.take) {
    const sum = +b.dataset.take, text = b.dataset.then || 'Спасибо!'; delete b.dataset.take; const stage = ph.querySelector('[data-burst]');
    burst(ph, stage.querySelector('.heap'), sum, () => { if (!b.isConnected) return; b.classList.add(b.dataset.then ? 'x' : 'taken'); b.querySelector('span').textContent = text; setTimeout(() => { if (b.isConnected) mount($('stand'), big.v, big.s); }, 2600); }); stage.classList.add('done1');
  }
});
route();
}
