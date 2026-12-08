/**
 * Офлайн-«мозг» ученика-новичка: модель знаний Bayesian Knowledge Tracing
 * (Corbett & Anderson, 1994) в генеративном виде.
 *
 * Для каждой темы у агента есть скрытое состояние «знает / не знает».
 *   • Вначале тема известна с вероятностью pInit (у новичка она мала и падает к сложным темам).
 *   • Каждая учебная ситуация (запуск примера, ответ квиза, попытка решения, подсказка
 *     преподавателя, раунд дуэли) — это шанс выучить тему с вероятностью pLearn × вес.
 *   • Если тема известна, агент отвечает верно с вероятностью 1 − slip, если нет — угадывает.
 *
 * Как «пишется» код. В офлайн-режиме агент не сочиняет программу сам: если по модели попытка
 * удачная, он отправляет эталон из банка заданий, а если нет — эталон, испорченный типичной
 * ошибкой новичка своего языка (Python: забыл int(), двоеточие; C++: точка с запятой, << / >>;
 * Java: System с маленькой буквы, == для строк; общие: ошибка на единицу, опечатка в выводе…).
 * Проверяет этот код НАСТОЯЩИЙ судья платформы — вердикт приходит от сервера.
 * Это допущение модели, а не свойство платформы: в LLM-режиме (llm.js) агент пишет код сам.
 */
const { BY_ID, TOPICS, PRACTICE, variant } = require('../server/tasks');

// ---------------------------------------------------------------- воспроизводимый случай
function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.int = (lo, hi) => Math.floor(next.range(lo, hi + 1));
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  next.shuffle = (arr) => { const a2 = arr.slice(); for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; } return a2; };
  return next;
}

// ---------------------------------------------------------------- типичные ошибки новичков
const typo = { id: 'typo', say: 'опечатка в тексте вывода',
  test: (c) => /"[A-Za-zА-Яа-я*][^"]*"/.test(c),
  apply: (c) => c.replace(/"([A-Za-zА-Яа-я*])([^"]*)"/, (m, a, b) => `"${a === a.toLowerCase() ? a.toUpperCase() : a.toLowerCase()}${b}"`) };
const cmpOff = { id: 'off-by-one', say: 'ошибка на единицу: < вместо <=',
  test: (c) => / <= /.test(c), apply: (c) => c.replace(/ <= /, ' < ') };
