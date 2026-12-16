"""Harnais d'exécution Python de Révis'Code.

Utilisé à l'identique par Pyodide (navigateur, Web Worker) et par CPython
(scripts/verify-content.ts) pour garantir que les corrigés passent les tests.

- run_script(code)               -> JSON : sortie, erreur, temps, appels, lignes
- run_tests(code, tests, files)  -> JSON : résultat détaillé de chaque test

Instrumentation : sys.settrace compte les appels de fonctions définies par
l'élève (récursion comprise) et les lignes exécutées dans son code. Au-delà de
MAX_LINES lignes, l'exécution est interrompue (boucle infinie probable).
"""

import io
import json
import math
import os
import sys
import time
import traceback

USER_FILE = "<solution>"
TEST_FILE = "<test>"
MAX_LINES = 5_000_000
MAX_OUTPUT = 20_000


class OperationLimit(Exception):
    pass


class Counter:
    def __init__(self):
        self.calls = 0
        self.lines = 0

    def global_trace(self, frame, event, arg):
        if frame.f_code.co_filename != USER_FILE:
            return None
        if event == "call" and frame.f_code.co_name != "<module>":
            self.calls += 1
        return self.local_trace

    def local_trace(self, frame, event, arg):
        if event == "line":
            self.lines += 1
            if self.lines > MAX_LINES:
                raise OperationLimit(
                    "Limite de %d lignes exécutées dépassée : boucle infinie ou "
                    "algorithme trop lent ?" % MAX_LINES
                )
        return self.local_trace


def _clip(text):
    if len(text) > MAX_OUTPUT:
        return text[:MAX_OUTPUT] + "\n… (sortie tronquée)"
    return text


def _format_exc(exc):
    """Trace d'erreur limitée au code de l'élève (pas au harnais)."""
    tb = exc.__traceback__
    frames = [
        f
        for f in traceback.extract_tb(tb)
        if f.filename in (USER_FILE, TEST_FILE)
    ]
    lines = []
    for f in frames:
        where = "votre code" if f.filename == USER_FILE else "test"
        lines.append("  ligne %s (%s), dans %s" % (f.lineno, where, f.name))
    head = "Traceback :\n" + "\n".join(lines) + "\n" if lines else ""
    if isinstance(exc, SyntaxError):
        return "SyntaxError ligne %s : %s\n    %s" % (
            exc.lineno,
            exc.msg,
            (exc.text or "").rstrip(),
        )
    return head + "%s: %s" % (type(exc).__name__, exc)


def _write_files(files):
    for name, content in (files or {}).items():
        folder = os.path.dirname(name)
        if folder:
            os.makedirs(folder, exist_ok=True)
        with open(name, "w", encoding="utf-8") as fh:
            fh.write(content)


def same(a, b):
    """Égalité structurelle, tolérante sur les flottants."""
    if isinstance(a, bool) or isinstance(b, bool):
        return a is b if isinstance(a, bool) and isinstance(b, bool) else a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        if isinstance(a, float) or isinstance(b, float):
            return math.isclose(a, b, rel_tol=1e-6, abs_tol=1e-6)
        return a == b
    if isinstance(a, (list, tuple)) or isinstance(b, (list, tuple)):
        return (
            type(a) is type(b)
            and len(a) == len(b)
            and all(same(x, y) for x, y in zip(a, b))
        )
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(same(a[k], b[k]) for k in a)
    return a == b


def _compile_user(code):
    return compile(code, USER_FILE, "exec")


