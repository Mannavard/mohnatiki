{
const tile = (w, body) => `url("${svgURL(`<svg ${XM} width="${w}" height="${w}" viewBox="0 0 ${w} ${w}">${body}</svg>`)}")`;
const flower = (x, y, r, c, d) => `<g fill="${c}"><circle cx="${x}" cy="${y - r}" r="${r * .8}"/><circle cx="${x}" cy="${y + r}" r="${r * .8}"/><circle cx="${x - r}" cy="${y}" r="${r * .8}"/><circle cx="${x + r}" cy="${y}" r="${r * .8}"/></g><circle cx="${x}" cy="${y}" r="${r * .55}" fill="${d}"/>`;
const L = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;

const SKINS = [
  { id: 'puh', name: 'Пух-мох', about: 'Прямой потомок твоей радужной надписи. Буквы круглые, каждая своего цвета, с коротким плотным пухом и глазом внутри «О». Комната светлая, кнопки круглые и мягкие.',
    wall: tile(96, `<rect width="96" height="96" fill="#a6d9cd"/>${flower(24, 24, 8, '#99cfc2', '#b4e1d6')}${flower(72, 72, 8, '#99cfc2', '#b4e1d6')}`), floor: ['#e9d3a8', '#dcc293', '#fffaf0'],
    rug: () => { let t = ''; for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2, x = 600 + 370 * Math.cos(a), y = 350 + 52 * Math.sin(a); t += `L${(x + 16 * Math.cos(a)).toFixed(1)} ${(y + 13 * Math.sin(a)).toFixed(1)}L${(600 + 370 * Math.cos(a + .035)).toFixed(1)} ${(350 + 52 * Math.sin(a + .035)).toFixed(1)}`; } return `<path d="M970 350${t}Z" fill="#c8b4e6" ${L}/><ellipse cx="600" cy="350" rx="300" ry="36" fill="#d8c8f0"/>`; },
    burst: '<g fill="#d3eee6"><circle cx="90" cy="70" r="48"/><circle cx="155" cy="48" r="44"/><circle cx="225" cy="50" r="46"/><circle cx="305" cy="66" r="50"/><circle cx="245" cy="100" r="44"/><circle cx="150" cy="104" r="42"/><circle cx="28" cy="38" r="10"/><circle cx="374" cy="112" r="12"/><circle cx="370" cy="26" r="7"/></g>' },
  { id: 'loskut', name: 'Лоскуты', about: 'Бабушка сшила буквы из остатков шкурок. У каждой палочки свой кусок с пятнами или полосками, рваный край и белая строчка. Кнопки и панели тоже простёганы ниткой.',
    wall: tile(120, `<rect width="120" height="120" fill="#46607f"/><path d="M0 0H60V60H0ZM60 60H120V120H60Z" fill="#4b6686"/><path d="M0 60H120M60 0V120M0 .5H120M.5 0V120" stroke="#5a7594" stroke-width="2" stroke-dasharray="7 6"/>`), floor: ['#a9805c', '#99714f', '#fff4dc'],
    rug: () => { let s = ''; const c = ['#d98ba8', '#7fabc9', '#dfb965', '#8fb8a0']; for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) s += `<path d="M${232 + i * 92 - r * 14 + (i - 4) * r * 7} ${312 + r * 40}h${92 + r * 7}l${(i - 3.5) * 2} 40h-${94 + r * 7}z" fill="${c[(i * 3 + r * 2 + (i >> 2)) % 4]}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M${244 + i * 92 - r * 14 + (i - 4) * r * 7} ${322 + r * 40}h70" stroke="#fff4dc" stroke-width="3" stroke-dasharray="8 7"/>`; return s; },
    burst: '<path d="M14 74L52 58L34 24L88 38L112 8L148 32L196 6L224 32L278 8L292 38L356 20L344 58L390 76L346 92L366 128L302 114L276 142L232 118L186 144L156 118L98 142L92 112L36 128L54 92Z" fill="#5d7a9b" stroke="#86a3c0" stroke-width="3" stroke-dasharray="9 7"/>' },
  { id: 'kosmach', name: 'Космач', about: 'Каждое слово это один длинный лохматый зверь: спереди глаза и уши, сзади хвост, цвет перетекает по всей шкуре. Когда он кричит, шерсть встаёт дыбом. Комната ночная, панели с ковровой бахромой.',
    wall: tile(130, `<rect width="130" height="130" fill="#3b2a4d"/><g fill="none" stroke="#483659" stroke-width="5" stroke-linecap="round"><path d="M65 18Q36 46 65 74Q94 46 65 18M65 38v22"/><path d="M0 83Q-29 111 0 139Q29 111 0 83M130 83Q101 111 130 139Q159 111 130 83M0 -47Q-29 -19 0 9Q29 -19 0 -47M130 -47Q101 -19 130 9Q159 -19 130 -47"/></g>`), floor: ['#5b3a4c', '#4f3142', '#8d6f9e'],
    rug: () => { let t = ''; for (let i = 0; i < 46; i++) t += `M${218 + i * 17} 384l${(i * 7) % 5 - 2} 20`; return `<path d="${t}" stroke="#cbb6dc" stroke-width="6" stroke-linecap="round"/><path d="M250 312H950L1000 386H200Z" fill="#7b3f78" ${L}/><path d="M282 325H918L948 373H252Z" fill="none" stroke="#b97fae" stroke-width="6"/>${[380, 490, 600, 710, 820].map(x => `<path d="M${x} 331L${x + 34} 349L${x} 367L${x - 34} 349Z" fill="#9a5a94"/>`).join('')}`; },
    burst: '<g stroke="#5b4570" stroke-width="7" stroke-linecap="round">' + [...Array(28)].map((_, i) => { const a = i / 28 * Math.PI * 2, k = i % 2 ? 1 : .86; return `<path d="M${(200 + 120 * Math.cos(a)).toFixed(0)} ${(75 + 42 * Math.sin(a)).toFixed(0)}L${(200 + 192 * k * Math.cos(a)).toFixed(0)} ${(75 + 70 * k * Math.sin(a)).toFixed(0)}"/>`; }).join('') + '</g>' },
];
const HEROES = [[0, 0, 1, 0], [1, 1, 2, 1], [2, 2, 0, 2]];
const sofa = svgURL(SOFA_BACK.replace('</svg>', '') + SOFA_FRONT.replace(/^<svg[^>]*>/, ''));
const scene = s => `<svg viewBox="0 0 1200 430" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Три героя: Кисель, Валенок и Глазунья на ковре у дивана">
  <rect x="-600" y="270" width="2400" height="170" fill="${s.floor[0]}"/><path d="M-600 330H1800M-600 388H1800M150 292V330M520 330V388M910 292V330M1080 330V388M330 388V440M760 388V440" stroke="${s.floor[1]}" stroke-width="5"/><rect x="-600" y="262" width="2400" height="26" fill="${s.floor[2]}" ${L}/>
  ${s.rug()}<image href="${sofa}" x="395" y="60" width="410" height="256"/>
  ${HEROES.map((m, i) => `<ellipse cx="${435 + i * 165}" cy="${388 - (i === 1 ? -8 : 0)}" rx="56" ry="9" fill="#33253f55"/><image href="${monURL(m)}" x="${360 + i * 165}" y="${198 + (i === 1 ? 8 : 0)}" width="150" height="192"/>`).join('')}</svg>`;

