// Значки карты и испытаний: сценки с мохнатиками, каждая в квадрате 100×100. Читаются от 48 px, поэтому линии толстые, а мелочей нет.
// sceneIcon(ключ, класс): 0..9 испытания, chest, event, rest, city. Цвета шерсти берутся из градиентов fur0..2 в art.js.
const SCENES = (() => {
  const I = LINE, P = (d, fill = 'none', w = 3, more = '') => `<path d="${d}" fill="${fill}" stroke="${I}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${more}/>`, C = (x, y, r, fill, w = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${I}" stroke-width="${w}"/>`;
  const L = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  // Мохнатик в упрощённых чертах: те же пропорции, что у mon(), но толще контур. x, y: где стоят ступни, k: рост. eyes: open, shut, joy. look: куда смотрит
  function tiny([c, e, y, f], x, y0, k, { eyes = 'open', look = [0, 1], turn = 0, legs = true, face = true, flat = '', mouth = 'smile' } = {}) {
    const s = k / 76, w = Math.min(5, 2.2 / s), fur = flat || `url(#fur${c})`, a = `fill="${fur}" stroke="${I}" stroke-width="${w}" stroke-linejoin="round"`, pink = flat ? `fill="${flat}"` : 'fill="#ff9ec4"';
    const ears = [`<circle cx="11" cy="22" r="11" ${a}/><circle cx="49" cy="22" r="11" ${a}/><circle cx="11" cy="21" r="5" ${pink}/><circle cx="49" cy="21" r="5" ${pink}/>`,
      `<path d="M7 36L4 0L29 22ZM53 36L56 0L31 22Z" ${a}/><path d="M12 24L9 10L20 21ZM48 24L51 10L40 21Z" ${pink}/>`,
      `<g transform="rotate(-16 18 26)"><ellipse cx="18" cy="7" rx="8" ry="21" ${a}/><ellipse cx="18" cy="7" rx="3" ry="13" ${pink}/></g><g transform="rotate(16 42 26)"><ellipse cx="42" cy="7" rx="8" ry="21" ${a}/><ellipse cx="42" cy="7" rx="3" ry="13" ${pink}/></g>`][e];
    const R = [13, 9.5, 7.5][y], eye = [[30], [20, 40], [14, 30, 46]][y].map((q, i) => { const cy = y == 2 && i == 1 ? 31 : 37;
      if (eyes !== 'open') return `<path d="M${q - R * .8} ${cy}q${R * .8} ${eyes === 'shut' ? R : -R} ${R * 1.6} 0" fill="none" stroke="${I}" stroke-width="${w * 1.2}" stroke-linecap="round"/>`;
      return `<circle cx="${q}" cy="${cy}" r="${R}" fill="#fff" stroke="${I}" stroke-width="${w * .8}"/><circle cx="${q + look[0] * R * .35}" cy="${cy + look[1] * R * .35}" r="${R * .55}" fill="#24102e"/>`; }).join('');
    const feet = !legs ? '' : [18, 42].map(q => [`<ellipse cx="${q}" cy="68" rx="10" ry="6" ${a}/>`, `<path d="M${q - 8} 59h14v7q9 0 8 9h-22z" fill="#8b3f1f" stroke="${I}" stroke-width="${w}"/>`, `<circle cx="${q}" cy="68" r="8" fill="#2b2233"/><circle cx="${q}" cy="68" r="3.500" fill="#7dffcf"/>`][f]).join('');
    const lips = mouth === 'smile' ? `<path d="M20 50Q30 54 40 50Q38 61 30 61Q22 61 20 50Z" fill="#5b1233"/>` : mouth === 'o' ? '<ellipse cx="30" cy="55" rx="5" ry="6" fill="#5b1233"/>' : '';
    return `<g transform="translate(${x} ${y0}) rotate(${turn}) scale(${s.toFixed(3)}) translate(-30 -75)">${feet}${ears}<path d="${FUR}" ${a}/>${face ? eye + lips : ''}</g>`;
  }
  const paw = (d, c) => L(d, I, 8) + L(d, MID[c], 4.4); // лапа: контур и шерсть
  const back = (c, floor) => `<rect width="100" height="100" fill="${c}"/>` + (floor ? `<path d="M0 78Q50 70 100 78V100H0Z" fill="${floor}"/>` : '');
  const quest = (x, y, k = 1, c = '#fff') => `<g transform="translate(${x} ${y}) scale(${k})">${L('M-7 -8Q-7 -17 1 -17Q10 -17 9 -8Q8 -3 1 0V5M1 13V13.200', I, 9)}${L('M-7 -8Q-7 -17 1 -17Q10 -17 9 -8Q8 -3 1 0V5M1 13V13.200', c, 4.500)}</g>`;
  const drop = (x, y, r = 3.5) => `<path d="M${x} ${y - r * 2}Q${x + r * 1.6} ${y} ${x} ${y + r}Q${x - r * 1.6} ${y} ${x} ${y - r * 2}Z" fill="#2fa4dd" stroke="${I}" stroke-width="1.500"/>`;
  const sock = (x, y, c, turn = 0, k = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${P('M-8 -14H7V6L18 15Q21 26 9 26L-5 18Q-8 15 -8 10Z', c)}${L('M-7 -8H6', '#fffaf0', 4)}</g>`;
  // Тапок носом к нам, внутри темно: вот и нора. in: кто внутри
  const slipper = (x, y, k, c, trim, inside = '') => `<g transform="translate(${x} ${y}) scale(${k})">${P('M-24 0Q-27 -36 0 -38Q27 -36 24 0Z', c)}<path d="M-14 -1V-9Q-14 -23 0 -23Q14 -23 14 -9V-1Z" fill="#2b1a2e" stroke="${trim}" stroke-width="4"/>${inside}${P('M-28 -2H28V5Q0 9 -28 5Z', '#d9a066')}${C(0, -34, 6, trim, 2.5)}</g>`;
  const horn = (x, y, turn, k = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${P('M0 -3H16L30 -13V13L16 3H0Z', '#ffc531')}${P('M30 -13Q35 0 30 13Q25 0 30 -13Z', '#d86a00', 2.5)}</g>`;
  const noteAt = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${L('M0 0V-15L10 -18V-3', I, 3.500)}<ellipse cx="-3" cy="0" rx="4.500" ry="3.500" fill="${I}"/><ellipse cx="7" cy="-3" rx="4.500" ry="3.500" fill="${I}"/></g>`;
  const pink = [0, 0, 1, 0], blue = [1, 1, 2, 1], gold = [2, 2, 0, 2];

  const S = {
    // Три норы: три тапка, из одного торчат уши, жилец думает, в какой ему
    0: () => back('#cfe8dd', '#b9a4dc') + slipper(23, 50, .84, '#ff5a5f', '#ffd9b8') + slipper(77, 50, .84, '#2fa4a0', '#d7fff0')
      + `<g>${tiny([2, 2, 1, 0], 50, 84, 58, { legs: false, face: false })}</g>` + slipper(50, 92, 1.3, '#8a5bd1', '#ffe08a', `<circle cx="-6" cy="-11" r="4.500" fill="#fff"/><circle cx="6" cy="-11" r="4.500" fill="#fff"/><circle cx="-5" cy="-10" r="2.200" fill="#24102e"/><circle cx="7" cy="-10" r="2.200" fill="#24102e"/>`),
    // Сонная сова: спит в колпаке, во сне чей-то силуэт с вопросом
    1: up => back('#46508f', '#2f3768') + '<g fill="#fff6c9"><circle cx="9" cy="42" r="1.800"/><circle cx="93" cy="66" r="1.800"/><circle cx="8" cy="14" r="2"/></g>'
      + P('M12 91Q50 84 96 92', 'none', 8) + L('M12 91Q50 84 96 92', '#9a6a45', 4) + P('M12 52Q8 88 34 90Q62 88 58 52Q56 34 35 34Q14 34 12 52Z', '#b98253') + '<ellipse cx="35" cy="73" rx="13" ry="13" fill="#f0d9b0"/>' + P('M13 55Q4 70 14 82M57 55Q66 70 56 82', 'none', 4)
      + P('M11 46Q14 24 34 22Q50 14 60 30Q54 28 52 32Q58 38 58 46Q35 36 11 46Z', '#ff5a5f') + C(61, 32, 5, '#fffaf0') + L('M12 47Q35 37 57 47', '#fffaf0', 5)
      + (up ? C(25, 57, 9, '#fff') + C(45, 57, 9, '#fff') + '<circle cx="26" cy="57" r="4.500" fill="#24102e"/><circle cx="44" cy="57" r="4.500" fill="#24102e"/>' : C(25, 57, 9, '#fff') + C(45, 57, 9, '#fff') + P('M18 57Q25 64 32 57M38 57Q45 64 52 57', 'none', 3.5)) + P('M31 63H39L35 71Z', '#ffb12e', 2.5)
      + (up ? noteAt(78, 30, 1) : C(66, 47, 3, '#fff', 2) + C(71, 42, 4, '#fff', 2) + P('M58 26Q50 8 68 8Q76 0 86 7Q99 8 96 24Q99 40 82 40Q72 44 66 38Q56 38 58 26Z', '#fff') + tiny([0, 2, 0, 0], 77, 39, 29, { face: false, flat: '#6f6a86' }) + quest(77, 28, .55)),
    // Капризная лодка: ванна на двоих, уши одинаковые, шерсть разная
    2: () => back('#cdeaf6') + '<path d="M0 74Q13 67 25 74T50 74T75 74T100 74V100H0Z" fill="#72b4cf"/>' + tiny([0, 2, 1, 0], 34, 74, 58, { legs: false, look: [1, 0] }) + tiny([1, 2, 1, 0], 66, 74, 58, { legs: false, look: [-1, 0] })
      + P('M8 54H92Q96 54 94 60H6Q4 54 8 54Z', '#fffaf0') + P('M10 60H90Q86 86 68 86H32Q14 86 10 60Z', '#fffaf0') + L('M19 68Q22 78 32 79', '#cfe0ee', 4) + '<path d="M0 86Q13 79 25 86T50 86T75 86T100 86V100H0Z" fill="#4f9fc4"/>' + L('M0 86Q13 79 25 86T50 86T75 86T100 86', '#fff', 3)
      + C(20, 53, 6, '#fff', 2) + C(29, 51, 4.5, '#fff', 2) + C(80, 52, 6, '#fff', 2) + P('M91 62L98 82', 'none', 8) + L('M91 62L98 82', '#d9a066', 4),
    // Живая цепочка: держатся за лапы, у соседей что-то общее
    3: () => back('#ffe3a8', '#8fc07a') + tiny([0, 0, 1, 0], 18, 90, 40, { look: [1, -.4] }) + tiny([1, 0, 1, 1], 50, 86, 40, { look: [0, -.6] }) + tiny([2, 1, 1, 1], 82, 90, 40, { look: [-1, -.4] })
      + paw('M27 72Q34 58 34 42', 0) + paw('M40 68Q34 56 34 42', 1) + paw('M60 68Q66 56 66 42', 1) + paw('M73 72Q66 58 66 42', 2) + paw('M8 74Q0 66 -6 52', 0) + paw('M92 74Q100 66 106 52', 2) + C(34, 40, 6.5, '#fffaf0') + C(66, 40, 6.5, '#fffaf0') + L('M34 28V22M24 32L20 27M44 32L48 27M66 28V22M56 32L52 27M76 32L80 27', '#ff5a5f', 3.5),
    // Волшебник-заказчик: халат, колпак и список, кого вести, а кого нет
    4: () => back('#d9cdf2', '#b9a4dc') + P('M10 92Q8 58 30 56Q54 58 52 92Z', '#4a57b8') + L('M31 60V92', '#ffc531', 4) + '<g fill="#ffe58a"><circle cx="19" cy="80" r="2.500"/><circle cx="43" cy="76" r="2.500"/></g>' + tiny([0, 0, 1, 0], 31, 74, 48, { legs: false, look: [1, 0], mouth: 'o' })
      + P('M8 37Q31 26 54 37L36 6Q34 1 26 5Q32 8 28 14Z', '#4a57b8') + '<g fill="#ffe58a"><circle cx="27" cy="26" r="2.500"/><circle cx="37" cy="22" r="2"/></g>' + L('M9 37Q31 27 53 37', '#ffc531', 4)
      + P('M57 14H95V80Q88 74 82 80Q76 86 70 80Q64 74 57 80Z', '#fffaf0') + P('M54 10H98V18H54Z', '#f0d9b0') + tiny([1, 1, 1, 0], 69, 45, 25) + tiny([2, 2, 1, 0], 69, 75, 24)
      + L('M81 34L85 39L92 28', '#0e8f6e', 5) + L('M82 60L91 69M91 60L82 69', '#d92f3a', 5) + paw('M48 66Q54 68 58 60', 0),
    // Светлячки: гирлянда, огоньки зажигаются по порядку
    5: () => back('#33306a', '#232150') + L('M-4 14Q18 44 50 40Q82 36 104 10', '#0f0d2b', 4) + [[15, 38, '#ffe45c', 1], [39, 47, '#ffe45c', 2], [64, 46, '#ff9f3d', 3], [87, 33, '#6b6793', 0]].map(([x, y, c, n]) => (n ? `<circle cx="${x}" cy="${y}" r="16" fill="${c}" opacity=".35"/>` : '') + P(`M${x - 4} ${y - 12}h8v6h-8z`, '#7fe0c8', 2.5) + C(x, y, 9.5, c)
      + (n ? `<path d="${['', 'M-3 -3L1 -6V6', 'M-4 -3Q-3 -6 0 -6Q5 -5 3 -1L-4 6H5', 'M-4 -5H4L0 -1Q5 0 4 4Q1 8 -4 5'][n]}" transform="translate(${x} ${y})" fill="none" stroke="${I}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : '')).join('')
      + tiny([1, 0, 1, 0], 24, 95, 42, { look: [0, -1], mouth: 'o' }) + tiny([2, 1, 0, 0], 74, 95, 42, { look: [-.5, -1] }) + paw('M61 77Q56 68 60 61', 2),
    // Плот: диванная подушка на кухонных весах
    6: () => back('#cdeaf2', '#72b4cf') + P('M26 66H74L84 92Q50 98 16 92Z', '#ff8f7a') + C(50, 79, 14, '#fffaf0') + L('M41 73L43 75M50 69V72M59 73L57 75', I, 2.5) + L('M50 79L58 72', '#d92f3a', 4) + C(50, 79, 2, I, 1) + P('M44 58H56V66H44Z', '#d9e4dc')
      + tiny([2, 0, 2, 0], 31, 48, 42, { legs: false }) + tiny([0, 1, 0, 0], 68, 48, 42, { legs: false, look: [0, 1] }) + P('M10 46Q4 40 12 41Q50 46 88 41Q96 40 90 46Q94 53 90 58Q96 64 88 62Q50 58 12 62Q4 64 10 58Q6 52 10 46Z', '#8a5bd1') + C(50, 52, 3, '#ffc531', 2) + L('M22 47Q26 52 22 56M78 47Q74 52 78 56', '#c9aef5', 3),
    // Водопад: очередь в душ, сначала одинаковые
    7: () => back('#d8effa', '#93a9d8') + P('M6 92V10Q6 5 12 5H22Q28 5 28 12', 'none', 7) + L('M6 92V10Q6 5 12 5H22Q28 5 28 12', '#cfd8e6', 3) + P('M15 23Q16 12 28 12Q40 12 41 23Z', '#cfd8e6') + [[17, 34], [24, 31], [32, 34], [39, 31], [15, 46], [42, 44]].map(([x, y]) => drop(x, y)).join('')
      + tiny([0, 0, 1, 0], 28, 90, 48, { eyes: 'joy' }) + `<path d="M8 90Q28 99 50 90Q50 96 28 97Q6 96 8 90Z" fill="#2fa4dd"/>` + tiny([0, 0, 1, 0], 60, 90, 38, { look: [-1, 0] }) + tiny([1, 0, 1, 0], 85, 90, 38, { look: [-1, 0], mouth: 'o' }) + P('M75 69Q85 73 95 69L95 77Q85 81 75 77Z', '#ffc531', 2.5),
    // Фотограф: двое в рамке, фотоаппарат щёлкает
    8: () => back('#f7cdd9', '#c98aa6') + `<g transform="rotate(-4 45 42)">${P('M6 7H86V78H6Z', '#fffaf0')}${P('M13 14H79V62H13Z', '#8fd0ef')}<svg x="13" y="14" width="66" height="48" viewBox="13 14 66 48">${tiny([2, 0, 1, 0], 33, 74, 54, { legs: false, turn: 6, look: [.5, 0] })}${tiny([1, 0, 1, 0], 60, 74, 54, { legs: false, turn: -6, look: [-.5, 0] })}</svg>${P('M13 14H79V62H13Z')}</g>`
      + P('M50 70H60L64 63H78L82 70H92Q96 70 96 74V92Q96 96 92 96H50Q46 96 46 92V74Q46 70 50 70Z', '#4b3f63') + C(71, 83, 10, '#d9e4dc') + C(71, 83, 4.5, '#24102e', 2) + C(53, 76, 2.5, '#ff5a5f', 1.5) + `<path d="M88 44L91 53L100 51L94 58L100 65L91 64L88 73L85 64L77 66L83 58L77 51L85 53Z" fill="#ffe45c" stroke="${I}" stroke-width="2.500" stroke-linejoin="round" transform="translate(1 -2) scale(.98)"/>`,
    // Трио: трое разных дудят носами
    9: () => back('#ffd6a1', '#e08a63') + tiny([0, 0, 1, 0], 25, 88, 46, { eyes: 'joy', mouth: '' }) + tiny([2, 2, 1, 2], 75, 88, 46, { eyes: 'joy', mouth: '' }) + tiny([1, 1, 1, 1], 50, 94, 52, { eyes: 'joy', mouth: '' })
      + horn(21, 72, 168, .7) + horn(79, 72, 12, .7) + C(50, 78, 12.5, '#ffc531') + C(50, 78, 7.5, '#d86a00', 2.5) + C(50, 78, 2.5, I, 1) + noteAt(18, 32, 1.1) + noteAt(48, 24, 1.1) + noteAt(80, 32, 1.1),
    chest: () => back('#f3d596', '#d9a95f') + sock(32, 35, '#ff4f9a', -14, 1.05) + sock(56, 30, '#2fb2ff', 6, 1.05) + sock(74, 38, '#7fe0c8', 22, .9) + P('M12 52H88V86Q88 90 84 90H16Q12 90 12 86Z', '#b9743f') + P('M8 46H92V60H8Z', '#d9a066') + L('M26 61V89M74 61V89', '#8b5228', 4) + C(50, 62, 8, '#ffc531') + P('M50 60V65', 'none', 3.5),
    event: () => back('#b9a4dc', '#8f78bd') + P('M24 92V14Q24 8 30 8H70Q76 8 76 14V92Z', '#241a3d') + '<circle cx="42" cy="68" r="7" fill="#d7ff6b"/><circle cx="58" cy="68" r="7" fill="#d7ff6b"/><circle cx="43" cy="69" r="3" fill="#241a3d"/><circle cx="57" cy="69" r="3" fill="#241a3d"/>' + P('M24 14V92L8 98V6Z', '#ff8f7a') + C(14, 54, 3, '#ffc531', 2) + quest(50, 36, 1.35, '#ffc531') + L('M84 24L92 18M85 40H95M84 56L92 62', '#ffe58a', 4),
    rest: () => back('#bfe3d4', '#8fc07a') + P('M50 14L94 84H6Z', '#ff8f7a') + L('M50 16L31 83M50 16L69 83', '#fffaf0', 6) + P('M50 40L68 84H32Z', '#3b2a4d') + P('M50 14L94 84H6Z') + P('M50 14V4L64 9L50 13', '#ffc531', 2.5) + tiny([1, 0, 1, 0], 50, 90, 38, { eyes: 'shut', legs: false }) + P('M24 82Q50 74 76 82V94Q50 90 24 94Z', '#8a5bd1') + C(38, 86, 2.5, '#ffc531', 1) + C(62, 86, 2.5, '#ffc531', 1),
    city: () => back('#ffe3a8', '#8fc07a') + houses(),
  };
  const houses = () => P('M10 88V52H40V88Z', '#fff1d6') + P('M4 54L25 30L46 54Z', '#ff5a5f') + P('M58 88V46H92V88Z', '#cdeaf2') + P('M52 48L75 20L98 48Z', '#8a5bd1') + C(75, 58, 7, '#ffe58a') + P('M19 88V70H31V88Z', '#8b5228') + P('M34 88V60Q34 44 50 44Q66 44 66 60V88Z', '#ffc531') + C(50, 62, 6, '#fffaf0') + P('M44 88V74H56V88Z', '#8b5228') + P('M50 44V28L62 33L50 37', '#7fe0c8');
  const draw = (k, cls = '', arg) => `<svg class="scn ${cls}" viewBox="0 0 100 100" aria-hidden="true">${S[k](arg)}</svg>`;
  return { S, draw, tiny, slipper, sock, houses, P, C, L };
})();
const sceneIcon = SCENES.draw;
