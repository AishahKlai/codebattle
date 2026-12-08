-- CodeBattle — схема базы данных (SQLite).
-- Этот файл выполняет сервер при запуске (server/db.js), поэтому таблицы
-- создаются автоматически. Файл базы: data/codebattle.db
--
--   users ──< sessions          аккаунты и токены входа
--   users ──< progress          прогресс Академии (уроки, квизы, задачи, XP)
--   users ──< results           итоги участников в битвах Арены
--   duels ──< duel_players      дуэли 1 на 1 и их участники

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  email       TEXT    NOT NULL UNIQUE,          -- вход по email
  name        TEXT    NOT NULL,
  group_name  TEXT    NOT NULL DEFAULT '',
  pass_hash   TEXT    NOT NULL,                 -- scrypt(пароль, соль), сам пароль не хранится
  salt        TEXT    NOT NULL,
  role        TEXT    NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'teacher', 'admin')),
  blocked     INTEGER NOT NULL DEFAULT 0 CHECK (blocked IN (0, 1)),
  created_at  INTEGER NOT NULL,                 -- время в миллисекундах (Date.now())
  last_seen   INTEGER
);

CREATE TABLE IF NOT EXISTS sessions (           -- токены входа (действуют 30 дней)
  token       TEXT    PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);

-- ---------------------------------------------------------------- Академия
-- Одна строка = одно достижение или служебная отметка.
--   lessons / quiz / tasks       — пройдено (xp > 0, начисляется один раз)
--   examples                     — запущен пример из урока
--   quizTries / attempts         — счётчики попыток (value = число)
--   quizLock                     — квиз заблокирован до момента value
CREATE TABLE IF NOT EXISTS progress (
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lang        TEXT    NOT NULL CHECK (lang IN ('python', 'cpp', 'java')),
  kind        TEXT    NOT NULL CHECK (kind IN ('lessons', 'quiz', 'tasks', 'examples', 'quizLock', 'quizTries', 'attempts')),
  item_key    TEXT    NOT NULL,                 -- id темы / 'тема:номер вопроса' / id задачи
  value       INTEGER NOT NULL,                 -- время выполнения или счётчик
  xp          INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, lang, kind, item_key)
);

-- ---------------------------------------------------------------- Арена
CREATE TABLE IF NOT EXISTS results (            -- итог участника в битве (групповая, соло, дуэль)
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
  name        TEXT    NOT NULL,
  score       INTEGER NOT NULL,
  solved      INTEGER NOT NULL,
  total       INTEGER NOT NULL,
  host_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,   -- преподаватель-организатор
  preset      TEXT,
  lang        TEXT    NOT NULL,
  mode        TEXT    NOT NULL CHECK (mode IN ('group', 'solo', 'duel')),
  room        TEXT    NOT NULL,                 -- код комнаты из 5 символов
  date        TEXT    NOT NULL                  -- ISO-дата окончания битвы
);
CREATE INDEX IF NOT EXISTS idx_results_user  ON results (user_id);
CREATE INDEX IF NOT EXISTS idx_results_host  ON results (host_id);
CREATE INDEX IF NOT EXISTS idx_results_score ON results (score DESC);

CREATE TABLE IF NOT EXISTS duels (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  date        TEXT    NOT NULL,
  lang        TEXT    NOT NULL,
  room        TEXT    NOT NULL,
  winner_name TEXT,                             -- NULL = ничья
  winner_id   INTEGER REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS duel_players (
  duel_id     INTEGER NOT NULL REFERENCES duels(id) ON DELETE CASCADE,
  seat        INTEGER NOT NULL,                 -- 1 или 2
  user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,   -- NULL у бота
  name        TEXT    NOT NULL,
  score       INTEGER NOT NULL,
  is_bot      INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (duel_id, seat)
);
CREATE INDEX IF NOT EXISTS idx_duel_players_user ON duel_players (user_id);