const MUTATORS = {
  python: [
    { id: 'no-int', say: 'забыл(а) int() — ввод остался строкой',
      test: (c) => /int\(input\(\)\)/.test(c), apply: (c) => c.replace(/int\(input\(\)\)/, 'input()') },
    { id: 'no-map', say: 'забыл(а) map(int, …) — числа остались строками',
      test: (c) => /map\(int, input\(\)\.split\(\)\)/.test(c), apply: (c) => c.replace(/map\(int, input\(\)\.split\(\)\)/, 'input().split()') },
    { id: 'off-by-one', say: 'ошибка на единицу в range()',
      test: (c) => /range\(([^)]*?) \+ 1\)/.test(c), apply: (c) => c.replace(/range\(([^)]*?) \+ 1\)/, 'range($1)') },
    { id: 'div', say: 'написал(а) / вместо //',
      test: (c) => /[^/]\/\/[^/=]/.test(c), apply: (c) => c.replace(/([^/])\/\/([^/=])/, '$1/$2') },
    { id: 'colon', say: 'забыл(а) двоеточие после if / for / def',
      test: (c) => /^(\s*)(if|for|while|def|else|elif|class)\b.*:\s*$/m.test(c),
      apply: (c) => c.replace(/^(\s*(?:if|for|while|def|else|elif|class)\b.*):\s*$/m, '$1') },
    { id: 'eq', say: 'написал(а) = вместо ==', test: (c) => / == /.test(c), apply: (c) => c.replace(/ == /, ' = ') },
    { id: 'indent', say: 'сбился отступ внутри блока', test: (c) => /:\n {4}\S/.test(c), apply: (c) => c.replace(/:\n {4}(\S)/, ':\n$1') },
    typo,
    { id: 'print-case', say: 'написал(а) Print с большой буквы', test: (c) => /\bprint\(/.test(c), apply: (c) => c.replace(/\bprint\(/, 'Print(') },
    { id: 'forgot-print', say: 'посчитал(а), но забыл(а) вывести ответ',
      test: (c) => /^print\((.+)\)\s*$/m.test(c), apply: (c) => c.replace(/^print\((.+)\)\s*$/m, 'result = $1') },
  ],
  cpp: [
    { id: 'semicolon', say: 'забыл(а) точку с запятой',
      test: (c) => /(cout|cin)[^\n]*;\n/.test(c), apply: (c) => c.replace(/((?:cout|cin)[^\n]*);\n/, '$1\n') },
    { id: 'no-include', say: 'забыл(а) #include <iostream>', test: (c) => /#include <iostream>\n/.test(c), apply: (c) => c.replace('#include <iostream>\n', '') },
    { id: 'no-std', say: 'забыл(а) using namespace std', test: (c) => /using namespace std;\n/.test(c), apply: (c) => c.replace('using namespace std;\n', '') },
    { id: 'eq', say: 'написал(а) = вместо == в условии', test: (c) => /if \([^)]*? == /.test(c), apply: (c) => c.replace(/(if \([^)]*?) == /, '$1 = ') },
    { id: 'int-div', say: 'перепутал(а) / и %', test: (c) => / % /.test(c), apply: (c) => c.replace(/ % /, ' / ') },
    cmpOff, typo,
    { id: 'cout-arrows', say: 'написал(а) >> вместо << у cout', test: (c) => /cout << /.test(c), apply: (c) => c.replace(/cout << /, 'cout >> ') },
    { id: 'no-space', say: 'забыл(а) пробел между числами в выводе', test: (c) => /<< " " <</.test(c), apply: (c) => c.replace(/<< " " <</, '<<') },
  ],
  java: [
    { id: 'semicolon', say: 'забыл(а) точку с запятой',
      test: (c) => /System\.out\.print[^\n]*;\n/.test(c), apply: (c) => c.replace(/(System\.out\.print[^\n]*);\n/, '$1\n') },
    { id: 'system-case', say: 'написал(а) system с маленькой буквы', test: (c) => /System\.out/.test(c), apply: (c) => c.replace('System.out', 'system.out') },
    { id: 'no-import', say: 'забыл(а) import java.util.*', test: (c) => /^import java\.util\.[^\n]*\n/m.test(c), apply: (c) => c.replace(/^import java\.util\.[^\n]*\n/m, '') },
    { id: 'println', say: 'print вместо println — всё слиплось в одну строку', test: (c) => /System\.out\.println\(/.test(c), apply: (c) => c.replace('System.out.println(', 'System.out.print(') },
    { id: 'int-div', say: 'перепутал(а) / и %', test: (c) => / % /.test(c), apply: (c) => c.replace(/ % /, ' / ') },
    { id: 'string-eq', say: 'сравнил(а) строки через == вместо equals', test: (c) => /\.equals\(/.test(c), apply: (c) => c.replace(/(\w+)\.equals\(([^)]*)\)/, '$1 == $2') },
    cmpOff, typo,
    { id: 'no-space', say: 'забыл(а) пробел между числами в выводе', test: (c) => /\+ " " \+/.test(c), apply: (c) => c.replace(/\+ " " \+/, '+') },
  ],
};

function mutate(code, r, lang = 'python') {
  const ok = MUTATORS[lang].filter((m) => m.test(code));
  if (!ok.length) return { code: code.replace(/\S\s*$/, ''), say: 'не дописал(а) программу до конца' };
  const m = r.pick(ok);
  return { code: m.apply(code), say: m.say, id: m.id };
}

// ---------------------------------------------------------------- профили учеников
const FIRST = ['Данияр', 'Аружан', 'Нурлан', 'Айгерим', 'Ерлан', 'Мадина', 'Тимур', 'Дана', 'Алихан', 'Жанель',
  'Санжар', 'Камила', 'Бекзат', 'Томирис', 'Арман', 'Алия', 'Ильяс', 'Меруерт', 'Руслан', 'Асель',
  'Айдос', 'Дильназ', 'Ержан', 'Сабина', 'Олжас', 'Аяулым', 'Темирлан', 'Карина', 'Нурсултан', 'Амина',
  'Ислам', 'Жансая', 'Максат', 'Лейла', 'Әлібек', 'Гульназ', 'Адиль', 'Инкар', 'Рустем', 'Зарина'];
const LAST = 'АБВГДЕЖЗИКЛМНОПРСТУХШЫЭЮЯ';
const LANG_SHORT = { python: 'PY', cpp: 'CPP', java: 'JAVA' };

function profile(r) {
  return {
    pInit: +r.range(0.02, 0.25).toFixed(3),     // что уже знает (почти ничего)
    pLearn: +r.range(0.16, 0.42).toFixed(3),    // скорость обучения
    slip: +r.range(0.04, 0.14).toFixed(3),      // невнимательность, когда тема уже понятна
    energy: r.int(14, 24),                      // сколько действий за занятие
    persistence: r.int(3, 5),                   // сколько попыток на задачу, прежде чем звать на помощь
    reader: r() < 0.35,                         // любит читать теорию в библиотеке, а не в классе
    seed: r.int(1, 1e9),
  };
}

/**
 * Класс как в университете: на каждый язык `groups` академических групп по `size` студентов.
 * Условие назначается ГРУППЕ ЦЕЛИКОМ (кластерная рандомизация, как в реальном эксперименте):
 * половина групп каждого языка — «Арена», половина — «Контроль».
 */
function makeCohort({ langs, groups, size, seed, prefix = '', used = new Set() }) {
  const r = rng(seed);
  const name = () => {
    for (;;) {
      const n = `${r.pick(FIRST)} ${r.pick([...LAST])}.`;
      if (!used.has(n)) { used.add(n); return n; }
    }
  };
  const out = [];
  for (const lang of langs) {
    const conds = r.shuffle(Array.from({ length: groups }, (_, k) => (k % 2 === 0 ? 'arena' : 'control')));
    for (let g = 0; g < groups; g++) {
      const groupName = `${prefix}${LANG_SHORT[lang]}-${g + 1}`;
      for (let i = 0; i < size; i++) out.push({ name: name(), lang, groupName, group: conds[g], ...profile(r) });
    }
  }
  return out;
}

// ---------------------------------------------------------------- «мозг»
class SimBrain {
  /** world: допущения модели о том, как Арена влияет на обучение (меняются флагами run.js). */
  constructor(profile, world) {
    this.p = profile;
    this.w = world;
    this.r = rng(profile.seed);
    this.known = {};
    TOPICS.forEach((t, i) => { this.known[t.id] = this.r() < profile.pInit * Math.max(0, 1 - i / 16); });
    this.kind = 'sim';
  }

  knows(topic) { return !!this.known[topic]; }
  mastery() { return TOPICS.filter((t) => this.known[t.id]).length; }

  /** Учебная ситуация: шанс выучить тему. Возвращает true, если тема только что «щёлкнула». */
  learn(topic, weight) {
    if (!topic || this.known[topic]) return false;
    if (this.r() < Math.min(0.95, this.p.pLearn * weight)) { this.known[topic] = true; return true; }
    return false;
  }

  readExample(topic) { return this.learn(topic, 0.55); }
  reread(topic) { return this.learn(topic, 0.5); }

  async answerQuiz(q, topic) {
    const bank = BY_ID.get(q.id);
    const ok = this.knows(topic) ? this.r() > this.p.slip : this.r() < 1 / q.options.length;
    if (ok) return bank.correct;
    return this.r.pick(q.options.map((o) => o.id).filter((id) => id !== bank.correct));
  }

  afterQuiz(topic, correct) { return this.learn(topic, correct ? 0.2 : 0.4); }

  async writeCode(task, topic) {
    const bank = BY_ID.get(task.id);
    const lang = this.p.lang;
    if (this.copied === task.id) { this.copied = null; return { code: bank.solutions[lang], plan: 'переписываю решение преподавателя', copied: true }; }
    const ok = this.knows(topic) ? this.r() > this.p.slip * 1.6 : this.r() < 0.04;
    if (ok) return { code: bank.solutions[lang], plan: 'кажется, понял(а), как решать' };
    const m = mutate(bank.solutions[lang], this.r, lang);
    return { code: m.code, plan: m.say, mistake: m.say };
  }

  afterSubmit(topic, accepted) { return accepted ? false : this.learn(topic, 0.45); }

  /** Подсказка преподавателя: хорошая сильно помогает, бесполезная почти нет,
   *  а «слитое» решение даёт сдать задачу, но саму тему агент понимает хуже. */
  receiveHint(topic, text, quality = 'good', taskId) {
    if (quality === 'leak') { this.copied = taskId; return this.learn(topic, 0.3); }
    return this.learn(topic, quality === 'bad' ? 0.15 : 1.6);
  }

  // --------------------------------------------------- Арена
  /** Раунд дуэли — повторение пройденной темы (retrieval practice). Вес задаётся миром. */
  arenaPractice(topic) { return this.w.arenaLearn > 0 ? this.learn(topic, this.w.arenaLearn) : false; }

  async duelQuiz(q, topic) {
    const bank = BY_ID.get(q.id);
    const p = topic ? (this.knows(topic) ? 1 - this.p.slip : 1 / q.options.length)
      : 0.25 + 0.7 * (this.mastery() / TOPICS.length);
    return this.r() < p ? bank.correct : this.r.pick(q.options.map((_, i) => i).filter((i) => i !== bank.correct));
  }

  /** Debug / race в дуэли: шанс успеха растёт с общим числом освоенных тем. */
  async duelCode(task, lang) {
    const bank = BY_ID.get(task.id);
    const p = 0.12 + 0.75 * (this.mastery() / TOPICS.length);
    const ok = this.r() < p;
    if (bank.type === 'debug') {
      const v = variant(bank, lang);
      return { line: ok || this.r() < 0.3 ? v.bugLines[0] : 1, code: ok ? v.fix : v.code };
    }
    return { code: ok ? bank.solutions[lang] : mutate(bank.solutions[lang], this.r, lang).code };
  }
}

module.exports = { SimBrain, makeCohort, mutate, rng, MUTATORS, PRACTICE, LANG_SHORT };
