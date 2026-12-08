"""
CodeBattle Judge — песочница для запуска Python-решений.

Читает JSON из stdin, пишет JSON в stdout.

  {"action": "run",   "code": "...", "inputs": ["1 2\n", "5 7\n"]}
  {"action": "trace", "code": "...", "input": "1 2\n"}

action=run   -> запускает программу на каждом входе (stdin), возвращает stdout
               и ошибку. Сравнение с ожидаемым выводом делает сервер (judge.js),
               одинаково для Python, C++ и Java.
action=trace -> пошаговая запись выполнения для Time-Travel дебаггера:
               каждая строка, значения переменных, стек вызовов, вывод.

ВАЖНО: это учебная песочница (лимиты CPU/памяти, белый список модулей,
запрет dunder-атрибутов). Для продакшена запускайте её внутри Docker /
isolate / nsjail — см. README.
"""
import ast
import builtins
import io
import json
import math
import os
import reprlib
import signal
import sys
import time
import traceback

# Модули, которые разрешено импортировать решению (импортируем заранее,
# до того как закрутим лимиты).
import collections, itertools, functools, string, re, heapq, bisect, random, operator  # noqa

ALLOWED_MODULES = {
    "math", "collections", "itertools", "functools", "string", "re",
    "heapq", "bisect", "random", "operator", "typing",
}
FILENAME = "<solution>"
MAX_TRACE_STEPS = 1500
MAX_STDOUT = 20_000
PER_TEST_TIMEOUT = 1.0


# ----------------------------------------------------------------- limits
def apply_limits():
    try:
        import resource
        resource.setrlimit(resource.RLIMIT_CPU, (4, 4))
        mem = 512 * 1024 * 1024
        resource.setrlimit(resource.RLIMIT_AS, (mem, mem))
    except Exception:
        pass


class SandboxError(Exception):
    pass


FORBIDDEN_NAMES = {"open", "exec", "eval", "compile", "breakpoint",
                   "globals", "vars", "memoryview", "help", "exit", "quit",
                   "getattr", "setattr", "delattr"}


# «Безопасные» служебные методы, которые нужны в ООП (super().__init__ и т.п.)
SAFE_DUNDERS = {"__init__", "__str__", "__repr__", "__len__", "__eq__", "__lt__", "__le__",
                "__gt__", "__ge__", "__add__", "__sub__", "__mul__", "__iter__", "__next__",
                "__contains__", "__getitem__", "__setitem__", "__hash__", "__bool__"}


def static_check(tree):
    """Запрещаем то, через что обычно сбегают из песочницы."""
    for node in ast.walk(tree):
        if isinstance(node, ast.Attribute) and node.attr.startswith("__") and node.attr not in SAFE_DUNDERS:
            raise SandboxError(f"Доступ к служебному атрибуту '{node.attr}' запрещён")
        if isinstance(node, ast.Name) and node.id in FORBIDDEN_NAMES:
            raise SandboxError(f"Функция '{node.id}' недоступна в песочнице")
        if isinstance(node, ast.Name) and node.id.startswith("__") and node.id != "__name__":
            raise SandboxError(f"Имя '{node.id}' недоступно в песочнице")
        if isinstance(node, (ast.Import, ast.ImportFrom)):
            names = [a.name for a in node.names] if isinstance(node, ast.Import) else [node.module or ""]
            for n in names:
                if n.split(".")[0] not in ALLOWED_MODULES:
                    raise SandboxError(
                        f"Модуль '{n}' запрещён. Разрешены: {', '.join(sorted(ALLOWED_MODULES))}")


def safe_import(name, globals=None, locals=None, fromlist=(), level=0):
    if name.split(".")[0] not in ALLOWED_MODULES:
        raise ImportError(f"Модуль '{name}' запрещён в песочнице")
    return __import__(name, globals, locals, fromlist, level)


class StdinBuffer:
    """Входные данные теста. input() читает отсюда, а не с клавиатуры."""
    def __init__(self, text):
        self.lines = io.StringIO(text or "")

    def input(self, prompt=None):
        # Подсказку (input("Введите число: ")) НЕ печатаем: иначе она попала бы
        # в вывод и тест бы не прошёл. Новичкам так проще.
        line = self.lines.readline()
        if line == "":
            raise EOFError("Входные данные закончились: программа читает больше строк, чем дано")
        return line.rstrip("\n").rstrip("\r")


