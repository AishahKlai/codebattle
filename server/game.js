/**
 * Игровая логика CodeBattle: комнаты, игроки, раунды, подсчёт очков.
 * Вся проверка ответов — только на сервере.
 *
 * Режимы комнат:
 *   group — групповая битва: хозяин комнаты (преподаватель или студент) создаёт её и запускает
 *   solo  — одиночная тренировка
 *   duel  — дуэль 1 на 1 БЕЗ преподавателя: случайный соперник (матчмейкинг),
 *           друг по коду комнаты или тренировочный бот. Старт — автоматически.
 */
const crypto = require('crypto');
const { BY_ID, RULES, PRESETS, LANG_KEYS, LANG_NAME, buildBattle, publicView, variant, hintsOf } = require('./tasks');
const judge = require('./judge');
const store = require('./store');
const courses = require('./courses');
const panels = require('./panels');

const rooms = new Map();

const uid = () => crypto.randomBytes(8).toString('hex');
function roomCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = Array.from({ length: 5 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
  } while (rooms.has(code));
  return code;
}
const clean = (s, n = 24) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
const pickLang = (l) => (LANG_KEYS.includes(l) ? l : 'python');

class GameError extends Error {}
const fail = (msg) => { throw new GameError(msg); };

const DUEL_COUNTDOWN_MS = Number(process.env.DUEL_COUNTDOWN_MS) || 4000; // в симуляции ИИ-агентов сокращается
const BOT_NAMES = ['Бот·Байт', 'Бот·Дебаг', 'Бот·Компилятор', 'Бот·Стек', 'Бот·Рекурсия'];

// ------------------------------------------------------------------ Room
class Room {
  constructor({ hostName, presetKey, minutes, mode = 'group', lang, hostUserId = null }) {
    this.code = roomCode();
    this.hostKey = uid();
    this.hostName = clean(hostName) || 'Преподаватель';
    this.hostUserId = hostUserId;
    this.mode = mode;
    this.solo = mode === 'solo';
    this.lang = pickLang(lang);
    this.presetKey = PRESETS[presetKey] ? presetKey : mode === 'duel' ? 'duel' : 'classic';
    this.preset = PRESETS[this.presetKey];
    this.taskIds = buildBattle(this.presetKey, this.lang);
    this.durationMs = Math.min(Math.max(Number(minutes) || this.preset.minutes, 2), 90) * 60000;
    this.state = 'lobby';
    this.players = new Map();
    this.hosts = new Set();
    this.feed = [];
    this.createdAt = Date.now();
    this.startedAt = null;
    this.startsAt = null;
    this.endsAt = null;
    this.endTimer = null;
    this._lbTimer = null;
    rooms.set(this.code, this);
  }

  // ---- рассылка
  sockets() {
    const s = [...this.hosts];
    for (const p of this.players.values()) if (p.socket) s.push(p.socket);
    return s;
  }
  broadcast(t, d) {
    const msg = JSON.stringify({ t, d });
    for (const ws of this.sockets()) ws.open && ws.send(msg);
  }
  toHosts(t, d) {
    const msg = JSON.stringify({ t, d });
    for (const ws of this.hosts) ws.open && ws.send(msg);
  }

  pushFeed(text, kind = 'info') {
    const item = { text, kind, at: Date.now() };
    this.feed.unshift(item);
    this.feed.length = Math.min(this.feed.length, 40);
    this.toHosts('feed', item);
  }

  // ---- снимки состояния
  info() {
    return {
      code: this.code, state: this.state, solo: this.solo, mode: this.mode,
      lang: this.lang, langName: LANG_NAME[this.lang],
      preset: { key: this.presetKey, name: this.preset.name, desc: this.preset.desc },
      hostName: this.hostName,
      taskTypes: this.taskIds.map((id) => BY_ID.get(id).type),
      totalTasks: this.taskIds.length,
      durationMs: this.durationMs, startedAt: this.startedAt, startsAt: this.startsAt, endsAt: this.endsAt,
      serverNow: Date.now(),
      players: this.players.size,
    };
  }

