/**
 * Тема Академии: теория → квиз → практика (каждый этап открывается после предыдущего).
 * Проверка идёт на сервере, страница только показывает состояние.
 */
import api from '../services/api.js';
import sound from '../services/sound.js';
import S, { setXp } from '../state/store.js';
import { navigate } from '../routing/router.js';
import { $, esc, qs, qsa } from '../utils/dom.js';
import { langBadge } from '../utils/lang.js';
import { highlight, rich } from '../utils/highlight.js';
import { explainError } from '../utils/explain.js';
import { toast } from '../components/Toast.js';
import { CodeExample } from '../components/CodeExample.js';
import { QuizCard } from '../components/QuizCard.js';
import { TaskTile } from '../components/TaskTile.js';
import { ProgressBar } from '../components/ProgressBar.js';

let T = null;      // данные темы
let timers = [];

function addXp(n) { if (n) { setXp(S.xp + n); toast(`+${n} XP`, 'ok'); } }

function stepBadge(done, open, label) {
  return `<span class="step-badge ${done ? 'ok' : open ? 'open' : 'lock'}"><i class="fa-solid ${done ? 'fa-circle-check' : open ? 'fa-circle-dot' : 'fa-lock'}"></i> ${label}</span>`;
}

function render() {
  const t = T, p = t.progress;
  $('topic-lang').innerHTML = langBadge(t.lang);
  $('topic-n').textContent = t.topic.n;
  $('topic-title').innerHTML = `<i class="fa-solid ${t.topic.icon} text-emerald-400"></i> ${esc(t.topic.title)}`;
  $('topic-goal').textContent = t.topic.goal;
  $('topic-steps').innerHTML = stepBadge(p.lesson, true, `1. Теория ${p.examplesRun}/${p.examplesTotal}`)
    + stepBadge(p.quiz === p.quizTotal, p.quizOpen || t.staff, `2. Квиз ${p.quiz}/${p.quizTotal}`)
    + stepBadge(p.solved === p.tasksTotal, p.tasksOpen || t.staff, `3. Практика ${p.solved}/${p.tasksTotal}`);
  $('topic-bar').innerHTML = ProgressBar(p.pct);
  $('topic-nav').innerHTML = [
    ...t.sections.map((s, i) => `<a data-scroll="sec-${i}" class="${s.ran ? 'ok' : ''}"><i class="fa-solid ${s.ran ? 'fa-circle-check' : 'fa-book'}"></i> ${esc(s.h)}</a>`),
    `<a data-scroll="topic-quiz-wrap" class="${p.quiz === p.quizTotal ? 'ok' : ''}"><i class="fa-solid ${p.quizOpen || t.staff ? 'fa-question' : 'fa-lock'}"></i> Квиз ${p.quiz}/${p.quizTotal}</a>`,
    `<a data-scroll="topic-tasks-wrap" class="${p.solved === p.tasksTotal ? 'ok' : ''}"><i class="fa-solid ${p.tasksOpen || t.staff ? 'fa-code' : 'fa-lock'}"></i> Практика ${p.solved}/${p.tasksTotal}</a>`,
  ].join('');
  $('topic-sections').innerHTML = t.sections.map((s, i) => `
    <div class="cb-card lesson" id="sec-${i}">
      <h3><span class="n">${i + 1}</span> ${esc(s.h)}</h3>
      <div class="rich no-copy">${rich(s.text)}</div>
      ${CodeExample(i, s, t.lang)}
    </div>`).join('');
  renderReadBox();
  // квиз
  if (!p.quizOpen && !t.staff) {
    $('topic-quiz').innerHTML = `<div class="locked-box"><i class="fa-solid fa-lock"></i> Квиз откроется после теории: запусти все примеры урока (${p.examplesRun}/${p.examplesTotal}) и нажми «Я изучил(а) теорию».</div>`;
  } else {
    $('topic-quiz').innerHTML = t.quiz.map((q, i) => QuizCard(q, i, t.lang)).join('');
    t.quiz.forEach((q, i) => { if (q.lockedFor > 0) lockQuestion(i, q.lockedFor); });
  }
  // практика
  const tasksOpen = p.tasksOpen || t.staff;
  $('topic-tasks').innerHTML = (tasksOpen ? '' : '<div class="locked-box"><i class="fa-solid fa-lock"></i> Практика откроется, когда ты верно ответишь на все вопросы квиза.</div>')
    + t.tasks.map((x) => TaskTile(x, !tasksOpen)).join('');
  // навигация между темами
  $('topic-foot').innerHTML = `
    ${t.prev ? `<a href="/academy/${t.prev.id}" data-link class="btn btn-ghost"><i class="fa-solid fa-arrow-left"></i> ${esc(t.prev.n + '. ' + t.prev.title)}</a>` : '<span></span>'}
    ${t.next ? (p.complete || t.staff
      ? `<a href="/academy/${t.next.id}" data-link class="btn btn-primary">${esc(t.next.n + '. ' + t.next.title)} <i class="fa-solid fa-arrow-right"></i></a>`
      : `<span class="btn btn-ghost" style="opacity:.6;cursor:not-allowed" title="Сначала пройди эту тему полностью"><i class="fa-solid fa-lock"></i> ${esc(t.next.n + '. ' + t.next.title)}</span>`)
      : (p.complete ? '<a href="/arena" data-link class="btn btn-pink"><i class="fa-solid fa-khanda"></i> Курс пройден — в Арену!</a>' : '')}`;
}

