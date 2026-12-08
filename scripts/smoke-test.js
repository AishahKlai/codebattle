/**
 * Интеграционный тест (поднимает сервер и играет за нескольких пользователей,
 * как будто это разные компьютеры):
 *   1. Аккаунты: регистрация, вход, неверный пароль, роли.
 *   2. Академия: нельзя перескочить тему; теория → квиз → практика; блокировка после ошибки.
 *   3. Дуэль двух студентов через матчмейкинг, бот, приватная дуэль.
 *   4. Групповая битва на C++ от преподавателя (студент создать не может).
 *   5. Панель преподавателя и админ-панель (роли, блокировка).
 * Запуск: npm test
 */
process.env.PORT = process.env.PORT || '3999';
process.env.DB_FILE = require('path').join(require('os').tmpdir(), `codebattle-test-${Date.now()}.db`);
require('../server/server');
const { BY_ID, variant, LESSONS, PRACTICE } = require('../server/tasks');

const URL = `ws://localhost:${process.env.PORT}/ws`;
let failures = 0;
const check = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function throws(p) { try { await p; return null; } catch (e) { return e.message; } }

function client(label) {
  return new Promise((resolve) => {
    const ws = new WebSocket(URL);
    let seq = 0;
    const pending = new Map();
    const pushes = [];
    const waiters = [];
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.re) { const p = pending.get(m.re); pending.delete(m.re); m.ok ? p.res(m.d) : p.rej(new Error(m.error)); }
      else {
        pushes.push(m);
        for (const w of waiters.slice()) if (w.t === m.t) { waiters.splice(waiters.indexOf(w), 1); pushes.splice(pushes.indexOf(m), 1); w.res(m.d); break; }
      }
    };
    const call = (t, d = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, t, d })); });
    const wait = (t, ms = 15000) => {
      const got = pushes.findIndex((m) => m.t === t);
      if (got >= 0) return Promise.resolve(pushes.splice(got, 1)[0].d);
      return new Promise((res, rej) => {
        const w = { t, res };
        waiters.push(w);
        setTimeout(() => { if (waiters.includes(w)) { waiters.splice(waiters.indexOf(w), 1); rej(new Error(`нет события ${t} у ${label}`)); } }, ms);
      });
    };
    ws.onopen = () => resolve({ ws, call, wait, pushes, label });
  });
}
async function login(label, email, password) {
  const c = await client(label);
  const r = await c.call('auth_login', { email, password });
  c.user = r.user; c.token = r.token;
  return c;
}

/** Пройти текущее задание битвы: правильно (good) или с ошибкой. */
async function play(c, lang, good) {
  let r;
  try { r = await c.call('task'); } catch (e) { if (/завершена/.test(e.message)) return { done: true }; throw e; }
  if (r.done) return { done: true };
  const t = BY_ID.get(r.task.id);
  if (t.type === 'quiz') return { type: 'quiz', res: await c.call('answer', { option: good ? t.correct : (t.correct + 1) % t.options.length }) };
  if (t.type === 'debug') {
    const v = variant(t, lang);
    await c.call('pinpoint', { line: v.bugLines[0] });
    if (!good) await c.call('submit', { code: v.code });
    return { type: 'debug', res: await c.call('submit', { code: v.fix }) };
  }
  if (good) return { type: t.type, res: await c.call('submit', { code: t.solutions[lang] }) };
  await c.call('submit', { code: r.task.code });
  return { type: t.type, res: await c.call('skip') };
}

