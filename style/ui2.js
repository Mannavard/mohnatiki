// Второй заход: интерфейс из самих мохнатиков. Три варианта, по два экрана: город и «Подарки». Сохранение страница не читает и не пишет.
{
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)'), { ear, eye, paw, foot } = Beastie, C = Beastie.C;
const im = (src, c = '') => `<img src="${src}" alt="" class="${c}" draggable="false">`, pic = k => svgURL(ICON[k]), prop = k => svgURL(PROP[k].svg), house = k => svgURL(HOUSE[k]), hero = i => monURL(World.HEROES[i].m), sock = pic('🧦'), horn = svgURL(GAMES[0].icon);
const SOFA = svgURL(SOFA_BACK.replace('</svg>', '') + SOFA_FRONT.replace(/^<svg[^>]*>/, '')), START = 348;
const line = (d, w = 4.5) => `<svg class="ln" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></svg>`, TICK = line('M4 13L10 19L20 6', 5), CROSS = line('M6 6L18 18M18 6L6 18', 5), NEXT = line('M9 5L16 12L9 19');
const BOWL = svgURL(`<svg ${XM} viewBox="0 0 80 52"><path d="M6 18Q10 4 24 8Q34 -2 46 6Q62 0 74 18Z" fill="#fff1c9" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/><rect x="33" y="7" width="13" height="9" rx="2" fill="#ffc931" stroke="${INK}" stroke-width="2.500" transform="rotate(-10 40 11)"/><path d="M3 18H77Q76 44 54 49H26Q4 44 3 18Z" fill="#4aa8ff" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/><path d="M12 25Q15 37 26 42" stroke="#c9e8ff" stroke-width="4.500" fill="none" stroke-linecap="round"/><circle cx="42" cy="33" r="4" fill="#fff"/><circle cx="56" cy="31" r="4" fill="#fff"/></svg>`);

const V = {
  1: { name: 'Рот', say: 'Окно это сам мохнатик. Рот открыт, в нём подарки. Зубы считают дни и задания, сделанное становится золотым зубом.' },
  2: { name: 'Носильщики', say: 'Окно это простая бумага, а безумие по краям: мохнатики приносят её на своих ногах и держат лапами.' },
  3: { name: 'Живые кнопки', say: 'Окно тихое, а живое всё, что можно нажать. Кнопка пушистая, с глазом. Неделя это гусеница.' },
};
const BEST = '1';
const DOORS = [[SOFA, 'Диван'], [monURL([1, 0, 1, 1]), 'Поход'], [horn, 'Игры']], NOTES = [[hero(1), 'Привал', 2, 3, 'Отдохни в походе'], [horn, 'Оркестр', 1, 1, 'Сыграй в Оркестр'], [monURL([2, 1, 0, 1]), 'Находки', 1, 4, 'Найди мохнатиков']];
const DAYS = [sock, hero(0), sock, hero(1), sock, hero(2), prop('suitcase')];
const purse = `<div class="purse" role="img" aria-label="Носки">${im(sock)}<b data-purse>${START}</b></div>`, folk = `<button type="button" class="purse folk" aria-label="Жители: 18">${im(monURL([0, 2, 1, 0]))}<b>18</b></button>`;
const X = `<button type="button" class="x" aria-label="Закрыть">${CROSS}</button>`, top2 = `<div class="top">${folk}${purse}</div>`, top1 = `<div class="top">${X}${purse}</div>`;
const heap = `<span class="heap" data-heap>${im(sock)}${im(sock)}${im(sock)}</span>`, loot = `<div class="loot"><div>${heap}<b>16 носков</b></div><div><span class="eat">${im(hero(0))}${im(BOWL)}</span><b>Каша</b></div></div>`;
const take = (t, more = '') => `<button type="button" class="go" data-take="16">${more}<span>${t}</span></button>`;
const meter = (a, z) => a >= z ? `<span class="meter full">${TICK}</span>` : `<span class="meter"><i style="width:${a / z * 100}%"></i><b>${a}/${z}</b></span>`;
const chest = `<span class="chest">${im(prop('chest0'))}<b>45</b></span>`;
const hint = `<p class="hint">${chest}<span>Три задания<br> откроют сундук</span></p>`;
const say = (cls = '') => `<button type="button" class="go say ${cls}" data-go="gift">${im(house('jar'), 'hs')}<span>Строим!<small>Огуречная контора</small></span>${NEXT}</button>`;

