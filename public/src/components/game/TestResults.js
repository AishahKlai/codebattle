/** Отображение результатов тестов и карточек ошибок (с объяснением на русском). */
import { esc } from '../../utils/dom.js';
import { explainError } from '../../utils/explain.js';

export const shortIn = (s) => { const t = String(s || '').replace(/\n+$/, ''); return t === '' ? '(пусто)' : t; };

export function verdictBar(text, ok, score = '') {
  return `<div class="flex items-center justify-between p-2 mb-1 rounded ${ok ? 'bg-emerald-950/50 text-emerald-300 border border-emerald-600' : 'bg-pink-950/40 text-pink-300 border border-pink-600'}">
    <b class="tracking-widest uppercase ${ok ? 'text-glow-green' : 'text-glow-pink'}">${esc(text)}</b><b>${esc(score)}</b></div>`;
}

export function errorCard(err) {
  const e = explainError(err);
  return `<div class="p-3 rounded-lg border border-pink-600 bg-pink-950/30">
    <div class="text-pink-300 font-bold mb-1">💥 ${esc(e.type)}: ${esc(e.title)}${e.line ? ` — строка <a class="underline cursor-pointer" data-jump="${e.line}">${e.line}</a>` : ''}</div>
    ${e.source ? `<pre class="code-block text-xs py-1 mb-1">${esc(e.source)}</pre>` : ''}
    <div class="text-cyan-300/80 mono text-[11px] mb-1">${esc(e.message)}</div>
    <div class="text-cyan-200">${esc(e.what)}</div>
    ${e.specific ? `<div class="text-amber-300 mt-1">💡 ${esc(e.specific)}</div>` : ''}
    <div class="text-cyan-400/80 mt-1">🔎 ${esc(e.tip)}</div>
  </div>`;
}

/** → {html, firstErrLine} */
export function testResultsHtml(r, { isSubmit, canDebug }) {
  if (r.fatal) return { html: errorCard({ type: 'RuntimeError', message: r.fatal }) };
  if (r.compile_error) return { html: (isSubmit ? verdictBar('Compile Error', false) : '') + errorCard(r.compile_error), firstErrLine: r.compile_error.line };
  let firstErrLine = null;
  const items = r.results.map((x, i) => {
    if (x.error && x.error.line && !firstErrLine) firstErrLine = x.error.line;
    if (x.hidden) {
      return `<div class="flex items-center gap-2 p-2 rounded border ${x.ok ? 'border-emerald-800 bg-emerald-950/20' : 'border-pink-800 bg-pink-950/20'}">
        <span>${x.ok ? '✅' : '❌'}</span><span class="text-cyan-500">Скрытый тест #${i + 1}</span>
        ${x.error && x.error.type ? `<span class="chip t-debug">${esc(x.error.type)}</span>` : ''}
        <span class="flex-grow"></span><span class="text-cyan-700">${x.ms}ms</span></div>`;
    }
    const exp = x.error ? explainError(x.error) : null;
    return `<div class="p-2 rounded border ${x.ok ? 'border-emerald-800 bg-emerald-950/20' : 'border-pink-800 bg-pink-950/20'}">
      <div class="flex items-center gap-2 flex-wrap">
        <span>${x.ok ? '✅' : '❌'}</span><span class="text-cyan-100">Тест #${i + 1}</span>
        ${x.error ? `<span class="chip t-debug">${esc(x.error.type)}</span>` : ''}
        <span class="flex-grow"></span><span class="text-cyan-700">${x.ms}ms</span>
        ${!x.ok && canDebug ? `<button class="btn btn-pink btn-sm" data-debug-test="${i}"><i class="fa-solid fa-bug"></i> Отладить</button>` : ''}
      </div>
      <div class="io-grid">
        <div><label>ввод</label><pre class="io-in">${esc(shortIn(x.input))}</pre></div>
        <div><label>ожидалось</label><pre class="io-exp">${esc(x.expected)}</pre></div>
        <div><label>получено</label><pre class="${x.ok ? 'io-got-ok' : 'io-got-bad'}">${esc(x.got) || (x.error ? '' : '(пусто)')}${x.error ? `${x.got ? '\n' : ''}💥 ${esc(x.error.type)}${x.error.message ? ': ' + esc(x.error.message) : ''}` : ''}</pre></div>
      </div>
      ${exp ? `<div class="mt-1.5 text-pink-200/90">💥 <b>${esc(exp.title)}</b>${exp.line ? ` в строке <a class="underline cursor-pointer" data-jump="${exp.line}">${exp.line}</a>` : ''}: <span class="text-cyan-300/80">${esc(exp.what)}</span>${exp.specific ? `<div class="text-amber-300/90 mt-0.5">💡 ${esc(exp.specific)}</div>` : `<div class="text-cyan-400/80 mt-0.5">🔎 ${esc(exp.tip)}</div>`}</div>` : ''}
    </div>`;
  });
  const verdict = isSubmit ? r.verdict : (r.passed === r.total ? 'Все примеры пройдены' : 'Есть ошибки');
  return { html: verdictBar(verdict, r.passed === r.total, `${r.passed}/${r.total}`) + `<div class="space-y-2">${items.join('')}</div>`, firstErrLine };
}
