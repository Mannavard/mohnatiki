// Для проверки глазами: вставь в консоль во время вступления, и оно сыграет себя само. AUTO.to('isle') остановит на сцене, AUTO.stop = true в любой миг. Игра этот файл не подключает.
window.AUTO = { stop: false, until: null, log: [], to(f) { this.until = typeof f === 'string' ? n => n.scene === f : f; this.stop = false; return this; } };
AUTO.timer = setInterval(() => {
  const n = Start.now; if (!n) return; if (AUTO.until?.(n)) { AUTO.stop = true; AUTO.until = null; } if (AUTO.stop) return; const el = n.el, act = el.querySelector('.act'), ice = el.querySelector('.ice'), W = n.world;
  if (n.chat.on) { const r = n.chat.row; if (n.chat.typing) n.chat.tap(); else { AUTO.log.push(r.who + ': ' + r.text); r.pick ? el.querySelector('.chat nav button').click() : n.chat.tap(); } return; }
  if (!act.hidden) return act.click(); if (n.scene === 'entry') { n.fly.touched = true; n.fly.want = n.fly.aim; return; }
  if (!ice.hidden) { const c = ice.querySelector('canvas'); return c.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })); } const k = Object.keys(W.hit)[0]; if (k && W.hot) W.hit[k][3]();
}, 120);