def run_script(code, files=None):
    files = json.loads(files) if isinstance(files, str) else files
    _write_files(files)
    out, err = io.StringIO(), io.StringIO()
    counter = Counter()
    error = None
    old_out, old_err = sys.stdout, sys.stderr
    sys.stdout, sys.stderr = out, err
    start = time.perf_counter()
    try:
        compiled = _compile_user(code)
        sys.settrace(counter.global_trace)
        exec(compiled, {"__name__": "__main__"})
    except BaseException as exc:  # noqa: BLE001 - on veut tout rapporter
        error = _format_exc(exc)
    finally:
        sys.settrace(None)
        elapsed = (time.perf_counter() - start) * 1000
        sys.stdout, sys.stderr = old_out, old_err
    return json.dumps(
        {
            "ok": error is None,
            "stdout": _clip(out.getvalue()),
            "stderr": _clip(err.getvalue()),
            "error": error,
            "timeMs": round(elapsed, 3),
            "calls": counter.calls,
            "lines": counter.lines,
        }
    )


def _eval_expected(expr):
    return eval(compile(expr, "<attendu>", "eval"), {"math": math})


def run_tests(code, tests_json, files=None):
    tests = json.loads(tests_json) if isinstance(tests_json, str) else tests_json
    files = json.loads(files) if isinstance(files, str) else files
    begin = time.perf_counter()
    try:
        compiled = _compile_user(code)
    except SyntaxError as exc:
        return json.dumps({"fatal": _format_exc(exc), "results": [], "totalMs": 0})

    results = []
    for i, test in enumerate(tests):
        _write_files(files)
        expected_src = test["expectedOutput"].strip()
        raises = None
        if expected_src.startswith("raises "):
            raises = expected_src[len("raises "):].strip()
        out = io.StringIO()
        counter = Counter()
        res = {
            "index": i,
            "hidden": bool(test.get("isHidden")),
            "passed": False,
            "input": test.get("label") or test["input"],
            "expected": expected_src,
            "got": None,
            "error": None,
            "stdout": "",
            "timeMs": 0,
            "calls": 0,
            "lines": 0,
        }
        old_out = sys.stdout
        ns = {"__name__": "solution"}
        try:
            # Isolation : espace de noms neuf pour chaque test. Les print() de
            # niveau module ne polluent pas la sortie du test.
            sys.stdout = io.StringIO()
            exec(compiled, ns)
            sys.stdout = out
            expr = compile(test["input"], TEST_FILE, "eval")
            sys.settrace(counter.global_trace)
            start = time.perf_counter()
            try:
                got = eval(expr, ns)
            finally:
                res["timeMs"] = round((time.perf_counter() - start) * 1000, 3)
                sys.settrace(None)
            res["got"] = repr(got)
            if raises:
                res["error"] = "Aucune exception levée (attendu : %s)" % raises
            else:
                expected = _eval_expected(expected_src)
                res["expected"] = repr(expected)
                res["passed"] = same(got, expected)
        except BaseException as exc:  # noqa: BLE001
            sys.settrace(None)
            if raises and type(exc).__name__ == raises:
                res["passed"] = True
                res["got"] = "raises %s" % type(exc).__name__
            else:
                res["error"] = _format_exc(exc)
        finally:
            sys.stdout = old_out
        res["stdout"] = _clip(out.getvalue())
        res["calls"] = counter.calls
        res["lines"] = counter.lines
        results.append(res)

    return json.dumps(
        {
            "fatal": None,
            "results": results,
            "totalMs": round((time.perf_counter() - begin) * 1000, 3),
        }
    )


# ---------------------------------------------------------------------------
# Enregistrement pas à pas, pour l'animation 3D de la mémoire.
#
# Chaque étape = la ligne qui VIENT d'être exécutée + l'état obtenu :
#   {line, ev, fn, frames: [{fn, vars: [[nom, val]]}], heap: {id: objet}, ret?, msg?, out}
#   val   = ["v", texte] (valeur simple) ou ["r", id] (référence vers un objet)
#   objet = {k: list|tuple|set|dict|obj, n: nom du type, items: [val] | [[clé, val]], more}
# Le même format est produit pour Java par src/lib/java/tracer.ts.

