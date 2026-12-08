/* Лёгкая подсветка C++ и Java для CodeMirror 5 (без внешних зависимостей).
   Режимы: 'cpp' и 'java'. Токены совместимы с темой из index.html. */
(function (CM) {
  if (!CM) return;
  const words = (s) => new Set(s.split(' '));
  const LANGS = {
    cpp: {
      keywords: words('auto break case catch class const constexpr continue default delete do else enum explicit extern for friend goto if inline namespace new noexcept operator private protected public return sizeof static struct switch template this throw try typedef typename union using virtual void volatile while override final'),
      types: words('int long short char bool double float unsigned signed size_t string vector map set unordered_map unordered_set pair stack queue deque priority_queue array tuple'),
      atoms: words('true false nullptr NULL'),
      builtins: words('cin cout cerr endl getline std main printf scanf sort reverse max min abs swap sqrt pow to_string stoi stoll begin end push_back pop_back size empty insert erase find count'),
    },
    java: {
      keywords: words('abstract assert break case catch class continue default do else enum extends final finally for if implements import instanceof interface native new package private protected public return static super switch synchronized this throw throws transient try void volatile while var record yield'),
      types: words('int long short byte char boolean double float String Integer Long Double Character Boolean Object Scanner StringBuilder ArrayList List HashMap Map TreeMap HashSet Set TreeSet ArrayDeque Arrays Collections Math System'),
      atoms: words('true false null'),
      builtins: words('println print printf out in main length size get put add remove contains equals charAt substring nextInt nextLine next nextLong hasNext hasNextInt toString valueOf parseInt'),
    },
  };

  function mode(lang) {
    return function () {
      const L = LANGS[lang];
      function tokenBlockComment(stream, state) {
        while (!stream.eol()) {
          if (stream.match('*/')) { state.tok = null; return 'comment'; }
          stream.next();
        }
        return 'comment';
      }
      return {
        startState: () => ({ tok: null, afterClass: false }),
        token(stream, state) {
          if (state.tok) return state.tok(stream, state);
          if (stream.eatSpace()) return null;
          if (stream.match('//')) { stream.skipToEnd(); return 'comment'; }
          if (stream.match('/*')) { state.tok = tokenBlockComment; return tokenBlockComment(stream, state); }
          if (lang === 'cpp' && stream.sol() && stream.match(/^\s*#\s*\w+/)) { return 'meta'; }
          if (lang === 'cpp' && stream.match(/^<[\w./]+>/) ) return 'string';
          const ch = stream.peek();
          if (ch === '"' || ch === "'") {
            const q = stream.next();
            while (!stream.eol()) {
              const c = stream.next();
              if (c === '\\') { stream.next(); continue; }
              if (c === q) break;
            }
            return 'string';
          }
          if (stream.match(/^(0x[0-9a-f]+|\d[\d_]*\.?\d*(e[+-]?\d+)?[fFlLuU]*|\.\d+)/i)) return 'number';
          if (stream.match(/^@\w+/)) return 'meta';
          if (stream.match(/^[A-Za-z_]\w*/)) {
            const w = stream.current();
            if (state.afterClass) { state.afterClass = false; return 'def'; }
            if (w === 'class' || w === 'struct' || w === 'interface' || w === 'enum') { state.afterClass = true; return 'keyword'; }
            if (L.keywords.has(w)) return 'keyword';
            if (L.atoms.has(w)) return 'atom';
            if (L.types.has(w)) return 'builtin';
            if (stream.match(/^\s*\(/, false)) return L.builtins.has(w) ? 'builtin' : 'def';
            if (L.builtins.has(w)) return 'builtin';
            return 'variable';
          }
          if (stream.match(/^(<<|>>|==|!=|<=|>=|&&|\|\||\+\+|--|->|::|[-+*\/%&|^~<>=!?:])/)) return 'operator';
          stream.next();
          return null;
        },
        indent() { return CM.Pass; },
        electricChars: '}',
        lineComment: '//',
      };
    };
  }
  CM.defineMode('cpp', mode('cpp'));
  CM.defineMode('java', mode('java'));

  // Enter: сохранить отступ, после «{» — добавить уровень
  CM.commands.newlineAndIndentClike = function (cm) {
    cm.operation(() => {
      const ranges = cm.listSelections();
      const unit = ' '.repeat(cm.getOption('indentUnit'));
      for (let i = ranges.length - 1; i >= 0; i--) {
        const pos = ranges[i].head;
        const full = cm.getLine(pos.line);
        const before = full.slice(0, pos.ch);
        const after = full.slice(pos.ch);
        let indent = before.match(/^\s*/)[0];
        if (/\{\s*$/.test(before)) {
          if (/^\s*\}/.test(after)) {
            cm.replaceRange('\n' + indent + unit + '\n' + indent, ranges[i].anchor, ranges[i].head, '+input');
            cm.setCursor({ line: pos.line + 1, ch: (indent + unit).length });
            continue;
          }
          indent += unit;
        }
        cm.replaceRange('\n' + indent, ranges[i].anchor, ranges[i].head, '+input');
      }
    });
  };
  // «}» в начале строки — убрать один уровень отступа
  CM.commands.closeBraceClike = function (cm) {
    cm.operation(() => {
      const pos = cm.getCursor();
      const line = cm.getLine(pos.line);
      const unit = cm.getOption('indentUnit');
      if (/^\s+$/.test(line.slice(0, pos.ch)) && pos.ch >= unit) {
        cm.replaceRange('}', { line: pos.line, ch: pos.ch - unit }, pos, '+input');
      } else cm.replaceSelection('}');
    });
  };
})(window.CodeMirror);
