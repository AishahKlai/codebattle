/**
 * Слой доступа к данным (repository): все SQL-запросы проекта собраны здесь.
 * База — SQLite (data/codebattle.db), схема — db/schema.sql, подключение — server/db.js.
 *
 *   users    — аккаунты (email, пароль в виде scrypt-хеша, роль)
 *   sessions — токены входа
 *   progress — прогресс Академии
 *   results  — итоги битв;  duels + duel_players — история дуэлей
 *
 * Остальной сервер работает только через функции этого модуля, поэтому
 * id пользователей наружу отдаются строками, как и раньше.
 */
const { db, tx } = require('./db');

const KINDS = ['lessons', 'quiz', 'tasks', 'examples', 'quizLock', 'quizTries', 'attempts'];
const sid = (v) => (v == null ? null : String(v));          // id из БД → строка для остального кода
const nid = (v) => (v == null || v === '' ? null : Number(v)); // строка → INTEGER для БД

// подготовленные запросы (защита от SQL-инъекций и быстрее)
const q = (sql) => db.prepare(sql);

// ------------------------------------------------------------ пользователи
function rowToUser(r) {
  if (!r) return null;
  return { id: sid(r.id), email: r.email, name: r.name, group: r.group_name, pass: r.pass_hash, salt: r.salt,
           role: r.role, blocked: !!r.blocked, createdAt: r.created_at, lastSeen: r.last_seen };
}
const USER_COLS = { email: 'email', name: 'name', group: 'group_name', pass: 'pass_hash', salt: 'salt',
                    role: 'role', blocked: 'blocked', createdAt: 'created_at', lastSeen: 'last_seen' };

