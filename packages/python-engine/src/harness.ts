/**
 * The Python that runs the learner's program, loaded once into Pyodide (browser worker and Node
 * alike, so a solution that passes in CI behaves the same for a learner).
 *
 * `_mastery_run(request_json)` takes a JSON request and returns a JSON outcome. The program runs as
 * a fresh `__main__` module with `sys.stdout` captured and capped, `sys.stdin` fed from the request,
 * a fixed random seed and no way to leave the sandbox beyond what Pyodide itself allows. It never
 * raises: whatever the program does comes back as data.
 *
 * Two texts come back. `stdout` is the transcript a terminal would show: what was printed, every
 * `input()` prompt and, after a prompt, the line that was "typed". `output` is what the program
 * itself printed, without prompts and typed lines: that is what the tests compare, so a learner who
 * writes `input("Your name? ")` is graded like one who writes `input()`.
 *
 * Nothing carries over to the next run: the module is new, `builtins` is put back the way Pyodide
 * started (a program that overwrote `print` would otherwise silence every later run, the reference
 * solution's included) and so is the recursion limit.
 *
 * asyncio: Pyodide's own event loop hands its work to JavaScript and cannot block, so the normal
 * `asyncio.run(main())` only works where the JavaScript engine can switch stacks (not in Node, not
 * in every browser). Every run therefore gets CPython's own event loop with nothing but the waiting
 * taken out: there is no operating system to wait for, so a sleep moves the loop's clock forward and
 * goes on at once. Order, results and `loop.time()` are those of a real run, the same everywhere.
 * Threads (`asyncio.to_thread`), processes and network connections do not exist here.
 */
export const OUTPUT_LIMIT = 20_000;

/** How many stack frames of the learner's code an error reports at most (the first and the last ones). */
export const TRACE_LIMIT = 8;

