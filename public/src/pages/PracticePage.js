/** Практика Академии: задача в редакторе с автопроверкой (тот же CodeWorkspace, что и на Арене). */
import api from '../services/api.js';
import S, { setXp } from '../state/store.js';
import { navigate } from '../routing/router.js';
import { $, esc } from '../utils/dom.js';
import { langBadge } from '../utils/lang.js';
import { highlight } from '../utils/highlight.js';
import { toast } from '../components/Toast.js';
import { openModal, closeModal } from '../components/Modal.js';
import { CodeWorkspaceTemplate, mountCodeWorkspace } from '../components/game/CodeWorkspace.js';

let W = null;

const PracticePage = {
  title: 'Практика',
  render: () => `
    <section class="w-full max-w-[1400px] mx-auto">
      <div class="panel px-4 py-3 mb-3 course-hud text-sm">
        <a id="back-topic" href="/academy" data-link class="btn btn-ghost btn-sm"><i class="fa-solid fa-arrow-left"></i> К теме</a>
        <span class="chip t-race"><i class="fa-solid fa-graduation-cap"></i> Академия</span>
        <span id="ch-lang"></span><span class="text-cyan-300 truncate" id="ch-topic"></span><span class="flex-grow"></span>
        <span class="text-cyan-400">ЗАДАЧА <b id="ch-num" class="text-emerald-400">1/2</b></span>
        <span class="hdr-chip hdr-xp" id="ch-xp"></span>
      </div>
      ${CodeWorkspaceTemplate({ sidePanel: false })}
    </section>`,

  async mount(root, { topic, id }) {
    let r;
    try { r = await api.call('course_task', { lang: S.lang, id }); } catch (e) {
      toast(e.message, 'err');
      return navigate(`/academy/${topic}`, { replace: true });
    }
    const lang = S.lang;
    $('back-topic').setAttribute('href', `/academy/${r.topic.id}`);
    $('ch-lang').innerHTML = langBadge(lang);
    $('ch-topic').textContent = `${r.topic.n}. ${r.topic.title}`;
    $('ch-num').textContent = `${r.index + 1}/${r.total}`;
    $('ch-xp').innerHTML = r.solved ? '<i class="fa-solid fa-check"></i> решено' : `<i class="fa-solid fa-star"></i> +${r.task.xp} XP`;
    document.title = `${r.task.title} · CodeBattle`;

    W = mountCodeWorkspace(root, {
      mode: 'course',
      run: (code) => api.call('course_run', { lang, id, code }),
      submit: (code) => api.call('course_submit', { lang, id, code }),
      trace: (code, input) => api.call('course_trace', { lang, id, code, input }),
      skip: () => navigate(`/academy/${r.topic.id}`),
      onAccepted(res) {
        if (res.xp) { setXp(S.xp + res.xp); toast(`+${res.xp} XP`, 'ok'); }
        $('ch-xp').innerHTML = '<i class="fa-solid fa-check"></i> решено';
        W.showSolution(highlight(res.solution, lang));
        const next = res.nextTask
          ? `<a href="/academy/${r.topic.id}/task/${res.nextTask}" data-link data-close class="btn btn-primary">Следующая задача <i class="fa-solid fa-arrow-right"></i></a>`
          : res.topicComplete && S.topic && S.topic.next
            ? `<a href="/academy/${S.topic.next.id}" data-link data-close class="btn btn-primary">Тема пройдена! Следующая тема <i class="fa-solid fa-arrow-right"></i></a>`
            : `<a href="/academy/${r.topic.id}" data-link data-close class="btn btn-primary">К теме <i class="fa-solid fa-arrow-right"></i></a>`;
        openModal(`
          <div class="text-center mb-4"><div class="text-5xl mb-2">🎓</div>
            <h3 class="text-3xl font-extrabold text-emerald-400 text-glow-green tracking-widest">ЗАДАЧА РЕШЕНА</h3>
            <div class="text-xl text-amber-300 mt-1">${res.xp ? `+${res.xp} XP` : 'XP за эту задачу уже получен'}</div>
            ${res.topicComplete ? '<div class="text-sm text-emerald-300 mt-2"><i class="fa-solid fa-unlock"></i> Тема пройдена полностью — следующая открыта!</div>' : ''}</div>
          <div class="text-[11px] uppercase tracking-widest text-cyan-500 mb-1">Сравни со своим кодом — эталонное решение</div>
          <pre class="code-block cm-s-default text-xs no-copy">${highlight(res.solution, lang)}</pre>
          <div class="mt-5 flex gap-2 justify-end flex-wrap"><button class="btn btn-ghost" data-close>Остаться</button>${next}</div>`);
      },
    });
    W.show({ task: r.task, hints: r.hints, hintsShown: [] }, lang);
  },
  destroy() { if (W) W.destroy(); W = null; closeModal(); },
};

export default PracticePage;