  leaderboard() {
    return [...this.players.values()]
      .map((p) => ({
        id: p.id, name: p.name, score: p.score, bot: !!p.bot, userId: p.userId || null,
        solved: Object.values(p.tasks).filter((t) => t.status === 'solved').length,
        progress: Math.min(p.idx, this.taskIds.length), total: this.taskIds.length,
        current: p.idx < this.taskIds.length ? BY_ID.get(this.taskIds[p.idx]).type : null,
        finished: p.finished, online: !!p.socket || !!p.bot, lastAt: p.lastScoreAt || 0,
        history: this.taskIds.map((id) => (p.tasks[id] ? p.tasks[id].status : null)),
      }))
      .sort((a, b) => b.score - a.score || a.lastAt - b.lastAt || a.name.localeCompare(b.name));
  }

  scheduleLeaderboard() {
    if (this._lbTimer) return;
    this._lbTimer = setTimeout(() => {
      this._lbTimer = null;
      this.broadcast('leaderboard', { rows: this.leaderboard(), room: this.info() });
    }, 250);
  }

  // ---- жизненный цикл
  start() {
    if (this.state !== 'lobby') fail('Битва уже началась');
    if (!this.players.size) fail('Нет ни одного участника');
    this.state = 'running';
    this.startedAt = Date.now();
    this.endsAt = this.startedAt + this.durationMs;
    this.endTimer = setTimeout(() => this.finish('time'), this.durationMs);
    this.pushFeed(`Битва началась! ${this.players.size} участник(ов), ${this.taskIds.length} заданий, язык ${LANG_NAME[this.lang]}`, 'start');
    this.broadcast('started', this.info());
    this.scheduleLeaderboard();
    for (const p of this.players.values()) if (p.bot) botLoop(this, p);
  }

  /** Дуэль: оба на месте → короткий отсчёт «3-2-1» → старт. */
  duelCountdown() {
    if (this.state !== 'lobby' || this.startsAt) return;
    this.startsAt = Date.now() + DUEL_COUNTDOWN_MS;
    this.broadcast('matched', { room: this.info(), rows: this.leaderboard() });
    setTimeout(() => { if (this.state === 'lobby') this.start(); }, DUEL_COUNTDOWN_MS);
  }

  finish(reason = 'host') {
    if (this.state === 'finished') return;
    this.state = 'finished';
    clearTimeout(this.endTimer);
    const rows = this.leaderboard();
    const date = new Date().toISOString();
    store.addResults(rows.filter((r) => !r.bot && (r.score > 0 || r.progress > 0)).map((r) => ({
      userId: r.userId, name: r.name, score: r.score, solved: r.solved, total: r.total, host: this.hostUserId,
      preset: this.presetKey, lang: this.lang, mode: this.mode, room: this.code, date,
    })));
    let winner = null;
    if (this.mode === 'duel' && rows.length === 2) {
      winner = rows[0].score > rows[1].score ? rows[0].name : null;
      store.addDuel({ date, lang: this.lang, room: this.code, winner,
                      winnerId: winner ? rows[0].userId : null,
                      players: rows.map((r) => ({ userId: r.userId, name: r.name, score: r.score, bot: r.bot })) });
    }
    this.pushFeed(reason === 'time' ? 'Время вышло! Битва завершена.' : 'Битва завершена.', 'end');
    this.broadcast('ended', { reason, rows, winner, analytics: this.analytics(), room: this.info() });
    // комнату удалим через 2 часа
    setTimeout(() => rooms.delete(this.code), 2 * 3600 * 1000).unref();
  }

  checkAllFinished() {
    const ps = [...this.players.values()];
    if (this.state === 'running' && ps.length && ps.every((p) => p.finished)) this.finish('all-done');
  }

  /** Аналитика: где группа «застряла» и какие ошибки делала. */
  analytics() {
    return this.taskIds.map((id, i) => {
      const t = BY_ID.get(id);
      const stats = { n: i + 1, id, type: t.type, title: t.title || t.category, attempted: 0, solved: 0,
                      wrong: 0, hints: 0, avgSec: null, errors: {} };
      let timeSum = 0;
      for (const p of this.players.values()) {
        if (p.bot) continue;
        const pt = p.tasks[id];
        if (!pt) continue;
        stats.attempted++;
        stats.wrong += pt.wrong;
        stats.hints += pt.hints;
        for (const e of pt.errors) stats.errors[e] = (stats.errors[e] || 0) + 1;
        if (pt.status === 'solved') { stats.solved++; timeSum += (pt.doneAt - pt.servedAt) / 1000; }
      }
      if (stats.solved) stats.avgSec = Math.round(timeSum / stats.solved);
      return stats;
    });
  }
}