TRACE_MAX_EVENTS = 6000
TRACE_HEAD = 350
TRACE_TAIL = 250
TRACE_MAX_ITEMS = 36
TRACE_MAX_OBJECTS = 60
TRACE_MAX_FRAMES = 6
_HIDDEN_FRAMES = ("<genexpr>", "<listcomp>", "<dictcomp>", "<setcomp>")


class _TraceStop(BaseException):
    pass


class Recorder:
    def __init__(self, out, globs=None):
        self.out = out
        self.globs = globs
        self.steps = []
        self.tail = []
        self.events = 0
        self.stack = []  # [frame, dernière ligne exécutée]
        self.ids = {}
        self.keep = []  # garde les objets en vie : id() n'est jamais réutilisé
        self.last_exc = None
        self.stopped = False

    # -- instantané de la mémoire --
    def _val(self, o, heap, todo):
        if o is None or isinstance(o, (bool, int, float, complex, str, bytes)):
            r = repr(o)
            return ["v", r if len(r) <= 60 else r[:57] + "…"]
        simple = isinstance(o, (list, tuple, set, frozenset, dict))
        if not simple and not (hasattr(o, "__dict__") and not callable(o) and type(o).__module__ in ("__main__", "solution")):
            r = repr(o) if isinstance(o, range) else type(o).__name__
            return ["v", r[:60]]
        key = id(o)
        if key not in self.ids:
            self.ids[key] = str(len(self.ids) + 1)
            self.keep.append(o)
        ref = self.ids[key]
        if ref not in heap:
            if len(heap) >= TRACE_MAX_OBJECTS:
                return ["v", type(o).__name__ + " …"]
            heap[ref] = None
            todo.append((ref, o))
        return ["r", ref]

    def _fill(self, heap, todo):
        while todo:
            ref, o = todo.pop(0)
            if isinstance(o, dict):
                pairs = list(o.items())
                items = [[self._short(k), self._val(v, heap, todo)] for k, v in pairs[:TRACE_MAX_ITEMS]]
                heap[ref] = {"k": "dict", "n": "dict", "items": items, "more": max(0, len(pairs) - TRACE_MAX_ITEMS)}
            elif isinstance(o, (list, tuple, set, frozenset)):
                kind = "list" if isinstance(o, list) else "tuple" if isinstance(o, tuple) else "set"
                seq = sorted(o, key=repr) if kind == "set" else list(o)
                items = [self._val(v, heap, todo) for v in seq[:TRACE_MAX_ITEMS]]
                heap[ref] = {"k": kind, "n": type(o).__name__, "items": items, "more": max(0, len(seq) - TRACE_MAX_ITEMS)}
            else:
                items = [[str(k), self._val(v, heap, todo)] for k, v in list(vars(o).items())[:TRACE_MAX_ITEMS]]
                heap[ref] = {"k": "obj", "n": type(o).__name__, "items": items, "more": 0}

    @staticmethod
    def _short(k):
        r = repr(k)
        return r if len(r) <= 40 else r[:37] + "…"

    def _vars(self, scope, heap, todo):
        res = []
        for name, value in scope.items():
            if name.startswith(("__", ".")) or callable(value) or type(value).__name__ == "module":
                continue
            res.append([name, self._val(value, heap, todo)])
        return res

    def record(self, line, ev, ret=None, has_ret=False, msg=None, frames=None):
        heap, todo = {}, []
        shown = []
        if frames is None:
            if self.globs is not None:
                g = self._vars(self.globs, heap, todo)
                if g:
                    shown.append({"fn": "(global)", "vars": g})
            for fr in [entry[0] for entry in self.stack[-TRACE_MAX_FRAMES:]]:
                name = fr.f_code.co_name
                shown.append({"fn": "(programme)" if name == "<module>" else name, "vars": self._vars(dict(fr.f_locals), heap, todo)})
        else:
            for fn, pairs in frames:
                shown.append({"fn": fn, "vars": [[n, self._val(v, heap, todo)] for n, v in pairs]})
        step = {"line": line, "ev": ev, "fn": shown[-1]["fn"] if shown else "", "frames": shown, "heap": heap}
        if has_ret:
            step["ret"] = self._val(ret, heap, todo)
        if msg:
            step["msg"] = msg
        self._fill(heap, todo)
        step["out"] = self.out.getvalue()[-300:]
        if len(self.steps) < TRACE_HEAD:
            self.steps.append(step)
        else:
            self.tail.append(step)
            if len(self.tail) > 2 * TRACE_TAIL:
                del self.tail[:TRACE_TAIL]

    def result(self):
        total_tail = self.tail[-TRACE_TAIL:]
        hidden = self.events - len(self.steps) - len(total_tail)
        if total_tail and hidden > 0:
            total_tail[0]["gap"] = hidden
        return self.steps + total_tail

    # -- sys.settrace --
    def trace(self, frame, event, arg):
        code = frame.f_code
        if code.co_filename != USER_FILE or code.co_name in _HIDDEN_FRAMES:
            return None
        if code.co_name != "<module>" and not code.co_flags & 1:
            return None  # corps d'une classe
        line = self.stack[-1][1] if self.stack else frame.f_lineno
        self.stack.append([frame, None])
        self._tick()
        self.record(line, "call")
        return self._local

    def _tick(self):
        self.events += 1
        if self.events > TRACE_MAX_EVENTS:
            self.stopped = True
            raise _TraceStop()

    def _local(self, frame, event, arg):
        if not self.stack or self.stack[-1][0] is not frame:
            return self._local  # générateur repris plus tard
        top = self.stack[-1]
        if event == "line":
            if top[1] is not None:
                self._tick()
                self.record(top[1], "line")
            top[1] = frame.f_lineno
            top[2:] = []
        elif event == "exception":
            exc = arg[1]
            top[2:] = [True]
            if exc is not self.last_exc and not isinstance(exc, (StopIteration, GeneratorExit, _TraceStop)):
                self.last_exc = exc
                self.events += 1
                self.record(frame.f_lineno, "error", msg="%s: %s" % (type(exc).__name__, exc))
        elif event == "return":
            if len(top) == 2 and not self.stopped:
                self.events += 1
                self.record(top[1] or frame.f_lineno, "return", ret=arg, has_ret=True)
            self.stack.pop()
        return self._local


