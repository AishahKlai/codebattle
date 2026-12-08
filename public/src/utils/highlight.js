import { esc } from './dom.js';
import { LANG } from './lang.js';

/** Подсветка кода без редактора (через режимы CodeMirror). */
export function highlight(code, lang) {
  const CM = window.CodeMirror;
  if (!CM || !CM.getMode || !CM.StringStream) return esc(code);
  try {
    const mode = CM.getMode({ indentUnit: 4 }, LANG[lang].mode);
    const state = CM.startState(mode);
    return String(code).split('\n').map((line) => {
      const stream = new CM.StringStream(line, 4);
      let out = '';
      while (!stream.eol()) {
        const style = mode.token(stream, state);
        const text = line.slice(stream.start, stream.pos);
        out += style ? `<span class="cm-${style.split(' ').join(' cm-')}">${esc(text)}</span>` : esc(text);
        stream.start = stream.pos;
      }
      return out;
    }).join('\n');
  } catch { return esc(code); }
}

/** Мини-разметка уроков: `код`, **жирный**, абзацы, пункты «• ». */
export function rich(text) {
  const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  return String(text).split(/\n\n+/).map((block) => {
    const lines = block.split('\n');
    if (lines.every((l) => l.trim().startsWith('•'))) return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*•\s*/, ''))}</li>`).join('')}</ul>`;
    return `<p>${lines.map(inline).join('<br>')}</p>`;
  }).join('');
}

/** Простой построчный diff (LCS). */
export function diffHtml(a, b, title) {
  const A = (a || '').replace(/\s+$/, '').split('\n');
  const B = (b || '').replace(/\s+$/, '').split('\n');
  const n = A.length, m = B.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && A[i] === B[j]) { out.push(['=', A[i]]); i++; j++; }
    else if (j < m && (i >= n || dp[i][j + 1] >= dp[i + 1][j])) { out.push(['+', B[j]]); j++; }
    else { out.push(['-', A[i]]); i++; }
  }
  return `${title ? `<div class="text-[11px] uppercase tracking-widest text-cyan-500 mb-1">${esc(title)}</div>` : ''}
    <pre class="code-block text-xs p-0 py-1 no-copy">${out.map(([t, s]) =>
      `<div class="px-3 ${t === '+' ? 'diff-add' : t === '-' ? 'diff-del' : ''}"><span class="inline-block w-4 text-cyan-700">${t === '=' ? ' ' : t}</span>${esc(s) || ' '}</div>`).join('')}</pre>`;
}
