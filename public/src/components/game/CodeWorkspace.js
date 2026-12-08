/**
 * Рабочая область задачи: условие, примеры, редактор, тесты, дебаггер, подсказки.
 * Одна и та же для Арены (debug / race / boss) и для практики в Академии —
 * отличается только «адаптер», который знает, куда отправлять код.
 *
 * adapter = {
 *   mode: 'battle' | 'course',
 *   run(code), submit(code), trace(code, input)   → Promise<результат сервера>
 *   hint()        → {hints, penaltyPct}   (battle; в course подсказки локальные и бесплатные)
 *   pinpoint(line) → {hit}                (только debug)
 *   skip()                                 (battle — пропуск задания; course — «к теме»)
 *   onAccepted(r), draftKey()
 * }
 */
import sound from '../../services/sound.js';
import S, { saveDrafts } from '../../state/store.js';
import { $, esc, show, qsa } from '../../utils/dom.js';
import Editor from './Editor.js';
import { createDebugger } from './Debugger.js';
import { testResultsHtml, errorCard, shortIn } from './TestResults.js';
import { toast } from '../Toast.js';

export function CodeWorkspaceTemplate({ sidePanel = true } = {}) {
  return `
  <div id="code-view" class="hidden-i grid ${sidePanel ? 'xl:grid-cols-[330px_minmax(0,1fr)_250px]' : 'xl:grid-cols-[330px_minmax(0,1fr)]'} lg:grid-cols-[320px_minmax(0,1fr)] gap-3">
    <div class="space-y-3">
      <div id="task-card" class="panel p-4 no-copy">
        <div class="flex items-center justify-between mb-2"><h2 id="t-title" class="text-lg font-bold text-cyan-100"></h2><span id="t-diff" class="text-amber-400 text-xs"></span></div>
        <p id="t-desc" class="text-sm text-cyan-300/90 leading-relaxed mb-3"></p>
        <div class="text-[11px] uppercase tracking-widest text-cyan-500 mb-1.5">Примеры: ввод → вывод</div>
        <div id="t-tests" class="space-y-1 text-xs mono"></div>
        <div id="t-hidden" class="text-[11px] text-cyan-600 mt-2"></div>
      </div>
      <div id="bug-kit" class="panel p-4 border-pink-500/40">
        <div class="text-xs uppercase tracking-widest text-pink-400 mb-3"><i class="fa-solid fa-bug mr-2"></i>Bug Hunt · 3 этапа</div>
        <ol class="space-y-3 text-xs">
          <li class="flex gap-2"><span id="stage1" class="stage-dot">1</span><div class="flex-grow"><div class="text-cyan-200">Запусти тесты и/или дебаггер</div><div class="text-cyan-600">Пошагово, с перемоткой назад</div></div></li>
          <li class="flex gap-2"><span id="stage2" class="stage-dot">2</span><div class="flex-grow"><div class="text-cyan-200">Укажи строку с багом <span class="text-amber-400">+50 🎯</span></div>
            <div class="text-cyan-600 mb-1.5">Одна попытка. Кликни по строке в редакторе.</div>
            <button id="btn-pin" class="btn btn-amber btn-sm" data-ws="pin"><i class="fa-solid fa-crosshairs"></i> Указать баг</button><div id="pin-result" class="mt-1.5"></div></div></li>
          <li class="flex gap-2"><span id="stage3" class="stage-dot">3</span><div class="flex-grow"><div class="text-cyan-200">Исправь и отправь</div><div class="text-cyan-600">Проверка на всех тестах, включая скрытые</div></div></li>
        </ol>
      </div>
      <div id="solution-box" class="panel p-4 hidden-i solution-box">
        <div class="text-xs uppercase tracking-widest text-cyan-400 mb-2"><i class="fa-solid fa-medal mr-2 text-emerald-400"></i>Эталонное решение</div>
        <pre class="code-block text-xs cm-s-default no-copy" id="solution-code"></pre>
      </div>
      <div id="hints-box" class="panel p-4">
        <div class="flex justify-between items-center mb-2"><span class="text-xs uppercase tracking-widest text-cyan-400"><i class="fa-solid fa-lightbulb mr-2 text-amber-400"></i>Подсказки</span>
          <button id="btn-hint" class="btn btn-ghost btn-sm" data-ws="hint">Взять (−15%)</button></div>
        <div id="hints-list" class="space-y-1.5 text-xs text-amber-200/90 no-copy"></div>
      </div>
    </div>

    <div class="space-y-3 min-w-0">
      <div class="panel overflow-hidden">
        <div class="flex items-center justify-between px-3 py-2 border-b border-cyan-500/20 bg-gray-950/70 text-xs gap-2 flex-wrap">
          <span class="text-cyan-500"><span id="editor-file"></span><span id="pin-banner" class="hidden-i ml-3 text-amber-300 animate-pulse">🎯 Кликни по строке с багом</span></span>
          <span class="text-cyan-700 hidden md:inline"><i class="fa-solid fa-ban"></i> вставка чужого кода отключена · клик слева от номера = брейкпоинт</span>
        </div>
        <div id="editor-host" style="height: 330px"></div>
        <div class="flex flex-wrap gap-2 p-3 border-t border-cyan-500/20 bg-gray-950/70">
          <button id="btn-run" class="btn btn-ghost" data-ws="run"><i class="fa-solid fa-play"></i> Тесты</button>
          <button id="btn-debug" class="btn btn-pink" data-ws="debug"><i class="fa-solid fa-bug"></i> Дебаг</button>
          <button id="btn-submit" class="btn btn-primary" data-ws="submit"><i class="fa-solid fa-paper-plane"></i> Отправить</button>
          <span class="flex-grow"></span>
          <button class="btn btn-ghost btn-sm" data-ws="reset" title="Вернуть исходный код"><i class="fa-solid fa-rotate-left"></i></button>
          <button id="btn-skip" class="btn btn-ghost btn-sm" data-ws="skip"><i class="fa-solid fa-forward"></i> Пропустить</button>
        </div>
      </div>
      <div class="panel overflow-hidden">
        <div class="flex border-b border-cyan-500/20 bg-gray-950/70">
          <button class="tab-btn active" data-tab="tests"><i class="fa-solid fa-vial mr-1"></i>Тесты</button>
          <button class="tab-btn" data-tab="dbg"><i class="fa-solid fa-clock-rotate-left mr-1"></i>Time-Travel Debugger</button>
        </div>
        <div id="tab-tests" class="p-3 min-h-[180px]"><div id="tests-out" class="space-y-2 text-xs"></div></div>
        <div id="tab-dbg" class="p-3 hidden-i">
          <div id="dbg-unavailable" class="nodbg hidden-i"><i class="fa-solid fa-clock-rotate-left text-3xl mb-2 text-pink-500/60"></i><br>
            Пошаговый Time-Travel дебаггер пока работает только для <b class="lang-py">Python</b>.<br>
            Для C++ и Java: запускай «Тесты», сравнивай «ожидалось / получено» и добавляй временный вывод переменных.</div>
          <div id="dbg-controls" class="flex flex-wrap gap-2 items-start mb-3">
            <span class="text-xs text-cyan-500 pt-1.5">Входные данные:</span>
            <select id="dbg-preset" class="input py-1 text-xs w-auto max-w-[220px] mono"></select>
            <textarea id="dbg-input" class="dbg-input flex-grow min-w-[160px]" rows="2" placeholder="что подать на вход программе"></textarea>
            <button class="btn btn-pink btn-sm" data-ws="trace"><i class="fa-solid fa-record-vinyl"></i> Записать</button>
          </div>
          <div id="dbg-empty" class="text-xs text-cyan-600 py-6 text-center"><i class="fa-solid fa-clock-rotate-left text-3xl mb-2 text-pink-500/60"></i><br>
            Дебаггер записывает КАЖДЫЙ шаг программы. Потом можно ходить вперёд <b>и назад</b>, смотреть переменные и стек вызовов.</div>
          <div id="dbg-main" class="hidden-i">
            <div class="flex flex-wrap items-center gap-1.5 mb-2">
              <button class="btn btn-ghost btn-sm" data-dbg="first" title="В начало"><i class="fa-solid fa-backward-fast"></i></button>
              <button class="btn btn-ghost btn-sm" data-dbg="prevBp" title="Назад до брейкпоинта"><i class="fa-solid fa-backward"></i></button>
              <button class="btn btn-ghost btn-sm" data-dbg="back" title="Шаг назад (←)"><i class="fa-solid fa-caret-left"></i> Назад</button>
              <button class="btn btn-primary btn-sm" data-dbg="step" title="Шаг вперёд (→)">Шаг <i class="fa-solid fa-caret-right"></i></button>
              <button class="btn btn-ghost btn-sm" data-dbg="nextBp" title="До брейкпоинта (F8)"><i class="fa-solid fa-forward"></i></button>
              <button class="btn btn-ghost btn-sm" data-dbg="last" title="В конец"><i class="fa-solid fa-forward-fast"></i></button>
              <button id="dbg-play" class="btn btn-ghost btn-sm" data-dbg="togglePlay" title="Автовоспроизведение"><i class="fa-solid fa-play"></i></button>
              <span class="flex-grow"></span><span class="text-[11px] text-cyan-600 hidden md:inline"><span class="kbd">←</span> <span class="kbd">→</span> шаги · <span class="kbd">F8</span> брейкпоинт</span>
            </div>
            <div class="relative h-6 mb-1"><div class="tl-track" id="dbg-marks"></div><input type="range" class="timeline absolute inset-0" id="dbg-range" min="0" max="0" value="0"></div>
            <div class="flex justify-between text-[11px] mb-3"><span id="dbg-pos" class="text-cyan-300"></span><span class="text-cyan-600"><span class="text-emerald-400">▮</span> return <span class="text-pink-500 ml-2">▮</span> ошибка <span class="text-amber-400 ml-2">▮</span> брейкпоинт</span></div>
            <div id="dbg-event" class="text-xs mb-3"></div>
            <div class="grid md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-3">
              <div><div class="text-[11px] uppercase tracking-widest text-cyan-500 mb-1">Переменные <span class="normal-case text-cyan-700">(клик = история)</span></div>
                <div class="border border-cyan-500/20 rounded-lg overflow-hidden"><table class="w-full text-xs mono"><tbody id="dbg-vars"></tbody></table></div><div id="dbg-history" class="mt-2"></div></div>
              <div class="space-y-3"><div><div class="text-[11px] uppercase tracking-widest text-cyan-500 mb-1">Стек вызовов</div><div id="dbg-stack" class="text-xs mono space-y-0.5"></div></div>
                <div><div class="text-[11px] uppercase tracking-widest text-cyan-500 mb-1">Вывод (print)</div><pre id="dbg-out" class="code-block text-xs min-h-[40px] max-h-28 overflow-auto"></pre></div></div>
            </div>
            <div id="dbg-explain" class="mt-3"></div>
          </div>
        </div>
      </div>
    </div>
    ${sidePanel ? '<div id="side-panel" class="panel p-3 h-fit xl:block hidden"><h3 class="text-xs uppercase tracking-widest text-cyan-400 mb-2"><i class="fa-solid fa-ranking-star mr-1 text-emerald-400"></i>Live</h3><div id="side-board" class="space-y-1 text-xs"></div></div>' : ''}
  </div>`;
}

