/**
 * CodeBattle — точка входа сервера.
 *   HTTP  : статика из /public + REST API
 *   WS    : /ws — игровые события и live-лидерборд
 *
 * Запуск: node server/server.js   (или npm start)
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { attachWebSocket } = require('./ws');
const { onConnection, rooms } = require('./game');
const { PRESETS, TOPICS } = require('./tasks');
const judge = require('./judge');
const store = require('./store');
const auth = require('./auth');
const os = require('os');

auth.seed(); // демо-аккаунты: admin / teacher / student / student2

const PORT = Number(process.env.PORT || 3000);
const PUBLIC = path.join(__dirname, '..', 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.ico': 'image/x-icon', '.json': 'application/json; charset=utf-8',
};

function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  // ---------- REST API
  if (url.pathname === '/api/health') return json(res, 200, { ok: true, rooms: rooms.size });
  if (url.pathname === '/api/presets') {
    return json(res, 200, Object.entries(PRESETS).map(([key, p]) => ({ key, ...p })));
  }
  if (url.pathname === '/api/languages') return json(res, 200, judge.languages());
  if (url.pathname === '/api/topics') return json(res, 200, TOPICS);
  if (url.pathname === '/api/leaderboard') {
    return json(res, 200, store.globalTop(Number(url.searchParams.get('limit')) || 10,
      { preset: url.searchParams.get('preset'), lang: url.searchParams.get('lang') }));
  }
  if (url.pathname === '/api/duels') return json(res, 200, store.duelTop(10, url.searchParams.get('lang')));
  if (url.pathname.startsWith('/api/')) return json(res, 404, { error: 'not found' });

  // ---------- статика
  let file = path.normalize(path.join(PUBLIC, decodeURIComponent(url.pathname)));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (!err && st.isDirectory()) file = path.join(file, 'index.html');
    else if (err) file = path.join(PUBLIC, 'index.html'); // SPA fallback (ссылки вида /join/ABCDE)
    fs.readFile(file, (e, data) => {
      if (e) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  });
});

attachWebSocket(server, '/ws', onConnection);

server.listen(PORT, () => {
  console.log(`\n  ⚡ CodeBattle запущен: http://localhost:${PORT}`);
  // адреса для второго компьютера / телефона в той же сети
  const lan = Object.values(os.networkInterfaces()).flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => `http://${i.address}:${PORT}`);
  if (lan.length) console.log(`     С другого компьютера в этой же сети: ${lan.join('  или  ')}`);
  console.log('');
  for (const l of judge.languages()) {
    console.log(`     ${l.available ? '✓' : '✗'} ${l.name.padEnd(7)} ${l.available ? l.version : '— ' + l.hint}`);
  }
  console.log('');
});
