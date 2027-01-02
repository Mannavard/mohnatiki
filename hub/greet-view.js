// Как подойти к местному. Каждый сначала страшный, и к каждому есть свой подход: игрок пробует, а тот отвечает. Три картинки, верная одна, промах ничего не стоит и смешной.
// Способы и ответы в monster-config.js (ways), правило в monster.js (known, greet). Здесь только вид: окно под портретом. GreetView.html(id, img, name, hint), GreetView.react(root, id, k, img), GreetView.icon(way).
const GreetView = (() => {
  const soft = matchMedia('(prefers-reduced-motion:reduce)'), K = '#33253f', o = `stroke="${K}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`, W = (d, w = 11, c = '#fff') => `<path d="${d}" fill="none" stroke="${K}" stroke-width="${w + 9}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const P = {
    // крикнуть в рупор
    horn: `<path d="M22 50L72 24V82L22 62Z" fill="#ffb13d" ${o}/><path d="M72 20L82 24V82L72 86Z" fill="#e8472b" ${o}/><path d="M12 48H24V64H12ZM34 64L40 84H52L46 68" fill="#fff4dc" ${o}/><path d="M92 38L102 30M94 53H107M92 68L102 77" fill="none" ${o}/>`,
    // сачок
    net: `${W('M22 96L50 58', 7, '#c98f57')}<path d="M44 56L78 20Q100 44 96 78L82 74Q60 76 44 56Z" fill="#e6f6ff" ${o}/><path d="M56 48Q76 60 92 62M68 34Q80 50 84 74M62 62L74 30" fill="none" stroke="${K}" stroke-width="3"/><path d="M42 58L80 18" fill="none" stroke="#e8472b" stroke-width="7" stroke-linecap="round"/>`,
    // посветить лампой из салона
    lamp: `<path d="M12 90L30 62M56 100V70M100 90L82 62" stroke="#ffd23f" stroke-width="9" stroke-linecap="round"/><path d="M36 16H76L94 56H18Z" fill="#ff8a5a" ${o}/><path d="M30 46H82M50 18L44 54M64 18L70 54" stroke="#fff1d2" stroke-width="4"/><path d="M44 58H68L64 72H48Z" fill="#fff3a8" ${o}/>`,
    // закрыть дверь
    door: `<path d="M26 12H86V100H26Z" fill="#8a5a3a" ${o}/><path d="M36 22H76V50H36ZM36 60H76V90H36Z" fill="#b57a4d" ${o}/><path d="M78 52H90" stroke="#ffd23f" stroke-width="8" stroke-linecap="round"/>`,
    // накрыть ведром
    pail: `<path d="M30 28H82L96 84H16Z" fill="#8fd6ff" ${o}/><path d="M10 82H102V94H10Z" fill="#5fb0dc" ${o}/><path d="M36 28Q56 -2 76 28" fill="none" ${o}/><path d="M34 44L28 72" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
    // снять шляпу
    bow: `<path d="M22 98V74Q22 50 46 46L70 52" fill="none" stroke="${K}" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 98V74Q22 50 46 46L70 52" fill="none" stroke="#ff7fb0" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M58 82L70 64H92L100 84Z" fill="#4a4170" ${o}/><path d="M48 84H110" stroke="${K}" stroke-width="9" stroke-linecap="round"/><path d="M66 74H97" stroke="#ffb13d" stroke-width="7"/><path d="M74 20Q92 20 96 38M90 32L96 40L103 31" fill="none" ${o}/>`,
    // толкнуть
    push: `<path d="M8 46H40L56 30Q66 28 64 40L58 48H76Q86 50 80 60Q88 66 78 72Q82 82 68 82H44L34 78H8Z" fill="#ffd0a6" ${o}/><path d="M90 40L102 34M92 58H107M90 76L102 82" fill="none" ${o}/>`,
    // разбудить
    clock: `<path d="M24 92L34 80M88 92L78 80" ${o}/><path d="M22 34Q20 14 42 18ZM90 34Q92 14 70 18Z" fill="#ffd23f" ${o}/><path d="M56 22L80 32L90 56L80 80L56 90L32 80L22 56L32 32Z" fill="#e8472b" ${o}/><path d="M56 34L72 40L78 56L72 72L56 78L40 72L34 56L40 40Z" fill="#fffaf0" ${o}/><path d="M56 42V57L67 62" fill="none" ${o}/>`,
    // приложить ухо
    ear: `<path d="M34 64Q22 44 32 28Q46 8 68 18Q88 30 80 52Q76 64 66 70Q62 90 48 92Q34 92 34 78" fill="#ffc19a" ${o}/><path d="M46 46Q44 30 58 30Q70 34 64 48Q52 52 58 64" fill="none" ${o}/><path d="M92 34Q102 50 92 68M14 40Q6 54 14 70" fill="none" ${o}/>`,
    // смотреть в упор
    stare: `<path d="M6 56Q30 24 54 52Q30 82 6 56ZM58 52Q82 24 106 56Q82 82 58 52Z" fill="#fffdf0" ${o}/><path d="M28 46H40V62H28ZM74 46H86V62H74Z" fill="${K}" ${o}/><path d="M10 28L44 36M102 28L68 36" stroke="${K}" stroke-width="9" stroke-linecap="round"/>`,
    // отвернуться: мохнатик со спины
    turn: `<path d="M24 92L18 78L26 68L18 56L30 48L28 34L42 34L46 20L56 30L68 20L70 34L84 34L82 48L94 56L86 68L94 78L88 92L74 88L62 98L50 88L36 98Z" fill="#8fb2ff" ${o}/><path d="M42 34L36 12L54 28M70 34L76 12L58 28" fill="#6b8ff0" ${o}/><path d="M50 78Q58 64 66 78Q60 90 50 78Z" fill="#fff" ${o}/><path d="M98 34Q110 50 98 66M92 62L98 68L106 62" fill="none" ${o}/>`,
  };
  const icon = k => svgURL(`<svg ${XM} viewBox="0 0 112 112">${P[k]}</svg>`);
  const html = (id, img, name, hint) => `<h2 id="st">${name}</h2><div class="mobbox greet"><div class="mob1"><img class="him" src="${img}" alt=""><i class="with" aria-hidden="true"></i></div><p class="kin" role="status">${hint}</p><div class="ways" role="group" aria-label="Как подойти">${MONSTER.of(id).ways.map(([k, name1]) => `<button type="button" data-way="${k}" data-whom="${id}"><img src="${icon(k)}" alt=""><b>${name1}</b></button>`).join('')}</div></div>`;
  // Ответ местного. ok: подошло. Возвращает, через сколько секунд идти дальше
  const MOVE = { shake: [{ translate: '0' }, { translate: '-16px', rotate: '-5deg' }, { translate: '16px', rotate: '5deg' }, { translate: '-9px', rotate: '-3deg' }, { translate: '0' }], calm: [{ scale: '1' }, { scale: '.94 1.06', translate: '0 -14px' }, { scale: '1.05 .96' }, { scale: '1' }] };
  function react(root, id, k, img) {
    const [, , text, ok] = MONSTER.of(id).ways.find(w => w[0] === k), him = root.querySelector('.him'), p = root.querySelector('.kin'), b = root.querySelector(`[data-way="${k}"]`), w = root.querySelector('.with');
    p.textContent = text; root.classList.toggle('yes', !!ok); if (img) him.src = img; for (const q of root.querySelectorAll('[data-way]')) if (ok || q === b) q.disabled = true; w.innerHTML = `<img src="${icon(k)}" alt="">`;
    if (!soft.matches) { him.animate(MOVE[ok ? 'calm' : 'shake'], { duration: ok ? 900 : 480, easing: 'ease-in-out' }); w.animate([{ translate: '0 90px', scale: '.5', opacity: 0 }, { translate: '0 0', scale: '1.12', opacity: 1, offset: .35 }, { scale: '1' }], { duration: 520, easing: 'ease-out' }); } return ok ? 1900 : 0;
  }
  return { html, react, icon };
})();
