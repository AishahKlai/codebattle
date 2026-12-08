/**
 * Аккаунты: вход по email и паролю, роли.
 *   student — Академия, Арена, свой профиль
 *   teacher — + панель преподавателя: групповые битвы, прогресс студентов
 *   admin   — + админ-панель: пользователи, роли, блокировка, статистика
 *
 * Пароли хранятся только в виде scrypt-хеша с солью. Вход — токен сессии.
 */
const crypto = require('crypto');
const store = require('./store');

class AuthError extends Error {}
const fail = (m) => { throw new AuthError(m); };

const ROLES = ['student', 'teacher', 'admin'];
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,100}\.[^\s@]{2,20}$/;
const SESSION_DAYS = 30;

const hash = (password, salt) => crypto.scryptSync(String(password), salt, 32).toString('hex');
const clean = (s, n = 24) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

function publicUser(u) {
  if (!u) return null;
  return { id: u.id, email: u.email, name: u.name, role: u.role, group: u.group || '', createdAt: u.createdAt, lastSeen: u.lastSeen, blocked: !!u.blocked };
}

function newSession(user) {
  const token = crypto.randomBytes(24).toString('hex');
  store.sessions.create(token, user.id);
  store.users.update(user.id, { lastSeen: Date.now() });
  return { token, user: publicUser(user) };
}

function createUser({ email, name, password, role = 'student', group = '' }) {
  email = String(email || '').trim().toLowerCase();
  name = clean(name);
  if (!EMAIL_RE.test(email)) fail('Введите корректный email, например name@mail.kz');
  if (!name || name.length < 2) fail('Имя — минимум 2 символа');
  if (String(password || '').length < 6) fail('Пароль — минимум 6 символов');
  if (!ROLES.includes(role)) fail('Неизвестная роль');
  if (store.users.byEmail(email)) fail('Пользователь с таким email уже зарегистрирован');
  const salt = crypto.randomBytes(16).toString('hex');
  return store.users.create({ email, name, role, group: clean(group, 20), salt, pass: hash(password, salt) });
}

function register(d) {
  // Регистрироваться можно только как студент. Преподавателя назначает админ.
  const u = createUser({ email: d.email, name: d.name, password: d.password, group: d.group, role: 'student' });
  return newSession(u);
}

function login(d) {
  const u = store.users.byEmail(String(d.email || '').trim());
  if (!u || hash(d.password || '', u.salt) !== u.pass) fail('Неверный email или пароль');
  if (u.blocked) fail('Аккаунт заблокирован администратором');
  return newSession(u);
}

/** Вернуть пользователя по токену (или null). */
function resume(token) {
  const s = token && store.sessions.get(String(token));
  if (!s) return null;
  if (Date.now() - s.at > SESSION_DAYS * 86400000) { store.sessions.remove(token); return null; }
  const u = store.users.get(s.userId);
  if (!u || u.blocked) return null;
  return u;
}

function logout(token) { if (token) store.sessions.remove(String(token)); }

function changePassword(user, oldPass, newPass) {
  if (hash(oldPass || '', user.salt) !== user.pass) fail('Старый пароль неверный');
  if (String(newPass || '').length < 6) fail('Новый пароль — минимум 6 символов');
  const salt = crypto.randomBytes(16).toString('hex');
  store.users.update(user.id, { salt, pass: hash(newPass, salt) });
}

/** Демо-аккаунты для защиты и проверки на двух компьютерах. */
const DEMO = [
  { email: 'admin@codebattle.kz', password: 'admin123', name: 'Администратор', role: 'admin' },
  { email: 'teacher@codebattle.kz', password: 'teacher123', name: 'Асель Нурлановна', role: 'teacher' },
  { email: 'student@codebattle.kz', password: 'student123', name: 'Данияр', role: 'student', group: 'ИС-21' },
  { email: 'student2@codebattle.kz', password: 'student123', name: 'Аружан', role: 'student', group: 'ИС-21' },
];
function seed() {
  for (const d of DEMO) if (!store.users.byEmail(d.email)) createUser(d);
}

module.exports = { AuthError, ROLES, register, login, resume, logout, changePassword, createUser, publicUser, seed, DEMO };
