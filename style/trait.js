// Черта мохнатика картинкой, чтобы не писать «уши: острые». Цветная только сама черта, остальное бумажное. Вслух черту по-прежнему называет текст рядом.
// Trait.pic(черта, вид), Trait.all(черта): три вида подряд. Черты и виды те же, что World.TRAITS. Нужен FUR из world/mon.js или pohod/js/art.js.
const Trait = (() => {
  const I = '#33253f', CREAM = '#efe6d6', MID = ['#ab90e0', '#63cbab', '#dba674'], BOX = ['-1 14 64 58', '-7 -15 74 62', '0 20 60 46', '1 44 58 36'];
  const P = (d, f, w = 2.6) => `<path d="${d}" fill="${f}" stroke="${I}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`, C = (x, y, r, f, w = 2.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${I}" stroke-width="${w}"/>`, pink = '#ff9ec4', fur = '#b99ae6';
  const ears = [() => C(11, 22, 12, fur) + C(49, 22, 12, fur) + C(11, 21, 5.5, pink, 0) + C(49, 21, 5.5, pink, 0), () => P('M7 38L3 0L30 22ZM53 38L57 0L30 22Z', fur) + P('M12 26L9 11L21 22ZM48 26L51 11L39 22Z', pink, 0),
    () => [[18, -16], [42, 16]].map(([x, r]) => `<g transform="rotate(${r} ${x} 26)"><ellipse cx="${x}" cy="8" rx="8" ry="20" fill="${fur}" stroke="${I}" stroke-width="2.6"/><ellipse cx="${x}" cy="7" rx="3.4" ry="13" fill="${pink}"/></g>`).join('')];
  const eyes = v => { const R = [14, 10, 7.6][v]; return [[30], [19, 41], [13, 30, 47]][v].map((x, i) => { const y = v === 2 && i === 1 ? 32 : 40; return C(x, y, R, '#fff') + `<circle cx="${x}" cy="${y + 1}" r="${R * .56}" fill="#24102e"/><circle cx="${x - R * .2}" cy="${y - R * .2}" r="${R * .2}" fill="#fff"/>`; }).join(''); };
  const feet = v => [17, 43].map(x => [`<ellipse cx="${x}" cy="69" rx="12" ry="7.5" fill="${fur}" stroke="${I}" stroke-width="2.6"/><path d="M${x - 5} 74v-4M${x + 1} 75v-5M${x + 7} 73v-4" stroke="${I}" stroke-width="2"/>`, P(`M${x - 9} 57h15v9q10 0 9 10h-24z`, '#8b3f1f') + `<path d="M${x - 8} 61h13" stroke="#ffd93b" stroke-width="4"/>`, C(x, 68, 10, '#2b2233') + C(x, 68, 4.6, '#7dffcf', 0)][v]).join('');
  const body = (t, v) => `<path d="${FUR}" fill="${t ? CREAM : MID[v]}" stroke="${I}" stroke-width="2.6" stroke-linejoin="round"/>`;
  const pic = (t, v) => `<svg class="tr" viewBox="${BOX[t]}" aria-hidden="true">${t === 1 ? ears[v]() : ''}${t === 3 ? feet(v) : ''}${body(t, v)}${t === 2 ? eyes(v) : ''}</svg>`;
  // Незнакомая черта: пушистый клубок с вопросом
  const ask = `<svg class="tr" viewBox="-1 14 64 58" aria-hidden="true">${typeof FUR === 'undefined' ? '' : body(1, 0)}<path d="M23 38Q23 30 31 30Q39 30 39 37Q39 42 31 45V48M31 55V55.2" fill="none" stroke="${I}" stroke-width="6" stroke-linecap="round"/></svg>`;
  return { pic, ask, all: t => [0, 1, 2].map(v => pic(t, v)).join('') };
})();
