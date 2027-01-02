// Вид острова по номеру: цвет ковра, земли, облаков. Узор у всех один и тихий, меняется только окраска, поэтому всё читается одинаково.
// Первый остров такой, каким был всегда. Остальные: те же краски, повёрнутые по цветовому кругу. Имена островов: ISLES в ship-config.js.
// Planet.look(n): { rug: [ковёр, ромб, светлый ромб, тёмный, середина], edge, trim, shade, deep: низ под картой, haze, dry, wet: [земля, светлее, бок], lawn: [лужайка, светлее], patch, blades, wilt, path, cloud, glow }
const Planet = (() => {
  const BASE = { rug: ['#a893cf', '#9f89c8', '#b29fd6', '#a28dca', '#bfaee0'], edge: '#8d76b8', trim: '#c9b8e6', shade: '#7f69ab', deep: '#5d4886', dry: ['#bfae70', '#cfc084', '#8a744c'], wet: ['#8ed672', '#a9e588', '#3f9270'], lawn: ['#7ccb66', '#97dd7c'], patch: '#a08a58', blades: ['#6cbf5c', '#c2f0a0'], wilt: ['#9c8a55', '#ddcf95'], path: ['#a08a58', '#cbb678', '#d9c990'], ash: ['#a99763', '#8f7d52'], cloud: ['#ffb0d4', '#ffd6e8'],
    // земля города: море, песок, низина, трава (обжитая и пустырь), обрыв, травинки, туман за краем
    sea: ['#2f9fd8', '#5fc8dc', '#9fe6dd', '#f2fbf3'], sand: ['#f4dfa9', '#e6c98d', '#b99a68'], low: ['#c9d68a', '#a9c873', '#8fb869'], top: ['#9ad873', '#5fbb6c', '#3a9672'], worn: ['#cfcf86', '#abb76c', '#869a62'], cliff: ['#704e58', '#cda07a'], tuft: ['#3f9a62', '#9bd776'], fog: '#a9c3e6' };
  // rug, wet, dry, cloud: [поворот в градусах, во сколько раз насыщеннее, сколько прибавить светлоты в процентах]
  const SKINS = [null,
    { rug: [-72, .95, -2], wet: [-62, 1.05, 6], dry: [-16, 1.1, 4], cloud: [75, 1, 0] },       // 2 бирюзовый ковёр, песочно-жёлтая земля, сливочные облака
    { rug: [-225, 1.15, 4], wet: [62, .75, 3], dry: [18, .8, 2], cloud: [-130, .9, 0] },       // 3 абрикосовый ковёр, мятная земля
    { rug: [-152, .8, -4], wet: [-128, .8, 11], dry: [-34, .9, 6], cloud: [45, 1, 2] },        // 4 болотный ковёр, розовый мох
    { rug: [72, .95, 2], wet: [88, .8, 6], dry: [140, .45, 6], cloud: [-60, 1, 2] },           // 5 малиновый ковёр, голубой мох
    { rug: [-45, 1.3, -12], wet: [-82, 1.1, 7], dry: [-24, 1.2, 5], cloud: [60, 1, 0] },       // 6 синий ковёр, рыжая земля
    { rug: [-205, .85, 10], wet: [150, .7, 7], dry: [190, .4, 6], cloud: [-90, .8, 3] },       // 7 песочный ковёр, сиреневый мох
    { rug: [-110, .9, -6], wet: [-100, .9, 11], dry: [-28, 1.1, 8], cloud: [30, 1, 0] },       // 8 зелёный ковёр, персиковая земля
    { rug: [98, .9, 0], wet: [-45, .9, 4], dry: [0, 1, 2], cloud: [20, 1, 2] },                // 9 кирпично-розовый ковёр, лимонный мох
    { rug: [-58, .35, -6], wet: [20, 1, 6], dry: [10, .5, 4], cloud: [-150, .9, 0] },          // 10 серо-голубой ковёр, яркая зелень
  ];
  function hsl(hex) { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), a = Math.max(r, g, b), z = Math.min(r, g, b), d = a - z, l = (a + z) / 2; return [!d ? 0 : a === r ? ((g - b) / d % 6) * 60 : a === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; }
  function hex(h, s, l) { const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30 + 24) % 12; return Math.round((l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }
  const WOOL = (typeof Land !== 'undefined' ? Land.PAL : {});
  const turn = (c, [dh, ks, dl]) => { const [h, s, l] = hsl(c); return hex(((h + dh) % 360 + 360) % 360, Math.min(1, s * ks), Math.max(.05, Math.min(.96, l + dl / 100))); };
  const WHO = { rug: 'rug', edge: 'rug', trim: 'rug', shade: 'rug', deep: 'rug', wet: 'wet', lawn: 'wet', blades: 'wet', dry: 'dry', patch: 'dry', wilt: 'dry', path: 'dry', ash: 'dry', cloud: 'cloud', sea: 'sea', sand: 'dry', low: 'wet', top: 'wet', worn: 'dry', cliff: 'dry', tuft: 'wet', fog: 'sea' }, made = {};
  // Лицевая сторона мира, её открывает сюжет (seam.js): обычная трава, песок, белые облака. Шерсти нет, деревья с листьями (land.js смотрит на plain)
  const PLAIN = { id: 'plain', plain: true, rug: ['#8cc46a', '#82ba61', '#98cd76', '#86bd65', '#a8d98a'], edge: '#5f9a4c', trim: '#c6e6a8', shade: '#4f8a44', deep: '#3c6e3c', dry: ['#b9a673', '#cdbb8a', '#87704a'], wet: ['#86c764', '#a1da7d', '#4f8f4a'], lawn: ['#79bd58', '#93d272'], patch: '#a58b5c', blades: ['#5aa548', '#b0e08a'], wilt: ['#9c8a55', '#ddcf95'], path: ['#a58b5c', '#cbb27c', '#dcc999'], ash: ['#a99763', '#8f7d52'], cloud: ['#ffffff', '#eaf4fb'],
    sea: ['#3a8fc9', '#66b4de', '#a5d8ec', '#f6fcff'], sand: ['#efdcae', '#dfc795', '#ad9464'], low: ['#a5cf78', '#8abd62', '#70a651'], top: ['#93cf68', '#71b650', '#4e9140'], worn: ['#c9c083', '#a9ad68', '#83945a'], cliff: ['#6b5142', '#bf9c74'], tuft: ['#4f9a41', '#b5e28b'], fog: '#cfe6f5', wool: { pine: ['#1f5a3a', '#2f7a46', '#4a9a55', '#7cc070'], moss: ['#2f6a34', '#4a8f3f', '#6fb350', '#a3d676'], rose: ['#3a6e34', '#5b9a42', '#86bf57', '#c2e28a'], amber: ['#8a5a24', '#b9822f', '#d9ab4a', '#f0d47f'], dusk: ['#2c5f43', '#447f52', '#6aa668', '#9fd08c'] } };
  const index = n => { const i = Math.floor(Number(n)) - 1; return i > 0 ? i % SKINS.length : 0; };
  function look(n) {
    if (n === 'plain') return PLAIN;
    const i = index(n); if (made[i]) return made[i]; const q = SKINS[i], o = made[i] = { id: i }; for (const k in BASE) { const f = c => q ? turn(c, WHO[k] === 'sea' ? [((q.rug[0] + 540) % 360 - 180) * .14, 1, 0] /* море меняется сдержанно, чтобы оставаться водой */ : q[WHO[k]]) : c; o[k] = Array.isArray(BASE[k]) ? BASE[k].map(f) : f(BASE[k]); }
    if (q) o.wool = Object.fromEntries(Object.entries(WOOL).map(([k, a]) => [k, a.map(c => turn(c, q.wet))])); return o;
  }
  return { look, hsl, KINDS: SKINS.length };
})();
if (typeof module !== 'undefined') module.exports = Planet;
