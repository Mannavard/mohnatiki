// Страница выбора букв (шаг 7.3). Игры её не подключают. Макеты 360×740 на картинках, снятых с настоящих экранов.
// Варианты 1 и 2: порядок экрана как в игре сейчас. Варианты 3-8: одно главное, остальное тише. В 5-8 крупные надписи режутся на живые буквы (split).
{
const url = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s), im = (k, c = '') => `<img class="${c}" src="${url(ART[k])}" alt="">`;
const $ = id => document.getElementById(id), HEROES = ['kisel', 'valenok', 'glaz'], NAMES = ['Кисель', 'Валенок', 'Глазунья'];

const VARS = [
  { name: 'Сейчас', font: 'мех и Nunito', good: 'Мягко, пушисто, названия ни с чем не спутать.', bad: 'Мех спорит с картинкой и съедает треть экрана. Всё остальное одного размера, поэтому взгляду не за что зацепиться.' },
  { name: 'Как было', font: 'Rubik Bubbles и Balsamiq Sans', good: 'Та самая радуга. Буквы толстые, цвет ровный, читаются быстрее меха. Текст крупнее.', bad: 'Порядок на экране прежний: главное всё ещё тонет среди соседей. Радуга хороша на названии, в криках её лучше не повторять.' },
  { name: 'Каляка', font: 'Shantell Sans', good: 'Будто мохнатики сами подписали мир маркером. Тёплая, смешная, легко читать и длинное.', bad: 'Буквы широкие, поэтому числа и крики мельче, чем в четвёртом. Издалека спокойнее.' },
  { name: 'Барахолка', font: 'Sofia Sans Extra Condensed', good: 'Узкие буквы влезают вдвое крупнее. Число, крик и кнопку видно на вытянутой руке. Ценники с блошиного рынка подходят миру, где платят носками.', bad: 'Громкая. Пушистости в самих буквах нет, она остаётся за мохнатиками. Длинный текст ей противопоказан.' },
  { name: 'Буквозвери', font: 'Rubik', good: 'Каждая буква сама мохнатик: глаза, ноги, топчется на месте. Кнопка это зубастая пасть. Такого больше ни у кого нет.', bad: 'Глаз много: живыми держать только главные слова, иначе зарябит.' },
  { name: 'Кисель', font: 'Comfortaa', good: 'Буквы надуты, блестят, капают и дрожат. Сочно и вкусно, хочется нажать.', bad: 'Самый сладкий вариант. Буквы широкие, длинным словам тесно.' },
  { name: 'Записка похитителей', font: 'шесть шрифтов вперемешку', good: 'Мохнатики украли журнал и вырезали буквы. Самый упоротый, смешной уже до чтения.', bad: 'Читается медленнее остальных. Длинные надписи лучше держать короткими.' },
  { name: 'Диван на диване', font: 'Russo One', good: 'Телемагазин девяностых: объёмные буквы дугой, лучи, золото. Любая мелочь подаётся как чудо.', bad: 'Кричит всегда. Нужны тихие экраны, чтобы отдыхать.' },
  { name: 'Глазастый кисель', font: 'M PLUS Rounded 1c', best: true, good: 'Одни цвета, один шрифт, одни кнопки. Громко там, где праздник: буквы бегают на ножках и глазеют. В остальных местах тихо, чтобы глаза отдыхали.', bad: 'Живые буквы не везде: в городе, у дивана, в доме, на испытании и в подарке их нет нарочно.',
    pal: [['#ffd45e', 'Глазунья', 'нажми сюда'], ['#ff7fae', 'Кисель', 'названия и крики'], ['#5fc6fb', 'Валенок', 'главное число'], ['#fff7e8', 'Бумага', 'кнопки, карточки'], ['#33253f', 'Чернила', 'весь текст']] },
];
const SCREENS = [
  { id: 'splash', name: 'Заставка' }, { id: 'city', name: 'Город' }, { id: 'divan', name: 'Диван' }, { id: 'fly', name: 'Полёт' }, { id: 'win', name: 'Рекорд' },
  { id: 'house', name: 'Дом' }, { id: 'pstart', name: 'Поход' }, { id: 'trial', name: 'Испытание' }, { id: 'ork', name: 'Оркестр' }, { id: 'notes', name: 'Подарок' },
];

