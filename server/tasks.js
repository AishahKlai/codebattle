/**
 * Банк заданий CodeBattle на трёх языках (Python, C++, Java).
 *
 * Собирается из файлов в server/content/:
 *   topics.js          — 14 базовых тем курса
 *   advanced.js        — продвинутые темы 15–20 (уроки, квизы и задачи на 3 языках)
 *   lessons-<lang>.js  — теория и квизы по темам для каждого языка
 *   practice.js        — практические задачи курса (общие для всех языков)
 *   arena.js           — debug / race / boss + общие вопросы квиза
 *
 * Типы заданий:
 *   quiz     — вопрос с вариантами (в Арене + в уроках курса)
 *   debug    — код с багом (варианты для каждого языка)
 *   race     — написать программу на скорость
 *   boss     — финальная сложная задача
 *   practice — задача курса
 *
 * Ответы, эталоны и скрытые тесты НИКОГДА не уходят в браузер —
 * клиент получает только publicView().
 */
const A = require('./content/arena');
const ADV = require('./content/advanced');
// 14 базовых тем + продвинутый уровень (темы 15–20) — открываются по порядку после ООП
const TOPICS = [...require('./content/topics').map((t) => ({ ...t, level: 'basic' })), ...ADV.TOPICS];
const PRACTICE = { ...require('./content/practice'), ...ADV.PRACTICE };
const LESSONS = {
  python: { ...require('./content/lessons-python'), ...ADV.lessonsFor('python') },
  cpp: { ...require('./content/lessons-cpp'), ...ADV.lessonsFor('cpp') },
  java: { ...require('./content/lessons-java'), ...ADV.lessonsFor('java') },
};
const LANG_KEYS = ['python', 'cpp', 'java'];
const LANG_NAME = { python: 'Python', cpp: 'C++', java: 'Java' };

/** С чего студент начинает, если у задачи нет своего шаблона. */
const STARTERS = {
  python: '# Прочитай входные данные через input() и выведи ответ через print()\n\n',
  cpp: '#include <iostream>\n#include <string>\n#include <vector>\nusing namespace std;\n\nint main() {\n    // твой код\n    \n    return 0;\n}\n',
  java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        // твой код\n        \n    }\n}\n',
};

// ------------------------------------------------------------------ сборка
const BY_ID = new Map();
const add = (type, t) => {
  if (BY_ID.has(t.id)) throw new Error(`Повтор id задания: ${t.id}`);
  BY_ID.set(t.id, { ...t, type });
};

const QUIZ = [];
for (const q of A.generalQuiz) QUIZ.push({ ...q, lang: null });
for (const q of A.pythonQuiz) QUIZ.push({ ...q, lang: 'python' });
for (const lang of LANG_KEYS) {
  for (const topic of TOPICS) {
    const les = LESSONS[lang][topic.id];
    les.quiz.forEach((q, i) => QUIZ.push({
      id: `c-${lang}-${topic.id}-${i}`, lang, topic: topic.id,
      category: `${LANG_NAME[lang]} · ${topic.title}`, question: q.q, code: q.code || null,
      options: q.options, correct: q.correct, explain: q.explain,
    }));
  }
}
QUIZ.forEach((q) => add('quiz', q));
A.debug.forEach((t) => add('debug', t));
A.race.forEach((t) => add('race', t));
A.boss.forEach((t) => add('boss', t));
for (const topic of TOPICS) (PRACTICE[topic.id] || []).forEach((t) => add('practice', { ...t, topic: topic.id }));

const ALL = {
  quiz: QUIZ.map((q) => BY_ID.get(q.id)),
  debug: A.debug.map((t) => BY_ID.get(t.id)),
  race: A.race.map((t) => BY_ID.get(t.id)),
  boss: A.boss.map((t) => BY_ID.get(t.id)),
  practice: [...BY_ID.values()].filter((t) => t.type === 'practice'),
};

// ------------------------------------------------------------------ правила
// Время на раунд (сек) и очки
const RULES = {
  quiz:  { time: 20,  base: 100, bonus: 100 },
  debug: { time: 240, base: 200, bonus: 100, pinpoint: 50, wrongPenalty: 15 },
  race:  { time: 300, base: 250, bonus: 150, wrongPenalty: 20 },
  boss:  { time: 480, base: 500, bonus: 250, wrongPenalty: 30 },
};

