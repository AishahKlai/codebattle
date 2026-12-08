#!/usr/bin/env node
/**
 * Университет CodeBattle: ИИ-директор, ИИ-преподаватели (Python, C++, Java) и потоки ИИ-студентов-новичков
 * учатся на настоящем сервере CodeBattle семестр за семестром.
 *
 *   node agents/run.js --live                                # 4 семестра (2 учебных года) × (3 языка × 4 группы × 15) + карта http://localhost:4000
 *   node agents/run.js --groups 2 --group-size 6 --semesters 1   # быстрый прогон поменьше
 *   node agents/run.js --world h0                            # «мир без эффекта Арены» (проверка анализа)
 *   node agents/run.js --brain llm --groups 2 --group-size 3 --semesters 1   # агенты на Claude (нужен ANTHROPIC_API_KEY)
 *
 * Флаги: --semesters 4  --langs python,cpp,java  --groups 4  --group-size 15  --max-days 45  --duels 2  --seed 42
 *        --world h1|h0  --brain sim|llm  --honors-task 0.8  --honors-quiz 0.65
 *        --live  --view-port 4000  --port 3999  --out <папка>
 *
 * Жизненный цикл университета:
 *   открытие учебного года (раз в 2 семестра) → набор → семестр (до тех пор, пока все не окончат 20 тем, или --max-days) → итоговая битва → выпускной →
 *   выпускники уходят, приходит новый набор. Директор увольняет преподавателя за 2 выговора или
 *   4 предупреждения и нанимает нового (с другим характером).
 *
 * КАЖДЫЙ запуск программы начинается с нуля: новая пустая база, первый набор, новые преподаватели.
 * Данные прошлых запусков не переносятся (они остаются только в agents/results/).
 *
 * Дизайн эксперимента (как в методологии диплома): в каждом наборе на каждом языке половина
 * академических групп — «Арена» (курс + дуэли 1 на 1), половина — «Контроль» (только курс).
 * Условие назначается группе целиком (кластерная рандомизация).
 */
const path = require('path');
const fs = require('fs');
const os = require('os');

// ------------------------------------------------------------ параметры
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def; };
const flag = (name) => args.includes(`--${name}`);
const SEMS = Number(opt('semesters', 4));
const LANGS = String(opt('langs', 'python,cpp,java')).split(',').map((s) => s.trim()).filter(Boolean);
const GROUPS = Number(opt('groups', 4));
const SIZE = Number(opt('group-size', 15));
const MAX_DAYS = Number(opt('max-days', 45));
const DUELS = Number(opt('duels', 2));
const SEED = Number(opt('seed', 42));
const BRAIN = opt('brain', 'sim');
const WORLD = opt('world', 'h1');
const HON_TASK = Number(opt('honors-task', 0.8));
const HON_QUIZ = Number(opt('honors-quiz', 0.65));
const PORT = Number(opt('port', 3999));
const VIEW_PORT = Number(opt('view-port', 4000));
const OUT = path.resolve(opt('out', path.join(__dirname, 'results', `${BRAIN}-${WORLD}-${SEMS}sem-${LANGS.length}lang-${GROUPS}x${SIZE}-seed${SEED}`)));

// Допущения модели об эффекте Арены. Это ПАРАМЕТРЫ симуляции, а не результат измерения.
const WORLDS = {
  h1: { arenaLearn: 0.5, arenaEnergy: 3, label: 'H1: дуэль = повторение темы + рост мотивации (допущение)' },
  h0: { arenaLearn: 0, arenaEnergy: 0, label: 'H0: Арена не влияет на обучение (проверка, что анализ не видит эффект там, где его нет)' },
};
const world = WORLDS[WORLD];
if (!world) { console.error('--world: h1 или h0'); process.exit(1); }
if (BRAIN === 'llm' && !process.env.ANTHROPIC_API_KEY) { console.error('Для --brain llm задайте ANTHROPIC_API_KEY'); process.exit(1); }
if (GROUPS < 2) { console.error('--groups: минимум 2 (половина «Арена», половина «Контроль»)'); process.exit(1); }

