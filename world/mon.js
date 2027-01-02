// Портрет мохнатика как SVG-строка: один на все игры и хаб. На Flutter те же строки понимает пакет flutter_svg.
const INK = '#33253f';
const XM = 'xmlns="http://www.w3.org/2000/svg"';
const MON_C = [['#ffc1dd', '#ff4f9a', '#a80f58'], ['#c4efff', '#2fb2ff', '#0a55ad'], ['#fff6a8', '#ffc414', '#d86a00']];
// Рядовые экипажа мягче: сиреневые, мятные, песочные. Яркие цвета только у трёх героев, их узнаём по набору черт
const CREW_C = [['#eae0ff', '#ab90e0', '#5f479e'], ['#d6f9ec', '#63cbab', '#1c7565'], ['#fcead3', '#dba674', '#935829']], OWN = ['0010', '1121', '2202'], isOwn = m => OWN.includes(m.join(''));
const FUR = (() => {
  const d = Math.PI / 11, P = (a, k) => (30 + 23 * k * Math.cos(a)).toFixed(1) + ' ' + (43 + 21 * k * Math.sin(a)).toFixed(1); let s = 'M' + P(0, 1);
  for (let i = 0; i < 22; i++) { const a = i * d; s += `Q${P(a + d * .2, 1.15)} ${P(a + d * .85, 1.23)}Q${P(a + d * .75, 1.06)} ${P(a + d, 1)}`; } return s + 'Z';
})();
const FOOT_BOX = [[4, 56, 30, 22], [28, 56, 30, 22]];
// Мохнатик из оригинальной игры: [цвет, уши, глаза, ноги]
// part: ничего (целиком), 'body' (без ног), 0 или 1 (одна нога, рамка поменьше). По частям его рисует город, чтобы ноги топали
function monSVG([c, e, y, f], part, own = isOwn([c, e, y, f])) {
  const [light, mid, dark] = (own ? MON_C : CREW_C)[c], k = `fill="url(#f)" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"`, pink = 'fill="#ff9ec4"';
  const ears = [`<circle cx="11" cy="22" r="11" ${k}/><circle cx="49" cy="22" r="11" ${k}/><circle cx="11" cy="21" r="5.5" ${pink}/><circle cx="49" cy="21" r="5.5" ${pink}/>`,
    `<path d="M7 36L5 2L12 9L15 7L29 22ZM53 36L55 2L48 9L45 7L31 22Z" ${k}/><path d="M11 27L9 10L22 22ZM49 27L51 10L38 22Z" ${pink}/>`,
    [[18, -16], [42, 16]].map(([x, r]) => `<g transform="rotate(${r} ${x} 26)"><ellipse cx="${x}" cy="9" rx="7" ry="19" ${k}/><ellipse cx="${x}" cy="8" rx="3" ry="13" ${pink}/></g>`).join('')][e];
  const R = [12, 8.5, 6.3][y];
  const eyes = [[30], [21, 39], [16.5, 30, 43.5]][y].map((x, i) => { const cy = y === 2 && i === 1 ? 33 : 37, p = x + (i ? -1 : 1); return `<circle cx="${x}" cy="${cy}" r="${R}" fill="#fff" stroke="${INK}" stroke-width="1.5"/><circle cx="${p}" cy="${cy + 1}" r="${R * .58}" fill="#24102e"/><circle cx="${p - R * .2}" cy="${cy - R * .18}" r="${R * .22}" fill="#fff"/>`; }).join('');
  const feet = [18, 42].map(x => [`<ellipse cx="${x}" cy="67" rx="10" ry="6" ${k}/><path d="M${x - 4} 72v-4M${x + 1} 73v-5M${x + 6} 71v-3" stroke="${INK}" stroke-width="1.4"/>`,
    `<path d="M${x - 7} 60h13v7q9 0 8 8h-21z" fill="#8b3f1f" stroke="${INK}" stroke-width="1.6"/><path d="M${x - 7} 63h13" stroke="#ffd93b" stroke-width="3"/>`,
    `<path d="M${x - 9} 63h18" stroke="${INK}" stroke-width="4"/><circle cx="${x}" cy="70" r="7.5" fill="#2b2233"/><circle cx="${x}" cy="70" r="3.5" fill="#7dffcf"/>`][f]);
  const box = part >= 0 ? FOOT_BOX[part].join(' ') : '-6 -14 72 92';
  const head = `<svg ${XM} viewBox="${box}"><radialGradient id="f" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${light}"/><stop offset=".45" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></radialGradient>`; if (part >= 0) return head + feet[part] + '</svg>';
  return `${head}${ears}
  <path d="M9 45Q-6 42 0 56L3 53L5 58L12 52ZM51 45Q66 30 60 27L58 32L54 28Q55 40 47 42Z" ${k}/><path d="${FUR}" ${k}/><path d="M28 23Q22 12 17 14Q26 15 27 23M30 22Q30 8 39 7Q33 13 34 22" ${k}/>
  <ellipse cx="30" cy="56" rx="14" ry="9" fill="${light}" opacity=".55"/>${eyes}<ellipse cx="11" cy="49" rx="4" ry="2.5" fill="#ff3d7f" opacity=".6"/><ellipse cx="49" cy="49" rx="4" ry="2.5" fill="#ff3d7f" opacity=".6"/>
  <path d="M19 49Q30 53 41 49Q39 62 30 62Q21 62 19 49Z" fill="#5b1233" stroke="${INK}" stroke-width="1.5"/><ellipse cx="33" cy="58.5" rx="5.5" ry="3" fill="#ff6f91"/><path d="M24 50.3h5v5h-5zM30 51h4v3.5h-4z" fill="#fff"/>${part ? '' : feet.join('')}</svg>`;
}
const svgURL = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
const monURL = m => svgURL(monSVG(m));