function renderReadBox() {
  const p = T.progress;
  const left = p.examplesTotal - p.examplesRun;
  $('topic-read-box').innerHTML = p.lesson
    ? '<span class="text-emerald-400"><i class="fa-solid fa-circle-check"></i> Теория изучена</span> <span class="cb-muted text-xs">— переходи к квизу</span>'
    : `<div class="text-sm text-cyan-200 mb-2">Запущено примеров: <b class="${left ? 'text-amber-400' : 'text-emerald-400'}">${p.examplesRun} из ${p.examplesTotal}</b>${left ? ' — запусти каждый пример урока, посмотри на вывод, попробуй изменить код.' : ''}</div>
       <button class="btn btn-primary" data-act="lesson-done" ${left ? 'disabled' : ''}><i class="fa-solid fa-check"></i> Я изучил(а) теорию · +10 XP</button>`;
}

function lockQuestion(i, ms) {
  const card = qs(`[data-q="${i}"]`);
  if (!card) return;
  const btns = qsa('.q-opt2', card);
  btns.forEach((b) => (b.disabled = true));
  const until = Date.now() + ms;
  const wrap = card.querySelector('.q-explain-wrap');
  const tick = () => {
    const s = Math.ceil((until - Date.now()) / 1000);
    if (s <= 0) {
      clearInterval(timer);
      btns.forEach((b) => { b.disabled = false; b.classList.remove('wrong'); });
      wrap.innerHTML = '<div class="q-explain bad">Попробуй ещё раз. Подумай, а не угадывай 🙂</div>';
      return;
    }
    wrap.innerHTML = `<div class="q-explain bad"><b>Неверно.</b> Перечитай теорию и запусти пример — ответить снова можно через <b>${s}</b> с.</div>`;
  };
  const timer = setInterval(tick, 500);
  timers.push(timer);
  tick();
}

