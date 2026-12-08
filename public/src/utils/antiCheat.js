/**
 * Защита от списывания в Академии и на Арене:
 *   • текст уроков, вопросы квиза, условия задач и эталоны нельзя скопировать (.no-copy);
 *   • в поля с кодом нельзя вставить текст, скопированный где-то ещё — только своё.
 * Конечно, это не защищает от «переписать руками» — но именно это и нужно: набрать и понять.
 */
import { toast } from '../components/Toast.js';

let internalClip = '';
let lastWarn = 0;
const warn = (msg) => { if (Date.now() - lastWarn > 1500) { lastWarn = Date.now(); toast(msg, 'err'); } };

function inNoCopy(node) {
  const el = node && (node.nodeType === 1 ? node : node.parentElement);
  return !!(el && el.closest('.no-copy'));
}

export function initAntiCheat() {
  document.addEventListener('copy', (e) => {
    const sel = document.getSelection();
    if (sel && !sel.isCollapsed && (inNoCopy(sel.anchorNode) || inNoCopy(sel.focusNode))) {
      e.preventDefault();
      warn('Копирование заданий и теории отключено — разберись и напиши сам(а) ✍️');
      return;
    }
    const t = e.target;
    if (t && t.matches && t.matches('[data-ex-ta]')) internalClip = t.value.slice(t.selectionStart, t.selectionEnd);
  });
  document.addEventListener('cut', (e) => {
    const t = e.target;
    if (t && t.matches && t.matches('[data-ex-ta]')) internalClip = t.value.slice(t.selectionStart, t.selectionEnd);
  });
  document.addEventListener('paste', (e) => {
    const t = e.target;
    if (!t || !t.matches || !t.matches('[data-ex-ta]')) return;
    const text = (e.clipboardData && e.clipboardData.getData('text')) || '';
    if (text.trim() && text !== internalClip) { e.preventDefault(); warn('Вставка чужого кода отключена — решение нужно написать самому ✍️'); }
  });
  document.addEventListener('drop', (e) => { if (e.target.closest && e.target.closest('[data-ex-ta], .CodeMirror')) e.preventDefault(); });
  document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('.no-copy')) e.preventDefault(); });
  document.addEventListener('dragstart', (e) => { if (e.target.closest && e.target.closest('.no-copy')) e.preventDefault(); });
}