// Название: 1 мехом, 2 радужными буквами, 3 и 4 одним цветом на плашке
const title = (t, n, cut) => n === 1 ? `<h2 class="title" data-fur>${t}</h2>` : n === 2 ? `<h2 class="title rainbow" aria-label="${t}">${t.split(' ').map(w => `<span>${[...w].map(c => `<b>${c}</b>`).join('')}</span>`).join(' ')}</h2>` : `<h2 class="title">${(cut || t).split('|').map(w => `<span>${w}</span>`).join('<br>')}</h2>`;
const shout = (t, n, c = '') => n === 1 ? `<div class="shout ${c}" data-fur data-shout>${t}</div>` : `<div class="shout ${c}"><span>${t}</span></div>`;
const btn = (t, c = '') => `<span class="btn ${c}">${t}</span>`, bar = p => `<span class="bar"><i style="width:${p}%"></i></span>`, x = '<span class="x"><svg viewBox="0 0 24 24"><path d="M5 5L19 19M19 5L5 19"/></svg></span>';
const HAND = '<path d="M-8 4C-8 -7 8 -7 8 4V30C10 24 22 25 22 33C25 28 35 30 35 39C39 35 46 38 46 46V62C46 81 36 91 18 91H8C-4 91 -10 84 -16 74L-32 50C-37 41 -27 33 -20 41L-8 53Z" fill="#fff" stroke="#33253f" stroke-width="4" stroke-linejoin="round"/><path d="M8 30V46M22 34V47M35 40V50" fill="none" stroke="#33253f" stroke-width="3" stroke-linecap="round"/>';

