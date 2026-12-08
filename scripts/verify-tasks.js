/**
 * Самопроверка всего контента на трёх языках (Python, C++, Java):
 *   - в каждом debug-задании баг действительно ломает хотя бы один тест,
 *     а эталонное исправление проходит ВСЕ тесты;
 *   - эталонные решения race/boss и задач курса проходят все тесты,
 *     а стартовый шаблон — нет;
 *   - каждый пример из уроков компилируется и запускается без ошибок;
 *   - у всех вопросов квиза корректный индекс ответа.
 * Запуск: npm run verify   (нужны python3, g++ и javac/java)
 */
const { ALL, TOPICS, LESSONS, LANG_KEYS, starterOf } = require('../server/tasks');
const judge = require('../server/judge');

(async () => {
  const t0 = Date.now();
  const langs = LANG_KEYS.filter((l) => judge.AVAILABLE[l]);
  const missing = LANG_KEYS.filter((l) => !judge.AVAILABLE[l]);
  if (missing.length) console.log(`⚠️  Не установлены: ${missing.join(', ')} — их задания пропущены\n`);

  let fails = 0, checks = 0;
  const bad = (msg, extra) => { fails++; console.log('  ✗ ' + msg); if (extra) console.log('    ' + JSON.stringify(extra).slice(0, 600)); };
  const jobs = [];
  const job = (p) => { checks++; jobs.push(p); };

  for (const q of ALL.quiz) if (!(q.correct >= 0 && q.correct < q.options.length)) bad(`${q.id}: неверный correct`);
  console.log(`quiz: ${ALL.quiz.length} вопросов`);

  for (const t of ALL.debug) for (const lang of langs) {
    const v = t.variants[lang];
    if (!v) continue;
    const lines = v.code.split('\n').length;
    if (!v.bugLines.every((n) => n >= 1 && n <= lines)) bad(`${t.id}/${lang}: bugLines вне кода`);
    job(Promise.all([judge.testCode(lang, v.code, t.tests), judge.testCode(lang, v.fix, t.tests)]).then(([b, f]) => {
      const bp = b.results ? b.passed : 0;
      if (!(bp < t.tests.length && f.passed === t.tests.length)) bad(`debug ${t.id}/${lang}: баг ${bp}, фикс ${f.passed}/${t.tests.length}`, f);
    }));
  }
  for (const t of [...ALL.race, ...ALL.boss, ...ALL.practice]) for (const lang of langs) {
    job(Promise.all([judge.testCode(lang, t.solutions[lang], t.tests), judge.testCode(lang, starterOf(t, lang), t.tests)]).then(([r, s]) => {
      if (r.passed !== t.tests.length) bad(`${t.type} ${t.id}/${lang}: эталон ${r.passed}/${t.tests.length}`, r);
      if (s.results && s.passed === t.tests.length) bad(`${t.type} ${t.id}/${lang}: шаблон уже проходит тесты`);
    }));
  }
  for (const lang of langs) for (const topic of TOPICS) {
    const les = LESSONS[lang][topic.id];
    if (!les) { bad(`нет урока ${lang}/${topic.id}`); continue; }
    les.sections.forEach((s, i) => job(judge.execCode(lang, s.code, s.input || '').then((r) => {
      const err = r.fatal || r.compile_error || r.error;
      if (err) bad(`урок ${lang}/${topic.id} пример ${i + 1}`, err);
    })));
  }

  await Promise.all(jobs);
  console.log(`debug: ${ALL.debug.length} · race: ${ALL.race.length} · boss: ${ALL.boss.length} · практика курса: ${ALL.practice.length} · тем: ${TOPICS.length}`);
  console.log(`проверок на языках ${langs.join(', ')}: ${checks}, ${((Date.now() - t0) / 1000).toFixed(1)} с`);
  console.log(fails ? `\n${fails} проблем ❌` : '\nВесь контент корректен ✅');
  process.exit(fails ? 1 : 0);
})();
