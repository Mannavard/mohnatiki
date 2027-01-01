// Локальный сервер прототипа: node serve.js, потом http://localhost:5177/. Наружу отдаём только папки игры.
const http = require('http'), fs = require('fs'), p = require('path'), PORT = process.env.PORT || 5177;
const OPEN = ['index.html', 'hub', 'world', 'divan', 'pohod', 'style', 'games', 'zip-src'], T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };
http.createServer((q, s) => {
  const end = (code, head = {}, body = '') => { s.writeHead(code, { 'cache-control': 'no-store', ...head }); s.end(body); };
  let url; try { url = decodeURIComponent(q.url.split('?')[0]); } catch (e) { return end(400); }
  let f = p.join(__dirname, url); const rel = p.relative(__dirname, f);
  if (rel && !OPEN.includes(rel.split(p.sep)[0])) return end(404);
  try {
    if (fs.statSync(f).isDirectory()) { if (!url.endsWith('/')) return end(302, { location: encodeURI(url) + '/' }); f = p.join(f, 'index.html'); }
    end(200, { 'content-type': T[p.extname(f)] || 'text/plain; charset=utf-8' }, fs.readFileSync(f));
  } catch (e) { end(404); }
}).listen(PORT, '127.0.0.1');
