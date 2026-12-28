// Хаб: показывает общий мир и открывает игры. Правил здесь нет, они в world/world.js.
{
const $ = id => document.getElementById(id), db = World.open(), pic = k => svgURL(ICON[k]);
const plural = (n, [a, b, c]) => { const d = n % 10, h = n % 100; return `${n.toLocaleString('ru')} ${d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c}`; };
const SOFA = svgURL(SOFA_BACK.replace('</svg>', '') + SOFA_FRONT.replace(/^<svg[^>]*>/, ''));
const OLD = 'zip-src/mohnatiki-project/';
// frame: чужая страница открывается внутри хаба как есть, а кнопку «В город» даёт сам хаб
const GAMES = [
  { id: 'divan', name: 'Диван летит домой', href: 'divan/index.html', img: SOFA, note: s => s.games.divan?.best ? `Рекорд ${plural(s.games.divan.best, ['метр', 'метра', 'метров'])}` : 'Приносит носки и новых жителей' },
  { id: 'pohod', name: 'Поход', frame: 'pohod/index.html', img: monURL([1, 0, 1, 1]), note: s => s.games.pohod?.camp?.length ? `Приводит жителей. В лагере ждут: ${s.games.pohod.camp.length}` : 'Логические испытания. Приводит новых жителей' },
  { id: 'malysh', name: 'Малышам', frame: OLD + 'dodiki-malysham.html', img: pic('🏡'), note: () => 'Домики по цветам, без проигрыша' },
];
const LINES = {
  kisel: ['Каша готова. Комочки тоже', 'Я не толкаюсь, я помогаю', 'Кто съел мою ложку?'],
  valenok: ['Кактус первый начал', 'Сапоги левые. Оба', 'Пну, если попросишь вежливо'],
  glaz: ['Вижу носок. Он видит меня', 'Моргнула. Что я пропустила?', 'Второй носок существует. Я верю'],
};
const label = k => World.TRAITS.map((t, i) => `${t[0]}: ${t[1][k[i]]}`).join(', '), isHero = k => World.HEROES.some(h => World.toKey(h.m) === k);

const STREET = 12; // столько приходит из похода, столько и должно помещаться даже на телефоне
function street() { // сперва дошедшие из последнего похода, потом новенькие: ближе к середине, но не за спиной у героев
  const w = $('town').clientWidth, h = $('town').clientHeight, floor = 180 * Math.max(w / 1200, h / 560), last = db.s.games.pohod?.last || [];
  const folk = [...new Set([...last, ...db.s.residents.map(r => r.k).reverse()])].filter(k => !isHero(k)), line = Math.max(5, Math.floor(w / 72)), step = w / line;
  const heroes = [...document.querySelectorAll('.hero')].map(e => e.offsetLeft + e.offsetWidth / 2), xs = Array.from({ length: line }, (_, i) => (i + .5) * step), behind = x => w > 700 && heroes.some(c => Math.abs(c - x) < (h > 400 ? 100 : 75));
  const rows = Math.min(3, Math.ceil(STREET / Math.max(1, xs.filter(x => !behind(x)).length))), spots = [];
  for (let r = 0; r < rows; r++) for (let i = 0; i < line; i++) { const x = xs[i] + (rows > 1 ? (r % 2 ? .25 : -.25) * step : 0); spots.push({ x, r, y: floor * ((w > 700 ? .7 : .9) + (rows > 1 ? r * .3 : i % 2 * .1)), cost: Math.abs(x - w / 2) + r * w + (behind(x) ? 9 * w : 0) }); }
  spots.sort((a, b) => a.cost - b.cost);
  $('street').innerHTML = folk.slice(0, spots.length).map((k, i) => { const p = spots[i]; return `<img src="${monURL(World.toMon(k))}" alt="" style="left:${p.x}px;bottom:${p.y}px;z-index:${rows - p.r};animation-delay:${-i * .37}s">`; }).join('');
}
function draw() {
  const s = db.s; $('socks').textContent = s.socks.toLocaleString('ru'); $('folk').textContent = `Жители: ${s.residents.length} из 81`;
  $('heroes').innerHTML = World.HEROES.map(h => { const q = World.heroLevel(s.heroes[h.id]), max = q.l >= World.HERO_MAX;
    return `<button class="hero" type="button" data-hero="${h.id}"><img src="${monURL(h.m)}" alt=""><span class="plate"><span>${h.name}</span> <span>ур. ${q.l}</span><span class="xp bar"><i style="width:${max ? 100 : q.xp / q.need * 100}%"></i></span></span></button>`; }).join('');
  $('games').innerHTML = GAMES.map(g => `<a class="door btn" href="${g.href || '#' + g.id}"><img src="${g.img}" alt=""><span><b>${g.name}</b><small>${g.note(s)}</small></span></a>`).join('');
  $('warn').hidden = db.saved; if (!db.saved) $('warn').textContent = db.locked ? 'Сохранение из более новой версии игры. Здесь оно не изменится' : 'Браузер не разрешает сохранять. Прогресс пропадёт, когда закроешь страницу';
  street();
}
$('heroes').addEventListener('click', e => { const b = e.target.closest('.hero'); if (!b) return; const a = LINES[b.dataset.hero], old = b.querySelector('.say')?.textContent;
  document.querySelectorAll('.say').forEach(x => x.remove()); const say = document.createElement('span'); say.className = 'say'; say.setAttribute('role', 'status'); say.textContent = a[(a.indexOf(old) + 1) % a.length]; b.append(say);
  b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); setTimeout(() => say.remove(), 2600); });

