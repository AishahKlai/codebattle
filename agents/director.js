/**
 * ИИ-директор (ректор) — проверяет трёх преподавателей. Работает с правами администратора платформы
 * (admin_stats, teacher_students) и читает журнал консультаций преподавателей.
 *
 *   • Днём делает обходы (каждые ~50 минут занятия). Спящего преподавателя будит: студенты ждут.
 *   • Вечером проводит аудит: время ожидания студентов, бесполезные подсказки, слитые готовые решения
 *     (нарушение академической честности), отставание курса.
 *   • За нарушения выносит предупреждение, за повторные — выговор. 2 выговора или 4 предупреждения — увольнение. После этого преподаватель
 *     становится внимательнее (см. TeacherAgent.warned).
 *   • Открывает выпускной.
 * В LLM-режиме качество подсказок оценивает модель; в офлайн-режиме директор замечает нарушения
 * с заданной вероятностью (не всё видно с первого взгляда).
 */
const { Client } = require('./client');
const { ask } = require('./llm');
const { LANG_NAME } = require('../server/tasks');
const { rng } = require('./learner');

const ROUND_MIN = 50;

class DirectorAgent {
  constructor({ url, world, brain, seed }) {
    this.url = url;
    this.world = world;
    this.brain = brain;
    this.id = 'director';
    this.name = 'ИИ-директор';
    this.r = rng(seed);
    this.zone = 'rectorate';
    this.t = 0;
    this.dayStart = 0;
    this.incidents = [];
    this.audits = [];
  }

  emit(t, type, d) { this.world.emit(t, type, d); }
  sayAt(t, text, kind = 'director') { this.emit(t, 'say', { who: this.id, text, kind }); }
  moveAt(t, to) { this.emit(t, 'move', { who: this.id, to }); }

  async connect(adminClient, password) {
    const email = 'ai.director@codebattle.kz';
    await adminClient.call('admin_create', { email, name: this.name, password, role: 'admin' });
    this.c = await new Client(this.url, 'director').connect();
    await this.c.call('auth_login', { email, password });
  }

  startDay(n, dayStart, teachers) {
    this.dayStart = dayStart;
    for (const t of teachers) t.today = { sleeps: 0, woken: 0, from: dayStart };
    this.sayAt(dayStart - 25, `День ${n}. Начинаю обход: проверяю кабинеты и аудитории.`);
  }

  /**
   * Преподаватель уснул в момент `at` и сам проснулся бы в `natural`.
   * Возвращает момент, когда он реально проснётся (раньше, если его застанет обход директора).
   */
  patrol(teacher, at, natural) {
    teacher.today = teacher.today || { sleeps: 0, woken: 0 };
    teacher.today.sleeps++;
    const k = Math.ceil((at - this.dayStart) / ROUND_MIN);
    let round = this.dayStart + Math.max(1, k) * ROUND_MIN;
    if (this.r() > 0.85) round += ROUND_MIN; // на этом обходе не заметил
    if (round >= natural) return natural;
    teacher.today.woken++;
    teacher.kpi.woken++;
    const off = `office:${teacher.lang}`;
    this.moveAt(round - 2, off);
    this.sayAt(round, `${teacher.name}, просыпайтесь! Студенты ждут помощи.`, 'bad');
    this.emit(round + 1, 'say', { who: teacher.id, text: 'Простите, уже иду!', kind: 'teacher' });
    this.moveAt(round + 6, 'rectorate');
    this.incidents.push({ t: round, teacher: teacher.id, type: 'sleep' });
    return round + 2;
  }

  /** Оценить подсказку: есть ли в ней готовое решение / польза. */
  async judgeHint(entry) {
    if (this.brain === 'llm') {
      const out = await ask('Ты — директор, проверяешь подсказки преподавателей студентам. Ответь одним словом: LEAK (дано готовое решение или полный код), BAD (подсказка бесполезна) или OK.',
        `Подсказка: «${entry.hint}»`, 5).catch(() => 'OK');
      return /LEAK/i.test(out) ? 'leak' : /BAD/i.test(out) ? 'bad' : 'good';
    }
    // офлайн: директор видит не всё
    if (entry.quality === 'leak') return this.r() < 0.85 ? 'leak' : 'good';
    if (entry.quality === 'bad') return this.r() < 0.6 ? 'bad' : 'good';
    return 'good';
  }