const users = {
  all: () => q('SELECT * FROM users ORDER BY id').all().map(rowToUser),
  get: (id) => rowToUser(q('SELECT * FROM users WHERE id = ?').get(nid(id))),
  byEmail: (email) => rowToUser(q('SELECT * FROM users WHERE email = ?').get(String(email).toLowerCase())),
  create(u) {
    const now = Date.now();
    const { lastInsertRowid } = q(`INSERT INTO users (email, name, group_name, pass_hash, salt, role, blocked, created_at, last_seen)
                                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(u.email, u.name, u.group || '', u.pass, u.salt, u.role || 'student', u.blocked ? 1 : 0, now, now);
    return users.get(lastInsertRowid);
  },
  update(id, patch) {
    const sets = []; const vals = [];
    for (const [k, v] of Object.entries(patch)) {
      if (!USER_COLS[k]) continue;
      sets.push(`${USER_COLS[k]} = ?`);
      vals.push(typeof v === 'boolean' ? (v ? 1 : 0) : v);
    }
    if (sets.length) q(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).run(...vals, nid(id));
    return users.get(id);
  },
  // sessions и progress удаляются каскадно (ON DELETE CASCADE)
  remove: (id) => { q('DELETE FROM users WHERE id = ?').run(nid(id)); },
};

const sessions = {
  get(token) {
    const r = q('SELECT user_id, created_at FROM sessions WHERE token = ?').get(String(token));
    return r ? { userId: sid(r.user_id), at: r.created_at } : null;
  },
  create: (token, userId) => { q('INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)').run(token, nid(userId), Date.now()); },
  remove: (token) => { q('DELETE FROM sessions WHERE token = ?').run(String(token)); },
  removeUser: (userId) => { q('DELETE FROM sessions WHERE user_id = ?').run(nid(userId)); },
};

// ------------------------------------------------------------ Арена
function rowToResult(r) {
  return { userId: sid(r.user_id), name: r.name, score: r.score, solved: r.solved, total: r.total, host: sid(r.host_id),
           preset: r.preset, lang: r.lang, mode: r.mode, room: r.room, date: r.date };
}

function addResults(rows) {
  const ins = q(`INSERT INTO results (user_id, name, score, solved, total, host_id, preset, lang, mode, room, date)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  tx(() => {
    for (const r of rows) {
      ins.run(nid(r.userId), r.name, r.score || 0, r.solved || 0, r.total || 0, nid(r.host),
              r.preset || null, r.lang, r.mode || 'group', r.room, r.date || new Date().toISOString());
    }
  });
}

function globalTop(limit = 10, { preset = null, lang = null } = {}) {
  return q(`SELECT * FROM results
            WHERE (?1 IS NULL OR preset = ?1) AND (?2 IS NULL OR lang = ?2)
            ORDER BY score DESC, id ASC LIMIT ?3`).all(preset || null, lang || null, limit).map(rowToResult);
}

const resultsOf = (userId, limit = 30) =>
  q('SELECT * FROM results WHERE user_id = ? ORDER BY id DESC LIMIT ?').all(nid(userId), limit).map(rowToResult);
const resultsByHost = (userId) =>
  q('SELECT * FROM results WHERE host_id = ? ORDER BY id').all(nid(userId)).map(rowToResult);
function resultsByRooms(codes) {
  if (!codes.length) return [];
  return q(`SELECT * FROM results WHERE room IN (${codes.map(() => '?').join(',')}) ORDER BY id`).all(...codes.map(String)).map(rowToResult);
}

function addDuel(d) {
  tx(() => {
    const { lastInsertRowid } = q('INSERT INTO duels (date, lang, room, winner_name, winner_id) VALUES (?, ?, ?, ?, ?)')
      .run(d.date, d.lang, d.room, d.winner || null, nid(d.winnerId));
    const ins = q('INSERT INTO duel_players (duel_id, seat, user_id, name, score, is_bot) VALUES (?, ?, ?, ?, ?, ?)');
    d.players.forEach((p, i) => ins.run(lastInsertRowid, i + 1, p.bot ? null : nid(p.userId), p.name, p.score || 0, p.bot ? 1 : 0));
  });
}

/** Собрать дуэли вместе с игроками в прежний формат { date, lang, room, winner, winnerId, players: [...] }. */
function loadDuels(rows) {
  if (!rows.length) return [];
  const players = q(`SELECT * FROM duel_players WHERE duel_id IN (${rows.map(() => '?').join(',')}) ORDER BY duel_id, seat`)
    .all(...rows.map((r) => r.id));
  return rows.map((r) => ({
    id: r.id, date: r.date, lang: r.lang, room: r.room, winner: r.winner_name, winnerId: sid(r.winner_id),
    players: players.filter((p) => p.duel_id === r.id).map((p) => ({ userId: sid(p.user_id), name: p.name, score: p.score, bot: !!p.is_bot })),
  }));
}

function duelStats(userId) {
  const r = q(`SELECT COUNT(*) AS games,
                      SUM(d.winner_id = ?1) AS wins,
                      SUM(d.winner_name IS NULL) AS draws
               FROM duel_players p JOIN duels d ON d.id = p.duel_id
               WHERE p.user_id = ?1`).get(nid(userId));
  const games = r.games || 0; const wins = r.wins || 0; const draws = r.draws || 0;
  return { wins, losses: games - wins - draws, draws, games };
}

const duelsOf = (userId, limit = 20) => loadDuels(q(`SELECT d.* FROM duels d
  WHERE d.id IN (SELECT duel_id FROM duel_players WHERE user_id = ?) ORDER BY d.id DESC LIMIT ?`).all(nid(userId), limit));

/** Рейтинг дуэлянтов: победы, поражения (боты не учитываются). */
function duelTop(limit = 10, lang = null) {
  return q(`SELECT MAX(p.name) AS name,
                   SUM(d.winner_name = p.name) AS wins,
                   SUM(d.winner_name IS NOT NULL AND d.winner_name <> p.name) AS losses,
                   SUM(d.winner_name IS NULL) AS draws,
                   COUNT(*) AS games
            FROM duel_players p JOIN duels d ON d.id = p.duel_id
            WHERE p.is_bot = 0 AND (?1 IS NULL OR d.lang = ?1)
            GROUP BY COALESCE(CAST(p.user_id AS TEXT), LOWER(p.name))
            ORDER BY wins DESC, losses ASC, games DESC
            LIMIT ?2`).all(lang || null, limit)
    .map((r) => ({ name: r.name, wins: r.wins || 0, losses: r.losses || 0, draws: r.draws || 0, games: r.games }));
}

// ------------------------------------------------------------ Академия
/**
 * Прогресс в прежнем формате:
 *   { xp, langs: { python: { xp, lessons: {key: value}, quiz: {...}, tasks: {...}, ... } } }
 * Объект собирается из строк таблицы progress и только для чтения:
 * изменения вносятся через award() и mark().
 */
function getProgress(userId) {
  const rows = q('SELECT lang, kind, item_key, value, xp FROM progress WHERE user_id = ?').all(nid(userId));
  const p = { xp: 0, langs: {} };
  for (const r of rows) {
    const L = p.langs[r.lang] || (p.langs[r.lang] = emptyLang());
    if (r.item_key !== '__migrated_xp') L[r.kind][r.item_key] = r.value;
    L.xp += r.xp;
    p.xp += r.xp;
  }
  return p;
}
function emptyLang() {
  const L = { xp: 0 };
  for (const k of KINDS) L[k] = {};
  return L;
}

function ensureProgress(userId, lang) {
  const p = getProgress(userId);
  if (lang && !p.langs[lang]) p.langs[lang] = emptyLang();
  return p;
}

/** Отметить достижение; XP начисляется только один раз. Возвращает начисленный XP. */
function award(userId, lang, kind, key, xp) {
  const { changes } = q(`INSERT OR IGNORE INTO progress (user_id, lang, kind, item_key, value, xp)
                         VALUES (?, ?, ?, ?, ?, ?)`).run(nid(userId), lang, kind, String(key), Date.now(), xp);
  return changes ? xp : 0;
}

/** Служебные отметки без XP (запуски примеров, попытки, блокировки квиза). */
function mark(userId, lang, kind, key, value) {
  q(`INSERT INTO progress (user_id, lang, kind, item_key, value, xp) VALUES (?, ?, ?, ?, ?, 0)
     ON CONFLICT (user_id, lang, kind, item_key) DO UPDATE SET value = excluded.value`)
    .run(nid(userId), lang, kind, String(key), Number(value) || 0);
}

const resetProgress = (userId) => { q('DELETE FROM progress WHERE user_id = ?').run(nid(userId)); };

function courseTop(limit = 10, lang = null) {
  return q(`SELECT u.name, SUM(p.xp) AS xp
            FROM progress p JOIN users u ON u.id = p.user_id
            WHERE u.role = 'student' AND (?1 IS NULL OR p.lang = ?1)
            GROUP BY u.id HAVING SUM(p.xp) > 0
            ORDER BY xp DESC LIMIT ?2`).all(lang || null, limit)
    .map((r) => ({ name: r.name, xp: r.xp }));
}

function counts() {
  const n = (t) => q(`SELECT COUNT(*) AS n FROM ${t}`).get().n;
  return { users: n('users'), results: n('results'), duels: n('duels'), sessions: n('sessions') };
}

/** Для совместимости: в SQLite каждая запись сохраняется сразу. */
function save() {}

module.exports = {
  users, sessions, save,
  addResults, globalTop, resultsOf, resultsByRooms, resultsByHost, addDuel, duelTop, duelStats, duelsOf,
  getProgress, ensureProgress, award, mark, resetProgress, courseTop, counts,
};
