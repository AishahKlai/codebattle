/**
 * ИИ-агент «преподаватель» (по одному на язык: Python, C++, Java).
 * Работает через панель преподавателя платформы (teacher_students / course_task / create_room)
 * и видит то же, что видел бы живой преподаватель.
 *
 *   • Утром смотрит панель своих групп.
 *   • Днём идёт к ученику, который позвал на помощь, и даёт подсказку без готового решения
 *     (принцип CodeHelp/CodeAid). В офлайн-режиме это подсказки курса, в LLM-режиме — объяснение по коду.
 *   • Вечером пишет отчёт по группам «Арена» и «Контроль».
 *   • В конце семестра проводит групповую битву и вручает дипломы.
 *
 * Преподаватель НЕ идеален (характер задаётся параметрами, их проверяет ИИ-директор):
 *   • к концу занятия устаёт и может уснуть в кабинете — тогда ученик ждёт;
 *   • иногда даёт бесполезную подсказку, изредка нарушает правило и выдаёт готовое решение.
 * Предупреждения директора делают его внимательнее.
 * Ко всем группам своего языка преподаватель относится одинаково — отличается только доступ к Арене.
 */
const { Client } = require('./client');
const { teacherHint } = require('./llm');
const { LANG_NAME, PRACTICE } = require('../server/tasks');
const { LANG_SHORT, rng } = require('./learner');

const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const USELESS = ['Подумай ещё немного, у тебя почти получилось.', 'Перечитай условие внимательнее.', 'Попробуй ещё раз, всё придёт с практикой.'];

class TeacherAgent {
  constructor({ url, world, brain, lang, conditions, seed, hire = 1 }) {
    this.url = url;
    this.world = world;
    this.brain = brain; // 'sim' | 'llm'
    this.lang = lang;
    this.conditions = conditions; // groupName -> 'arena' | 'control' (протокол эксперимента)
    this.hire = hire;
    this.id = `t-${lang}-${hire}`;
    this.name = `ИИ-преподаватель ${LANG_NAME[lang]}${hire > 1 ? ` №${hire}` : ''}`;
    this.prefix = '';
    this.r = rng(seed);
    // характер: у каждого преподавателя свой
    this.trait = {
      diligence: +this.r.range(0.55, 0.9).toFixed(2), // чем выше, тем реже засыпает
      badRate: +this.r.range(0.06, 0.2).toFixed(2),   // доля бесполезных подсказок
      leakRate: +this.r.range(0.02, 0.07).toFixed(2), // доля подсказок с готовым решением (нарушение)
    };
    this.t = 0;
    this.zone = 'office';
    this.queue = Promise.resolve();
    this.hintIdx = {};
    this.dayStart = 0;
    this.log = [];        // журнал консультаций: его проверяет директор
    this.kpi = { visits: 0, waitSum: 0, sleeps: 0, sleepMin: 0, woken: 0, bad: 0, leaks: 0, warnings: 0, reprimands: 0 };
    this.director = null;
  }

  say(text, kind = 'teacher') { this.world.emit(this.t, 'say', { who: this.id, text, kind }); }
  move(zone) {
    if (zone === this.zone) return;
    this.zone = zone;
    this.t += 2;
    this.world.emit(this.t, 'move', { who: this.id, to: zone });
  }

  async connect(adminClient, password) {
    const email = `ai.teacher.${this.lang}.${this.hire}@codebattle.kz`;
    await adminClient.call('admin_create', { email, name: this.name, password, role: 'teacher' });
    this.c = await new Client(this.url, this.id).connect();
    const r = await this.c.call('auth_login', { email, password });
    if (r.user.role !== 'teacher') throw new Error('Преподаватель не получил роль teacher');
    this.userId = r.user.id;
  }

  // ---------------------------------------------------- помощь ученику
  requestHelp(student, info) {
    const job = this.queue.then(() => this._help(student, info));
    this.queue = job.catch(() => null);
    return job;
  }

  /** Может ли преподаватель уснуть: усталость растёт к концу занятия, внимательность её сдерживает. */
  maybeSleep(at) {
    const hours = Math.max(0, (at - this.dayStart) / 60);
    const p = Math.min(0.6, (1 - this.trait.diligence) * (0.25 + hours * 0.35));
    if (this.r() >= p) return at;
    const natural = at + this.r.int(25, 70);
    const wake = this.director ? this.director.patrol(this, at, natural) : natural;
    this.kpi.sleeps++;
    this.kpi.sleepMin += wake - at;
    this.t = at;
    this.move('office');
    this.world.emit(at + 1, 'teacher_sleep', { who: this.id });
    this.world.emit(at + 1, 'say', { who: this.id, text: 'Zzz… (уснул в кабинете)', kind: 'bad' });
    this.world.emit(wake, 'teacher_wake', { who: this.id, byDirector: wake < natural });
    this.t = wake;
    return wake;
  }

