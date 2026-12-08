/**
 * Code Checker — проверка решений на трёх языках: Python, C++, Java.
 *
 * Все задачи в формате «как на олимпиадах»: программа читает входные данные
 * (stdin) и печатает ответ (stdout). Поэтому одна и та же задача и одни и те же
 * тесты работают для любого языка, а сравнение вывода делается здесь, в одном месте.
 *
 *   Python → judge/runner.py (песочница: лимиты, белый список модулей, trace)
 *   C++    → g++ -std=c++17  (компиляция один раз, затем запуск на каждом тесте)
 *   Java   → javac + java    (класс Main)
 *
 * ⚠️ C++ и Java запускаются как обычные процессы с лимитом времени/памяти.
 *    Для публичного сервера запускайте всё внутри Docker (см. Dockerfile/README).
 */
const { spawn, spawnSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const RUNNER = path.join(__dirname, '..', 'judge', 'runner.py');
const IS_WIN = process.platform === 'win32';
const PYTHON = process.env.PYTHON || (IS_WIN ? 'python' : 'python3');
const GPP = process.env.GPP || 'g++';
const JAVAC = process.env.JAVAC || 'javac';
const JAVA = process.env.JAVA || 'java';
const MAX_PARALLEL = Number(process.env.JUDGE_PARALLEL || Math.max(2, Math.min(os.cpus().length, 6)));
const MAX_CODE = 20_000;
const MAX_OUT = 64_000;
const WORK = path.join(os.tmpdir(), 'codebattle-judge');
fs.rmSync(WORK, { recursive: true, force: true }); // мусор от прошлого запуска
fs.mkdirSync(WORK, { recursive: true });

// Дочерним процессам не передаём лишнее окружение (например JAVA_TOOL_OPTIONS,
// из-за которого java печатает в stderr «Picked up …»).
const CHILD_ENV = { ...process.env };
delete CHILD_ENV.JAVA_TOOL_OPTIONS;
delete CHILD_ENV._JAVA_OPTIONS;
CHILD_ENV.PYTHONIOENCODING = 'utf-8';

const LANGS = {
  python: { name: 'Python', file: 'solution.py', icon: 'python' },
  cpp:    { name: 'C++',    file: 'main.cpp',    icon: 'cpp' },
  java:   { name: 'Java',   file: 'Main.java',   icon: 'java' },
};

// ------------------------------------------------------------ какие компиляторы есть
function probe(cmd, args) {
  try {
    const r = spawnSync(cmd, args, { env: CHILD_ENV, timeout: 8000, encoding: 'utf8' });
    if (r.error || r.status !== 0) return null;
    return ((r.stdout || '') + (r.stderr || '')).split('\n').find(Boolean) || 'ok';
  } catch { return null; }
}
const AVAILABLE = {
  python: probe(PYTHON, ['--version']),
  cpp: probe(GPP, ['--version']),
  java: probe(JAVAC, ['-version']) && probe(JAVA, ['-version']),
};
const INSTALL_HINT = {
  python: 'Установите Python 3 с python.org (на Windows отметьте «Add python.exe to PATH»).',
  cpp: IS_WIN ? 'Установите компилятор g++ (MSYS2 / MinGW-w64) и добавьте его в PATH.' : 'Установите g++: sudo apt install g++ (macOS: xcode-select --install).',
  java: 'Установите JDK 17+ (например, Temurin с adoptium.net) и добавьте его в PATH.',
};
function languages() {
  return Object.entries(LANGS).map(([key, l]) => ({ key, ...l, available: !!AVAILABLE[key], version: AVAILABLE[key] || null,
    hint: AVAILABLE[key] ? null : INSTALL_HINT[key] }));
}

// ------------------------------------------------------------ очередь процессов
let running = 0;
const queue = [];
function limited(fn) {
  return new Promise((resolve) => { queue.push({ fn, resolve }); pump(); });
}
function pump() {
  while (running < MAX_PARALLEL && queue.length) {
    const job = queue.shift();
    running++;
    Promise.resolve().then(job.fn).catch((e) => ({ fatal: String(e && e.message || e) }))
      .then((r) => { running--; job.resolve(r); pump(); });
  }
}

/** Запуск процесса с таймаутом и ограничением вывода. */
function exec(cmd, args, { input = '', timeoutMs = 2000, cwd } = {}) {
  return new Promise((resolve) => {
    const t0 = process.hrtime.bigint();
    let child;
    try {
      child = spawn(cmd, args, { cwd, env: CHILD_ENV, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    } catch (e) {
      return resolve({ spawnError: e.message, code: null, signal: null, stdout: '', stderr: '', ms: 0 });
    }
    let out = '', err = '', killed = null, done = false;
    const finish = (r) => { if (!done) { done = true; clearTimeout(timer); resolve(r); } };
    const timer = setTimeout(() => { killed = 'timeout'; try { child.kill('SIGKILL'); } catch { /* */ } }, timeoutMs);
    child.stdout.on('data', (d) => { if (out.length < MAX_OUT) out += d; else if (!killed) { killed = 'output'; child.kill('SIGKILL'); } });
    child.stderr.on('data', (d) => { if (err.length < MAX_OUT) err += d; });
    child.on('error', (e) => finish({ spawnError: e.message, code: null, signal: null, stdout: out, stderr: err, ms: 0 }));
    child.on('close', (code, signal) => finish({
      code, signal, stdout: out, stderr: err, killed,
      ms: Math.round(Number(process.hrtime.bigint() - t0) / 1e4) / 100,
    }));
    child.stdin.on('error', () => { /* программа не читала вход — это нормально */ });
    child.stdin.end(input);
  });
}

// ------------------------------------------------------------ Python
function runPythonRunner(payload) {
  return limited(async () => {
    const r = await exec(PYTHON, ['-I', RUNNER], { input: JSON.stringify(payload), timeoutMs: 12000 });
    if (r.spawnError) return { fatal: `Не удалось запустить Python (${PYTHON}): ${r.spawnError}. ${INSTALL_HINT.python}` };
    try { return JSON.parse(r.stdout); } catch {
      if (r.killed === 'timeout' || r.signal === 'SIGXCPU' || r.signal === 'SIGKILL') return { fatal: 'Превышен лимит CPU — возможно, бесконечный цикл' };
      return { fatal: (r.stderr.split('\n').filter(Boolean).pop()) || `runner exited with ${r.code}` };
    }
  });
}

// ------------------------------------------------------------ C++ / Java: компиляция с кэшем
const cache = new Map(); // hash -> Promise<{dir, run:[cmd,args]} | {compile_error}>
const CACHE_MAX = Number(process.env.JUDGE_COMPILE_CACHE) || 80;

// Простейший фильтр (НЕ песочница!): отсекает очевидные попытки выйти за пределы задачи.
const DENY = {
  cpp: [[/\bsystem\s*\(/, 'system()'], [/\bpopen\s*\(/, 'popen()'], [/\bfork\s*\(/, 'fork()'], [/\bexec[lv]p?e?\s*\(/, 'exec*()'],
        [/#\s*include\s*<\s*(fstream|filesystem|unistd\.h|windows\.h|sys\/)/, 'работа с файлами и ОС']],
  java: [[/\bRuntime\s*\.\s*getRuntime/, 'Runtime.getRuntime()'], [/\bProcessBuilder\b/, 'ProcessBuilder'],
         [/\bjava\.io\.File\b|\bFileWriter\b|\bFileReader\b|\bjava\.nio\.file\b|\bFiles\s*\./, 'работа с файлами'],
         [/\bSocket\b/, 'сеть'], [/\bSystem\s*\.\s*exit\b/, 'System.exit()']],
};

function denyCheck(lang, code) {
  for (const [re, label] of DENY[lang] || []) {
    if (re.test(code)) return { type: 'SandboxError', message: `${label} запрещено на платформе`, line: lineOf(code, re) };
  }
  return null;
}
function lineOf(code, re) {
  const m = re.exec(code);
  return m ? code.slice(0, m.index).split('\n').length : null;
}

function javaClassName(code) {
  const m = code.match(/public\s+(?:final\s+)?class\s+([A-Za-z_]\w*)/);
  return m ? m[1] : 'Main';
}

function compile(lang, code) {
  const hash = crypto.createHash('sha1').update(lang + '\0' + code).digest('hex').slice(0, 16);
  if (cache.has(hash)) { const v = cache.get(hash); cache.delete(hash); cache.set(hash, v); return v; }
  const p = limited(() => doCompile(lang, code, hash));
  cache.set(hash, p);
  // компиляцию с ошибкой окружения (нет g++) не кэшируем
  p.then((r) => {
    if (r.fatal) cache.delete(hash);
  });
  while (cache.size > CACHE_MAX) {
    const [oldHash, oldP] = cache.entries().next().value;
    cache.delete(oldHash);
    oldP.then((r) => { if (r.dir) { r.evicted = true; releaseDir(r); } });
  }
  return p;
}

/** Папку скомпилированной программы удаляем, только когда она вытеснена из кэша и никем не используется. */
function releaseDir(c) {
  if (c.evicted && !c.users) fs.rm(c.dir, { recursive: true, force: true }, () => {});
}

async function doCompile(lang, code, hash) {
  const deny = denyCheck(lang, code);
  if (deny) return { compile_error: deny };
  // у каждой компиляции своя папка: старую удаляем только после вытеснения из кэша
  const dir = fs.mkdtempSync(path.join(WORK, `${lang}-${hash}-`));
  if (lang === 'cpp') {
    fs.writeFileSync(path.join(dir, 'main.cpp'), code);
    const exe = path.join(dir, IS_WIN ? 'main.exe' : 'main');
    // _GLIBCXX_DEBUG: выход за границы vector/string даёт понятную ошибку вместо «мусора»
    const r = await exec(GPP, ['-std=c++17', '-O0', '-D_GLIBCXX_DEBUG', '-D_GLIBCXX_ASSERTIONS', '-fdiagnostics-color=never',
      '-o', exe, 'main.cpp'], { cwd: dir, timeoutMs: 30000 });
    if (r.spawnError) return { fatal: `Компилятор g++ не найден. ${INSTALL_HINT.cpp}` };
    if (r.code !== 0) { fs.rm(dir, { recursive: true, force: true }, () => {}); return { compile_error: parseGccError(r.stderr, code, r.killed) }; }
    return { dir, run: [exe, []] };
  }
  if (lang === 'java') {
    const cls = javaClassName(code);
    fs.writeFileSync(path.join(dir, `${cls}.java`), code);
    const r = await exec(JAVAC, ['-encoding', 'UTF-8', '-nowarn', '-d', dir, `${cls}.java`], { cwd: dir, timeoutMs: 30000 });
    if (r.spawnError) return { fatal: `Компилятор javac не найден. ${INSTALL_HINT.java}` };
    if (r.code !== 0) { fs.rm(dir, { recursive: true, force: true }, () => {}); return { compile_error: parseJavacError(r.stderr, code, cls, r.killed) }; }
    if (!fs.existsSync(path.join(dir, `${cls}.class`))) return { compile_error: { type: 'CompileError', message: `Не найден класс ${cls}`, line: null } };
    return { dir, run: [JAVA, ['-Xss64m', '-Xmx256m', '-XX:+UseSerialGC', '-XX:TieredStopAtLevel=1', '-Dfile.encoding=UTF-8',
      '-Dstdout.encoding=UTF-8', '-cp', dir, cls]] };
  }
  return { fatal: `Неизвестный язык ${lang}` };
}

function srcLine(code, line) {
  const l = code.split('\n')[line - 1];
  return l != null ? l.trim() : undefined;
}

function parseGccError(stderr, code, killed) {
  if (killed === 'timeout') return { type: 'CompileError', message: 'Компиляция заняла слишком много времени', line: null };
  const lines = stderr.split('\n').filter((l) => !/^\s*$/.test(l));
  const first = lines.find((l) => /main\.cpp:\d+:\d+:\s*(fatal )?error:/.test(l));
  if (!first) return { type: 'CompileError', message: lines.slice(-3).join('\n').slice(0, 500) || 'Ошибка компиляции', line: null };
  const m = first.match(/main\.cpp:(\d+):\d+:\s*(?:fatal )?error:\s*(.*)$/);
  const line = Number(m[1]);
  return { type: 'CompileError', message: m[2].replace(/‘|’/g, "'"), line, source: srcLine(code, line) };
}

function parseJavacError(stderr, code, cls, killed) {
  if (killed === 'timeout') return { type: 'CompileError', message: 'Компиляция заняла слишком много времени', line: null };
  const lines = stderr.split('\n').filter((l) => l.trim() && !l.startsWith('Picked up'));
  const re = new RegExp(`${cls}\\.java:(\\d+):\\s*error:\\s*(.*)$`);
  const idx = lines.findIndex((l) => re.test(l));
  if (idx < 0) return { type: 'CompileError', message: lines.slice(0, 3).join('\n').slice(0, 500) || 'Ошибка компиляции', line: null };
  const m = lines[idx].match(re);
  let message = m[2];
  // javac пишет детали на следующих строках: «symbol: variable x»
  const sym = lines.slice(idx + 1, idx + 5).find((l) => /^\s*symbol:/.test(l));
  if (sym) message += ` (${sym.trim()})`;
  const line = Number(m[1]);
  return { type: 'CompileError', message, line, source: srcLine(code, line) };
}

/** Разбор ошибки времени выполнения для C++ / Java. */
function runtimeError(lang, r, code) {
  if (r.killed === 'timeout') return { type: 'TimeoutError', message: 'Превышено время выполнения — возможно, бесконечный цикл', line: null };
  if (r.killed === 'output') return { type: 'OutputLimit', message: 'Программа печатает слишком много — возможно, бесконечный цикл', line: null };
  const stderr = (r.stderr || '').split('\n').filter((l) => !l.startsWith('Picked up')).join('\n');
  if (lang === 'java') {
    const m = stderr.match(/Exception in thread "[^"]*" (?:[\w$]+\.)*([\w$]+(?:Exception|Error))(?::\s*(.*))?/);
    if (m) {
      const at = stderr.match(/at [\w$.]+\((\w+)\.java:(\d+)\)/);
      const line = at ? Number(at[2]) : null;
      return { type: m[1], message: (m[2] || '').trim(), line, source: line ? srcLine(code, line) : undefined };
    }
    if (/OutOfMemoryError/.test(stderr)) return { type: 'OutOfMemoryError', message: 'Не хватило памяти', line: null };
    if (/StackOverflowError/.test(stderr)) return { type: 'StackOverflowError', message: 'Слишком глубокая рекурсия', line: null };
    return { type: 'RuntimeError', message: stderr.trim().slice(0, 300) || `Программа завершилась с кодом ${r.code}`, line: null };
  }
  // C++
  if (/attempt to (subscript|access)|out-of-bounds|out of range|__n < this->size\(\)|__n < size\(\)/.test(stderr)) {
    const m = stderr.match(/Error: ([\s\S]*?)(\n\s*\n|Objects involved|$)/);
    return { type: 'OutOfRange', message: m ? m[1].replace(/\s+/g, ' ').trim().slice(0, 200) : 'Выход за границы массива/строки', line: null };
  }
  if (/std::out_of_range/.test(stderr)) return { type: 'OutOfRange', message: stderr.split('\n').find((l) => /what\(\)/.test(l)) || 'std::out_of_range', line: null };
  const sig = r.signal || (IS_WIN && r.code === 3221225477 ? 'SIGSEGV' : IS_WIN && r.code === 3221225620 ? 'SIGFPE' : null)
    || (r.code > 128 && { 139: 'SIGSEGV', 136: 'SIGFPE', 134: 'SIGABRT' }[r.code]);
  if (sig === 'SIGFPE') return { type: 'SIGFPE', message: 'Арифметическая ошибка (целочисленное деление на ноль)', line: null };
  if (sig === 'SIGSEGV') return { type: 'SIGSEGV', message: 'Segmentation fault — обращение к чужой памяти', line: null };
  if (sig === 'SIGABRT') return { type: 'SIGABRT', message: stderr.trim().split('\n').pop() || 'Программа аварийно завершилась (abort)', line: null };
  if (sig === 'SIGKILL') return { type: 'TimeoutError', message: 'Процесс остановлен (лимит времени или памяти)', line: null };
  if (/bad_alloc/.test(stderr)) return { type: 'MemoryError', message: 'Не хватило памяти (std::bad_alloc)', line: null };
  return { type: 'RuntimeError', message: (stderr.trim().split('\n').pop() || `Программа завершилась с кодом ${r.code}`).slice(0, 300), line: null };
}

async function runCompiled(lang, code, inputs) {
  const c = await compile(lang, code);
  if (!c.dir) return c; // compile_error или fatal
  const [cmd, args] = c.run;
  const timeoutMs = lang === 'java' ? 4000 : 2000;
  c.users = (c.users || 0) + 1;
  try {
    const results = await Promise.all(inputs.map((input) => limited(async () => {
      const r = await exec(cmd, args, { input, timeoutMs, cwd: c.dir });
      if (r.spawnError) return { stdout: '', error: { type: 'RuntimeError', message: r.spawnError, line: null }, ms: 0 };
      const failed = r.killed || r.code !== 0 || r.signal;
      return { stdout: r.stdout, ms: r.ms, error: failed ? runtimeError(lang, r, code) : undefined };
    })));
    return { results };
  } finally {
    c.users--;
    releaseDir(c);
  }
}

// ------------------------------------------------------------ сравнение вывода
const norm = (s) => String(s ?? '').replace(/\r/g, '').split('\n').map((l) => l.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');
const tokens = (s) => String(s ?? '').trim().split(/\s+/).filter(Boolean);
const num = (t) => (/^[-+]?(\d+([.,]\d*)?|[.,]\d+)([eE][-+]?\d+)?$/.test(t) ? Number(t.replace(',', '.')) : NaN);

/**
 * Вывод совпадает, если совпадают все «слова». Числа сравниваются как числа:
 * 4, 4.0 и 4.00 — одно и то же (в Python/C++/Java дробные печатаются по-разному).
 */
function sameOutput(got, expected) {
  const a = tokens(got), b = tokens(expected);
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue;
    const x = num(a[i]), y = num(b[i]);
    if (Number.isNaN(x) || Number.isNaN(y) || Math.abs(x - y) > 1e-6 * Math.max(1, Math.abs(y))) return false;
  }
  return true;
}

const withNewline = (s) => { s = String(s ?? ''); return s.endsWith('\n') ? s : s + '\n'; };

// ------------------------------------------------------------ публичное API
function validate(lang, code) {
  if (!LANGS[lang]) return { fatal: `Неизвестный язык: ${lang}` };
  if (typeof code !== 'string' || code.length > MAX_CODE) return { fatal: 'Слишком длинный код' };
  if (!AVAILABLE[lang]) return { fatal: `${LANGS[lang].name} не установлен на сервере. ${INSTALL_HINT[lang]}` };
  return null;
}

async function runRaw(lang, code, inputs) {
  if (lang === 'python') return runPythonRunner({ action: 'run', code, inputs });
  return runCompiled(lang, code, inputs);
}

/**
 * Прогон на тестах. tests: [{input, expected}]
 * → { results: [{input, expected, got, ok, error?, ms}], passed, total } | {compile_error} | {fatal}
 */
// Кеш результатов запуска. Включается ТОЛЬКО для симуляции ИИ-агентов (JUDGE_RESULT_CACHE=1):
// 180 агентов часто отправляют один и тот же код (примеры уроков, одинаковые ошибки), а программы
// детерминированы, поэтому один раз проверенный код не нужно запускать снова. В обычной работе сайта кеш выключен.
const RESULT_CACHE = process.env.JUDGE_RESULT_CACHE === '1' ? new Map() : null;
const judgeStats = { runs: 0, cached: 0 };
function runCached(lang, code, inputs) {
  judgeStats.runs++;
  if (!RESULT_CACHE) return runRaw(lang, code, inputs);
  const key = crypto.createHash('sha1').update(lang).update('\0').update(code).update('\0').update(inputs.join('\u0001')).digest('hex');
  const hit = RESULT_CACHE.get(key);
  if (hit) { judgeStats.cached++; return hit; }
  const p = runRaw(lang, code, inputs);
  RESULT_CACHE.set(key, p);
  return p;
}

async function testCode(lang, code, tests) {
  const bad = validate(lang, code);
  if (bad) return bad;
  const inputs = tests.map((t) => withNewline(t.input));
  const r = await runCached(lang, code, inputs);
  if (!r.results) return r;
  const results = r.results.map((x, i) => {
    const ok = !x.error && sameOutput(x.stdout, tests[i].expected);
    return { input: tests[i].input, expected: norm(tests[i].expected), got: norm(x.stdout).slice(0, 2000),
             ok, error: x.error || undefined, ms: x.ms };
  });
  return { results, passed: results.filter((x) => x.ok).length, total: results.length };
}

/** Просто запустить программу (примеры в уроках, песочница). */
async function execCode(lang, code, input = '') {
  const bad = validate(lang, code);
  if (bad) return bad;
  if (typeof input !== 'string' || input.length > 10_000) return { fatal: 'Слишком большие входные данные' };
  const r = await runCached(lang, code, [withNewline(input)]);
  if (!r.results) return r;
  const x = r.results[0];
  return { stdout: x.stdout.slice(0, 10_000), error: x.error || null, ms: x.ms };
}

/** Пошаговая запись выполнения (Time-Travel Debugger). Пока только для Python. */
function traceCode(lang, code, input = '') {
  if (lang !== 'python') return Promise.resolve({ fatal: 'Пошаговый дебаггер с перемоткой пока доступен только для Python' });
  const bad = validate(lang, code);
  if (bad) return Promise.resolve(bad);
  if (typeof input !== 'string' || input.length > 5000) return Promise.resolve({ fatal: 'Некорректные входные данные' });
  return runPythonRunner({ action: 'trace', code, input: withNewline(input) });
}

module.exports = { LANGS, languages, testCode, execCode, traceCode, sameOutput, AVAILABLE, judgeStats };
