/**
 * Редактор кода (CodeMirror 5) с подсветкой Python / C++ / Java.
 *
 * Защита от списывания: вставить можно только то, что скопировано
 * внутри этого же редактора. Вставка из других мест и перетаскивание
 * текста блокируются — решение нужно набрать самому.
 */
import { LANG, fileIcon } from '../../utils/lang.js';
import { toast } from '../Toast.js';

export default class Editor {
  constructor(host, { onRun, onSubmit, onPin, onChange, fileEl } = {}) {
    this.host = host; this.fileEl = fileEl;
    this.cb = { onRun, onSubmit, onPin, onChange };
    this.bps = new Set(); this.lines = {}; this.widget = null; this.lang = 'python';
    this.clip = '';       // то, что скопировано внутри редактора
    this.pinMode = false;
    if (window.CodeMirror) {
      this.cm = window.CodeMirror(host, {
        mode: 'python', lineNumbers: true, indentUnit: 4, tabSize: 4,
        gutters: ['gutter-bp', 'CodeMirror-linenumbers'], extraKeys: this.keys('python'),
        dragDrop: false,
      });
      this.cm.on('gutterClick', (cm, n) => this.toggleBp(n));
      this.cm.on('mousedown', (cm, e) => {
        if (!this.pinMode) return;
        e.preventDefault();
        const pos = cm.coordsChar({ left: e.clientX, top: e.clientY }, 'window');
        this.cb.onPin && this.cb.onPin(pos.line + 1);
      });
      this.cm.on('copy', (cm) => { this.clip = cm.getSelection(); });
      this.cm.on('cut', (cm) => { this.clip = cm.getSelection(); });
      this.cm.on('beforeChange', (cm, ch) => {
        if (ch.origin !== 'paste' && ch.origin !== 'drop') return;
        const text = ch.text.join('\n');
        if (text.trim() && text !== this.clip) { ch.cancel(); this.blocked(); }
      });
      this.cm.on('change', () => this.cb.onChange && this.cb.onChange());
    } else {
      this.ta = document.createElement('textarea');
      this.ta.className = 'fallback-editor';
      this.ta.spellcheck = false;
      this.ta.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') { e.preventDefault(); document.execCommand('insertText', false, '    '); }
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); e.shiftKey ? this.cb.onSubmit() : this.cb.onRun(); }
      });
      this.ta.addEventListener('paste', (e) => { e.preventDefault(); this.blocked(); });
      this.ta.addEventListener('drop', (e) => e.preventDefault());
      this.ta.addEventListener('input', () => this.cb.onChange && this.cb.onChange());
      host.appendChild(this.ta);
    }
  }

  blocked() { toast('Вставка чужого кода отключена — решение нужно написать самому ✍️', 'err'); }

  keys(lang) {
    const k = {
      Tab: (cm) => (cm.somethingSelected() ? cm.indentSelection('add') : cm.replaceSelection('    ')),
      'Shift-Tab': (cm) => cm.indentSelection('subtract'),
      'Ctrl-Enter': () => this.cb.onRun(), 'Cmd-Enter': () => this.cb.onRun(),
      'Shift-Ctrl-Enter': () => this.cb.onSubmit(), 'Shift-Cmd-Enter': () => this.cb.onSubmit(),
    };
    if (lang === 'python') k.Enter = 'newlineAndIndentPython';
    else { k.Enter = 'newlineAndIndentClike'; k["'}'"] = 'closeBraceClike'; }
    return k;
  }
  setLang(lang) {
    this.lang = lang;
    if (this.fileEl) this.fileEl.innerHTML = `${fileIcon(lang)} ${LANG[lang].file}`;
    if (!this.cm) return;
    this.cm.setOption('mode', LANG[lang].mode);
    this.cm.setOption('extraKeys', this.keys(lang));
  }
  get() { return this.cm ? this.cm.getValue() : this.ta.value; }
  set(v) { if (this.cm) { this.cm.setValue(v || ''); this.cm.clearHistory(); } else this.ta.value = v || ''; this.bps.clear(); }
  refresh() { this.cm && this.cm.refresh(); }
  bpLines() {
    if (!this.cm) return new Set();
    const s = new Set();
    for (const h of this.bps) { const n = this.cm.getLineNumber(h); if (n != null) s.add(n + 1); }
    return s;
  }
  toggleBp(n) {
    const cm = this.cm;
    const h = cm.getLineHandle(n);
    if (this.bps.has(h)) { this.bps.delete(h); cm.setGutterMarker(n, 'gutter-bp', null); }
    else {
      this.bps.add(h);
      const dot = document.createElement('div');
      dot.className = 'bp-dot'; dot.innerHTML = '●';
      cm.setGutterMarker(n, 'gutter-bp', dot);
    }
    this.onBp && this.onBp();
  }
  _mark(kind, line, cls) {
    if (!this.cm) return;
    const prev = this.lines[kind];
    if (prev) { try { this.cm.removeLineClass(prev, 'background', cls); } catch { /* */ } }
    this.lines[kind] = null;
    if (line && line >= 1 && line <= this.cm.lineCount()) this.lines[kind] = this.cm.addLineClass(line - 1, 'background', cls);
  }
  markCurrent(line) { this._mark('cur', line, 'line-current'); if (line && this.cm) this.cm.scrollIntoView({ line: line - 1, ch: 0 }, 60); }
  markPrev(line) { this._mark('prev', line, 'line-prev'); }
  markError(line) { this._mark('err', line, 'line-error'); }
  markPin(line) { this._mark('pin', line, 'line-pin'); }
  inline(line, text) {
    if (!this.cm) return;
    if (this.widget) { this.widget.clear(); this.widget = null; }
    if (!line || !text || line > this.cm.lineCount()) return;
    const el = document.createElement('span');
    el.className = 'inline-vals';
    el.textContent = text;
    this.widget = this.cm.setBookmark({ line: line - 1, ch: this.cm.getLine(line - 1).length }, { widget: el, insertLeft: true });
  }
  clearAll() { this._mark('cur', null, 'line-current'); this._mark('prev', null, 'line-prev'); this._mark('err', null, 'line-error'); this.markPin(null); this.inline(null); }
  lineText(n) { return this.cm ? (this.cm.getLine(n - 1) || '') : (this.get().split('\n')[n - 1] || ''); }
  jump(line) { if (this.cm) { this.cm.focus(); this.cm.setCursor({ line: line - 1, ch: 0 }); this.markError(line); } }
}