const S = {
  '1city': () => `${top2}<div class="low">${say('talk')}<div class="face" data-pelt="pink" data-r="74" data-tuft="12">${ear('round', 'pink', 'l')}${ear('round', 'pink', 'r')}<span class="eyes">${eye(50)}${eye(50)}</span><nav class="mouth">${DOORS.map(([p, t]) => `<button type="button" class="tooth">${im(p)}<b>${t}</b></button>`).join('')}</nav></div></div>`,
  '1gift': () => `${top1}<section class="beast" data-pelt="pink" data-r="76" data-tuft="13" data-step="17">${ear('round', 'pink', 'l')}${ear('round', 'pink', 'r')}<span class="feet">${foot('paw')}${foot('paw')}</span><span class="eyes">${eye(74)}${eye(74)}</span><h2>Подарки</h2>
    <div class="mouth"><ol class="upper">${DAYS.map((p, i) => `<li class="tooth ${i < 1 ? 'gold' : i === 1 ? 'now' : ''}" aria-label="День ${i + 1}">${i < 1 ? TICK : im(p)}<b>${i + 1}</b></li>`).join('')}</ol>${loot}<div class="tongue">${take('Забрать всё')}</div>
    <div class="lower">${NOTES.map(([p, t, a, z, full]) => `<button type="button" class="tooth ${a >= z ? 'gold' : ''}" aria-label="${full}: ${a} из ${z}">${im(p)}<b>${t}</b>${meter(a, z)}</button>`).join('')}</div></div>
    <p class="hint">${chest}<span>Три золотых зуба<br> откроют сундук</span></p></section>`,
  '2city': () => `${top2}<div class="low"><div class="carry">${paw('blue', 'pl')}${paw('blue', 'pr')}${say()}</div><nav class="signs">${DOORS.map(([p, t], i) => `<button type="button" class="sign">${im(hero(i), 'who')}<span>${im(p)}<b>${t}</b></span>${paw(['pink', 'blue', 'gold'][i], 'pl')}${paw(['pink', 'blue', 'gold'][i], 'pr')}</button>`).join('')}</nav></div>`,
  '2gift': () => `${top1}<section class="sheet"><span class="crew">${im(hero(1))}${im(hero(0))}${im(hero(2))}</span><span class="feet">${foot('boot')}${foot('paw')}${foot('wheel')}</span><div class="paper"><h2>Подарки</h2>${loot}${take('Забрать всё')}
    <ol class="days">${DAYS.map((p, i) => `<li class="${i < 1 ? 'got' : i === 1 ? 'now' : ''}" aria-label="День ${i + 1}">${i < 1 ? TICK : im(p)}<b>${i + 1}</b></li>`).join('')}</ol>
    <div class="three">${NOTES.map(([p, t, a, z, full]) => `<button type="button" class="note" aria-label="${full}: ${a} из ${z}">${im(p)}<b>${t}</b>${meter(a, z)}</button>`).join('')}</div>${hint}</div>${paw('blue', 'p1')}${paw('pink', 'p2')}${paw('pink', 'p3')}${paw('gold', 'p4')}</section>`,
  '3city': () => `${top2}<div class="low"><div class="pet" data-pelt="gold" data-r="34" data-tuft="9">${ear('long', 'gold', 'l')}${ear('long', 'gold', 'r')}${say()}${eye(44)}</div><nav class="balls">${DOORS.map(([p, t], i) => `<button type="button" class="ball"><span class="fuzz" data-pelt="grey" data-r="40" data-tuft="8" data-step="12">${ear(['round', 'sharp', 'long'][i], 'grey', 'l')}${ear(['round', 'sharp', 'long'][i], 'grey', 'r')}<i class="disk">${im(p)}</i></span><b>${t}</b></button>`).join('')}</nav></div>`,
  '3gift': () => `${top1}<section class="sheet plain"><div class="paper"><h2>Подарки</h2>${loot}<div class="pet" data-pelt="gold" data-r="34" data-tuft="9">${ear('long', 'gold', 'l')}${ear('long', 'gold', 'r')}${take('Забрать всё')}${eye(46)}</div>
    <ol class="worm">${DAYS.map((p, i) => `<li class="${i < 1 ? 'got' : i === 1 ? 'now' : ''}" aria-label="День ${i + 1}"><span data-pelt="${i < 1 ? 'pink' : i === 1 ? 'pink' : 'grey'}" data-r="20" data-tuft="4" data-step="8" data-line="2">${i < 1 ? TICK : im(p)}</span><b>${i + 1}</b></li>`).join('')}</ol>
    <div class="three">${NOTES.map(([p, t, a, z, full]) => `<button type="button" class="note" aria-label="${full}: ${a} из ${z}">${im(p)}<b>${t}</b>${meter(a, z)}</button>`).join('')}</div>${hint}</div></section>`,
};
const mount = (box, v, s) => { box.innerHTML = `<div class="ph v${v} s-${s}"><div class="bg"></div><div class="haze"></div>${s === 'gift' ? '<div class="mist"></div>' : ''}${S[v + s]()}</div>`; Beastie.all(box); };