document.getElementById('pick').innerHTML = SKINS.map((s, i) => `<a class="${s.id}" href="#${s.id}"><span data-fur="${s.id}">Мохнатики</span><b>${i + 1}. ${s.name}</b></a>`).join('');
document.getElementById('skins').innerHTML = SKINS.map((s, i) => `<section class="skin ${s.id}" id="${s.id}" aria-label="Вариант ${i + 1}, ${s.name}">
  <div class="stage"><h2 data-fur="${s.id}">Мохнатики идут домой</h2>${scene(s)}</div>
  <div class="in rest">
    <div class="panel about"><h3>${i + 1}. ${s.name}</h3><p>${s.about}</p></div>
    <div class="names"><h3 data-fur="${s.id}">Диван летит домой</h3><h3 data-fur="${s.id}">Город мохнатиков</h3></div>
    <div class="shouts">${['ЧПОК!', 'ПОСКОЛЬЗ!'].map(t => `<div class="shout"><svg viewBox="0 0 400 150" preserveAspectRatio="none" aria-hidden="true">${s.burst}</svg><p data-fur="${s.id}" data-shout>${t}</p></div>`).join('')}</div>
    <div class="panel"><p class="label">Кнопки</p><div class="btns">
      <figure><button class="b go" type="button">Полетели</button><figcaption>главная, можно нажать</figcaption></figure><figure><button class="b" type="button">В город</button><figcaption>обычная</figcaption></figure>
      <figure><button class="b down" type="button">Позвать гостя</button><figcaption>нажатая</figcaption></figure><figure><button class="b" type="button" disabled>Нужно 40 носков</button><figcaption>недоступная</figcaption></figure></div></div>
    <div class="panel card"><img src="${monURL(HEROES[0])}" alt=""><h4>Кисель, 4 уровень</h4><p>Варит кашу и мягко приземляется. Просит не вытирать об него лапы.</p>
      <dl><div><dt>метров</dt><dd>1 280</dd></div><div><dt>носков</dt><dd>356</dd></div><div><dt>жителей</dt><dd>79 из 81</dd></div></dl><div class="bar"><i></i></div></div>
  </div></section>`).join('');
for (const s of SKINS) for (const el of document.querySelectorAll('.' + s.id)) el.style.backgroundImage = s.wall;
FurText.all();
document.querySelectorAll('.b.go').forEach(b => b.onclick = () => b.closest('.skin').querySelectorAll('[data-shout]').forEach(FurText.jump));
}
