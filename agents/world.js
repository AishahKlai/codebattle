/**
 * «Мир» симуляции: шина событий + живая трансляция на карту.
 *
 * Каждое событие: { t (логические минуты от начала эксперимента), type, ... }.
 * Типы: init, day, move, say, progress, help, teacher_visit, duel_start, duel_end,
 *       battle_start, battle_end, report, leave, done.
 *
 * Карта (viewer/world.html) получает события двумя способами:
 *   • вживую — по Server-Sent Events с http://localhost:<port>/  (флаг --live);
 *   • записью — файл results/<run>/world.html со встроенными событиями (открывается без сервера).
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const VIEWER = path.join(__dirname, 'viewer', 'world.html');
const THREE_SRC = path.join(__dirname, 'viewer', 'three.module.min.js');
const W3D_SRC = path.join(__dirname, 'viewer', 'world3d.js');

/**
 * Three.js как обычный (не модульный) скрипт: export{a as B,...} → window.THREE={B:a,...}.
 * Так 3D открывается двойным кликом из файла в любом браузере и в окнах предпросмотра,
 * где запрещены модули из blob:.
 */
function threeClassic() {
  const src = fs.readFileSync(THREE_SRC, 'utf8');
  const i = src.lastIndexOf('export{');
  const j = src.indexOf('};', i);
  const pairs = src.slice(i + 7, j).split(',').map((x) => x.trim().split(/\s+as\s+/));
  const obj = pairs.map(([local, name]) => `${name || local}:${local}`).join(',');
  return `(function(){${src.slice(0, i)}\nwindow.THREE=Object.freeze({${obj}});})();`;
}

/** Карта + встроенные Three.js и 3D-вид: один самодостаточный HTML без интернета. */
function viewerHtml() {
  const safe = (code) => code.replace(/<\/script/gi, '<\\/script');
  let html = fs.readFileSync(VIEWER, 'utf8');
  html = html.replace('<script id="three-src" type="text/plain"></script>', () => `<script id="three-src">${safe(threeClassic())}</script>`);
  html = html.replace('<script id="w3d-src" type="text/plain"></script>', () => `<script id="w3d-src">${safe(fs.readFileSync(W3D_SRC, 'utf8'))}</script>`);
  return html;
}

class World {
  constructor() {
    this.events = [];
    this.clients = new Set();
    this.seq = 0;
  }

  emit(t, type, data = {}) {
    const ev = { s: ++this.seq, t: Math.round(t * 10) / 10, type, ...data };
    this.events.push(ev);
    const line = `data: ${JSON.stringify(ev)}\n\n`;
    for (const res of this.clients) res.write(line);
    return ev;
  }

  serve(port) {
    const server = http.createServer((req, res) => {
      if (req.url.startsWith('/events')) {
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
        for (const ev of this.events) res.write(`data: ${JSON.stringify(ev)}\n\n`);
        this.clients.add(res);
        req.on('close', () => this.clients.delete(res));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(viewerHtml());
    });
    return new Promise((resolve) => server.listen(port, () => resolve(server)));
  }

  /** Сохранить запись: самодостаточный HTML с событиями внутри (можно отправить кому угодно). */
  saveReplay(file, meta) {
    const html = viewerHtml();
    // события сжимаем gzip + base64: запись семестра на 180+ агентов иначе весит десятки мегабайт.
    // Карта распаковывает их в браузере (DecompressionStream).
    const gz = zlib.gzipSync(Buffer.from(JSON.stringify({ meta, events: this.sorted() }), 'utf8'), { level: 9 }).toString('base64');
    fs.writeFileSync(file, html.replace('<script id="replay" type="application/json"></script>',
      () => `<script id="replay" type="application/gzip-base64">${gz}</script>`));
  }

  sorted() { return this.events.slice().sort((a, b) => a.t - b.t || a.s - b.s); }
}

module.exports = { World };
