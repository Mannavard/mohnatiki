// Редкий предмет, аналог алмазов: рулон туалетной бумаги. Всё, что зависит от самой вещи, лежит только здесь: имя, падежи, шутки и картинка.
// В правилах и в сохранении она зовётся нейтрально, rare. Сколько её дают и на что тратят: RARE в ship-config.js.
// Сюжет: на весь корабль был один запас, и это единственное, что планета не испортила. Шутка в том, что на него молятся, других шуток тут нет.
const Rare = (() => {
  const forms = ['рулон', 'рулона', 'рулонов']; // 1, 2, 5
  const acc = 'рулон', all = 'Все рулоны';       // нашли что? и строка в списке «что летит с нами»
  const what = 'Мягкий, белый, в три слоя. Единственное, что на этой планете осталось нормальным';
  const say = ['Тихо! Он мягкий', 'Не дыши на него. Улетит', 'Дайте подержать. Двумя лапами', 'Я видел рулон. Я всем расскажу'];
  const INK1 = '#33253f', I = `stroke="${INK1}" stroke-linejoin="round" stroke-linecap="round"`, star = (x, y, r) => `<path d="M${x} ${y - r}Q${x + r * .2} ${y - r * .2} ${x + r} ${y}Q${x + r * .2} ${y + r * .2} ${x} ${y + r}Q${x - r * .2} ${y + r * .2} ${x - r} ${y}Q${x - r * .2} ${y - r * .2} ${x} ${y - r}Z" fill="#ffc531" ${I} stroke-width="2.600"/>`;
  // Стоячий рулон: бок, верх с втулкой. Рамка 64×64, свисающий лист отдельно: в празднике он разматывается
  const side = `<path d="M7 19V49Q7 60 26 60Q45 60 45 49V19Z" fill="#fff" ${I} stroke-width="4"/><path d="M33 29V57Q43 55 43 49V25Z" fill="#cfd6ee"/><path d="M14 33V47" stroke="#e6eaf7" stroke-width="5" stroke-linecap="round"/>`;
  const top = (spin = '') => `<ellipse cx="26" cy="18" rx="19" ry="11" fill="#fff" ${I} stroke-width="4"/>${spin}<ellipse cx="26" cy="18" rx="7.500" ry="4.200" fill="#b9824c" ${I} stroke-width="3.400"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${side}<path d="M43 20Q57 19 57 31V61L52.500 57.500L48 61L43.500 57.500L39 61V33Q39 24 43 20Z" fill="#fff" ${I} stroke-width="4"/><path d="M41.500 45H55" stroke="${INK1}" stroke-width="3" stroke-dasharray="3 3"/>${top()}${star(54, 10, 9)}</svg>`;
  // Для праздника: крупно и живьём. Верх крутится, лист медленно разматывается, строчки отрыва едут вместе с ним. Классы двигает ship.css
  const lines = Array.from({ length: 5 }, (_, i) => `<path d="M40.500 ${75 - i * 16}H55.500" stroke="${INK1}" stroke-width="1.600" stroke-dasharray="1.800 2"/>`).join('');
  const big = `<svg class="reel" viewBox="0 0 64 88" aria-hidden="true"><defs><clipPath id="rl"><path d="M37 34Q37 24 44 19Q56.500 19 56.500 32H59V90H37Z"/></clipPath></defs>${side.replaceAll('stroke-width="4"', 'stroke-width="2.200"')}<g clip-path="url(#rl)"><g class="tail"><path d="M39.500 -20V86L43.500 82.500L48 86L52.500 82.500L56.500 86V-20Z" fill="#fff" ${I} stroke-width="2.200"/><path d="M53.700 -20V81" stroke="#dfe4f4" stroke-width="3"/>${lines}</g></g><path d="M44 19Q56.500 19 56.500 32M39.500 34Q39.500 27 42 24" fill="none" ${I} stroke-width="2.200"/>${top(`<g transform="translate(26 18) scale(1 .58)"><path class="wind" d="M9 0A9 9 0 1 1 0 -10A11.500 11.500 0 1 1 -11.500 3A14 14 0 0 0 10 11" fill="none" stroke="#b9c2de" stroke-width="1.400" stroke-linecap="round"/></g>`).replaceAll('stroke-width="4"', 'stroke-width="2.200"').replace('stroke-width="3.400"', 'stroke-width="2"')}</svg>`;
  const count = n => { const d = n % 10, h = n % 100; return `${n} ${forms[d === 1 && h !== 11 ? 0 : d > 1 && d < 5 && (h < 12 || h > 14) ? 1 : 2]}`; };
  return { forms, acc, all, what, say, svg, big, count };
})();
if (typeof module !== 'undefined') module.exports = Rare;