export const PYTHON_HARNESS = String.raw`
import asyncio as _asyncio
import builtins as _b
import io as _io
import json as _json
import sys as _sys
import time as _time
import traceback as _tb
import types as _types

_MASTERY_BUILTINS = dict(vars(_b))
_MASTERY_RECURSION_LIMIT = _sys.getrecursionlimit()

class _OutputLimit(BaseException):
    pass

class _Capture(_io.TextIOBase):
    def __init__(self, limit):
        self._parts = []
        self._printed = []
        self._size = 0
        self._limit = limit
        self.truncated = False

    def writable(self):
        return True

    def _add(self, text, printed):
        if self.truncated:
            raise _OutputLimit()
        room = self._limit - self._size
        if len(text) > room:
            cut = text[:max(room, 0)]
            self._parts.append(cut)
            if printed:
                self._printed.append(cut)
            self._size = self._limit
            self.truncated = True
            raise _OutputLimit()
        self._parts.append(text)
        if printed:
            self._printed.append(text)
        self._size += len(text)

    def write(self, text):
        self._add(text, True)
        return len(text)

    def terminal(self, text):
        # Shown in the transcript, but not something the program printed: a prompt, a typed line.
        self._add(text, False)

    def flush(self):
        pass

    def value(self):
        return "".join(self._parts)

    def printed(self):
        return "".join(self._printed)

def _mastery_input(capture):
    def input(prompt="", /):
        text = "" if prompt is None else str(prompt)
        if text:
            capture.terminal(text)
        line = _sys.stdin.readline()
        if not line:
            raise EOFError("EOF when reading a line")
        if line.endswith("\n"):
            line = line[:-1]
        if text:
            capture.terminal(line + "\n")
        return line
    return input

def _mastery_restore():
    names = vars(_b)
    for name in list(names):
        if name not in _MASTERY_BUILTINS:
            del names[name]
    names.update(_MASTERY_BUILTINS)
    _sys.setrecursionlimit(_MASTERY_RECURSION_LIMIT)

class _MasterySelector:
    """Stands where the loop waits for the operating system: here it only moves the clock."""

    def __init__(self, loop):
        self._loop = loop

    def select(self, timeout=None):
        if timeout is None:
            # Nothing is ready and no timer is set: a real program would now wait for ever.
            raise RuntimeError("deadlock: every task is waiting for something that will never happen")
        if timeout > 0:
            self._loop.advance(timeout)
        return []

    def close(self):
        pass

class _MasteryLoop(_asyncio.BaseEventLoop):
    def __init__(self):
        super().__init__()
        self._now = 0.0
        self._selector = _MasterySelector(self)

    def time(self):
        return self._now

    def advance(self, seconds):
        self._now += seconds

    def _process_events(self, event_list):
        pass

    def _write_to_self(self):
        pass

class _MasteryLoopPolicy(_asyncio.DefaultEventLoopPolicy):
    _loop_factory = _MasteryLoop

# What Pyodide put in place of the standard functions; asyncio.runners.run is still CPython's own.
_MASTERY_SLEEP = _time.sleep
_MASTERY_ASYNCIO_RUN = _asyncio.runners.run

def _mastery_sleep(seconds):
    # time.sleep inside a coroutine blocks the whole loop: its clock moves and nothing else runs.
    loop = _asyncio.events._get_running_loop()
    if not isinstance(loop, _MasteryLoop):
        return _MASTERY_SLEEP(seconds)
    if seconds < 0:
        raise ValueError("sleep length must be non-negative")
    loop.advance(seconds)

def _mastery_use_loop():
    """A fresh event loop world for one run. Returns what to hand to _mastery_put_back."""
    saved = (_asyncio.events._get_running_loop(), _asyncio.events._event_loop_policy, _asyncio.run, _time.sleep)
    _asyncio.events._set_running_loop(None)
    _asyncio.set_event_loop_policy(_MasteryLoopPolicy())
    _asyncio.run = _MASTERY_ASYNCIO_RUN
    _time.sleep = _mastery_sleep
    return saved

def _mastery_put_back(saved):
    running, policy, run, sleep = saved
    _asyncio.events._set_running_loop(running)
    _asyncio.set_event_loop_policy(policy)
    _asyncio.run = run
    _time.sleep = sleep

def _mastery_trace(frames):
    # The same line of the same function many times in a row is recursion: one entry with a count.
    trace = []
    for frame in frames:
        name = "" if frame.name == "<module>" else frame.name
        if trace and trace[-1]["line"] == frame.lineno and trace[-1]["name"] == name:
            trace[-1]["count"] = trace[-1].get("count", 1) + 1
        else:
            trace.append({"line": frame.lineno, "name": name})
    if len(trace) > ${TRACE_LIMIT}:
        half = ${TRACE_LIMIT} // 2
        skipped = len(trace) - 2 * half
        trace = trace[:half] + [{"line": None, "name": "", "count": skipped}] + trace[-half:]
    return trace

def _mastery_error(error, filename):
    line = None
    frames = [frame for frame in _tb.extract_tb(error.__traceback__, limit=None) if frame.filename == filename]
    if frames:
        line = frames[-1].lineno
    if isinstance(error, SyntaxError) and error.filename == filename:
        line = error.lineno
        frames = []
    message = str(error)
    if isinstance(error, SyntaxError):
        message = error.msg
    report = {"type": type(error).__name__, "message": message, "line": line}
    trace = _mastery_trace(frames)
    if len(trace) > 1 or (trace and trace[0].get("count", 1) > 1):
        report["trace"] = trace
    return report

def _mastery_run(request_json):
    request = _json.loads(request_json)
    limit = request.get("limit", ${OUTPUT_LIMIT})
    capture = _Capture(limit)
    lines = request.get("stdin") or []
    stdin = _io.StringIO("".join(line + "\n" for line in lines))
    saved = (_sys.stdin, _sys.stdout, _sys.stderr)
    saved_main = _sys.modules.get("__main__")
    saved_loop = _mastery_use_loop()
    outcome = {"ok": True}
    # A real module registered as __main__, as when Python runs a file: pickle, dataclasses and
    # typing look a class up through sys.modules[cls.__module__].
    module = _types.ModuleType("__main__")
    namespace = vars(module)
    namespace["__builtins__"] = _b
    try:
        _mastery_restore()
        _sys.stdin, _sys.stdout, _sys.stderr = stdin, capture, capture
        _sys.modules["__main__"] = module
        try:
            import random as _random
            _random.seed(0)
            if request.get("setup"):
                exec(compile(request["setup"], "<setup>", "exec"), namespace)
            # From here on the program is the learner's: input() is the transcript-aware one.
            _b.input = _mastery_input(capture)
            try:
                exec(compile(request["code"], "<learner>", "exec"), namespace)
            except SystemExit:
                # unittest.main() and sys.exit() end the program; what it defined is still checked.
                pass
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
            try:
                outcome["error"] = _mastery_error(error, "<learner>")
            except BaseException:
                outcome["error"] = {"type": type(error).__name__, "message": "", "line": None}
    finally:
        _mastery_put_back(saved_loop)
        _sys.stdin, _sys.stdout, _sys.stderr = saved
        if saved_main is None:
            _sys.modules.pop("__main__", None)
        else:
            _sys.modules["__main__"] = saved_main
        _mastery_restore()
    outcome["stdout"] = capture.value()
    outcome["output"] = capture.printed()
    if capture.truncated:
        outcome["truncated"] = True
    return _json.dumps(outcome)
`;
