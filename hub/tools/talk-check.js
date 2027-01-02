// Проверка в браузере, не тест: вставить в консоль страницы, где идёт сцена. Каждая реплика: влезло ли облачко, не закрыло ли кнопки и лицо говорящего.
globalThis.talkCheck = async (keys, wait = 30) => {
  const out = [], hit = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top, settle = async () => { for (let i = 0; i < 3; i++) { await new Promise(r => setTimeout(r, wait)); document.getAnimations().forEach(a => { try { a.finish(); } catch (e) {} }); } };
  for (const key of keys) for (const done of [false, true]) {
    Crash.line(key, done); await settle(); const b = document.querySelector('#crash .talk'), r = b.getBoundingClientRect(), p = b.querySelector('p').getBoundingClientRect(), q = s => document.querySelector('#crash ' + s).getBoundingClientRect(), bad = [], who = Crash.say?.who, h = Crash.heads[who];
    if (r.left < 2 || r.top < 2 || r.right > innerWidth - 2 || r.bottom > innerHeight - 2) bad.push('за краем ' + [r.left, r.top, innerWidth - r.right, innerHeight - r.bottom].map(Math.round)); if (hit(r, q('.next'))) bad.push('на кнопке дальше'); if (hit(r, q('[data-snd]'))) bad.push('на звуке'); if (b.scrollWidth > b.clientWidth + 1 || p.right > r.right) bad.push('текст шире облачка');
    if (!h) bad.push('нет говорящего'); else { if (h.x < 0 || h.x > innerWidth) bad.push('говорящий за кадром ' + Math.round(h.x)); if (h.side !== 'below' && r.bottom > h.y + 6) bad.push('закрыл голову на ' + Math.round(r.bottom - h.y)); } if (bad.length) out.push(key + (done ? '+' : '') + ': ' + bad.join(', '));
  }
  return innerWidth + 'x' + innerHeight + ' ' + (out.length ? out.join('\n') : 'всё хорошо');
};
