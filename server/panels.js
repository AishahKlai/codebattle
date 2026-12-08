/**
 * Аккаунты и панели по ролям.
 *   auth_*     — регистрация, вход, выход, восстановление сессии
 *   profile_*  — личный кабинет студента (любая роль)
 *   teacher_*  — панель преподавателя (teacher, admin)
 *   admin_*    — админ-панель (admin)
 */
const auth = require('./auth');
const store = require('./store');
const judge = require('./judge');
const { summary } = require('./courses');
const { ALL, TOPICS, LANG_KEYS, LANG_NAME } = require('./tasks');

class PanelError extends Error {}
const fail = (m) => { throw new PanelError(m); };

let rooms = new Map();
function setRooms(r) { rooms = r; }

function need(ws, ...roles) {
  if (!ws.user) fail('Войдите в аккаунт');
  const u = store.users.get(ws.user.id);
  if (!u || u.blocked) { ws.user = null; fail('Сессия недействительна, войдите снова'); }
  ws.user = u;
  if (roles.length && !roles.includes(u.role)) fail('Недостаточно прав');
  return u;
}
const wrap = (fn) => (ws, d) => {
  try { return fn(ws, d || {}); } catch (e) {
    if (e instanceof auth.AuthError) throw new PanelError(e.message);
    throw e;
  }
};

function studentRow(u) {
  const s = summary(u.id);
  const d = store.duelStats(u.id);
  return { ...auth.publicUser(u), xp: s.xp,
           langs: Object.fromEntries(LANG_KEYS.map((l) => [l, { xp: s.langs[l].xp, topicsDone: s.langs[l].topicsDone, tasks: s.langs[l].tasks, attempts: s.langs[l].attempts, current: s.langs[l].current }])),
           duels: d };
}

