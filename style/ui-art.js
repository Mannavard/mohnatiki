// Материалы трёх вариантов: всё нарисовано здесь как SVG и отдаётся в CSS переменными --a-*, --b-*, --c-*.
// Плитки повторяются без шва, рамки тянутся по девяти частям (border-image). На Flutter: те же SVG один раз в ui.Image, дальше centerSlice и ImageShader.
const UIArt = (() => {
  const url = (w, h, body, vb = `0 0 ${w} ${h}`) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${body}</svg>`)}")`;
  const lin = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const rad = (id, stops, cx = .4, cy = .32, r = .75) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient>`;
  const V = {};

  // ---- А. Диван ----
  // Стёжка: пухлые ромбы, в углах пуговицы
  const quilt = (hi, mid, lo, seam, btn) => {
    const d = (x, y) => `<path d="M${x - 32} ${y}Q${x - 12} ${y - 12} ${x} ${y - 32}Q${x + 12} ${y - 12} ${x + 32} ${y}Q${x + 12} ${y + 12} ${x} ${y + 32}Q${x - 12} ${y + 12} ${x - 32} ${y}Z" fill="url(#q)"/>`;
    const b = (x, y) => `<circle cx="${x}" cy="${y + 1.500}" r="5.500" fill="${seam}"/><circle cx="${x}" cy="${y}" r="4.500" fill="${btn}" stroke="#7a3a10" stroke-width="1.200"/><path d="M${x - 2.200} ${y - 1.500}q1 -1.600 2.600 -1.500" stroke="#fff" stroke-width="1.300" fill="none" stroke-linecap="round"/>`;
    return url(64, 64, `<defs>${rad('q', [[0, hi], [.5, mid], [1, lo]])}</defs><path fill="${seam}" d="M0 0H64V64H0Z"/>${[[32, 0], [0, 32], [64, 32], [32, 64]].map(p => d(...p)).join('')}${[[0, 0], [64, 0], [0, 64], [64, 64], [32, 32]].map(p => b(...p)).join('')}`);
  };
  V['a-quilt'] = quilt('#ff8a62', '#ec5032', '#c7331d', '#97200f', '#ffcb3d');
  V['a-quilt2'] = quilt('#ff9f78', '#f4623f', '#d5422a', '#a82914', '#ffcb3d');
  // Кант: витой шнур по краю. Середина пустая
  const cord = (r, c1, c2) => `<rect x="8" y="8" width="104" height="104" rx="${r}" fill="none" stroke="#4a1410" stroke-width="15"/><rect x="8" y="8" width="104" height="104" rx="${r}" fill="none" stroke="${c1}" stroke-width="9"/><rect x="8" y="8" width="104" height="104" rx="${r}" fill="none" stroke="${c2}" stroke-width="9" stroke-dasharray="4 5"/><rect x="6.500" y="6.500" width="107" height="107" rx="${r + 1}" fill="none" stroke="#fff6c9" stroke-width="2" stroke-dasharray="3 6" stroke-dashoffset="-5"/>`;
  V['a-cord'] = url(120, 120, cord(34, '#ffcf45', '#e08d12'));
  // Бахрома: кисточки на тесьме
  V['a-fringe'] = url(16, 26, `<defs>${lin('f', [[0, '#ffdf70'], [1, '#e8930f']])}</defs><path d="M1.500 5H14.500L13.500 22Q11 25 8 24Q5 25 2.500 22Z" fill="url(#f)" stroke="#6b2a0a" stroke-width="1.600"/><path d="M5.500 10L5 21M8 10V22M10.500 10L11 21" stroke="#b9650a" stroke-width="1.200"/><path d="M0 0H16V8H0Z" fill="#c8331d"/><path d="M0 8H16" stroke="#6b2a0a" stroke-width="2"/><path d="M2 4H14" stroke="#ffcf45" stroke-width="2.400" stroke-dasharray="4 4" stroke-linecap="round"/>`);
  // Лён под текстом: почти гладкий, по краю строчка
  V['a-linen'] = url(24, 24, `<path fill="#fff3dc" d="M0 0H24V24H0Z"/><path d="M0 6H24M0 18H24M6 0V24M18 0V24" stroke="#fbe9ca" stroke-width="2"/>`);
  // Подушка под заголовок: вытянутые уголки с кисточками
  const tass = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-5 3L-7 17Q0 21 7 17L5 3Z" fill="#ffcf45" stroke="#4a1410" stroke-width="2.500" stroke-linejoin="round"/><path d="M-2 7L-3 16M2 7L3 16" stroke="#c97a0c" stroke-width="1.500"/><circle r="5" fill="#ffe28a" stroke="#4a1410" stroke-width="2.500"/></g>`;
  V['a-pillow'] = url(200, 100, `<defs>${lin('p', [[0, '#5ff0d8'], [.45, '#1fb9a6'], [1, '#0c8479']])}</defs>${tass(15, 17, 128)}${tass(185, 17, -128)}${tass(15, 83, 52)}${tass(185, 83, -52)}<path d="M16 16Q40 22 60 14Q100 9 140 14Q160 22 184 16Q176 34 180 50Q176 66 184 84Q160 78 140 86Q100 91 60 86Q40 78 16 84Q24 66 20 50Q24 34 16 16Z" fill="url(#p)" stroke="#073f3c" stroke-width="5" stroke-linejoin="round"/><path d="M27 26Q44 30 62 22Q100 17 138 22Q156 30 173 26" fill="none" stroke="#c9fff3" stroke-width="4" stroke-linecap="round"/><path d="M29 74Q46 70 62 78Q100 83 138 78Q154 70 171 74" fill="none" stroke="#08675f" stroke-width="3" stroke-dasharray="7 6" stroke-linecap="round"/>`, '-7 -7 214 114');
  // Валик подлокотника с торца
  V['a-roll'] = url(64, 64, `<defs>${rad('r', [[0, '#ff9a72'], [.6, '#ee5435'], [1, '#bb2f19']])}</defs><circle cx="32" cy="32" r="29" fill="url(#r)" stroke="#4a1410" stroke-width="4"/><path d="M32 12V24M32 40V52M12 32H24M40 32H52M18 18L26 26M46 18L38 26M18 46L26 38M46 46L38 38" stroke="#a32612" stroke-width="3" stroke-linecap="round"/><path d="M13 24Q18 13 29 10" stroke="#ffd2ba" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="32" cy="33" r="9" fill="#9c5206"/><circle cx="32" cy="31.500" r="8.500" fill="#ffcf45" stroke="#4a1410" stroke-width="2.500"/><path d="M28 29q2 -3.500 6 -3" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round"/>`);

  // ---- Б. Буфет ----
  // Доски с волокном: четыре доски по 64, рисунок от синуса, без случайностей
  const plank = (y, i, hue) => {
    const [a, b, c, g] = hue; let s = `<path d="M0 ${y}H320V${y + 64}H0Z" fill="url(#w${i % 2})"/>`;
    for (let k = 0; k < 6; k++) { const yy = y + 9 + k * 9.5, A = 2.5 + (k * 7 + i * 3) % 4, ph = (i * 47 + k * 31) % 320; let d = ''; for (let x = 0; x <= 320; x += 20) d += `${x ? 'L' : 'M'}${x} ${(yy + Math.sin((x + ph) / 320 * Math.PI * 2) * A + Math.sin((x + ph * 2) / 320 * Math.PI * 4) * 1.3).toFixed(1)}`; s += `<path d="${d}" fill="none" stroke="${g}" stroke-width="${k % 3 === 1 ? 2.2 : 1.300}" opacity=".55"/>`; }
    const kx = [70, 232, 150, 284][i % 4]; s += `<ellipse cx="${kx}" cy="${y + 33}" rx="15" ry="7" fill="${b}" stroke="${g}" stroke-width="1.800"/><ellipse cx="${kx}" cy="${y + 33}" rx="6" ry="2.800" fill="${c}"/>`;
    return s + `<path d="M0 ${y + 2}H320" stroke="#ffdca0" stroke-width="2.500" opacity=".75"/><path d="M0 ${y + 62.500}H320" stroke="#5a2708" stroke-width="3"/>`;
  };
  const wood = (a, b, c, g) => url(320, 256, `<defs>${lin('w0', [[0, a], [1, b]])}${lin('w1', [[0, b], [.2, a], [1, b]])}</defs>${[0, 1, 2, 3].map(i => plank(i * 64, i, [a, b, c, g])).join('')}`);
  V['b-wood'] = wood('#dd9148', '#b9682a', '#7c3d14', '#8f4b1a');
  V['b-dark'] = wood('#c97a3c', '#a65b2a', '#6e3311', '#80411a');
  // Рамка буфета: толстый резной багет
  V['b-frame'] = url(120, 120, `<defs>${lin('m', [[0, '#f3b064'], [.5, '#b8642a'], [1, '#7c3b14']])}</defs><path fill="#3c1706" fill-rule="evenodd" d="M16 0H104Q120 0 120 16V104Q120 120 104 120H16Q0 120 0 104V16Q0 0 16 0ZM27 22Q22 22 22 27V93Q22 98 27 98H93Q98 98 98 93V27Q98 22 93 22Z"/><path fill="url(#m)" fill-rule="evenodd" d="M16 3.500H104Q116.500 3.500 116.500 16V104Q116.500 116.500 104 116.500H16Q3.500 116.500 3.500 104V16Q3.500 3.500 16 3.500ZM26 18.500Q18.500 18.500 18.500 26V94Q18.500 101.500 26 101.500H94Q101.500 101.500 101.500 94V26Q101.500 18.500 94 18.500Z"/><rect x="7" y="7" width="106" height="106" rx="9" fill="none" stroke="#ffe0a6" stroke-width="2.500"/><rect x="13" y="13" width="94" height="94" rx="7" fill="none" stroke="#63290b" stroke-width="2.500" opacity=".8"/>`);
  // Латунный уголок с винтом, остальные три получаются поворотом
  const corner = r => url(64, 64, `<defs>${lin('b', [[0, '#fff3b0'], [.4, '#f4c23c'], [1, '#a9690c']], 1, 1)}</defs><g transform="rotate(${r} 32 32)"><path d="M10 2.500H58Q62 9 56 15Q49 17 46 24H30Q24 24 24 30V46Q17 49 15 56Q9 62 2.500 58V10Q2.500 2.500 10 2.500Z" fill="url(#b)" stroke="#4d2503" stroke-width="3.500" stroke-linejoin="round"/><path d="M8 50V12Q8 8 12 8H50" fill="none" stroke="#fffbe0" stroke-width="2.800" stroke-linecap="round"/><circle cx="17" cy="17" r="5.500" fill="#d08e18" stroke="#4d2503" stroke-width="2.200"/><path d="M14 20L20 14" stroke="#4d2503" stroke-width="2.200"/><circle cx="46" cy="10.500" r="2.500" fill="#4d2503"/><circle cx="10.500" cy="46" r="2.500" fill="#4d2503"/></g>`);
  ['tl', 'tr', 'br', 'bl'].forEach((k, i) => { V['b-' + k] = corner(i * 90); });
  // Кружевная салфетка: фестоны с дырочками
  V['b-lace'] = url(44, 34, `<path d="M0 0H44V12Q44 31 22 31Q0 31 0 12Z" fill="#5a2708" opacity=".4" transform="translate(0 3)"/><path fill="#fffdf6" stroke="#d8c3a8" stroke-width="1" fill-rule="evenodd" d="M0 -2H44V12Q42 20 37 21Q36 27 30 27Q27 32 22 32Q17 32 14 27Q8 27 7 21Q2 20 0 12ZM22 11a4.500 4.500 0 1 0 .01 0ZM11 12a2.700 2.700 0 1 0 .01 0ZM33 12a2.700 2.700 0 1 0 .01 0ZM22 23.500a2.200 2.200 0 1 0 .01 0ZM14.500 20a1.700 1.700 0 1 0 .01 0ZM29.500 20a1.700 1.700 0 1 0 .01 0ZM2 3.500h5v3h-5ZM11 3.500h5v3h-5ZM19.500 3.500h5v3h-5ZM28 3.500h5v3h-5ZM37 3.500h5v3h-5Z"/>`);
  // Стекло: косые блики, стоят на месте
  V['b-glass'] = url(200, 200, `<path d="M20 200L110 0H150L60 200ZM84 200L174 0H186L96 200Z" fill="#fff" opacity=".34"/>`);
  // Эмалевая табличка, как номер дома
  V['b-plate'] = url(200, 80, `<defs>${lin('e', [[0, '#4f8cf0'], [.5, '#1f4fbd'], [1, '#12307f']])}</defs><rect x="2.500" y="2.500" width="195" height="75" rx="15" fill="url(#e)" stroke="#0a1b4d" stroke-width="5"/><rect x="9" y="9" width="182" height="62" rx="10" fill="none" stroke="#fff" stroke-width="3.500"/><path d="M12 24Q12 13 22 13H178Q188 13 188 24" fill="none" stroke="#a9ccff" stroke-width="3" opacity=".8"/>${[[20, 40], [180, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.500" fill="#f4c23c" stroke="#0a1b4d" stroke-width="2"/><path d="M${x - 3} ${y + 3}l6 -6" stroke="#0a1b4d" stroke-width="2"/>`).join('')}`);
  // Гребень карниза
  V['b-crown'] = url(180, 46, `<defs>${lin('k', [[0, '#f3b064'], [1, '#a4551f']])}</defs><path d="M4 46Q6 26 30 27Q44 28 50 18Q62 2 90 2Q118 2 130 18Q136 28 150 27Q174 26 176 46Z" fill="url(#k)" stroke="#3c1706" stroke-width="4"/><path d="M14 40Q18 32 32 33Q48 33 56 22Q68 8 90 8Q112 8 124 22" fill="none" stroke="#ffe0a6" stroke-width="3" stroke-linecap="round"/><path d="M90 44L70 20M90 44L80 14M90 44V12M90 44L100 14M90 44L110 20" stroke="#7c3b14" stroke-width="3" stroke-linecap="round"/>`);

  // ---- В. Конфета ----
    // Глазурь стекает сверху, в ней посыпка
  const spr = [[10, 9, 20, '#ff3d8f'], [30, 7, -30, '#2fb2ff'], [47, 12, 60, '#ffc414'], [66, 7, 10, '#5fd02a'], [84, 11, -50, '#ff3d8f'], [102, 7, 35, '#8d3df0'], [20, 20, 75, '#ffc414'], [58, 22, -20, '#8d3df0'], [93, 24, 15, '#2fb2ff']];
  V['c-icing'] = url(112, 46, `<path d="M0 0H112V18Q104 18 103 28Q101 42 92 42Q83 42 82 30Q81 22 74 22Q67 22 66 30Q65 36 59 36Q52 36 51 28Q50 19 42 19Q34 19 33 27Q32 33 26 33Q20 33 18 26Q15 18 0 18Z" fill="#b81e74" opacity=".45" transform="translate(0 4)"/><path d="M0 -3H112V18Q104 18 103 28Q101 41 92 41Q83 41 82 30Q81 22 74 22Q67 22 66 30Q65 35 59 35Q52 35 51 28Q50 19 42 19Q34 19 33 27Q32 32 26 32Q20 32 18 26Q15 18 0 18Z" fill="#fff6fb"/><path d="M87 32Q87 37 91 37M22 26Q23 29 26 29M55 29Q56 32 59 32" stroke="#ffc1dd" stroke-width="2.500" fill="none" stroke-linecap="round"/>${spr.map(([x, y, r, c]) => `<rect x="${x - 4}" y="${y - 1.500}" width="8" height="3.400" rx="1.700" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`).join('')}`);
  // Фантик под заголовок: хвостики закручены, середина тянется
  const fan = `<path d="M62 50L8 14Q14 24 6 30Q14 36 4 44Q12 50 4 56Q14 64 6 70Q14 76 8 86Z" fill="url(#t)" stroke="#4d0a6b" stroke-width="5" stroke-linejoin="round"/><path d="M56 47L16 28M55 50H14M56 53L16 72" stroke="#7a1aa8" stroke-width="3" stroke-linecap="round"/><path d="M50 42L20 22" stroke="#ffd9ff" stroke-width="3" stroke-linecap="round"/>`;
  V['c-wrap'] = url(260, 100, `<defs>${lin('t', [[0, '#e59bff'], [1, '#9a2be0']])}${lin('u', [[0, '#f08cff'], [.45, '#bb36f2'], [1, '#7a14c0']])}</defs>${fan}<g transform="translate(260 0) scale(-1 1)">${fan}</g><path d="M58 50Q50 12 78 9H182Q210 12 202 50Q210 88 182 91H78Q50 88 58 50Z" fill="url(#u)" stroke="#4d0a6b" stroke-width="5"/><path d="M72 30Q72 18 84 17H176Q188 18 188 30Q188 36 176 35H84Q72 36 72 30Z" fill="#fff" opacity=".5"/><path d="M76 82H184" stroke="#5c0b96" stroke-width="4" stroke-linecap="round" opacity=".6"/>`);

  // ---- общее ----
  const ray = (a, b) => url(300, 300, `<defs>${rad('g', [[0, '#fff'], [.55, '#fff'], [1, '#000']], .5, .5, .5)}<mask id="m"><path fill="url(#g)" d="M0 0H300V300H0Z"/></mask></defs><g mask="url(#m)">${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30} 150 150)" d="M150 150L124 -30H176Z" fill="${i % 2 ? a : b}"/>`).join('')}</g>${[[92, 112, 7], [214, 104, 9], [76, 170, 5], [228, 172, 6], [150, 92, 5], [122, 196, 4]].map(([x, y, r]) => `<path d="M${x} ${y - r}Q${x + r * .15} ${y - r * .15} ${x + r} ${y}Q${x + r * .15} ${y + r * .15} ${x} ${y + r}Q${x - r * .15} ${y + r * .15} ${x - r} ${y}Q${x - r * .15} ${y - r * .15} ${x} ${y - r}Z" fill="#fff"/>`).join('')}`);
  V['ray-a'] = ray('#fff3a0', '#fffbe0'); V['ray-b'] = ray('#d8fff4', '#ffffff'); V['ray-c'] = ray('#fffde0', '#ffffff');

  const line = (d, w = 4.500) => `<svg class="ln" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const I = { x: line('M6 6L18 18M18 6L6 18', 5), tick: line('M4 13L10 19L20 6', 5), next: line('M9 5L16 12L9 19'), back: line('M15 5L8 12L15 19'), plus: line('M12 5V19M5 12H19', 5),
    lock: '<svg class="lock" viewBox="0 0 24 28" aria-hidden="true"><path d="M6.500 13V9a5.500 5.500 0 0 1 11 0V13" fill="none" stroke="#33253f" stroke-width="6.500"/><path d="M6.500 13V9a5.500 5.500 0 0 1 11 0V13" fill="none" stroke="#f1ecf7" stroke-width="2.800"/><rect x="2" y="11.500" width="20" height="15" rx="4" fill="#ffc931" stroke="#33253f" stroke-width="2.600"/><path d="M5.500 15H18" stroke="#fff3b0" stroke-width="2" stroke-linecap="round"/><path d="M12 18V22" stroke="#33253f" stroke-width="3.400" stroke-linecap="round"/></svg>' };
  const css = `:root{${Object.entries(V).map(([k, v]) => `--${k}:${v}`).join(';')}}`;
  return { css, I, paint() { const s = document.createElement('style'); s.textContent = css; document.head.append(s); } };
})();
