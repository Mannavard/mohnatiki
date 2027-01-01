// Бельевая верёвка вместо кнопок из приложений: носок-счётчик, пуговица, вязаная главная кнопка. Всё рисуем сами.
// Растяжимое (sock, knit, scarf, mitten) строится по размеру элемента, как шерсть в ui2-art.js: на Flutter это тот же Path.
const Stuff = (() => {
  const K = '#33253f', S = (w = 3) => `stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`, f = v => +v.toFixed(1);
  const wrap = (w, h, body, p = 14) => `<svg class="skin" viewBox="${-p} ${-p} ${w + 2 * p} ${h + 2 * p}" style="left:${-p}px;top:${-p}px;width:${w + 2 * p}px;height:${h + 2 * p}px" aria-hidden="true">${body}</svg>`;
  // Кривой лоскут: края гуляют, углы разные
  const rag = (w, h, d = 0, r = 15) => `M${r + d} ${2 + d}Q${f(w * .3)} ${d - 3} ${f(w * .52)} ${d + 2}T${w - r - 3 - d} ${d}Q${w - d + 1} ${d} ${w - 1 - d} ${r + d}Q${w - 4 - d} ${f(h * .5)} ${w + 1 - d} ${h - r - d}Q${w - d} ${h - d + 1} ${w - r - d} ${h - 2 - d}Q${f(w * .66)} ${h + 3 - d} ${f(w * .45)} ${h - 1 - d}T${r - 2 + d} ${h - d}Q${d - 1} ${h - d} ${d + 2} ${h - r - d}Q${d + 4} ${f(h * .45)} ${d - 1} ${r + 2 + d}Q${d} ${d + 2} ${r + d} ${2 + d}Z`;
  const uid = () => 'sk' + Math.random().toString(36).slice(2, 8);
  // Вязка: каждая петля это две толстые нитки уголком, между ними видна тень
  const Y = '#eba016', L = '#ffd24a';
  const loops = (x0, x1, h, c = L) => { let d = ''; for (let y = -8; y < h + 6; y += 9) for (let x = x0; x < x1; x += 15) d += `M${x + 2} ${y}l4.500 5M${x + 13} ${y}l-4.500 5`; return `<path d="${d}" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`; };
  const rib = (x0, x1, h, c) => { let d = ''; for (let y = 5; y < h; y += 8) d += `M${x0 + 3} ${y}H${x1 - 3}`; return `<path d="${d}" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`; };
  const woolly = (w, h, d, body, back = '') => { const id = uid(); return wrap(w, h, `${back}<path d="${d}" transform="translate(0 6)" fill="#c97a10" ${S()}/><clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${Y}"/><g clip-path="url(#${id})">${body}</g><path d="${d}" fill="none" ${S()}/>`, 34); };
  // Лоскут с резинкой по бокам
  const knit = (w, h) => woolly(w, h, rag(w, h, 0, 17), `${loops(16, w - 16, h)}<path d="M-2 -4H16V${h + 4}H-2ZM${w - 16} -4H${w + 3}V${h + 4}H${w - 16}Z" fill="#f5803a"/>${rib(0, 16, h, '#ffae70')}${rib(w - 16, w + 1, h, '#ffae70')}`);
  // Шарф лежит поперёк: полосы у концов, бахрома наружу
  function scarf(w, h) {
    let fr = ''; for (let y = 7; y < h; y += 9) fr += `M4 ${y}L-9 ${y + (y % 2 ? 2 : -1)}M${w - 4} ${y}L${w + 9} ${y + (y % 2 ? -1 : 2)}`;
    const d = `M2 3Q${f(w * .25)} -3 ${f(w * .5)} 2T${w - 2} 1Q${w + 2} ${f(h / 2)} ${w - 1} ${h - 1}Q${f(w * .75)} ${h + 3} ${f(w * .5)} ${h - 1}T1 ${h - 2}Q-3 ${f(h / 2)} 2 3Z`, bar = (x, c) => `<path d="M${x} -4V${h + 4}" stroke="${c}" stroke-width="8"/>`;
    return woolly(w, h, d, loops(20, w - 20, h) + bar(4, '#f5803a') + bar(11, '#f5803a') + bar(18, '#fff1c4') + bar(w - 4, '#f5803a') + bar(w - 11, '#f5803a') + bar(w - 18, '#fff1c4'), `<path d="${fr}" stroke="${K}" stroke-width="8" stroke-linecap="round"/><path d="${fr}" stroke="#fff1c4" stroke-width="3.500" stroke-linecap="round"/>`);
  }
  // Варежка лежит на боку: слева манжета, большой палец вверх
  function mitten(w, h) {
    const t = f(w * .66), d = `M30 3Q${f(w * .4)} 0 ${t - 14} 3Q${t - 6} -13 ${t + 10} -23Q${t + 27} -31 ${t + 34} -17Q${t + 37} -7 ${t + 24} 3Q${w - 24} 2 ${w - 10} 12Q${w + 5} ${f(h * .5)} ${w - 10} ${h - 10}Q${w - 24} ${h + 1} ${f(w * .6)} ${h}T30 ${h - 2}L4 ${h + 1}Q-2 ${f(h / 2)} 4 -1Z`;
    return woolly(w, h, d, `<g transform="translate(0 -30)">${loops(28, w + 4, h + 34)}</g><path d="M${t - 14} 3Q${t + 4} 11 ${t + 25} 4" fill="none" stroke="#c97a10" stroke-width="3" stroke-linecap="round"/><path d="M-4 -6H28V${h + 6}H-4Z" fill="#f5803a"/>${rib(2, 27, h, '#ffae70')}<path d="M29 -4V${h + 4}" ${S(2.5)}/>`);
  }
  // Счётчик это сам носок: число на голенище
  function sock(w, h) {
    const d = `M${w - 2} 3L42 2Q14 0 10 22L4 ${h - 19}Q-1 ${h} 17 ${h}Q33 ${h} 36 ${h - 13}L38 47L${w - 2} 48Q${w + 2} 25 ${w - 2} 3Z`, id = uid();
    return wrap(w, h, `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="#8fd6ff" ${S(3)}/><g clip-path="url(#${id})"><circle cx="13" cy="6" r="21" fill="#ffcd34"/><path d="M-5 ${h - 17}H44V${h + 5}H-5Z" fill="#ffcd34"/><path d="M${w - 15} 0V50M${w - 4} 0V50" stroke="#ffcd34" stroke-width="6.500"/><path d="M2 ${h - 24}L40 ${h - 21}" stroke="#4aa8ff" stroke-width="5"/></g><path d="${d}" fill="none" ${S(3)}/>`);
  }
  const ro = new ResizeObserver(l => { for (const e of l) dress(e.target); });
  function dress(el) { const w = el.offsetWidth, h = el.offsetHeight, was = w + 'x' + h; if (!w || el.dataset.w3 === was) return; el.dataset.w3 = was; el.querySelector(':scope>.skin')?.remove(); const [k, ...a] = el.dataset.skin.split(' '); el.insertAdjacentHTML('afterbegin', { sock, knit, scarf, mitten }[k](w, h, ...a)); }
  const all = root => { for (const e of root.querySelectorAll('[data-skin]')) { dress(e); ro.observe(e); } };

  const svg = (w, h, b, c = '') => `<svg class="${c}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${b}</svg>`;
  // Закрыть: пуговица, крестик из ниток
  const X =
    svg(60, 64, `<circle cx="30" cy="35" r="26" fill="#a3283f" ${S()}/><circle cx="30" cy="30" r="26" fill="#ff6b6b" ${S()}/><circle cx="30" cy="30" r="18.500" fill="#f4525a" stroke="#b8324a" stroke-width="2.500"/><path d="M11 21Q16 9 28 8" stroke="#ffc2bd" stroke-width="4" fill="none" stroke-linecap="round"/><g fill="${K}"><circle cx="22" cy="22" r="4"/><circle cx="38" cy="22" r="4"/><circle cx="22" cy="38" r="4"/><circle cx="38" cy="38" r="4"/></g><path d="M22 22L38 38M38 22L22 38" ${S(9)}/><path d="M22 22L38 38M38 22L22 38" stroke="#fff6dc" stroke-width="5" stroke-linecap="round"/>`);
  const peg = svg(14, 30, `<path d="M3 2H11L12 27Q7 30 2 27Z" fill="#e8a65c" ${S(2.5)}/><path d="M2 13H12" ${S(2.5)}/>`, 'peg');
  const rope = `<svg class="rope" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 3Q50 20 100 3" fill="none" stroke="${K}" stroke-width="6" vector-effect="non-scaling-stroke"/><path d="M0 3Q50 20 100 3" fill="none" stroke="#f3dcb0" stroke-width="2.500" vector-effect="non-scaling-stroke"/></svg>`;
    // Счёт пуговицами, а не полоской
  const P = on => `<circle cx="10" cy="10" r="8" fill="${on ? '#3fb6ff' : '#fffaf0'}" ${S(2.5)}/>` + (on ? `<path d="M7.500 7.500L12.500 12.500M12.500 7.500L7.500 12.500" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>` : `<path d="M7.500 7.500h0M12.500 7.500h0M7.500 12.500h0M12.500 12.500h0" stroke="#9a8ca8" stroke-width="2.800" stroke-linecap="round"/>`);
  const pips = (a, z) => `<span class="pips" style="--n:${z}">${Array.from({ length: z }, (_, i) => svg(20, 20, P(i < a))).join('')}</span>`;
  return { all, X, peg, rope, pips };
})();