def make_builtins(stdin):
    safe = {k: getattr(builtins, k) for k in dir(builtins)
            if not k.startswith("_") and k not in FORBIDDEN_NAMES}
    safe["__import__"] = safe_import
    safe["__build_class__"] = builtins.__build_class__
    safe["__name__"] = "__main__"
    safe["input"] = stdin.input
    return safe


def fresh_namespace(stdin_text=""):
    return {"__builtins__": make_builtins(StdinBuffer(stdin_text)), "__name__": "__main__"}


# ----------------------------------------------------------------- helpers
_repr = reprlib.Repr()
_repr.maxstring = 60
_repr.maxlist = 12
_repr.maxtuple = 12
_repr.maxdict = 10
_repr.maxset = 10
_repr.maxother = 60
_repr.maxlevel = 3


def short_repr(v):
    try:
        return _repr.repr(v)
    except Exception:
        return "<?>"


def type_name(v):
    return type(v).__name__


class Timeout(Exception):
    pass


def _alarm(signum, frame):
    raise Timeout()


# На Linux/macOS таймаут делаем через SIGALRM. На Windows его нет —
# там следим за временем через trace-функцию (проверка на каждой строке).
HAS_ALARM = hasattr(signal, "SIGALRM") and not os.environ.get("CB_NO_ALARM")
_deadline = [0.0]


def _deadline_tracer(frame, event, arg):
    if time.perf_counter() > _deadline[0]:
        raise Timeout()
    return _deadline_tracer


def start_timer(sec, use_trace=True):
    if HAS_ALARM:
        signal.signal(signal.SIGALRM, _alarm)
        signal.setitimer(signal.ITIMER_REAL, sec)
    elif use_trace:
        _deadline[0] = time.perf_counter() + sec
        sys.settrace(_deadline_tracer)


def stop_timer(use_trace=True):
    if HAS_ALARM:
        signal.setitimer(signal.ITIMER_REAL, 0)
    elif use_trace:
        sys.settrace(None)


class LimitedIO(io.StringIO):
    def write(self, s):
        if self.tell() > MAX_STDOUT:
            return 0
        return super().write(s)


def error_info(exc, code_lines):
    """Тип, сообщение и номер строки ошибки ВНУТРИ кода пользователя."""
    line = None
    if isinstance(exc, Timeout):
        for fs in traceback.extract_tb(exc.__traceback__):
            if fs.filename == FILENAME:
                line = fs.lineno
        return {"type": "TimeoutError",
                "message": "Превышено время выполнения — возможно, бесконечный цикл",
                "line": line}
    if isinstance(exc, SyntaxError) and exc.filename == FILENAME:
        line = exc.lineno
    else:
        for fs in traceback.extract_tb(exc.__traceback__):
            if fs.filename == FILENAME:
                line = fs.lineno
    info = {"type": type(exc).__name__, "message": str(exc), "line": line}
    if line and 0 < line <= len(code_lines):
        info["source"] = code_lines[line - 1].strip()
    return info


def compile_user(code):
    tree = ast.parse(code, FILENAME)
    static_check(tree)
    return compile(tree, FILENAME, "exec")


# ----------------------------------------------------------------- run
def run_inputs(code, inputs):
    code_lines = code.splitlines()
    try:
        compiled = compile_user(code)
    except SyntaxError as e:
        return {"compile_error": error_info(e, code_lines)}
    except SandboxError as e:
        return {"compile_error": {"type": "SandboxError", "message": str(e), "line": None}}

    results = []
    for text in inputs:
        res = {}
        out = LimitedIO()
        old = sys.stdout
        start = time.perf_counter()
        try:
            ns = fresh_namespace(text)
            sys.stdout = out
            start_timer(PER_TEST_TIMEOUT)
            exec(compiled, ns)
            stop_timer()
        except BaseException as e:  # noqa — ловим всё, включая RecursionError и SystemExit
            stop_timer()
            res["error"] = error_info(e, code_lines)
        finally:
            sys.stdout = old
        res["ms"] = round((time.perf_counter() - start) * 1000, 2)
        res["stdout"] = out.getvalue()[:MAX_STDOUT]
        results.append(res)
    return {"results": results}


# ----------------------------------------------------------------- trace
class StepLimit(Exception):
    pass