// Рогатка и диван. В новых вариантах к ним прилагается призрачный палец, его двигает demo()
const at = (k, x, y, w, h) => `<image href="${url(ART[k])}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
const sofa = `<g class="sofa">${at('sofaB', -75, -47, 150, 94)}${HEROES.map((h, i) => at(h, -57 + i * 36, -49, 44, 56)).join('')}${at('sofaF', -75, -47, 150, 94)}</g>`;
const sling = ghost => `<svg class="sling ${ghost ? 'ghost' : ''}" viewBox="0 0 360 740" aria-hidden="true">${at('fork', 66, 400, 56, 172)}<path class="rope" d="" fill="none" stroke="#d9304f" stroke-width="9" stroke-linecap="round"/>${ghost ? at('boot', 6, 516, 56, 56) + '<g class="dots"></g>' : ''}<g class="ride" transform="translate(150 424)">${sofa}</g>${at('fork', 205, 402, 56, 172)}${ghost ? `<g class="hand">${HAND}</g>` : ''}</svg>`;

const OLD = {
  city: n => `<div class="bg city"></div><i class="talk" style="left:96px;top:192px">Каша готова.<br>Комочки тоже</i><i class="talk" style="left:12px;top:92px">Ем суп вилкой</i><i class="tag" style="left:108px;top:334px">Кисель</i><i class="tag" style="left:198px;top:336px">Глазунья</i><i class="tag" style="left:174px;top:412px">Валенок</i>
    <header>${HEROES.map(h => `<span class="hero">${im(h)}<b>1</b></span>`).join('')}<span class="pill gap">${im('folk')}<b>29</b></span><span class="pill">${im('sock')}<b>640</b></span></header>
    <footer><span class="fridge">${im('fridge')}<b>1</b></span><div class="slot gold">${im('yarn')}<span><b>Что строим дальше?</b><small>Бригада ждёт и делает вид, что занята</small></span></div><div class="doors">${[['sofa', 'Диван'], ['valenok', 'Поход'], ['horn', 'Игры']].map(([k, t]) => `<span class="door">${k === 'sofa' ? SOFA : im(k)}<b>${t}</b></span>`).join('')}</div></footer>`,
  house: n => `<div class="bg city"></div><div class="veil"><section class="sheet"><div class="head"><h3>Что поставим?</h3>${btn('Закрыть')}</div><p>Кошелёк: 640 носков. Строят все, кто есть: 29.</p>
    ${[['yarn', 'Клубок-общежитие', 'Адрес: третий виток, потом налево и распутать соседа', '120 носков', '3 ч 54 мин', 'Диван', 'Подселяет на диван второго гостя. Бонусы у обоих'], ['jar', 'Огуречная контора', 'Принимает жалобы. Маринует три дня', '300 носков', '17 ч 15 мин', 'Стройка', 'Берёт двойников на подработку']].map((h, i) => `<div class="lot ${i ? '' : 'on'}">${im(h[0])}<div><b>${h[1]}</b><small>${h[2]}</small><i>${h[3]}</i><i>${h[4]}</i></div><p><em>${h[5]}</em><span>${h[6]}</span></p></div>`).join('')}
    <div class="foot">${btn('Строим: Клубок-общежитие', 'go')}</div></section></div>`,
  divan: n => `<div class="bg room"></div>${sling(false)}<header>${btn('В город')}<span class="pill gap">${im('sock')}<b>640</b></span><span class="round">${im('sound')}</span></header>
    <div class="start">${title('Диван летит домой', n)}<p class="quest">Улети на 300 м: +30 ${im('sock')}</p><p class="help">Город помогает: сапог</p><p class="hint">Оттяни диван назад и отпусти</p><div class="two">${btn('Экипаж')}${btn('Мастерская')}</div></div>`,
  fly: n => `<div class="bg air"></div><svg class="sling" viewBox="0 0 360 740"><g transform="translate(140 392) rotate(-10)">${sofa}</g></svg><header><span class="pill dist"><b>284</b> м</span><span class="way"><i style="width:40%"></i></span><span class="pill">${im('sock')}<b>12</b></span><span class="round">${im('sound')}</span></header>
    ${shout('САПОГОМ!', n, 'a')}${shout('ПОЕХАЛИ!', n, 'b')}<div class="ctl"><span class="btn"><b>Плюх</b><small>держи: падать камнем</small></span><span class="btn go"><b>Каша</b><i class="pips"><i></i><i></i></i></span></div>`,
  trial: n => `<div class="page"><div class="tools">${btn(im('sound') + 'Звук вкл')}${btn(im('star') + '26')}</div><p class="step">Шаг 1 из 5 · Отряд: 12</p><h3 class="plate">${im('scene')}Три норы</h3>
    <div class="rules"><p>${im('target')} Рассели всех: нажми на зверька, потом на нору.</p><p>${im('lens')} Норы делят по одной секретной черте.</p><p>${im('lantern')} Ошибка гасит фонарь. Их 6.</p></div><p class="lamps">${im('lantern').repeat(6)}</p><p class="now">${im('point')} Нажми на зверька</p>
    <div class="guides">${HEROES.map((h, i) => `<span>${im(h)}<b>${NAMES[i]}</b><small>подсказка</small></span>`).join('')}</div>
    <div class="scene" style="background-image:url(&quot;${url(ART.land)}&quot;)"><div class="dens">${[0, 1, 2].map(i => `<span>${im('den' + i)}<b>Нора ${i + 1}</b></span>`).join('')}</div><div class="meadow">${ART.party.map(m => `<img src="${url(m)}" alt="">`).join('')}</div></div></div>`,
  splash: n => `<div class="wallp"></div><div class="mid">${title('Город мохнатиков', n)}<p class="trio">${HEROES.map(h => im(h)).join('')}</p></div>`,
  win: n => `<div class="bg air"></div><div class="veil"><section class="sheet"><h3>Соседи снизу вызвали участкового</h3><p class="huge">412 м</p><p>Новый рекорд! Это 206 диванов, если положить в ряд.</p><h4>Новые жители города:</h4><p class="newbies">${ART.party.slice(0, 3).map(m => `<img src="${url(m)}" alt="">`).join('')}</p><div class="stats">${[['Высота', '38 м'], ['Лучшее комбо', '×3'], ['Точных плюхов', '4'], ['Носков за полёт', '+86'], ['Задание выполнено: улети на 300 м', '+30']].map(q => `<span>${q[0]}</span><b>${q[1]}</b>`).join('')}</div>${btn('Ещё раз', 'go wide')}<p></p>${btn('Мастерская: 756 носков', 'wide')}<p></p>${btn('В город', 'wide')}</section></div>`,
  pstart: n => `<div class="page"><div class="tools">${btn(im('sound') + 'Звук вкл')}${btn(im('star') + '26')}</div>${title('Мохнатики идут домой', n)}<div class="rules"><p>Проведи 12 зверьков по тропинкам: в каждом походе 5 испытаний из 10. Кто дойдёт, станет жителем города.</p><p>Кисель, Валенок и Глазунья идут рядом. У каждого одна подсказка на весь поход.</p><p>Город помогает: коробка подберёт отставшего, чайник нальёт на привале.</p></div><div class="scene view" style="background-image:url(&quot;${url(ART.land)}&quot;)">${HEROES.map(h => im(h)).join('')}</div>${btn('ИГРАТЬ', 'go wide')}</div>`,
  ork: n => `<div class="page"><div class="tools">${btn('В город')}<span class="pill">${im('sock')}<b>640</b></span></div>${title('Оркестр носовых труб', n)}<div class="rules mid1"><p>Ноты падают прямо в носы. Нажимай, когда нота долетела до раструба.</p></div><div class="kinds">${[['Чих-марш', 'шагом'], ['Полька мокрого платка', 'вприпрыжку'], ['Галоп насморка', 'держите носы'], ['Импровизация', 'никто не знает нот']].map((q, i) => `<span class="${i ? '' : 'on'}"><b>${q[0]}</b><small>${q[1]}</small></span>`).join('')}</div><p class="now">Рекорда пока нет. Непорядок</p>${btn('Дунуть!', 'go wide')}<p></p>${btn('Задержка звука', 'wide')}</div>`,
  notes: n => `<div class="bg city"></div><div class="veil"><section class="sheet"><div class="head"><h3>Записки</h3>${btn('Закрыть')}</div><h4>Календарь подарков</h4><p>Он никуда не спешит. Не заглянешь, просто подождёт на том же месте.</p>
    <div class="cal">${[['sock', '+20'], ['kisel', 'каша'], ['sock', '+30'], ['valenok', 'каша'], ['sock', '+35'], ['glaz', 'каша'], ['case', 'гость']].map(([k, t], i) => `<span class="${i ? '' : 'on'}"><small>${i + 1}</small>${im(k)}<b>${t}</b></span>`).join('')}</div>${btn('Забрать: 20 носков', 'go wide')}
    ${[['Начни новую стройку', 'Бригада уже повесила табличку «Перерыв»', 0, 1, 'На карту'], ['Пройди поход до конца', 'Город на том же месте. Мы проверяли дважды', 0, 1, 'В поход'], ['Запусти диван 3 раза', 'Он сам просил. Скрипом', 1, 3, 'На диван']].map(q => `<div class="note"><b>${q[0]}</b><small>${q[1]}</small><p>${bar(q[2] / q[3] * 100)}<em>${q[2]} из ${q[3]}</em>${btn(q[4])}</p></div>`).join('')}</section></div>`,
};
const SOFA = `<svg class="mini" viewBox="0 0 160 100">${at('sofaB', 0, 0, 160, 100)}${at('sofaF', 0, 0, 160, 100)}</svg>`;
const CLOCK = '<svg class="clock" viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="#fff" stroke="#33253f" stroke-width="4"/><path d="M20 11V20L27 24" fill="none" stroke="#33253f" stroke-width="4" stroke-linecap="round"/></svg>';
const DOWN = '<svg class="down" viewBox="0 0 48 40"><path d="M24 4V32M9 19L24 34L39 19" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>', NEXT = '<svg class="next" viewBox="0 0 24 24"><path d="M8 4L16 12L8 20" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const price = (k, t) => `<span class="num">${k === 'clock' ? CLOCK : im(k)}<b>${t}</b></span>`;

const NEW = {
  city: n => `<div class="bg city"></div><i class="talk" style="left:12px;top:86px">Ем суп вилкой</i><header>${price('sock', '640')}<span class="crowd gap">${im('folk')}<b>29</b></span></header>
    <footer><span class="fridge">${im('fridge')}<b>1</b></span><div class="slot">${im('yarn')}<b>Строим дом!</b>${NEXT}</div><div class="doors">${[['sofa', 'Диван'], ['valenok', 'Поход'], ['horn', 'Игры']].map(([k, t]) => `<span class="door">${k === 'sofa' ? SOFA : im(k)}<b>${t}</b></span>`).join('')}</div></footer>`,
  house: n => `<div class="bg city dim"></div><section class="card">${x}<div class="art">${im('yarn')}</div><h3>Клубок-общежитие</h3><p class="joke">Третий виток, потом налево</p><div class="nums">${price('sock', '120')}${price('clock', '4 ч')}</div><p class="gives">${SOFA}<b>+1 гость</b></p>${btn('Строим!', 'go wide')}<div class="turn"><span class="back">${NEXT}</span><i class="on"></i><i></i><i></i><span>${NEXT}</span></div></section>`,
  divan: n => `<div class="bg room"></div><header><span class="x home">${NEXT}</span>${price('sock', '640').replace('num', 'num gap')}</header><div class="start">${title('Диван летит домой', n, n > 4 && 'Диван|летит домой')}<div class="goal"><b>300 м</b><span>+30${im('sock')}</span></div></div>${sling(true)}<div class="two low">${btn('Экипаж')}${btn('Мастерская')}</div>`,
  fly: n => `<div class="bg air"></div><div class="far"><b>284</b><span>м</span></div><span class="way"><i style="width:40%"></i></span>${shout('САПОГОМ!', n, 'one')}<svg class="sling" viewBox="0 0 360 740"><path d="M-10 520Q40 440 92 424M-10 556Q36 486 84 456" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><g transform="translate(168 420) rotate(-10)">${sofa}</g></svg><span class="got">${im('sock')}<b>12</b></span>
    <div class="ctl"><span class="btn">${DOWN}<b>Плюх</b></span><span class="btn go"><i class="pips"><i></i><i></i></i><b>Каша</b></span></div>`,
  trial: n => `<div class="field"><div class="top"><span class="steps" aria-label="Шаг 1 из 5"><i class="on"></i><i></i><i></i><i></i><i></i></span><span class="lamps gap">${im('lantern').repeat(6)}</span></div><h3>Кому какая нора?</h3><div class="dens">${[0, 1, 2].map(i => im('den' + i, i === 1 ? 'on' : '')).join('')}</div>
    <div class="meadow">${ART.party.map((m, i) => `<img class="${i === 5 ? 'up' : ''}" src="${url(m)}" alt="">`).join('')}</div><div class="guides"><b>Помочь?</b>${HEROES.map(h => `<span>${im(h)}</span>`).join('')}</div></div>`,
  splash: n => `<div class="wallp"></div><div class="mid">${title('Город мохнатиков', n, n > 2 && 'Город|мохнатиков')}<p class="trio">${HEROES.map(h => im(h)).join('')}</p></div>`,
  win: n => `<div class="bg air dim"></div><div class="rays"></div><div class="mid"><h3>Рекорд!</h3><p class="huge"><b>412</b></p><p class="unit">метров</p><p class="trio">${HEROES.map(h => im(h)).join('')}</p>${price('sock', '+86')}${btn('Ещё раз!', 'go wide')}</div>`,
  pstart: n => `<div class="wallp hill" style="background-image:url(&quot;${url(ART.land)}&quot;)"></div><div class="mid">${title('Мохнатики идут домой', n, 'Мохнатики|идут домой')}<p class="crowd12">${ART.party.slice(0, 9).map(m => `<img src="${url(m)}" alt="">`).join('')}</p>${btn('Пошли!', 'go wide')}</div>`,
  ork: n => `<div class="wallp"></div><div class="rays"></div><div class="mid">${title('Оркестр носовых труб', n, 'Оркестр|носовых труб')}<p class="blow">${HEROES.map(h => `<span>${im('horn')}${im(h)}</span>`).join('')}</p><p class="tune"><span>${NEXT}</span><b>Чих-марш</b><span>${NEXT}</span></p>${btn('Дунуть!', 'go wide')}</div>`,
  notes: n => `<div class="bg city dim"></div><section class="card list">${x}<h3>Подарок</h3><div class="gift">${im('sock')}<b>+20</b></div>${btn('Забрать', 'go wide')}
    ${[['yarn', 'Построй дом', 'Бригада вешает «Перерыв»', '0/1'], ['valenok', 'Сходи в поход', 'Город будет на месте', '0/1'], ['sofa', 'Запусти диван', 'Он сам просил. Скрипом', '1/3']].map(q => `<div class="note">${q[0] === 'sofa' ? SOFA : im(q[0])}<span><b>${q[1]}</b><small>${q[2]}</small></span><em>${q[3]}</em></div>`).join('')}</section>`,
};

// ---- призрачный палец: взял диван, оттянул, отпустил, улетело. Ни одного слова ----
const calm = matchMedia('(prefers-reduced-motion:reduce)'), ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t), LOOP = 4.8, REST = [150, 424], PULL = [-64, 56];
function pose(el, t) {
  let [x, y] = REST, r = 0, sx = 1, sy = 1, hand = 0, hx = 0, hy = 0, dots = 0, press = 1, held = true;
  const k = ease((t - .8) / 1.1);
  if (t < 2.4) { x += PULL[0] * k; y += PULL[1] * k; r = -17 * k; hand = ease(t / .4); press = 1.16 - .16 * ease((t - .35) / .3); dots = k; }
  else if (t < 3.5) { const f = (t - 2.4) / 1.1; held = f < .09; x += PULL[0] + 470 * f; y += PULL[1] - 430 * f + 150 * f * f; r = -17 - 25 * f; hand = 1 - ease(f / .45); press = 1 + .25 * f; dots = 1 - ease(f / .5); }
  else if (t < 4.1) { const f = (t - 3.5) / .6; y = -90 + (REST[1] + 90) * f * f; } else { const f = (t - 4.1) / .7, b = Math.sin(f * 9) * Math.exp(-f * 4.5); sx = 1 + b * .2; sy = 1 - b * .24; y += b * 14; }
  hx = REST[0] + 6 + PULL[0] * k; hy = REST[1] + 22 + PULL[1] * k; if (t >= 2.4) hy += 40 * ease((t - 2.4) / .5);
  el.querySelector('.ride').setAttribute('transform', `translate(${x} ${y}) rotate(${r}) scale(${sx} ${sy})`);
  el.querySelector('.rope').setAttribute('d', held && t < 3.5 ? `M96 418L${x - 20} ${y + 8}L232 420` : 'M96 418Q164 446 232 420');
  const h = el.querySelector('.hand'); h.setAttribute('transform', `translate(${hx} ${hy}) rotate(-14) scale(${press})`); h.style.opacity = hand * .93;
  el.querySelector('.dots').innerHTML = Array.from({ length: 6 }, (_, i) => { const q = .3 + i * .105, on = Math.min(1, Math.max(0, dots * 7 - i)); return `<circle cx="${REST[0] + PULL[0] + 470 * q}" cy="${REST[1] + PULL[1] - 430 * q + 150 * q * q - 10}" r="${8 - i * .5}" fill="#fff" stroke="#33253f" stroke-width="3" opacity="${on}"/>`; }).join('');
}
const POSE = 2.2, rideStill = el => { const r = el.querySelector('.rope'); r.setAttribute('d', 'M96 418Q164 446 232 420'); };
(function tick(now) { if (!calm.matches && !window.HOLD) for (const el of document.querySelectorAll('.ghost')) pose(el, now / 1000 % LOOP); requestAnimationFrame(tick); })(0);

// Вариант 9: у каждого экрана свой контекст. LOUD: праздник, живые буквы. Остальные тихие: картинка и одна спокойная кнопка
const LOUD = ['splash', 'fly', 'win', 'pstart', 'ork'], tile = (k, t) => `<span class="door">${k === 'sofa' ? SOFA : im(k)}<b>${t}</b></span>`;
const NINE = { ...NEW,
  splash: n => `<div class="wallp"></div><div class="mid"><h2 class="title legs"><span>Город</span></h2><h2 class="sub">мохнатиков</h2><p class="trio">${HEROES.map(h => im(h)).join('')}</p></div>`,
  city: n => `<div class="bg city"></div><i class="talk" style="left:96px;top:236px">${im('sock')}?</i><header>${price('sock', '640')}<span class="crowd gap">${im('folk')}<b>29</b></span></header>
    <footer><span class="fridge">${im('fridge')}<b>1</b></span><div class="slot">${im('yarn')}<b>Строим!</b></div><div class="doors">${tile('sofa', 'Диван')}${tile('valenok', 'Поход')}${tile('horn', 'Игры')}</div></footer>`,
  divan: n => `<div class="bg room"></div><header><span class="x home">${NEXT}</span>${price('sock', '640').replace('num', 'num gap')}</header><div class="start"><div class="goal">${im('target')}<b>300 м</b></div></div>${sling(true)}<div class="two low">${tile('folk', 'Экипаж')}${tile('fork', 'Мастерская')}</div>`,
  fly: n => NEW.fly(n).replace('class="far"', 'class="far legs"').replace('btn go', 'btn go ready'),
  win: n => `<div class="party"></div><div class="mid"><h3>Рекорд!</h3><p class="huge legs"><b>412</b></p><p class="trio">${HEROES.map(h => im(h)).join('')}</p>${price('sock', '+86')}${btn('Ещё раз', 'go wide')}</div>`,
  house: n => `<div class="bg city dim"></div><section class="card">${x}<div class="art">${im('yarn')}</div><h3>Клубок-общежитие</h3><p class="joke">Третий виток, потом налево</p><div class="nums">${price('clock', '4 ч')}<span class="num">${SOFA}<b>+1</b></span></div>${btn(`Строим ${im('sock')}120`, 'go wide')}<div class="turn"><span class="back">${NEXT}</span><i class="on"></i><i></i><i></i><span>${NEXT}</span></div></section>`,
  pstart: n => `<div class="wallp hill" style="background-image:url(&quot;${url(ART.land)}&quot;)"></div><div class="mid"><h2 class="title legs"><span>Идём</span><br><span>домой</span></h2><p class="crowd12">${ART.party.slice(0, 10).map(m => `<img src="${url(m)}" alt="">`).join('')}</p>${btn('Пошли', 'go wide')}</div>`,
  ork: n => `<div class="stagebg"></div><div class="mid"><h2 class="title"><span>Оркестр</span></h2><h2 class="sub">носовых труб</h2><p class="blow">${HEROES.map(h => `<span>${im('horn')}${im(h)}</span>`).join('')}</p><p class="tune"><span>${NEXT}</span><b>Чих-марш</b><span>${NEXT}</span></p>${btn('Дунуть', 'go wide')}</div>`,
  trial: n => NEW.trial(n).replace('<b>Помочь?</b>', '<b>?</b>'),
  notes: n => `<div class="bg city dim"></div><section class="card list">${x}<h3>Подарок</h3><div class="gift">${im('sock')}<em>+20</em></div>${btn('Забрать', 'go wide')}
    ${[['yarn', 'Построй дом', '0/1'], ['valenok', 'Сходи в поход', '0/1'], ['sofa', 'Запусти диван', '1/3']].map(q => `<div class="note">${q[0] === 'sofa' ? SOFA : im(q[0])}<span><b>${q[1]}</b></span><em>${q[2]}</em></div>`).join('')}</section>`,
};

// ---- живые буквы вариантов 5-8: у каждой свой номер --i и место в слове --k от -1 до 1 ----
const LIVE = '.title span,.shout span,.far b,.goal b,.card h3,.field h3,.num b,.gift b,.huge b,.btn.go b,.btn.go,.slot b,.mid h3';
function split(phone) {
  if (phone.classList.contains('s9')) return blob(phone);
  for (const el of phone.querySelectorAll(LIVE)) { if (el.querySelector('.l') || [...el.children].some(c => c.tagName !== 'BR')) continue; let i = 0;
    el.innerHTML = el.textContent.split(/(?<=-)| /).map((w, q) => `<span class="w">${[...w].map((c, j) => `<span class="l l${(i + q) % 6}" data-c="${c}" style="--i:${i++};--k:${(w.length < 2 ? 0 : j / (w.length - 1) * 2 - 1).toFixed(2)}">${c}<i></i></span>`).join('')}</span>`).join(' '); }
}

// Вариант 9. Контур слова лежит отдельным слоем .bk под всеми буквами, поэтому соседняя буква не режет соседку. Глаз сидит в дырке О или 0, нет дырки: пара глаз выглядывает из-за буквы с широкой макушкой (не У, И, Е, 1: там глаза читаются как значок над буквой)
const BLOB = '.title span,.shout span,.far b,.huge b,.gift b,.mid h3';
function blob(phone) {
  for (const el of phone.querySelectorAll(BLOB)) { if (el.querySelector('.w')) continue; let i = 0;
    el.innerHTML = el.textContent.toUpperCase().split(' ').map(w => { const c = [...w], hole = c.some(q => 'О0'.includes(q)), mid = c.length < 2 ? -1 : c.indexOf([...'8ВДЛРАПБМЗ24'].find(q => c.includes(q))), L = c.map((q, j) => ({ q, i: i++, k: hole ? ('О0'.includes(q) ? 'o' : '') : j === mid ? 'e' : '' }));
      return `<span class="w"><span class="bk" aria-hidden="true">${L.map(q => `<span class="l" data-c="${q.q}" style="--i:${q.i}"></span>`).join('')}</span>${L.map(q => `<span class="l ${q.k}" data-c="${q.q}" style="--i:${q.i}">${q.q}${q.k ? '<i></i>' : ''}</span>`).join('')}</span>`; }).join(' '); }
}
const GLYPH = {};
function glyph(ch) { // где у буквы дырка, макушка и место для блика, в долях кегля
  if (GLYPH[ch]) return GLYPH[ch]; const c = document.createElement('canvas'), N = 160, F = 100; c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.font = `900 ${F}px "M PLUS Rounded 1c"`; const m = g.measureText(ch), base = 50 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2; g.fillText(ch, 20, base + 20);
  const d = g.getImageData(0, 0, N, N).data, on = (x, y) => d[(y * N + x) * 4 + 3] > 110, out = new Uint8Array(N * N), q = [0]; out[0] = 1;
  while (q.length) { const p = q.pop(), x = p % N, y = p / N | 0; for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (a >= 0 && b >= 0 && a < N && b < N && !out[b * N + a] && !on(a, b)) { out[b * N + a] = 1; q.push(b * N + a); } }
  let x0 = N, x1 = 0, y0 = N, y1 = 0, top = N; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (on(x, y)) top = Math.min(top, y); else if (!out[y * N + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  const Y = Math.min(N - 1, top + 13); let a = 0; while (a < N && !on(a, Y)) a++; let b = a; while (b < N && on(b, Y)) b++;
  const v = { base: base / F, hx: ((x0 + x1) / 2 - 20) / F, hy: ((y0 + y1) / 2 - 20) / F, top: (top - 20) / F, sx: (a + Math.min(b - a, 24) / 2 - 20) / F, sy: (Y - 20) / F };
  if (document.fonts.check(`900 20px "M PLUS Rounded 1c"`, ch)) GLYPH[ch] = v; return v;
}
const place = phone => phone.querySelectorAll('.w .l').forEach(l => { const v = glyph(l.dataset.c); for (const k in v) l.style.setProperty('--' + k, v[k].toFixed(3) + 'em'); });

// Длинное слово ужимается под своё место само. room: ширина места в долях телефона шириной 360
function squeeze(phone) {
  if (phone.classList.contains('s9')) place(phone);
  const W = phone.offsetWidth, one = (el, room, each) => { const w = [...el.querySelectorAll('.w')]; if (!w.length) return; el.style.fontSize = ''; const em = parseFloat(getComputedStyle(el).fontSize), l = w.map(x => x.offsetWidth), need = each ? Math.max(...l) : l.reduce((a, b) => a + b, 0) + em * .5 * (l.length - 1), have = W * room / 360 * (phone.classList.contains('s8') ? .91 : 1); if (need > have) el.style.fontSize = Math.floor(em * have / need * 10) / 10 + 'px'; };
  phone.querySelectorAll('.title>span,.shout>span').forEach(e => one(e, 326)); phone.querySelectorAll('.field h3,.mid h3').forEach(e => one(e, 326)); phone.querySelectorAll('.card:not(.list) h3').forEach(e => one(e, 268, true)); phone.querySelectorAll('.list h3').forEach(e => one(e, 190));
  phone.querySelectorAll('.slot b').forEach(e => one(e, 206)); phone.querySelectorAll('.mid .btn.go').forEach(e => one(e, 262)); phone.querySelectorAll('.card .btn.go').forEach(e => one(e, 222)); phone.querySelectorAll('.ctl .btn.go b').forEach(e => one(e, 112)); phone.querySelectorAll('.huge b').forEach(e => one(e, 300)); phone.querySelectorAll('.gift b').forEach(e => one(e, 176)); phone.querySelectorAll('.goal b').forEach(e => one(e, 196));
}
document.fonts.ready.then(() => document.querySelectorAll('.wild').forEach(squeeze)); document.fonts.addEventListener('loadingdone', () => document.querySelectorAll('.wild').forEach(squeeze));

// ---- страница: стена из десяти экранов одного варианта или один экран во всех вариантах. Нажатие открывает крупно ----
const ORDER = [9, 1, 2, 3, 4, 5, 6, 7, 8], parse = () => { const h = decodeURIComponent(location.hash.slice(1)); return SCREENS.some(s => s.id === h) ? { s: h } : { v: +h >= 1 && +h <= 9 ? +h : 9 }; };
let now = parse(), cards = [], open = 0;
const screenOf = (n, id) => `<div class="phone s${n} ${n < 3 ? 'old' : 'new'} ${n > 4 ? 'wild' : ''} ${n === 9 && LOUD.includes(id) ? 'loud' : ''} ${id}">${(n < 3 ? OLD : n === 9 ? NINE : NEW)[id](n)}</div>`, sName = id => SCREENS.find(s => s.id === id).name;
$('pick').innerHTML = ORDER.map(n => `<button type="button" data-v="${n}" aria-label="${n}. ${VARS[n - 1].name}" class="${n > 8 ? 'fresh' : ''}"><b>${n}</b><span>${VARS[n - 1].name}</span></button>`).join('');
$('screens').innerHTML = '<p>Или сравни один экран во всех вариантах:</p>' + SCREENS.map(s => `<button type="button" data-s="${s.id}">${s.name}</button>`).join('');
function ready(root) { root.querySelectorAll('.wild').forEach(p => { split(p); squeeze(p); }); FurText.all(root, true); root.querySelectorAll('.ghost').forEach(el => pose(el, POSE)); root.querySelectorAll('.sling:not(.ghost)').forEach(e => e.querySelector('.rope') && rideStill(e)); }
function draw() {
  const v = now.v && VARS[now.v - 1]; cards = now.v ? SCREENS.map(s => [now.v, s.id]) : ORDER.map(n => [n, now.s]);
  $('stage').innerHTML = (v ? `<header id="head"><b>${now.v}</b><div><h2>${v.name}${v.best ? '<em>советую</em>' : ''}</h2><p>${v.good}</p><p class="but">${v.bad}</p>${v.pal ? `<ul class="pal">${v.pal.map(q => `<li><i style="background:${q[0]}"></i><b>${q[1]}</b><span>${q[2]}</span></li>`).join('')}</ul>` : ''}</div></header>` : `<header id="head"><div><h2>${sName(now.s)}: все варианты</h2></div></header>`)
    + `<div id="wall">${cards.map(([n, id], i) => `<figure><button type="button" class="open" data-i="${i}" aria-label="Открыть крупно: вариант ${n}, ${sName(id)}"></button><div class="fit">${screenOf(n, id)}</div><figcaption>${now.v ? sName(id) + (now.v === 9 ? `<small>${LOUD.includes(id) ? 'громко' : 'тихо'}</small>` : '') : `<b>${n}</b>${VARS[n - 1].name}`}</figcaption></figure>`).join('')}</div>`;
  fit(); ready($('stage')); for (const b of document.querySelectorAll('#pick button,#screens button')) b.setAttribute('aria-pressed', now.v ? +b.dataset.v === now.v : b.dataset.s === now.s);
}
function fit() { const w = document.querySelector('.fit')?.clientWidth; if (w) document.querySelectorAll('#wall .phone').forEach(p => p.style.zoom = w / 360); const p = $('view').firstElementChild; if (p) p.style.zoom = Math.min(innerWidth / 360, (innerHeight - 64) / 740, 1.25); }
function go(to) { now = to; history.replaceState(null, '', '#' + (to.v || to.s)); draw(); scrollTo(0, 0); }
function show(i) { open = (i + cards.length) % cards.length; const [n, id] = cards[open]; $('view').innerHTML = screenOf(n, id); $('what').textContent = `${n}. ${sName(id)}`; if (!$('big').open) $('big').showModal(); fit(); ready($('view')); }
for (const id of ['pick', 'screens']) $(id).onclick = e => { const b = e.target.closest('button'); if (b) go(b.dataset.v ? { v: +b.dataset.v } : { s: b.dataset.s }); };
$('stage').onclick = e => { const b = e.target.closest('.open'); if (b) show(+b.dataset.i); };
$('bar').onclick = e => { const d = e.target.closest('button')?.dataset.go; if (d === '0') $('big').close(); else if (d) show(open + +d); };
$('big').onclick = e => { if (e.target === $('big')) $('big').close(); }; $('big').onclose = () => { $('view').innerHTML = ''; };
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if ($('big').open) { if (d) show(open + d); } else if (/^[1-9]$/.test(e.key)) go({ v: +e.key }); });
addEventListener('resize', fit); addEventListener('hashchange', () => { now = parse(); draw(); });
draw(); window.Letters = { pose, draw, show };
}