// ------------------------------------------------------------------ Player
function newPlayer(name, bot = false, userId = null) {
  return { id: uid(), name, bot, userId, score: 0, idx: 0, finished: false, tasks: {}, socket: null, lastScoreAt: 0 };
}

function taskState(p, id) {
  if (!p.tasks[id]) {
    p.tasks[id] = { status: 'active', servedAt: Date.now(), wrong: 0, hints: 0,
                    pinpoint: null, points: 0, errors: [], doneAt: null };
  }
  return p.tasks[id];
}

function currentTask(room, p) {
  if (room.state !== 'running') fail(room.state === 'lobby' ? 'Битва ещё не началась' : 'Битва завершена');
  if (p.finished || p.idx >= room.taskIds.length) fail('Вы уже прошли все задания');
  const id = room.taskIds[p.idx];
  return { id, task: BY_ID.get(id), pt: taskState(p, id) };
}

function advance(room, p) {
  p.idx++;
  if (p.idx >= room.taskIds.length) {
    p.finished = true;
    room.pushFeed(`🏁 ${p.name} прошёл(ла) все задания — ${p.score} очков`, 'finish');
  }
  room.scheduleLeaderboard();
  room.checkAllFinished();
}

function speedBonus(rule, servedAt) {
  const elapsed = (Date.now() - servedAt) / 1000;
  return Math.round(rule.bonus * Math.max(0, 1 - elapsed / rule.time));
}

// ------------------------------------------------------------------ бот для дуэли
/**
 * Тренировочный соперник: «решает» задания со случайной скоростью и точностью.
 * Нужен, когда в сети нет второго студента (например, на защите проекта).
 */
const BOT = {
  quiz:  { min: 5, max: 15, p: 0.7 },
  debug: { min: 50, max: 130, p: 0.65 },
  race:  { min: 70, max: 170, p: 0.6 },
  boss:  { min: 110, max: 240, p: 0.45 },
};
function botLoop(room, p) {
  if (room.state !== 'running' || p.finished) return;
  const id = room.taskIds[p.idx];
  const t = BY_ID.get(id);
  const cfg = BOT[t.type];
  const pt = taskState(p, id);
  const delay = (cfg.min + Math.random() * (cfg.max - cfg.min)) * 1000;
  setTimeout(() => {
    if (room.state !== 'running' || room.taskIds[p.idx] !== id) return;
    const rule = RULES[t.type];
    if (Math.random() < cfg.p) {
      let pts = rule.base + speedBonus(rule, pt.servedAt);
      if (t.type === 'debug' && Math.random() < 0.5) pts += rule.pinpoint;
      pt.status = 'solved'; pt.points = pts; p.score += pts; p.lastScoreAt = Date.now();
    } else {
      pt.status = t.type === 'quiz' ? 'failed' : 'skipped';
    }
    pt.doneAt = Date.now();
    advance(room, p);
    botLoop(room, p);
  }, delay).unref();
}

/** Скрываем содержимое скрытых тестов, оставляя только вердикт и тип ошибки. */
function maskResults(task, res) {
  if (!res.results) return res;
  const results = res.results.map((r, i) => {
    if (!task.tests[i].hidden) return { ...r, hidden: false };
    return { hidden: true, ok: r.ok, ms: r.ms,
             error: r.error ? { type: r.error.type, message: r.ok ? '' : 'скрытый тест', line: r.error.line } : null };
  });
  return { ...res, results };
}

function collectErrors(pt, res) {
  // одна отправка = по одному разу каждый тип ошибки
  const kinds = new Set();
  if (res.compile_error) kinds.add(res.compile_error.type);
  for (const r of res.results || []) {
    if (r.error) kinds.add(r.error.type);
    else if (!r.ok) kinds.add('WrongAnswer');
  }
  pt.errors.push(...kinds);
  if (pt.errors.length > 50) pt.errors = pt.errors.slice(-50);
}

// ------------------------------------------------------------------ матчмейкинг
/** Очередь поиска соперника: по одной на язык. */
const queue = new Map(LANG_KEYS.map((l) => [l, []]));

/** Все действия на Арене — только после входа в аккаунт. Имя берём из аккаунта. */
function me(ws) {
  if (!ws.user) fail('Войдите в аккаунт');
  return ws.user;
}
function staff(ws) {
  const u = me(ws);
  if (u.role !== 'teacher' && u.role !== 'admin') fail('Создавать групповые битвы может только преподаватель');
  return u;
}