(async () => {
  await sleep(300);

  // ================================================================ 1. Аккаунты
  const guest = await client('guest');
  check(!!(await throws(guest.call('course_overview', { lang: 'python' }))), 'без входа Академия недоступна');
  check(!!(await throws(guest.call('duel_find', { lang: 'python' }))), 'без входа Арена недоступна');
  const reg = await guest.call('auth_register', { email: 'new@test.kz', name: 'Новичок', password: 'secret1' });
  check(reg.user.role === 'student' && !!reg.token, 'регистрация по email → роль «студент»');
  check(/уже зарегистрирован/.test(await throws(guest.call('auth_register', { email: 'new@test.kz', name: 'X2', password: 'secret1' }))), 'повторный email отклонён');
  check(/Неверный/.test(await throws(guest.call('auth_login', { email: 'new@test.kz', password: 'wrong!!' }))), 'неверный пароль отклонён');
  const again = await client('again');
  const res = await again.call('auth_resume', { token: reg.token });
  check(res.user && res.user.email === 'new@test.kz', 'вход восстанавливается по токену (перезагрузка / другой компьютер)');

  // ================================================================ 2. Академия — честное прохождение
  const s = await login('student', 'student@codebattle.kz', 'student123');
  const lang = 'python';
  const o = await s.call('course_overview', { lang });
  check(o.topics[0].locked === false && o.topics[1].locked === true && o.topics[13].locked === true, 'открыта только тема 1, остальные закрыты');
  check(/закрыта/.test(await throws(s.call('course_topic', { lang, topic: 'oop' }))), 'перейти сразу к теме 14 нельзя');
  const t1 = await s.call('course_topic', { lang, topic: 'intro' });
  check(t1.quiz.length === 0, 'вопросы квиза не выдаются, пока не изучена теория');
  check(/примеры/.test(await throws(s.call('course_lesson_done', { lang, topic: 'intro' }))), '«Я изучил теорию» не засчитывается без запуска примеров');
  check(/Практика/.test(await throws(s.call('course_task', { lang, id: 'p-hello' }))), 'задачи закрыты до квиза');
  for (let i = 0; i < t1.sections.length; i++) await s.call('course_exec', { lang, code: t1.sections[i].code, input: t1.sections[i].input, topic: 'intro', example: i });
  check((await s.call('course_lesson_done', { lang, topic: 'intro' })).xp === 10, 'все примеры запущены → теория засчитана (+10 XP)');
  const t1b = await s.call('course_topic', { lang, topic: 'intro' });
  check(t1b.quiz.length === 3 && t1b.quiz[0].options[0].id !== undefined, 'квиз открыт, варианты перемешаны (с id)');
  const q0 = BY_ID.get(t1b.quiz[0].id);
  const wrong = await s.call('course_quiz', { lang, id: q0.id, option: (q0.correct + 1) % q0.options.length });
  check(!wrong.correct && wrong.lockMs > 0 && wrong.correctIndex === undefined, 'неверный ответ: правильный не раскрывается, вопрос заблокирован');
  check(/ответить снова/.test(await throws(s.call('course_quiz', { lang, id: q0.id, option: q0.correct }))), 'перебор вариантов подряд не работает (пауза 20 с)');
  for (const q of t1b.quiz.slice(1)) { const b = BY_ID.get(q.id); await s.call('course_quiz', { lang, id: q.id, option: b.correct }); }
  check(/Практика/.test(await throws(s.call('course_task', { lang, id: 'p-hello' }))), 'практика закрыта, пока хотя бы один вопрос не решён');
  // «перематываем» блокировку, чтобы не ждать 20 секунд в тесте
  require('../server/store').mark(s.user.id, lang, 'quizLock', 'intro:0', 0);
  const right = await s.call('course_quiz', { lang, id: q0.id, option: q0.correct });
  check(right.correct && right.xp === 2, 'со второй попытки — меньше XP (2 вместо 5)');
  const bad = await s.call('course_submit', { lang, id: 'p-hello', code: 'print("hi")' });
  check(bad.verdict === 'Wrong Answer', 'неверное решение не принимается');
  for (const t of PRACTICE.intro) check((await s.call('course_submit', { lang, id: t.id, code: t.solutions[lang] })).verdict === 'Accepted', `задача «${t.title}» принята`);
  const o2 = await s.call('course_overview', { lang });
  check(o2.topics[0].progress.complete && !o2.topics[1].locked && o2.topics[2].locked, 'тема 1 пройдена → открылась только тема 2');
  const ex = await s.call('course_exec', { lang: 'cpp', code: '#include <iostream>\nint main(){std::cout<<"ok";}' });
  check(ex.stdout === 'ok', 'C++ компилируется и запускается');
  const jx = await s.call('course_exec', { lang: 'java', code: 'public class Main{public static void main(String[] a){System.out.print("ok");}}' });
  check(jx.stdout === 'ok', 'Java компилируется и запускается');

  // ================================================================ 3. Дуэль: два студента («два компьютера»)
  const a = await login('Данияр', 'student@codebattle.kz', 'student123');
  const b = await login('Аружан', 'student2@codebattle.kz', 'student123');
  const wa = await a.call('duel_find', { lang });
  check(wa.waiting === true, 'Данияр встал в очередь поиска соперника');
  const wb = await b.call('duel_find', { lang });
  check(wb.waiting === false && wb.room.mode === 'duel', `Аружан сразу нашла соперника → комната ${wb.room.code}`);
  await a.wait('duel_joined');
  const matched = await a.wait('matched');
  check(matched.rows.length === 2 && matched.rows.every((r) => r.userId), 'оба игрока привязаны к аккаунтам');
  const started = await b.wait('started', 8000);
  check(started.state === 'running', 'дуэль началась автоматически, без преподавателя');
  let ad = false, bd = false, g = 0;
  while ((!ad || !bd) && g++ < 20) {
    if (!ad) ad = !!(await play(a, lang, true)).done;
    if (!bd) bd = !!(await play(b, lang, false)).done;
  }
  const ended = await a.wait('ended', 10000);
  check(ended.winner === 'Данияр', `победитель: ${ended.winner} (${ended.rows.map((r) => `${r.name} ${r.score}`).join(' vs ')})`);
  const prof = await a.call('profile_get');
  check(prof.duels.wins === 1 && prof.duelHistory.length === 1, 'победа видна в профиле');
  const c = await login('bot-test', 'student2@codebattle.kz', 'student123');
  await c.call('duel_bot', { lang: 'java' });
  const mb = await c.wait('matched');
  check(mb.rows.some((r) => r.bot), 'дуэль с ботом работает');

  // ================================================================ 4. Групповая битва
  check(/преподаватель/.test(await throws(a.call('create_room', { preset: 'classic', lang: 'cpp' }))), 'студент не может создать групповую битву');
  const teacher = await login('teacher', 'teacher@codebattle.kz', 'teacher123');
  const created = await teacher.call('create_room', { preset: 'classic', lang: 'cpp' });
  const code = created.room.code;
  check(created.room.lang === 'cpp', `преподаватель создал комнату ${code} на C++`);
  const p1 = await login('p1', 'student@codebattle.kz', 'student123');
  const p2 = await login('p2', 'new@test.kz', 'secret1');
  await p1.call('join', { code });
  await p2.call('join', { code });
  await teacher.call('start');
  await p1.wait('started');
  for (let i = 0; i < 3; i++) { await play(p1, 'cpp', true); await play(p2, 'cpp', i !== 0); }
  await teacher.call('end');
  const hostEnd = await teacher.wait('ended');
  check(hostEnd.rows[0].score > 0 && hostEnd.analytics.length === created.room.totalTasks, `лидер ${hostEnd.rows[0].name}: ${hostEnd.rows[0].score}, аналитика по заданиям`);

  // ================================================================ 5. Панели
  const students = await teacher.call('teacher_students', {});
  const dan = students.find((x) => x.email === 'student@codebattle.kz');
  check(dan && dan.langs.python.topicsDone === 1 && dan.duels.wins === 1, 'преподаватель видит прогресс и дуэли студента');
  const det = await teacher.call('teacher_student', { id: dan.id });
  check(det.progress.langs.python.topics[0].complete && det.progress.langs.python.topics[0].attempts >= 3, 'детально: тема 1 пройдена, видны попытки');
  const rooms = await teacher.call('teacher_rooms');
  check(rooms.past.some((r) => r.room === code), 'итоги групповой битвы в кабинете преподавателя');
  check(/прав/.test(await throws(a.call('teacher_students', {}))), 'студенту панель преподавателя недоступна');
  check(/прав/.test(await throws(teacher.call('admin_users', {}))), 'преподавателю админ-панель недоступна');
  const admin = await login('admin', 'admin@codebattle.kz', 'admin123');
  const st = await admin.call('admin_stats');
  check(st.users >= 5 && st.byRole.admin === 1, `админ: ${st.users} пользователей, дуэлей ${st.duels}`);
  const nu = (await admin.call('admin_users', { q: 'new@test.kz' }))[0];
  await admin.call('admin_set_role', { id: nu.id, role: 'teacher' });
  const nt = await login('newteacher', 'new@test.kz', 'secret1');
  check(nt.user.role === 'teacher', 'админ назначил преподавателя');
  await admin.call('admin_block', { id: nu.id, blocked: true });
  check(/заблокирован/.test(await throws((await client('x')).call('auth_login', { email: 'new@test.kz', password: 'secret1' }))), 'заблокированный пользователь не может войти');
  check(/самого себя/.test(await throws(admin.call('admin_block', { id: admin.user.id, blocked: true }))), 'админ не может заблокировать сам себя');

  console.log(failures ? `\n${failures} ошибок ❌` : '\nВсе проверки пройдены ✅');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('✗ Тест упал:', e); process.exit(1); });
