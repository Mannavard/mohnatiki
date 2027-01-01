// Бельевая верёвка, набор «Носок»: рот из ui2, носок-счётчик, пуговица. Выбраны вязаная кнопка и «Зубастый» (Bitter), остальное для сравнения. Сохранение не трогаем.
{
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)'), { ear, eye, paw, foot } = Beastie, START = 348;
const im = (src, c = '') => `<img src="${src}" alt="" class="${c}" draggable="false">`, pic = k => svgURL(ICON[k]), prop = k => svgURL(PROP[k].svg), hero = i => monURL(World.HEROES[i].m), sock = pic('🧦'), horn = svgURL(GAMES[0].icon), jar = svgURL(HOUSE.jar);
const SOFA = svgURL(SOFA_BACK.replace('</svg>', '') + SOFA_FRONT.replace(/^<svg[^>]*>/, '')), TICK = `<svg class="ln" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13L10 19L20 6" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const BOWL = svgURL(`<svg ${XM} viewBox="0 0 80 52"><path d="M6 18Q10 4 24 8Q34 -2 46 6Q62 0 74 18Z" fill="#fff1c9" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/><rect x="33" y="7" width="13" height="9" rx="2" fill="#ffc931" stroke="${INK}" stroke-width="2.500" transform="rotate(-10 40 11)"/><path d="M3 18H77Q76 44 54 49H26Q4 44 3 18Z" fill="#4aa8ff" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/><path d="M12 25Q15 37 26 42" stroke="#c9e8ff" stroke-width="4.500" fill="none" stroke-linecap="round"/><circle cx="42" cy="33" r="4" fill="#fff"/><circle cx="56" cy="31" r="4" fill="#fff"/></svg>`);
const KIT = {
  1: { name: 'Вязаная', skin: 'knit', say: 'Кусок вязки с оранжевой резинкой по бокам.' },
  2: { name: 'Шарф', skin: 'scarf', say: 'Короткий шарф с полосами и бахромой.' },
  3: { name: 'Варежка', skin: 'mitten', say: 'Варежка лежит на боку и показывает большой палец.' },
};
const BEST = '1';
const FONT = { // face: заголовки, кнопки, числа; text: мелкие подписи, если сам шрифт мелко не читается
  bitter: ['Bitter', 900, 'Зубастый', 'Bitter', 1], bubbles: ['Rubik Bubbles', 400, 'Мохнатый', 'Rubik', 1], shantell: ['Shantell Sans', 800, 'Каракули', 'Shantell Sans', 1], seymour: ['Seymour One', 400, 'Толстяк', 'Rubik', .8], sofia: ['Sofia Sans Extra Condensed', 900, 'Дылда', 'Sofia Sans Extra Condensed', 1.42], rubik: ['Rubik', 700, 'Сейчас в игре', 'Rubik', 1] };
// Буквы пляшут, но стоят на месте: наклон у каждой свой и не меняется
const hop = t => `<span class="hop" aria-hidden="true">${t.split(' ').map((w, j) => `<span>${[...w].map((c, i) => `<i style="--r:${[-5, 4, -2, 6, -4, 3][(i + j * 2) % 6]}deg;--y:${[1, -2, 1, -1, 2, -1][(i + j) % 6]}px">${c}</i>`).join('')}</span>`).join(' ')}</span><span class="sr">${t}</span>`;
const DOORS = [[SOFA, 'Диван'], [monURL([1, 0, 1, 1]), 'Поход'], [horn, 'Игры']], NOTES = [[hero(1), 'Привал', 2, 3, 'Отдохни в походе'], [horn, 'Оркестр', 1, 1, 'Сыграй в Оркестр'], [monURL([2, 1, 0, 1]), 'Находки', 1, 4, 'Найди мохнатиков']], DAYS = [sock, hero(0), sock, hero(1), sock, hero(2), prop('suitcase')];
const N = `<b data-purse>${START}</b>`, PEGS = Stuff.peg + Stuff.peg;
const close = `<button type="button" class="x3" aria-label="Закрыть">${Stuff.X}</button>`;
const top = city => `<div class="top3">${Stuff.rope}${city ? `<button type="button" class="folk3 ball3" aria-label="Жители: 18" data-pelt="pink" data-r="24" data-tuft="6" data-step="10" data-line="3">${ear('round', 'pink', 'l')}${ear('round', 'pink', 'r')}<span class="mini">${eye(20)}${eye(20)}</span><b>18</b></button>` : close}<div class="purse3 sock3" data-skin="sock" role="img" aria-label="Носки">${PEGS}${N}<i data-aim></i></div></div>`;
const skin = k => `data-skin="${KIT[k].skin}"`, count = (a, z) => a >= z ? `<span class="done3">${TICK}</span>` : Stuff.pips(a, z);
const S = {
  city: k => `${top(1)}<div class="low"><button type="button" class="go3 say3" data-go="gift" ${skin(k)}>${im(jar, 'hs')}<span>${hop('Строим!')}<small>Огуречная контора</small></span>${paw('pink', 'pl')}${paw('pink', 'pr')}</button><div class="face" data-pelt="pink" data-r="74" data-tuft="12">${ear('round', 'pink', 'l')}${ear('round', 'pink', 'r')}<span class="eyes">${eye(50)}${eye(50)}</span><nav class="mouth">${DOORS.map(([p, t]) => `<button type="button" class="tooth">${im(p)}<b>${t}</b></button>`).join('')}</nav></div></div>`,
  gift: k => `${top()}<section class="beast" data-pelt="pink" data-r="76" data-tuft="13" data-step="17">${ear('round', 'pink', 'l')}${ear('round', 'pink', 'r')}<span class="feet">${foot('paw')}${foot('paw')}</span><span class="eyes">${eye(74)}${eye(74)}</span><h2>${hop('Подарки')}</h2><div class="mouth"><ol class="upper">${DAYS.map((p, i) => `<li class="tooth ${i < 1 ? 'gold' : i === 1 ? 'now' : ''}" aria-label="День ${i + 1}">${i < 1 ? TICK : im(p)}<b>${i + 1}</b></li>`).join('')}</ol>
    <div class="loot"><div><span class="heap" data-heap>${im(sock)}${im(sock)}${im(sock)}</span><b>16 носков</b></div><div><span class="eat">${im(hero(0))}${im(BOWL)}</span><b>Каша</b></div></div><div class="tongue"><button type="button" class="go3" data-take="16" ${skin(k)}><span>${hop('Забрать всё')}</span></button></div>
    <div class="lower">${NOTES.map(([p, t, a, z, full]) => `<button type="button" class="tooth ${a >= z ? 'gold' : ''}" aria-label="${full}: ${a} из ${z}">${im(p)}<b>${t}</b>${count(a, z)}</button>`).join('')}</div></div><p class="hint"><span class="chest3">${im(prop('chest0'))}</span><span>Три золотых зуба,<br> и 45 носков твои</span></p></section>`,
};
const mount = (box, k, s, f) => { const [n, w, , t, q] = FONT[f]; box.innerHTML = `<div class="ph v1 b-${KIT[k].skin} s-${s} f-${f}" style="--face:'${n}';--fw:${w};--text:'${t}';--fk:${q}"><div class="bg"></div><div class="haze"></div>${s === 'gift' ? '<div class="mist"></div>' : ''}${S[s](k)}</div>`; Beastie.all(box); Stuff.all(box); };

// ---- страница: #набор-экран-шрифт ----
const size = new ResizeObserver(l => { for (const e of l) e.target.style.setProperty('--k', e.contentRect.width / 360); }), thumb = (k, s, f, t) => `<div class="thumb" data-h="${k}-${s}-${f}" tabindex="0" role="button" aria-label="${t}, крупно"></div>`;
function page() {
  $('kits').innerHTML = Object.entries(KIT).map(([k, v]) => `<section class="var"><h2>${k}. ${v.name}${k === BEST ? '<em>Выбрано</em>' : ''}</h2><p>${v.say}</p><div class="two">${thumb(k, 'city', 'bitter', v.name + ': город')}${thumb(k, 'gift', 'bitter', v.name + ': подарки')}</div></section>`).join('');
  $('fonts').innerHTML = Object.entries(FONT).map(([f, v]) => `<section><h3>${v[2]}${f === 'bitter' ? ' ✓' : ''}</h3>${thumb(BEST, 'gift', f, 'Шрифт ' + v[2])}</section>`).join('');
  for (const t of document.querySelectorAll('.thumb')) { mount(t, ...t.dataset.h.split('-')); t.firstChild.inert = true; size.observe(t); t.onclick = () => { location.hash = t.dataset.h; }; t.onkeydown = e => { if (e.key === 'Enter') t.click(); }; }
}
let big = null;
function route() {
  const [k, s, f] = location.hash.slice(1).split('-'); big = KIT[k] && S[s] && FONT[f] ? { k, s, f } : null; if (!big) { if ($('big').open) $('big').close(); return; } const F = Object.keys(FONT), next = F[(F.indexOf(f) + 1) % F.length];
  mount($('stand'), k, s, f); $('ctl').innerHTML = Object.keys(KIT).map(q => `<button type="button" data-h="${q}-${s}-${f}" aria-pressed="${q === k}" aria-label="${KIT[q].name}">${q}</button>`).join('') + `<button type="button" data-h="${k}-${s}-${next}" aria-label="Другой шрифт">Шрифт: ${FONT[f][2]}</button><button type="button" data-h="" aria-label="Назад">✕</button>`; if (!$('big').open) $('big').showModal();
}
addEventListener('hashchange', route); $('ctl').onclick = e => { const b = e.target.closest('[data-h]'); if (b) location.hash = b.dataset.h; }; $('big').addEventListener('cancel', e => { e.preventDefault(); location.hash = ''; });
const to = s => { location.hash = `${big.k}-${s}-${big.f}`; };
function look(x, y) { for (const e of $('stand').querySelectorAll('.eye')) { const r = e.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, q = Math.min(1, d / 120) * r.width * .17; e.style.setProperty('--ex', `${dx / d * q}px`); e.style.setProperty('--ey', `${dy / d * q}px`); } }
for (const t of ['pointermove', 'pointerdown']) $('stand').addEventListener(t, e => look(e.clientX, e.clientY));
function burst(ph, sum, done) {
  const out = ph.querySelector('[data-purse]'), pu = out.parentNode, P = ph.getBoundingClientRect(), a = ph.querySelector('[data-heap]').getBoundingClientRect(), z = pu.querySelector('[data-aim]').getBoundingClientRect(), M = Math.min(10, sum); if (calm.matches) { out.textContent = START + sum; return done(); }
  const x0 = a.left - P.left + a.width / 2 - 20, y0 = a.top - P.top + a.height / 2 - 20, x1 = z.left - P.left - 20, y1 = z.top - P.top - 20, put = (x, y, q, r) => `translate(${x}px,${y}px) scale(${q}) rotate(${r}deg)`; let got = 0; look(a.left, a.top); setTimeout(() => look(z.left, z.top), 320);
  for (let i = 0; i < M; i++) { const s = document.createElement('img'); s.src = sock; s.alt = ''; s.className = 'fly'; ph.append(s); const t = i / M * 6.28, dx = Math.cos(t) * (46 + i % 3 * 16), dy = Math.sin(t) * (34 + i % 2 * 16); s.animate([{ transform: put(x0, y0, .3, 0), easing: 'cubic-bezier(.2,.9,.4,1)' }, { transform: put(x0 + dx, y0 + dy, 1.15, dx), offset: .38, easing: 'cubic-bezier(.6,0,.9,.6)' }, { transform: put(x1, y1, .6, 360) }], { duration: 720, delay: i * 45, fill: 'both' }).onfinish = () => { s.remove(); if (!out.isConnected) return; out.textContent = START + Math.round(sum * ++got / M); pu.classList.remove('hit'); void pu.offsetWidth; pu.classList.add('hit'); if (got === M) done(); }; }
}
$('stand').addEventListener('click', e => {
  const b = e.target.closest('button'), ph = $('stand').firstChild; if (!b) return; if (b.dataset.go) return to(b.dataset.go);
  if (b.matches('.x3')) { if (calm.matches) return to('city'); ph.classList.add('bye'); ph.querySelector('section').addEventListener('animationend', e => { if (e.animationName === 'bye') to('city'); }); return; }
  if (b.dataset.take) { const n = +b.dataset.take; delete b.dataset.take; ph.classList.add('taken'); burst(ph, n, () => { if (!b.isConnected) return; b.querySelector('span').innerHTML = hop('Ням!'); setTimeout(() => { if (b.isConnected) route(); }, 2400); }); }
});
page(); route();
}
