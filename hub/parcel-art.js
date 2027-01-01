// Картинки посылки: ящик на карте, три коробки и десять глупостей. ParcelArt.toy(id): холст для карты, img(id): адрес картинки.
const ParcelArt = (() => {
  const o = (w = 4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`, svg = (w, h, b) => `<svg ${XM} viewBox="0 0 ${w} ${h}">${b}</svg>`, p = (d, f, w) => `<path d="${d}" fill="${f}" ${o(w)}/>`, c = (x, y, r, f, w) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o(w)}/>`, eye = (x, y, r = 7) => c(x, y, r, '#fff', 3) + `<circle cx="${x + 1}" cy="${y + 1}" r="${r * .5}" fill="#24102e"/>`;
  const TOY = {
    box: p('M14 46H66V72H14Z', '#d9a066') + p('M14 46L4 34H30L40 46L50 34H76L66 46Z', '#e8bd86') + p('M28 30H52V44H28Z', '#d9a066', 3.4) + p('M28 30L22 22H36L40 30L44 22H58L52 30Z', '#e8bd86', 3.4),
    boot: `<path d="M8 66Q20 30 40 44Q16 8 30 12Q44 18 40 44Q36 18 52 12Q66 10 40 44Q60 30 72 66" fill="none" ${o(13)}/><path d="M8 66Q20 30 40 44Q16 8 30 12Q44 18 40 44Q36 18 52 12Q66 10 40 44Q60 30 72 66" fill="none" stroke="#ff5a5f" stroke-width="6" stroke-linecap="round"/>`,
    teapot: p('M12 72Q10 40 34 36Q50 34 48 14L72 10Q76 52 52 64Q46 70 44 72Z', '#fff2d6') + p('M44 26L74 22L75 34L46 38Z', '#e8472b') + p('M52 32L60 60L68 56L64 30Z', '#e8472b', 3.4),
    yarn: p('M6 18Q40 2 74 18V34Q40 18 6 34Z', '#9b6be0') + p('M52 26H72V74H52Z', '#9b6be0') + '<path d="M52 42H72M52 56H72M20 12V28M38 9V25" stroke="#ffd15c" stroke-width="6"/>' + `<path d="M55 74v4M62 74v4M69 74v4" ${o(3)}/>`,
    jar: p('M40 2Q56 20 58 34H22Q24 18 40 2Z', '#e8472b') + p('M24 34H56Q62 74 40 76Q18 74 24 34Z', '#5fb04a') + p('M26 52Q40 84 54 52Q40 58 26 52Z', '#fffaf0', 3.4) + eye(33, 43) + eye(47, 43),
    clock: p('M8 40L40 10L72 40V74H8Z', '#c98a4b') + p('M26 74V50Q26 38 40 38Q54 38 54 50V74Z', '#57341c') + c(40, 56, 13, '#7cc4ee') + p('M51 53L66 57L51 62Z', '#ffc531', 3) + eye(44, 52, 5) + '<path d="M30 48Q40 38 50 48" stroke="#fffaf0" stroke-width="6" stroke-linecap="round" fill="none"/>',
    washer: p('M6 52Q12 76 42 74Q72 74 74 48Q62 52 56 48Q66 14 42 14Q24 16 28 42Q14 46 6 52Z', '#ffd23f') + p('M28 30L10 34L28 42Z', '#ff8a2a', 3.4) + eye(40, 30) + p('M30 16H58L54 2H34Z', '#2b2233', 3.4),
    tv: `<path d="M36 46L10 8M44 46L70 8" ${o(11)}/><path d="M36 46L10 8M44 46L70 8" stroke="#d9d0ea" stroke-width="5" stroke-linecap="round"/>` + c(10, 9, 8, '#ff5a5f') + c(70, 9, 8, '#2fb2ff') + p('M16 74Q16 42 40 42Q64 42 64 74Z', '#8f82c4') + eye(32, 60) + eye(50, 60),
    lamp: '<circle cx="40" cy="42" r="37" fill="#fff3a0" opacity=".65"/>' + p('M24 74H56V66H46V48H34V66H24Z', '#7ad0ff') + p('M18 50L28 14H52L62 50Z', '#ff9f5c') + p('M14 50H66', 'none') + eye(33, 36, 6) + eye(47, 36, 6),
    samovar: p('M26 2L40 30L54 2L68 6L50 40H30L12 6Z', '#2fb2ff') + c(40, 52, 23, '#e0a050') + c(40, 52, 9, '#fff2d6') + '<g fill="#fff2d6"><circle cx="25" cy="46" r="3"/><circle cx="54" cy="44" r="3"/><circle cx="30" cy="66" r="3"/><circle cx="52" cy="64" r="3"/></g>',
  };
  const WOOD = [['#ffb3d5', '#ff7fb0'], ['#b9e2ff', '#5fb8f2'], ['#ffe38a', '#ffc531']];
  // Коробка: i цвет, peek что торчит, open: крышка отлетела
  const box = (i, open) => { const [a, b] = WOOD[i % 3]; return svg(120, 116, `${open ? p('M10 52L2 26L52 34L60 52ZM110 52L118 26L68 34L60 52Z', a) : ''}${p('M12 50H108V108H12Z', a)}${p('M48 50H72V108H48Z', b)}${open ? '' : p('M6 36H114V56H6Z', a) + p('M48 36H72V56H48Z', b) + p('M60 36Q34 4 26 20Q22 36 60 36Q98 36 94 20Q86 4 60 36Z', b)}<path d="M20 92h16M20 99h10" ${o(3.4)}/>`); };
  // Ящик на карте: перевязан верёвкой, на боку марка с мордой. Двигается тот, кто внутри
  const crate = svg(112, 104, p('M10 34L56 20L102 34V88L56 100L10 88Z', '#e0a868') + p('M10 34L56 48L102 34L56 20Z', '#f2c890') + `<path d="M56 48V100" ${o()}/>` + `<path d="M33 27L79 41V94M79 27L33 41V94" fill="none" ${o(9)}/><path d="M33 27L79 41V94M79 27L33 41V94" fill="none" stroke="#ff7fb0" stroke-width="4"/>` + p('M88 56L99 53V72L88 75Z', '#fffaf0', 3) + p('M56 30Q36 6 30 16Q30 30 56 30Q82 30 82 16Q76 6 56 30Z', '#ff7fb0'));
  const made = {}; function toy(id) { if (made[id]) return made[id]; const k = made[id] = document.createElement('canvas'); k.width = k.height = 160; const im = new Image(); im.onload = () => k.getContext('2d').drawImage(im, 0, 0, 160, 160); im.src = img(id, 160); return k; }
  const img = (id, px) => svgURL(svg(80, 80, TOY[id]).replace('<svg ', px ? `<svg width="${px}" height="${px}" ` : '<svg ')); let chest = null;
  const map = () => { if (chest) return chest; chest = document.createElement('canvas'); chest.width = 224; chest.height = 208; const im = new Image(); im.onload = () => chest.getContext('2d').drawImage(im, 0, 0, 224, 208); im.src = svgURL(crate.replace('<svg ', '<svg width="224" height="208" ')); return chest; };
  return { box: (i, open) => svgURL(box(i, open)), crate: svgURL(crate), map, toy, img, ids: Object.keys(TOY) };
})();