// ---- страница ----
const size = new ResizeObserver(l => { for (const e of l) e.target.style.setProperty('--k', e.contentRect.width / 360); });
function page() {
  $('main').innerHTML = Object.entries(V).map(([k, v]) => `<section class="var"><h2>${k}. ${v.name}${k === BEST ? '<em>Советую</em>' : ''}</h2><p>${v.say}</p><div class="two"><div class="thumb" data-h="${k}-city" tabindex="0" role="button" aria-label="${v.name}: город крупно"></div><div class="thumb" data-h="${k}-gift" tabindex="0" role="button" aria-label="${v.name}: подарки крупно"></div></div></section>`).join('');
  for (const t of document.querySelectorAll('.thumb')) { mount(t, ...t.dataset.h.split('-')); t.firstChild.inert = true; size.observe(t); t.onclick = () => { location.hash = t.dataset.h; }; t.onkeydown = e => { if (e.key === 'Enter') t.click(); }; }
}
let big = null;
function route() {
  const [v, s] = location.hash.slice(1).split('-'); big = S[v + s] ? { v, s } : null; if (!big) { if ($('big').open) $('big').close(); return; }
  mount($('stand'), v, s); $('ctl').innerHTML = Object.keys(V).map(k => `<button type="button" data-h="${k}-${s}" aria-pressed="${k === v}" aria-label="${V[k].name}">${k}</button>`).join('') + `<button type="button" data-h="${v}-${s === 'city' ? 'gift' : 'city'}">${s === 'city' ? 'Подарки' : 'Город'}</button><button type="button" data-h="">Назад</button>`; if (!$('big').open) $('big').showModal();
}
addEventListener('hashchange', route); $('ctl').onclick = e => { const b = e.target.closest('[data-h]'); if (b) location.hash = b.dataset.h; }; $('big').addEventListener('cancel', e => { e.preventDefault(); location.hash = ''; });

// Глаза смотрят туда, где палец
function look(x, y) { for (const e of $('stand').querySelectorAll('.eye')) { const r = e.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 120) * r.width * .17; e.style.setProperty('--ex', `${dx / d * k}px`); e.style.setProperty('--ey', `${dy / d * k}px`); } }
$('stand').addEventListener('pointermove', e => look(e.clientX, e.clientY)); $('stand').addEventListener('pointerdown', e => look(e.clientX, e.clientY));

// Носки летят в счётчик, глаза провожают. Цифры одной ширины
function burst(ph, sum, done) {
  const out = ph.querySelector('[data-purse]'), pu = out.parentNode, P = ph.getBoundingClientRect(), a = ph.querySelector('[data-heap]').getBoundingClientRect(), z = pu.querySelector('img').getBoundingClientRect(), N = Math.min(10, sum); if (calm.matches) { out.textContent = START + sum; return done(); }
  const x0 = a.left - P.left + a.width / 2 - 20, y0 = a.top - P.top + a.height / 2 - 20, x1 = z.left - P.left + z.width / 2 - 20, y1 = z.top - P.top + z.height / 2 - 20, put = (x, y, q, r) => `translate(${x}px,${y}px) scale(${q}) rotate(${r}deg)`; let got = 0; look(a.left, a.top); setTimeout(() => look(z.left, z.top), 320);
  for (let i = 0; i < N; i++) { const s = document.createElement('img'); s.src = sock; s.alt = ''; s.className = 'fly'; ph.append(s); const t = i / N * 6.28, dx = Math.cos(t) * (46 + i % 3 * 16), dy = Math.sin(t) * (34 + i % 2 * 16); s.animate([{ transform: put(x0, y0, .3, 0), easing: 'cubic-bezier(.2,.9,.4,1)' }, { transform: put(x0 + dx, y0 + dy, 1.15, dx), offset: .38, easing: 'cubic-bezier(.6,0,.9,.6)' }, { transform: put(x1, y1, .75, 360) }], { duration: 720, delay: i * 45, fill: 'both' }).onfinish = () => { s.remove(); if (!out.isConnected) return; out.textContent = START + Math.round(sum * ++got / N); pu.classList.remove('hit'); void pu.offsetWidth; pu.classList.add('hit'); if (got === N) done(); }; }
}
$('stand').addEventListener('click', e => {
  const b = e.target.closest('button'), ph = $('stand').firstChild; if (!b) return; if (b.dataset.go) { location.hash = `${big.v}-${b.dataset.go}`; return; }
  if (b.matches('.x')) { const to = `${big.v}-city`, w = ph.querySelector('section'); if (calm.matches) { location.hash = to; return; } ph.classList.add('bye'); w.addEventListener('animationend', () => { location.hash = to; }, { once: true }); return; }
  if (b.dataset.take) { const n = +b.dataset.take; delete b.dataset.take; ph.classList.add('taken'); burst(ph, n, () => { if (!b.isConnected) return; b.querySelector('span').textContent = 'Ням!'; setTimeout(() => { if (b.isConnected) mount($('stand'), big.v, big.s); }, 2400); }); }
});
page(); route();
}
