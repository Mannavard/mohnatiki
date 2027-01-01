// Энергия: миска каши. Всё, что зависит от самой вещи (имя, падежи, картинка, слова), и все числа лежат только здесь. Сменить кашу на другое: поправить NAME и рисунки ниже.
// В правилах и в сохранении она зовётся нейтрально, energy. Правила: energy.js, окно и миска в шапке: energy-view.js.
const ENERGY = (() => {
  const MIN = 6e4;
  const CFG = {
    COST: 1,           // столько мисок съедает партия любой игры. В походе партия это одна карта, сколько бы раз её ни открывали
    CAP: 10,           // столько помещается на плите без домов
    CAP_HOME: .5,      // и ещё столько за каждый открытый дом: два дома, плюс миска
    PER: 12 * MIN,     // миска варится столько
    PER_HOME: .4 * MIN, // каждый открытый дом варит быстрее на столько
    PER_MIN: 6 * MIN,  // но не быстрее этого
    KEEP: 40,          // столько последних партий помним, чтобы ни одна не съела две миски
    EXTRA_MAX: 9999,   // больше докупленного не храним
  };
  // Добавка за настоящие деньги. Это ЗАГЛУШКА: ничего не списывается, наружу ничего не уходит.
  // price: null значит «цену ещё не решили». Размеры и цены решает пользователь до шага 18, сейчас числа примерные. Настоящая оплата придёт из Google Play, тогда REAL: true
  const SHOP = { REAL: false, PACKS: [{ id: 'pot', n: 10, name: 'Кастрюля', price: null }, { id: 'bucket', n: 30, name: 'Ведро', price: null }, { id: 'bath', n: 100, name: 'Ванна', price: null }] };
  const NAME = { what: 'Каша', forms: ['миска', 'миски', 'мисок'], empty: 'Каша кончилась', next: 'Следующая миска через', full: 'Плита полная', cooking: 'Пока варится', more: 'Добавка', fake: 'Понарошку: денег не берём', over: 'сверху, не остынет', got: 'Ням! Сверху не остынет', cost: 'Партия стоит миску' };
  const INK = '#33253f', I = `stroke="${INK}" stroke-linejoin="round" stroke-linecap="round"`, open = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">';
  // Миска с ложкой. k: сколько каши, от 0 до 1. Каша опускается за край, у пустой видно дно
  const svg = (k = 1) => { const y = Math.round((1 - Math.max(0, Math.min(1, k))) * 12); return `${open}<ellipse cx="32" cy="30" rx="27" ry="8" fill="#2c7f6a" ${I} stroke-width="4"/>${k > 0 ? `<path d="M${8 + y * .5} ${31 + y * .25}Q${9 + y * .5} ${20 + y} 19 ${20 + y}Q26 ${9 + y * 1.2} 35 ${17 + y}Q45 ${11 + y * 1.1} 49 ${21 + y}Q${56 - y * .5} ${22 + y} ${56 - y * .5} ${31 + y * .25}Q32 41 ${8 + y * .5} ${31 + y * .25}Z" fill="#fff3da" ${I} stroke-width="3.400"/><path d="M20 ${26 + y * .6}Q25 ${19 + y} 31 ${23 + y * .7}" fill="none" stroke="#e3cba2" stroke-width="3.400" stroke-linecap="round"/>` : ''}<path d="M41 27L55 5" ${I} stroke-width="9"/><path d="M41 27L55 5" stroke="#dfe6f5" stroke-width="3.600" stroke-linecap="round"/><path d="M5 30Q32 44 59 30Q58 57 32 57Q6 57 5 30Z" fill="#4fc3a1" ${I} stroke-width="4"/><path d="M13 42Q17 50 26 52" fill="none" stroke="#a5ead4" stroke-width="4" stroke-linecap="round"/></svg>`; };
  const gruel = d => `<path d="${d}" fill="#fff3da" ${I} stroke-width="3.400"/>`;
  const PICS = {
    pot: `${open}<path d="M3 34H12M52 34H61" ${I} stroke-width="8"/>${gruel('M11 28Q12 17 22 19Q29 9 38 16Q50 12 53 28Z')}<path d="M10 27H54V50Q54 58 45 58H19Q10 58 10 50Z" fill="#6cb8f5" ${I} stroke-width="4"/><path d="M17 35V46" stroke="#c6e6ff" stroke-width="4" stroke-linecap="round"/></svg>`,
    bucket: `${open}<path d="M10 24Q32 -12 54 24" fill="none" ${I} stroke-width="3.600"/>${gruel('M10 27Q11 16 22 18Q31 9 40 16Q52 13 54 27Z')}<path d="M8 26H56L50 55Q49 60 43 60H21Q15 60 14 55Z" fill="#b6a4e0" ${I} stroke-width="4"/><path d="M17 34L20 50" stroke="#e5dcfa" stroke-width="4" stroke-linecap="round"/></svg>`,
    bath: `${open}<path d="M14 55L10 62M50 55L54 62" ${I} stroke-width="5"/>${gruel('M6 32Q6 21 16 22Q22 11 32 18Q43 8 48 20Q58 20 58 32Z')}<path d="M52 30V13Q52 7 46 8" fill="none" ${I} stroke-width="5"/><path d="M2 31H62Q61 57 46 57H18Q3 57 2 31Z" fill="#ff9dbf" ${I} stroke-width="4"/><path d="M11 38Q13 47 20 49" fill="none" stroke="#ffd9e6" stroke-width="4" stroke-linecap="round"/></svg>`,
  };
  const count = n => { const d = n % 10, h = n % 100, f = NAME.forms; return `${n.toLocaleString('ru')} ${f[d === 1 && h !== 11 ? 0 : d > 1 && d < 5 && (h < 12 || h > 14) ? 1 : 2]}`; };
  return { CFG, SHOP, NAME, PICS, svg, count, pack: id => SHOP.PACKS.find(p => p.id === id) || null };
})();
if (typeof module !== 'undefined') module.exports = ENERGY;