async function answer(i, optId, btn) {
  const q = T.quiz[i];
  const card = qs(`[data-q="${i}"]`);
  qsa('.q-opt2', card).forEach((b) => (b.disabled = true));
  try {
    const r = await api.call('course_quiz', { lang: T.lang, id: q.id, option: optId });
    if (!r.correct) {
      btn.classList.add('wrong');
      sound('wrong');
      lockQuestion(i, r.lockMs);
      return;
    }
    btn.classList.add('right');
    card.classList.add('done');
    card.querySelector('.q-explain-wrap').innerHTML = `<div class="q-explain ok"><b>Верно!</b> ${esc(r.explain)}${r.tries > 1 ? ` <span class="cb-muted">(попытка ${r.tries})</span>` : ''}</div>`;
    sound('correct');
    addXp(r.xp);
    q.answered = true;
    if (T.quiz.every((x) => x.answered)) {
      toast('Квиз пройден! Практика открыта 🎉', 'ok');
      await reload();
      document.getElementById('topic-tasks-wrap').scrollIntoView({ behavior: 'smooth' });
    }
  } catch (e) { toast(e.message, 'err'); qsa('.q-opt2', card).forEach((b) => (b.disabled = false)); }
}

async function runExample(box) {
  const i = +box.dataset.example;
  const ta = box.querySelector('[data-ex-ta]');
  const editing = !ta.classList.contains('hidden-i');
  const code = editing ? ta.value : (box._code ?? T.sections[i].code);
  const out = box.querySelector('[data-ex-out]');
  const btn = box.querySelector('[data-ex="run"]');
  btn.disabled = true;
  out.className = 'cb-muted';
  out.textContent = T.lang === 'python' ? 'запускаю…' : 'компилирую и запускаю…';
  try {
    const r = await api.call('course_exec', { lang: T.lang, code, input: box.querySelector('[data-ex-in]').value, topic: T.topic.id, example: i });
    const err = r.fatal ? { type: 'RuntimeError', message: r.fatal } : r.compile_error || r.error;
    if (err) {
      const e = explainError(err);
      out.className = 'err';
      out.textContent = `${r.stdout || ''}${r.stdout ? '\n' : ''}💥 ${e.type}: ${e.title}${e.line ? ` (строка ${e.line})` : ''}\n${e.message || ''}${e.specific ? `\n💡 ${e.specific}` : ''}`;
    } else {
      out.className = '';
      out.textContent = r.stdout || '(программа ничего не вывела)';
    }
    if (!r.fatal && !r.compile_error && !T.sections[i].ran) {
      T.sections[i].ran = true;
      T.progress.examplesRun = T.sections.filter((s) => s.ran).length;
      $(`cb-ran-${i}`).classList.remove('hidden-i');
      qsa('#topic-nav a')[i].classList.add('ok');
      renderReadBox();
    }
  } catch (e) { out.className = 'err'; out.textContent = e.message; } finally { btn.disabled = false; }
}

function toggleEdit(box) {
  const i = +box.dataset.example;
  const ta = box.querySelector('[data-ex-ta]');
  const pre = box.querySelector('[data-ex-pre]');
  const editing = ta.classList.contains('hidden-i');
  if (editing) {
    ta.value = box._code ?? T.sections[i].code;
    ta.style.height = `${Math.max(160, ta.value.split('\n').length * 21 + 24)}px`;
  } else {
    box._code = ta.value;
    pre.innerHTML = highlight(box._code, T.lang);
  }
  ta.classList.toggle('hidden-i', !editing);
  pre.classList.toggle('hidden-i', editing);
  box.querySelector('[data-ex="edit"] span').textContent = editing ? 'Готово' : 'Изменить';
  if (editing) ta.focus();
}

async function reload() {
  T = await api.call('course_topic', { lang: S.lang, topic: T.topic.id });
  S.topic = T;
  render();
}