function album() {
  $('sheet').innerHTML = `<div class="sheethead"><h2 id="st">Жители</h2><button type="button" data-close>Закрыть</button></div><p>${plural(db.s.residents.length, ['вид', 'вида', 'видов'])} из 81. Число показывает, сколько раз вы встречались.</p>
  <ul class="album">${[...db.s.residents].reverse().map(r => `<li class="${isHero(r.k) ? 'hero1' : ''}"><img src="${monURL(World.toMon(r.k))}" alt="${label(r.k)}" loading="lazy">×${r.n}</li>`).join('')}</ul>`;
  $('veil').hidden = false; $('sheet').scrollTop = 0; $('sheet').querySelector('[data-close]').focus();
}
const shut = () => { $('veil').hidden = true; $('folk').focus(); };
$('folk').onclick = album; $('veil').addEventListener('click', e => { if (e.target === $('veil') || e.target.closest('[data-close]')) shut(); });
addEventListener('keydown', e => { if (e.code === 'Escape' && !$('veil').hidden) shut(); });

// ---- игра внутри хаба: адрес #pohod, поэтому кнопка «назад» на телефоне тоже возвращает в город ----
let cameFromHub = false, leaving = false; // leaving: второй клик подряд не должен увести ещё на страницу назад
function route() {
  leaving = false;
  const g = GAMES.find(g => g.frame && '#' + g.id === location.hash); $('play').querySelector('iframe')?.remove(); $('play').hidden = !g;
  for (const el of document.querySelectorAll('header,main,nav')) el.inert = !!g;
  if (!g) { cameFromHub = false; db.reload(); draw(); return; }
  $('veil').hidden = true; $('playname').textContent = g.name; const f = document.createElement('iframe'); f.title = g.name; f.allow = 'autoplay'; f.src = g.frame; $('play').append(f); f.focus();
}
$('games').addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) cameFromHub = true; });
$('back').onclick = () => { if (leaving) return; leaving = true; if (cameFromHub) history.back(); else location.replace('#'); };
addEventListener('hashchange', route);
addEventListener('message', e => { if (e.data === 'mohnatiki:home' && e.source === $('play').querySelector('iframe')?.contentWindow) $('back').click(); }); // кнопка «В город» внутри игры

const fresh = () => { db.reload(); draw(); };
addEventListener('storage', e => { if (e.key === World.KEY || e.key === null) fresh(); }); addEventListener('pageshow', e => { if (e.persisted) fresh(); }); addEventListener('resize', street);
$('sockimg').src = pic('🧦'); $('scene').innerHTML = TOWN; FurText.all(); route();
}
