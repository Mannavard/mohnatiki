// Капсулы корабля: спящие люди, крышка, наклейка, кровати. Всё SVG строками, правил и текста нет. Кто спит и что с ним, решает ship-view.js.
// Человек похож на будущего мохнатика k = «цвет, уши, глаза, ноги»: пижама и колпак того же цвета, большие уши, рожки колпака или косы, монокль, два глаза или глаз на колпаке.
const Pods = (() => {
  const I = 'stroke="#33253f" stroke-linejoin="round" stroke-linecap="round"', P = (d, f = 'none', w = 3) => `<path d="${d}" fill="${f}" ${I} stroke-width="${w}"/>`, O = (x, y, a, b, f, w = 3, r = 0) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${w ? `${I} stroke-width="${w}"` : ''} ${r ? `transform="rotate(${r} ${x} ${y})"` : ''}/>`;
  const SKIN = ['#ffd2b0', '#f0b88c', '#c98a5e', '#ffe0cb', '#a86c48'], HAIR = ['#3b2f4a', '#6b3a26', '#c9782b', '#8f8a9c', '#e0a63c', '#b8421a'], SUIT = [['#ff8fc0', '#ffd6e8'], ['#6cc6f5', '#dff4ff'], ['#ffcb3d', '#fff1b8']];
  const KNOT = (x, y, c) => P(`M${x} ${y}l-7 -5v10zM${x} ${y}l7 -5v10z`, c, 2.2);
  // st: 'z' спит, 'yawn' зевает и тянется, 'gasp' вдохнул и держит. Лицо в середине рамки 100×100
  function man(k, st = 'z') {
    const [c, e, y] = [...k].map(Number), n = parseInt(k, 3), skin = SKIN[n * 7 % 5], hair = HAIR[n * 5 % 6], [suit, pale] = SUIT[c], up = st === 'yawn', big = st === 'gasp', s = [];
    if (st === 'z') s.push(P('M6 58Q2 38 22 38Q50 30 78 38Q98 38 94 58Q96 80 78 78Q50 84 22 78Q4 80 6 58Z', '#fffdf6', 3));
    if (up) for (const q of [-1, 1]) s.push(`<path d="M${50 + q * 26} 92Q${50 + q * 52} 74 ${50 + q * 42} 36" fill="none" ${I} stroke-width="19"/><path d="M${50 + q * 26} 92Q${50 + q * 52} 74 ${50 + q * 42} 36" fill="none" stroke="${suit}" stroke-width="13" stroke-linecap="round"/>`, O(50 + q * 42, 29, 8.5, 8.5, skin));
    s.push(big ? P('M4 122Q0 78 50 76Q100 78 96 122Z', suit) + P('M50 78V122', 'none', 2.4) + [90, 104].map(v => O(50, v, 3, 3, pale, 2)).join('') : P('M14 122Q12 84 50 82Q88 84 86 122Z', suit) + P('M50 84V122', 'none', 2.4) + [94, 108].map(v => O(50, v, 3, 3, pale, 2)).join(''));
    if (e === 2) for (const q of [-1, 1]) s.push(O(50 + q * 25, 66, 6.5, 8, hair, 2.6), O(50 + q * 27, 79, 6, 7.5, hair, 2.6), KNOT(50 + q * 28, 89, suit)); // косы
    for (const q of [-1, 1]) s.push(e === 0 ? O(50 + q * 24.5, 60, 8, 9.5, skin) + P(`M${50 + q * 27} 55Q${50 + q * 30} 60 ${50 + q * 26} 64`, 'none', 2) : O(50 + q * 22.5, 60, 5, 6, skin, 2.6));
    s.push(big ? O(50, 59, 27, 23, skin) + O(28, 65, 8, 8, '#ff9a8a', 0) + O(72, 65, 8, 8, '#ff9a8a', 0) : O(50, 59, 22.5, 22.5, skin) + O(34, 67, 5, 3.2, '#ff9a8a', 0) + O(66, 67, 5, 3.2, '#ff9a8a', 0));
    s.push(P(['M28 56Q27 46 34 47H66Q73 46 72 56Q66 52 62 49Q56 55 48 50Q38 57 28 56Z', 'M28 57Q26 46 34 47H66Q74 46 72 57L66 50L60 54L54 50L47 54L41 50L35 54Z', 'M28 58Q26 46 36 47H64Q74 46 72 58Q70 50 56 51Q40 52 28 58Z'][n % 3], hair, 2), P('M48 64Q50 67 53 64', 'none', 2.2)); // чёлка и нос
    if (n % 4 === 1) s.push(P('M38 69Q44 64 50 67Q56 64 62 69Q57 73 50 70Q43 73 38 69Z', hair, 1.8)); if (n % 4 === 3) s.push(['32 62', '37 64', '63 64', '68 62'].map(v => `<circle cx="${v.split(' ')[0]}" cy="${v.split(' ')[1]}" r="1.500" fill="#b5653c"/>`).join(''));
    const eye = x => big ? O(x, 57, 5.5, 6.5, '#fff', 2.4) + O(x, 57, 2.6, 3, '#24102e', 0) : up ? P(`M${x - 5} 59Q${x} 53 ${x + 5} 59`, 'none', 2.8) : P(`M${x - 5} 57Q${x} 62 ${x + 5} 57`, 'none', 2.8);
    s.push(eye(40), eye(60)); if (big) s.push(P('M34 47Q39 43 45 46M55 46Q61 43 66 47', 'none', 2.8));
    if (y === 0) s.push(O(60, 57, 9.500, 9.500, '#fffbe055', 0), `<circle cx="60" cy="57" r="9.500" fill="none" ${I} stroke-width="5"/><circle cx="60" cy="57" r="9.500" fill="none" stroke="#ffd23f" stroke-width="2.400"/>`, P('M68 62Q74 74 68 84', 'none', 1.8));
    s.push(up ? O(50, 72, 7.500, 8.500, '#5b1233', 2.6) + O(50, 77, 4.500, 2.800, '#ff6f91', 0) : big ? O(50, 73, 3, 2.400, '#5b1233', 2.400) : O(50, 73, 3.400, 3, '#5b1233', 2));
    // колпак
    const shape = e === 1 ? 'M27 46L18 10Q34 14 42 24Q50 20 58 24Q66 14 82 10L73 46Z' : 'M27 46Q28 14 58 10Q88 8 92 34Q82 25 70 29Q76 38 73 46Z';
    s.push(P(shape, suit), `<clipPath id="c${k}"><path d="${shape}"/></clipPath><g clip-path="url(#c${k})" stroke="${pale}" stroke-width="5">${[24, 40, 56, 72, 88].map(x => `<path d="M${x} 4L${x + 7} 50"/>`).join('')}</g>`, P(shape), `<rect x="23" y="39" width="54" height="11" rx="5.500" fill="#fffdf6" ${I} stroke-width="3"/>`);
    s.push(e === 1 ? O(18, 10, 5.5, 5.5, pale, 2.6) + O(82, 10, 5.5, 5.5, pale, 2.6) : O(92, 38, 7, 7, pale, 2.8)); if (y === 2) s.push(O(50, 30, 9, 8, '#fff', 2.6), st === 'z' ? P('M42 30Q50 36 58 30', 'none', 2.6) : O(50, 31, 4, 4.5, '#24102e', 0)); // запасной глаз
    return s.join('');
  }
  const svg = (box, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${body}</svg>`, made = {}, url = (key, f) => made[key] ??= svgURL(f());
  const face = (k, st = 'z') => url('f' + k + st, () => svg('0 0 100 100', man(k, st))), bust = (k, st) => svg('-10 -10 120 132', man(k, st).replaceAll(`c${k}`, `b${k}`));
  // Пустая постель: вмятина от головы
  const gone = url('gone', () => svg('0 0 100 100', `<path d="M0 0H100V100H0Z" fill="#57507f"/>` + P('M8 60Q4 42 22 42Q50 34 78 42Q96 42 92 60Q94 82 78 80Q50 86 22 80Q6 82 8 60Z', '#e9e4f2') + O(50, 60, 20, 11, '#cfc6dc', 0) + P('M-2 104Q20 74 48 88Q74 98 102 78V104Z', '#8fd0f7')));
  const feet = url('feet', () => svg('0 0 64 30', [[6, 20, -12], [22, 9, 10], [38, 20, -12], [54, 9, 10]].map(([x, y, r]) => O(x, y, 5, 8, '#33253f', 0, r + 70)).join('')));
  // Кровать и раскладушка. Рамка 72×46, подушка слева
  const BED = (c = '#ff8fc0') => P('M6 8V42M66 20V42', 'none', 7) + '<path d="M6 8V42M66 20V42" stroke="#c98a4b" stroke-width="2.600" stroke-linecap="round"/>' + `<rect x="6" y="25" width="60" height="11" rx="4" fill="#fffdf6" ${I} stroke-width="3"/>` + O(19, 20, 10, 7, '#fffdf6') + P('M29 36V24Q29 17 38 17H58Q66 17 66 26V36Z', c) + P('M29 26Q40 31 50 26T66 26', 'none', 2.4);
  const bed = url('bed', () => svg('0 0 72 46', BED('#7cc9ee'))), busy = url('busy', () => svg('0 0 72 46', BED('#ff8fc0'))), none = url('none', () => svg('0 0 72 46', `<g opacity=".75" fill="none" ${I} stroke-width="3.400" stroke-dasharray="6 6"><path d="M6 8V42M66 20V42M6 36H66M29 36V24Q29 17 38 17H58Q66 17 66 26"/><ellipse cx="18" cy="26" rx="9" ry="7"/></g>`));
  const cot = url('cot', () => svg('0 0 72 46', P('M14 42L30 24M30 42L14 24M42 42L58 24M58 42L42 24', 'none', 6) + '<path d="M14 42L30 24M30 42L14 24M42 42L58 24M58 42L42 24" stroke="#cfd8ee" stroke-width="2.200" stroke-linecap="round"/>' + P('M4 18Q36 32 68 18L67 25Q36 38 5 25Z', '#7fe0c8') + O(17, 16, 10, 6, '#fffdf6', 3, 8)));
  // Где у домов свет: [x, y, r] круглое окно, [x, y, w, h] большое. В точках картинки дома
  const LIGHT = { box: [[158, 104, 12]], boot: [[86, 100, 14], [158, 190, 11]], teapot: [[70, 124, 15], [162, 124, 15]], yarn: [[64, 126, 14], [150, 118, 14], [108, 92, 11]], jar: [[20, 72, 120, 88]], clock: [[100, 146, 62]], washer: [[161, 116, 11], [76, 154, 36]], tv: [[24, 116, 122, 58]], lamp: [[95, 166, 11], [95, 233, 12]], samovar: [[88, 206, 17], [184, 206, 17]] };
  return { man, face, bust, gone, feet, bed, busy, none, cot, LIGHT };
})();
