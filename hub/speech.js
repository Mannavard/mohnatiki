// Посредник между проигрывателем сцен (crash.js) и общей панелью разговоров (chat.js). Ведёт его сам проигрыватель: open, step(dt), hurry, shut.
// Слова [было|стало] подменяются на глазах: слово вздрагивает и становится другим. *Слово* просто выделено. Разбор и время в say.js.
const Speech = (() => {
  const E = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; };
  return function (root, { calm = false, guest } = {}) {
    const P = Chat.panel(root); let now = null, T, t = 0; const S = { open, step, hurry, shut, el: P.el, get row() { return now?.row || null; }, get age() { return now?.age || 0; }, get turned() { return !!now && now.n >= T.swap.length; }, get wild() { return now?.wild || 0; }, get share() { return now && T.swap.length ? now.n / T.swap.length : 0; } };
    const length = () => Say.before(now.row.text).length, typed = () => now.all || calm || now.age * 1000 / Chat.TYPE >= length();
    const face = () => ({ ...now.row, key: guest /* ключ разбуженного, а не имя реплики */, human: now.wild < .5, name: now.names[now.wild < .5 ? 0 : 1] || undefined });
    // Строка в разметку. n: сколько знаков уже видно, остальные держат место
    function fill(n) { const out = []; let i = 0, at = 0; for (const q of Say.parse(now.row.text)) { const swap = q.t === 'swap', s = swap && at < now.n ? q.b : q.a, seen = Math.max(0, Math.min(s.length, n - i)); i += s.length; const e = E('span', swap ? 'slot' : q.t === 'fur' || swap && at < now.n ? 'new' : ''); if (swap && at < now.n) e.classList.add('new'); e.append(s.slice(0, seen)); if (seen < s.length) e.append(E('span', 'veil', s.slice(seen))); if (swap) at++; out.push(e); } P.p.replaceChildren(...out); }
    function open(row, { wild = [0, 0], name = ['', ''] } = {}) {
      now = { row, age: 0, n: 0, from: wild[0], to: wild[1], wild: wild[0], names: name, seen: -1 }; T = Say.beats(row.text); const f = face(); P.nav.replaceChildren(); P.name(f); P.kind(f, calm ? '' : 'typing'); P.el.hidden = false; fill(calm ? 1e9 : 0);
      P.sr.textContent = `${P.h2.textContent}: ${Say.before(row.text)}${T.swap.length ? ` … ${Say.after(row.text)}` : ''}`;
    }
    function swap() {
      now.n++; const last = now.n >= T.swap.length; now.goal = now.from + (now.to - now.from) * now.n / T.swap.length; now.all = true; fill(1e9); const e = P.p.querySelectorAll('.slot')[now.n - 1]; if (e && !calm) { e.style.display = 'inline-block'; e.animate([{ transform: 'rotate(-5deg)' }, { transform: 'rotate(5deg)' }, { transform: 'scale(1.15,.1)', offset: .4 }, { transform: 'scale(.94,1.35)', offset: .65 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); } S.onswap?.(now.n, last);
    }
    function step(dt) { if (!now) return; t += dt; now.age += dt; if (now.n < T.swap.length && now.age >= T.swap[now.n]) swap(); if (now.goal !== undefined) { const was = now.wild < .5; now.wild = calm ? now.goal : now.wild + (now.goal - now.wild) * Math.min(1, dt * 12); if (was !== now.wild < .5) P.name(face()); }
      const done = typed(), n = done ? 1e9 : Math.floor(now.age * 1000 / Chat.TYPE); if (n !== now.seen) { now.seen = n; fill(n); P.el.classList.toggle('typing', !done || now.n < T.swap.length); } const f = face(); if (!f.bare) Chat.face(P.port, f, { t, talk: !done && Math.sin(t * 16) > 0, calm }); }
    // Нажал раньше времени: сначала допечатать, потом показать подмену, главную шутку не пропускаем
    function hurry() { if (!now) return false; if (!typed()) { now.all = true; if (T.swap[now.n] > now.age) now.age = Math.max(now.age, T.swap[now.n] - .5); return true; } if (now.n >= T.swap.length) return false; const d = T.swap[now.n] - now.age; if (d > 0) now.age += d; return true; }
    function shut() { now = null; P.el.hidden = true; }
    return S;
  };
})();
