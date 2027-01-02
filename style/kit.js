// Общий набор интерфейса: ровное окно с шапкой, счётчик носков, главная кнопка, отметки счёта, нижняя панель. Весь вид в kit.css.
// Окно одевается само: .veil > .window и dialog > .window попадают в карточку с шапкой. Остальному хватает классов из kit.css.
const Kit = (() => {
  const INK = '#33253f', WIN = '.veil>.window,dialog>.window', f = v => +v.toFixed(1), soft = matchMedia('(prefers-reduced-motion:reduce)');
  const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18"/></svg>';
  // ---- окно: название и крестик в шапке, содержимое листается под ней. Счётчик носков висит над окном, там же, где кошелёк в городе ----
  function wrap(win) {
    if (win.closest('.kwin')) return; const box = document.createElement('div'), veil = win.parentNode; box.className = 'kwin'; box.innerHTML = `<div class="khead" hidden><div class="ktitle"></div><button type="button" class="back" data-close aria-label="Закрыть" hidden>${X}</button></div><div class="kbody"></div>`; win.replaceWith(box); box.lastChild.append(win);
    if (veil.matches('.veil')) { for (const a of ['role', 'aria-modal', 'aria-labelledby']) if (win.hasAttribute(a)) { veil.setAttribute(a, win.getAttribute(a)); win.removeAttribute(a); } box.insertAdjacentHTML('beforebegin', '<div class="kline" hidden><span class="sockc" data-sock role="img"><img alt=""><b></b></span></div>'); }
  }
  const num = n => n < 1e4 ? n.toLocaleString('ru') : `${(Math.floor(n / 100) / 10).toLocaleString('ru')} т`;
  const tally = (s, n) => { const im = s.querySelector('img'); if (!im.src) im.src = svgURL(ICON['🧦']); s.querySelector('b').textContent = num(n); s.setAttribute('aria-label', `Носков: ${n}`); };
  // Звать сразу после innerHTML окна. close: показать крестик (true: закрытие ловит сама игра по data-close, функция: позвать её). socks: сколько носков в счётчике, странице нужен ICON
  function cap(win, { close = null, socks = null } = {}) {
    wrap(win); const box = win.closest('.kwin'), head = box.querySelector('.khead'), t = head.firstChild, x = head.lastChild, h = win.querySelector(':scope>h2:not([data-fur])'), line = box.parentNode.querySelector(':scope>.kline'); t.replaceChildren(); if (h) t.append(h);
    x.hidden = !close; x.onclick = typeof close === 'function' ? close : null; head.hidden = !h && !close; if (line) { line.hidden = socks == null; box.parentNode.classList.toggle('lined', socks != null); if (socks != null) tally(line.firstChild, socks); }
  }
  // Носки вылетают из from и садятся в счётчик окна: было n, станет n + sum
  function fly(win, from, n, sum, pic, done) {
    const veil = win.closest('.veil'), s = veil.querySelector('.sockc'); if (soft.matches || !sum || !from) { tally(s, n + sum); return setTimeout(done, soft.matches ? 0 : 500); }
    const a = from.getBoundingClientRect(), z = (s.querySelector('img') || s).getBoundingClientRect(), zx = z.left + z.width / 2, zy = z.top + z.height / 2, M = Math.min(10, sum), at = (x, y, q, r) => `translate(${x - 20}px,${y - 20}px) scale(${q}) rotate(${r}deg)`, x0 = a.left + a.width / 2, y0 = a.top + a.height / 2; let got = 0;
    for (let i = 0; i < M; i++) { const e = document.createElement('img'); e.src = pic; e.alt = ''; e.className = 'kfly'; veil.append(e); const t = i / M * 6.28, dx = Math.cos(t) * (46 + i % 3 * 16), dy = Math.sin(t) * (34 + i % 2 * 16); e.animate([{ transform: at(x0, y0, .3, 0), easing: 'cubic-bezier(.2,.9,.4,1)' }, { transform: at(x0 + dx, y0 + dy, 1.15, dx), offset: .38, easing: 'cubic-bezier(.6,0,.9,.6)' }, { transform: at(zx, zy, .6, 360) }], { duration: 720, delay: i * 45, fill: 'both' }).onfinish = () => { e.remove(); tally(s, n + Math.round(sum * ++got / M)); s.animate([{ scale: 1 }, { scale: 1.1 }, { scale: 1 }], 180); if (got === M) setTimeout(done, 350); }; }
  }

  // Счёт кружками: сделано синий с галочкой, ещё нет пустой
  const PIP = on => `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="${on ? '#35c46b' : '#fffaf0'}" stroke="${INK}" stroke-width="2.500"/>${on ? '<path d="M6.300 10.300L9 13L13.800 7.500" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>' : ''}</svg>`;
  const pips = (a, z) => `<span class="pips" aria-hidden="true">${Array.from({ length: z }, (_, i) => PIP(i < a)).join('')}</span>`;
  const TICK = '<svg class="ktick" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13L10 19L20 6" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // Ровная плашка для холста: { img, pad }. Пока картинка грузится, img.complete ложно
  const PLATE = { gold: ['#ffdf70', '#ffc93c', '#e59a1a'], milk: ['#fffdf6', '#fffaf0', '#e6d8c4'], pink: ['#ffc2db', '#ff9cc2', '#dc6796'], blue: ['#bfe8ff', '#8fd0f7', '#4d9fcf'] };
  function patch(w, h, tone) {
    const [a, b, low] = PLATE[tone] || PLATE.milk, pad = 4, r = Math.min(20, h / 3), img = new Image(), box = (y, H, fill, line) => `<rect x="0" y="${f(y)}" width="${w}" height="${f(H)}" rx="${f(r)}" fill="${fill}"${line ? ` stroke="${INK}" stroke-width="3.500"` : ''}/>`;
    img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w + 2 * pad}" height="${h + 2 * pad}" viewBox="${-pad} ${-pad} ${w + 2 * pad} ${h + 2 * pad}"><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>${box(0, h, low)}${box(0, h - 7, 'url(#g)')}${box(0, h, 'none', true)}</svg>`)}`; return { img, pad };
  }

  const scan = root => { if (root.nodeType === 1) for (const e of [root, ...root.querySelectorAll(WIN)]) if (e.matches(WIN)) wrap(e); };
  scan(document.body); new MutationObserver(l => { for (const m of l) for (const n of m.addedNodes) scan(n); }).observe(document.body, { subtree: true, childList: true });
  return { patch, cap, fly, pips, num, TICK };
})();