def run_trace(code, test_json=None, files=None):
    """Rejoue le programme (test_json vide) ou un seul test, étape par étape."""
    test = json.loads(test_json) if test_json else None
    files = json.loads(files) if isinstance(files, str) and files else files
    _write_files(files)
    out = io.StringIO()
    reply = {"steps": [], "error": None, "stopped": False}
    try:
        compiled = _compile_user(code)
    except SyntaxError as exc:
        reply["error"] = _format_exc(exc)
        return json.dumps(reply)
    old_out = sys.stdout
    rec = None
    try:
        if test is None:
            rec = Recorder(out)
            sys.stdout = out
            sys.settrace(rec.trace)
            exec(compiled, {"__name__": "__main__"})
        else:
            ns = {"__name__": "solution"}
            sys.stdout = io.StringIO()
            exec(compiled, ns)
            sys.stdout = out
            rec = Recorder(out, ns)
            expr = compile(test["input"], TEST_FILE, "eval")
            sys.settrace(rec.trace)
            try:
                got = eval(expr, ns)
            finally:
                sys.settrace(None)
            pairs = [("obtenu", got)]
            src = test["expectedOutput"].strip()
            if not src.startswith("raises "):
                pairs.append(("attendu", _eval_expected(src)))
            rec.events += 1
            rec.record(0, "end", frames=[("résultat", pairs)])
    except _TraceStop:
        pass
    except BaseException as exc:  # noqa: BLE001
        reply["error"] = _format_exc(exc)
    finally:
        sys.settrace(None)
        sys.stdout = old_out
    if rec:
        reply["stopped"] = rec.stopped
        reply["steps"] = rec.result()
    return json.dumps(reply)
