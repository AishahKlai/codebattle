/**
 * WebSocket-клиент CodeBattle для ИИ-агентов.
 * Агент общается с сервером ровно так же, как браузер: те же команды (auth_login,
 * course_topic, course_submit, duel_find, ...), те же ответы и те же ограничения.
 * Никаких «служебных» обходов: если правило Академии что-то запрещает, агенту тоже нельзя.
 */
class Client {
  constructor(url, label) {
    this.url = url;
    this.label = label;
    this.seq = 0;
    this.pending = new Map();
    this.pushes = [];
    this.waiters = [];
  }

  connect() {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.url);
      this.ws = ws;
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data);
        if (m.re) {
          const p = this.pending.get(m.re);
          if (!p) return;
          this.pending.delete(m.re);
          m.ok ? p.res(m.d) : p.rej(new Error(m.error));
          return;
        }
        const w = this.waiters.find((x) => x.t === m.t);
        if (w) { this.waiters.splice(this.waiters.indexOf(w), 1); clearTimeout(w.timer); w.res(m.d); }
        else this.pushes.push(m);
      };
      ws.onopen = () => resolve(this);
      ws.onerror = () => reject(new Error(`${this.label}: не удалось подключиться к ${this.url}`));
    });
  }

  call(t, d = {}) {
    if (process.env.CB_PROFILE) {
      const t0 = Date.now();
      const P = (Client.prof = Client.prof || {});
      const done = () => { const e = (P[t] = P[t] || { n: 0, ms: 0 }); e.n++; e.ms += Date.now() - t0; };
      return this._call(t, d).then((r) => { done(); return r; }, (e) => { done(); throw e; });
    }
    return this._call(t, d);
  }

  _call(t, d = {}) {
    return new Promise((res, rej) => {
      const id = ++this.seq;
      this.pending.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, t, d }));
    });
  }

  /** Дождаться события, которое сервер присылает сам (matched, started, ended…). */
  wait(t, ms = 30000) {
    const i = this.pushes.findIndex((m) => m.t === t);
    if (i >= 0) return Promise.resolve(this.pushes.splice(i, 1)[0].d);
    return new Promise((res, rej) => {
      const w = { t, res };
      w.timer = setTimeout(() => {
        const k = this.waiters.indexOf(w);
        if (k >= 0) this.waiters.splice(k, 1);
        rej(new Error(`${this.label}: нет события ${t}`));
      }, ms);
      this.waiters.push(w);
    });
  }

  /** Выбросить накопленные события (например, после завершения дуэли). */
  drain() { this.pushes.length = 0; }

  close() { try { this.ws.close(); } catch { /* */ } }
}

module.exports = { Client };
