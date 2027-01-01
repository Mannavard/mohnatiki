// Спрайты дивана как SVG-строки. Сами мохнатики, INK, XM и svgURL живут в world/mon.js.
const S = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const SOFA_BACK = `<svg ${XM} viewBox="0 0 160 100"><path d="M22 74V28Q22 10 40 10Q60 4 80 10Q100 4 120 10Q138 10 138 28V74Z" fill="#e8472b" ${S}/><path d="M80 11V72M24 40H136" stroke="#b92f1c" stroke-width="3"/>
  ${[[51, 27], [109, 27], [51, 54], [109, 54]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#ffc531" stroke="${INK}" stroke-width="2"/>`).join('')}<path d="M30 24Q34 16 46 16" fill="none" stroke="#ff9a7d" stroke-width="4" stroke-linecap="round"/></svg>`;
const SOFA_FRONT = `<svg ${XM} viewBox="0 0 160 100"><path d="M30 88l-5 10M130 88l5 10" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M30 88l-5 10M130 88l5 10" stroke="#c98a4b" stroke-width="4" stroke-linecap="round"/>
  <path d="M22 66H138V90H22Z" fill="#c93a20" ${S}/><path d="M26 62Q53 56 80 62Q107 56 134 62V76H26Z" fill="#ff6a47" ${S}/><path d="M80 62V76" ${S}/>
  <path d="M30 82H130" stroke="#ffc531" stroke-width="4" stroke-dasharray="3 7" stroke-linecap="round"/>
  <path d="M6 52Q6 40 18 40Q30 40 30 52V90H10Z" fill="#e8472b" ${S}/><path d="M154 52Q154 40 142 40Q130 40 130 52V90H150Z" fill="#e8472b" ${S}/>
  <circle cx="18" cy="52" r="6" fill="#ffc531" ${S}/><circle cx="142" cy="52" r="6" fill="#ffc531" ${S}/></svg>`;
const CACTUS = `<svg ${XM} viewBox="0 0 64 80"><path d="M23 56V18Q23 6 32 6Q41 6 41 18V56ZM23 44H15Q8 44 8 36V30Q8 25 12 25Q16 25 16 30V35H23ZM41 38H48V26Q48 21 52 21Q56 21 56 26V38Q56 46 49 46H41Z" fill="#3f9d52" ${S}/>
  <path d="M29 12v6M36 24v5M28 46v5M37 48v4M12 32v3M52 28v5" stroke="#d9f3b6" stroke-width="2" stroke-linecap="round"/><circle cx="28" cy="30" r="4" fill="#fff"/><circle cx="37" cy="30" r="4" fill="#fff"/><circle cx="29" cy="31" r="2" fill="${INK}"/><circle cx="36" cy="31" r="2" fill="${INK}"/><path d="M23 24l8 3M42 24l-8 3M28 41q4-5 9 0" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M14 56H50L46 78H18Z" fill="#d9683c" ${S}/><path d="M12 53H52V61H12Z" fill="#f08a56" ${S}/></svg>`;
const FORK = `<svg ${XM} viewBox="0 0 40 120"><path d="M8 6V34Q8 46 16 48L15 118H25L24 48Q32 46 32 34V6H27V32H22.5V6H17.500V32H13V6Z" fill="#dfe6ee" ${S}/><path d="M18 54L17.500 112" stroke="#fff" stroke-width="3"/></svg>`;
ICON['🌵'] = CACTUS; ICON.fork = FORK;
ICON['🎯'] = `<svg ${XM} viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" fill="#ff5a5f" ${S}/><circle cx="32" cy="32" r="18" fill="#fff"/><circle cx="32" cy="32" r="9" fill="#ff5a5f"/></svg>`;
// Помощь города: сапог на старте и самовар в конце
ICON.boot = `<svg ${XM} viewBox="0 0 80 80"><path d="M12 6H46V40Q50 50 64 52Q76 55 76 68V74H12Z" fill="#4a8fe0" ${S}/><path d="M9 4H49V16H9Z" fill="#ffc531" ${S}/><path d="M12 66H76V75H12Z" fill="#33253f"/><path d="M22 24V50" stroke="#a8d8ff" stroke-width="5" stroke-linecap="round"/><circle cx="52" cy="58" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="53" cy="59" r="2" fill="${INK}"/></svg>`;
ICON.samovar = `<svg ${XM} viewBox="0 0 80 80"><path d="M30 6H50V14H30Z" fill="#fffaf0" ${S}/><path d="M22 14H58Q66 34 54 56H26Q14 34 22 14Z" fill="#ffc531" ${S}/><path d="M18 26Q4 28 12 42M62 26Q76 28 68 42" fill="none" ${S}/><path d="M26 56H54L60 72H20Z" fill="#e8a020" ${S}/><circle cx="32" cy="32" r="6" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="48" cy="32" r="6" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="33" cy="33" r="3" fill="${INK}"/><circle cx="47" cy="33" r="3" fill="${INK}"/><path d="M36 43h8v6h5" fill="none" stroke="#e8472b" stroke-width="5" stroke-linejoin="round"/></svg>`;

// Растрируем один раз в canvas нужного размера, дальше рисуем уже картинку
const SPR = {};
function sprite(key, svg, w, h) {
  if (SPR[key]) return SPR[key];
  const c = SPR[key] = document.createElement('canvas'); c.width = w; c.height = h;
  const im = new Image(); im.onload = () => c.getContext('2d').drawImage(im, 0, 0, w, h);
  im.src = svgURL(svg.replace('<svg ', `<svg width="${w}" height="${h}" `)); return c;
}
const monSprite = m => sprite('m' + m.join(''), monSVG(m), 216, 276);
const iconSprite = k => sprite(k, ICON[k], k === '🌵' ? 256 : 256, k === '🌵' ? 320 : 256);
