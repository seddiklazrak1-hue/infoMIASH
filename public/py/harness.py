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