  async _help(student, info) {
    const asked = Math.max(this.t, student.t);
    this.world.emit(asked, 'help', { who: student.id, task: info.title, teacher: this.id });
    const start = this.maybeSleep(asked);
    this.t = start;
    this.move(student.zone);
    const view = await this.c.call('course_task', { lang: this.lang, id: info.taskId }); // как преподаватель видит задачу
    let hint, quality = 'good';
    if (this.brain === 'llm') {
      hint = await teacherHint({ student: student.name, lang: this.lang, task: view.task, code: info.code, verdict: info.verdict, error: info.error, platformHints: view.hints });
    } else {
      const roll = this.r();
      if (roll < this.trait.leakRate) {
        quality = 'leak';
        hint = 'Ладно, смотри, как надо… (показывает готовое решение)';
      } else if (roll < this.trait.leakRate + this.trait.badRate) {
        quality = 'bad';
        hint = this.r.pick(USELESS);
      } else {
        const key = `${student.id}:${info.taskId}`;
        const k = this.hintIdx[key] || 0;
        this.hintIdx[key] = k + 1;
        const base = view.hints[Math.min(k, view.hints.length - 1)] || 'Разбей задачу на шаги и проверь каждый шаг на примере.';
        hint = info.verdict ? `Судья пишет ${info.verdict}. ${base}` : base;
      }
    }
    this.t += 5;
    const wait = this.t - asked;
    this.kpi.visits++;
    this.kpi.waitSum += wait;
    if (quality === 'bad') this.kpi.bad++;
    if (quality === 'leak') this.kpi.leaks++;
    this.log.push({ t: this.t, student: student.id, studentName: student.name, task: info.taskId, title: info.title, hint, quality, wait });
    this.say(`${student.name.split(' ')[0]}, ${hint}`, quality === 'good' ? 'hint' : 'bad');
    this.world.emit(this.t, 'teacher_visit', { who: student.id, teacher: this.id, task: info.title, wait, quality });
    student.t = Math.max(student.t, this.t);
    this.move('office');
    return { text: hint, quality };
  }

  /** Реакция на предупреждение директора: внимательность растёт, ошибок меньше. */
  warned(kind) {
    this.kpi.warnings++;
    if (kind === 'reprimand') this.kpi.reprimands++;
    this.trait.diligence = Math.min(0.97, +(this.trait.diligence + 0.12).toFixed(2));
    this.trait.badRate = +(this.trait.badRate * 0.6).toFixed(3);
    this.trait.leakRate = +(this.trait.leakRate * 0.4).toFixed(3);
  }

  // ---------------------------------------------------- панель преподавателя
  /** Группы текущего набора на этом языке, например «S2-CPP-». */
  groupPrefix() { return `${this.prefix}${LANG_SHORT[this.lang]}-`; }

  async classSnapshot() {
    const prefix = this.groupPrefix();
    const rows = (await this.c.call('teacher_students', { q: prefix.toLowerCase() })).filter((r) => (r.group || '').startsWith(prefix));
    const by = { arena: [], control: [] };
    for (const r of rows) { const g = this.conditions[r.group]; if (g) by[g].push(r); }
    return { rows, by };
  }

  async morningReview(n, dayStart) {
    this.dayStart = dayStart;
    this.t = dayStart - 20;
    this.move('office');
    const { rows } = await this.classSnapshot();
    const total = PRACTICE ? Object.keys(PRACTICE).length : 20;
    const done = rows.map((r) => r.langs[this.lang].topicsDone).sort((a, b) => a - b);
    const med = done[Math.floor(done.length / 2)] || 0;
    const lag = rows.filter((r) => r.langs[this.lang].topicsDone <= med - 3).length;
    const grads = rows.filter((r) => r.langs[this.lang].topicsDone >= total).length;
    this.say(`День ${n}. Панель: медиана — ${med} тем, окончили — ${grads}/${rows.length}.${lag ? ` Отстают на 3+ темы: ${lag}.` : ''}`);
  }

  async eveningReport(n, dayEnd) {
    this.t = Math.max(this.t, dayEnd);
    this.move('office');
    const total = Object.keys(PRACTICE).length;
    const { by } = await this.classSnapshot();
    const g = (list) => ({
      n: list.length,
      topics: +mean(list.map((r) => r.langs[this.lang].topicsDone)).toFixed(2),
      tasks: +mean(list.map((r) => r.langs[this.lang].tasks)).toFixed(2),
      attempts: +mean(list.map((r) => r.langs[this.lang].attempts)).toFixed(2),
      xp: +mean(list.map((r) => r.langs[this.lang].xp)).toFixed(1),
      done: list.filter((r) => r.langs[this.lang].topicsDone >= total).length,
    });
    const rep = { arena: g(by.arena), control: g(by.control) };
    this.say(`Итог дня ${n}: Арена — ${rep.arena.topics} тем в среднем, Контроль — ${rep.control.topics}.`);
    return rep;
  }

  // ---------------------------------------------------- групповая битва
  async groupBattle(students, at) {
    this.t = at;
    this.move('arena');
    const created = await this.c.call('create_room', { preset: 'quiz', lang: this.lang });
    const code = created.room.code;
    this.world.emit(this.t, 'battle_start', { code, lang: this.lang, teacher: this.id, players: students.map((s) => s.id) });
    this.say(`Итоговая битва «Быстрый квиз» по ${LANG_NAME[this.lang]}! Комната ${code}`, 'duel');
    for (const s of students) s.t = this.t;
    const joined = students.map((s) => s.battle(code));
    await new Promise((r) => setTimeout(r, 1500));
    await this.c.call('start');
    const res = await Promise.all(joined);
    await this.c.call('end').catch(() => null);
    const end = await this.c.wait('ended', 60000);
    this.t += 15;
    const rate = (a) => a.solved / Math.max(1, a.attempted);
    const worst = (end.analytics || []).filter((a) => a.attempted).sort((a, b) => rate(a) - rate(b))[0];
    this.world.emit(this.t, 'battle_end', { code, lang: this.lang, rows: end.rows.slice(0, 10).map((r) => ({ name: r.name, score: r.score, solved: r.solved })) });
    this.say(`Битва окончена. Лидер — ${end.rows[0].name} (${end.rows[0].score}).${worst && worst.title ? ` Сложнее всего: «${worst.title}».` : ''}`);
    for (const s of students) { s.t = this.t; s.move('gate'); }
    return { code, rows: end.rows, analytics: end.analytics, perStudent: res };
  }
}

module.exports = { TeacherAgent };