function dequeue(ws) {
  for (const list of queue.values()) {
    const i = list.findIndex((e) => e.ws === ws);
    if (i >= 0) list.splice(i, 1);
  }
}

function addPlayer(room, ws, name, userId = null) {
  const p = newPlayer(name, false, userId);
  room.players.set(p.id, p);
  p.socket = ws;
  ws.session = { role: 'player', room: room.code, playerId: p.id };
  room.pushFeed(`➕ ${name} вошёл(ла) в комнату`, 'join');
  return p;
}

function joinPayload(room, p) {
  return { room: room.info(), player: { id: p.id, name: p.name, score: p.score, idx: p.idx, finished: p.finished },
           rows: room.leaderboard() };
}

// ------------------------------------------------------------------ handlers
const handlers = {
  presets() {
    return Object.entries(PRESETS).map(([key, p]) => ({ key, name: p.name, minutes: p.minutes, desc: p.desc, plan: p.plan }));
  },

  languages() {
    return judge.languages();
  },

  create_room(ws, d) {
    const u = staff(ws);
    const room = new Room({ hostName: u.name, hostUserId: u.id, presetKey: d.preset, minutes: d.minutes, lang: d.lang });
    room.hosts.add(ws);
    ws.session = { role: 'host', room: room.code };
    room.pushFeed(`Комната ${room.code} создана (${LANG_NAME[room.lang]}). Ждём участников…`);
    return { room: room.info(), hostKey: room.hostKey, rows: [], feed: room.feed };
  },

  host_rejoin(ws, d) {
    const room = rooms.get(clean(d.code, 8).toUpperCase());
    if (!room || room.hostKey !== d.hostKey) fail('Комната не найдена');
    if (ws.user && room.hostUserId && room.hostUserId !== ws.user.id) fail('Это не ваша комната');
    room.hosts.add(ws);
    ws.session = { role: 'host', room: room.code };
    return { room: room.info(), hostKey: room.hostKey, rows: room.leaderboard(), feed: room.feed,
             analytics: room.state === 'finished' ? room.analytics() : null };
  },

  join(ws, d) {
    const code = clean(d.code, 8).toUpperCase();
    const room = rooms.get(code);
    if (!room) fail(`Комната ${code || '—'} не найдена`);
    const u = me(ws);
    let name = u.name;

    // переподключение того же игрока (или того же аккаунта с другого устройства)
    let p = d.playerId && room.players.get(d.playerId);
    if (p && p.userId && p.userId !== u.id) p = null;
    if (!p) p = [...room.players.values()].find((x) => x.userId === u.id) || null;
    if (!p) {
      if (room.state === 'finished') fail('Эта битва уже завершилась');
      if (room.solo && room.players.size) fail('Это одиночная тренировка');
      if (room.mode === 'duel' && (room.players.size >= 2 || room.state !== 'lobby')) fail('В этой дуэли уже два участника');
      // тёзки с разными аккаунтами: добавляем номер, чтобы различать в лидерборде
      if ([...room.players.values()].some((x) => x.name.toLowerCase() === name.toLowerCase())) name = `${name} #${u.id}`;
      if (room.players.size >= 200) fail('Комната заполнена');
      dequeue(ws);
      p = addPlayer(room, ws, name, u.id);
    }
    if (p.socket && p.socket !== ws) p.socket.close(4000);
    p.socket = ws;
    ws.session = { role: 'player', room: room.code, playerId: p.id };
    room.scheduleLeaderboard();
    const res = joinPayload(room, p);
    if (room.mode === 'duel' && room.players.size === 2 && room.state === 'lobby') setImmediate(() => room.duelCountdown());
    return res;
  },

  solo(ws, d) {
    const u = me(ws);
    const room = new Room({ hostName: u.name, presetKey: d.preset, mode: 'solo', lang: d.lang });
    const res = handlers.join(ws, { code: room.code });
    room.start();
    return { ...res, room: room.info() };
  },

  // ---------------- дуэли без преподавателя
  /** Найти случайного соперника, который тоже ищет дуэль на этом языке. */
  duel_find(ws, d) {
    const u = me(ws);
    const name = u.name;
    const lang = pickLang(d.lang);
    dequeue(ws);
    const list = queue.get(lang);
    // убираем «мёртвые» записи
    for (let i = list.length - 1; i >= 0; i--) if (!list[i].ws.open) list.splice(i, 1);
    const rival = list.find((e) => e.ws !== ws && e.userId !== u.id);
    if (!rival) {
      list.push({ ws, name, userId: u.id, since: Date.now() });
      return { waiting: true, lang, inQueue: list.length };
    }
    list.splice(list.indexOf(rival), 1);
    const room = new Room({ hostName: rival.name, mode: 'duel', lang });
    const pr = addPlayer(room, rival.ws, rival.name, rival.userId);
    const pm = addPlayer(room, ws, name, u.id);
    rival.ws.open && rival.ws.send(JSON.stringify({ t: 'duel_joined', d: joinPayload(room, pr) }));
    setImmediate(() => room.duelCountdown());
    return { waiting: false, ...joinPayload(room, pm) };
  },

  duel_cancel(ws) {
    dequeue(ws);
    return true;
  },

  /** Сколько людей сейчас ищут дуэль (для экрана Арены). */
  duel_stats() {
    const out = {};
    for (const [l, list] of queue) out[l] = list.filter((e) => e.ws.open).length;
    const live = [...rooms.values()].filter((r) => r.mode === 'duel' && r.state === 'running').length;
    return { waiting: out, live };
  },

  /** Приватная дуэль: создаём комнату и отдаём код другу. */
  duel_private(ws, d) {
    const u = me(ws);
    dequeue(ws);
    const room = new Room({ hostName: u.name, mode: 'duel', lang: d.lang });
    const p = addPlayer(room, ws, u.name, u.id);
    return joinPayload(room, p);
  },

  /** Дуэль с тренировочным ботом (если живого соперника нет). */
  duel_bot(ws, d) {
    const u = me(ws);
    dequeue(ws);
    const room = new Room({ hostName: u.name, mode: 'duel', lang: d.lang });
    const p = addPlayer(room, ws, u.name, u.id);
    const bot = newPlayer(BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)], true);
    room.players.set(bot.id, bot);
    setImmediate(() => room.duelCountdown());
    return joinPayload(room, p);
  },

  start(ws) {
    const room = hostRoom(ws);
    room.start();
    return room.info();
  },

  end(ws) {
    const room = hostRoom(ws);
    room.finish('host');
    return true;
  },

  global_top(ws, d) {
    return store.globalTop(10, { preset: d && d.preset, lang: d && LANG_KEYS.includes(d.lang) ? d.lang : null });
  },

  duel_top(ws, d) {
    return store.duelTop(10, d && LANG_KEYS.includes(d.lang) ? d.lang : null);
  },

  // ---------------- игрок
  task(ws) {
    const { room, p } = playerCtx(ws);
    if (p.finished || p.idx >= room.taskIds.length) return { done: true, score: p.score };
    const { id, task, pt } = currentTask(room, p);
    const view = publicView(id, room.lang);
    const elapsed = (Date.now() - pt.servedAt) / 1000;
    return { task: view, index: p.idx, total: room.taskIds.length, score: p.score,
             elapsed, hintsShown: hintsOf(task, room.lang).slice(0, pt.hints),
             pinpoint: pt.pinpoint, wrong: pt.wrong };
  },

  answer(ws, d) {
    const { room, p } = playerCtx(ws);
    const { task, pt } = currentTask(room, p);
    if (task.type !== 'quiz') fail('Это не вопрос квиза');
    const rule = RULES.quiz;
    const elapsed = (Date.now() - pt.servedAt) / 1000;
    const option = Number(d.option);
    const inTime = elapsed <= rule.time + 1.5;
    const correct = inTime && option === task.correct;
    let points = 0;
    if (correct) {
      points = rule.base + Math.round(rule.bonus * Math.max(0, 1 - elapsed / rule.time));
      pt.status = 'solved';
      room.pushFeed(`✅ ${p.name}: квиз «${task.category}» +${points}`, 'ok');
    } else {
      pt.status = 'failed';
      pt.wrong++;
      pt.errors.push(inTime ? 'WrongAnswer' : 'Timeout');
    }
    pt.points = points;
    pt.doneAt = Date.now();
    p.score += points;
    if (points) p.lastScoreAt = Date.now();
    advance(room, p);
    return { correct, timeout: !inTime, correctIndex: task.correct, explain: task.explain, points, score: p.score };
  },

  async run(ws, d) {
    const { room, p } = playerCtx(ws);
    const { task, pt } = currentTask(room, p);
    if (task.type === 'quiz') fail('Нечего запускать');
    if (p._judging) fail('Предыдущий запуск ещё выполняется');
    p._judging = true;
    try {
      const res = await judge.testCode(room.lang, String(d.code || ''), task.tests.filter((t) => !t.hidden));
      collectErrors(pt, res);
      return res;
    } finally { p._judging = false; }
  },

  async trace(ws, d) {
    const { room, p } = playerCtx(ws);
    const { task } = currentTask(room, p);
    if (task.type === 'quiz') fail('Нечего отлаживать');
    return judge.traceCode(room.lang, String(d.code || ''), String(d.input || ''));
  },

  pinpoint(ws, d) {
    const { room, p } = playerCtx(ws);
    const { task, pt } = currentTask(room, p);
    if (task.type !== 'debug') fail('Только для Debug-раундов');
    if (pt.pinpoint) fail('Вы уже указали строку с багом');
    const line = Number(d.line);
    const hit = variant(task, room.lang).bugLines.includes(line);
    pt.pinpoint = { line, hit };
    return { hit, line, bonus: hit ? RULES.debug.pinpoint : 0 };
  },

  hint(ws) {
    const { room, p } = playerCtx(ws);
    const { task, pt } = currentTask(room, p);
    const hints = hintsOf(task, room.lang);
    if (!hints.length) fail('Для этого задания подсказок нет');
    if (pt.hints >= hints.length) fail('Подсказки закончились');
    pt.hints++;
    return { hints: hints.slice(0, pt.hints), penaltyPct: pt.hints * 15 };
  },

  async submit(ws, d) {
    const { room, p } = playerCtx(ws);
    const { task, pt } = currentTask(room, p);
    if (task.type === 'quiz') fail('Используйте ответ на вопрос');
    if (p._judging) fail('Предыдущая отправка ещё проверяется');
    p._judging = true;
    let res;
    try {
      res = await judge.testCode(room.lang, String(d.code || ''), task.tests);
    } finally {
      p._judging = false;
    }
    collectErrors(pt, res);
    // пока шла проверка, битва могла закончиться
    if (room.state !== 'running' || room.taskIds[p.idx] !== task.id) fail('Время раунда вышло');

    const accepted = !!res.results && res.passed === res.total;
    const verdict = res.fatal ? 'Runtime Error'
      : res.compile_error ? 'Compile Error'
      : accepted ? 'Accepted' : 'Wrong Answer';
    const out = { verdict, ...maskResults(task, res) };

    if (!accepted) {
      pt.wrong++;
      out.wrong = pt.wrong;
      out.nextPenalty = RULES[task.type].wrongPenalty;
      return out;
    }

    const rule = RULES[task.type];
    const speed = speedBonus(rule, pt.servedAt);
    let pts = rule.base + speed;
    const breakdown = [['База', rule.base], ['Скорость', speed]];
    if (pt.wrong) { pts -= pt.wrong * rule.wrongPenalty; breakdown.push([`Ошибки ×${pt.wrong}`, -pt.wrong * rule.wrongPenalty]); }
    if (pt.hints) {
      const minus = Math.round(pts * 0.15 * pt.hints);
      pts -= minus; breakdown.push([`Подсказки ×${pt.hints}`, -minus]);
    }
    if (task.type === 'debug' && pt.pinpoint && pt.pinpoint.hit) {
      pts += rule.pinpoint; breakdown.push(['Точно нашёл баг 🎯', rule.pinpoint]);
    }
    pts = Math.max(pts, Math.round(rule.base * 0.3));

    pt.status = 'solved';
    pt.points = pts;
    pt.doneAt = Date.now();
    p.score += pts;
    p.lastScoreAt = Date.now();
    const label = { debug: 'Debug', race: 'Code Race', boss: 'BOSS' }[task.type];
    room.pushFeed(`${task.type === 'boss' ? '👑' : '✅'} ${p.name}: ${label} «${task.title}» +${pts}`, 'ok');
    advance(room, p);
    Object.assign(out, { points: pts, breakdown, score: p.score });
    if (task.type === 'debug') {
      const v = variant(task, room.lang);
      Object.assign(out, { explain: v.explain, fix: v.fix, original: v.code });
    } else {
      out.solution = task.solutions[room.lang];
    }
    return out;
  },

  skip(ws) {
    const { room, p } = playerCtx(ws);
    const { task, pt } = currentTask(room, p);
    pt.status = 'skipped';
    pt.doneAt = Date.now();
    room.pushFeed(`⏭ ${p.name} пропустил(а) задание`, 'skip');
    advance(room, p);
    const v = variant(task, room.lang);
    const reveal = task.type === 'debug' ? { explain: v.explain, fix: v.fix, original: v.code }
      : task.type === 'quiz' ? { correctIndex: task.correct, explain: task.explain }
      : { solution: task.solutions[room.lang] };
    return { skipped: true, score: p.score, ...reveal };
  },

  my_results(ws) {
    const { room, p } = playerCtx(ws, true);
    return {
      score: p.score,
      tasks: room.taskIds.map((id, i) => {
        const t = BY_ID.get(id);
        const pt = p.tasks[id];
        return { n: i + 1, type: t.type, title: t.title || t.category, status: pt ? pt.status : 'not-reached',
                 points: pt ? pt.points : 0, wrong: pt ? pt.wrong : 0, hints: pt ? pt.hints : 0,
                 sec: pt && pt.doneAt ? Math.round((pt.doneAt - pt.servedAt) / 1000) : null,
                 pinpoint: pt && pt.pinpoint ? pt.pinpoint.hit : null };
      }),
      rows: room.leaderboard(),
    };
  },

  // ---------------- курсы, аккаунты, панели
  ...courses.handlers,
  ...panels.handlers,
};

