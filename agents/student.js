/**
 * ИИ-агент «ученик». Проходит Академию по-честному, через обычный API платформы:
 * урок (запуск каждого примера) → квиз (с блокировкой после ошибки) → практика (судья).
 * Агенты экспериментальной группы после занятий выходят в Арену на дуэли 1 на 1.
 *
 * Каждое действие двигает «часы» агента (логические минуты) и пишет событие в мир (world.js),
 * поэтому за прогоном можно наблюдать на карте.
 */
const { Client } = require('./client');
const { TOPICS } = require('../server/tasks');

const COST = { example: 3, lessonDone: 1, quiz: 2, reread: 4, submit: 6, duel: 12, walk: 2 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class StudentAgent {
  constructor({ profile, brain, url, world, id }) {
    this.p = profile;
    this.name = profile.name;
    this.group = profile.group;
    this.lang = profile.lang;
    this.groupName = profile.groupName;
    this.finishedDay = null;
    this.lastSnap = null;
    this.brain = brain;
    this.url = url;
    this.world = world;
    this.id = id;
    this.t = 0;
    this.zone = 'dorm';
    this.finished = false;
    this.studied = new Set();
    this.sessionAttempts = {};
    this.stats = {
      quiz: { first: 0, firstOk: 0, answers: 0 },
      tasks: { first: 0, firstOk: 0, submits: 0, accepted: 0 },
      verdicts: {}, mistakes: {}, help: 0, hints: 0, hintQuality: {},
      duels: { played: 0, wins: 0, rounds: 0, roundsOk: 0 },
      perSession: [],
    };
  }

  // ---------------------------------------------------- связь с миром
  say(text, kind = 'info') { this.world.emit(this.t, 'say', { who: this.id, text, kind }); }
  move(zone) {
    if (zone === this.zone) return;
    this.zone = zone;
    this.t += COST.walk;
    this.world.emit(this.t, 'move', { who: this.id, to: zone });
  }
  tick(min) { this.t += min; }

  async connect(email, password) {
    this.c = await new Client(this.url, this.name).connect();
    this.email = email;
    this.password = password;
    const r = await this.c.call('auth_register', { email, name: this.name, password, group: this.groupName });
    this.userId = r.user.id;
  }

  async progress(force) {
    const o = await this.c.call('course_overview', { lang: this.lang });
    const solved = o.topics.reduce((s, t) => s + t.progress.solved, 0);
    const snap = { who: this.id, topicsDone: o.done, xp: o.xp, rank: o.rank, solved };
    // в журнал — только когда что-то изменилось (180 агентов, иначе запись раздувается)
    const prev = this.lastSnap;
    if (force || !prev || prev.topicsDone !== snap.topicsDone || prev.rank !== snap.rank || snap.xp - prev.xp >= 40) {
      this.world.emit(this.t, 'progress', snap);
      this.lastSnap = snap;
    }
    return { o, snap };
  }

  // ---------------------------------------------------- занятие в Академии
  async academySession(dayStart, n, teacher) {
    this.t = dayStart + Math.floor(Math.random() * 15);
    this.sessionAttempts = {};
    let budget = this.p.energy + (this.bonusEnergy || 0);
    this.bonusEnergy = 0;
    this.move('gate');
    if (this.finished) {
      this.move('lib');
      this.tick(30);
      this.say(this.p.group === 'arena' ? 'Курс пройден 🎓 Повторяю темы и жду дуэлей' : 'Курс пройден 🎓 Повторяю конспекты в библиотеке', 'ok');
      return this.endSession(n);
    }

    while (budget > 0) {
      const { o } = await this.progress();
      const cur = o.topics.find((t) => !t.locked && !t.progress.complete);
      if (!cur) {
        this.finished = true;
        this.finishedDay = n;
        this.world.emit(this.t, 'finished', { who: this.id, day: n });
        this.say(`Все ${o.topics.length} тем пройдены! 🎓`, 'win');
        break;
      }
      const top = await this.c.call('course_topic', { lang: this.lang, topic: cur.id });
      const st = top.progress;
      // лекция в актовом зале (одна группа факультета в день, в начале занятия)
      if (this.lectureToday) {
        this.lectureToday = false;
        this.move('hall');
        this.say(`Лекция в актовом зале: «${cur.title}»`, 'info');
        this.tick(35);
        if (this.brain.reread(cur.id)) this.say('После лекции стало понятнее 💡', 'idea');
        budget -= 2;
        continue;
      }
      // теорию «книжники» читают в библиотеке, квиз и задачи решают за своим компьютером в классе
      this.move(!st.lesson && this.p.reader ? 'lib' : `topic:${cur.id}`);

      // 1. теория: запустить каждый пример
      if (!st.lesson) {
        if (this.brain.study && !this.studied.has(cur.id)) {
          this.say(`Читаю теорию: «${cur.title}»`);
          await this.brain.study(cur.id, top.sections);
        }
        this.studied.add(cur.id);
        const i = top.sections.findIndex((s) => !s.ran);
        if (i >= 0) {
          const s = top.sections[i];
          await this.c.call('course_exec', { lang: this.lang, code: s.code, input: s.input, topic: cur.id, example: i });
          this.tick(COST.example);
          if (this.brain.readExample(cur.id)) this.say('Ага, понятно! 💡', 'idea');
          else if (i === 0) this.say(`Тема ${cur.n}: «${cur.title}» — запускаю примеры урока`);
        } else {
          const r = await this.c.call('course_lesson_done', { lang: this.lang, topic: cur.id });
          this.tick(COST.lessonDone);
          this.say(`Теория изучена (+${r.xp} XP)`, 'ok');
        }
        budget--;
        continue;
      }

      // 2. квиз
      const open = top.quiz.filter((q) => !q.answered);
      if (open.length) {
        const q = open.find((x) => x.lockedFor <= 0);
        if (!q) {
          // после ошибки в квизе идёт в библиотеку перечитать тему, потом вернётся за парту
          this.move('lib');
          this.tick(COST.reread);
          if (this.brain.reread(cur.id)) this.say(`Библиотека: перечитал(а) «${cur.title}» — теперь ясно 💡`, 'idea');
          else this.say(`Библиотека: перечитываю «${cur.title}»…`);
          await sleep(Math.min(...open.map((x) => x.lockedFor)) + 5);
          budget--;
          continue;
        }
        const option = await this.brain.answerQuiz(q, cur.id);
        const r = await this.c.call('course_quiz', { lang: this.lang, id: q.id, option });
        this.tick(COST.quiz);
        this.stats.quiz.answers++;
        if (r.tries === 1) { this.stats.quiz.first++; if (r.correct) this.stats.quiz.firstOk++; }
        this.brain.afterQuiz(cur.id, r.correct);
        this.say(r.correct ? `Квиз: верно ✓ (+${r.xp} XP)` : 'Квиз: неверно ✗ — подожду и подумаю', r.correct ? 'ok' : 'bad');
        budget--;
        continue;
      }

      // 3. практика: судья проверяет на скрытых тестах
      const task = top.tasks.find((x) => !x.solved);
      if (!task) { budget--; continue; }
      const tries = (this.sessionAttempts[task.id] || 0);
      if (tries >= this.p.persistence) {
        if (this.helpAsked === task.id) { this.say('Сегодня уже не получится, продолжу завтра 😓', 'bad'); break; }
        this.helpAsked = task.id;
        this.stats.help++;
        this.say(`Не получается «${task.title}»… Нужна помощь преподавателя 🙋`, 'help');
        const hint = await teacher.requestHelp(this, { taskId: task.id, topic: cur.id, title: task.title, ...this.lastTry });
        if (hint) {
          this.stats.hints++;
          this.stats.hintQuality[hint.quality] = (this.stats.hintQuality[hint.quality] || 0) + 1;
          this.brain.receiveHint(cur.id, hint.text, hint.quality, task.id);
          this.sessionAttempts[task.id] = 0;
        }
        continue;
      }
      const view = await this.c.call('course_task', { lang: this.lang, id: task.id });
      const w = await this.brain.writeCode(view.task, cur.id);
      const before = view.attempts;
      const r = await this.c.call('course_submit', { lang: this.lang, id: task.id, code: w.code });
      this.tick(COST.submit);
      this.sessionAttempts[task.id] = tries + 1;
      const ok = r.verdict === 'Accepted';
      const s = this.stats;
      s.tasks.submits++;
      s.verdicts[r.verdict] = (s.verdicts[r.verdict] || 0) + 1;
      if (before === 0) { s.tasks.first++; if (ok) s.tasks.firstOk++; }
      if (w.mistake) s.mistakes[w.mistake] = (s.mistakes[w.mistake] || 0) + 1;
      const err = r.results && r.results.find((x) => !x.ok && x.error);
      this.lastTry = { code: w.code, verdict: r.verdict, error: err && err.error ? `${err.error.type}: ${err.error.message}` : '' };
      this.brain.afterSubmit(cur.id, ok, { id: task.id, ...this.lastTry });
      if (ok) {
        s.tasks.accepted++;
        this.helpAsked = null;
        this.say(`«${task.title}»: Accepted ✅ +${r.xp} XP${r.topicComplete ? ' — тема пройдена!' : ''}`, 'ok');
      } else {
        this.say(`«${task.title}»: ${r.verdict} ✗${w.mistake ? ` (${w.mistake})` : ''}`, 'bad');
      }
      budget--;
    }
    return this.endSession(n);
  }

  async endSession(n) {
    const { snap } = await this.progress(true);
    this.stats.perSession[n] = snap.topicsDone;
    this.move('gate');
    this.world.emit(this.t, 'leave', { who: this.id });
    return snap;
  }

  // ---------------------------------------------------- Арена
  /** Одна дуэль через матчмейкинг. first=true — агент встаёт в очередь первым. */
  async duelQueue() {
    this.c.drain();
    this.move('arena');
    const r = await this.c.call('duel_find', { lang: this.lang });
    return r;
  }

  async duelPlay(rivalName) {
    const s = this.stats.duels;
    const pool = TOPICS.slice(0, Math.max(1, (this.stats.perSession.at(-1) || 0) + 1)).map((t) => t.id);
    await this.c.wait('started', 15000);
    this.say(`Дуэль с ${rivalName}! ⚔️`, 'duel');
    for (let guard = 0; guard < 20; guard++) {
      let r;
      try { r = await this.c.call('task'); } catch (e) { break; }
      if (r.done) break;
      const t = r.task;
      s.rounds++;
      if (this.brain.arenaPractice(pool[Math.floor(Math.random() * pool.length)])) this.say('В дуэли вспомнил(а) тему 💡', 'idea');
      if (t.type === 'quiz') {
        const topic = t.id.startsWith(`c-${this.lang}-`) ? t.id.split('-')[2] : null;
        const a = await this.c.call('answer', { option: await this.brain.duelQuiz(t, topic) });
        if (a.correct) s.roundsOk++;
        continue;
      }
      const w = await this.brain.duelCode(t, this.lang);
      if (t.type === 'debug') { try { await this.c.call('pinpoint', { line: w.line }); } catch { /* */ } }
      let res = null;
      try { res = await this.c.call('submit', { code: w.code }); } catch { /* раунд мог закончиться — пропускаем */ }
      if (res && res.verdict === 'Accepted') s.roundsOk++;
      else { try { await this.c.call('skip'); } catch { /* */ } }
    }
    // дуэль закончится, когда оба доиграют; если соперник «завис», не роняем весь прогон
    const end = await this.c.wait('ended', 120000).catch(() => null);
    if (!end) {
      this.tick(COST.duel);
      this.say('Дуэль не завершилась (соперник не доиграл)', 'bad');
      this.c.drain();
      return { won: false, score: 0 };
    }
    this.tick(COST.duel);
    s.played++;
    const me = end.rows.find((x) => x.userId === this.userId);
    const won = !!end.winner && end.rows[0].userId === this.userId;
    if (won) s.wins++;
    // допущение мира: после дуэли растёт мотивация — на следующем занятии больше действий
    if (this.brain.w && this.brain.w.arenaEnergy) this.bonusEnergy = this.brain.w.arenaEnergy;
    this.say(won ? `Победа в дуэли! 🏆 (${me ? me.score : 0} очков)` : `Дуэль проиграна (${me ? me.score : 0} очков), в следующий раз!`, won ? 'win' : 'bad');
    this.c.drain();
    return { won, score: me ? me.score : 0 };
  }

  // ---------------------------------------------------- групповая битва преподавателя
  async battle(code) {
    this.c.drain();
    this.move('arena');
    await this.c.call('join', { code });
    await this.c.wait('started', 20000);
    let ok = 0, total = 0;
    for (let guard = 0; guard < 30; guard++) {
      let r;
      try { r = await this.c.call('task'); } catch { break; }
      if (r.done) break;
      total++;
      const t = r.task;
      if (t.type === 'quiz') {
        const topic = t.id.startsWith(`c-${this.lang}-`) ? t.id.split('-')[2] : null;
        const a = await this.c.call('answer', { option: await this.brain.duelQuiz(t, topic) });
        if (a.correct) ok++;
      } else {
        const w = await this.brain.duelCode(t, this.lang);
        const res = await this.c.call('submit', { code: w.code }).catch(() => null);
        if (res && res.verdict === 'Accepted') ok++; else await this.c.call('skip').catch(() => null);
      }
    }
    this.say(`Групповая битва: ${ok}/${total} заданий`, ok / Math.max(1, total) >= 0.6 ? 'win' : 'info');
    return { ok, total };
  }
}

module.exports = { StudentAgent, COST };
