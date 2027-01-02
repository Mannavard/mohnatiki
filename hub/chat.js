// Разговоры всей игры: одна панель внизу, крупное лицо, одна мысль. Тап допечатывает, второй тап ведёт дальше.
// Chat(root, { calm, human }): панель. say({ who, text, face, pick }) ждёт игрока и отвечает номером выбора. brief([...]) говорит сама и уходит от любого касания, игру не держит.
// who: герой (kisel, valenok, glaz), ключ жителя ('2011'), beast, новые местные (moth, draft, hill), slick, cloud, 'house:boot'. Лица рисует Chat.face, размер кадра 440 на 440.
// Сцены из crash.js говорят через ту же панель, их посредник speech.js.
const Chat = (() => {
  const INK = '#33253f', TYPE = 26, NAME = {
    kisel: ['Аркадий Львович', 'Кисель', '#c2255f'], valenok: ['Валентин Павлович', 'Валенок', '#1668ad'], glaz: ['Глафира Андреевна', 'Глазунья', '#a85400'], guest: ['Пассажир', 'Новенький', '#7a5200'],
    beast: ['', 'Ужасий', '#0f766a'], moth: ['', 'Великая Моль', '#7a4a9c'], draft: ['', 'Сквозняк', '#2c6d8f'], hill: ['', 'Голодный Холм', '#4b6f1e'], slick: ['', 'Гладкие', '#8a4b2c'], darner: ['', 'Штопальщик', '#8a3d1e'], paper: ['', 'Бумажный капитан', '#2c4a86'], tin: ['', 'Заводная команда', '#1f6672'], cloud: ['', 'Туман', '#56608f'],
  }, pics = {};
  const pic = (key, src) => pics[key] ||= Object.assign(new Image(), { src: src() }), isKey = w => /^\d{4}$/.test(w), E = (t, c) => { const e = document.createElement(t); if (c) e.className = c; return e; };
  const color = who => NAME[who]?.[2] || (isKey(who) ? ['#c2255f', '#1668ad', '#a85400'][+who[0]] || '#7a5200' : '#7a5200');
  function title(row) { const n = NAME[row.who]; return row.name ?? (n ? n[+!row.human] || n[1] : who2(row.who)); }
  const who2 = who => who.startsWith('house:') ? TOWN.build(who.slice(6)).name : isKey(who) && typeof Talk !== 'undefined' ? 'Сосед' : '';
  // Лицо по пояс. t: время, talk: рот открыт, red: тревога
  function face(p, row, { t = 0, talk = false, calm = false, red = 0 } = {}) {
    const { who } = row, side = who === 'valenok', bob = talk ? 5 : 0; p.setTransform(1, 0, 0, 1, 0, 0); p.clearRect(0, 0, 440, 440); p.lineJoin = p.lineCap = 'round'; const shot = i => { if (!i.complete || !i.naturalWidth) return; const k = Math.min(400 / i.naturalWidth, 410 / i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k; p.drawImage(i, 220 - w / 2, 440 - h + bob, w, h); };
    const hero = World.HEROES.find(h => h.id === who); if (hero && row.human) return People.lit(p, who, 0, 4 + (calm ? 0 : Math.sin(t * 1.6) * 2), 440, { mood: row.face, talk, blink: t % 3.7 < .12, red: red * (.7 + .3 * Math.sin(t * 4)), flip: side });
    if (hero) return CrashArt.mon(p, hero, { x: 220, y: 432, k: 4, sq: talk ? 1.025 : 1, look: [side ? -.35 : .35, .1], open: t % 3.6 < .12 ? .1 : 1 });
    if (who === 'guest' || isKey(who)) { const k = who === 'guest' ? row.key || '2011' : who; return shot(pic(k, () => monURL(World.toMon(k)))); }
    if (who === 'beast') { p.save(); p.translate(220, 440 + bob); p.scale(.86, .86); BeastArt.draw(p, { f: BeastArt.MOOD[row.mood || 'smile'], t, look: [0, .2], still: calm, sq: 1 }); return p.restore(); }
    if (typeof SeamArt !== 'undefined' && SeamArt.WHO[who]) return SeamArt.face(p, who, { t, talk, calm, up: row.up });
    if (MobArt.ALL[who]) { const [w, h, foot] = MobArt.BOX[who], k = Math.min(430 / w, 420 / h); p.save(); p.translate(220, 436 - (h - foot) * k + bob); p.scale(k, k); MobArt.draw(p, who, { st: row.mood || 'kind', t, look: [0, .2], still: calm }); return p.restore(); }
    if (who === 'cloud') { p.fillStyle = '#eef3ff'; p.strokeStyle = INK; p.lineWidth = 9; p.beginPath(); for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2, b = a + Math.PI / 12, q = [220 + Math.cos(a) * 165, 285 + Math.sin(a) * 112], c = [220 + Math.cos(b) * 212, 285 + Math.sin(b) * 158 + bob]; i ? p.quadraticCurveTo(...last, ...q) : p.moveTo(...q); var last = c; } p.fill(); p.stroke(); for (const s of [-1, 1]) { p.fillStyle = '#fff'; p.beginPath(); p.arc(220 + s * 54, 268, 40, 0, 7); p.fill(); p.stroke(); p.fillStyle = INK; p.beginPath(); p.arc(220 + s * 54 + Math.sin(t) * 9, 274, 17, 0, 7); p.fill(); } return; }
    if (who.startsWith('house:')) return shot(pic(who, () => svgURL(HOUSE[who.slice(6)])));
  }
  // Сама панель, без правил: её же водит speech.js
  function panel(root) {
    const el = E('section', 'chat'), cv = E('canvas', 'face'), box = E('div', 'box'), h2 = E('h2'), p = E('p'), nav = E('nav'), sr = E('div', 'sr'); cv.width = cv.height = 440; cv.setAttribute('aria-hidden', 'true'); sr.setAttribute('role', 'status'); p.setAttribute('aria-hidden', 'true'); el.hidden = true;
    box.append(h2, p); box.insertAdjacentHTML('beforeend', '<svg class="more" viewBox="0 0 20 12" aria-hidden="true"><path d="M2 2h16l-8 9z"/></svg>'); el.append(cv, box, nav, sr); root.append(el); return { el, h2, p, nav, sr, port: cv.getContext('2d'), name(row) { h2.textContent = title(row); el.style.setProperty('--who', color(row.who)); }, kind(row, more = '') { el.className = `chat ${row.who === 'valenok' ? 'right ' : ''}${row.bare ? 'bare ' : ''}${more}`; } };
  }
  function Talk(root, { calm = () => false, ms = TYPE } = {}) {
    const P = panel(root); let now = null, raf = 0, timer = 0, auto = 0; const C = { get on() { return !!now; }, get row() { return now?.row || null; }, get typing() { return !!now?.typing; }, get brief1() { return !!now?.free; }, red: 0, t: 0, el: P.el, say, brief, tap, shut };
    // Буквы проступают, но место под весь текст занято сразу: панель не прыгает
    const show = n => { const s = now.row.text; P.p.replaceChildren(s.slice(0, n)); if (n < s.length) { const v = E('span', 'veil'); v.textContent = s.slice(n); P.p.append(v); } };
    function full() { if (!now?.typing) return; clearInterval(timer); show(now.row.text.length); now.typing = false; P.el.classList.remove('typing'); if (now.row.pick) { P.el.classList.add('pick'); now.row.pick.forEach((x, i) => { const b = E('button'); b.type = 'button'; b.textContent = x; b.onclick = e => { e.stopPropagation(); end(i); }; P.nav.append(b); }); P.nav.firstChild.focus({ preventScroll: true }); } if (now.free) { clearTimeout(auto); auto = setTimeout(() => end(0), 1500 + now.row.text.length * 55); } }
    function end(v) { const ok = now?.ok; if (!ok) return; clearInterval(timer); clearTimeout(auto); cancelAnimationFrame(raf); now = null; P.el.hidden = true; ok(v); }
    function tap() { if (!now) return false; now.typing ? full() : now.row.pick || end(0); return true; }
    function shut() { if (!now) return; clearInterval(timer); clearTimeout(auto); cancelAnimationFrame(raf); const ok = now.free && now.ok; now = null; P.el.hidden = true; if (ok) ok(-1); }
    function open(row, free) { return new Promise(ok => {
      shut(); CrashArt.load(); /* лица героев: без этого после обычного входа панель говорила без лица */ now = { row, free, typing: true, ok }; P.nav.replaceChildren(); P.name(row); P.kind(row, free ? 'typing' : 'typing hold'); P.el.hidden = false; show(0); P.sr.textContent = `${title(row)}: ${row.text}`; let n = 0; if (calm()) full(); else timer = setInterval(() => { if (++n >= row.text.length) full(); else show(n); }, ms);
      const t0 = performance.now() - C.t * 1000; (function frame() { if (!now) return; C.t = (performance.now() - t0) / 1000; if (!row.bare) face(P.port, row, { t: C.t, talk: now.typing && Math.sin(C.t * 16) > 0, calm: calm(), red: C.red }); raf = requestAnimationFrame(frame); })();
    }); }
    function say(row) { return open(row, false); }
    async function brief(rows) { for (const r of [rows].flat()) if (await open(r, true) < 0) return; }
    P.el.addEventListener('click', e => { e.stopPropagation(); tap(); });
    return C;
  }
  return Object.assign(Talk, { face, panel, title, color, NAME, TYPE });
})();
