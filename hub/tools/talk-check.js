// Проверка в браузере, не тест: вставить в консоль страницы, где идёт сцена. Каждая реплика: влезла ли панель, не длиннее ли трёх строк. talkCheck(Object.keys(...)) или список ключей
globalThis.talkCheck = async (keys, wait = 30) => {
  const out = [];
  for (const key of keys) for (const done of [false, true]) {
    Crash.line(key, done); await new Promise(r => setTimeout(r, wait)); const b = document.querySelector('#crash .chat'), bad = [], r = b.getBoundingClientRect(), p = b.querySelector('p'), lines = Math.round(p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight));
    if (r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) bad.push('за краем'); if (lines > 3) bad.push(`строк ${lines}`); if (p.scrollWidth > p.clientWidth + 1) bad.push('слово вылезло'); if (bad.length) out.push(`${key} ${done}: ${bad.join(', ')}`);
  }
  return innerWidth + 'x' + innerHeight + ' ' + (out.length ? out.join('\n') : 'всё хорошо');
};