function hostRoom(ws) {
  const s = ws.session;
  if (!s || s.role !== 'host') fail('Только для создателя комнаты');
  const room = rooms.get(s.room);
  if (!room) fail('Комната не найдена');
  return room;
}

function playerCtx(ws, allowFinished = false) {
  const s = ws.session;
  if (!s || s.role !== 'player') fail('Сначала войдите в комнату');
  const room = rooms.get(s.room);
  if (!room) fail('Комната не найдена');
  const p = room.players.get(s.playerId);
  if (!p) fail('Игрок не найден');
  if (!allowFinished && room.state === 'finished') fail('Битва завершена');
  return { room, p };
}

function onConnection(ws) {
  ws.session = null;
  ws.on('message', async (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    const h = Object.prototype.hasOwnProperty.call(handlers, msg.t) ? handlers[msg.t] : null;
    const reply = (obj) => ws.open && ws.send(JSON.stringify({ re: msg.id, ...obj }));
    if (!h) return reply({ ok: false, error: 'Неизвестная команда' });
    try {
      const data = await h(ws, msg.d || {});
      reply({ ok: true, d: data });
    } catch (e) {
      const known = e instanceof GameError || e instanceof courses.CourseError || e instanceof panels.PanelError;
      if (!known) console.error(e);
      reply({ ok: false, error: known ? e.message : 'Внутренняя ошибка сервера' });
    }
  });
  ws.on('close', () => {
    dequeue(ws);
    const s = ws.session;
    if (!s) return;
    const room = rooms.get(s.room);
    if (!room) return;
    if (s.role === 'host') room.hosts.delete(ws);
    else {
      const p = room.players.get(s.playerId);
      if (p && p.socket === ws) {
        p.socket = null;
        room.scheduleLeaderboard();
        // тренировка / дуэль: все живые игроки ушли и не вернулись — закрываем
        if (room.mode !== 'group') {
          setTimeout(() => {
            const humans = [...room.players.values()].filter((x) => !x.bot);
            if (humans.every((x) => !x.socket)) {
              if (room.state === 'lobby') rooms.delete(room.code);
              else room.finish('left');
            }
          }, (room.mode === 'duel' ? 3 : 10) * 60000).unref();
        }
      }
    }
  });
}

// уборка старых комнат-лобби, в которые так никто и не вошёл
setInterval(() => {
  const now = Date.now();
  for (const [code, r] of rooms) {
    if (r.state === 'lobby' && now - r.createdAt > 6 * 3600 * 1000) rooms.delete(code);
  }
}, 10 * 60000).unref();

panels.setRooms(rooms);
module.exports = { onConnection, rooms, handlers };
