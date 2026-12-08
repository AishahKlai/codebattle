/* Лёгкая подсветка Python для CodeMirror 5 (без внешних зависимостей).
   Токены совместимы с классами .cm-keyword / .cm-def / .cm-string и т.д. */
(function (CM) {
  if (!CM) return;
  const KEYWORDS = new Set(('and as assert async await break class continue def del elif else except finally for from ' +
    'global if import in is lambda nonlocal not or pass raise return try while with yield').split(' '));
  const ATOMS = new Set(['True', 'False', 'None']);
  const BUILTINS = new Set(('abs all any bool dict enumerate filter float int isinstance len list map max min ' +
    'print range reversed round set sorted str sum tuple zip ord chr divmod pow type hash iter next super').split(' '));

  CM.defineMode('python', function (conf) {
    const indentUnit = conf.indentUnit || 4;
    function tokenString(quote, triple) {
      return function (stream, state) {
        while (!stream.eol()) {
          stream.eatWhile(/[^'"\\]/);
          if (stream.eat('\\')) { stream.next(); continue; }
          if (triple ? stream.match(quote + quote + quote) : stream.eat(quote)) { state.tok = null; return 'string'; }
          stream.next();
        }
        if (!triple) state.tok = null;
        return 'string';
      };
    }
    return {
      startState: () => ({ tok: null, afterDef: false }),
      token(stream, state) {
        if (state.tok) return state.tok(stream, state);
        if (stream.eatSpace()) return null;
        if (stream.peek() === '#') { stream.skipToEnd(); return 'comment'; }
        const str = stream.match(/^[rbfuRBFU]{0,2}("""|'''|"|')/);
        if (str) {
          const q = str[1][0];
          state.tok = tokenString(q, str[1].length === 3);
          return state.tok(stream, state);
        }
        if (stream.match(/^(0x[0-9a-f_]+|\d[\d_]*\.?\d*(e[+-]?\d+)?j?|\.\d+)/i)) return 'number';
        if (stream.match(/^[A-Za-z_]\w*/)) {
          const w = stream.current();
          if (state.afterDef) { state.afterDef = false; return 'def'; }
          if (w === 'def' || w === 'class') { state.afterDef = true; return 'keyword'; }
          if (KEYWORDS.has(w)) return 'keyword';
          if (ATOMS.has(w)) return 'atom';
          if (BUILTINS.has(w)) return 'builtin';
          if (w === 'self') return 'variable-2';
          return 'variable';
        }
        if (stream.match(/^(\*\*|\/\/|==|!=|<=|>=|->|[-+*\/%&|^~<>=!@])/)) return 'operator';
        stream.next();
        return null;
      },
      indent(state, textAfter) { return CM.Pass; },
      electricInput: /^\s*(else|elif|except|finally):$/,
      lineComment: '#',
      _indentUnit: indentUnit,
    };
  });
  // автоотступ после двоеточия
  CM.commands.newlineAndIndentPython = function (cm) {
    cm.operation(() => {
      const ranges = cm.listSelections();
      for (let i = ranges.length - 1; i >= 0; i--) {
        const pos = ranges[i].head;
        const line = cm.getLine(pos.line).slice(0, pos.ch);
        let indent = line.match(/^\s*/)[0];
        if (/:\s*(#.*)?$/.test(line)) indent += ' '.repeat(cm.getOption('indentUnit'));
        cm.replaceRange('\n' + indent, ranges[i].anchor, ranges[i].head, '+input');
      }
    });
  };
})(window.CodeMirror);