/** Подключить поведение к разметке. Возвращает контроллер { show(r, lang), destroy() }. */
export function mountCodeWorkspace(root, adapter) {
  const W = { task: null, lang: 'python', pinMode: false, lastResults: null, hints: [], hintsShown: 0, tab: 'tests' };
  const editor = new Editor($('editor-host'), {
    fileEl: $('editor-file'),
    onRun: () => run(), onSubmit: () => submit(), onPin: (line) => pinLine(line),
    onChange: () => { Dbg.markStale(); clearTimeout(W._t); W._t = setTimeout(saveDraft, 500); },
  });
  const Dbg = createDebugger(editor);
  editor.onBp = () => Dbg.drawMarks();

  const draftKey = () => `${W.lang}:${W.task && W.task.id}`;
  function saveDraft() { if (W.task) { S.drafts[draftKey()] = editor.get(); saveDrafts(); } }
  const busy = (on) => ['btn-run', 'btn-submit', 'btn-debug'].forEach((id) => { if ($(id)) $(id).disabled = on; });
  const progress = (txt) => `<div class="text-cyan-500 animate-pulse"><i class="fa-solid fa-spinner fa-spin mr-2"></i>${txt}</div>`;

  function tab(name) {
    qsa('.tab-btn', root).forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    show('tab-tests', name === 'tests'); show('tab-dbg', name === 'dbg');
    W.tab = name;
  }
  function stage(n, done) {
    const el = $(`stage${n}`);
    if (!el) return;
    el.className = `stage-dot ${done ? 'done' : ''}`;
    el.innerHTML = done ? '✓' : n;
  }
  function renderPin(pin) {
    $('btn-pin').disabled = !!pin;
    if (!pin) { $('pin-result').innerHTML = ''; return; }
    $('pin-result').innerHTML = pin.hit
      ? `<span class="text-emerald-400">🎯 Строка ${pin.line} — в точку! +50 при решении</span>`
      : `<span class="text-pink-400">✗ Строка ${pin.line} — мимо. Баг в другом месте.</span>`;
    editor.markPin(pin.line);
  }
  function renderHints(hints, total) {
    const free = adapter.mode === 'course';
    $('hints-list').innerHTML = hints.length
      ? hints.map((h, i) => `<div class="border-l-2 border-amber-500/60 pl-2"><b class="text-amber-400">#${i + 1}</b> ${esc(h)}</div>`).join('')
      : `<div class="text-cyan-700">${free ? 'Подсказки бесплатные, но сначала попробуй сам(а)!' : 'Каждая подсказка снижает очки за задание на 15%.'}</div>`;
    const left = (total || 0) - hints.length;
    $('btn-hint').disabled = left <= 0;
    $('btn-hint').textContent = left > 0 ? (free ? `Показать · ${left}` : `Взять (−15%) · ${left}`) : 'Больше нет';
  }
  function setPinMode(on) {
    W.pinMode = on; editor.pinMode = on;
    show('pin-banner', on);
    $('editor-host').classList.toggle('pin-mode', on);
    $('btn-pin').classList.toggle('ring-2', on);
  }
  async function pinLine(line) {
    setPinMode(false);
    if (!confirm(`Указать строку ${line} как строку с багом? Попытка одна.`)) return;
    try {
      const r = await adapter.pinpoint(line);
      renderPin({ line, hit: r.hit }); stage(2, true); sound(r.hit ? 'correct' : 'wrong');
    } catch (e) { toast(e.message, 'err'); }
  }

  function showResults(r, isSubmit) {
    editor.markError(null);
    const { html, firstErrLine } = testResultsHtml(r, { isSubmit, canDebug: W.lang === 'python' });
    $('tests-out').innerHTML = html;
    W.lastResults = r.results || null;
    if (firstErrLine) editor.markError(firstErrLine);
  }

  async function run() {
    if (!W.task) return;
    saveDraft(); busy(true); tab('tests');
    $('tests-out').innerHTML = progress(W.lang === 'python' ? 'Запуск тестов…' : 'Компиляция и запуск тестов…');
    try { showResults(await adapter.run(editor.get()), false); stage(1, true); } catch (e) { toast(e.message, 'err'); } finally { busy(false); }
  }
  async function submit() {
    if (!W.task) return;
    saveDraft(); busy(true); tab('tests');
    $('tests-out').innerHTML = progress('Проверка на всех тестах (включая скрытые)…');
    try {
      const r = await adapter.submit(editor.get());
      showResults(r, true);
      if (r.verdict === 'Accepted') {
        sound(W.task.type === 'boss' ? 'boss' : 'correct');
        stage(3, true);
        delete S.drafts[draftKey()]; saveDrafts();
        adapter.onAccepted(r, editor.get());
      } else {
        sound('wrong');
        toast(adapter.mode === 'course' ? `${r.verdict}. Посмотри, какие тесты не прошли.` : `${r.verdict}. Следующая неудачная попытка: −${r.nextPenalty} очков`, 'err');
      }
    } catch (e) { toast(e.message, 'err'); } finally { busy(false); }
  }
  async function trace(expected = null) {
    if (!W.task) return;
    const input = $('dbg-input').value;
    saveDraft(); busy(true);
    $('dbg-explain').innerHTML = '<div class="text-cyan-500 animate-pulse text-xs"><i class="fa-solid fa-spinner fa-spin mr-1"></i>Записываю выполнение…</div>';
    try {
      const r = await adapter.trace(editor.get(), input);
      if (r.fatal) { $('dbg-explain').innerHTML = errorCard({ type: 'RuntimeError', message: r.fatal }); return; }
      if (r.compile_error) { Dbg.reset(); show('dbg-empty', false); $('dbg-explain').innerHTML = errorCard(r.compile_error); editor.markError(r.compile_error.line); return; }
      if (!r.steps.length) { Dbg.reset(); show('dbg-empty', false); $('dbg-explain').innerHTML = r.error ? errorCard(r.error) : '<div class="text-xs text-cyan-400">Программа пустая — нечего отлаживать.</div>'; return; }
      const t = W.task.tests.find((x) => x.input === input);
      Dbg.load(r, t ? t.expected : expected);
      stage(1, true);
      if (r.error) toast(`Записано ${r.steps.length} шагов. Программа падает с ${r.error.type} — нажми ⏭, чтобы перейти к ошибке`, 'info');
    } catch (e) { toast(e.message, 'err'); } finally { busy(false); }
  }
  async function hint() {
    if (adapter.mode === 'course') {
      W.hintsShown = Math.min(W.hintsShown + 1, W.hints.length);
      return renderHints(W.hints.slice(0, W.hintsShown), W.hints.length);
    }
    try {
      const r = await adapter.hint();
      renderHints(r.hints, W.task.hintsTotal);
      toast(`Подсказка открыта: −${r.penaltyPct}% к очкам за задание`, 'info');
    } catch (e) { toast(e.message, 'err'); }
  }

  // ---- события
  root.addEventListener('click', (e) => {
    const ws = e.target.closest('[data-ws]');
    if (ws) {
      const a = ws.dataset.ws;
      if (a === 'run') run();
      if (a === 'submit') submit();
      if (a === 'debug') { tab('dbg'); if (W.lang === 'python') trace(); }
      if (a === 'trace') trace();
      if (a === 'hint') hint();
      if (a === 'pin' && !$('btn-pin').disabled) setPinMode(!W.pinMode);
      if (a === 'skip') adapter.skip();
      if (a === 'reset' && W.task && confirm('Вернуть исходный код задания?')) { delete S.drafts[draftKey()]; saveDrafts(); editor.set(W.task.code); editor.clearAll(); }
      return;
    }
    const tb = e.target.closest('.tab-btn'); if (tb) return tab(tb.dataset.tab);
    const d = e.target.closest('[data-dbg]'); if (d) return Dbg[d.dataset.dbg]();
    const v = e.target.closest('[data-var]'); if (v) return Dbg.history(v.dataset.var);
    const st = e.target.closest('[data-step]'); if (st) return Dbg.go(+st.dataset.step);
    const j = e.target.closest('[data-jump]'); if (j) return editor.jump(+j.dataset.jump);
    const dt = e.target.closest('[data-debug-test]');
    if (dt) {
      const x = W.lastResults && W.lastResults[+dt.dataset.debugTest];
      if (!x) return;
      $('dbg-input').value = x.input;
      const idx = W.task.tests.findIndex((t) => t.input === x.input);
      $('dbg-preset').value = idx >= 0 ? String(idx) : 'custom';
      tab('dbg'); trace(x.expected);
    }
  });
  $('dbg-range').addEventListener('input', (e) => Dbg.go(+e.target.value));
  $('dbg-preset').addEventListener('change', () => {
    const v = $('dbg-preset').value;
    if (v !== 'custom') $('dbg-input').value = W.task.tests[+v].input;
    else { $('dbg-input').value = ''; $('dbg-input').focus(); }
  });
  const onKey = (e) => {
    if (!Dbg.trace || W.tab !== 'dbg') return;
    const inEditor = e.target.closest && (e.target.closest('.CodeMirror') || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName));
    if (e.key === 'F8') { e.preventDefault(); e.shiftKey ? Dbg.prevBp() : Dbg.nextBp(); return; }
    if (e.key === 'F10') { e.preventDefault(); Dbg.step(); return; }
    if (inEditor) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); Dbg.step(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); Dbg.back(); }
    else if (e.key === 'Home') { e.preventDefault(); Dbg.first(); }
    else if (e.key === 'End') { e.preventDefault(); Dbg.last(); }
  };
  document.addEventListener('keydown', onKey);

  return {
    editor,
    /** Показать задание. r = {task, hintsShown?, pinpoint?, hints? (course)} */
    show(r, lang) {
      const t = r.task;
      W.task = t; W.lang = lang;
      show('code-view', true);
      $('t-title').textContent = t.title;
      $('t-diff').textContent = t.type === 'debug' ? '★'.repeat(t.difficulty) + '☆'.repeat(3 - t.difficulty) : t.type === 'boss' ? '👑 BOSS' : '';
      $('t-desc').innerHTML = esc(t.description).replace(/\n/g, '<br>');
      $('task-card').className = `panel p-4 no-copy ${t.type === 'boss' ? 'glow-amber border-amber-500/60' : t.type === 'debug' ? 'border-pink-500/40' : ''}`;
      $('t-tests').innerHTML = t.tests.map((x) => `<div class="test-sample">
        <div class="arrow">ввод</div><pre class="text-cyan-200">${esc(shortIn(x.input))}</pre>
        <div class="arrow" style="margin-top:4px">вывод</div><pre class="text-emerald-400">${esc(x.expected)}</pre></div>`).join('');
      $('t-hidden').innerHTML = t.hiddenCount ? `<i class="fa-solid fa-eye-slash mr-1"></i>+ ${t.hiddenCount} скрытых теста при отправке` : '';
      const isDebug = t.type === 'debug', isCourse = adapter.mode === 'course';
      W.hints = r.hints || []; W.hintsShown = 0;
      show('bug-kit', isDebug);
      show('hints-box', isDebug || (isCourse && (t.hintsTotal || 0) > 0));
      show('solution-box', false);
      show('btn-skip', !isCourse);
      setPinMode(false);
      renderPin(r.pinpoint);
      renderHints(r.hintsShown || [], t.hintsTotal);
      stage(1, false); stage(2, !!r.pinpoint); stage(3, false);
      editor.setLang(lang);
      editor.set(S.drafts[draftKey()] ?? t.code);
      editor.clearAll();
      const py = lang === 'python';
      show('dbg-unavailable', !py); show('dbg-controls', py); show('btn-debug', py);
      $('dbg-preset').innerHTML = t.tests.map((x, i) => `<option value="${i}">Пример ${i + 1}: ${esc(shortIn(x.input).split('\n')[0].slice(0, 24))}</option>`).join('') + '<option value="custom">— свои данные —</option>';
      $('dbg-input').value = t.tests[0] ? t.tests[0].input : '';
      Dbg.reset();
      $('tests-out').innerHTML = `<div class="text-cyan-600">${isDebug
        ? `В этом коде есть баг. Запусти «Тесты», чтобы увидеть, какие из них падают${py ? ', затем «Дебаг», чтобы пройти программу по шагам' : ''}.`
        : 'Программа читает входные данные и печатает ответ. Нажми «Тесты». Ctrl+Enter — тесты, Ctrl+Shift+Enter — отправить.'}</div>`;
      tab('tests');
      setTimeout(() => editor.refresh(), 30);
      if (t.type === 'boss') { sound('boss'); toast('👑 BOSS CHALLENGE — финальная задача, максимум очков!', 'info'); }
    },
    hide() { show('code-view', false); },
    showSolution(html) { $('solution-code').innerHTML = html; show('solution-box', true); },
    stop() { Dbg.stop(); },
    destroy() { Dbg.stop(); document.removeEventListener('keydown', onKey); clearTimeout(W._t); },
  };
}
