// Живые детали интерфейса: шерсть любой формы, глаза, зубы, лапы, ноги. Всё растёт из тех же цветов и контура, что у мохнатиков в world/mon.js.
// Шерсть это контур прямоугольника со скруглением, по которому идут пряди. На Flutter: тот же обход в Path, готовый контур кэшируется по размеру.
const Beastie = (() => {
  const INKY = '#33253f', C = { pink: ['#ffb3d5', '#ff6fae', '#f5639f'], blue: ['#bfeaff', '#55c0ff', '#2389dc'], gold: ['#fff2a0', '#ffd23f', '#f0a313'], grey: ['#f4effa', '#d9d0e6', '#b7abc9'] };
  let uid = 0;
  // Обход скруглённого прямоугольника: точка и нормаль на расстоянии d от середины верха
  function walk(w, h, r) {
    r = Math.min(r, w / 2, h / 2); const q = Math.PI * r / 2, L = [[w / 2 - r, d => [w / 2 + d, 0, 0, -1]], [q, d => arc(w - r, r, -Math.PI / 2 + d / r)], [h - 2 * r, d => [w, r + d, 1, 0]], [q, d => arc(w - r, h - r, d / r)], [w - 2 * r, d => [w - r - d, h, 0, 1]], [q, d => arc(r, h - r, Math.PI / 2 + d / r)], [h - 2 * r, d => [0, h - r - d, -1, 0]], [q, d => arc(r, r, Math.PI + d / r)], [w / 2 - r, d => [r + d, 0, 0, -1]]];
    const arc = (cx, cy, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a)]; const len = L.reduce((s, l) => s + l[0], 0);
    return { len, at(d) { d = (d % len + len) % len; for (const [l, f] of L) { if (d <= l) return f(d); d -= l; } return L[0][1](0); } };
  }
  // Пряди падают вниз с обеих сторон. Длина прядей разная, но всегда одна и та же при одном размере: ничего не мерцает
  function fur(w, h, r, tuft = 10, step = 15) {
    const p = walk(w, h, r), n = Math.max(8, Math.round(p.len / step / 2) * 2), d = p.len / n, f = v => v.toFixed(1), out = (t, k) => { const [x, y, a, b] = p.at(t); return `${f(x + a * k)} ${f(y + b * k)}`; }; let s = `M${out(0, 0)}`;
    for (let i = 0; i < n; i++) { const a = i * d, k = tuft * (.78 + (i * 7 % 5) * .11), left = i >= n / 2; s += left ? `Q${out(a + d * .25, k * .2)} ${out(a + d * .12, k)}Q${out(a + d * .8, k * .62)} ${out(a + d, 0)}` : `Q${out(a + d * .2, k * .62)} ${out(a + d * .88, k)}Q${out(a + d * .75, k * .2)} ${out(a + d, 0)}`; }
    return s + 'Z';
  }
  function pelt(w, h, r, color, { tuft = 10, step = 15, line = 3, hair = true } = {}) {
    const [a, b, c] = C[color], id = 'p' + ++uid, P = tuft + 5; let hairs = '';
    if (hair) { const p = walk(w - 18, h - 18, Math.max(6, r - 9)); for (let d = 20; d < p.len; d += 47) { const [x, y, nx] = p.at(d), s = nx < 0 || x < w / 2 - 9 ? -1 : 1; hairs += `M${(x + 9).toFixed(1)} ${(y + 7).toFixed(1)}q${3 * s} 2 ${4 * s} 7`; } }
    return `<svg class="pelt" viewBox="${-P} ${-P} ${w + P * 2} ${h + P * 2}" style="left:${-P}px;top:${-P}px;width:${w + P * 2}px;height:${h + P * 2}px" aria-hidden="true"><linearGradient id="${id}" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".3" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient><path d="${fur(w, h, r, tuft, step)}" fill="url(#${id})" stroke="${INKY}" stroke-width="${line}" stroke-linejoin="round"/><path d="${hairs}" fill="none" stroke="${c}" stroke-width="2.600" stroke-linecap="round"/></svg>`;
  }
  // Обрастить: <div data-pelt="pink" data-r="40">. Перерисовывается, только когда сменился размер
  const ro = new ResizeObserver(l => { for (const e of l) grow(e.target); });
  function grow(el) { const w = el.offsetWidth, h = el.offsetHeight; if (!w || el.dataset.was === w + 'x' + h) return; el.dataset.was = w + 'x' + h; el.querySelector(':scope>.pelt')?.remove(); el.insertAdjacentHTML('afterbegin', pelt(w, h, +el.dataset.r || 30, el.dataset.pelt, { tuft: +el.dataset.tuft || 10, step: +el.dataset.step || 15, line: +el.dataset.line || 3 })); }
  const all = root => { for (const e of root.querySelectorAll('[data-pelt]')) { grow(e); ro.observe(e); } };

  const S3 = `stroke="${INKY}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  const svg = (w, h, body, cls = '') => `<svg class="${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
  const EAR = { // круглое, острое, длинное: как уши у мохнатиков
    round: ([a, b, c]) => svg(70, 66, `<path d="M8 62Q2 40 8 26Q4 22 9 18Q12 8 22 8Q26 2 33 5Q42 0 48 7Q58 8 60 18Q68 24 64 34Q68 46 60 62Z" fill="${b}" ${S3}/><path d="M20 60Q14 42 20 30Q28 18 40 21Q52 26 52 40Q52 52 46 60Z" fill="#ffd3e4"/>`, 'ear'),
    sharp: ([a, b, c]) => svg(70, 78, `<path d="M6 74L4 6L16 15L22 9L62 60L60 74Z" fill="${b}" ${S3}/><path d="M17 64L15 26L42 62Z" fill="#ffd3e4"/>`, 'ear'),
    long: ([a, b, c]) => svg(52, 104, `<path d="M8 100Q0 40 10 14Q18 0 28 4Q44 8 46 40Q48 74 42 100Z" fill="${b}" ${S3}/><path d="M18 94Q12 46 19 22Q25 12 31 18Q37 30 36 52Q36 78 33 94Z" fill="#ffd3e4"/>`, 'ear') };
  const ear = (kind, color, side) => `<i class="earbox ${side} ${kind}">${EAR[kind](C[color])}</i>`;
  const eye = (size, more = '') => `<i class="eye ${more}" style="--s:${size}px"><i></i></i>`;
  // Лапа, которая держится за край: сверху шерсть, снизу пальцы
  const paw = (color, cls = '') => svg(54, 46, `<path d="M5 20Q0 9 8 7Q11 -1 20 4Q27 -2 34 4Q43 -1 46 7Q54 9 49 20Q52 32 46 38Q42 46 35 41Q27 47 19 41Q12 46 8 38Q2 32 5 20Z" fill="${C[color][1]}" ${S3}/><path d="M19 40V29M35 40V29" ${S3}/><path d="M12 13q5 -4 10 -2M31 11q6 -1 9 3" stroke="${C[color][0]}" stroke-width="3.500" fill="none" stroke-linecap="round"/>`, 'paw ' + cls);
  const FOOT = { paw: c => svg(74, 40, `<path d="M6 30Q2 14 16 10Q34 2 54 10Q72 14 68 30Q60 39 37 38Q14 39 6 30Z" fill="${c[1]}" ${S3}/><path d="M26 37V27M44 37V27" ${S3}/>`), boot: () => svg(74, 44, `<path d="M14 3H46V20Q70 20 69 41H14Z" fill="#9a4b26" ${S3}/><path d="M14 9H46" stroke="#ffd23f" stroke-width="6"/><path d="M14 38H69" ${S3}/>`), wheel: () => svg(74, 44, `<path d="M8 8H66" ${S3} stroke-width="8"/><circle cx="37" cy="25" r="17" fill="#2b2233" ${S3}/><circle cx="37" cy="25" r="7" fill="#7dffcf"/>`) };
  const foot = (kind, color = 'pink') => `<i class="foot">${FOOT[kind](C[color])}</i>`;
  return { C, all, ear, eye, paw, foot, pelt };
})();