const TopicPage = {
  title: 'Тема',
  render: () => `
    <section class="w-full max-w-6xl mx-auto">
      <div class="cb-row" style="margin-bottom:12px; flex-wrap:wrap">
        <a href="/academy" data-link class="btn btn-ghost btn-sm"><i class="fa-solid fa-map"></i> Карта курса</a>
        <span id="topic-lang" class="lang-badge"></span><span class="cb-grow"></span>
        <div id="topic-steps" class="topic-steps"></div>
      </div>
      <div class="topic-layout">
        <nav class="topic-nav cb-card" id="topic-nav"></nav>
        <div>
          <div class="cb-card lesson" style="border-color:rgba(0,255,102,.35)">
            <div class="cb-kicker">Тема <span id="topic-n"></span> из 20</div>
            <h2 class="cb-h1" style="font-size:clamp(1.5rem,3.4vw,2.3rem); margin:6px 0" id="topic-title"></h2>
            <p class="cb-sub" id="topic-goal"></p>
            <div id="topic-bar" style="margin-top:10px"></div>
          </div>
          <div id="topic-sections"></div>
          <div class="cb-card lesson" id="topic-read-box" style="text-align:center"></div>
          <div class="cb-card lesson" id="topic-quiz-wrap">
            <h3><span class="n"><i class="fa-solid fa-question"></i></span> Мини-квиз <span class="cb-muted text-xs" style="font-weight:400">+5 XP с первой попытки · после ошибки пауза 20 с</span></h3>
            <div id="topic-quiz"></div>
          </div>
          <div class="cb-card lesson" id="topic-tasks-wrap">
            <h3><span class="n"><i class="fa-solid fa-code"></i></span> Практика <span class="cb-muted text-xs" style="font-weight:400">решение пишется вручную и проверяется на скрытых тестах</span></h3>
            <div id="topic-tasks"></div>
          </div>
          <div class="topic-foot" id="topic-foot"></div>
        </div>
      </div>
    </section>`,

  async mount(root, { topic }) {
    try { T = await api.call('course_topic', { lang: S.lang, topic }); } catch (e) {
      toast(e.message, 'err');
      return navigate('/academy', { replace: true });
    }
    S.topic = T;
    document.title = `${T.topic.title} · CodeBattle`;
    render();
    root.addEventListener('click', async (e) => {
      const sc = e.target.closest('[data-scroll]');
      if (sc) return $(sc.dataset.scroll).scrollIntoView({ behavior: 'smooth', block: 'start' });
      const ex = e.target.closest('[data-ex]');
      if (ex) {
        const box = ex.closest('[data-example]');
        if (ex.dataset.ex === 'run') return runExample(box);
        if (ex.dataset.ex === 'edit') return toggleEdit(box);
        if (ex.dataset.ex === 'reset') { box._code = T.sections[+box.dataset.example].code; box.querySelector('[data-ex-pre]').innerHTML = highlight(box._code, T.lang); box.querySelector('[data-ex-ta]').value = box._code; return; }
      }
      if (e.target.closest('[data-act="lesson-done"]')) {
        try {
          const r = await api.call('course_lesson_done', { lang: T.lang, topic: T.topic.id });
          addXp(r.xp); sound('correct');
          await reload();
          $('topic-quiz-wrap').scrollIntoView({ behavior: 'smooth' });
        } catch (er) { toast(er.message, 'err'); }
        return;
      }
      const opt = e.target.closest('.q-opt2');
      if (opt && !opt.disabled) return answer(+opt.closest('[data-q]').dataset.q, +opt.dataset.opt, opt);
      const task = e.target.closest('[data-task]');
      if (task) {
        if (task.classList.contains('locked')) return toast('Сначала ответь верно на все вопросы квиза 🔒', 'info');
        navigate(`/academy/${T.topic.id}/task/${task.dataset.task}`);
      }
    });
    // в окне изменения примера: Tab = 4 пробела, Ctrl+Enter = запуск
    root.addEventListener('keydown', (e) => {
      const ta = e.target.closest('[data-ex-ta]');
      if (!ta) return;
      if (e.key === 'Tab') { e.preventDefault(); document.execCommand('insertText', false, '    '); }
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) runExample(ta.closest('[data-example]'));
    });
  },
  destroy() { timers.forEach(clearInterval); timers = []; },
};

export default TopicPage;
