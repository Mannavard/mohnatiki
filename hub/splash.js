// Заставка: название живыми буквами и три героя, пока под ними готовится город. Один раз за запуск.
// Подключается первой, до остальных скриптов, и сама себя закрывает, даже если дальше всё сломалось: запереть игрока она не может.
const Splash = (() => {
  const KEY = 'mohnatiki-splash', HOLD = 1350, LOOK = 450, CALM = 1100, CAP = 6000, KICK = 150, FLY = 750; // мс: до пинка, сколько смотреть на город, спокойный вариант, дольше не ждём, замах, полёт букв
  const el = document.getElementById('splash'), root = document.documentElement, soft = matchMedia('(prefers-reduced-motion:reduce)');
  const S = { on: false, story: false, after: null, show, city, close }; let shown = 0, asked = false, seen = false, timer = 0;

  // Новый запуск или возврат. Память вкладки есть: верим ей. Нет: смотрим, откуда пришли
  function fresh() {
    let was = null, memory = true; try { was = sessionStorage.getItem(KEY); sessionStorage.setItem(KEY, '1'); } catch (e) { memory = false; }
    if (was || location.hash.length > 1 || document.referrer.startsWith(new URL('.', location.href).href)) return false;
    return memory || (performance.getEntriesByType('navigation')[0]?.type ?? 'navigate') === 'navigate';
  }
  // Пока вкладка скрыта, ничего не заканчиваем: праздники в городе ждут, когда на них посмотрят
  const later = (f, ms) => { clearTimeout(timer); timer = setTimeout(() => { if (!document.hidden) f(); }, ms); };

  // Картинка готова: рисуем. Открыли в фоновой вкладке: начнём, когда на неё перейдут
  function show() {
    asked = true; if (!S.on || S.story || shown || document.hidden) return; shown = performance.now();
    try {
      el.querySelector('.trio').innerHTML = World.HEROES.map(h => `<img src="${monURL(h.m)}" alt="">`).join(''); FurText.mount(el.querySelector('[data-fur]'), true);
      if (!soft.matches) { const pop = 'cubic-bezier(.3,1.6,.5,1)'; letters().forEach((c, i) => c.animate({ scale: ['0', '1'] }, { duration: 300, delay: i * 60, easing: pop, fill: 'backwards' })); trio().forEach((h, i) => h.animate({ translate: ['0 70vh', '0 0'] }, { duration: 380, delay: 120 + i * 80, easing: pop, fill: 'backwards' })); }
    } catch (e) { console.error(e); return close(); }
    plan();
  }
  // Буква и её контур лежат в разных слоях, двигаем их вместе
  const letters = () => [...el.querySelectorAll('.w')].flatMap(w => { const back = w.querySelectorAll('.bk>.l'); return [...w.querySelectorAll(':scope>.l')].map((l, i) => ({ animate: (...a) => { l.animate(...a); back[i]?.animate(...a); }, getBoundingClientRect: () => l.getBoundingClientRect() })); });
  const trio = () => [...el.querySelectorAll('.trio img')];
  function city() { if (!S.on) return; seen = true; el.classList.add('see'); plan(); } // город под заставкой уже живой
  function plan() { if (!shown) return; const was = performance.now() - shown, calm = soft.matches; later(calm ? close : kick, seen ? Math.max((calm ? CALM : HOLD) - was, calm ? 0 : LOOK) : CAP - was); }

  // Валенок пинает название снизу, буквы разлетаются. Одна «О» не сразу понимает, что падает
  function kick() {
    later(close, KICK + FLY); el.classList.add('bye');
    try {
      const abc = letters(), men = trio(), W = innerWidth, H = innerHeight, foot = men[1].getBoundingClientRect(), slow = [...'ГОРОД'].lastIndexOf('О');
      const up = foot.top - el.querySelector('.fur-art').getBoundingClientRect().bottom + foot.height * .5;
      men[1].animate([{ translate: '0 0', scale: '1' }, { translate: '0 8px', scale: '1.15 .8', offset: .08 }, { translate: `0 ${-up}px`, scale: '.9 1.15', rotate: '-24deg', offset: .24 }, { translate: `0 ${H}px`, scale: '1', rotate: '-50deg' }], { duration: KICK + FLY - 60, easing: 'linear', fill: 'both' });
      for (const i of [0, 2]) men[i].animate([{ translate: '0 0' }, { translate: `0 -${foot.height * .35}px`, offset: .35, easing: 'ease-in' }, { translate: `${i - 1}00% ${H * .6}px` }], { duration: 480, delay: KICK + 120 + i * 40, easing: 'ease-out', fill: 'both' });
      el.querySelector('.sub').animate({ translate: ['0 0', `0 ${H}px`], rotate: ['0deg', '9deg'] }, { duration: 520, delay: KICK, easing: 'ease-in', fill: 'both' });
      abc.forEach((c, i) => {
        const r = c.getBoundingClientRect(), side = (r.left + r.width / 2 - W / 2) / W * 2;
        if (i === slow) return c.animate([{ translate: '0 0', rotate: '0deg' }, { translate: '0 -14px', rotate: '-14deg', offset: .2 }, { translate: '0 -14px', rotate: '14deg', offset: .35 }, { translate: '0 -14px', rotate: '0deg', offset: .48, easing: 'ease-in' }, { translate: `0 ${H - r.top + 20}px`, rotate: '35deg' }], { duration: FLY - 30, delay: KICK, fill: 'both' });
        c.animate({ translate: ['0 0', `${side * W * .45}px ${-r.bottom - 40}px`], rotate: ['0deg', `${(side < 0 ? -1 : 1) * (240 + i % 4 * 110)}deg`] }, { duration: 430, delay: KICK + Math.abs(side) * 110, easing: 'cubic-bezier(.2,.5,.6,1)', fill: 'both' });
      });
    } catch (e) { console.error(e); close(); }
  }
  function close() { if (!S.on) return; S.on = false; clearTimeout(timer); removeEventListener('keydown', key, true); root.classList.remove('intro'); el.remove(); S.after?.(); }
  // Любая клавиша, кроме служебных и сочетаний браузера. До кнопок под заставкой нажатие не доходит
  function key(e) { if (e.ctrlKey || e.metaKey || e.altKey || /^(F\d+|Shift|Control|Alt|Meta|AltGraph|CapsLock)$/.test(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) close(); }

  // Вступление ещё не видели: вместо заставки тёмное небо, с которого начинается сцена. Название покажет она сама, в последнем кадре
  const first = () => { let text = null, store = true; try { text = localStorage.getItem('mohnatiki-world'); } catch (e) { store = false; } return Intro.opening({ text, store, fresh: fresh(), game: location.hash.length > 1 }); };
  const open = first(); if (open) {
    S.on = true; if (S.story = open === 'story') el.className = 'night'; root.classList.add('intro'); el.hidden = false; later(close, CAP + 2000);
    el.addEventListener('click', close); addEventListener('keydown', key, true); // click, а не pointerdown: иначе палец попал бы в кнопку под заставкой
    document.addEventListener('visibilitychange', () => { if (!S.on || document.hidden) return; if (shown) setTimeout(close); else if (asked) show(); else later(close, CAP); }); // вернулись на вкладку: заставку уже не доигрываем
  } else el.remove();
  return S;
})();
