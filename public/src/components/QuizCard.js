/** Вопрос мини-квиза. Варианты приходят с сервера перемешанными; правильный ответ не показывается после ошибки. */
import { esc } from '../utils/dom.js';
import { highlight } from '../utils/highlight.js';

export function QuizCard(q, i, lang) {
  return `<div class="q-card no-copy ${q.answered ? 'done' : ''}" data-q="${i}">
    <div class="text-cyan-100 font-bold">${i + 1}. ${esc(q.question)} ${q.answered ? '<span class="cb-tag text-emerald-400" style="margin-left:6px">✓ решено</span>' : ''}</div>
    ${q.code ? `<pre class="code-block cm-s-default text-xs mt-2">${highlight(q.code, lang)}</pre>` : ''}
    <div class="q-opts">${q.options.map((o, k) => `<button class="q-opt2" data-opt="${o.id}" ${q.answered ? 'disabled' : ''}>${String.fromCharCode(65 + k)}. ${esc(o.text)}</button>`).join('')}</div>
    <div class="q-explain-wrap"></div>
  </div>`;
}

export default QuizCard;