def func_name(frame):
    n = frame.f_code.co_name
    return "main" if n == "<module>" else n


def run_trace(code, stdin_text):
    """Записываем каждый шаг выполнения, чтобы клиент мог ходить
    по программе вперёд И назад (time-travel debugging).
    Трассируется вся программа: и основной код, и вызовы функций."""
    code_lines = code.splitlines()
    try:
        compiled = compile_user(code)
    except SyntaxError as e:
        return {"compile_error": error_info(e, code_lines)}
    except SandboxError as e:
        return {"compile_error": {"type": "SandboxError", "message": str(e), "line": None}}

    steps = []
    out = LimitedIO()
    state = {"truncated": False}

    def snapshot(frame, event, arg=None):
        if len(steps) >= MAX_TRACE_STEPS:
            state["truncated"] = True
            raise StepLimit()
        stack = []
        f = frame
        while f is not None:
            if f.f_code.co_filename == FILENAME:
                stack.append({"func": func_name(f), "line": f.f_lineno})
            f = f.f_back
        stack.reverse()
        local_vars = {}
        for k, v in frame.f_locals.items():
            if k.startswith("__") or isinstance(v, type(sys)) or \
                    callable(v) and not isinstance(v, (list, dict, set, tuple)):
                continue
            local_vars[k] = {"v": short_repr(v), "t": type_name(v)}
        step = {"event": event, "line": frame.f_lineno, "func": func_name(frame),
                "depth": len(stack), "locals": local_vars, "stack": stack,
                "out": len(out.getvalue())}
        if event == "return":
            step["ret"] = short_repr(arg)
        if event == "exception":
            exc_type, exc_val, _ = arg
            step["exc"] = {"type": exc_type.__name__, "message": str(exc_val)}
        steps.append(step)

    raised = set()  # кадры, из которых сейчас «летит» исключение

    def local_tracer(frame, event, arg):
        if event == "exception":
            raised.add(id(frame))
            snapshot(frame, event, arg)
        elif event == "line":
            raised.discard(id(frame))  # исключение поймали внутри функции
            snapshot(frame, event, arg)
        elif event == "return":
            if id(frame) in raised:
                raised.discard(id(frame))
                snapshot(frame, "raise", arg)  # функция вышла из-за исключения
            else:
                snapshot(frame, "return", arg)
        return local_tracer

    def global_tracer(frame, event, arg):
        if frame.f_code.co_filename != FILENAME:
            return None
        if event == "call":
            if frame.f_code.co_name != "<module>":
                snapshot(frame, "call")
            return local_tracer
        return None

    ns = fresh_namespace(stdin_text)
    result = {"input": stdin_text}
    old = sys.stdout
    try:
        sys.stdout = out
        start_timer(2.0, use_trace=False)
        sys.settrace(global_tracer)
        exec(compiled, ns)
        sys.settrace(None)
        stop_timer(use_trace=False)
        result["finished"] = True
    except StepLimit:
        sys.settrace(None)
        stop_timer(use_trace=False)
        result["error"] = {"type": "StepLimit",
                           "message": f"Программа сделала больше {MAX_TRACE_STEPS} шагов — "
                                      f"очень похоже на бесконечный цикл или бесконечную рекурсию",
                           "line": steps[-1]["line"] if steps else None}
    except BaseException as e:  # noqa
        sys.settrace(None)
        stop_timer(use_trace=False)
        result["error"] = error_info(e, code_lines)
    finally:
        sys.stdout = old
    result["steps"] = steps
    result["stdout"] = out.getvalue()
    result["truncated"] = state["truncated"]
    return result


# ----------------------------------------------------------------- main
def main():
    raw = sys.stdin.read()
    apply_limits()
    try:
        req = json.loads(raw)
        action = req.get("action")
        if action == "run":
            resp = run_inputs(req["code"], req["inputs"])
        elif action == "trace":
            resp = run_trace(req["code"], req.get("input", ""))
        else:
            resp = {"fatal": f"unknown action {action}"}
    except RecursionError:
        resp = {"fatal": "RecursionError"}
    except Exception as e:  # noqa
        resp = {"fatal": f"{type(e).__name__}: {e}"}
    sys.setrecursionlimit(10000)
    sys.__stdout__.write(json.dumps(resp, ensure_ascii=False))


if __name__ == "__main__":
    sys.setrecursionlimit(1000)
    main()
