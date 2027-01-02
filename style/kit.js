// Общий набор интерфейса: рот мохнатика вместо окна, носок-счётчик, вязаная главная кнопка, пуговицы. Вид в kit.css.
// Растяжимое (шерсть, носок, вязка) строится по размеру элемента и ложится фоном на ::before, поэтому переживает любой innerHTML.
// Одевается само: button.go, [data-knit], [data-sock], [data-pelt]. На Flutter те же контуры это Path, готовый рисунок кэшируется по размеру.
const Kit = (() => {
  const INKY = '#33253f', S = (w = 3) => `stroke="${INKY}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`, f = v => +v.toFixed(1), PINK = ['#ffb3d5', '#ff6fae', '#f5639f'];
  const uri = svg => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, draw = (w, h, p, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w + 2 * p}" height="${h + 2 * p}" viewBox="${-p} ${-p} ${w + 2 * p} ${h + 2 * p}">${body}</svg>`;

  // ---- шерсть: обход скруглённого прямоугольника, пряди падают вниз с обеих сторон. При одном размере рисунок всегда один и тот же ----
  function walk(w, h, r) {
    r = Math.min(r, w / 2, h / 2); const q = Math.PI * r / 2, arc = (cx, cy, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a)];
    const L = [[w / 2 - r, d => [w / 2 + d, 0, 0, -1]], [q, d => arc(w - r, r, -Math.PI / 2 + d / r)], [h - 2 * r, d => [w, r + d, 1, 0]], [q, d => arc(w - r, h - r, d / r)], [w - 2 * r, d => [w - r - d, h, 0, 1]], [q, d => arc(r, h - r, Math.PI / 2 + d / r)], [h - 2 * r, d => [0, h - r - d, -1, 0]], [q, d => arc(r, r, Math.PI + d / r)], [w / 2 - r, d => [r + d, 0, 0, -1]]], len = L.reduce((s, l) => s + l[0], 0);
    return { len, at(d) { d = (d % len + len) % len; for (const [l, g] of L) { if (d <= l) return g(d); d -= l; } return L[0][1](0); } };
  }
  function fur(w, h, r, tuft, step) {
    const p = walk(w, h, r), n = Math.max(8, Math.round(p.len / step / 2) * 2), d = p.len / n, out = (t, k) => { const [x, y, a, b] = p.at(t); return `${f(x + a * k)} ${f(y + b * k)}`; }; let s = `M${out(0, 0)}`;
    for (let i = 0; i < n; i++) { const a = i * d, k = tuft * (.78 + (i * 7 % 5) * .11); s += i >= n / 2 ? `Q${out(a + d * .25, k * .2)} ${out(a + d * .12, k)}Q${out(a + d * .8, k * .62)} ${out(a + d, 0)}` : `Q${out(a + d * .2, k * .62)} ${out(a + d * .88, k)}Q${out(a + d * .75, k * .2)} ${out(a + d, 0)}`; }
    return s + 'Z';
  }
  function pelt(w, h, o) {
    const r = +o.r || 60, tuft = +o.tuft || 12, step = +o.step || 16, [a, b, c] = PINK, p = walk(w - 18, h - 18, Math.max(6, r - 9)); let hairs = '';
    for (let d = 20; d < p.len; d += 47) { const [x, y, nx] = p.at(d), s = nx < 0 || x < w / 2 - 9 ? -1 : 1; hairs += `M${f(x + 9)} ${f(y + 7)}q${3 * s} 2 ${4 * s} 7`; }
    return [tuft + 5, `<linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".3" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient><path d="${fur(w, h, r, tuft, step)}" fill="url(#g)" ${S()}/><path d="${hairs}" fill="none" stroke="${c}" stroke-width="2.600" stroke-linecap="round"/>`];
  }

  // ---- вязка: ряды «ёлочек», по бокам резинка. gold: нажми сюда, milk: можно нажать, off: нельзя ----
  const WOOL = { gold: ['#eba016', '#ffd24a', '#f5803a', '#ffae70', '#c97a10'], milk: ['#e6d8bd', '#fff8e8', '#6fbdf0', '#b9e2ff', '#a99a80'], off: ['#cfc8d6', '#e6e1ea', '#b9b0c2', '#d6cfdc', '#a59cae'], pink: ['#f08bb5', '#ffc2db', '#d94f8d', '#f59ac2', '#a93f70'], blue: ['#7cc9ee', '#c6edff', '#2f8fd6', '#8fd0f7', '#2f6f9e'] };
  function knit(w, h, { wool }) {
    const [Y, L, R, r1, low] = WOOL[wool] || WOOL.gold, r = 17; let d = '', rib = '';
    for (let y = -8; y < h + 6; y += 9) for (let x = 16; x < w - 16; x += 15) d += `M${x + 2} ${y}l4.500 5M${x + 13} ${y}l-4.500 5`; for (const x of [3, w - 13]) for (let y = 5; y < h; y += 8) rib += `M${x} ${y}h10`;
    const E = `M${r} 2Q${f(w * .3)} -3 ${f(w * .52)} 2T${w - r - 3} 0Q${w + 1} 0 ${w - 1} ${r}Q${w - 4} ${f(h * .5)} ${w + 1} ${h - r}Q${w} ${h + 1} ${w - r} ${h - 2}Q${f(w * .66)} ${h + 3} ${f(w * .45)} ${h - 1}T${r - 2} ${h}Q-1 ${h} 2 ${h - r}Q4 ${f(h * .45)} -1 ${r + 2}Q0 2 ${r} 2Z`;
    return [12, `<clipPath id="c"><path d="${E}"/></clipPath><path d="${E}" transform="translate(0 6)" fill="${low}" ${S()}/><path d="${E}" fill="${Y}"/><g clip-path="url(#c)"><path d="${d}" stroke="${L}" stroke-width="5" stroke-linecap="round"/><path d="M-2 -4H16V${h + 4}H-2ZM${w - 16} -4H${w + 3}V${h + 4}H${w - 16}Z" fill="${R}"/><path d="${rib}" stroke="${r1}" stroke-width="4" stroke-linecap="round"/></g><path d="${E}" fill="none" ${S()}/>`];
  }
  // Носок на двух прищепках: число на голенище
  function sock(w, h, { bare }) {
    const d = `M${w - 2} 3L42 2Q14 0 10 22L4 ${h - 19}Q-1 ${h} 17 ${h}Q33 ${h} 36 ${h - 13}L38 47L${w - 2} 48Q${w + 2} 25 ${w - 2} 3Z`, peg = (x, r) => `<g transform="translate(${x} -14) rotate(${r})"><path d="M3 2H10L11 24Q7 27 2 24Z" fill="#e8a65c" ${S(2.5)}/><path d="M2 12H11" ${S(2.5)}/></g>`;
    return [18, `<clipPath id="c"><path d="${d}"/></clipPath><path d="${d}" fill="#8fd6ff"/><g clip-path="url(#c)"><circle cx="13" cy="6" r="21" fill="#ffcd34"/><path d="M-5 ${h - 17}H44V${h + 5}H-5Z" fill="#ffcd34"/><path d="M${w - 15} 0V50M${w - 4} 0V50" stroke="#ffcd34" stroke-width="6.500"/><path d="M2 ${h - 24}L40 ${h - 21}" stroke="#4aa8ff" stroke-width="5"/></g><path d="${d}" fill="none" ${S()}/>${bare ? '' : peg(36, -5) + peg(w - 31, 6)}`];
  }

  // ---- одеть элемент ----
  const WIN = '.veil>.window,dialog>.window', SKIN = { pelt, knit, sock }, made = new Map(), TITLE = '.go,[data-knit],[data-sock],[data-pelt]';
  const kind = e => e.hasAttribute('data-sock') ? 'sock' : e.hasAttribute('data-pelt') ? 'pelt' : 'knit';
  const wool = e => e.disabled || e.matches('.no') ? 'off' : e.matches('.go') || e.dataset.knit === 'gold' ? 'gold' : 'milk';
  function dress(e) {
    if (!e.classList.contains('kit')) e.classList.add('kit'); /* лишнее add() разбудило бы наблюдателя ещё раз, и так по кругу */ const k = kind(e), w = e.offsetWidth, h = e.offsetHeight; if (!w || !h) return; const o = k === 'knit' ? { wool: wool(e) } : k === 'sock' ? { bare: e.dataset.sock === 'bare' } : e.dataset, key = [k, w, h, k === 'knit' ? o.wool : k === 'sock' ? o.bare : [o.r, o.tuft, o.step]].join(); if (e.kitKey === key) return; e.kitKey = key;
    let q = made.get(key); if (!q) { const [p, body] = SKIN[k](w, h, o); if (made.size > 240) made.clear(); made.set(key, q = [p, uri(draw(w, h, p, body))]); }
    e.style.setProperty('--skin', q[1]); e.style.setProperty('--out', -q[0] + 'px');
  }
  const ro = new ResizeObserver(l => { for (const x of l) dress(x.target); });
  function put(e) { if (!e.kit) { e.kit = true; ro.observe(e); } if (e.matches('.go')) bounce(e); dress(e); }
  // Буквы стоят вразнобой, но не двигаются. Вслух читается обычный текст
  const hop = t => `<span class="hop" aria-hidden="true">${t.trim().split(/\s+/).map((w, j) => `<span>${[...w].map((c, i) => `<i style="--r:${[-5, 4, -2, 6, -4, 3][(i + j * 2) % 6]}deg;--y:${[1, -2, 1, -1, 2, -1][(i + j) % 6]}px">${c}</i>`).join('')}</span>`).join(' ')}</span><span class="sr">${t}</span>`;
  const bounce = e => { const n = e.childNodes; if (n.length === 1 && n[0].nodeType === 3 && n[0].data.trim() && n[0].data.length < 22) e.innerHTML = hop(n[0].data); };
  function scan(root) { if (root.nodeType !== 1) return; if (root.matches(TITLE)) put(root); for (const e of root.querySelectorAll(TITLE)) put(e); for (const e of [root, ...root.querySelectorAll(WIN)]) if (e.matches(WIN)) window_(e); }
  function watch() {
    scan(document.body);
    new MutationObserver(l => { for (const m of l) { if (m.type === 'attributes') { if (m.target.matches(TITLE)) put(m.target); } else { for (const n of m.addedNodes) scan(n); if (m.target.matches?.('.go')) put(m.target); } } }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'disabled', 'data-sock'] });
  }

  // ---- мохнатик вокруг окна ----
  const EAR = `<svg viewBox="0 0 70 66" aria-hidden="true"><path d="M8 62Q2 40 8 26Q4 22 9 18Q12 8 22 8Q26 2 33 5Q42 0 48 7Q58 8 60 18Q68 24 64 34Q68 46 60 62Z" fill="${PINK[1]}" ${S()}/><path d="M20 60Q14 42 20 30Q28 18 40 21Q52 26 52 40Q52 52 46 60Z" fill="#ffd3e4"/></svg>`;
  const EYES = '<i class="eye"><i></i></i><i class="eye"><i></i></i>', HEAD = `<i class="kear l">${EAR}</i><i class="kear r">${EAR}</i><span class="eyes" aria-hidden="true">${EYES}</span>`;
  const FOOT = `<svg viewBox="0 0 74 40" aria-hidden="true"><path d="M6 30Q2 14 16 10Q34 2 54 10Q72 14 68 30Q60 39 37 38Q14 39 6 30Z" fill="${PINK[1]}" ${S()}/><path d="M26 37V27M44 37V27" ${S()}/></svg>`;
  const PAW = `<svg viewBox="0 0 54 46" aria-hidden="true"><path d="M5 20Q0 9 8 7Q11 -1 20 4Q27 -2 34 4Q43 -1 46 7Q54 9 49 20Q52 32 46 38Q42 46 35 41Q27 47 19 41Q12 46 8 38Q2 32 5 20Z" fill="${PINK[1]}" ${S()}/><path d="M19 40V29M35 40V29" ${S()}/><path d="M12 13q5 -4 10 -2M31 11q6 -1 9 3" stroke="${PINK[0]}" stroke-width="3.500" fill="none" stroke-linecap="round"/></svg>`;
  const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18"/></svg>';
  // Завернуть окно в мохнатика: название на лбу, само окно во рту. Верёвка с пуговицей и носком висит над ним
  function window_(win) {
    if (win.closest('.maw')) return; const maw = document.createElement('div'), veil = win.parentNode; maw.className = 'maw'; Object.assign(maw.dataset, { pelt: '', r: 62, tuft: 13, step: 17 });
    maw.innerHTML = `${HEAD}<i class="feet" aria-hidden="true">${FOOT}${FOOT}</i><div class="cap"></div><div class="jaw"></div>`; win.replaceWith(maw); maw.lastChild.append(win);
    if (veil.matches('.veil')) { for (const a of ['role', 'aria-modal', 'aria-labelledby']) if (win.hasAttribute(a)) { veil.setAttribute(a, win.getAttribute(a)); win.removeAttribute(a); } maw.insertAdjacentHTML('beforebegin', `<div class="kline" hidden><button type="button" class="back" data-close aria-label="Закрыть">${X}</button><span class="sockc" data-sock role="img"><b></b><i></i></span></div>`); put(veil.querySelector('.sockc')); }
    put(maw);
  }
  const num = n => n < 1e4 ? n.toLocaleString('ru') : `${(Math.floor(n / 100) / 10).toLocaleString('ru')} т`;
  // Звать сразу после innerHTML окна. close: показать пуговицу (true: закрытие ловит сама игра по data-close, функция: позвать её). socks: сколько носков в счётчике
  function cap(win, { close = null, socks = null } = {}) {
    window_(win); const maw = win.closest('.maw'), c = maw.querySelector('.cap'), h = win.querySelector(':scope>h2:not([data-fur])'), line = maw.parentNode.querySelector(':scope>.kline'); c.replaceChildren(); if (h) { if (h.childElementCount === 0) h.innerHTML = hop(h.textContent); c.append(h); } maw.classList.remove('taken');
    if (line) { line.hidden = !close && socks == null; maw.parentNode.classList.toggle('lined', !line.hidden); const b = line.firstChild, s = line.lastChild; b.hidden = !close; b.onclick = typeof close === 'function' ? close : null; s.hidden = socks == null; if (socks != null) tally(s, socks); }
  }
  const tally = (s, n) => { s.firstChild.textContent = num(n); s.setAttribute('aria-label', `Носков: ${n}`); };
  // Носки вылетают из from и садятся в счётчик окна: было n, станет n + sum
  const soft = matchMedia('(prefers-reduced-motion:reduce)');
  function fly(win, from, n, sum, pic, done) {
    const veil = win.closest('.veil'), s = veil.querySelector('.sockc'), maw = win.closest('.maw'); maw.classList.add('taken'); if (soft.matches || !sum || !from) { tally(s, n + sum); return setTimeout(done, soft.matches ? 0 : 500); }
    const a = from.getBoundingClientRect(), z = s.lastChild.getBoundingClientRect(), M = Math.min(10, sum), at = (x, y, q, r) => `translate(${x - 20}px,${y - 20}px) scale(${q}) rotate(${r}deg)`, x0 = a.left + a.width / 2, y0 = a.top + a.height / 2; let got = 0; look(z.left, z.top);
    for (let i = 0; i < M; i++) { const e = document.createElement('img'); e.src = pic; e.alt = ''; e.className = 'kfly'; veil.append(e); const t = i / M * 6.28, dx = Math.cos(t) * (46 + i % 3 * 16), dy = Math.sin(t) * (34 + i % 2 * 16); e.animate([{ transform: at(x0, y0, .3, 0), easing: 'cubic-bezier(.2,.9,.4,1)' }, { transform: at(x0 + dx, y0 + dy, 1.15, dx), offset: .38, easing: 'cubic-bezier(.6,0,.9,.6)' }, { transform: at(z.left, z.top, .6, 360) }], { duration: 720, delay: i * 45, fill: 'both' }).onfinish = () => { e.remove(); tally(s, n + Math.round(sum * ++got / M)); s.animate([{ rotate: '0deg' }, { rotate: '5deg' }, { rotate: '-4deg' }, { rotate: '0deg' }], 220); if (got === M) setTimeout(done, 350); }; }
  }
  // Глаза смотрят туда, где палец
  function look(x, y) { for (const e of document.querySelectorAll('.eye')) { const r = e.getBoundingClientRect(); if (!r.width) continue; const dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, q = Math.min(1, d / 120) * r.width * .17; e.style.setProperty('--ex', `${f(dx / d * q)}px`); e.style.setProperty('--ey', `${f(dy / d * q)}px`); } }
  for (const t of ['pointermove', 'pointerdown']) addEventListener(t, e => { if (e.pointerType === 'mouse' || t === 'pointerdown') look(e.clientX, e.clientY); }, { passive: true });

  // Счёт пуговицами: пришитая синяя, пустая белая
  const PIP = on => `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="${on ? '#3fb6ff' : '#fffaf0'}" ${S(2.5)}/>${on ? '<path d="M7.500 7.500L12.500 12.500M12.500 7.500L7.500 12.500" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>' : '<path d="M7.500 7.500h0M12.500 7.500h0M7.500 12.500h0M12.500 12.500h0" stroke="#9a8ca8" stroke-width="2.800" stroke-linecap="round"/>'}</svg>`;
  const pips = (a, z) => `<span class="pips" aria-hidden="true">${Array.from({ length: z }, (_, i) => PIP(i < a)).join('')}</span>`;
  const TICK = '<svg class="ktick" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13L10 19L20 6" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // Лицо внизу экрана: кнопки внутри становятся зубами. <div class="kface"><nav>…</nav></div>
  for (const e of document.querySelectorAll('.kface')) { Object.assign(e.dataset, { pelt: '', r: 74, tuft: 12, step: 16 }); e.insertAdjacentHTML('afterbegin', HEAD); }
  for (const e of document.querySelectorAll('.khold')) e.insertAdjacentHTML('beforeend', `<i class="kpaw l">${PAW}</i><i class="kpaw r">${PAW}</i>`);
  watch();
  // Вязаный лоскут для холста: { img, pad }. Пока картинка грузится, img.complete ложно
  const patch = (w, h, wool) => { const [pad, body] = knit(w, h, { wool }), img = new Image(); img.src = uri(draw(w, h, pad, body)).slice(5, -2); return { img, pad }; };
  return { patch, cap, fly, hop, pips, num, TICK, EYES, EAR, put: scan, fur };
})();
