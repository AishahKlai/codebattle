/**
 * Time-Travel Debugger (для Python): сервер записывает каждый шаг программы,
 * а здесь по записи можно ходить вперёд И назад, смотреть переменные, стек и вывод.
 */
import sound from '../../services/sound.js';
import { $, esc, show } from '../../utils/dom.js';
import { toast } from '../Toast.js';
import { errorCard } from './TestResults.js';

const sameOut = (a, b) => String(a || '').trim().split(/\s+/).join(' ') === String(b || '').trim().split(/\s+/).join(' ');

export function createDebugger(editor) {
  const Dbg = {
    trace: null, i: 0, play: null, histVar: null, stale: false, expected: null,
    reset() {
      this.stop(); this.trace = null; this.i = 0; this.histVar = null; this.stale = false;
      show('dbg-empty', true); show('dbg-main', false);
      $('dbg-explain').innerHTML = '';
    },
    load(trace, expected) {
      this.trace = trace; this.i = 0; this.histVar = null; this.stale = false; this.expected = expected;
      show('dbg-empty', false); show('dbg-main', true);
      $('dbg-range').max = Math.max(0, trace.steps.length - 1);
      this.drawMarks();
      this.renderFinal();
      this.go(0);
    },
    markStale() {
      if (!this.trace || this.stale) return;
      this.stale = true;
      $('dbg-event').insertAdjacentHTML('afterbegin', '<div class="mb-2 text-amber-300"><i class="fa-solid fa-triangle-exclamation mr-1"></i>Код изменён — нажми «Записать», чтобы отладить новую версию.</div>');
    },
    drawMarks() {
      if (!this.trace) return;
      const steps = this.trace.steps, n = Math.max(steps.length - 1, 1);
      const bps = editor.bpLines();
      let html = '';
      steps.forEach((s, k) => {
        let color = null;
        if (s.event === 'exception') color = '#FF0055';
        else if (s.event === 'return' && s.func !== 'main') color = '#00FF66';
        else if (s.event === 'line' && bps.has(s.line)) color = '#FFB800';
        if (color) html += `<span class="tl-mark" style="left:calc(${(k / n) * 100}% - 1px);background:${color}"></span>`;
      });
      $('dbg-marks').innerHTML = html;
    },
    go(i) {
      if (!this.trace || !this.trace.steps.length) return;
      this.i = Math.max(0, Math.min(i, this.trace.steps.length - 1));
      $('dbg-range').value = this.i;
      this.render();
    },
    step() { if (this.trace && this.i < this.trace.steps.length - 1) { this.go(this.i + 1); sound('step'); } },
    back() { if (this.trace && this.i > 0) { this.go(this.i - 1); sound('step'); } },
    first() { this.go(0); },
    last() { this.trace && this.go(this.trace.steps.length - 1); },
    nextBp() {
      if (!this.trace) return;
      const bps = editor.bpLines(), st = this.trace.steps;
      for (let k = this.i + 1; k < st.length; k++) if ((st[k].event === 'line' && bps.has(st[k].line)) || st[k].event === 'exception') return this.go(k);
      if (!bps.size) toast('Поставь брейкпоинт: клик слева от номера строки', 'info');
      this.last();
    },
    prevBp() {
      if (!this.trace) return;
      const bps = editor.bpLines(), st = this.trace.steps;
      for (let k = this.i - 1; k >= 0; k--) if (st[k].event === 'line' && bps.has(st[k].line)) return this.go(k);
      this.first();
    },
    togglePlay() {
      if (this.play) return this.stop();
      if (!this.trace) return;
      if (this.i >= this.trace.steps.length - 1) this.go(0);
      $('dbg-play').innerHTML = '<i class="fa-solid fa-pause"></i>';
      const bps = editor.bpLines();
      this.play = setInterval(() => {
        if (this.i >= this.trace.steps.length - 1) return this.stop();
        this.step();
        const s = this.trace.steps[this.i];
        if ((s.event === 'line' && bps.has(s.line)) || s.event === 'exception') this.stop();
      }, 420);
    },
    stop() { clearInterval(this.play); this.play = null; const b = $('dbg-play'); if (b) b.innerHTML = '<i class="fa-solid fa-play"></i>'; },
    prevSameFrame(k) {
      const st = this.trace.steps, cur = st[k];
      for (let j = k - 1; j >= 0; j--) {
        if (st[j].depth === cur.depth && st[j].func === cur.func) return st[j];
        if (st[j].depth < cur.depth) return null;
      }
      return null;
    },
    render() {
      const st = this.trace.steps, s = st[this.i];
      const prev = this.prevSameFrame(this.i);
      const isLast = this.i === st.length - 1;
      editor.markCurrent(s.line);
      editor.markPrev(prev && prev.line !== s.line ? prev.line : null);
      const err = this.trace.error;
      editor.markError(s.event === 'exception' || s.event === 'raise' ? s.line : (isLast && err && err.line ? err.line : null));
      $('dbg-pos').innerHTML = `Шаг <b class="text-emerald-400">${this.i + 1}</b>/${st.length} · строка <b>${s.line}</b> · <span class="text-amber-300">${esc(s.func)}${s.func === 'main' ? '' : '()'}</span>`;
      const src = esc(editor.lineText(s.line).trim());
      let ev = '';
      if (s.event === 'call') ev = `<span class="text-cyan-300">→ Вход в функцию</span> <code class="text-amber-300">${esc(s.func)}(${esc(Object.entries(s.locals).map(([k, v]) => `${k}=${v.v}`).join(', '))})</code>`;
      else if (s.event === 'line') ev = `<span class="text-emerald-400">▶ Следующей выполнится строка ${s.line}:</span> <code class="text-cyan-100">${src}</code>`;
      else if (s.event === 'return') ev = s.func === 'main' ? '<span class="text-emerald-400">■ Программа завершилась</span>' : `<span class="text-emerald-400">↩ ${esc(s.func)}() вернула</span> <code class="text-emerald-300 font-bold">${esc(s.ret)}</code>`;
      else if (s.event === 'raise') ev = `<span class="text-pink-400">⤴ Исключение выходит из ${esc(s.func)}</span>`;
      else if (s.event === 'exception') ev = `<span class="text-pink-400 font-bold">💥 ${esc(s.exc.type)}</span> <span class="text-pink-200">${esc(s.exc.message)}</span> <span class="text-cyan-500">в строке ${s.line}:</span> <code class="text-cyan-100">${src}</code>`;
      $('dbg-event').innerHTML = (this.stale ? '<div class="mb-2 text-amber-300"><i class="fa-solid fa-triangle-exclamation mr-1"></i>Код изменён — нажми «Записать», чтобы отладить новую версию.</div>' : '')
        + `<div class="p-2 rounded bg-gray-950 border border-cyan-900">${ev}</div>`;
      const rows = Object.entries(s.locals).map(([k, v]) => {
        const old = prev && prev.locals[k];
        const changed = prev && (!old || old.v !== v.v);
        return `<tr class="var-row ${changed ? 'changed' : ''} border-b border-cyan-950 cursor-pointer hover:bg-cyan-950/40 ${this.histVar === k ? 'bg-cyan-950/60' : ''}" data-var="${esc(k)}">
          <td class="px-2 py-1 text-cyan-300 w-1/4">${esc(k)}</td>
          <td class="px-2 py-1 var-val text-cyan-50 break-all">${esc(v.v)}${changed && old ? ` <span class="text-cyan-700 font-normal">← было ${esc(old.v)}</span>` : ''}</td>
          <td class="px-2 py-1 text-cyan-700 text-right w-16">${esc(v.t)}</td></tr>`;
      });
      if (s.event === 'return' && s.func !== 'main') rows.push(`<tr class="bg-emerald-950/30"><td class="px-2 py-1 text-emerald-400">return</td><td class="px-2 py-1 text-emerald-300 font-bold" colspan="2">${esc(s.ret)}</td></tr>`);
      $('dbg-vars').innerHTML = rows.join('') || '<tr><td class="px-2 py-2 text-cyan-700">пока нет переменных</td></tr>';
      const names = editor.lineText(s.line).match(/[A-Za-z_]\w*/g) || [];
      const shown = [...new Set(names)].filter((n) => s.locals[n]).map((n) => `${n} = ${s.locals[n].v}`);
      editor.inline(s.line, shown.length ? '◂ ' + shown.join('  ·  ') : '');
      $('dbg-stack').innerHTML = s.stack.length ? s.stack.map((f, k) => `
        <div class="flex justify-between px-2 py-0.5 rounded ${k === s.stack.length - 1 ? 'bg-emerald-950/50 text-emerald-300' : 'text-cyan-500'}" style="margin-left:${k * 10}px">
          <span>${esc(f.func)}${f.func === 'main' ? '' : '()'}</span><span>стр. ${f.line}</span></div>`).join('') : '<span class="text-cyan-700">—</span>';
      $('dbg-out').textContent = this.trace.stdout.slice(0, s.out) || '';
      if (this.histVar) this.renderHistory();
    },
    history(name) { this.histVar = this.histVar === name ? null : name; this.render(); if (!this.histVar) $('dbg-history').innerHTML = ''; },
    renderHistory() {
      const name = this.histVar, st = this.trace.steps, func = st[this.i].func;
      const vals = [];
      let last;
      st.forEach((s, k) => {
        if (s.func !== func || !s.locals[name]) return;
        const v = s.locals[name].v;
        if (v !== last) { vals.push([k, v]); last = v; }
      });
      $('dbg-history').innerHTML = `<div class="text-[11px] uppercase tracking-widest text-cyan-500 mb-1">История <span class="text-amber-300 normal-case">${esc(name)}</span> в ${esc(func)}</div>
        <div class="flex flex-wrap gap-1">${vals.map(([k, v]) => `<span class="vh-chip chip ${k <= this.i ? 't-race' : 't-quiz'} normal-case mono ${k === this.i ? 'ring-1 ring-emerald-400' : ''}" data-step="${k}" title="шаг ${k + 1}">${esc(v)}</span>`).join('<span class="text-cyan-700">→</span>')}</div>`;
    },
    renderFinal() {
      const t = this.trace;
      let html = '';
      if (t.error) html = errorCard(t.error) + '<div class="mt-2 flex gap-2"><button class="btn btn-pink btn-sm" data-dbg="last"><i class="fa-solid fa-forward-fast"></i> К месту ошибки</button></div>';
      else if (t.finished) {
        const ok = this.expected != null ? sameOut(t.stdout, this.expected) : null;
        html = `<div class="p-2 rounded border ${ok === false ? 'border-pink-600 bg-pink-950/30' : 'border-emerald-700 bg-emerald-950/20'} text-xs">
          Программа завершилась. Вывод: <code class="text-emerald-300">${esc(t.stdout.trim() || '(пусто)')}</code>
          ${ok === true ? '<span class="text-emerald-400 ml-2">✓ совпадает с ожидаемым</span>' : ''}
          ${ok === false ? `<span class="text-pink-400 ml-2">✗ ожидалось ${esc(this.expected)}</span><div class="text-cyan-300/80 mt-1">🔎 Ошибки нет, но ответ неверный. Перемотай назад и найди шаг, на котором переменная впервые получает «не то» значение.</div>` : ''}
        </div>`;
      }
      $('dbg-explain').innerHTML = html;
    },
  };
  return Dbg;
}