const handlers = {
  // ---------------------------------------------------------------- вход
  auth_register: wrap((ws, d) => { const r = auth.register(d); ws.user = store.users.get(r.user.id); ws.token = r.token; return r; }),
  auth_login: wrap((ws, d) => { const r = auth.login(d); ws.user = store.users.get(r.user.id); ws.token = r.token; return r; }),
  auth_resume(ws, d) {
    const u = auth.resume(d.token);
    if (!u) { ws.user = null; return { user: null }; }
    ws.user = u; ws.token = d.token;
    store.users.update(u.id, { lastSeen: Date.now() });
    return { user: auth.publicUser(u) };
  },
  auth_logout(ws) { auth.logout(ws.token); ws.user = null; ws.token = null; return true; },
  auth_demo() { return auth.DEMO.map(({ email, password, role, name }) => ({ email, password, role, name })); },

  // ---------------------------------------------------------------- профиль
  profile_get(ws) {
    const u = need(ws);
    const s = summary(u.id);
    return { user: auth.publicUser(u), progress: s, duels: store.duelStats(u.id),
             duelHistory: store.duelsOf(u.id, 10).map((d) => ({ date: d.date, lang: d.lang, winnerId: d.winnerId, winner: d.winner,
               players: d.players.map((p) => ({ name: p.name, score: p.score, bot: p.bot, me: p.userId === u.id })) })),
             battles: store.resultsOf(u.id, 10) };
  },
  profile_update: wrap((ws, d) => {
    const u = need(ws);
    const name = String(d.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 24);
    if (name.length < 2) fail('Имя — минимум 2 символа');
    store.users.update(u.id, { name, group: String(d.group || '').trim().slice(0, 20) });
    return auth.publicUser(store.users.get(u.id));
  }),
  profile_password: wrap((ws, d) => { auth.changePassword(need(ws), d.old, d.new); return true; }),

  // ---------------------------------------------------------------- преподаватель
  teacher_students(ws, d) {
    need(ws, 'teacher', 'admin');
    const q = String(d.q || '').toLowerCase();
    return store.users.all().filter((u) => u.role === 'student')
      .filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.includes(q) || (u.group || '').toLowerCase().includes(q))
      .map(studentRow).sort((a, b) => b.xp - a.xp);
  },
  teacher_student(ws, d) {
    need(ws, 'teacher', 'admin');
    const u = store.users.get(String(d.id));
    if (!u) fail('Студент не найден');
    return { user: auth.publicUser(u), progress: summary(u.id), duels: store.duelStats(u.id), battles: store.resultsOf(u.id, 15) };
  },
  /** Мои групповые битвы: активные комнаты и итоги прошедших. */
  teacher_rooms(ws) {
    const u = need(ws, 'teacher', 'admin');
    const active = [...rooms.values()].filter((r) => r.hostUserId === u.id && r.mode === 'group')
      .map((r) => ({ code: r.code, hostKey: r.hostKey, state: r.state, lang: r.lang, preset: r.preset.name, players: r.players.size, createdAt: r.createdAt }));
    const past = new Map();
    for (const r of store.resultsByHost(u.id)) {
      const g = past.get(r.room) || { room: r.room, lang: r.lang, preset: r.preset, date: r.date, players: [] };
      g.players.push({ name: r.name, score: r.score, solved: r.solved, total: r.total });
      past.set(r.room, g);
    }
    return { active, past: [...past.values()].map((g) => ({ ...g, players: g.players.sort((a, b) => b.score - a.score) }))
      .sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 20) };
  },

  // ---------------------------------------------------------------- админ
  admin_stats(ws) {
    need(ws, 'admin');
    const all = store.users.all();
    const byRole = { student: 0, teacher: 0, admin: 0 };
    all.forEach((u) => { byRole[u.role] = (byRole[u.role] || 0) + 1; });
    const live = [...rooms.values()];
    return {
      users: all.length, byRole, blocked: all.filter((u) => u.blocked).length,
      online: all.filter((u) => Date.now() - (u.lastSeen || 0) < 10 * 60000).length,
      ...store.counts(),
      rooms: { total: live.length, running: live.filter((r) => r.state === 'running').length, duels: live.filter((r) => r.mode === 'duel').length },
      languages: judge.languages().map((l) => ({ key: l.key, name: l.name, available: l.available, version: l.version })),
      content: { topics: TOPICS.length, quiz: ALL.quiz.length, debug: ALL.debug.length, race: ALL.race.length, boss: ALL.boss.length, practice: ALL.practice.length },
    };
  },
  admin_users(ws, d) {
    need(ws, 'admin');
    const q = String(d.q || '').toLowerCase();
    return store.users.all()
      .filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.includes(q))
      .filter((u) => !d.role || u.role === d.role)
      .map((u) => ({ ...auth.publicUser(u), xp: (store.getProgress(u.id) || { xp: 0 }).xp }))
      .sort((a, b) => Number(a.id) - Number(b.id));
  },
  admin_create: wrap((ws, d) => {
    need(ws, 'admin');
    return auth.publicUser(auth.createUser({ email: d.email, name: d.name, password: d.password, role: d.role, group: d.group }));
  }),
  admin_set_role(ws, d) {
    const me = need(ws, 'admin');
    const u = store.users.get(String(d.id));
    if (!u) fail('Пользователь не найден');
    if (!auth.ROLES.includes(d.role)) fail('Неизвестная роль');
    if (u.id === me.id && d.role !== 'admin') fail('Нельзя снять роль администратора с самого себя');
    store.users.update(u.id, { role: d.role });
    return auth.publicUser(store.users.get(u.id));
  },
  admin_block(ws, d) {
    const me = need(ws, 'admin');
    const u = store.users.get(String(d.id));
    if (!u) fail('Пользователь не найден');
    if (u.id === me.id) fail('Нельзя заблокировать самого себя');
    store.users.update(u.id, { blocked: !!d.blocked });
    if (d.blocked) store.sessions.removeUser(u.id);
    return auth.publicUser(store.users.get(u.id));
  },
  admin_reset_progress(ws, d) {
    need(ws, 'admin');
    if (!store.users.get(String(d.id))) fail('Пользователь не найден');
    store.resetProgress(String(d.id));
    return true;
  },
  admin_delete(ws, d) {
    const me = need(ws, 'admin');
    if (String(d.id) === me.id) fail('Нельзя удалить самого себя');
    if (!store.users.get(String(d.id))) fail('Пользователь не найден');
    store.users.remove(String(d.id));
    return true;
  },
};

module.exports = { handlers, PanelError, setRooms, LANG_NAME };