// ------------------------------------------------------------ настоящий сервер CodeBattle с ЧИСТОЙ базой
process.env.PORT = String(PORT);
process.env.DB_FILE = path.join(os.tmpdir(), `codebattle-agents-${process.pid}-${Date.now()}.db`);
process.env.QUIZ_LOCK_MS = process.env.QUIZ_LOCK_MS || '300'; // 20 с → 0,3 с, чтобы семестр шёл минуты, а не недели
process.env.DUEL_COUNTDOWN_MS = process.env.DUEL_COUNTDOWN_MS || '300';  // отсчёт перед дуэлью 4 с → 0,3 с
process.env.JUDGE_PARALLEL = process.env.JUDGE_PARALLEL || '3';
process.env.JUDGE_RESULT_CACHE = '1';                         // один и тот же код проверяется один раз
process.env.JUDGE_COMPILE_CACHE = process.env.JUDGE_COMPILE_CACHE || '2000';
const _log = console.log;
console.log = () => {}; // заглушаем приветствие сервера
require('../server/server');

const { World } = require('./world');
const { StudentAgent } = require('./student');
const { TeacherAgent } = require('./teacher');
const { DirectorAgent } = require('./director');
const { SimBrain, makeCohort, rng } = require('./learner');
const { LlmBrain, MODEL } = require('./llm');
const { Client } = require('./client');
const { TOPICS, LANG_NAME } = require('../server/tasks');
const judge = require('../server/judge');
const S = require('./stats');

const URL = `ws://localhost:${PORT}/ws`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W = new World();
const log = (...a) => _log(...a);
const T0 = Date.now();
const elapsed = () => `${((Date.now() - T0) / 60000).toFixed(1)} мин`;
const NT = TOPICS.length;

const METRICS = {
  daysToGraduate: 'Дней до окончания курса (меньше — лучше)',
  firstTryTaskRate: 'Доля задач с первой попытки (ЗП)',
  firstTryQuizRate: 'Доля вопросов квиза с первой попытки',
  attempts: 'Всего отправок решений',
  help: 'Просьб о помощи',
  battleScore: 'Очки в итоговой групповой битве',
};
const teacherInfo = (t) => ({ id: t.id, name: t.name, lang: t.lang, hire: t.hire, trait: { ...t.trait } });

/** Сравнение «Арена vs Контроль» по студентам и по группам (кластерам). */
function analyse(rows) {
  const pick = (c, k, list = rows) => list.filter((r) => r.group === c).map((r) => r[k]);
  const comparison = Object.fromEntries(Object.keys(METRICS).map((k) => [k, { label: METRICS[k], ...S.compare(pick('arena', k), pick('control', k)) }]));
  const groups = [...new Set(rows.map((r) => r.groupName))];
  const groupMeans = groups.map((g) => {
    const list = rows.filter((r) => r.groupName === g);
    return { group: g, cond: list[0].group, lang: list[0].lang, n: list.length,
      honors: S.mean(list.map((r) => (r.diploma === 'honors' ? 1 : 0))),
      ...Object.fromEntries(Object.keys(METRICS).map((k) => [k, S.mean(list.map((r) => r[k]))])) };
  });
  const gm = (c, k) => groupMeans.filter((g) => g.cond === c).map((g) => g[k]);
  const clusterComparison = Object.fromEntries(Object.keys(METRICS).map((k) => [k, { label: METRICS[k], ...S.compare(gm('arena', k), gm('control', k)) }]));
  const diplomas = { honors: rows.filter((r) => r.diploma === 'honors').length, regular: rows.filter((r) => r.diploma === 'regular').length,
                     certificate: rows.filter((r) => r.diploma === 'certificate').length };
  const honorsBy = { arena: S.mean(pick('arena', 'diploma').map((d) => (d === 'honors' ? 1 : 0))), control: S.mean(pick('control', 'diploma').map((d) => (d === 'honors' ? 1 : 0))) };
  const byLang = Object.fromEntries([...new Set(rows.map((r) => r.lang))].map((l) => {
    const list = rows.filter((r) => r.lang === l);
    return [l, Object.fromEntries(['daysToGraduate', 'firstTryTaskRate'].map((k) => [k, { arena: S.mean(pick('arena', k, list)), control: S.mean(pick('control', k, list)) }]))];
  }));
  return { comparison, clusterComparison, groupMeans, diplomas, honorsBy, byLang };
}

