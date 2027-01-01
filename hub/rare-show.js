// Праздник редкой находки: всё замолкает, вещь медленно разматывается в лучах, а снизу выглядывают мохнатики и молча смотрят. Что это за вещь, знает только rare.js. Уже записано до показа, поэтому закрыть можно когда угодно.
// RareShow.play({ n, from (картинка, откуда), first, calm, folk (ключи тех, кто смотрит), to (куда улетает, элемент), done })
const RareShow = (() => {
  let el = null, fin = null;
  // Тот же мохнатик, только зрачки подняты к находке
  const gaze = k => svgURL(monSVG([...k].map(Number)).replace(/(<circle cx="[\d.]+" cy=")([\d.]+)(" r=")([\d.]+)(" fill="#24102e")/g, (_, a, y, b, r, c) => a + (y - r * .55) + b + r + c));
  function play({ n, from, first, calm, folk = [], to, done }) {
    stop(); const box = el = document.createElement('div'); box.id = 'found'; box.className = calm ? 'calm' : ''; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.tabIndex = -1;
    const say = first ? Rare.what : Rare.say[Math.floor(Math.random() * Rare.say.length)], crowd = folk.slice(0, 7).map((k, i) => `<img src="${gaze(k)}" alt="" style="--i:${i};--up:${[0, 26, 8, 34, 12, 24, 4][i]}%">`).join('');
    box.innerHTML = `<i class="rays"></i><div class="stand">${Rare.big}</div><div class="words"><b>${Rare.count(n)}</b><p>${say}</p></div>${from ? `<img class="from1" src="${from}" alt="">` : ''}<div class="crowd">${crowd}</div>`; box.setAttribute('aria-label', `Находка: ${Rare.count(n)}. ${say}`); document.body.append(box); box.focus({ preventScroll: true });
    const t0 = performance.now(); let on = true; fin = () => { if (!on) return; on = false; removeEventListener('keydown', key, true); box.remove(); el = null; fin = null; done?.(); };
    const close = () => { // вещь улетает к счётчику
      if (!on || performance.now() - t0 < 700 || box.classList.contains('bye')) return; box.classList.add('bye'); const a = box.querySelector('.stand').getBoundingClientRect(), b = to?.()?.getBoundingClientRect(); if (calm || !b?.width) return fin();
      box.querySelector('.stand').animate([{ transform: 'none' }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.12)` }], { duration: 620, easing: 'cubic-bezier(.5,-.1,.7,1)', fill: 'forwards' }).onfinish = () => fin?.();
    };
    const key = e => { e.stopImmediatePropagation(); e.preventDefault(); if (['Escape', 'Enter', 'Space', 'Tab'].includes(e.code)) close(); }; addEventListener('keydown', key, true); box.onclick = close;
  }
  const stop = () => { if (fin) fin(); };
  return { play, stop, get on() { return !!el; } };
})();
