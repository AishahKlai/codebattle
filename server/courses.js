/**
 * Академия: 14 тем × 3 языка. Прогресс привязан к аккаунту.
 *
 * Чтобы нельзя было «пролистать» курс или списать, правила проверяет СЕРВЕР:
 *   1. Темы открываются строго по порядку: тема N доступна, только когда тема N-1 пройдена полностью.
 *   2. Внутри темы: теория → квиз → практика.
 *      • Теорию нельзя просто «отметить»: нужно запустить каждый пример урока.
 *      • Квиз открывается после теории. Варианты ответов перемешиваются при каждом показе,
 *        после ошибки вопрос блокируется на 20 секунд, полный XP — только с первой попытки.
 *      • Задачи открываются после того, как ВСЕ вопросы квиза решены верно.
 *   3. Задача засчитывается только если решение проходит все тесты, включая скрытые.
 *      Количество попыток сохраняется — его видит преподаватель.
 * Преподаватель и админ видят все темы без ограничений.
 */
const crypto = require('crypto');
const { BY_ID, TOPICS, LESSONS, PRACTICE, LANG_KEYS, LANG_NAME, publicView, hintsOf } = require('./tasks');
const judge = require('./judge');
const store = require('./store');

class CourseError extends Error {}
const fail = (m) => { throw new CourseError(m); };

const XP = { lesson: 10, quizFirst: 5, quizRetry: 2 };
// Пауза после неверного ответа. Переопределяется только для симуляции ИИ-агентов (agents/run.js).
const QUIZ_LOCK_MS = Number(process.env.QUIZ_LOCK_MS) || 20000;

function lang(d) {
  if (!LANG_KEYS.includes(d.lang)) fail('Выберите язык: Python, C++ или Java');
  return d.lang;
}
function user(ws) {
  if (!ws.user) fail('Войдите в аккаунт');
  return ws.user;
}
const isStaff = (u) => u.role === 'teacher' || u.role === 'admin';
function topicOf(id) {
  const t = TOPICS.find((x) => x.id === id);
  if (!t) fail('Тема не найдена');
  return t;
}
function practiceTask(id) {
  const t = BY_ID.get(String(id || ''));
  if (!t || t.type !== 'practice') fail('Задача не найдена');
  return t;
}
function L(u, l) { return store.ensureProgress(u.id, l).langs[l]; }

async function guarded(ws, fn) {
  ws._busy = ws._busy || 0;
  if (ws._busy >= 2) fail('Подожди, предыдущий запуск ещё выполняется');
  ws._busy++;
  try { return await fn(); } finally { ws._busy--; }
}

// ------------------------------------------------------------ состояние темы
function topicState(Lp, topic) {
  const les = LESSONS.python[topic.id];
  const tasks = PRACTICE[topic.id] || [];
  const examplesTotal = les.sections.length;
  const examplesRun = Object.keys(Lp.examples).filter((k) => k.startsWith(`${topic.id}:`)).length;
  const lesson = !!Lp.lessons[topic.id];
  const quizTotal = les.quiz.length;
  const quiz = Object.keys(Lp.quiz).filter((k) => k.startsWith(`${topic.id}:`)).length;
  const solved = tasks.filter((t) => Lp.tasks[t.id]).length;
  const complete = lesson && quiz === quizTotal && solved === tasks.length;
  const total = 1 + quizTotal + tasks.length;
  const done = (lesson ? 1 : 0) + quiz + solved;
  return { lesson, examplesRun: Math.min(examplesRun, examplesTotal), examplesTotal, quiz, quizTotal,
           solved, tasksTotal: tasks.length, complete, pct: Math.round((100 * done) / total),
           quizOpen: lesson, tasksOpen: lesson && quiz === quizTotal };
}

function unlockedIndex(u, Lp) {
  if (isStaff(u)) return TOPICS.length - 1;
  let i = 0;
  while (i < TOPICS.length - 1 && topicState(Lp, TOPICS[i]).complete) i++;
  return i;
}

function requireTopic(u, l, topicId) {
  const Lp = L(u, l);
  const topic = topicOf(topicId);
  const idx = TOPICS.indexOf(topic);
  const open = unlockedIndex(u, Lp);
  if (idx > open) fail(`Тема «${topic.title}» закрыта. Сначала полностью пройди тему ${TOPICS[open].n}: «${TOPICS[open].title}»`);
  return { Lp, topic, st: topicState(Lp, topic), staff: isStaff(u) };
}

function rankOf(xp) {
  const ranks = [[0, 'Новичок'], [100, 'Стажёр'], [300, 'Junior'], [700, 'Middle'], [1200, 'Senior'], [1800, 'Архитектор']];
  let r = ranks[0][1];
  for (const [min, name] of ranks) if (xp >= min) r = name;
  return r;
}

