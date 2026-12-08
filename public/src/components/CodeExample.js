/**
 * Живой пример кода в уроке: запустить, изменить, подать свой ввод.
 * Код нельзя скопировать (выделение и копирование отключены) — только запустить и изменить вручную.
 * Запуск каждого примера засчитывается как часть изучения теории.
 */
import { esc } from '../utils/dom.js';
import { highlight } from '../utils/highlight.js';
import { LANG, fileIcon } from '../utils/lang.js';

export function CodeExample(id, { code, input, ran }, lang) {
  return `<div class="code-box" id="cb-${id}" data-example="${id}">
    <div class="code-box-bar">
      ${fileIcon(lang)}<span>${LANG[lang].file}</span>
      <span class="ex-ran ${ran ? '' : 'hidden-i'}" id="cb-ran-${id}"><i class="fa-solid fa-circle-check"></i> запущен</span>
      <span class="cb-grow"></span>
      <button class="mini-btn run" data-ex="run"><i class="fa-solid fa-play"></i> Запустить</button>
      <button class="mini-btn" data-ex="edit"><i class="fa-solid fa-pen"></i> <span>Изменить</span></button>
      <button class="mini-btn" data-ex="reset" title="Вернуть исходный код"><i class="fa-solid fa-rotate-left"></i></button>
    </div>
    <pre class="cm-s-default no-copy" data-ex-pre>${highlight(code, lang)}</pre>
    <textarea class="hidden-i" data-ex-ta spellcheck="false"></textarea>
    <div class="code-io">
      <div><label>Ввод (stdin)</label><textarea data-ex-in spellcheck="false" placeholder="входные данные (если нужны)">${esc(input || '')}</textarea></div>
      <div><label>Вывод</label><pre data-ex-out class="cb-muted">нажми «Запустить»</pre></div>
    </div>
  </div>`;
}

export default CodeExample;