  async eveningAudit(n, teachers, at) {
    let t = at;
    this.moveAt(t, 'rectorate');
    const stats = await this.c.call('admin_stats');
    const rows = await this.c.call('teacher_students', {});
    const kpis = [];
    for (const tc of teachers) {
      const today = tc.log.filter((e) => e.t >= this.dayStart - 60);
      const verdicts = await Promise.all(today.map((e) => this.judgeHint(e)));
      const leaks = verdicts.filter((v) => v === 'leak').length;
      const bad = verdicts.filter((v) => v === 'bad').length;
      const avgWait = today.length ? today.reduce((s, e) => s + e.wait, 0) / today.length : 0;
      const sleeps = (tc.today || {}).sleeps || 0;
      const mine = rows.filter((r) => (r.group || '').startsWith(tc.groupPrefix()));
      const avgTopics = mine.length ? mine.reduce((s, r) => s + r.langs[tc.lang].topicsDone, 0) / mine.length : 0;
      let action = null, reason = '';
      if (leaks) { action = tc.kpi.warnings >= 2 ? 'reprimand' : 'warning'; reason = `выдал(а) готовое решение студенту (${leaks})`; }
      else if (sleeps >= 2) { action = 'warning'; reason = `спал(а) на работе ${sleeps} раза`; }
      else if (bad >= 2) { action = 'warning'; reason = `бесполезные подсказки (${bad})`; }
      else if (avgWait > 30) { action = 'warning'; reason = `студенты ждали помощи в среднем ${Math.round(avgWait)} мин`; }
      if (action) {
        t += 3;
        this.moveAt(t, `office:${tc.lang}`);
        t += 2;
        this.sayAt(t, `${action === 'reprimand' ? 'ВЫГОВОР' : 'Предупреждение'}: ${tc.name} — ${reason}.`, 'bad');
        this.emit(t + 1, 'say', { who: tc.id, text: 'Понял(а), исправлюсь.', kind: 'teacher' });
        tc.warned(action);
        this.incidents.push({ t, teacher: tc.id, type: action, reason });
      }
      const fire = tc.kpi.reprimands >= 2 || tc.kpi.warnings >= 4;
      if (fire) {
        t += 3;
        this.moveAt(t, `office:${tc.lang}`);
        t += 2;
        this.sayAt(t, `${tc.name}, вы уволены: ${tc.kpi.reprimands} выговор(а), ${tc.kpi.warnings} предупреждений. Завтра придёт новый преподаватель.`, 'bad');
        this.incidents.push({ t, teacher: tc.id, type: 'fired' });
        tc.fired = true;
      }
      kpis.push({ fired: !!fire, teacher: tc.id, lang: tc.lang, name: tc.name, consultations: today.length, avgWait: +avgWait.toFixed(1), sleeps,
                  woken: (tc.today || {}).woken || 0, bad, leaks, avgTopics: +avgTopics.toFixed(2),
                  action, reason, warnings: tc.kpi.warnings, reprimands: tc.kpi.reprimands, diligence: tc.trait.diligence });
    }
    t += 4;
    this.moveAt(t, 'rectorate');
    const ok = kpis.filter((k) => !k.action).map((k) => LANG_NAME[k.lang]);
    this.sayAt(t + 1, `Аудит дня ${n}: на платформе ${stats.users} пользователей, дуэлей ${stats.duels}. ${ok.length ? `Без замечаний: ${ok.join(', ')}.` : 'Замечания у всех.'}`);
    const audit = { day: n, kpis };
    this.audits.push(audit);
    this.emit(t + 1, 'director_audit', audit);
    this.t = t + 2;
    return audit;
  }
}

module.exports = { DirectorAgent };