/** Варианты ответа в случайном порядке; id = исходный индекс. */
function shuffledOptions(options) {
  const arr = options.map((text, id) => ({ id, text }));
  for (let i = arr.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}

/** Сводка прогресса пользователя (для профиля и панели преподавателя). */
function summary(userId) {
  const p = store.getProgress(userId);
  const out = { xp: p ? p.xp : 0, langs: {} };
  for (const l of LANG_KEYS) {
    const Lp = p && p.langs[l];
    if (!Lp) { out.langs[l] = { xp: 0, topicsDone: 0, tasks: 0, attempts: 0, rank: rankOf(0), current: TOPICS[0].title, topics: [] }; continue; }
    store.ensureProgress(userId, l);
    const topics = TOPICS.map((t) => ({ id: t.id, n: t.n, title: t.title, ...topicState(Lp, t),
      attempts: (PRACTICE[t.id] || []).reduce((s, x) => s + (Lp.attempts[x.id] || 0), 0) }));
    const done = topics.filter((t) => t.complete).length;
    out.langs[l] = { xp: Lp.xp, topicsDone: done, tasks: Object.keys(Lp.tasks).length,
                     attempts: Object.values(Lp.attempts).reduce((a, b) => a + b, 0), rank: rankOf(Lp.xp),
                     current: TOPICS[Math.min(done, TOPICS.length - 1)].title, topics };
  }
  return out;
}

const handlers = {
  course_overview(ws, d) {
    const u = user(ws); const l = lang(d);
    const Lp = L(u, l);
    const open = unlockedIndex(u, Lp);
    const topics = TOPICS.map((t, i) => ({ ...t, progress: topicState(Lp, t), locked: i > open }));
    return { lang: l, langName: LANG_NAME[l], topics, xp: Lp.xp, totalXp: store.getProgress(u.id).xp,
             rank: rankOf(Lp.xp), done: topics.filter((t) => t.progress.complete).length, top: store.courseTop(5, l), staff: isStaff(u) };
  },

  course_topic(ws, d) {
    const u = user(ws); const l = lang(d);
    const { Lp, topic, st } = requireTopic(u, l, d.topic);
    const les = LESSONS[l][topic.id];
    const idx = TOPICS.indexOf(topic);
    const open = unlockedIndex(u, Lp);
    return {
      lang: l, langName: LANG_NAME[l], topic,
      prev: TOPICS[idx - 1] || null, next: TOPICS[idx + 1] || null, nextLocked: idx + 1 > open || !st.complete && !isStaff(u),
      sections: les.sections.map((s, i) => ({ h: s.h, text: s.text, code: s.code, input: s.input || '', ran: !!Lp.examples[`${topic.id}:${i}`] })),
      // вопросы квиза отдаём только когда теория пройдена
      quiz: st.quizOpen || isStaff(u) ? les.quiz.map((q, i) => ({
        id: `c-${l}-${topic.id}-${i}`, question: q.q, code: q.code || null, options: shuffledOptions(q.options),
        answered: !!Lp.quiz[`${topic.id}:${i}`], lockedFor: Math.max(0, (Lp.quizLock[`${topic.id}:${i}`] || 0) - Date.now()),
      })) : [],
      tasks: (PRACTICE[topic.id] || []).map((t) => ({ id: t.id, title: t.title, description: t.description, xp: t.xp,
        solved: !!Lp.tasks[t.id], attempts: Lp.attempts[t.id] || 0 })),
      progress: st, staff: isStaff(u),
    };
  },

  /** Запуск примера из урока (засчитывается как «изучил пример»). */
  course_exec(ws, d) {
    const u = user(ws); const l = lang(d);
    return guarded(ws, async () => {
      const r = await judge.execCode(l, String(d.code || ''), String(d.input || ''));
      if (d.topic && Number.isInteger(d.example)) {
        const { topic } = requireTopic(u, l, d.topic);
        const n = LESSONS[l][topic.id].sections.length;
        if (d.example >= 0 && d.example < n && !r.fatal && !r.compile_error) store.mark(u.id, l, 'examples', `${topic.id}:${d.example}`, Date.now());
      }
      return r;
    });
  },

  course_lesson_done(ws, d) {
    const u = user(ws); const l = lang(d);
    const { topic, st } = requireTopic(u, l, d.topic);
    if (st.examplesRun < st.examplesTotal) fail(`Сначала запусти все примеры урока: ${st.examplesRun} из ${st.examplesTotal}`);
    return { xp: store.award(u.id, l, 'lessons', topic.id, XP.lesson) };
  },

  course_quiz(ws, d) {
    const u = user(ws); const l = lang(d);
    const q = BY_ID.get(String(d.id || ''));
    if (!q || q.type !== 'quiz' || q.lang !== l || !q.topic) fail('Вопрос не найден');
    const { Lp, st } = requireTopic(u, l, q.topic);
    if (!st.quizOpen && !isStaff(u)) fail('Сначала изучи теорию: запусти все примеры и нажми «Я изучил(а) теорию»');
    const i = q.id.split('-').pop();
    const key = `${q.topic}:${i}`;
    if (Lp.quiz[key]) return { correct: true, already: true, correctIndex: q.correct, explain: q.explain, xp: 0 };
    const lockedFor = (Lp.quizLock[key] || 0) - Date.now();
    if (lockedFor > 0) fail(`Подумай ещё: ответить снова можно через ${Math.ceil(lockedFor / 1000)} с`);
    const tries = (Lp.quizTries[key] || 0) + 1;
    store.mark(u.id, l, 'quizTries', key, tries);
    const correct = Number(d.option) === q.correct;
    if (!correct) {
      store.mark(u.id, l, 'quizLock', key, Date.now() + QUIZ_LOCK_MS);
      // правильный ответ НЕ показываем — иначе его можно просто запомнить
      return { correct: false, lockMs: QUIZ_LOCK_MS, tries };
    }
    const xp = store.award(u.id, l, 'quiz', key, tries === 1 ? XP.quizFirst : XP.quizRetry);
    return { correct: true, correctIndex: q.correct, explain: q.explain, xp, tries };
  },

  course_task(ws, d) {
    const u = user(ws); const l = lang(d);
    const t = practiceTask(d.id);
    const { Lp, topic, st } = requireTopic(u, l, t.topic);
    if (!st.tasksOpen && !isStaff(u)) fail('Практика откроется, когда ты верно ответишь на все вопросы квиза этой темы');
    const list = PRACTICE[topic.id];
    return { task: publicView(t.id, l), hints: hintsOf(t, l), topic, index: list.findIndex((x) => x.id === t.id),
             total: list.length, solved: !!Lp.tasks[t.id], attempts: Lp.attempts[t.id] || 0 };
  },

  course_run(ws, d) {
    const u = user(ws); const l = lang(d);
    const t = practiceTask(d.id);
    const { st } = requireTopic(u, l, t.topic);
    if (!st.tasksOpen && !isStaff(u)) fail('Практика этой темы ещё закрыта');
    return guarded(ws, () => judge.testCode(l, String(d.code || ''), t.tests.filter((x) => !x.hidden)));
  },

  async course_submit(ws, d) {
    const u = user(ws); const l = lang(d);
    const t = practiceTask(d.id);
    const { Lp, st } = requireTopic(u, l, t.topic);
    if (!st.tasksOpen && !isStaff(u)) fail('Практика этой темы ещё закрыта');
    const res = await guarded(ws, () => judge.testCode(l, String(d.code || ''), t.tests));
    store.mark(u.id, l, 'attempts', t.id, (Lp.attempts[t.id] || 0) + 1);
    const accepted = !!res.results && res.passed === res.total;
    const verdict = res.fatal ? 'Runtime Error' : res.compile_error ? 'Compile Error' : accepted ? 'Accepted' : 'Wrong Answer';
    const out = { verdict, ...res };
    if (out.results) {
      out.results = out.results.map((r, i) => (t.tests[i].hidden
        ? { hidden: true, ok: r.ok, ms: r.ms, error: r.error ? { type: r.error.type, message: r.ok ? '' : 'скрытый тест', line: r.error.line } : null }
        : r));
    }
    if (accepted) {
      out.xp = store.award(u.id, l, 'tasks', t.id, t.xp);
      out.solution = t.solutions[l];
      const list = PRACTICE[t.topic];
      const i = list.findIndex((x) => x.id === t.id);
      out.nextTask = list[i + 1] ? list[i + 1].id : null;
      const after = topicState(L(u, l), TOPICS.find((x) => x.id === t.topic));
      out.topicComplete = after.complete;
    }
    return out;
  },

  course_trace(ws, d) {
    const u = user(ws); const l = lang(d);
    if (d.id) { const t = practiceTask(d.id); requireTopic(u, l, t.topic); }
    return guarded(ws, () => judge.traceCode(l, String(d.code || ''), String(d.input || '')));
  },

  course_top(ws, d) {
    return store.courseTop(10, LANG_KEYS.includes(d.lang) ? d.lang : null);
  },
};

module.exports = { handlers, CourseError, summary, rankOf };
