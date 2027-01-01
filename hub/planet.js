// Вид планеты по номеру: цвет ковра, земли, облаков. Узор у всех один и тихий, меняется только окраска, поэтому всё читается одинаково.
// Первая планета такая, какой была всегда. Остальные: те же краски, повёрнутые по цветовому кругу. Имена планет: PLANETS в ship-config.js.
// Planet.look(n): { rug: [ковёр, ромб, светлый ромб, тёмный, середина], edge, trim, shade, deep: низ под картой, haze, dry, wet: [земля, светлее, бок], lawn: [лужайка, светлее], patch, blades, wilt, path, cloud, glow }
const Planet = (() => {
  const BASE = { rug: ['#a893cf', '#9f89c8', '#b29fd6', '#a28dca', '#bfaee0'], edge: '#8d76b8', trim: '#c9b8e6', shade: '#7f69ab', deep: '#5d4886', dry: ['#bfae70', '#cfc084', '#8a744c'], wet: ['#8ed672', '#a9e588', '#3f9270'], lawn: ['#7ccb66', '#97dd7c'], patch: '#a08a58', blades: ['#6cbf5c', '#c2f0a0'], wilt: ['#9c8a55', '#ddcf95'], path: ['#a08a58', '#cbb678', '#d9c990'], ash: ['#a99763', '#8f7d52'], cloud: ['#ffb0d4', '#ffd6e8'] };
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
  const turn = (c, [dh, ks, dl]) => { const [h, s, l] = hsl(c); return hex(((h + dh) % 360 + 360) % 360, Math.min(1, s * ks), Math.max(.05, Math.min(.96, l + dl / 100))); };
  const WHO = { rug: 'rug', edge: 'rug', trim: 'rug', shade: 'rug', deep: 'rug', wet: 'wet', lawn: 'wet', blades: 'wet', dry: 'dry', patch: 'dry', wilt: 'dry', path: 'dry', ash: 'dry', cloud: 'cloud' }, made = {};
  const index = n => { const i = Math.floor(Number(n)) - 1; return i > 0 ? i % SKINS.length : 0; };
  function look(n) {
    const i = index(n); if (made[i]) return made[i]; const q = SKINS[i], o = made[i] = { id: i }; for (const k in BASE) { const f = c => q ? turn(c, q[WHO[k]]) : c; o[k] = Array.isArray(BASE[k]) ? BASE[k].map(f) : f(BASE[k]); } return o;
  }
  return { look, hsl, KINDS: SKINS.length };
})();
if (typeof module !== 'undefined') module.exports = Planet;
