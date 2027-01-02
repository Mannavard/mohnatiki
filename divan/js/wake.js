// Долетели: камера крупно, иней, человек просыпается уже мохнатым. Правил тут нет: кто спасён, уже записано в мир, это только показ.
// Wake.run(root, { keys, who, n, calm, sound(вид), hero }): обещание. who: кого искали по журналу (WHO). keys: ключи разбуженных, n: который это огонёк по счёту (первый подробнее). Wake.off() убирает сразу.
const Wake = (() => {
  // Разговор у открытой камеры: две короткие реплики. Рядовые после криосна несут чушь, герои ещё в своём уме. a говорит новенький, b кто-то из героев. Первый раз отдельно, дальше по кругу
  const FIRST = [['a', 'Алло. Я дома, меня нет.'], ['glaz', 'Дышит. Говорит. Уже хорошо.'], ['a', 'Уши звонят. Возьмите трубку.'], ['kisel', 'Отогреется. Сажайте на диван.']];
  const TALK = [
    [['a', 'Кто выключил мой четверг?'], ['valenok', 'Криосон. Садись, включим.']], [['a', 'Я был лысый. Верните лысину!'], ['kisel', 'Заросла. Тут со всеми так.']], [['a', 'Мне нельзя вставать. Я шкаф.'], ['glaz', 'Шкаф, садитесь на диван.']],
    [['a', 'Тише! Мои колени ещё спят.'], ['kisel', 'Понесём на цыпочках.']], [['a', 'Это диван? Он мне писал.'], ['valenok', 'Вот и познакомились.']], [['a', 'Нас было семь. Я все семь.'], ['glaz', 'Записываю: один.']],
    [['a', 'У меня лапы. Чьи? Спасибо.'], ['kisel', 'Носи на здоровье.']], [['a', 'Не стучите, я лёд.'], ['valenok', 'Уже не лёд. Я пяткой проверил.']] ];
  const PAIR = [[['a', 'Мы одно лицо. Носим по очереди.'], ['kisel', 'Лиц хватит обоим.']], [['b', 'Это ты рядом храпел?'], ['a', 'Нет, это мой храп. Он сам.']]];
  // Кого искали по записке из бортового журнала, hub/log.js: чудят, как все рядовые, но улика в словах настоящая. [имя, разговор, крик]
  const WHO = {
    radist: ['Радист', [['a', 'Приём! Мимо меня прошли шаги. Без ботинок.'], ['glaz', 'Чьи шаги?'], ['a', 'Босые. К двигателю. Я им помахал ухом.'], ['valenok', 'Дома всё запишем. Садись.']], 'ПРОСНУЛСЯ!'],
    duty: ['Дежурная', [['a', 'Он жив? Тот, большой?'], ['kisel', 'Кто он? Вы его видели?'], ['a', 'Держал стену и плакал. Стена тоже.'], ['glaz', 'Расскажете дома. Летим.']], 'ПРОСНУЛАСЬ!'],
  };
  let S = null;
  function off() { if (!S) return; S.dead = true; cancelAnimationFrame(S.raf); Frost.shut(); S.chat.shut(); S.el.remove(); S = null; }
  const lines = (n, k) => n <= 1 ? FIRST : k.length > 1 ? PAIR[n % PAIR.length] : TALK[(n - 2) % TALK.length];
  async function run(root, { keys, who: role, n = 1, calm = false, sound = () => 0 }) {
    off(); const el = document.createElement('section'); el.className = 'wake'; el.innerHTML = '<canvas aria-hidden="true"></canvas><b class="cry" role="status"></b>'; root.append(el); const me = S = { el, dead: false, raf: 0, chat: Chat(el, { calm: () => calm }) }, cv = el.querySelector('canvas'), g = cv.getContext('2d'), box = Hatch.state(keys), { ids, pics } = box;
    const wait = ms => new Promise(r => setTimeout(r, ms)), cry = t => { const c = el.querySelector('.cry'); c.textContent = t; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }; let t = 0, last = performance.now(), show = false;
    (function frame(now) { if (me.dead) return; me.raf = requestAnimationFrame(frame); const dt = Math.min(.05, Math.max(0, ((now || last) - last) / 1000)); last = now || last; t += dt; const d = Math.min(2, devicePixelRatio || 1), w = el.clientWidth, h = el.clientHeight; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); if (!show) return; box.hop = Math.max(0, box.hop - dt * 1.5); Hatch.draw(g, w, h, t, box);
    })(last);
    await Promise.all(pics.map(p => p.decode().catch(() => 0))); if (me.dead) return; el.classList.add('cold'); await Frost.open(el, { id: ids[0], calm, seed: n, need: n <= 1 ? 34 : 24, text: n <= 1 ? 'Сотри иней' : 'Разбуди', onRub: () => sound('rub'), onDone: () => sound('warm') }); if (me.dead) return; el.classList.remove('cold'); show = true; await Hatch.steps(box, { wait, sound, calm, dead: () => me.dead }); if (me.dead) return; cry(WHO[role]?.[2] || (keys.length > 1 ? 'ДВОЕ!' : n <= 1 ? 'ЖИВОЙ!' : 'ПРОСНУЛСЯ!')); await wait(1000);
    for (const [who, text] of WHO[role]?.[1] || lines(n, keys)) { if (me.dead) return; await me.chat.say({ who: who === 'a' ? keys[0] : who === 'b' ? keys[1] : who, text, ...(who === 'a' || who === 'b' ? { name: WHO[role]?.[0] || 'Новенький', bare: true } : {}) }); } if (S === me) off();
  }
  return { run, off, lines, TALK, FIRST, PAIR, WHO, get on() { return !!S; }, get chat() { return S?.chat; } };
})();
if (typeof module !== 'undefined') module.exports = Wake;