(async () => {
  await sleep(500);
  console.log = _log;
  fs.mkdirSync(OUT, { recursive: true });
  if (flag('live')) { await W.serve(VIEW_PORT); log(`🗺  Карта: http://localhost:${VIEW_PORT}`); }

  const admin = await new Client(URL, 'admin').connect();
  await admin.call('auth_login', { email: 'admin@codebattle.kz', password: 'admin123' });

  // ---------------------------------------------------- администрация
  const director = new DirectorAgent({ url: URL, world: W, brain: BRAIN, seed: SEED * 7 + 1 });
  await director.connect(admin, 'director-ai-123');
  const teachers = {};
  const hires = Object.fromEntries(LANGS.map((l) => [l, 0]));
  const staffHistory = [];
  async function hire(lang, conditions, prefix) {
    hires[lang]++;
    const tc = new TeacherAgent({ url: URL, world: W, brain: BRAIN, lang, conditions, hire: hires[lang], seed: SEED * 31 + LANGS.indexOf(lang) * 1013 + hires[lang] * 7919 });
    await tc.connect(admin, 'teacher-ai-123');
    tc.director = director;
    tc.prefix = prefix;
    teachers[lang] = tc;
    staffHistory.push(tc);
    return tc;
  }
  for (const lang of LANGS) await hire(lang, {}, '');

  const meta = { brain: BRAIN, model: BRAIN === 'llm' ? MODEL : null, world: WORLD, worldLabel: world.label, seed: SEED, semesters: SEMS,
                 langs: LANGS, groups: GROUPS, groupSize: SIZE, studentsPerSemester: LANGS.length * GROUPS * SIZE, maxDays: MAX_DAYS, duelsPerDay: DUELS,
                 topics: NT, honors: { task: HON_TASK, quiz: HON_QUIZ }, quizLockMs: Number(process.env.QUIZ_LOCK_MS), date: new Date().toISOString() };
  W.emit(0, 'init', {
    meta,
    topics: TOPICS.map((t) => ({ id: t.id, n: t.n, title: t.title, level: t.level })),
    director: { id: director.id, name: director.name },
    teachers: Object.values(teachers).map(teacherInfo),
  });
  log(`🏛  Университет CodeBattle: директор, ${LANGS.length} преподавателя (${LANGS.map((l) => LANG_NAME[l]).join(', ')}), ` +
      `${SEMS} семестр(а) по ${meta.studentsPerSemester} студентов · мозг ${BRAIN} · мир ${WORLD}`);
  log(`   база: новая (${path.basename(process.env.DB_FILE)}) — запуск начинается с нуля\n`);

  const pr = rng(SEED + 7);
  const usedNames = new Set();
  const semesters = [];
  const allRows = [];
  const reports = [];
  const audits = [];
  let day = 0; // сквозной календарь университета

  for (let sem = 1; sem <= SEMS; sem++) {
    // ---------------------------------------------------- набор
    const prefix = `S${sem}-`;
    const cohort = makeCohort({ langs: LANGS, groups: GROUPS, size: SIZE, seed: SEED + sem * 1000, prefix, used: usedNames });
    const conditions = Object.fromEntries(cohort.map((p) => [p.groupName, p.group]));
    for (const tc of Object.values(teachers)) { tc.conditions = conditions; tc.prefix = prefix; }
    const students = [];
    for (let i = 0; i < cohort.length; i++) {
      const p = cohort[i];
      const brain = BRAIN === 'llm' ? new LlmBrain(p) : new SimBrain(p, world);
      const s = new StudentAgent({ profile: p, brain, url: URL, world: W, id: `s${sem}_${i + 1}` });
      await s.connect(`agent.s${sem}.${String(i + 1).padStart(3, '0')}@ai.codebattle.kz`, 'agent-pass-1');
      s.semester = sem;
      students.push(s);
    }
    const semStart = day * 1440 + 420;
    W.emit(semStart, 'enroll', {
      sem,
      groups: Object.entries(conditions).map(([name, cond]) => ({ name, cond, lang: cohort.find((p) => p.groupName === name).lang })),
      agents: students.map((s) => ({ id: s.id, name: s.name, group: s.group, lang: s.lang, groupName: s.groupName, sem,
        profile: BRAIN === 'sim' ? { pInit: s.p.pInit, pLearn: s.p.pLearn, energy: s.p.energy, persistence: s.p.persistence } : null })),
    });
    // открытие учебного года — раз в 2 семестра (осенний семестр), в актовом зале для всех
    const year = Math.ceil(sem / 2);
    if (sem % 2 === 1) {
      let t = semStart + 10;
      W.emit(t, 'opening', { sem, year });
      director.moveAt(t, 'stage');
      for (const tc of Object.values(teachers)) { tc.t = t; tc.move('stage'); }
      students.forEach((s, i) => W.emit(t + 1 + (i % 12) * 0.25, 'move', { who: s.id, to: 'hall' }));
      t += 6;
      director.sayAt(t, `Открываю ${year}-й учебный год университета IITU · CodeBattle! В этом году с нами ${students.length} первокурсников, ${LANGS.length} факультета и 20 тем — от print до префиксных сумм.`);
      t += 4;
      for (const tc of Object.values(teachers)) { W.emit(t, 'say', { who: tc.id, text: `${LANG_NAME[tc.lang]}: буду помогать — подсказками, а не готовыми решениями!`, kind: 'teacher' }); t += 2.5; }
      director.sayAt(t, 'Посвящаю вас в студенты! Арена ждёт половину групп, остальные — в контрольной группе. Удачи!', 'win');
      t += 3;
      W.emit(t, 'opening_end', { sem, year });
      students.forEach((s, i) => W.emit(t + 1 + (i % 12) * 0.25, 'move', { who: s.id, to: 'dorm' }));
      for (const tc of Object.values(teachers)) { tc.t = t + 1; tc.move('office'); }
      director.moveAt(t + 1, 'rectorate');
    } else {
      director.sayAt(semStart + 5, `Весенний семестр ${year}-го учебного года: добро пожаловать, ${students.length} новых студентов! Группы: ${Object.keys(conditions).join(', ')}.`, 'director');
    }
    const byCond = (c) => students.filter((s) => s.group === c).length;
    log(`📥 Семестр ${sem}: набор ${students.length} студентов (${byCond('arena')} Арена / ${byCond('control')} Контроль) · ` +
        `группы ${Object.entries(conditions).map(([g, c]) => `${g}=${c === 'arena' ? 'А' : 'К'}`).join(' ')}`);

    // ---------------------------------------------------- учебные дни
    let semDay = 0;
    while (semDay < MAX_DAYS && students.some((s) => !s.finished)) {
      day++; semDay++;
      const dayStart = (day - 1) * 1440 + 540;
      const planTopic = TOPICS[Math.min(semDay, TOPICS.length) - 1];
      W.emit(dayStart - 30, 'day', { day, sem, semDay, plan: { n: planTopic.n, id: planTopic.id, title: planTopic.title } });
      const TL = Object.values(teachers);
      director.startDay(day, dayStart, TL);
      await Promise.all(TL.map((t) => t.morningReview(semDay, dayStart)));

      // лекция дня: на каждом факультете по очереди одна группа начинает с лекции в актовом зале
      for (const lang of LANGS) {
        const groupsOfLang = [...new Set(students.filter((s) => s.lang === lang).map((s) => s.groupName))].sort();
        const g = groupsOfLang[(semDay - 1) % groupsOfLang.length];
        const tc = teachers[lang];
        tc.t = dayStart + 5; tc.move('stage');
        const planT = TOPICS[Math.min(semDay, TOPICS.length) - 1];
        W.emit(tc.t, 'say', { who: tc.id, text: `Лекция для группы ${g} — тема дня ${planT.n}: «${planT.title}»`, kind: 'teacher' });
        tc.t += 35; tc.move('office');
        for (const s of students) if (s.groupName === g && !s.finished) s.lectureToday = true;
      }
      await Promise.all(students.map((s) => s.academySession(dayStart, semDay, teachers[s.lang])));

      // Арена: только группы «Арена», внутри своего языка, через настоящий матчмейкинг
      await Promise.all(LANGS.map(async (lang) => {
        const arena = students.filter((s) => s.group === 'arena' && s.lang === lang);
        for (let k = 0; k < DUELS && arena.length >= 2; k++) {
          const order = pr.shuffle(arena);
          const pairs = [];
          for (let j = 0; j + 1 < order.length; j += 2) { // очередь заполняем по одной паре
            const a = order[j], b = order[j + 1];
            a.t = b.t = Math.max(a.t, b.t) + 5;
            const first = await a.duelQueue();
            if (!first.waiting) throw new Error('матчмейкинг: соперник найден раньше времени');
            await b.duelQueue();
            W.emit(a.t, 'duel_start', { a: a.id, b: b.id, lang });
            pairs.push([a, b]);
          }
          await Promise.all(pairs.map(async ([a, b]) => {
            const [ra, rb] = await Promise.all([a.duelPlay(b.name), b.duelPlay(a.name)]);
            a.t = b.t = Math.max(a.t, b.t);
            W.emit(a.t, 'duel_end', { a: a.id, b: b.id, sa: ra.score, sb: rb.score, winner: ra.won ? a.id : rb.won ? b.id : null });
            a.move('gate'); b.move('gate');
            W.emit(a.t, 'leave', { who: a.id }); W.emit(b.t, 'leave', { who: b.id });
          }));
        }
      }));

      const dayEnd = Math.max(...students.map((s) => s.t), ...TL.map((t) => t.t)) + 10;
      const per = {};
      for (const t of TL) per[t.lang] = await t.eveningReport(semDay, dayEnd);
      const pool = (c) => {
        const parts = Object.values(per).map((r) => r[c]);
        const n = parts.reduce((x, p) => x + p.n, 0) || 1;
        const w = (k) => +(parts.reduce((x, p) => x + p[k] * p.n, 0) / n).toFixed(2);
        return { n, topics: w('topics'), tasks: w('tasks'), attempts: w('attempts'), xp: w('xp'), done: parts.reduce((x, p) => x + p.done, 0) };
      };
      const rep = { day, sem, semDay, arena: pool('arena'), control: pool('control'), byLang: per };
      reports.push(rep);
      W.emit(dayEnd + 2, 'report', rep);
      const audit = await director.eveningAudit(day, TL, dayEnd + 20);
      audits.push({ sem, ...audit });

      // кадры: уволенного заменяем новым преподавателем со следующего дня
      for (const old of TL.filter((t) => t.fired)) {
        const at = director.t + 2;
        old.t = at;
        old.move('exit');
        W.emit(at + 1, 'teacher_fired', { who: old.id, lang: old.lang });
        const nt = await hire(old.lang, conditions, prefix);
        nt.t = at + 30;
        W.emit(at + 30, 'teacher_hired', { teacher: teacherInfo(nt), replaces: old.id });
        director.sayAt(at + 32, `Представляю нового преподавателя ${LANG_NAME[old.lang]}: ${nt.name}.`, 'director');
        log(`   🔁 ${old.name} уволен(а) (${old.kpi.reprimands} выговор., ${old.kpi.warnings} предупр.) → нанят(а) ${nt.name}`);
      }

      const grads = students.filter((s) => s.finished).length;
      log(`  день ${String(semDay).padStart(2)}: Арена ${rep.arena.topics.toFixed(1)} тем · Контроль ${rep.control.topics.toFixed(1)} · окончили ${grads}/${students.length} · ` +
          `консультаций ${TL.reduce((x, t) => x + t.kpi.visits, 0)} · замечаний директора ${director.incidents.length} · ${elapsed()}`);
    }

    // ---------------------------------------------------- итоговая битва (каждый преподаватель — своему классу)
    const TL = Object.values(teachers);
    const battleAt = day * 1440 + 540;
    day++;
    W.emit(battleAt - 30, 'day', { day, sem, semDay: semDay + 1, label: `Семестр ${sem}: итоговая битва и выпускной` });
    const battles = {};
    await Promise.all(TL.map(async (t) => { battles[t.lang] = await t.groupBattle(students.filter((s) => s.lang === t.lang), battleAt); }));

    // ---------------------------------------------------- итоги берём с платформы
    const panel = await director.c.call('teacher_students', { q: prefix.toLowerCase() });
    const rows = students.map((s) => {
      const L = panel.find((x) => x.id === s.userId).langs[s.lang];
      const st = s.stats;
      const br = battles[s.lang].rows.find((r) => r.userId === s.userId);
      const firstTask = st.tasks.first ? st.tasks.firstOk / st.tasks.first : 0;
      const firstQuiz = st.quiz.first ? st.quiz.firstOk / st.quiz.first : 0;
      const finished = L.topicsDone >= NT;
      const honors = finished && firstTask >= HON_TASK && firstQuiz >= HON_QUIZ;
      return {
        sem, id: s.id, name: s.name, lang: s.lang, groupName: s.groupName, group: s.group,
        topicsDone: L.topicsDone, tasksSolved: L.tasks, attempts: L.attempts, xp: L.xp, rank: L.rank,
        finishedDay: s.finishedDay, daysToGraduate: s.finishedDay || MAX_DAYS + 1,
        firstTryTaskRate: firstTask, firstTryQuizRate: firstQuiz,
        attemptsPerSolved: L.tasks ? L.attempts / L.tasks : null,
        help: st.help, hints: st.hints, hintQuality: st.hintQuality,
        duels: st.duels.played, duelWins: st.duels.wins,
        battleScore: br ? br.score : 0,
        diploma: honors ? 'honors' : finished ? 'regular' : 'certificate',
        mistakes: st.mistakes, perDay: st.perSession.slice(1),
        ...(BRAIN === 'sim' ? { model: { pInit: s.p.pInit, pLearn: s.p.pLearn, energy: s.p.energy, persistence: s.p.persistence, mastered: s.brain.mastery() } } : {}),
      };
    });
    allRows.push(...rows);

    // ---------------------------------------------------- выпускной
    let t = battleAt + 120;
    W.emit(t, 'ceremony_start', { sem });
    director.moveAt(t, 'stage');
    for (const tc of TL) { tc.t = t; tc.move('stage'); }
    students.forEach((s, i) => W.emit(t + 1 + (i % 10) * 0.3, 'move', { who: s.id, to: 'hall' }));
    t += 6;
    const honorsN = rows.filter((r) => r.diploma === 'honors').length;
    director.sayAt(t, `Награждение по итогам семестра ${sem}! Дорогие выпускники ${sem}-го набора! За ${semDay} учебных дней курс окончили ${rows.filter((r) => r.diploma !== 'certificate').length} из ${rows.length}. Красных дипломов — ${honorsN}. Поздравляем!`);
    t += 4;
    for (const tc of TL) {
      const hon = rows.filter((r) => r.lang === tc.lang && r.diploma === 'honors').sort((a, b) => a.daysToGraduate - b.daysToGraduate || b.firstTryTaskRate - a.firstTryTaskRate);
      W.emit(t, 'say', { who: tc.id, text: `Красные дипломы по ${LANG_NAME[tc.lang]}: ${hon.length} отличников. Прошу на сцену!`, kind: 'win' });
      t += 2;
      for (const r of hon) {
        W.emit(t, 'move', { who: r.id, to: 'stage' });
        W.emit(t + 0.6, 'diploma', { who: r.id, kind: 'honors', by: tc.id });
        W.emit(t + 0.6, 'say', { who: r.id, text: `Красный диплом! 🎓 (${Math.round(r.firstTryTaskRate * 100)}% задач с первой попытки)`, kind: 'win' });
        W.emit(t + 1.6, 'move', { who: r.id, to: 'hall' });
        t += 1.2;
      }
      const reg = rows.filter((r) => r.lang === tc.lang && r.diploma === 'regular').map((r) => r.id);
      const cert = rows.filter((r) => r.lang === tc.lang && r.diploma === 'certificate').map((r) => r.id);
      W.emit(t, 'diplomas', { ids: reg, kind: 'regular', by: tc.id });
      if (cert.length) W.emit(t, 'diplomas', { ids: cert, kind: 'certificate', by: tc.id });
      W.emit(t, 'say', { who: tc.id, text: `Дипломы — ${reg.length} выпускникам${cert.length ? `, сертификаты — ${cert.length} (не успели все темы)` : ''}.`, kind: 'teacher' });
      t += 3;
    }
    const duelist = rows.filter((r) => r.group === 'arena').sort((a, b) => b.duelWins - a.duelWins || b.battleScore - a.battleScore)[0];
    const sniper = rows.slice().sort((a, b) => b.firstTryTaskRate - a.firstTryTaskRate || a.daysToGraduate - b.daysToGraduate)[0];
    const fastest = rows.filter((r) => r.finishedDay).sort((a, b) => a.finishedDay - b.finishedDay || b.firstTryTaskRate - a.firstTryTaskRate)[0];
    const awards = [
      duelist && { who: duelist.id, title: 'Лучший дуэлянт Арены', detail: `${duelist.duelWins} побед` },
      sniper && { who: sniper.id, title: 'Самый точный программист', detail: `${Math.round(sniper.firstTryTaskRate * 100)}% задач с первой попытки` },
      fastest && { who: fastest.id, title: 'Самый быстрый выпускник', detail: `курс за ${fastest.finishedDay} дн.` },
    ].filter(Boolean);
    for (const a of awards) {
      W.emit(t, 'move', { who: a.who, to: 'stage' });
      W.emit(t + 0.6, 'award', a);
      director.sayAt(t + 0.5, `Награда «${a.title}» — ${rows.find((r) => r.id === a.who).name} (${a.detail})!`, 'win');
      W.emit(t + 2, 'move', { who: a.who, to: 'hall' });
      t += 3;
    }
    W.emit(t + 2, 'ceremony_end', { sem });
    for (const tc of TL) { tc.t = t + 3; tc.move('office'); }
    director.moveAt(t + 3, 'rectorate');

    const an = analyse(rows);
    semesters.push({ sem, days: semDay, students: rows.length, ...an, awards,
                     battles: Object.fromEntries(Object.entries(battles).map(([l, b]) => [l, { code: b.code, rows: b.rows.slice(0, 10).map((r) => ({ name: r.name, score: r.score, solved: r.solved })), analytics: b.analytics }])) });
    W.emit(t + 4, 'semester_end', { sem, days: semDay, diplomas: an.diplomas, honorsBy: an.honorsBy, comparison: an.comparison, clusterComparison: an.clusterComparison });
    // выпускники уходят из кампуса — место для следующего набора
    W.emit(t + 8, 'depart', { ids: students.map((s) => s.id), sem });
    for (const s of students) s.c.close();

    log(`🎓 Выпуск ${sem}: ${semDay} дней · красных ${an.diplomas.honors}, обычных ${an.diplomas.regular}, сертификатов ${an.diplomas.certificate} · ` +
        `отличников: Арена ${(an.honorsBy.arena * 100).toFixed(0)}% / Контроль ${(an.honorsBy.control * 100).toFixed(0)}% · ${elapsed()}\n`);
    day++; // каникулы
  }

  // ---------------------------------------------------- общий итог по всем наборам
  const pooled = analyse(allRows);
  const teacherKpi = staffHistory.map((tc) => ({ id: tc.id, lang: tc.lang, name: tc.name, hire: tc.hire, fired: !!tc.fired, traitEnd: tc.trait, ...tc.kpi,
    avgWait: tc.kpi.visits ? +(tc.kpi.waitSum / tc.kpi.visits).toFixed(1) : 0 }));
  W.emit(day * 1440, 'done', { ...pooled, semesters: semesters.map((s) => ({ sem: s.sem, days: s.days, diplomas: s.diplomas, honorsBy: s.honorsBy })), teacherKpi });

  const result = { meta, semesters, pooled, teacherKpi, directorIncidents: director.incidents, audits, reports, judge: { ...judge.judgeStats }, students: allRows };
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(result, null, 2));
  const head = ['sem', 'id', 'name', 'lang', 'groupName', 'group', 'diploma', 'topicsDone', 'finishedDay', 'tasksSolved', 'attempts', 'xp', 'firstTryTaskRate', 'firstTryQuizRate', 'help', 'hints', 'duels', 'duelWins', 'battleScore'];
  const cell = (v) => (v == null ? '' : typeof v === 'number' && !Number.isInteger(v) ? v.toFixed(3).replace('.', ',') : v);
  fs.writeFileSync(path.join(OUT, 'students.csv'), '﻿' + [head.join(';'), ...allRows.map((r) => head.map((h) => cell(r[h])).join(';'))].join('\n'));
  fs.writeFileSync(path.join(OUT, 'events.json.gz'), require('zlib').gzipSync(JSON.stringify(W.sorted())));
  W.saveReplay(path.join(OUT, 'world.html'), meta);

  log(`📊 Все наборы вместе (${allRows.length} студентов): Арена vs Контроль`);
  for (const c of Object.values(pooled.comparison)) log(`  ${c.label.padEnd(44)} ${c.arena.mean.toFixed(2)} vs ${c.control.mean.toFixed(2)}   d=${c.d.toFixed(2)}  p=${c.welch.p.toFixed(3)}`);
  log(`📊 На уровне групп (n = ${pooled.groupMeans.filter((g) => g.cond === 'arena').length} vs ${pooled.groupMeans.filter((g) => g.cond === 'control').length}):`);
  for (const c of Object.values(pooled.clusterComparison)) log(`  ${c.label.padEnd(44)} ${c.arena.mean.toFixed(2)} vs ${c.control.mean.toFixed(2)}   d=${c.d.toFixed(2)}  p=${c.welch.p.toFixed(3)}`);
  log('\n👩‍🏫 Преподаватели (включая уволенных):');
  for (const k of teacherKpi) log(`  ${(k.name + (k.fired ? ' ✗ уволен(а)' : '')).padEnd(40)} консультаций ${k.visits}, ожидание ${k.avgWait} мин, уснул(а) ${k.sleeps} (разбудил директор ${k.woken}), бесполезных ${k.bad}, слитых решений ${k.leaks}, предупр. ${k.warnings}, выговоров ${k.reprimands}`);
  log(`\n⚖️  Судья: ${judge.judgeStats.runs} проверок, из кеша ${judge.judgeStats.cached} · время ${elapsed()}`);
  log(`💾 ${path.relative(process.cwd(), OUT)}/  results.json · students.csv · events.json.gz · world.html`);
  for (const f of [process.env.DB_FILE, process.env.DB_FILE + '-wal', process.env.DB_FILE + '-shm']) { try { fs.unlinkSync(f); } catch { /* */ } }
  if (flag('live')) { log('Карта остаётся открытой. Ctrl+C — выход.'); return; }
  setTimeout(() => process.exit(0), 300);
})().catch((e) => { console.error('✗ Симуляция упала:', e); process.exit(1); });