// Пресеты битв
const PRESETS = {
  duel:    { name: 'Дуэль 1 на 1', minutes: 10, plan: { quiz: 4, debug: 1, race: 1 },
             desc: '4 вопроса → баг → задача на скорость. Кто больше очков — тот победил.' },
  classic: { name: 'Классическая битва', minutes: 15, plan: { quiz: 4, debug: 3, race: 2, boss: 1 },
             desc: 'Quiz → Debugging → Code Race → Boss.' },
  debug:   { name: 'Debug Marathon', minutes: 15, plan: { debug: 6 },
             desc: '6 багов подряд. Только отладка, только хардкор.' },
  quiz:    { name: 'Быстрый квиз', minutes: 6, plan: { quiz: 10 },
             desc: '10 вопросов по 20 секунд. Разминка.' },
  race:    { name: 'Code Race', minutes: 20, plan: { race: 3, boss: 1 },
             desc: 'Пишем код на скорость + финальный босс.' },
};

// ------------------------------------------------------------------ helpers
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Есть ли у задания версия для языка. */
function supports(t, lang) {
  if (t.type === 'quiz') return !t.lang || t.lang === lang;
  if (t.type === 'debug') return !!t.variants[lang];
  return true;
}

/** Языковая версия debug-задания (код, строки бага, подсказки, разбор). */
function variant(t, lang) {
  return t.type === 'debug' ? t.variants[lang] : null;
}
function hintsOf(t, lang) {
  if (t.type === 'debug') return (t.variants[lang] || {}).hints || [];
  return t.hints || [];
}
function starterOf(t, lang) {
  if (t.type === 'debug') return t.variants[lang].code;
  return (t.starter && t.starter[lang]) || STARTERS[lang];
}

/** Список задач для битвы — одинаковый для всех игроков комнаты. */
function buildBattle(presetKey, lang) {
  const preset = PRESETS[presetKey] || PRESETS.classic;
  const ids = [];
  for (const type of ['quiz', 'debug', 'race', 'boss']) {
    const n = preset.plan[type] || 0;
    if (!n) continue;
    let pool = shuffle(ALL[type].filter((t) => supports(t, lang)));
    if (type === 'quiz') {
      // половина вопросов — по языку битвы, остальное — общие
      const own = pool.filter((q) => q.lang === lang);
      const general = pool.filter((q) => !q.lang);
      const k = Math.ceil(n * 0.7);
      pool = [...own.slice(0, k), ...general.slice(0, n - Math.min(k, own.length)), ...own.slice(k)];
      pool = shuffle(pool.slice(0, n));
    }
    if (type === 'debug') pool.sort((a, b) => a.difficulty - b.difficulty); // от простого к сложному
    ids.push(...pool.slice(0, n).map((t) => t.id));
  }
  return ids;
}

/** То, что можно показать игроку: без ответов, исправлений и скрытых тестов. */
function publicView(id, lang) {
  const t = BY_ID.get(id);
  if (!t) return null;
  const base = { id: t.id, type: t.type, lang, timeLimit: RULES[t.type] ? RULES[t.type].time : null };
  if (t.type === 'quiz') {
    return { ...base, category: t.category, question: t.question, code: t.code || null, options: t.options };
  }
  const visible = t.tests.filter((x) => !x.hidden).map(({ input, expected }) => ({ input, expected }));
  const view = { ...base, title: t.title, description: t.description, code: starterOf(t, lang),
                 tests: visible, hiddenCount: t.tests.length - visible.length, hintsTotal: hintsOf(t, lang).length };
  if (t.type === 'debug') view.difficulty = t.difficulty;
  if (t.type === 'practice') { view.topic = t.topic; view.xp = t.xp; }
  return view;
}

module.exports = {
  ALL, BY_ID, RULES, PRESETS, TOPICS, LESSONS, PRACTICE, STARTERS, LANG_KEYS, LANG_NAME,
  buildBattle, publicView, supports, variant, hintsOf, starterOf, shuffle,
};
