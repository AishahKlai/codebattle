/** Раунд квиза в битве: вопрос, 4 варианта, 20 секунд, клавиши 1-4 / A-D. */
import api from '../../services/api.js';
import sound from '../../services/sound.js';
import { $, esc, show } from '../../utils/dom.js';
import { highlight } from '../../utils/highlight.js';
import { toast } from '../Toast.js';

export const QuizRoundTemplate = () => `
  <div id="quiz-view" class="hidden-i max-w-3xl mx-auto">
    <div class="panel glow-blue p-6 sm:p-8 no-copy">
      <div class="flex justify-between items-center mb-4">
        <div id="q-cat" class="text-xs uppercase text-emerald-400 tracking-widest"></div>
        <div class="flex items-center gap-2 bg-gray-950 px-3 py-1.5 rounded-lg border border-cyan-500/30"><i class="fa-solid fa-stopwatch text-cyan-400"></i><span id="q-timer" class="font-bold text-emerald-400 text-lg mono">20s</span></div>
      </div>
      <div class="w-full bg-gray-950 h-1.5 rounded-full mb-6 overflow-hidden border border-cyan-900"><div id="q-bar" class="bg-gradient-to-r from-emerald-500 to-cyan-400 h-full w-full" style="transition: width 1s linear"></div></div>
      <h2 id="q-text" class="text-xl font-bold text-cyan-100 mb-4"></h2>
      <pre id="q-code" class="code-block cm-s-default mb-5 hidden-i"></pre>
      <div id="q-options" class="space-y-3 mb-4"></div>
      <div id="q-feedback" class="hidden-i p-3 rounded-lg text-sm"></div>
    </div>
  </div>`;

export function createQuizRound({ onScore, onNext }) {
  const Q = { task: null, timer: null, nextTimer: null, locked: true };
  const onKey = (e) => {
    if (!Q.task || Q.locked || ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const k = e.key.toUpperCase();
    const idx = '1234'.indexOf(k) >= 0 ? '1234'.indexOf(k) : 'ABCD'.indexOf(k);
    if (idx >= 0 && idx < Q.task.options.length) answer(idx);
  };
  document.addEventListener('keydown', onKey);

  async function answer(i) {
    if (Q.locked) return;
    Q.locked = true;
    clearInterval(Q.timer);
    sound('click');
    const btns = [...document.querySelectorAll('.q-opt')];
    btns.forEach((b) => (b.disabled = true));
    let r;
    try { r = await api.call('answer', { option: i }); } catch (e) { toast(e.message, 'err'); return; }
    const base = 'q-opt w-full text-left p-4 rounded-lg flex items-center gap-3 mono text-sm ';
    if (btns[r.correctIndex]) btns[r.correctIndex].className = base + 'bg-emerald-950/70 border border-emerald-400 text-emerald-200 glow-green';
    if (i >= 0 && !r.correct) btns[i].className = base + 'bg-pink-950/70 border border-pink-500 text-pink-200';
    const fb = $('q-feedback');
    show(fb, true);
    fb.className = `p-4 rounded-lg text-sm border ${r.correct ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200' : 'bg-pink-950/50 border-pink-500 text-pink-200'}`;
    fb.innerHTML = `<div class="font-bold tracking-wide mb-1 ${r.correct ? 'text-glow-green' : 'text-glow-pink'}">${r.correct ? `ВЕРНО! +${r.points} pts` : r.timeout ? 'ВРЕМЯ ИСТЕКЛО!' : 'ОШИБКА!'}</div>
      <div class="text-cyan-200/90"><i class="fa-solid fa-circle-info mr-1"></i>${esc(r.explain || '')}</div>
      <div class="mt-3 flex justify-end"><button class="btn btn-primary btn-sm" id="q-next">Дальше <span id="q-next-n">(5)</span> <i class="fa-solid fa-arrow-right"></i></button></div>`;
    sound(r.correct ? 'correct' : 'wrong');
    onScore(r.score);
    let n = 5;
    const go = () => { clearInterval(Q.nextTimer); onNext(); };
    $('q-next').onclick = go;
    Q.nextTimer = setInterval(() => { n--; if ($('q-next-n')) $('q-next-n').textContent = `(${n})`; if (n <= 0) go(); }, 1000);
  }

  return {
    show(r, lang) {
      const t = r.task;
      Q.task = t;
      show('quiz-view', true);
      $('q-cat').textContent = `// ${t.category.toUpperCase()}`;
      $('q-text').textContent = t.question;
      show('q-code', !!t.code);
      if (t.code) $('q-code').innerHTML = highlight(t.code, lang);
      show('q-feedback', false);
      $('q-options').innerHTML = t.options.map((opt, i) => `<button class="q-opt w-full text-left p-4 rounded-lg bg-gray-950 border border-cyan-500/30 hover:border-cyan-400 hover:bg-cyan-950/40 text-cyan-200 transition-all flex items-center gap-3 group mono text-sm" data-opt="${i}">
        <span class="w-7 h-7 shrink-0 rounded border border-cyan-500/40 flex items-center justify-center text-xs text-cyan-400">${String.fromCharCode(65 + i)}</span><span>${esc(opt)}</span></button>`).join('');
      $('q-options').onclick = (e) => { const b = e.target.closest('[data-opt]'); if (b) answer(+b.dataset.opt); };
      let left = Math.max(0, t.timeLimit - r.elapsed);
      const draw = () => {
        $('q-timer').textContent = `${Math.ceil(left)}s`;
        $('q-timer').className = `font-bold text-lg mono ${left <= 5 ? 'text-pink-500 animate-pulse' : 'text-emerald-400'}`;
        $('q-bar').style.width = `${(left / t.timeLimit) * 100}%`;
      };
      draw();
      Q.locked = false;
      clearInterval(Q.timer); clearInterval(Q.nextTimer);
      Q.timer = setInterval(() => { left -= 1; draw(); if (left <= 0) { clearInterval(Q.timer); answer(-1); } }, 1000);
    },
    hide() { show('quiz-view', false); clearInterval(Q.timer); clearInterval(Q.nextTimer); Q.task = null; },
    destroy() { clearInterval(Q.timer); clearInterval(Q.nextTimer); document.removeEventListener('keydown', onKey); },
  };
}
