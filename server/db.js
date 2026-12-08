/**
 * Подключение к базе данных SQLite (файл data/codebattle.db).
 *
 * SQLite встроена в Node.js 22.13+ (модуль node:sqlite), поэтому ничего
 * устанавливать не нужно: ни СУБД, ни npm-пакетов. Таблицы создаются
 * из db/schema.sql при каждом запуске (CREATE TABLE IF NOT EXISTS).
 *
 * Если рядом лежит старый data/db.json (версии до перехода на БД),
 * его данные один раз переносятся в базу.
 */
const fs = require('fs');
const path = require('path');

// node:sqlite пока помечен как experimental: скрываем только это предупреждение
const emitWarning = process.emitWarning;
process.emitWarning = (w, ...a) => (String(w).includes('SQLite') ? undefined : emitWarning.call(process, w, ...a));

let DatabaseSync;
try {
  ({ DatabaseSync } = require('node:sqlite'));
} catch {
  console.error(`\n  ✗ Для базы данных нужен Node.js 22.13 или новее (сейчас ${process.version}).`);
  console.error('    Скачайте LTS-версию: https://nodejs.org\n');
  process.exit(1);
}

const ROOT = path.join(__dirname, '..');
const FILE = process.env.DB_FILE || path.join(ROOT, 'data', 'codebattle.db');
const LEGACY_JSON = path.join(ROOT, 'data', 'db.json');

if (FILE !== ':memory:') fs.mkdirSync(path.dirname(FILE), { recursive: true });
const db = new DatabaseSync(FILE);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
db.exec(fs.readFileSync(path.join(ROOT, 'db', 'schema.sql'), 'utf8'));

/** Выполнить fn внутри транзакции (всё или ничего). */
function tx(fn) {
  db.exec('BEGIN');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}

/** Разовый перенос данных из старого JSON-хранилища. */
function migrateLegacyJson() {
  if (process.env.DB_FILE || !fs.existsSync(LEGACY_JSON)) return;
  if (db.prepare('SELECT COUNT(*) AS n FROM users').get().n > 0) return;
  let old;
  try { old = JSON.parse(fs.readFileSync(LEGACY_JSON, 'utf8')); } catch { return; }
  const id = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
  tx(() => {
    const addUser = db.prepare(`INSERT INTO users (id, email, name, group_name, pass_hash, salt, role, blocked, created_at, last_seen)
                                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    for (const u of Object.values(old.users || {})) {
      addUser.run(id(u.id), u.email, u.name, u.group || '', u.pass, u.salt, u.role || 'student', u.blocked ? 1 : 0, u.createdAt || Date.now(), u.lastSeen || null);
    }
    const known = new Set(db.prepare('SELECT id FROM users').all().map((r) => r.id));
    const ref = (v) => (known.has(id(v)) ? id(v) : null);

    const addSession = db.prepare('INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)');
    for (const [t, s] of Object.entries(old.sessions || {})) if (ref(s.userId)) addSession.run(t, id(s.userId), s.at || Date.now());

    const addProgress = db.prepare('INSERT OR IGNORE INTO progress (user_id, lang, kind, item_key, value, xp) VALUES (?, ?, ?, ?, ?, ?)');
    for (const [uid, p] of Object.entries(old.progress || {})) {
      if (!ref(uid)) continue;
      for (const [lang, L] of Object.entries(p.langs || {})) {
        for (const kind of ['lessons', 'quiz', 'tasks', 'examples', 'quizLock', 'quizTries', 'attempts']) {
          // XP за пункт в JSON не хранился — переносим общий XP языка на первую запись
          for (const [key, value] of Object.entries(L[kind] || {})) addProgress.run(id(uid), lang, kind, key, Number(value) || 0, 0);
        }
        if (L.xp) addProgress.run(id(uid), lang, 'lessons', '__migrated_xp', 0, L.xp);
      }
    }

    const addResult = db.prepare(`INSERT INTO results (user_id, name, score, solved, total, host_id, preset, lang, mode, room, date)
                                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    for (const r of old.results || []) {
      addResult.run(ref(r.userId), r.name, r.score || 0, r.solved || 0, r.total || 0, ref(r.host), r.preset || null, r.lang, r.mode || 'group', r.room, r.date);
    }
    const addDuel = db.prepare('INSERT INTO duels (date, lang, room, winner_name, winner_id) VALUES (?, ?, ?, ?, ?)');
    const addPlayer = db.prepare('INSERT INTO duel_players (duel_id, seat, user_id, name, score, is_bot) VALUES (?, ?, ?, ?, ?, ?)');
    for (const d of old.duels || []) {
      const { lastInsertRowid } = addDuel.run(d.date, d.lang, d.room, d.winner || null, ref(d.winnerId));
      (d.players || []).forEach((p, i) => addPlayer.run(lastInsertRowid, i + 1, ref(p.userId), p.name, p.score || 0, p.bot ? 1 : 0));
    }
  });
  fs.renameSync(LEGACY_JSON, LEGACY_JSON + '.migrated');
  console.log('  ↪ Данные из data/db.json перенесены в базу data/codebattle.db');
}
migrateLegacyJson();

module.exports = { db, tx, FILE };
