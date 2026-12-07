/**
 * The Python that runs the learner's program, loaded once into Pyodide (browser worker and Node
 * alike, so a solution that passes in CI behaves the same for a learner).
 *
 * `_mastery_run(request_json)` takes a JSON request and returns a JSON outcome. The program runs in
 * a fresh `__main__`-like namespace with `sys.stdout` captured and capped, `sys.stdin` fed from the
 * request, a fixed random seed and no way to leave the sandbox beyond what Pyodide itself allows.
 * It never raises: whatever the program does comes back as data.
 */
export const OUTPUT_LIMIT = 20_000;

export const PYTHON_HARNESS = String.raw`
import builtins as _b
import io as _io
import json as _json
import sys as _sys
import traceback as _tb

class _OutputLimit(BaseException):
    pass

class _Capture(_io.TextIOBase):
    def __init__(self, limit):
        self._parts = []
        self._size = 0
        self._limit = limit
        self.truncated = False

    def writable(self):
        return True

    def write(self, text):
        if self.truncated:
            raise _OutputLimit()
        room = self._limit - self._size
        if len(text) > room:
            self._parts.append(text[:max(room, 0)])
            self._size = self._limit
            self.truncated = True
            raise _OutputLimit()
        self._parts.append(text)
        self._size += len(text)
        return len(text)

    def flush(self):
        pass

    def value(self):
        return "".join(self._parts)

def _mastery_error(error, filename):
    line = None
    for frame in _tb.extract_tb(error.__traceback__):
        if frame.filename == filename:
            line = frame.lineno
    if isinstance(error, SyntaxError) and error.filename == filename:
        line = error.lineno
    message = str(error)
    if isinstance(error, SyntaxError):
        message = error.msg
    return {"type": type(error).__name__, "message": message, "line": line}

def _mastery_run(request_json):
    request = _json.loads(request_json)
    limit = request.get("limit", ${OUTPUT_LIMIT})
    capture = _Capture(limit)
    lines = request.get("stdin") or []
    stdin = _io.StringIO("".join(line + "\n" for line in lines))
    saved = (_sys.stdin, _sys.stdout, _sys.stderr)
    _sys.stdin, _sys.stdout, _sys.stderr = stdin, capture, capture
    outcome = {"ok": True}
    namespace = {"__name__": "__main__", "__builtins__": _b}
    try:
        try:
            import random as _random
            _random.seed(0)
            if request.get("setup"):
                exec(compile(request["setup"], "<setup>", "exec"), namespace)
            exec(compile(request["code"], "<learner>", "exec"), namespace)
            call = request.get("call")
            if call:
                outcome["result"] = repr(eval(compile(call, "<call>", "eval"), namespace))
        except _OutputLimit:
            outcome["ok"] = False
            outcome["truncated"] = True
        except SystemExit:
            pass
        except BaseException as error:
            outcome["ok"] = False
            outcome["error"] = _mastery_error(error, "<learner>")
    finally:
        _sys.stdin, _sys.stdout, _sys.stderr = saved
    outcome["stdout"] = capture.value()
    if capture.truncated:
        outcome["truncated"] = True
    return _json.dumps(outcome)
`;
