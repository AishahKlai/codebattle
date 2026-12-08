/**
 * Связь с сервером через WebSocket /ws.
 *   api.call('type', data) → Promise с ответом сервера
 *   api.on('event', fn)    → push-события (matched, started, leaderboard, ended…)
 * При обрыве соединения переподключается сам; при каждом подключении
 * первым сообщением восстанавливает вход в аккаунт (см. services/auth.js).
 */
const listeners = {};
const pending = new Map();
let ws = null, seq = 0, open = false, retry = 0, queue = [];
let onOpenFirst = null; // () => сообщение, которое нужно отправить первым (вход по токену)

function setStatus(text, cls) {
  const el = document.getElementById('net-status');
  if (el) { el.textContent = text; el.className = cls; }
}

function emit(t, d) { (listeners[t] || []).forEach((fn) => fn(d)); }

function connect() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  const sock = new WebSocket(`${proto}://${location.host}/ws`);
  ws = sock;
  sock.onopen = () => {
    open = true; retry = 0;
    setStatus('ONLINE', 'text-emerald-400');
    if (onOpenFirst) { const first = onOpenFirst(); if (first) sock.send(first); }
    const q = queue; queue = [];
    q.forEach((m) => sock.send(m));
    emit('_open');
  };
  sock.onmessage = (e) => {
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.re) {
      const p = pending.get(m.re);
      if (!p) return;
      pending.delete(m.re);
      m.ok ? p.resolve(m.d) : p.reject(new Error(m.error || 'Ошибка'));
    } else if (m.t) emit(m.t, m.d);
  };
  sock.onclose = () => {
    if (ws !== sock) return;
    open = false;
    setStatus('RECONNECT', 'text-pink-400');
    for (const p of pending.values()) p.reject(new Error('Соединение потеряно'));
    pending.clear();
    setTimeout(connect, Math.min(1000 * 2 ** retry++, 8000));
  };
}

/** Подготовить сообщение-запрос (используется и для «первого» сообщения). */
function frame(t, d, resolve, reject) {
  const id = ++seq;
  pending.set(id, { resolve, reject });
  return JSON.stringify({ id, t, d });
}

const api = {
  connect,
  /** Обновить индикатор связи (после перерисовки шапки). */
  syncStatus() { open ? setStatus('ONLINE', 'text-emerald-400') : setStatus('CONNECTING', 'text-amber-400'); },
  get open() { return open; },
  call(t, d = {}) {
    return new Promise((resolve, reject) => {
      const msg = frame(t, d, resolve, reject);
      if (open) ws.send(msg); else queue.push(msg);
    });
  },
  on(t, fn) { (listeners[t] = listeners[t] || []).push(fn); return () => { listeners[t] = listeners[t].filter((f) => f !== fn); }; },
  /** fn() должна вернуть {t, d, resolve, reject} — это сообщение уйдёт раньше очереди. */
  setFirst(fn) {
    onOpenFirst = () => { const r = fn(); return r ? frame(r.t, r.d, r.resolve, r.reject) : null; };
  },
  /** Новый сокет (например, чтобы покинуть комнату на сервере). */
  reset() { const old = ws; ws = null; open = false; try { old && old.close(); } catch { /* */ } connect(); },
};

export default api;
