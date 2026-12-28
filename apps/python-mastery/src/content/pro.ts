import { L, m, same } from "@mastery/i18n/text";

import type { PythonLevel } from "./types";

/** Raw template tag: Python code with backslashes stays exactly as written. */
const py = String.raw;

/*
 * The testing levels grade the learner's tests: they must pass for the code as described and fail for
 * a broken copy of it. The learner's file always runs with the correct code, so calling a test at the
 * bottom of it stays harmless; the check then puts the version under test in its place.
 */
const SHIPPING_COST = py`def shipping_cost(total):
    if total < 0:
        raise ValueError("total must not be negative")
    return 0 if total >= 50 else 5
`;

const shippingTests = (broken?: string) => `${SHIPPING_COST}
_correct = shipping_cost
${broken ? `\n${broken}` : ""}
_version = shipping_cost
shipping_cost = _correct

def _failure():
    globals()["shipping_cost"] = _version
    tests = [(name, test) for name, test in list(globals().items()) if name.startswith("test_") and callable(test)]
    if not tests:
        return "no test_ functions found"
    for name, test in tests:
        try:
            test()
        except Exception as error:
            return f"{name} raised {type(error).__name__}"

def check_correct_code():
    return _failure() or "all tests pass"

def check_broken_code():
    failure = _failure()
    if failure == "no test_ functions found":
        return failure
    return "bug found" if failure else "bug not found"
`;

const CART = py`class Cart:
    def __init__(self):
        self.items = []

    def add(self, name, price, quantity=1):
        if price < 0:
            raise ValueError("price must not be negative")
        if quantity < 1:
            raise ValueError("quantity must be at least 1")
        self.items.append((name, price, quantity))

    def total(self):
        return sum(price * quantity for name, price, quantity in self.items)

    def count(self):
        return sum(quantity for name, price, quantity in self.items)
`;

const cartTests = (broken?: string) => `import unittest

${CART}
_correct = Cart
${broken ? `\n${broken}` : ""}
_version = Cart
Cart = _correct

def _run_tests():
    globals()["Cart"] = _version
    cases = [
        value
        for value in list(globals().values())
        if isinstance(value, type) and issubclass(value, unittest.TestCase) and value is not unittest.TestCase
    ]
    suite = unittest.TestSuite([unittest.defaultTestLoader.loadTestsFromTestCase(case) for case in cases])
    result = unittest.TestResult()
    suite.run(result)
    return result

def check_correct_code():
    result = _run_tests()
    if not result.testsRun:
        return "no tests found"
    for test, report in result.failures + result.errors:
        return f"{test.id().split('.')[-1]} failed: {report.strip().splitlines()[-1]}"
    return "all tests pass"

def check_broken_code():
    result = _run_tests()
    if not result.testsRun:
        return "no tests found"
    return "bug not found" if result.wasSuccessful() else "bug found"
`;

const PRICE_SETUP = `import asyncio

PRICES = {"tea": 3, "cake": 5, "coffee": 4, "juice": 2}

async def fetch_price(item):
    await asyncio.sleep(1)
    return PRICES[item]`;

const DOWNLOAD_SETUP = `import asyncio

async def download(name, seconds):
    await asyncio.sleep(seconds)
    return f"<{name}>"

def timed(files):
    async def measure():
        loop = asyncio.get_running_loop()
        start = loop.time()
        results = await download_all(files)
        return results, loop.time() - start
    return asyncio.run(measure())`;

/**
 * Python Pro: closures, decorators, generators, protocols, dataclasses, pattern matching and more.
 * Level ids are never renamed (saves and accounts key on them); add a level instead.
 */
