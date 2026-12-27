import { L, m } from "@mastery/i18n/text";

import type { ExamTask } from "../types";

/** Raw template tag: Python code with backslashes stays exactly as written. */
const py = String.raw;

/** Exam for the Python Pro course: new tasks that combine several skills. Points add up to 100. */
export const PRO_EXAM: readonly ExamTask[] = [
    {
        id: "exam-logged-calls",
        title: { en: "Call logger", de: "Aufruf-Protokoll" },
        task: {
            en: "Write the decorator factory `logged(log, label)`. After every call of the decorated function it appends the tuple `(label, function_name, args, result)` to the list `log` (`args` is the tuple of positional arguments). It returns the result unchanged, keeps the function's name with `functools.wraps`, and logs nothing if the function raises.",
            de: "Schreibe die Decorator-Fabrik `logged(log, label)`. Nach jedem Aufruf der dekorierten Funktion hängt sie das Tupel `(label, funktionsname, args, ergebnis)` an die Liste `log` an (`args` ist das Tupel der Positionsargumente). Sie gibt das Ergebnis unverändert zurück, erhält den Funktionsnamen mit `functools.wraps` und protokolliert nichts, wenn die Funktion eine Exception auslöst.",
        },
        starter: m`from functools import wraps


def logged(log, label):
    # ${L("a decorator factory: `logged(log, label)(func) -> wrapper`", "eine Decorator-Fabrik: `logged(log, label)(func) -> wrapper`")}
    pass
`,
        solution: py`from functools import wraps


def logged(log, label):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            result = func(*args, **kwargs)
            log.append((label, func.__name__, args, result))
            return result

        return wrapper

    return decorator
`,
        points: 10,
        tests: [
            {
                setup: "log = []\n\ndef add(a, b=0):\n    return a + b",
                call: "(lambda f: (f(1, 2), f(3, b=4), f.__name__, log))(logged(log, 'T')(add))",
            },
            {
                setup: "log = []\n\ndef add(a, b=0):\n    return a + b",
                call: "(lambda f: (f(5), log))(logged(log, 'x')(add))",
            },
            {
                hidden: true,
                setup:
                    "log = []\n\ndef boom():\n    raise KeyError('x')\n\ndef attempt():\n    f = logged(log, 'E')(boom)\n    try:\n        f()\n    except KeyError:\n        return ('raised', list(log))\n    return ('silent', list(log))",
                call: "attempt()",
            },
            {
                hidden: true,
                setup: "log = []\n\ndef word(text):\n    return text.upper()\n\ndef size(text):\n    return len(text)",
                call: "(lambda a, b: (a('ab'), b('abc'), a('z'), log))(logged(log, 'one')(word), logged(log, 'two')(size))",
            },
            {
                hidden: true,
                setup: 'log = []\n\ndef hello():\n    "Greets."\n    return "hi"',
                call: "(lambda f: (f.__name__, f.__doc__, f(), log))(logged(log, 'L')(hello))",
            },
        ],
    },
    {
        id: "exam-moving-average",
        title: { en: "Moving average", de: "Gleitender Durchschnitt" },
        task: {
            en: "Write the generator `moving_average(values, window)`. It yields the average (a float) of every `window` consecutive values, starting as soon as `window` values have been seen. It must work lazily on endless iterables. `window < 1` raises `ValueError` when iteration starts.",
            de: "Schreibe den Generator `moving_average(values, window)`. Er liefert den Durchschnitt (als Float) von je `window` aufeinanderfolgenden Werten, sobald `window` Werte gesehen wurden. Er muss lazy auf endlosen Iterablen arbeiten. `window < 1` löst `ValueError` aus, wenn die Iteration beginnt.",
        },
        starter: m`from collections import deque


def moving_average(values, window):
    # ${L("keep the last `window` values and `yield` their average", "behalte die letzten `window` Werte und gib mit `yield` ihren Durchschnitt heraus")}
    pass
`,
        solution: py`from collections import deque


def moving_average(values, window):
    if window < 1:
        raise ValueError("window must be at least 1")
    recent = deque(maxlen=window)
    for value in values:
        recent.append(value)
        if len(recent) == window:
            yield sum(recent) / window
`,
        rules: [
            {
                pattern: String.raw`\byield\b`,
                message: { en: "Write a generator with `yield`.", de: "Schreibe einen Generator mit `yield`." },
            },
        ],
        points: 15,
        tests: [
            { call: "list(moving_average([1, 2, 3, 4, 5], 3))" },
            { call: "list(moving_average([10, 20], 1))" },
            { hidden: true, call: "[list(moving_average([1, 2], 3)), list(moving_average([], 2))]" },
            { hidden: true, setup: "from itertools import count", call: "(lambda g: [next(g), next(g), next(g)])(moving_average(count(1), 3))" },
            {
                hidden: true,
                setup:
                    "def attempt(window):\n    try:\n        return list(moving_average([1, 2, 3], window))\n    except ValueError:\n        return 'ValueError'",
                call: "[attempt(0), attempt(-1), attempt(2)]",
            },
            { hidden: true, call: "list(moving_average(iter([4, 8, 6, 2, 10]), 2))" },
        ],
    },
    {
        id: "exam-transaction",
        title: { en: "Transaction with rollback", de: "Transaktion mit Rollback" },
        task: {
            en: "Write the context manager class `Transaction(data)` for a dict. `with Transaction(d) as t:` gives you the same dict (`t is d`). If the block finishes normally the changes stay. If it raises, the dict is restored to its content from before the block (also removed or added keys) and the exception still propagates.",
            de: "Schreibe die Kontextmanager-Klasse `Transaction(data)` für ein Dict. `with Transaction(d) as t:` gibt dir dasselbe Dict (`t is d`). Endet der Block normal, bleiben die Änderungen. Löst er eine Exception aus, wird das Dict auf seinen Inhalt vor dem Block zurückgesetzt (auch entfernte oder hinzugefügte Schlüssel) und die Exception läuft trotzdem weiter.",
        },
        starter: m`class Transaction:
    def __init__(self, data):
        self.data = data

    # ${L("add `__enter__` and `__exit__`", "ergänze `__enter__` und `__exit__`")}
`,
        solution: py`class Transaction:
    def __init__(self, data):
        self.data = data
        self._backup = None

    def __enter__(self):
        self._backup = dict(self.data)
        return self.data

    def __exit__(self, exc_type, exc, tb):
        if exc_type is not None:
            self.data.clear()
            self.data.update(self._backup)
        return False
`,
        rules: [
            {
                pattern: String.raw`def __exit__`,
                message: { en: "Implement `__exit__`.", de: "Implementiere `__exit__`." },
            },
        ],
        points: 15,
        tests: [
            {
                setup:
                    'def deposit(amount):\n    account = {"balance": 100}\n    with Transaction(account) as acc:\n        acc["balance"] += amount\n    return account, acc is account',
                call: "[deposit(50), deposit(-30)]",
            },
            {
                setup:
                    'def failing():\n    account = {"balance": 100, "log": 0}\n    try:\n        with Transaction(account) as acc:\n            acc["balance"] -= 500\n            acc["extra"] = True\n            raise RuntimeError("insufficient")\n    except RuntimeError as error:\n        return account, str(error)\n    return account, "no error"',
                call: "failing()",
            },
            {
                hidden: true,
                setup:
                    'def removed():\n    data = {"a": 1, "b": 2}\n    try:\n        with Transaction(data) as d:\n            del d["a"]\n            d["b"] = 99\n            raise ValueError\n    except ValueError:\n        pass\n    return data',
                call: "removed()",
            },
            {
                hidden: true,
                setup:
                    'def kept():\n    data = {"a": 1}\n    with Transaction(data) as d:\n        del d["a"]\n        d["new"] = 2\n    return data',
                call: "kept()",
            },
            {
                hidden: true,
                setup:
                    'def sequence():\n    data = {"n": 0}\n    for step in (1, 2, 3):\n        try:\n            with Transaction(data) as d:\n                d["n"] += step\n                if step == 2:\n                    raise KeyError(step)\n        except KeyError:\n            pass\n    return data',
                call: "sequence()",
            },
        ],
    },
    {
        id: "exam-shortest-path",
        title: { en: "Shortest path", de: "Kürzester Weg" },
        task: {
            en: "Write `shortest_path(graph, start, goal)`. `graph` is a dict mapping each node to a list of its neighbours (a node may be missing as a key: it has no neighbours). Return the shortest path (fewest edges) as a list of nodes from `start` to `goal`, `[start]` if they are equal, or `None` if there is no path. Cycles must not cause endless loops.",
            de: "Schreibe `shortest_path(graph, start, goal)`. `graph` ist ein Dict, das jeden Knoten auf die Liste seiner Nachbarn abbildet (ein Knoten darf als Schlüssel fehlen: Er hat keine Nachbarn). Gib den kürzesten Weg (wenigste Kanten) als Liste von Knoten von `start` bis `goal` zurück, `[start]` wenn beide gleich sind, oder `None`, wenn es keinen Weg gibt. Zyklen dürfen keine Endlosschleife verursachen.",
        },
        starter: m`from collections import deque


def shortest_path(graph, start, goal):
    # ${L("breadth-first search; remember where each node was reached from", "Breitensuche; merke dir, von wo aus jeder Knoten erreicht wurde")}
    return None
`,
        solution: py`from collections import deque


def shortest_path(graph, start, goal):
    parents = {start: None}
    queue = deque([start])
    while queue:
        node = queue.popleft()
        if node == goal:
            path = []
            while node is not None:
                path.append(node)
                node = parents[node]
            return path[::-1]
        for neighbour in graph.get(node, []):
            if neighbour not in parents:
                parents[neighbour] = node
                queue.append(neighbour)
    return None
`,
        points: 20,
        tests: [
            {
                setup: "graph = {1: [2, 4], 2: [3], 3: [4], 4: [5], 5: []}",
                call: "shortest_path(graph, 1, 5)",
            },
            {
                setup: "graph = {'a': ['b'], 'b': ['c'], 'c': ['d'], 'd': []}",
                call: "[shortest_path(graph, 'a', 'd'), shortest_path(graph, 'd', 'a')]",
            },
            {
                hidden: true,
                setup: "graph = {1: [2], 2: [1, 3], 3: [1]}",
                call: "[shortest_path(graph, 1, 3), shortest_path(graph, 3, 2), shortest_path(graph, 2, 2)]",
            },
            {
                hidden: true,
                setup: "graph = {'a': ['b'], 'c': ['a']}",
                call: "[shortest_path(graph, 'a', 'b'), shortest_path(graph, 'a', 'z'), shortest_path(graph, 'b', 'a'), shortest_path(graph, 'c', 'b')]",
            },
            {
                hidden: true,
                setup:
                    "graph = {'s': ['a', 'b'], 'a': ['c'], 'b': ['d'], 'c': ['e'], 'd': ['e', 'g'], 'e': ['f'], 'f': ['g'], 'g': []}",
                call: "shortest_path(graph, 's', 'g')",
            },
            {
                hidden: true,
                setup: "graph = {i: [i + 1] for i in range(8)}",
                call: "[shortest_path(graph, 0, 8), shortest_path(graph, 3, 6)]",
            },
            {
                hidden: true,
                setup: "graph = {0: [0, 1], 1: [1, 0, 2], 2: []}",
                call: "[shortest_path(graph, 0, 2), shortest_path(graph, 2, 0)]",
            },
        ],
    },
    {
        id: "exam-task-queue",
        title: { en: "Priority task queue", de: "Aufgabenschlange mit Priorität" },
        task: {
            en: "Write the class `TaskQueue` with `add(priority, name)`, `pop()` (returns the name with the smallest priority; with equal priorities the one added first; `IndexError` if empty), `__len__` and the generator method `drain()` that yields names in pop order until the queue is empty. Use the `heapq` module: `heapq.heappush(heap, item)` adds an item to a list kept as a heap, `heapq.heappop(heap)` removes and returns the smallest one (tuples compare element by element). Names can be any objects, even dicts.",
            de: "Schreibe die Klasse `TaskQueue` mit `add(priority, name)`, `pop()` (gibt den Namen mit der kleinsten Priorität zurück; bei gleicher Priorität den zuerst hinzugefügten; `IndexError`, wenn leer), `__len__` und der Generator-Methode `drain()`, die Namen in `pop`-Reihenfolge liefert, bis die Schlange leer ist. Benutze das Modul `heapq`: `heapq.heappush(heap, item)` fügt ein Element in eine als Heap geführte Liste ein, `heapq.heappop(heap)` entfernt und liefert das kleinste (Tupel werden Element für Element verglichen). Namen können beliebige Objekte sein, auch Dicts.",
        },
        starter: m`import heapq


class TaskQueue:
    def __init__(self):
        self._heap = []

    # ${L("add `add`, `pop`, `__len__` and `drain`", "ergänze `add`, `pop`, `__len__` und `drain`")}
`,
        solution: py`import heapq
from itertools import count


class TaskQueue:
    def __init__(self):
        self._heap = []
        self._order = count()

    def add(self, priority, name):
        heapq.heappush(self._heap, (priority, next(self._order), name))

    def pop(self):
        if not self._heap:
            raise IndexError("queue is empty")
        return heapq.heappop(self._heap)[2]

    def __len__(self):
        return len(self._heap)

    def drain(self):
        while self._heap:
            yield self.pop()
`,
        rules: [
            {
                pattern: String.raw`heappush|heappop|heapify`,
                message: { en: "Use the `heapq` module.", de: "Benutze das Modul `heapq`." },
            },
        ],
        points: 20,
        tests: [
            {
                call: "(lambda q: (q.add(2, 'b'), q.add(1, 'a'), q.add(3, 'c'), list(q.drain()), len(q))[3:])(TaskQueue())",
            },
            {
                call: "(lambda q: (q.add(1, 'x'), q.add(1, 'y'), q.add(0, 'z'), q.add(1, 'w'), [q.pop() for _ in range(4)])[4])(TaskQueue())",
            },
            {
                hidden: true,
                setup:
                    "def empty():\n    q = TaskQueue()\n    try:\n        q.pop()\n    except IndexError:\n        return ('IndexError', len(q))\n    return ('no error', len(q))",
                call: "empty()",
            },
            {
                hidden: true,
                call: "(lambda q: (q.add(1, {'t': 1}), q.add(1, {'t': 2}), q.add(1, {'t': 3}), [q.pop() for _ in range(3)])[3])(TaskQueue())",
            },
            {
                hidden: true,
                call: "(lambda q: (q.add(5, 'e'), q.add(3, 'c'), q.pop(), q.add(1, 'a') and None, q.add(4, 'd') and None, len(q), list(q.drain()), len(q))[2:])(TaskQueue())",
            },
            {
                hidden: true,
                call: "(lambda q: (q.add(-1, 'neg'), q.add(0.5, 'half'), q.add(0, 'zero'), list(q.drain())))(TaskQueue())[3]",
            },
            {
                hidden: true,
                call: "(lambda q: (q.add(1, 'a'), type(q.drain()).__name__, len(q)))(TaskQueue())[1:]",
            },
        ],
    },
    {
        id: "exam-evaluate-expression",
        title: { en: "Expression evaluator", de: "Ausdrucks-Auswerter" },
        task: {
            en: "Write `evaluate(expr)` with `match`. A number (`int` or `float`) is its own value. Tuples evaluate recursively: `(\"add\", a, b)`, `(\"sub\", a, b)`, `(\"mul\", a, b)`, `(\"neg\", a)` and `(\"sum\", ...)` with any number of operands (`0` if none). Anything else raises `ValueError(f\"unknown expression: {expr!r}\")`.",
            de: "Schreibe `evaluate(expr)` mit `match`. Eine Zahl (`int` oder `float`) ist ihr eigener Wert. Tupel werden rekursiv ausgewertet: `(\"add\", a, b)`, `(\"sub\", a, b)`, `(\"mul\", a, b)`, `(\"neg\", a)` und `(\"sum\", ...)` mit beliebig vielen Operanden (`0`, wenn keiner). Alles andere löst `ValueError(f\"unknown expression: {expr!r}\")` aus.",
        },
        starter: m`def evaluate(expr):
    # ${L("`match` on the shape of `expr`; recurse into the operands", "vergleiche mit `match` die Form von `expr`; rechne die Operanden rekursiv aus")}
    return expr
`,
        solution: py`def evaluate(expr):
    match expr:
        case int() | float():
            return expr
        case ("add", a, b):
            return evaluate(a) + evaluate(b)
        case ("sub", a, b):
            return evaluate(a) - evaluate(b)
        case ("mul", a, b):
            return evaluate(a) * evaluate(b)
        case ("neg", a):
            return -evaluate(a)
        case ("sum", *items):
            return sum(evaluate(item) for item in items)
        case _:
            raise ValueError(f"unknown expression: {expr!r}")
`,
        rules: [
            {
                pattern: String.raw`^\s*match\b`,
                message: { en: "Use a `match` statement.", de: "Benutze eine `match`-Anweisung." },
            },
        ],
        points: 20,
        tests: [
            { call: "evaluate(('add', 2, ('mul', 3, 4)))" },
            { call: "[evaluate(7), evaluate(2.5)]" },
            { hidden: true, call: "[evaluate(('neg', ('add', 1, 2))), evaluate(('sub', 10, ('neg', 5)))]" },
            { hidden: true, call: "[evaluate(('sum', 1, 2, 3, 4)), evaluate(('sum',)), evaluate(('sum', ('mul', 2, 3), 4))]" },
            {
                hidden: true,
                setup:
                    "def safe(expr):\n    try:\n        return evaluate(expr)\n    except ValueError as error:\n        return str(error)",
                call: "[safe(('pow', 2, 3)), safe('x'), safe(('add', 1)), safe(('neg', ('oops',))), safe(None)]",
            },
            { hidden: true, call: "evaluate(('mul', 2.5, ('sub', 6, 2)))" },
        ],
    },
];