export const PRO_LEVELS: readonly PythonLevel[] = [
    {
        id: "closures-nonlocal",
        title: { en: "Closures and nonlocal", de: "Closures und nonlocal" },
        lesson: {
            en: `A function defined inside another function can use the outer function's variables, even after the outer function has returned. The inner function "closes over" them: that is a **closure**.

\`\`\`python
def make_greeter(greeting):
    def greet(name):
        return f"{greeting}, {name}!"
    return greet

hello = make_greeter("Hello")
print(hello("Ada"))   # Hello, Ada!
\`\`\`

Reading a captured variable needs nothing special. To **rebind** it from the inner function you must declare it with \`nonlocal\`:

\`\`\`python
def counter():
    n = 0
    def step():
        nonlocal n
        n += 1
        return n
    return step
\`\`\`

Without the \`nonlocal\` line, Python takes \`n\` for a new local variable of \`step\`, and \`n += 1\` fails with an \`UnboundLocalError\`.

Every call of \`counter()\` creates its own separate \`n\`.`,
            de: `Eine Funktion, die in einer anderen Funktion definiert ist, kann deren Variablen benutzen, auch wenn die äußere Funktion längst fertig ist. Die innere Funktion „schließt“ sie ein: Das ist eine **Closure**.

\`\`\`python
def make_greeter(greeting):
    def greet(name):
        return f"{greeting}, {name}!"
    return greet

hello = make_greeter("Hallo")
print(hello("Ada"))   # Hallo, Ada!
\`\`\`

Um eine eingefangene Variable zu lesen, brauchst du nichts Besonderes. Um sie in der inneren Funktion **neu zu binden**, musst du sie mit \`nonlocal\` deklarieren:

\`\`\`python
def counter():
    n = 0
    def step():
        nonlocal n
        n += 1
        return n
    return step
\`\`\`

Ohne die Zeile mit \`nonlocal\` hält Python \`n\` für eine neue lokale Variable von \`step\`, und \`n += 1\` scheitert mit einem \`UnboundLocalError\`.

Jeder Aufruf von \`counter()\` erzeugt sein eigenes \`n\`.`,
        },
        task: {
            en: "Write `make_counter(start=0)`. It returns a function that, each time it is called, increases an internal count by 1 and returns the new count (so the first call returns `start + 1`). Two counters must not influence each other.",
            de: "Schreibe `make_counter(start=0)`. Die Funktion gibt eine Funktion zurück, die bei jedem Aufruf einen internen Zähler um 1 erhöht und den neuen Wert zurückgibt (der erste Aufruf liefert also `start + 1`). Zwei Zähler dürfen sich nicht beeinflussen.",
        },
        starter: m`def make_counter(start=0):
    count = start

    def counter():
        # ${L("increase `count` here (hint: `nonlocal`), then return it", "erhöhe hier `count` (Tipp: `nonlocal`) und gib es dann zurück")}
        return count

    return counter
`,
        solution: py`def make_counter(start=0):
    count = start

    def counter():
        nonlocal count
        count += 1
        return count

    return counter
`,
        tests: [
            { call: "(lambda c: [c(), c(), c()])(make_counter())" },
            { call: "(lambda a, b: [a(), a(), b()])(make_counter(10), make_counter())" },
            { hidden: true, call: "(lambda c: [c() for _ in range(5)])(make_counter(-3))" },
            { hidden: true, call: "make_counter(100)()" },
            { hidden: true, call: "(lambda a, b: [a(), b(), a(), b(), a()])(make_counter(5), make_counter(50))" },
        ],
        hint: {
            en: "Declare `nonlocal count` as the first line inside `counter` so that `count += 1` changes the variable of `make_counter`.",
            de: "Schreibe `nonlocal count` als erste Zeile in `counter`, damit `count += 1` die Variable von `make_counter` ändert.",
        },
    },
    {
        id: "functools-partial-reduce",
        title: { en: "functools: partial and reduce", de: "functools: partial und reduce" },
        lesson: {
            en: `Functions are ordinary values, so the \`functools\` module can build new functions from old ones.

\`partial(func, *args, **kwargs)\` returns a new function with some arguments already filled in:

\`\`\`python
from functools import partial

to_hex = partial(int, base=16)
print(to_hex("ff"))   # 255
\`\`\`

\`reduce(func, items, start)\` folds a sequence into a single value by applying a two-argument function again and again:

\`\`\`python
from functools import reduce

total = reduce(lambda acc, x: acc + x, [1, 2, 3, 4], 0)
print(total)   # 10
\`\`\`

The third argument is the starting value. It is also the result for an empty sequence; without it, \`reduce\` raises a \`TypeError\` on empty input.`,
            de: `Funktionen sind ganz normale Werte, deshalb kann das Modul \`functools\` aus alten Funktionen neue bauen.

\`partial(func, *args, **kwargs)\` liefert eine neue Funktion, bei der einige Argumente schon eingetragen sind:

\`\`\`python
from functools import partial

to_hex = partial(int, base=16)
print(to_hex("ff"))   # 255
\`\`\`

\`reduce(func, items, start)\` faltet eine Folge zu einem einzigen Wert, indem es eine Funktion mit zwei Argumenten immer wieder anwendet:

\`\`\`python
from functools import reduce

total = reduce(lambda acc, x: acc + x, [1, 2, 3, 4], 0)
print(total)   # 10
\`\`\`

Das dritte Argument ist der Startwert. Er ist auch das Ergebnis für eine leere Folge; ohne ihn löst \`reduce\` bei leerer Eingabe einen \`TypeError\` aus.`,
        },
        task: {
            en: "Write `product(numbers)` with `reduce` (the product of all numbers, `1` for an empty list) and create `from_binary` with `partial` so that `from_binary(\"101\")` returns `5`.",
            de: "Schreibe `product(numbers)` mit `reduce` (das Produkt aller Zahlen, `1` bei einer leeren Liste) und erzeuge `from_binary` mit `partial`, sodass `from_binary(\"101\")` den Wert `5` liefert.",
        },
        starter: m`from functools import partial, reduce


def product(numbers):
    # ${L("multiply all numbers with `reduce`", "multipliziere alle Zahlen mit `reduce`")}
    pass


# ${L("build `from_binary` with `partial` (`int` can read other bases)", "baue `from_binary` mit `partial` (`int` kann auch andere Zahlensysteme lesen)")}
from_binary = None
`,
        solution: py`from functools import partial, reduce


def product(numbers):
    return reduce(lambda acc, n: acc * n, numbers, 1)


from_binary = partial(int, base=2)
`,
        rules: [
            {
                pattern: String.raw`\breduce\s*\(`,
                message: { en: "Use `reduce()` to build the product.", de: "Benutze `reduce()`, um das Produkt zu bilden." },
            },
            {
                pattern: String.raw`\bpartial\s*\(`,
                message: { en: "Create `from_binary` with `partial()`.", de: "Erzeuge `from_binary` mit `partial()`." },
            },
        ],
        tests: [
            { call: "product([2, 3, 4])" },
            { call: "from_binary('1010')" },
            { hidden: true, call: "product([])" },
            { hidden: true, call: "product([5])" },
            { hidden: true, call: "product([-2, 3, 7])" },
            { hidden: true, call: "[from_binary('0'), from_binary('11111111')]" },
        ],
        hint: {
            en: "`reduce(lambda acc, n: ..., numbers, 1)`, and `int(text, base=2)` is what `partial` should freeze.",
            de: "`reduce(lambda acc, n: ..., numbers, 1)`, und `int(text, base=2)` ist das, was `partial` festhalten soll.",
        },
    },
    {
        id: "decorator-basics",
        title: { en: "Your first decorator", de: "Dein erster Decorator" },
        lesson: {
            en: `A **decorator** is a function that takes a function and returns a (usually wrapped) function. The \`@\` syntax is shorthand:

\`\`\`python
def shout(func):
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs).upper()
    return wrapper

@shout
def hello(name):
    return "hello " + name

# same as: hello = shout(hello)
print(hello("ada"))   # HELLO ADA
\`\`\`

The wrapper takes \`*args, **kwargs\` so that it works for any signature, and passes them on. It returns the original result, or changes it first, as here. Functions are objects, so the wrapper can even carry data: \`wrapper.calls = 0\` stores an attribute on it, and the wrapper can update it with \`wrapper.calls += 1\`.`,
            de: `Ein **Decorator** ist eine Funktion, die eine Funktion bekommt und eine (meist umhüllte) Funktion zurückgibt. Die \`@\`-Schreibweise ist eine Abkürzung:

\`\`\`python
def shout(func):
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs).upper()
    return wrapper

@shout
def hello(name):
    return "hallo " + name

# dasselbe wie: hello = shout(hello)
print(hello("ada"))   # HALLO ADA
\`\`\`

Der Wrapper nimmt \`*args, **kwargs\` an, damit er zu jeder Signatur passt, und reicht sie weiter. Er gibt das ursprüngliche Ergebnis zurück oder ändert es vorher, wie hier. Funktionen sind Objekte, der Wrapper kann also auch Daten tragen: \`wrapper.calls = 0\` legt ein Attribut an, das der Wrapper mit \`wrapper.calls += 1\` aktualisieren kann.`,
        },
        task: {
            en: "Write a decorator `count_calls(func)`. The wrapper forwards all arguments, returns the original result and counts its calls in the attribute `calls` (starting at 0). Also decorate a function of your own with `@count_calls`.",
            de: "Schreibe einen Decorator `count_calls(func)`. Der Wrapper reicht alle Argumente weiter, gibt das ursprüngliche Ergebnis zurück und zählt seine Aufrufe im Attribut `calls` (Start bei 0). Dekoriere außerdem eine eigene Funktion mit `@count_calls`.",
        },
        starter: m`def count_calls(func):
    # ${L("define `wrapper(*args, **kwargs)`: count, then call `func` and return its result", "definiere `wrapper(*args, **kwargs)`: zählen, dann `func` aufrufen und das Ergebnis zurückgeben")}
    # ${L("remember to start `wrapper.calls` at 0 and to return `wrapper`", "denk daran, `wrapper.calls` bei 0 zu beginnen und `wrapper` zurückzugeben")}
    return func


# ${L("decorate a function of your own with `@count_calls`", "dekoriere eine eigene Funktion mit `@count_calls`")}
`,
        solution: py`def count_calls(func):
    def wrapper(*args, **kwargs):
        wrapper.calls += 1
        return func(*args, **kwargs)

    wrapper.calls = 0
    return wrapper


@count_calls
def hello(name):
    return f"Hello, {name}!"
`,
        rules: [
            {
                pattern: String.raw`^\s*@count_calls`,
                message: {
                    en: "Apply your decorator to a function with `@count_calls`.",
                    de: "Wende deinen Decorator mit `@count_calls` auf eine Funktion an.",
                },
            },
        ],
        tests: [
            {
                setup: "def add(a, b=1):\n    return a + b",
                call: "(lambda f: (f(1), f(2, b=5), f.calls))(count_calls(add))",
            },
            { setup: "def add(a, b=1):\n    return a + b", call: "count_calls(add).calls" },
            {
                hidden: true,
                setup: "def add(a, b=1):\n    return a + b",
                call: "(lambda f, g: (f(1), f(1), g(1), f.calls, g.calls))(count_calls(add), count_calls(add))",
            },
            {
                hidden: true,
                setup: "def nothing():\n    pass\n\ndef join(*parts, sep='-'):\n    return sep.join(parts)",
                call: "(lambda f, g: (f(), g('a', 'b', sep='+'), f.calls, g.calls))(count_calls(nothing), count_calls(join))",
            },
        ],
        hint: {
            en: "Inside `wrapper`, run `wrapper.calls += 1` before `return func(*args, **kwargs)`; set `wrapper.calls = 0` after defining it.",
            de: "Führe in `wrapper` `wrapper.calls += 1` aus, bevor du `return func(*args, **kwargs)` schreibst; setze `wrapper.calls = 0` nach der Definition.",
        },
    },
    {
        id: "decorator-factory-wraps",
        title: { en: "Decorators with arguments", de: "Decorators mit Argumenten" },
        lesson: {
            en: `To give a decorator its own settings you add one more layer: a function that takes the settings and **returns** the real decorator.

\`\`\`python
from functools import wraps

def tag(name):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            return f"<{name}>{func(*args, **kwargs)}</{name}>"
        return wrapper
    return decorator

@tag("b")
def word(text):
    return text
\`\`\`

\`@tag("b")\` first calls \`tag("b")\`, then applies the result to \`word\`.

A plain wrapper hides the original function's \`__name__\` and docstring. \`@wraps(func)\` copies them onto the wrapper, which keeps tracebacks and \`help()\` honest. Use it in every decorator you write.`,
            de: `Damit ein Decorator eigene Einstellungen bekommt, brauchst du eine Ebene mehr: eine Funktion, die die Einstellungen nimmt und den eigentlichen Decorator **zurückgibt**.

\`\`\`python
from functools import wraps

def tag(name):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            return f"<{name}>{func(*args, **kwargs)}</{name}>"
        return wrapper
    return decorator

@tag("b")
def word(text):
    return text
\`\`\`

\`@tag("b")\` ruft zuerst \`tag("b")\` auf und wendet das Ergebnis dann auf \`word\` an.

Ein einfacher Wrapper versteckt \`__name__\` und Docstring der Originalfunktion. \`@wraps(func)\` kopiert sie auf den Wrapper, damit Tracebacks und \`help()\` stimmen. Benutze es in jedem Decorator, den du schreibst.`,
        },
        task: {
            en: "Write `repeat(times)`: a decorator factory. The decorated function runs `times` times per call (same arguments each time) and the wrapper returns the result of the last run (`None` if `times` is 0). Keep the original `__name__` and docstring with `functools.wraps`.",
            de: "Schreibe `repeat(times)`: eine Decorator-Fabrik. Die dekorierte Funktion läuft bei jedem Aufruf `times`-mal (mit denselben Argumenten) und der Wrapper gibt das Ergebnis des letzten Laufs zurück (`None`, wenn `times` 0 ist). Erhalte `__name__` und Docstring mit `functools.wraps`.",
        },
        starter: m`from functools import wraps


def repeat(times):
    # ${L("return a decorator, which returns a wrapper", "gib einen Decorator zurück, der einen Wrapper zurückgibt")}
    pass
`,
        solution: py`from functools import wraps


def repeat(times):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            result = None
            for _ in range(times):
                result = func(*args, **kwargs)
            return result

        return wrapper

    return decorator
`,
        rules: [
            {
                pattern: String.raw`@\s*(functools\.)?wraps\s*\(`,
                message: { en: "Use `@wraps(func)` on the wrapper.", de: "Benutze `@wraps(func)` für den Wrapper." },
            },
        ],
        tests: [
            {
                setup: 'log = []\n\ndef shout(word):\n    "Say it."\n    log.append(word)\n    return word.upper()',
                call: "(lambda f: (f('hi'), f.__name__, f.__doc__, log))(repeat(3)(shout))",
            },
            {
                setup: "def add(a, b=0):\n    return a + b",
                call: "repeat(2)(add)(3, b=4)",
            },
            {
                hidden: true,
                setup: 'log = []\n\ndef shout(word):\n    "Say it."\n    log.append(word)\n    return word.upper()',
                call: "(lambda f: (f('x'), log))(repeat(0)(shout))",
            },
            {
                hidden: true,
                setup: 'log = []\n\ndef shout(word):\n    "Say it."\n    log.append(word)\n    return word.upper()',
                call: "(lambda f: (f('a'), f('b'), log))(repeat(1)(shout))",
            },
            {
                hidden: true,
                setup: "n = []\n\ndef step():\n    n.append(1)\n    return len(n)",
                call: "(lambda f: (f(), f(), f.__name__))(repeat(2)(step))",
            },
        ],
        hint: {
            en: "Three nested functions: `repeat(times)` returns `decorator(func)`, which returns `wrapper(*args, **kwargs)`. Put `@wraps(func)` above `wrapper`.",
            de: "Drei verschachtelte Funktionen: `repeat(times)` gibt `decorator(func)` zurück, das `wrapper(*args, **kwargs)` zurückgibt. Setze `@wraps(func)` über `wrapper`.",
        },
    },
    {
        id: "generator-yield",
        title: { en: "Generators with yield", de: "Generatoren mit yield" },
        lesson: {
            en: `A function containing \`yield\` becomes a **generator function**. Calling it runs nothing yet; it returns a generator, and the body runs piece by piece as you ask for values:

\`\`\`python
def countdown(n):
    while n > 0:
        yield n
        n -= 1

gen = countdown(3)
print(next(gen))     # 3
print(list(gen))     # [2, 1]
\`\`\`

At each \`yield\` the function pauses and keeps all its local variables until the next value is requested. When the function ends, the generator is exhausted.

Because values are produced one at a time, a generator needs almost no memory and can even describe an endless sequence. \`for\`, \`list()\`, \`sum()\` and friends all accept generators.`,
            de: `Eine Funktion mit \`yield\` wird zu einer **Generatorfunktion**. Der Aufruf führt noch nichts aus, sondern liefert einen Generator; der Rumpf läuft Stück für Stück, wenn du Werte anforderst:

\`\`\`python
def countdown(n):
    while n > 0:
        yield n
        n -= 1

gen = countdown(3)
print(next(gen))     # 3
print(list(gen))     # [2, 1]
\`\`\`

An jedem \`yield\` hält die Funktion an und behält alle lokalen Variablen, bis der nächste Wert verlangt wird. Endet die Funktion, ist der Generator erschöpft.

Da die Werte einzeln entstehen, braucht ein Generator fast keinen Speicher und kann sogar eine endlose Folge beschreiben. \`for\`, \`list()\`, \`sum()\` und Co. akzeptieren alle Generatoren.`,
        },
        task: {
            en: "Write the generator function `squares(limit)`. It yields the squares 1, 4, 9, ... one by one and stops before the first square greater than `limit`. It must not build a list.",
            de: "Schreibe die Generatorfunktion `squares(limit)`. Sie liefert die Quadrate 1, 4, 9, ... nacheinander und hört vor dem ersten Quadrat auf, das größer als `limit` ist. Sie darf keine Liste aufbauen.",
        },
        starter: m`def squares(limit):
    # ${L("`yield` 1, 4, 9, ... while the square is not above `limit`", "gib mit `yield` 1, 4, 9, ... heraus, solange das Quadrat nicht über `limit` liegt")}
    pass
`,
        solution: py`def squares(limit):
    n = 1
    while n * n <= limit:
        yield n * n
        n += 1
`,
        rules: [
            {
                pattern: String.raw`\byield\b`,
                message: { en: "Use `yield` to produce the values.", de: "Erzeuge die Werte mit `yield`." },
            },
        ],
        tests: [
            { call: "list(squares(30))" },
            { call: "list(squares(1))" },
            { hidden: true, call: "list(squares(0))" },
            { hidden: true, call: "[list(squares(16)), list(squares(25)), list(squares(26))]" },
            { hidden: true, call: "(lambda g: (next(g), next(g), next(g)))(squares(10**9))" },
            { hidden: true, call: "type(squares(5)).__name__" },
        ],
        hint: {
            en: "Keep a counter `n`, `yield n * n` inside a loop and stop when `n * n > limit`.",
            de: "Führe einen Zähler `n`, schreibe `yield n * n` in eine Schleife und höre auf, wenn `n * n > limit`.",
        },
    },
    {
        id: "generator-pipeline-islice",
        title: { en: "Generator pipelines", de: "Generator-Pipelines" },
        lesson: {
            en: `Generators can be chained: each stage pulls items from the previous one, and nothing is computed until the end of the chain asks for a value. That makes pipelines cheap, and they work on endless sources too. A comprehension in round brackets, \`(n * 2 for n in items)\`, is a **generator expression**: such a stage in one line.

The \`itertools\` module has the building blocks. \`islice(iterable, n)\` takes the next \`n\` items without needing a list:

\`\`\`python
from itertools import count, islice

evens = (n for n in count() if n % 2 == 0)
print(list(islice(evens, 3)))   # [0, 2, 4]
\`\`\`

An iterator remembers where it is, so calling \`islice\` on it again continues with the following items:

\`\`\`python
it = iter("abcdef")
print(list(islice(it, 2)))   # ['a', 'b']
print(list(islice(it, 2)))   # ['c', 'd']
\`\`\`

Never slice with \`[:n]\` when the source might be a generator: it has no length and cannot be indexed.`,
            de: `Generatoren lassen sich verketten: Jede Stufe holt Elemente aus der vorherigen, und gerechnet wird erst, wenn das Ende der Kette einen Wert verlangt. Das macht Pipelines billig, und sie funktionieren auch mit endlosen Quellen. Eine Comprehension in runden Klammern, \`(n * 2 for n in items)\`, ist ein **Generatorausdruck**: so eine Stufe in einer Zeile.

Das Modul \`itertools\` liefert die Bausteine. \`islice(iterable, n)\` nimmt die nächsten \`n\` Elemente, ohne dass eine Liste nötig ist:

\`\`\`python
from itertools import count, islice

evens = (n for n in count() if n % 2 == 0)
print(list(islice(evens, 3)))   # [0, 2, 4]
\`\`\`

Ein Iterator merkt sich seine Position, ein erneutes \`islice\` macht also mit den folgenden Elementen weiter:

\`\`\`python
it = iter("abcdef")
print(list(islice(it, 2)))   # ['a', 'b']
print(list(islice(it, 2)))   # ['c', 'd']
\`\`\`

Schneide nie mit \`[:n]\`, wenn die Quelle ein Generator sein könnte: Er hat keine Länge und lässt sich nicht indizieren.`,
        },
        task: {
            en: "Write the generator `batches(iterable, size)`. It yields lists of `size` consecutive items; the last list may be shorter. Take the items with `islice`, so that it works lazily, also on endless iterables.",
            de: "Schreibe den Generator `batches(iterable, size)`. Er liefert Listen mit je `size` aufeinanderfolgenden Elementen; die letzte Liste darf kürzer sein. Nimm die Elemente mit `islice`, damit er lazy arbeitet, auch bei endlosen Iterablen.",
        },
        starter: m`from itertools import islice


def batches(iterable, size):
    # ${L("`yield` lists of up to `size` items, taken lazily with `islice`", "gib mit `yield` Listen mit bis zu `size` Elementen heraus, faul mit `islice` geholt")}
    pass
`,
        solution: py`from itertools import islice


def batches(iterable, size):
    it = iter(iterable)
    while batch := list(islice(it, size)):
        yield batch
`,
        rules: [
            {
                pattern: String.raw`\byield\b`,
                message: { en: "Write a generator with `yield`.", de: "Schreibe einen Generator mit `yield`." },
            },
            {
                pattern: String.raw`\bislice\s*\(`,
                message: { en: "Use `islice` to take the items.", de: "Nimm die Elemente mit `islice`." },
            },
        ],
        tests: [
            { call: "list(batches(range(7), 3))" },
            { call: "list(batches('abcd', 2))" },
            { hidden: true, call: "list(batches([], 3))" },
            { hidden: true, call: "list(batches(iter([1, 2, 3]), 5))" },
            { hidden: true, call: "list(batches('xyz', 1))" },
            { hidden: true, setup: "from itertools import count", call: "(lambda g: [next(g), next(g)])(batches(count(), 2))" },
        ],
        hint: {
            en: "Make an iterator with `iter()` first, then loop: take `list(islice(it, size))` and stop when it is empty.",
            de: "Erzeuge zuerst mit `iter()` einen Iterator, dann Schleife: nimm `list(islice(it, size))` und höre auf, wenn die Liste leer ist.",
        },
    },
    {
        id: "iterator-protocol",
        title: { en: "The iterator protocol", de: "Das Iterator-Protokoll" },
        lesson: {
            en: `A \`for\` loop calls \`iter(obj)\` to get an **iterator**, then calls \`next()\` on it again and again until it raises \`StopIteration\`. Your own class takes part by implementing two methods:

- \`__iter__\` returns the iterator (for an iterator that is \`self\`)
- \`__next__\` returns the next value or raises \`StopIteration\`

\`\`\`python
class Upto:
    def __init__(self, stop):
        self.n = 0
        self.stop = stop

    def __iter__(self):
        return self

    def __next__(self):
        if self.n >= self.stop:
            raise StopIteration
        self.n += 1
        return self.n

print(list(Upto(3)))   # [1, 2, 3]
\`\`\`

An iterator is used up after one pass: a second \`list(it)\` gives \`[]\`. Generators are the short way to write such classes, but this is what they do underneath.`,
            de: `Eine \`for\`-Schleife ruft \`iter(obj)\` auf, um einen **Iterator** zu bekommen, und ruft darauf immer wieder \`next()\` auf, bis \`StopIteration\` ausgelöst wird. Deine eigene Klasse macht mit, indem sie zwei Methoden anbietet:

- \`__iter__\` gibt den Iterator zurück (bei einem Iterator ist das \`self\`)
- \`__next__\` gibt den nächsten Wert zurück oder löst \`StopIteration\` aus

\`\`\`python
class Upto:
    def __init__(self, stop):
        self.n = 0
        self.stop = stop

    def __iter__(self):
        return self

    def __next__(self):
        if self.n >= self.stop:
            raise StopIteration
        self.n += 1
        return self.n

print(list(Upto(3)))   # [1, 2, 3]
\`\`\`

Ein Iterator ist nach einem Durchlauf verbraucht: Ein zweites \`list(it)\` liefert \`[]\`. Generatoren sind die Kurzform für solche Klassen, aber genau das passiert darunter.`,
        },
        task: {
            en: "Write the class `Countdown(start)`, an iterator that produces `start, start - 1, ..., 1` and then stops (nothing at all if `start` is 0 or less). Implement `__iter__` and `__next__` yourself; do not use `yield`.",
            de: "Schreibe die Klasse `Countdown(start)`, einen Iterator, der `start, start - 1, ..., 1` liefert und dann endet (gar nichts, wenn `start` 0 oder kleiner ist). Implementiere `__iter__` und `__next__` selbst; benutze kein `yield`.",
        },
        starter: m`class Countdown:
    def __init__(self, start):
        self.current = start

    # ${L("add `__iter__` (return `self`) and `__next__` (raise `StopIteration` at the end)", "ergänze `__iter__` (gibt `self` zurück) und `__next__` (löst am Ende `StopIteration` aus)")}
`,
        solution: py`class Countdown:
    def __init__(self, start):
        self.current = start

    def __iter__(self):
        return self

    def __next__(self):
        if self.current <= 0:
            raise StopIteration
        value = self.current
        self.current -= 1
        return value
`,
        rules: [
            {
                pattern: String.raw`def __next__`,
                message: { en: "Implement `__next__`.", de: "Implementiere `__next__`." },
            },
            {
                pattern: String.raw`\byield\b`,
                mode: "forbid",
                message: {
                    en: "Write the iterator by hand, without `yield`.",
                    de: "Schreibe den Iterator von Hand, ohne `yield`.",
                },
            },
        ],
        tests: [
            { call: "list(Countdown(3))" },
            { call: "(lambda c: (list(c), list(c)))(Countdown(3))" },
            { hidden: true, call: "[list(Countdown(0)), list(Countdown(-2)), list(Countdown(1))]" },
            { hidden: true, call: "(lambda c: (next(c), next(c), iter(c) is c))(Countdown(5))" },
            { hidden: true, call: "(lambda c: [next(c, 'done'), next(c, 'done'), next(c, 'done')])(Countdown(2))" },
        ],
        hint: {
            en: "Store the current number in `self.current`. In `__next__`: if it is below 1 `raise StopIteration`, else remember it, subtract 1 and return the old value.",
            de: "Speichere die aktuelle Zahl in `self.current`. In `__next__`: Ist sie kleiner als 1, `raise StopIteration`, sonst merke sie dir, ziehe 1 ab und gib den alten Wert zurück.",
        },
    },
    {
        id: "context-manager-class",
        title: { en: "Context managers (with)", de: "Kontextmanager (with)" },
        lesson: {
            en: `The \`with\` statement guarantees that set-up and clean-up code runs, even if the block fails. An object works in \`with\` when it has two methods:

- \`__enter__(self)\` runs at the start; its return value is bound by \`as\`
- \`__exit__(self, exc_type, exc, tb)\` runs at the end, always

\`\`\`python
class Quiet:
    def __enter__(self):
        print("start")
        return self

    def __exit__(self, exc_type, exc, tb):
        print("stop")
        return False

with Quiet():
    print("working")
\`\`\`

If the block raised, \`exc_type\` is the exception class (otherwise \`None\`), and \`exc_type.__name__\` is its name. \`__exit__\` returning a true value **swallows** the exception; returning \`False\` or \`None\` lets it continue upwards. Be careful: hiding errors silently is rarely what you want.`,
            de: `Die \`with\`-Anweisung garantiert, dass Vorbereitung und Aufräumen laufen, auch wenn der Block scheitert. Ein Objekt funktioniert in \`with\`, wenn es zwei Methoden hat:

- \`__enter__(self)\` läuft am Anfang; der Rückgabewert wird an \`as\` gebunden
- \`__exit__(self, exc_type, exc, tb)\` läuft am Ende, immer

\`\`\`python
class Quiet:
    def __enter__(self):
        print("start")
        return self

    def __exit__(self, exc_type, exc, tb):
        print("stop")
        return False

with Quiet():
    print("working")
\`\`\`

Hat der Block eine Exception ausgelöst, ist \`exc_type\` die Exception-Klasse (sonst \`None\`), und \`exc_type.__name__\` ist ihr Name. Gibt \`__exit__\` einen wahren Wert zurück, wird die Exception **verschluckt**; bei \`False\` oder \`None\` läuft sie nach oben weiter. Vorsicht: Fehler stillschweigend zu verstecken ist selten, was du willst.`,
        },
        task: {
            en: "Write the class `Section(name, log)`, a context manager. `__enter__` appends `\"enter NAME\"` to the list `log` and returns the object (it has a `name` attribute). `__exit__` appends `\"error TYPE\"` if the block raised an exception, then always `\"exit NAME\"`. `NAME` stands for the section's name and `TYPE` for the exception's class name. Exceptions must not be swallowed.",
            de: "Schreibe die Klasse `Section(name, log)`, einen Kontextmanager. `__enter__` hängt `\"enter NAME\"` an die Liste `log` an und gibt das Objekt zurück (es hat ein Attribut `name`). `__exit__` hängt `\"error TYP\"` an, falls der Block eine Exception ausgelöst hat, und danach immer `\"exit NAME\"`. `NAME` steht für den Namen der Section und `TYP` für den Klassennamen der Exception. Exceptions dürfen nicht verschluckt werden.",
        },
        starter: m`class Section:
    def __init__(self, name, log):
        self.name = name
        self.log = log

    # ${L("add `__enter__` and `__exit__`", "ergänze `__enter__` und `__exit__`")}
`,
        solution: py`class Section:
    def __init__(self, name, log):
        self.name = name
        self.log = log

    def __enter__(self):
        self.log.append(f"enter {self.name}")
        return self

    def __exit__(self, exc_type, exc, tb):
        if exc_type is not None:
            self.log.append(f"error {exc_type.__name__}")
        self.log.append(f"exit {self.name}")
        return False
`,
        rules: [
            {
                pattern: String.raw`def __enter__`,
                message: { en: "Implement `__enter__`.", de: "Implementiere `__enter__`." },
            },
            {
                pattern: String.raw`def __exit__`,
                message: { en: "Implement `__exit__`.", de: "Implementiere `__exit__`." },
            },
        ],
        tests: [
            {
                setup: 'log = []\n\ndef scenario():\n    with Section("a", log):\n        log.append("body")\n    return list(log)',
                call: "scenario()",
            },
            {
                setup:
                    'log = []\n\ndef scenario():\n    try:\n        with Section("b", log):\n            log.append("body")\n            raise ValueError("boom")\n    except ValueError:\n        log.append("caught")\n    return list(log)',
                call: "scenario()",
            },
            {
                hidden: true,
                setup:
                    'log = []\n\ndef scenario():\n    with Section("outer", log):\n        with Section("inner", log) as s:\n            log.append(s.name)\n    return list(log)',
                call: "scenario()",
            },
            {
                hidden: true,
                setup:
                    'log = []\n\ndef scenario():\n    try:\n        with Section("k", log):\n            {}["missing"]\n    except KeyError:\n        log.append("caught")\n    return list(log)',
                call: "scenario()",
            },
            {
                hidden: true,
                setup: 'log = []\n\ndef scenario():\n    with Section("x", log) as s:\n        pass\n    return (type(s).__name__, s.name, log)',
                call: "scenario()",
            },
        ],
        hint: {
            en: "In `__exit__`, `exc_type` is `None` when everything went fine. `return False` at the end lets exceptions through.",
            de: "In `__exit__` ist `exc_type` gleich `None`, wenn alles gut ging. Mit `return False` am Ende laufen Exceptions weiter.",
        },
    },
    {
        id: "contextlib-contextmanager",
        title: same("contextlib.contextmanager"),
        lesson: {
            en: `Writing a class for every context manager is a lot of ceremony. \`contextlib.contextmanager\` turns a **generator function with a single \`yield\`** into one:

\`\`\`python
from contextlib import contextmanager

@contextmanager
def announce(text):
    print("begin", text)
    try:
        yield text.upper()
    finally:
        print("end", text)

with announce("job") as value:
    print(value)   # JOB
\`\`\`

- Everything before \`yield\` is the \`__enter__\` part; the yielded value is what \`as\` receives.
- Everything after it is the \`__exit__\` part.
- An exception inside the \`with\` block is re-raised **at the yield**. Wrap it in \`try/finally\` so the clean-up runs even then.

Without \`try/finally\`, an error in the block would skip your clean-up code.`,
            de: `Für jeden Kontextmanager eine Klasse zu schreiben ist viel Aufwand. \`contextlib.contextmanager\` macht aus einer **Generatorfunktion mit genau einem \`yield\`** einen solchen Manager:

\`\`\`python
from contextlib import contextmanager

@contextmanager
def announce(text):
    print("begin", text)
    try:
        yield text.upper()
    finally:
        print("end", text)

with announce("job") as value:
    print(value)   # JOB
\`\`\`

- Alles vor \`yield\` ist der \`__enter__\`-Teil; der gelieferte Wert landet bei \`as\`.
- Alles danach ist der \`__exit__\`-Teil.
- Eine Exception im \`with\`-Block wird **am yield** erneut ausgelöst. Setze es in \`try/finally\`, damit das Aufräumen auch dann läuft.

Ohne \`try/finally\` würde ein Fehler im Block dein Aufräumen überspringen.`,
        },
        task: {
            en: "Write the context manager `temporarily(mapping, key, value)` with `@contextmanager`. Inside the block `mapping[key]` is `value`. Afterwards, even after an exception, the old value is back, or the key is removed again if it did not exist before.",
            de: "Schreibe den Kontextmanager `temporarily(mapping, key, value)` mit `@contextmanager`. Im Block ist `mapping[key]` gleich `value`. Danach, auch nach einer Exception, ist der alte Wert wieder da, oder der Schlüssel ist wieder entfernt, falls er vorher nicht existierte.",
        },
        starter: m`from contextlib import contextmanager


@contextmanager
def temporarily(mapping, key, value):
    # ${L("remember the old state, set the value, `yield`, then restore (`try/finally`)", "merke dir den alten Zustand, setze den Wert, `yield`, dann stelle ihn wieder her (`try/finally`)")}
    yield
`,
        solution: py`from contextlib import contextmanager

_MISSING = object()


@contextmanager
def temporarily(mapping, key, value):
    old = mapping.get(key, _MISSING)
    mapping[key] = value
    try:
        yield
    finally:
        if old is _MISSING:
            del mapping[key]
        else:
            mapping[key] = old
`,
        rules: [
            {
                pattern: String.raw`@\s*(contextlib\.)?contextmanager\b`,
                message: { en: "Decorate the function with `@contextmanager`.", de: "Dekoriere die Funktion mit `@contextmanager`." },
            },
        ],
        tests: [
            {
                setup:
                    'settings = {"mode": "plain"}\n\ndef scenario():\n    with temporarily(settings, "mode", "debug"):\n        seen = settings["mode"]\n    return seen, dict(settings)',
                call: "scenario()",
            },
            {
                setup:
                    'settings = {"mode": "plain"}\n\ndef scenario():\n    with temporarily(settings, "level", 3):\n        seen = dict(settings)\n    return seen, dict(settings)',
                call: "scenario()",
            },
            {
                hidden: true,
                setup:
                    'settings = {"mode": "plain"}\n\ndef scenario():\n    try:\n        with temporarily(settings, "mode", "x"):\n            raise RuntimeError\n    except RuntimeError:\n        pass\n    try:\n        with temporarily(settings, "new", 1):\n            raise RuntimeError\n    except RuntimeError:\n        pass\n    return dict(settings)',
                call: "scenario()",
            },
            {
                hidden: true,
                setup:
                    'settings = {"a": 1}\n\ndef scenario():\n    seen = []\n    with temporarily(settings, "a", 2):\n        seen.append(settings["a"])\n        with temporarily(settings, "a", 3):\n            seen.append(settings["a"])\n        seen.append(settings["a"])\n    seen.append(settings["a"])\n    return seen',
                call: "scenario()",
            },
            {
                hidden: true,
                setup:
                    'settings = {"a": None}\n\ndef scenario():\n    with temporarily(settings, "a", 5):\n        pass\n    return settings',
                call: "scenario()",
            },
        ],
        hint: {
            en: "Use a unique `object()` as marker for \"key was missing\", because `None` can be a legitimate stored value.",
            de: "Nimm ein eigenes `object()` als Marker für „Schlüssel fehlte“, denn `None` kann ein gültiger gespeicherter Wert sein.",
        },
    },
    {
        id: "protocol-structural",
        title: { en: "Type hints and Protocol", de: "Typannotationen und Protocol" },
        lesson: {
            en: `Type hints document what a function expects and returns. Python does not enforce them while running; tools like editors and \`mypy\` use them.

\`\`\`python
def total(prices: list[float], tax: float = 0.0) -> float:
    return sum(prices) * (1 + tax)
\`\`\`

Python is built on **duck typing**: if an object has the right method, it works. A \`Protocol\` writes that rule down. A class does not inherit from it; it simply has to *have* the listed methods:

\`\`\`python
import io
from typing import Protocol, runtime_checkable

@runtime_checkable
class Closeable(Protocol):
    def close(self) -> None: ...

print(isinstance(io.StringIO(), Closeable))   # True
\`\`\`

The \`...\` is an empty body, like \`pass\`. With \`@runtime_checkable\`, \`isinstance\` checks whether the methods exist (only their names, not their signatures). Without it, \`isinstance\` raises a \`TypeError\`.`,
            de: `Typannotationen dokumentieren, was eine Funktion erwartet und zurückgibt. Python erzwingt sie zur Laufzeit nicht; Editoren und Werkzeuge wie \`mypy\` nutzen sie.

\`\`\`python
def total(prices: list[float], tax: float = 0.0) -> float:
    return sum(prices) * (1 + tax)
\`\`\`

Python beruht auf **Duck Typing**: Hat ein Objekt die passende Methode, funktioniert es. Ein \`Protocol\` schreibt diese Regel auf. Eine Klasse erbt nicht davon; sie muss die genannten Methoden einfach *haben*:

\`\`\`python
import io
from typing import Protocol, runtime_checkable

@runtime_checkable
class Closeable(Protocol):
    def close(self) -> None: ...

print(isinstance(io.StringIO(), Closeable))   # True
\`\`\`

Die \`...\` sind ein leerer Rumpf, wie \`pass\`. Mit \`@runtime_checkable\` prüft \`isinstance\`, ob die Methoden existieren (nur die Namen, nicht die Signaturen). Ohne den Decorator löst \`isinstance\` einen \`TypeError\` aus.`,
        },
        task: {
            en: "Define a runtime-checkable `Protocol` named `Speaker` with a method `speak(self) -> str`. Then write `voices(items)` that returns a list with the `speak()` results of those items that are speakers, in order, and skips all others.",
            de: "Definiere ein laufzeitprüfbares `Protocol` namens `Speaker` mit der Methode `speak(self) -> str`. Schreibe dann `voices(items)`: Die Funktion gibt eine Liste mit den `speak()`-Ergebnissen aller Elemente zurück, die Speaker sind, in ihrer ursprünglichen Reihenfolge, und überspringt alle anderen.",
        },
        starter: m`from typing import Protocol, runtime_checkable


class Speaker:
    # ${L("make this a runtime-checkable `Protocol` with `speak(self) -> str`", "mach daraus ein zur Laufzeit prüfbares `Protocol` mit `speak(self) -> str`")}
    pass


def voices(items: list) -> list[str]:
    # ${L("collect `item.speak()` for every item that is a `Speaker`", "sammle `item.speak()` für jedes Element, das ein `Speaker` ist")}
    return []
`,
        solution: py`from typing import Protocol, runtime_checkable


@runtime_checkable
class Speaker(Protocol):
    def speak(self) -> str: ...


def voices(items: list) -> list[str]:
    return [item.speak() for item in items if isinstance(item, Speaker)]
`,
        rules: [
            {
                pattern: String.raw`class\s+Speaker\s*\(\s*(typing\.)?Protocol\s*\)`,
                message: { en: "`Speaker` must be a `Protocol`.", de: "`Speaker` muss ein `Protocol` sein." },
            },
            {
                pattern: String.raw`@\s*(typing\.)?runtime_checkable\b`,
                message: { en: "Add `@runtime_checkable`.", de: "Füge `@runtime_checkable` hinzu." },
            },
            {
                pattern: String.raw`->`,
                message: { en: "Use a return type hint (`->`).", de: "Benutze eine Rückgabe-Annotation (`->`)." },
            },
        ],
        tests: [
            {
                setup: 'class Dog:\n    def speak(self):\n        return "Woof"\n\nclass Robot:\n    def speak(self):\n        return "Beep"\n\nclass Rock:\n    pass',
                call: "voices([Dog(), Rock(), Robot()])",
            },
            {
                setup: 'class Dog:\n    def speak(self):\n        return "Woof"\n\nclass Rock:\n    pass',
                call: "[isinstance(Dog(), Speaker), isinstance(Rock(), Speaker)]",
            },
            { hidden: true, setup: "class Rock:\n    pass", call: "[voices([]), voices([Rock(), 5, 'text', None])]" },
            {
                hidden: true,
                setup: 'class Cat:\n    def speak(self):\n        return "Meow"\n\nclass Quiet:\n    def whisper(self):\n        return "psst"',
                call: "[isinstance(Cat(), Speaker), isinstance(Quiet(), Speaker), isinstance(7, Speaker)]",
            },
            {
                hidden: true,
                setup: 'class Cat:\n    def speak(self):\n        return "Meow"\n\nclass Echo:\n    def speak(self):\n        return "echo"',
                call: "voices([Echo(), 1, Cat(), Echo()])",
            },
        ],
        hint: {
            en: "`class Speaker(Protocol):` with `def speak(self) -> str: ...` as its body, with `@runtime_checkable` above it. Then filter with `isinstance(item, Speaker)`.",
            de: "`class Speaker(Protocol):` mit `def speak(self) -> str: ...` als Rumpf und `@runtime_checkable` darüber. Filtere dann mit `isinstance(item, Speaker)`.",
        },
    },
    {
        id: "dataclass-basics",
        title: { en: "Dataclasses", de: "Dataclasses" },
        lesson: {
            en: `Many classes only hold data and need the same boilerplate: \`__init__\`, \`__repr__\`, \`__eq__\`. The \`@dataclass\` decorator writes it for you from the **annotated fields**:

\`\`\`python
from dataclasses import dataclass, field

@dataclass
class User:
    name: str
    age: int = 18
    roles: list[str] = field(default_factory=list)

u = User("Ada")
print(u)            # User(name='Ada', age=18, roles=[])
print(u == User("Ada"))   # True
\`\`\`

An annotation like \`age: int\` is the field's name, a colon and its type. Fields with a default must come after those without one.

Never write \`roles: list = []\`: one list would be shared by every instance, so Python refuses it. \`field(default_factory=list)\` calls \`list()\` freshly for each new object.

Dataclasses are still normal classes: you can add methods like any other.`,
            de: `Viele Klassen halten nur Daten und brauchen immer denselben Rahmen: \`__init__\`, \`__repr__\`, \`__eq__\`. Der Decorator \`@dataclass\` schreibt ihn dir aus den **annotierten Feldern**:

\`\`\`python
from dataclasses import dataclass, field

@dataclass
class User:
    name: str
    age: int = 18
    roles: list[str] = field(default_factory=list)

u = User("Ada")
print(u)            # User(name='Ada', age=18, roles=[])
print(u == User("Ada"))   # True
\`\`\`

Eine Annotation wie \`age: int\` besteht aus Feldname, Doppelpunkt und Typ. Felder mit Standardwert müssen nach denen ohne stehen.

Schreibe nie \`roles: list = []\`: Eine Liste würde von allen Instanzen geteilt, deshalb verweigert Python das. \`field(default_factory=list)\` ruft \`list()\` für jedes neue Objekt frisch auf.

Dataclasses sind weiterhin normale Klassen: Du kannst wie gewohnt Methoden hinzufügen.`,
        },
        task: {
            en: "Write a dataclass `Item` with the fields `name: str`, `price: float`, `quantity: int = 1` and `tags: list[str]` (a fresh empty list by default), plus a method `total()` that returns `price * quantity`.",
            de: "Schreibe eine Dataclass `Item` mit den Feldern `name: str`, `price: float`, `quantity: int = 1` und `tags: list[str]` (standardmäßig eine frische leere Liste) sowie einer Methode `total()`, die `price * quantity` zurückgibt.",
        },
        starter: m`from dataclasses import dataclass, field


class Item:
    # ${L("make this a dataclass with `name`, `price`, `quantity=1` and `tags`", "mach daraus eine Dataclass mit `name`, `price`, `quantity=1` und `tags`")}
    pass
`,
        solution: py`from dataclasses import dataclass, field


@dataclass
class Item:
    name: str
    price: float
    quantity: int = 1
    tags: list[str] = field(default_factory=list)

    def total(self):
        return self.price * self.quantity
`,
        rules: [
            {
                pattern: String.raw`@\s*(dataclasses\.)?dataclass\b`,
                message: { en: "Use the `@dataclass` decorator.", de: "Benutze den Decorator `@dataclass`." },
            },
            {
                pattern: String.raw`default_factory`,
                message: { en: "Give `tags` a `default_factory`.", de: "Gib `tags` eine `default_factory`." },
            },
        ],
        tests: [
            { call: "Item('pen', 1.5, 4).total()" },
            { call: "Item('book', 12.0)" },
            { hidden: true, call: "(lambda a, b: (a.tags.append('x'), b.tags, a.tags))(Item('a', 1.0), Item('b', 1.0))" },
            { hidden: true, call: "[Item('a', 1.0) == Item('a', 1.0), Item('a', 1.0) == Item('a', 2.0)]" },
            { hidden: true, call: "(Item('lamp', 20.0, 0, ['home']).total(), Item('lamp', 20.0, 2, ['home']))" },
        ],
        hint: {
            en: "Decorate the class with `@dataclass`, list the fields as annotations, and use `field(default_factory=list)` for `tags`.",
            de: "Dekoriere die Klasse mit `@dataclass`, schreibe die Felder als Annotationen und nimm `field(default_factory=list)` für `tags`.",
        },
    },
    {
        id: "property-validation",
        title: { en: "Properties", de: "Properties" },
        lesson: {
            en: `A \`@property\` makes a method look like an attribute. Code keeps writing \`obj.value\`, but you decide what happens on reading and writing, for example validation:

\`\`\`python
class Circle:
    def __init__(self, radius):
        self.radius = radius      # goes through the setter

    @property
    def radius(self):
        return self._radius

    @radius.setter
    def radius(self, value):
        if value < 0:
            raise ValueError("negative radius")
        self._radius = value

    @property
    def diameter(self):          # no setter: read-only
        return self._radius * 2
\`\`\`

- The value itself lives in a "private" attribute, here \`_radius\`.
- A property without a setter is read-only: assigning raises \`AttributeError\`.
- Because \`__init__\` assigns \`self.radius\`, the validation also protects construction.`,
            de: `Ein \`@property\` lässt eine Methode wie ein Attribut aussehen. Der Code schreibt weiter \`obj.value\`, aber du bestimmst, was beim Lesen und Schreiben passiert, zum Beispiel eine Prüfung:

\`\`\`python
class Circle:
    def __init__(self, radius):
        self.radius = radius      # geht durch den Setter

    @property
    def radius(self):
        return self._radius

    @radius.setter
    def radius(self, value):
        if value < 0:
            raise ValueError("negative radius")
        self._radius = value

    @property
    def diameter(self):          # kein Setter: nur lesbar
        return self._radius * 2
\`\`\`

- Der Wert selbst steckt in einem „privaten“ Attribut, hier \`_radius\`.
- Eine Property ohne Setter ist schreibgeschützt: Zuweisen löst \`AttributeError\` aus.
- Weil \`__init__\` \`self.radius\` zuweist, schützt die Prüfung auch den Konstruktor.`,
        },
        task: {
            en: "Write the class `Thermostat(celsius)`. `celsius` is a property whose setter raises `ValueError(\"below absolute zero\")` for values below -273.15 (also in the constructor). `fahrenheit` is a read-only property: `celsius * 9 / 5 + 32`.",
            de: "Schreibe die Klasse `Thermostat(celsius)`. `celsius` ist eine Property, deren Setter bei Werten unter -273.15 `ValueError(\"below absolute zero\")` auslöst (auch im Konstruktor). `fahrenheit` ist eine schreibgeschützte Property: `celsius * 9 / 5 + 32`.",
        },
        starter: m`class Thermostat:
    def __init__(self, celsius):
        self.celsius = celsius

    # ${L("turn `celsius` into a property with a validating setter", "mach aus `celsius` eine Property mit prüfendem Setter")}
    # ${L("and add a read-only `fahrenheit` property", "und ergänze eine nur lesbare Property `fahrenheit`")}
`,
        solution: py`class Thermostat:
    def __init__(self, celsius):
        self.celsius = celsius

    @property
    def celsius(self):
        return self._celsius

    @celsius.setter
    def celsius(self, value):
        if value < -273.15:
            raise ValueError("below absolute zero")
        self._celsius = value

    @property
    def fahrenheit(self):
        return self._celsius * 9 / 5 + 32
`,
        rules: [
            {
                pattern: String.raw`@property`,
                message: { en: "Use `@property`.", de: "Benutze `@property`." },
            },
            {
                pattern: String.raw`\.setter`,
                message: { en: "Add a setter with `@celsius.setter`.", de: "Füge mit `@celsius.setter` einen Setter hinzu." },
            },
        ],
        tests: [
            { call: "Thermostat(100).fahrenheit" },
            {
                setup:
                    'def try_set(value):\n    t = Thermostat(20)\n    try:\n        t.celsius = value\n    except ValueError as error:\n        return "error: " + str(error)\n    return t.celsius',
                call: "[try_set(5), try_set(-300)]",
            },
            {
                hidden: true,
                setup:
                    'def build(value):\n    try:\n        return Thermostat(value).celsius\n    except ValueError as error:\n        return "error: " + str(error)',
                call: "[build(-273.15), build(-273.16), build(0)]",
            },
            {
                hidden: true,
                setup:
                    'def write_fahrenheit():\n    t = Thermostat(10)\n    try:\n        t.fahrenheit = 5\n    except AttributeError:\n        return ("read-only", t.fahrenheit)\n    return ("writable", t.fahrenheit)',
                call: "write_fahrenheit()",
            },
            {
                hidden: true,
                call: "(lambda t: (t.fahrenheit, t.__setattr__('celsius', -40), t.fahrenheit)[::2])(Thermostat(0))",
            },
        ],
        hint: {
            en: "Store the value in `self._celsius`. The getter returns it, the setter checks `value < -273.15` first, `fahrenheit` has only a getter.",
            de: "Speichere den Wert in `self._celsius`. Der Getter gibt ihn zurück, der Setter prüft zuerst `value < -273.15`, `fahrenheit` hat nur einen Getter.",
        },
    },
    {
        id: "abc-abstract-shape",
        title: { en: "Abstract base classes", de: "Abstrakte Basisklassen" },
        lesson: {
            en: `An **abstract base class** (ABC) defines what every subclass must provide, and refuses to be used directly. Inherit from \`ABC\` and mark required methods with \`@abstractmethod\`:

\`\`\`python
from abc import ABC, abstractmethod

class Animal(ABC):
    @abstractmethod
    def sound(self) -> str: ...

    def speak(self):
        return f"{type(self).__name__}: {self.sound()}"

class Dog(Animal):
    def sound(self):
        return "Woof"

print(Dog().speak())   # Dog: Woof
Animal()               # TypeError: can't instantiate abstract class
\`\`\`

- A subclass that does not implement every abstract method cannot be instantiated either.
- The base class can still contain ordinary, shared methods (here \`speak\`) that rely on the abstract ones.

This catches a forgotten method at object creation, not deep inside a program later.

To show a number with two decimals, write \`f"{value:.2f}"\`.`,
            de: `Eine **abstrakte Basisklasse** (ABC) legt fest, was jede Unterklasse liefern muss, und weigert sich, direkt benutzt zu werden. Erbe von \`ABC\` und markiere Pflichtmethoden mit \`@abstractmethod\`:

\`\`\`python
from abc import ABC, abstractmethod

class Animal(ABC):
    @abstractmethod
    def sound(self) -> str: ...

    def speak(self):
        return f"{type(self).__name__}: {self.sound()}"

class Dog(Animal):
    def sound(self):
        return "Wuff"

print(Dog().speak())   # Dog: Wuff
Animal()               # TypeError: abstrakte Klasse
\`\`\`

- Eine Unterklasse, die nicht jede abstrakte Methode umsetzt, lässt sich ebenfalls nicht instanziieren.
- Die Basisklasse darf trotzdem normale, gemeinsame Methoden enthalten (hier \`speak\`), die sich auf die abstrakten stützen.

So fällt eine vergessene Methode beim Erzeugen des Objekts auf, nicht erst tief im Programm.

Eine Zahl mit zwei Nachkommastellen zeigst du mit \`f"{value:.2f}"\` an.`,
        },
        task: {
            en: "Write the abstract class `Shape` with the abstract method `area()` and a normal method `describe()` returning e.g. `\"Rectangle with area 6.00\"` (class name, area with 2 decimals). Add `Rectangle(width, height)` and `Circle(radius)` (use `math.pi`).",
            de: "Schreibe die abstrakte Klasse `Shape` mit der abstrakten Methode `area()` und einer normalen Methode `describe()`, die z. B. `\"Rectangle with area 6.00\"` zurückgibt (Klassenname, Fläche mit 2 Nachkommastellen). Ergänze `Rectangle(width, height)` und `Circle(radius)` (nimm `math.pi`).",
        },
        starter: m`import math
from abc import ABC, abstractmethod


class Shape:
    # ${L("make `Shape` abstract: `area()` is abstract, `describe()` is concrete", "mach `Shape` abstrakt: `area()` ist abstrakt, `describe()` ist konkret")}
    pass


# ${L("add `Rectangle(width, height)` and `Circle(radius)`", "ergänze `Rectangle(width, height)` und `Circle(radius)`")}
`,
        solution: py`import math
from abc import ABC, abstractmethod


class Shape(ABC):
    @abstractmethod
    def area(self):
        ...

    def describe(self):
        return f"{type(self).__name__} with area {self.area():.2f}"


class Rectangle(Shape):
    def __init__(self, width, height):
        self.width = width
        self.height = height

    def area(self):
        return self.width * self.height


class Circle(Shape):
    def __init__(self, radius):
        self.radius = radius

    def area(self):
        return math.pi * self.radius ** 2
`,
        rules: [
            {
                pattern: String.raw`ABC`,
                message: { en: "`Shape` must inherit from `ABC`.", de: "`Shape` muss von `ABC` erben." },
            },
            {
                pattern: String.raw`@\s*(abc\.)?abstractmethod\b`,
                message: { en: "Mark `area()` with `@abstractmethod`.", de: "Markiere `area()` mit `@abstractmethod`." },
            },
        ],
        tests: [
            { call: "[Rectangle(2, 3).describe(), Circle(1).describe()]" },
            {
                setup: "def can_make_shape():\n    try:\n        Shape()\n    except TypeError:\n        return False\n    return True",
                call: "can_make_shape()",
            },
            {
                hidden: true,
                setup:
                    'def incomplete():\n    class Broken(Shape):\n        pass\n    try:\n        Broken()\n    except TypeError:\n        return "abstract"\n    return "created"',
                call: "incomplete()",
            },
            { hidden: true, call: "[s.area() for s in (Rectangle(1, 1), Circle(2), Rectangle(2.5, 4))]" },
            { hidden: true, call: "[isinstance(Circle(2), Shape), isinstance(Rectangle(1, 2), Shape), Circle(0).describe()]" },
        ],
        hint: {
            en: "`class Shape(ABC):` with `@abstractmethod` above `def area(self)`. `describe` can call `self.area()` and format it with `:.2f`.",
            de: "`class Shape(ABC):` mit `@abstractmethod` über `def area(self)`. `describe` kann `self.area()` aufrufen und mit `:.2f` formatieren.",
        },
    },
    {
        id: "operator-overloading",
        title: { en: "Operator overloading", de: "Operatoren überladen" },
        lesson: {
            en: `\`a + b\` is really \`a.__add__(b)\`. By implementing the special methods you let your own objects use Python's operators:

- \`__add__\`, \`__sub__\`, \`__mul__\`: the operators \`+\`, \`-\`, \`*\`
- \`__rmul__\`: used for \`3 * obj\` when \`int\` does not know your class
- \`__eq__\`: the operator \`==\`
- \`__repr__\`: what the shell and lists show (and \`print\`, if there is no \`__str__\`)

\`\`\`python
class Money:
    def __init__(self, cents):
        self.cents = cents

    def __add__(self, other):
        if not isinstance(other, Money):
            return NotImplemented
        return Money(self.cents + other.cents)

    def __repr__(self):
        return f"Money({self.cents})"
\`\`\`

Return \`NotImplemented\` (not raise) for types you do not support: Python then tries the other operand and finally raises a proper \`TypeError\`. Operators should return **new** objects, not change \`self\`.`,
            de: `\`a + b\` ist in Wahrheit \`a.__add__(b)\`. Wenn du die Spezialmethoden umsetzt, können deine Objekte Pythons Operatoren benutzen:

- \`__add__\`, \`__sub__\`, \`__mul__\`: die Operatoren \`+\`, \`-\`, \`*\`
- \`__rmul__\`: wird für \`3 * obj\` benutzt, wenn \`int\` deine Klasse nicht kennt
- \`__eq__\`: der Operator \`==\`
- \`__repr__\`: was die Shell und Listen anzeigen (und \`print\`, falls es kein \`__str__\` gibt)

\`\`\`python
class Money:
    def __init__(self, cents):
        self.cents = cents

    def __add__(self, other):
        if not isinstance(other, Money):
            return NotImplemented
        return Money(self.cents + other.cents)

    def __repr__(self):
        return f"Money({self.cents})"
\`\`\`

Gib für nicht unterstützte Typen \`NotImplemented\` zurück (nicht raise): Python probiert dann den anderen Operanden und löst zuletzt einen passenden \`TypeError\` aus. Operatoren sollten **neue** Objekte liefern, nicht \`self\` verändern.`,
        },
        task: {
            en: "Write the class `Vec(x, y)` with `+` (two vectors), `*` by a number from either side (`v * 3`, `3 * v`), `==` (equal coordinates; other types are simply not equal) and `__repr__` giving `Vec(1, 2)`. Adding a non-`Vec` must raise `TypeError`.",
            de: "Schreibe die Klasse `Vec(x, y)` mit `+` (zwei Vektoren), `*` mit einer Zahl von beiden Seiten (`v * 3`, `3 * v`), `==` (gleiche Koordinaten; andere Typen sind einfach ungleich) und `__repr__`, das `Vec(1, 2)` liefert. Eine Addition mit einem Nicht-`Vec` muss `TypeError` auslösen.",
        },
        starter: m`class Vec:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    # ${L("add `__add__`, `__mul__`, `__rmul__`, `__eq__` and `__repr__`", "ergänze `__add__`, `__mul__`, `__rmul__`, `__eq__` und `__repr__`")}
`,
        solution: py`class Vec:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __add__(self, other):
        if not isinstance(other, Vec):
            return NotImplemented
        return Vec(self.x + other.x, self.y + other.y)

    def __mul__(self, factor):
        if not isinstance(factor, (int, float)):
            return NotImplemented
        return Vec(self.x * factor, self.y * factor)

    __rmul__ = __mul__

    def __eq__(self, other):
        if not isinstance(other, Vec):
            return NotImplemented
        return (self.x, self.y) == (other.x, other.y)

    def __repr__(self):
        return f"Vec({self.x}, {self.y})"
`,
        rules: [
            {
                pattern: String.raw`def __add__`,
                message: { en: "Implement `__add__`.", de: "Implementiere `__add__`." },
            },
            {
                pattern: String.raw`def __repr__`,
                message: { en: "Implement `__repr__`.", de: "Implementiere `__repr__`." },
            },
        ],
        tests: [
            { call: "[Vec(1, 2) + Vec(3, 4), Vec(1, 2) * 3, 3 * Vec(1, 2)]" },
            { call: "[Vec(1, 2) == Vec(1, 2), Vec(1, 2) == Vec(2, 1)]" },
            { hidden: true, call: "(Vec(1, 2) == 5, Vec(1, 2) != 'Vec(1, 2)')" },
            {
                hidden: true,
                setup: "def add_number():\n    try:\n        return Vec(1, 2) + 5\n    except TypeError:\n        return 'TypeError'",
                call: "add_number()",
            },
            { hidden: true, call: "(lambda a: (a + Vec(1, 1), a))(Vec(1, 2))" },
            { hidden: true, call: "[sum([Vec(1, 1), Vec(2, 2)], Vec(0, 0)), Vec(2, -1) * 0.5, -1 * Vec(3, 0)]" },
        ],
        hint: {
            en: "In `__add__` and `__eq__` check `isinstance(other, Vec)` first and `return NotImplemented` otherwise. `__rmul__` can simply do the same as `__mul__`.",
            de: "Prüfe in `__add__` und `__eq__` zuerst `isinstance(other, Vec)` und gib sonst `NotImplemented` zurück. `__rmul__` kann einfach dasselbe tun wie `__mul__`.",
        },
    },
    {
        id: "pattern-matching-commands",
        title: { en: "Pattern matching", de: "Pattern Matching" },
        lesson: {
            en: `\`match\` compares a value against several **patterns** and runs the first case that fits. Unlike \`if\`/\`elif\` it can also take values apart (destructure them):

\`\`\`python
def handle(event):
    match event:
        case ["click", x, y]:
            return f"click at {x},{y}"
        case ["key", name] if name.isupper():
            return f"capital {name}"
        case ["key", name]:
            return f"key {name}"
        case ["scroll", *amounts]:
            return f"scroll {sum(amounts)}"
        case _:
            return "unknown"
\`\`\`

- A name in a pattern **captures** that part of the value.
- \`*rest\` captures the remaining items as a list.
- \`if ...\` after a pattern is a **guard**: the case only matches when it is true.
- \`_\` matches anything and is the usual last case.
- Order matters: the first matching case wins.

Sequence patterns work on lists and tuples, but not on strings. A pattern can also test the type: \`case int() | float():\` matches any int or float (\`|\` means "or").`,
            de: `\`match\` vergleicht einen Wert mit mehreren **Mustern** und führt den ersten passenden Fall aus. Anders als \`if\`/\`elif\` kann es Werte auch zerlegen:

\`\`\`python
def handle(event):
    match event:
        case ["click", x, y]:
            return f"click at {x},{y}"
        case ["key", name] if name.isupper():
            return f"capital {name}"
        case ["key", name]:
            return f"key {name}"
        case ["scroll", *amounts]:
            return f"scroll {sum(amounts)}"
        case _:
            return "unknown"
\`\`\`

- Ein Name im Muster **fängt** diesen Teil des Werts ein.
- \`*rest\` fängt die übrigen Elemente als Liste ein.
- \`if ...\` nach einem Muster ist ein **Guard**: Der Fall passt nur, wenn er wahr ist.
- \`_\` passt auf alles und ist der übliche letzte Fall.
- Die Reihenfolge zählt: Der erste passende Fall gewinnt.

Sequenzmuster funktionieren bei Listen und Tupeln, nicht bei Strings. Ein Muster kann auch den Typ prüfen: \`case int() | float():\` passt auf jedes int oder float (\`|\` heißt „oder“).`,
        },
        task: {
            en: "Write `run(command)` with `match`. `[\"quit\"]` gives `\"Bye\"`. `[\"go\", d]` gives `\"Going d\"` if `d` is north, south, east or west, otherwise `\"Cannot go d\"`. `[\"take\"]` gives `\"Nothing to take\"`; `[\"take\", a, b, ...]` gives `\"Taking a, b, ...\"`. Anything else gives `\"Unknown command\"`.",
            de: "Schreibe `run(command)` mit `match`. `[\"quit\"]` ergibt `\"Bye\"`. `[\"go\", d]` ergibt `\"Going d\"`, wenn `d` north, south, east oder west ist, sonst `\"Cannot go d\"`. `[\"take\"]` ergibt `\"Nothing to take\"`; `[\"take\", a, b, ...]` ergibt `\"Taking a, b, ...\"`. Alles andere ergibt `\"Unknown command\"`.",
        },
        starter: m`DIRECTIONS = ("north", "south", "east", "west")


def run(command):
    # ${L("use `match/case` on the list: `quit`, `go`, `take`, anything else", "benutze `match/case` auf der Liste: `quit`, `go`, `take`, alles andere")}
    return "Unknown command"
`,
        solution: py`DIRECTIONS = ("north", "south", "east", "west")


def run(command):
    match command:
        case ["quit"]:
            return "Bye"
        case ["go", direction] if direction in DIRECTIONS:
            return f"Going {direction}"
        case ["go", direction]:
            return f"Cannot go {direction}"
        case ["take"]:
            return "Nothing to take"
        case ["take", *items]:
            return "Taking " + ", ".join(items)
        case _:
            return "Unknown command"
`,
        rules: [
            {
                pattern: String.raw`^\s*match\b`,
                message: { en: "Use a `match` statement.", de: "Benutze eine `match`-Anweisung." },
            },
            {
                pattern: String.raw`^\s*case\b`,
                message: { en: "Use `case` branches.", de: "Benutze `case`-Zweige." },
            },
        ],
        tests: [
            { call: "[run(['go', 'north']), run(['quit'])]" },
            { call: "run(['take', 'lamp'])" },
            { hidden: true, call: "[run(['take', 'lamp', 'key', 'map']), run(['take'])]" },
            { hidden: true, call: "[run(['go', 'up']), run(['go', 'west']), run(['go'])]" },
            { hidden: true, call: "[run([]), run(['dance']), run(['quit', 'now']), run(['go', 'north', 'fast'])]" },
            { hidden: true, call: "[run(('quit',)), run(('go', 'south'))]" },
        ],
        hint: {
            en: "Put the more specific cases first: `case [\"go\", d] if d in DIRECTIONS`, then `case [\"go\", d]`; `case [\"take\"]` before `case [\"take\", *items]`.",
            de: "Setze die spezielleren Fälle zuerst: `case [\"go\", d] if d in DIRECTIONS`, danach `case [\"go\", d]`; `case [\"take\"]` vor `case [\"take\", *items]`.",
        },
    },
    {
        id: "lru-cache-memo",
        title: { en: "Memoization with lru_cache", de: "Memoization mit lru_cache" },
        lesson: {
            en: `A recursive function can recompute the same sub-problems over and over. \`fib(30)\` the naive way makes over a million calls. **Memoization** remembers results by arguments, so each one is computed once.

\`functools.lru_cache\` does it with one line:

\`\`\`python
from functools import lru_cache

@lru_cache(maxsize=None)
def square(n):
    print("computing", n)
    return n * n

square(4)   # computing 4
square(4)   # nothing printed: answer comes from the cache
print(square.cache_info())
\`\`\`

- \`maxsize=None\` keeps everything; a number keeps only the most recently used results. \`@cache\` is short for \`@lru_cache(maxsize=None)\`.
- \`cache_info()\` reports \`hits\`, \`misses\` and \`currsize\`; \`cache_clear()\` empties the cache.
- Arguments must be hashable (no lists), and the function should be pure: the same input always gives the same output.`,
            de: `Eine rekursive Funktion kann dieselben Teilprobleme immer wieder neu berechnen. Das naive \`fib(30)\` macht über eine Million Aufrufe. **Memoization** merkt sich Ergebnisse zu den Argumenten, sodass jedes nur einmal berechnet wird.

\`functools.lru_cache\` erledigt das mit einer Zeile:

\`\`\`python
from functools import lru_cache

@lru_cache(maxsize=None)
def square(n):
    print("computing", n)
    return n * n

square(4)   # computing 4
square(4)   # nichts ausgegeben: Antwort kommt aus dem Cache
print(square.cache_info())
\`\`\`

- \`maxsize=None\` behält alles; eine Zahl behält nur die zuletzt benutzten Ergebnisse. \`@cache\` ist die Kurzform von \`@lru_cache(maxsize=None)\`.
- \`cache_info()\` meldet \`hits\`, \`misses\` und \`currsize\`; \`cache_clear()\` leert den Cache.
- Die Argumente müssen hashbar sein (keine Listen), und die Funktion sollte „rein“ sein: gleiche Eingabe, gleiche Ausgabe.`,
        },
        task: {
            en: "Write the recursive function `fib(n)` (with `fib(0) = 0` and `fib(1) = 1`) and memoize it with `lru_cache(maxsize=None)` or `cache`. Afterwards `fib(30)` must cause exactly 31 cache misses.",
            de: "Schreibe die rekursive Funktion `fib(n)` (mit `fib(0) = 0` und `fib(1) = 1`) und memoisiere sie mit `lru_cache(maxsize=None)` oder `cache`. Danach muss `fib(30)` genau 31 Cache-Misses verursachen.",
        },
        starter: m`from functools import lru_cache


def fib(n):
    # ${L("recursive Fibonacci, then memoize it with the decorator", "rekursive Fibonacci-Funktion, dann mit dem Decorator zwischenspeichern")}
    return n
`,
        solution: py`from functools import lru_cache


@lru_cache(maxsize=None)
def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)
`,
        rules: [
            {
                pattern: String.raw`@(functools\.)?(lru_cache|cache)\b`,
                message: { en: "Decorate `fib` with `lru_cache` or `cache`.", de: "Dekoriere `fib` mit `lru_cache` oder `cache`." },
            },
        ],
        tests: [
            { call: "[fib(n) for n in range(10)]" },
            { call: "fib(30)" },
            { hidden: true, call: "(fib(30), fib.cache_info().misses, fib.cache_info().hits)" },
            { hidden: true, call: "[fib(25), fib(2), fib(1), fib(0)]" },
            { hidden: true, call: "(fib(10), fib(10), fib.cache_info().hits, fib.cache_info().currsize)" },
            { hidden: true, call: "(fib(5), fib.cache_clear(), fib.cache_info().currsize)[::2]" },
        ],
        hint: {
            en: "Put `@lru_cache(maxsize=None)` on the line above `def fib(n)`; the function itself stays the simple two-branch recursion.",
            de: "Setze `@lru_cache(maxsize=None)` in die Zeile über `def fib(n)`; die Funktion selbst bleibt die einfache Rekursion mit zwei Zweigen.",
        },
    },
    {
        id: "bfs-shortest-path",
        title: { en: "Breadth-first search and deque", de: "Breitensuche und deque" },
        lesson: {
            en: `A **graph** is a set of nodes connected by edges. A dict can hold it: each node maps to the list of its neighbours.

A **queue** serves first what came first. \`collections.deque\` is made for that: \`append(x)\` adds at the back, \`popleft()\` takes from the front, fast (\`list.pop(0)\` has to move every item).

**Breadth-first search** visits the start, then all its neighbours, then theirs. So the first way it finds to a node is a shortest one:

\`\`\`python
from collections import deque

graph = {"A": ["B", "C"], "B": ["D"], "C": ["D"]}
parents = {"A": None}
queue = deque(["A"])
while queue:
    node = queue.popleft()
    for neighbour in graph.get(node, []):
        if neighbour not in parents:
            parents[neighbour] = node
            queue.append(neighbour)
\`\`\`

\`parents\` remembers every node already seen, so cycles cannot trap the search. It also tells where each node was reached from. To rebuild a path, walk back from the goal and reverse the list:

\`\`\`python
node, path = "D", []
while node is not None:
    path.append(node)
    node = parents[node]
print(path[::-1])   # ['A', 'B', 'D']
\`\`\``,
            de: `Ein **Graph** besteht aus Knoten, die durch Kanten verbunden sind. Ein Dict kann ihn halten: Jeder Knoten zeigt auf die Liste seiner Nachbarn.

Eine **Warteschlange** bedient zuerst, was zuerst kam. Dafür ist \`collections.deque\` gemacht: \`append(x)\` hängt hinten an, \`popleft()\` nimmt schnell vorne weg (\`list.pop(0)\` muss alle Elemente verschieben).

Die **Breitensuche** besucht den Start, dann alle seine Nachbarn, dann deren Nachbarn. Der erste Weg, den sie zu einem Knoten findet, ist deshalb ein kürzester:

\`\`\`python
from collections import deque

graph = {"A": ["B", "C"], "B": ["D"], "C": ["D"]}
parents = {"A": None}
queue = deque(["A"])
while queue:
    node = queue.popleft()
    for neighbour in graph.get(node, []):
        if neighbour not in parents:
            parents[neighbour] = node
            queue.append(neighbour)
\`\`\`

\`parents\` merkt sich jeden schon gesehenen Knoten, deshalb können Zyklen die Suche nicht festhalten. Außerdem steht darin, von wo aus jeder Knoten erreicht wurde. Für den Weg läufst du vom Ziel zurück und drehst die Liste um:

\`\`\`python
node, path = "D", []
while node is not None:
    path.append(node)
    node = parents[node]
print(path[::-1])   # ['A', 'B', 'D']
\`\`\``,
        },
        task: {
            en: "Write `distances(graph, start)` with breadth-first search and a `deque`. It returns a dict that maps every node you can reach from `start` to the fewest edges needed to get there (`start` itself has `0`). A node may be missing as a key of `graph`: it has no neighbours.",
            de: "Schreibe `distances(graph, start)` mit Breitensuche und einer `deque`. Die Funktion gibt ein Dict zurück, das jedem von `start` aus erreichbaren Knoten die kleinste Zahl von Kanten bis dorthin zuordnet (`start` selbst hat `0`). Ein Knoten darf als Schlüssel von `graph` fehlen: Er hat keine Nachbarn.",
        },
        starter: m`from collections import deque


def distances(graph, start):
    result = {start: 0}
    # ${L("breadth-first search: a neighbour is one step further than its node", "Breitensuche: Ein Nachbar ist einen Schritt weiter als sein Knoten")}
    return result
`,
        solution: py`from collections import deque


def distances(graph, start):
    result = {start: 0}
    queue = deque([start])
    while queue:
        node = queue.popleft()
        for neighbour in graph.get(node, []):
            if neighbour not in result:
                result[neighbour] = result[node] + 1
                queue.append(neighbour)
    return result
`,
        rules: [
            {
                pattern: String.raw`\.\s*popleft\b`,
                message: {
                    en: "Take the next node from the front of a `deque` with `popleft()`.",
                    de: "Nimm den nächsten Knoten mit `popleft()` vorne aus einer `deque`.",
                },
            },
        ],
        tests: [
            {
                setup: "graph = {'A': ['B', 'C'], 'B': ['D'], 'C': ['D'], 'D': ['E']}",
                call: "sorted(distances(graph, 'A').items())",
            },
            { setup: "graph = {1: [2], 2: [1, 3], 3: [1]}", call: "sorted(distances(graph, 2).items())" },
            {
                hidden: true,
                setup: "graph = {1: [2, 3], 2: [4], 3: [5], 4: [3, 6], 5: [6], 6: []}",
                call: "sorted(distances(graph, 1).items())",
            },
            {
                hidden: true,
                setup: "graph = {'a': ['b'], 'z': ['a']}",
                call: "[sorted(distances(graph, 'a').items()), distances(graph, 'b'), distances({}, 'q')]",
            },
            {
                hidden: true,
                setup: "graph = {0: [0, 1], 1: [0, 2], 2: [3, 0], 3: [1]}",
                call: "sorted(distances(graph, 0).items())",
            },
        ],
        hint: {
            en: "`result` can do the job of `parents`: a neighbour that is not in it yet gets `result[node] + 1` and joins the queue.",
            de: "`result` kann die Aufgabe von `parents` übernehmen: Ein Nachbar, der noch nicht darin steht, bekommt `result[node] + 1` und kommt in die Warteschlange.",
        },
    },
    {
        id: "exception-hierarchy-chaining",
        title: { en: "Custom exceptions and chaining", de: "Eigene Exceptions und Verkettung" },
        lesson: {
            en: `Libraries define their own exception **hierarchy**, so callers can catch all problems at once or just one kind:

\`\`\`python
class AppError(Exception):
    """Base class for everything this app raises."""

class NotFound(AppError):
    pass

try:
    raise NotFound("user 7")
except AppError as error:       # catches NotFound too
    print(type(error).__name__, error)
\`\`\`

When you catch a low-level error and raise a more meaningful one, keep the original with \`raise ... from ...\`:

\`\`\`python
try:
    int("x")
except ValueError as error:
    raise NotFound("bad id") from error
\`\`\`

The original is stored in \`__cause__\` and shown in the traceback ("The above exception was the direct cause..."). Without \`from\`, Python only sets \`__context__\` implicitly.`,
            de: `Bibliotheken definieren ihre eigene **Hierarchie** von Exceptions, damit Aufrufer alle Probleme auf einmal oder nur eine Art abfangen können:

\`\`\`python
class AppError(Exception):
    """Base class for everything this app raises."""

class NotFound(AppError):
    pass

try:
    raise NotFound("user 7")
except AppError as error:       # fängt auch NotFound
    print(type(error).__name__, error)
\`\`\`

Fängst du einen Low-Level-Fehler ab und löst einen aussagekräftigeren aus, behalte das Original mit \`raise ... from ...\`:

\`\`\`python
try:
    int("x")
except ValueError as error:
    raise NotFound("bad id") from error
\`\`\`

Das Original steht in \`__cause__\` und erscheint im Traceback („The above exception was the direct cause...“). Ohne \`from\` setzt Python nur implizit \`__context__\`.`,
        },
        task: {
            en: "Create `ConfigError(Exception)` with the subclasses `MissingKey` and `BadValue`. Write `get_port(config)`. If `\"port\"` is missing, raise `MissingKey(\"port is missing\")`. Convert the value with `int()`; if that fails (also for `None`), raise `BadValue(\"bad port: 'abc'\")`, with the actual value in place of `'abc'`, inserted with `!r`. If the number is not from 1 to 65535, raise `BadValue(\"port out of range: 70000\")`, with the actual number in place of `70000`. Otherwise return the port as a number. The errors for a missing key and a failed conversion must be chained with `from`.",
            de: "Erstelle `ConfigError(Exception)` mit den Unterklassen `MissingKey` und `BadValue`. Schreibe `get_port(config)`. Fehlt `\"port\"`, löse `MissingKey(\"port is missing\")` aus. Wandle den Wert mit `int()` um; klappt das nicht (auch bei `None`), löse `BadValue(\"bad port: 'abc'\")` aus, mit dem echten Wert statt `'abc'`, eingesetzt mit `!r`. Liegt die Zahl nicht im Bereich von 1 bis 65535, löse `BadValue(\"port out of range: 70000\")` aus, mit der echten Zahl statt `70000`. Sonst gib den Port als Zahl zurück. Die Fehler bei fehlendem Schlüssel und bei misslungener Umwandlung müssen mit `from` verkettet werden.",
        },
        starter: m`class ConfigError(Exception):
    pass


# ${L("add `MissingKey` and `BadValue` (both are `ConfigError`s)", "ergänze `MissingKey` und `BadValue` (beide sind ein `ConfigError`)")}


def get_port(config):
    # ${L('read `config["port"]`, convert, check the range', 'lies `config["port"]`, wandle um, prüfe den Bereich')}
    return config["port"]
`,
        solution: py`class ConfigError(Exception):
    pass


class MissingKey(ConfigError):
    pass


class BadValue(ConfigError):
    pass


def get_port(config):
    try:
        raw = config["port"]
    except KeyError as error:
        raise MissingKey("port is missing") from error
    try:
        port = int(raw)
    except (TypeError, ValueError) as error:
        raise BadValue(f"bad port: {raw!r}") from error
    if not 1 <= port <= 65535:
        raise BadValue(f"port out of range: {port}")
    return port
`,
        rules: [
            {
                // The call may span several lines, so `from` need not be on the line of `raise`.
                pattern: String.raw`\braise\b[\s\S]*?[\w)]\s+from\s+\w+`,
                message: { en: "Chain the errors with `raise ... from ...`", de: "Verkette die Fehler mit `raise ... from ...`" },
            },
        ],
        tests: [
            {
                setup:
                    'def report(config):\n    try:\n        return get_port(config)\n    except ConfigError as error:\n        cause = type(error.__cause__).__name__ if error.__cause__ else None\n        return (type(error).__name__, str(error), cause)',
                call: "[report({'port': '8080'}), report({})]",
            },
            {
                setup:
                    'def report(config):\n    try:\n        return get_port(config)\n    except ConfigError as error:\n        cause = type(error.__cause__).__name__ if error.__cause__ else None\n        return (type(error).__name__, str(error), cause)',
                call: "report({'port': 'abc'})",
            },
            {
                hidden: true,
                setup:
                    'def report(config):\n    try:\n        return get_port(config)\n    except ConfigError as error:\n        cause = type(error.__cause__).__name__ if error.__cause__ else None\n        return (type(error).__name__, str(error), cause)',
                call: "[report({'port': 70000}), report({'port': '0'}), report({'port': 1}), report({'port': '65535'}), report({'port': 65536})]",
            },
            {
                hidden: true,
                setup:
                    'def report(config):\n    try:\n        return get_port(config)\n    except ConfigError as error:\n        cause = type(error.__cause__).__name__ if error.__cause__ else None\n        return (type(error).__name__, str(error), cause)',
                call: "[report({'port': None}), report({'port': ''}), report({'port': 8000})]",
            },
            {
                hidden: true,
                call: "[issubclass(MissingKey, ConfigError), issubclass(BadValue, ConfigError), issubclass(ConfigError, Exception), issubclass(MissingKey, BadValue)]",
            },
        ],
        hint: {
            en: "Use two small `try/except` blocks: `except KeyError as error:` then `raise MissingKey(...) from error`, and the same idea around `int(...)`. The range check needs no `from`.",
            de: "Nimm zwei kleine `try/except`-Blöcke: `except KeyError as error:` und dann `raise MissingKey(...) from error`, dasselbe Prinzip um `int(...)`. Die Bereichsprüfung braucht kein `from`.",
        },
    },
    {
        id: "testing-asserts",
        title: { en: "Testing with assert", de: "Testen mit assert" },
        lesson: {
            en: `A **test** is code that calls your code and checks the answer. \`assert condition\` does nothing when the condition is true and raises an \`AssertionError\` when it is false.

The popular tool **pytest** runs every function whose name starts with \`test_\` and reports the ones that raise. It is not installed here, so this level calls your test functions itself. They look exactly the same:

\`\`\`python
def double(n):
    return n * 2

def test_double():
    assert double(4) == 8
    assert double(0) == 0

def test_double_rejects_none():
    try:
        double(None)
    except TypeError:
        pass
    else:
        raise AssertionError("expected a TypeError")
\`\`\`

With pytest, the second test is shorter: \`with pytest.raises(TypeError): double(None)\`.

A good test would **fail** if the code were wrong. Bugs like to hide at the borders: the exact limit, the value right next to it, zero, and input that must raise an error.`,
            de: `Ein **Test** ist Code, der deinen Code aufruft und die Antwort prüft. \`assert bedingung\` tut nichts, wenn die Bedingung wahr ist, und löst einen \`AssertionError\` aus, wenn sie falsch ist.

Das beliebte Werkzeug **pytest** führt jede Funktion aus, deren Name mit \`test_\` beginnt, und meldet die, die einen Fehler auslösen. Es ist hier nicht installiert, deshalb ruft dieses Level deine Testfunktionen selbst auf. Sie sehen genau gleich aus:

\`\`\`python
def double(n):
    return n * 2

def test_double():
    assert double(4) == 8
    assert double(0) == 0

def test_double_rejects_none():
    try:
        double(None)
    except TypeError:
        pass
    else:
        raise AssertionError("expected a TypeError")
\`\`\`

Mit pytest ist der zweite Test kürzer: \`with pytest.raises(TypeError): double(None)\`.

Ein guter Test würde **fehlschlagen**, wenn der Code falsch wäre. Bugs verstecken sich gern an den Grenzen: genau an der Grenze, beim Wert direkt daneben, bei null und bei Eingaben, die einen Fehler auslösen müssen.`,
        },
        task: {
            en: "The function `shipping_cost(total)` exists: an order of `50` or more ships for `0`, a smaller one (also `0`) costs `5`, and a negative total raises `ValueError`. Totals may have decimals. Write `test_` functions that all pass for this function and fail for a broken version of it. Do not define `shipping_cost` yourself.",
            de: "Die Funktion `shipping_cost(total)` gibt es schon: Eine Bestellung ab `50` wird für `0` verschickt, eine kleinere (auch `0`) kostet `5`, und ein negativer Betrag löst `ValueError` aus. Beträge können Nachkommastellen haben. Schreibe `test_`-Funktionen, die bei dieser Funktion alle durchlaufen und bei einer fehlerhaften Version fehlschlagen. Definiere `shipping_cost` nicht selbst.",
        },
        starter: m`# ${L("Test `shipping_cost`: the limit, the values next to it, zero and negative totals.", "Teste `shipping_cost`: die Grenze, die Werte daneben, null und negative Beträge.")}
def test_small_order():
    assert shipping_cost(10) == 5
`,
        solution: py`def test_small_orders():
    assert shipping_cost(0) == 5
    assert shipping_cost(10) == 5
    assert shipping_cost(49.99) == 5


def test_free_from_fifty():
    assert shipping_cost(50) == 0
    assert shipping_cost(80) == 0


def test_negative_total():
    try:
        shipping_cost(-1)
    except ValueError:
        pass
    else:
        raise AssertionError("expected a ValueError")
`,
        rules: [
            {
                pattern: String.raw`\bassert\b`,
                message: { en: "Check the results with `assert`.", de: "Prüfe die Ergebnisse mit `assert`." },
            },
        ],
        tests: [
            { setup: shippingTests(), call: "check_correct_code()" },
            {
                setup: shippingTests(SHIPPING_COST.replace(">= 50", "> 50")),
                call: "check_broken_code()",
            },
            {
                hidden: true,
                setup: shippingTests(SHIPPING_COST.replace(">= 50", ">= 40")),
                call: "check_broken_code()",
            },
            {
                hidden: true,
                setup: shippingTests(SHIPPING_COST.replace("total < 0", "total <= 0")),
                call: "check_broken_code()",
            },
            {
                hidden: true,
                setup: shippingTests(SHIPPING_COST.replace("total < 0", "total < -100")),
                call: "check_broken_code()",
            },
            {
                hidden: true,
                setup: shippingTests(SHIPPING_COST.replace("return 0 if", "return 5 if")),
                call: "check_broken_code()",
            },
        ],
        hint: {
            en: "Besides ordinary orders, assert something for exactly `50`, for a total just below it such as `49.99`, for `0` and for a negative total.",
            de: "Prüfe außer gewöhnlichen Bestellungen auch genau `50`, einen Betrag knapp darunter wie `49.99`, `0` und einen negativen Betrag.",
        },
    },
    {
        id: "testing-unittest",
        title: { en: "Testing with unittest", de: "Testen mit unittest" },
        lesson: {
            en: `\`unittest\` is the test tool that comes with Python. Tests are methods of a class based on \`unittest.TestCase\`, and their names start with \`test\`:

\`\`\`python
import unittest

class StackTest(unittest.TestCase):
    def setUp(self):
        self.stack = []             # fresh before every test

    def test_append(self):
        self.stack.append(1)
        self.assertEqual(self.stack, [1])

    def test_pop_when_empty(self):
        with self.assertRaises(IndexError):
            self.stack.pop()

unittest.main()
\`\`\`

- \`assertEqual(a, b)\` fails unless \`a == b\`, and shows both values. There are also \`assertTrue\`, \`assertIn\` and more.
- \`with self.assertRaises(Error):\` passes only if the block raises that error.
- \`setUp\` runs before each test method, so tests cannot disturb each other.
- \`unittest.main()\` runs all tests and prints a report. From a terminal, \`python -m unittest\` does the same for your test files.`,
            de: `\`unittest\` ist das Testwerkzeug, das Python mitbringt. Tests sind Methoden einer Klasse auf Basis von \`unittest.TestCase\`, und ihre Namen beginnen mit \`test\`:

\`\`\`python
import unittest

class StackTest(unittest.TestCase):
    def setUp(self):
        self.stack = []             # vor jedem Test frisch

    def test_append(self):
        self.stack.append(1)
        self.assertEqual(self.stack, [1])

    def test_pop_when_empty(self):
        with self.assertRaises(IndexError):
            self.stack.pop()

unittest.main()
\`\`\`

- \`assertEqual(a, b)\` schlägt fehl, wenn \`a == b\` nicht gilt, und zeigt beide Werte. Daneben gibt es \`assertTrue\`, \`assertIn\` und weitere.
- \`with self.assertRaises(Fehler):\` besteht nur, wenn der Block diesen Fehler auslöst.
- \`setUp\` läuft vor jeder Testmethode, damit sich Tests nicht gegenseitig stören.
- \`unittest.main()\` führt alle Tests aus und gibt einen Bericht aus. Im Terminal macht \`python -m unittest\` dasselbe mit deinen Testdateien.`,
        },
        task: {
            en: "The class `Cart` exists. `add(name, price, quantity=1)` puts an item in; a negative price or a quantity below `1` raises `ValueError`. `total()` is the sum of price times quantity, `count()` the number of pieces. Write a `unittest.TestCase` class whose tests all pass for `Cart` and fail for a broken version of it. Do not define `Cart` yourself.",
            de: "Die Klasse `Cart` gibt es schon. `add(name, price, quantity=1)` legt einen Artikel hinein; ein negativer Preis oder eine Menge unter `1` löst `ValueError` aus. `total()` ist die Summe aus Preis mal Menge, `count()` die Anzahl der Stücke. Schreibe eine `unittest.TestCase`-Klasse, deren Tests bei `Cart` alle bestehen und bei einer fehlerhaften Version fehlschlagen. Definiere `Cart` nicht selbst.",
        },
        starter: m`import unittest


class CartTest(unittest.TestCase):
    def setUp(self):
        self.cart = Cart()

    def test_new_cart_is_empty(self):
        self.assertEqual(self.cart.total(), 0)

    # ${L("add tests for `total()`, `count()` and both errors", "ergänze Tests für `total()`, `count()` und beide Fehler")}
`,
        solution: py`import unittest


class CartTest(unittest.TestCase):
    def setUp(self):
        self.cart = Cart()

    def test_new_cart_is_empty(self):
        self.assertEqual(self.cart.total(), 0)
        self.assertEqual(self.cart.count(), 0)

    def test_total_and_count_use_the_quantity(self):
        self.cart.add("tea", 2, 3)
        self.cart.add("cake", 5)
        self.assertEqual(self.cart.total(), 11)
        self.assertEqual(self.cart.count(), 4)

    def test_negative_price(self):
        with self.assertRaises(ValueError):
            self.cart.add("tea", -1)

    def test_quantity_below_one(self):
        with self.assertRaises(ValueError):
            self.cart.add("tea", 2, 0)
`,
        rules: [
            {
                pattern: String.raw`\bTestCase\b`,
                message: {
                    en: "Write the tests in a class based on `unittest.TestCase`.",
                    de: "Schreibe die Tests in eine Klasse auf Basis von `unittest.TestCase`.",
                },
            },
        ],
        tests: [
            { setup: cartTests(), call: "check_correct_code()" },
            {
                setup: cartTests(CART.replace("price * quantity for", "price for")),
                call: "check_broken_code()",
            },
            { hidden: true, setup: cartTests(CART.replace("price < 0", "price < -100")), call: "check_broken_code()" },
            { hidden: true, setup: cartTests(CART.replace("quantity < 1", "quantity < 0")), call: "check_broken_code()" },
            {
                hidden: true,
                setup: cartTests(
                    CART.replace("sum(quantity for name, price, quantity in self.items)", "len(self.items)"),
                ),
                call: "check_broken_code()",
            },
        ],
        hint: {
            en: "Add something with a quantity above 1 and check `total()` and `count()`. Then one `assertRaises` for a negative price and one for the quantity `0`.",
            de: "Lege etwas mit einer Menge über 1 hinein und prüfe `total()` und `count()`. Dann je ein `assertRaises` für einen negativen Preis und für die Menge `0`.",
        },
    },
    {
        id: "async-await-basics",
        title: { en: "async and await", de: "async und await" },
        lesson: {
            en: `Programs often wait: for a server, a file, a timer. **asyncio** lets Python do other work during such waits. It starts with \`async def\`, which makes a **coroutine function**:

\`\`\`python
import asyncio

async def greet(name):
    await asyncio.sleep(1)      # stands for a slow request
    return f"Hello, {name}"

async def main():
    text = await greet("Ada")
    print(text)

asyncio.run(main())             # Hello, Ada
\`\`\`

- Calling \`greet("Ada")\` runs nothing yet. It only creates a **coroutine** object.
- \`await\` runs it and hands you the result. While it waits, other coroutines may run.
- \`await\` is only allowed inside \`async def\`.
- \`asyncio.run(main())\` starts everything from normal code, usually once per program.

If you forget \`await\`, you get the coroutine instead of the result, and Python warns that it "was never awaited".

In this app, sleeping is skipped: the clock of asyncio jumps ahead, so nothing really waits. Order and results are the same as on your computer.`,
            de: `Programme warten oft: auf einen Server, eine Datei, einen Timer. Mit **asyncio** kann Python in solchen Wartezeiten andere Arbeit erledigen. Es beginnt mit \`async def\`, das eine **Coroutine-Funktion** erzeugt:

\`\`\`python
import asyncio

async def greet(name):
    await asyncio.sleep(1)      # steht für eine langsame Anfrage
    return f"Hallo, {name}"

async def main():
    text = await greet("Ada")
    print(text)

asyncio.run(main())             # Hallo, Ada
\`\`\`

- Der Aufruf \`greet("Ada")\` führt noch nichts aus. Er erzeugt nur ein **Coroutine**-Objekt.
- \`await\` führt es aus und gibt dir das Ergebnis. Während es wartet, dürfen andere Coroutinen laufen.
- \`await\` ist nur innerhalb von \`async def\` erlaubt.
- \`asyncio.run(main())\` startet alles aus normalem Code, meist einmal pro Programm.

Vergisst du \`await\`, bekommst du die Coroutine statt des Ergebnisses, und Python warnt, sie sei „never awaited“.

In dieser App wird das Warten übersprungen: Die Uhr von asyncio springt vor, es wartet also nichts wirklich. Reihenfolge und Ergebnisse sind dieselben wie auf deinem Rechner.`,
        },
        task: {
            en: "The coroutine function `fetch_price(item)` exists: it takes a moment and returns the price of the item. Write the coroutine function `total_price(items)` that awaits the price of every item in the list and returns the sum.",
            de: "Die Coroutine-Funktion `fetch_price(item)` gibt es schon: Sie braucht einen Moment und gibt den Preis des Artikels zurück. Schreibe die Coroutine-Funktion `total_price(items)`, die auf den Preis jedes Artikels der Liste wartet (`await`) und die Summe zurückgibt.",
        },
        starter: m`import asyncio


async def total_price(items):
    total = 0
    # ${L("await `fetch_price(item)` for every item and add it up", "warte mit `await` auf `fetch_price(item)` für jeden Artikel und addiere")}
    return total


print(asyncio.run(total_price(["tea", "cake"])))
`,
        solution: py`import asyncio


async def total_price(items):
    total = 0
    for item in items:
        total += await fetch_price(item)
    return total


print(asyncio.run(total_price(["tea", "cake"])))
`,
        rules: [
            {
                pattern: String.raw`\basync\s+def\s+total_price\b`,
                message: { en: "Define `total_price` with `async def`.", de: "Definiere `total_price` mit `async def`." },
            },
            { pattern: String.raw`\bawait\b`, message: { en: "Use `await`.", de: "Benutze `await`." } },
        ],
        tests: [
            { setup: PRICE_SETUP, call: "asyncio.run(total_price(['tea', 'cake']))" },
            { setup: PRICE_SETUP, call: "asyncio.run(total_price(['coffee']))" },
            { hidden: true, setup: PRICE_SETUP, call: "asyncio.run(total_price([]))" },
            {
                hidden: true,
                setup: PRICE_SETUP,
                call: "asyncio.run(total_price(['juice', 'juice', 'tea', 'coffee', 'cake']))",
            },
        ],
        hint: {
            en: "A normal `for` loop works inside `async def`. Write `await` in front of `fetch_price(item)`, then add the result.",
            de: "Eine normale `for`-Schleife funktioniert auch in `async def`. Schreibe `await` vor `fetch_price(item)` und addiere dann das Ergebnis.",
        },
    },
    {
        id: "async-gather",
        title: { en: "Running coroutines together", de: "Coroutinen gleichzeitig ausführen" },
        lesson: {
            en: `Awaiting one coroutine after the other adds up the waiting: three requests of one second take three seconds. \`asyncio.gather\` runs them **concurrently**: the waits overlap, so all three take one second.

\`\`\`python
import asyncio

async def job(name, seconds):
    await asyncio.sleep(seconds)
    print("done", name)
    return name

async def main():
    results = await asyncio.gather(job("a", 2), job("b", 1))
    print(results)

asyncio.run(main())
# done b
# done a
# ['a', 'b']
\`\`\`

- The results come in the order of the **arguments**, not in the order the jobs finish.
- For a list of coroutines, unpack it with a star: \`await asyncio.gather(*coroutines)\`.
- Only one coroutine runs at a time. They switch at \`await\`, so \`time.sleep\` would block them all: use \`asyncio.sleep\`.
- \`asyncio.TaskGroup\` does a similar job and cancels the other tasks when one fails.

\`asyncio.get_running_loop().time()\` is the clock of the event loop; the tests use it to check how long you took.`,
            de: `Wartest du auf eine Coroutine nach der anderen, addiert sich das Warten: Drei Anfragen von je einer Sekunde dauern drei Sekunden. \`asyncio.gather\` führt sie **nebenläufig** aus: Die Wartezeiten überlappen, alle drei dauern also eine Sekunde.

\`\`\`python
import asyncio

async def job(name, seconds):
    await asyncio.sleep(seconds)
    print("fertig", name)
    return name

async def main():
    results = await asyncio.gather(job("a", 2), job("b", 1))
    print(results)

asyncio.run(main())
# fertig b
# fertig a
# ['a', 'b']
\`\`\`

- Die Ergebnisse kommen in der Reihenfolge der **Argumente**, nicht in der Reihenfolge, in der die Jobs fertig werden.
- Eine Liste von Coroutinen packst du mit einem Stern aus: \`await asyncio.gather(*coroutines)\`.
- Es läuft immer nur eine Coroutine. Gewechselt wird bei \`await\`, deshalb würde \`time.sleep\` alle blockieren: Nimm \`asyncio.sleep\`.
- \`asyncio.TaskGroup\` macht etwas Ähnliches und bricht die anderen Tasks ab, wenn einer scheitert.

\`asyncio.get_running_loop().time()\` ist die Uhr der Ereignisschleife; damit prüfen die Tests, wie lange du gebraucht hast.`,
        },
        task: {
            en: "The coroutine function `download(name, seconds)` exists: it takes `seconds` and returns the content. Write the coroutine function `download_all(files)` for a list of `(name, seconds)` tuples. It runs all downloads at the same time and returns the contents in the order of `files`.",
            de: "Die Coroutine-Funktion `download(name, seconds)` gibt es schon: Sie braucht `seconds` Sekunden und gibt den Inhalt zurück. Schreibe die Coroutine-Funktion `download_all(files)` für eine Liste von `(name, seconds)`-Tupeln. Sie führt alle Downloads gleichzeitig aus und gibt die Inhalte in der Reihenfolge von `files` zurück.",
        },
        starter: m`import asyncio


async def download_all(files):
    results = []
    # ${L("this downloads one file after the other: run them all at once", "so wird eine Datei nach der anderen geladen: führe alle auf einmal aus")}
    for name, seconds in files:
        results.append(await download(name, seconds))
    return results
`,
        solution: py`import asyncio


async def download_all(files):
    return await asyncio.gather(*[download(name, seconds) for name, seconds in files])
`,
        tests: [
            { setup: DOWNLOAD_SETUP, call: "timed([('a', 3), ('b', 2)])" },
            { setup: DOWNLOAD_SETUP, call: "timed([('logo', 1), ('video', 8), ('page', 2)])" },
            { hidden: true, setup: DOWNLOAD_SETUP, call: "timed([])" },
            { hidden: true, setup: DOWNLOAD_SETUP, call: "timed([('solo', 4)])" },
            {
                hidden: true,
                setup: DOWNLOAD_SETUP,
                call: "timed([('x', 5), ('y', 0), ('z', 5), ('x', 1), ('w', 3)])",
            },
        ],
        hint: {
            en: "Build one coroutine per tuple, without awaiting it, and hand them all to `await asyncio.gather(*...)`.",
            de: "Baue pro Tupel eine Coroutine, ohne auf sie zu warten, und gib alle an `await asyncio.gather(*...)`.",
        },
    },
    {
        id: "capstone-lru-cache-class",
        title: { en: "Capstone: an LRU cache", de: "Abschluss: ein LRU-Cache" },
        lesson: {
            en: `Time to combine your tools. A **least recently used** (LRU) cache keeps at most \`capacity\` entries. When it is full, adding a new key evicts the entry that was used longest ago. Reading or writing an entry makes it the most recent one.

\`collections.OrderedDict\` is made for this: it remembers insertion order and can move a key to the end.

\`\`\`python
from collections import OrderedDict

d = OrderedDict(a=1, b=2, c=3)
d.move_to_end("a")          # order: b, c, a
d.popitem(last=False)       # removes the oldest: ('b', 2)
\`\`\`

Dunder methods make your class feel built in: \`__len__\` for \`len(cache)\`, \`__contains__\` for \`key in cache\`. Watch out: \`in\` should only look, not count as a use.

Validate arguments early: a cache without room makes no sense, so reject it in \`__init__\` with a clear error.`,
            de: `Zeit, deine Werkzeuge zu kombinieren. Ein **Least-Recently-Used**-Cache (LRU) hält höchstens \`capacity\` Einträge. Ist er voll, verdrängt ein neuer Schlüssel den Eintrag, der am längsten nicht benutzt wurde. Lesen oder Schreiben macht einen Eintrag zum neuesten.

\`collections.OrderedDict\` ist dafür gemacht: Es merkt sich die Einfügereihenfolge und kann einen Schlüssel ans Ende schieben.

\`\`\`python
from collections import OrderedDict

d = OrderedDict(a=1, b=2, c=3)
d.move_to_end("a")          # Reihenfolge: b, c, a
d.popitem(last=False)       # entfernt den ältesten: ('b', 2)
\`\`\`

Dunder-Methoden lassen deine Klasse eingebaut wirken: \`__len__\` für \`len(cache)\`, \`__contains__\` für \`key in cache\`. Achtung: \`in\` soll nur nachsehen und nicht als Benutzung zählen.

Prüfe Argumente früh: Ein Cache ohne Platz ergibt keinen Sinn, also weise ihn in \`__init__\` mit einer klaren Fehlermeldung ab.`,
        },
        task: {
            en: "Write the class `LRUCache(capacity)`. `capacity < 1` raises `ValueError`. Methods: `put(key, value)` (insert or update the entry, which makes it the most recent one, then evict the least recently used entry if over capacity), `get(key, default=None)` (a hit makes the key most recent), `keys()` (list from least to most recently used). Support `len(cache)` and `key in cache` (which does not count as a use).",
            de: "Schreibe die Klasse `LRUCache(capacity)`. `capacity < 1` löst `ValueError` aus. Methoden: `put(key, value)` (einfügen oder aktualisieren, der Eintrag wird damit zum neuesten; danach den am längsten ungenutzten Eintrag verdrängen, falls die Kapazität überschritten ist), `get(key, default=None)` (ein Treffer macht den Schlüssel zum neuesten), `keys()` (Liste der Schlüssel, vom am längsten ungenutzten bis zum zuletzt benutzten). Unterstütze `len(cache)` und `key in cache` (zählt nicht als Benutzung).",
        },
        starter: m`from collections import OrderedDict


class LRUCache:
    def __init__(self, capacity):
        # ${L("reject `capacity < 1` with `ValueError`, keep an `OrderedDict`", "weise `capacity < 1` mit `ValueError` ab, halte ein `OrderedDict`")}
        pass

    # ${L("add `put`, `get`, `keys`, `__len__` and `__contains__`", "ergänze `put`, `get`, `keys`, `__len__` und `__contains__`")}
`,
        solution: py`from collections import OrderedDict


class LRUCache:
    def __init__(self, capacity):
        if capacity < 1:
            raise ValueError("capacity must be at least 1")
        self.capacity = capacity
        self._data = OrderedDict()

    def put(self, key, value):
        self._data[key] = value
        self._data.move_to_end(key)
        if len(self._data) > self.capacity:
            self._data.popitem(last=False)

    def get(self, key, default=None):
        if key not in self._data:
            return default
        self._data.move_to_end(key)
        return self._data[key]

    def keys(self):
        return list(self._data)

    def __len__(self):
        return len(self._data)

    def __contains__(self, key):
        return key in self._data
`,
        tests: [
            {
                call: "(lambda c: (c.put('a', 1), c.put('b', 2), c.get('a'), c.put('c', 3) and None, c.keys(), len(c), 'b' in c)[2:])(LRUCache(2))",
            },
            {
                call: "(lambda c: (c.put('x', 1), c.put('y', 2), c.put('z', 3), c.keys(), c.get('x', 'gone'))[3:])(LRUCache(2))",
            },
            {
                hidden: true,
                call: "(lambda c: (c.put('a', 1), c.put('b', 2), c.put('a', 10), c.put('c', 3), c.keys(), c.get('a'))[4:])(LRUCache(2))",
            },
            {
                hidden: true,
                call: "(lambda c: (c.put('a', 1), c.put('b', 2), 'a' in c, c.put('c', 3) and None, c.keys())[2:])(LRUCache(2))",
            },
            {
                hidden: true,
                call: "(lambda c: (c.put(1, 'one'), c.put(2, 'two'), c.keys(), len(c), c.get(1)))(LRUCache(1))[2:]",
            },
            {
                hidden: true,
                setup:
                    'def make(capacity):\n    try:\n        return LRUCache(capacity)\n    except ValueError:\n        return "ValueError"',
                call: "[make(0), make(-5), type(make(1)).__name__]",
            },
            {
                hidden: true,
                call: "(lambda c: (c.get('nope'), c.get('nope', 0), c.keys(), len(c)))(LRUCache(3))",
            },
        ],
        hint: {
            en: "Keep an `OrderedDict`. In `put` and in a successful `get` call `move_to_end(key)`; evict with `popitem(last=False)` when `len(...) > capacity`.",
            de: "Halte ein `OrderedDict`. Rufe in `put` und in einem erfolgreichen `get` `move_to_end(key)` auf; verdränge mit `popitem(last=False)`, wenn `len(...) > capacity`.",
        },
    },
];
