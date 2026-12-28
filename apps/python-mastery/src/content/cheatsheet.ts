import { L, same } from "@mastery/i18n/text";
import type { CheatGroup } from "@mastery/app/cheatsheet";

/** The Python cheat sheet: what the three courses teach, to look up while coding. */
export const CHEAT_GROUPS: readonly CheatGroup[] = [
    {
        id: "basics",
        title: L("Basics", "Grundlagen"),
        entries: [
            {
                id: "print-input",
                name: "print() / input()",
                summary: L("Show something, ask something. `input()` always returns text.", "Etwas ausgeben, etwas fragen. `input()` liefert immer Text."),
                syntax: 'print(*values, sep=" ", end="\\n")',
                parts: [
                    ["sep", L("Put this between the values", "Steht zwischen den Werten")],
                    ["end", L("Put this after the last value", "Steht hinter dem letzten Wert")],
                ],
                examples: [
                    ['print("a", "b", sep="-")', L("Prints `a-b`", "Gibt `a-b` aus")],
                    ['age = int(input("Age? "))', L("Turn the answer into a number", "Die Antwort in eine Zahl verwandeln")],
                ],
            },
            {
                id: "numbers",
                name: "+ - * / // % **",
                summary: L("Arithmetic. `/` always gives a float, `//` rounds down.", "Rechnen. `/` liefert immer eine Kommazahl, `//` rundet ab."),
                parts: [
                    ["//", L("Floor division: `7 // 2` is 3", "Ganzzahldivision: `7 // 2` ist 3")],
                    ["%", L("Remainder: `7 % 2` is 1", "Rest: `7 % 2` ist 1")],
                    ["**", L("Power: `2 ** 3` is 8", "Potenz: `2 ** 3` ist 8")],
                ],
                examples: [
                    ["round(3.14159, 2)", same("3.14")],
                    ["divmod(17, 5)", L("`(3, 2)`: quotient and remainder", "`(3, 2)`: Quotient und Rest")],
                ],
            },
            {
                id: "f-strings",
                name: L("f-strings", "f-Strings"),
                summary: L("Put values into text. Anything in braces is evaluated.", "Werte in Text einsetzen. Alles in geschweiften Klammern wird ausgewertet."),
                syntax: 'f"text {expression:format}"',
                parts: [
                    [":.2f", L("Two decimals", "Zwei Nachkommastellen")],
                    [":>8", L("Right-align in 8 characters", "Rechtsbündig auf 8 Zeichen")],
                    [":,", L("Thousands separator", "Tausendertrennzeichen")],
                ],
                examples: [
                    ['f"{price:.2f} EUR"', same("12.50 EUR")],
                    ['f"{name=}"', L("Prints `name='Ada'` (handy for debugging)", "Gibt `name='Ada'` aus (praktisch zum Debuggen)")],
                ],
            },
            {
                id: "if-elif-else",
                name: "if / elif / else",
                summary: L("Choose a branch. Only the first true one runs.", "Einen Zweig wählen. Nur der erste wahre läuft."),
                syntax: "if a:\n    ...\nelif b:\n    ...\nelse:\n    ...",
                parts: [
                    ["and or not", L("Combine conditions", "Bedingungen verknüpfen")],
                    ["in", L("Is it inside? `'a' in 'cat'`", "Ist es enthalten? `'a' in 'cat'`")],
                ],
                examples: [["label = 'adult' if age >= 18 else 'minor'", L("A one-line choice", "Eine Auswahl in einer Zeile")]],
            },
            {
                id: "loops",
                name: "for / while",
                summary: L("Repeat. `for` walks over things, `while` repeats until a condition fails.", "Wiederholen. `for` läuft über Dinge, `while` wiederholt, bis eine Bedingung nicht mehr stimmt."),
                parts: [
                    ["range(n)", L("0 up to `n - 1`", "0 bis `n - 1`")],
                    ["break", L("Leave the loop now", "Die Schleife sofort verlassen")],
                    ["continue", L("Skip to the next round", "Zur nächsten Runde springen")],
                ],
                examples: [
                    ["for i in range(1, 4):\n    print(i)", L("Prints 1, 2, 3", "Gibt 1, 2, 3 aus")],
                    ["while n > 0:\n    n -= 1", L("Counts down to 0", "Zählt bis 0 herunter")],
                ],
            },
            {
                id: "string-methods",
                name: L("str methods", "str-Methoden"),
                summary: L("Strings are immutable: every method returns a new string.", "Strings sind unveränderlich: jede Methode liefert einen neuen String."),
                parts: [
                    ["upper() lower()", L("Change case", "Groß-/Kleinschreibung ändern")],
                    ["strip()", L("Cut whitespace at both ends", "Leerraum an beiden Enden entfernen")],
                    ["split(sep) / sep.join(list)", L("Text to list and back", "Text zu Liste und zurück")],
                    ["replace(a, b)", L("Replace every `a` with `b`", "Jedes `a` durch `b` ersetzen")],
                    ["startswith() endswith()", L("Check the edges", "Anfang und Ende prüfen")],
                ],
                examples: [
                    ['" a b ".strip().split()', same("['a', 'b']")],
                    ['"-".join(["a", "b"])', same("'a-b'")],
                ],
            },
            {
                id: "conversion",
                name: "int() / float() / str()",
                summary: L("Change the type of a value. Text and numbers never mix on their own.", "Den Typ eines Werts ändern. Text und Zahlen mischen sich nie von allein."),
                parts: [
                    ["int(x)", L("A whole number; cuts off the decimals of a float", "Eine ganze Zahl; schneidet die Nachkommastellen eines Floats ab")],
                    ["float(x)", L("A decimal number", "Eine Dezimalzahl")],
                    ["str(x)", L("Text", "Text")],
                ],
                examples: [
                    ['int("12") + 1', same("13")],
                    ['"Age: " + str(36)', same("'Age: 36'")],
                ],
            },
            {
                id: "slicing",
                name: "s[i] / s[a:b:step]",
                summary: L("Pick characters or items by position. Works on strings, lists and tuples.", "Zeichen oder Elemente nach Position herausgreifen. Geht bei Strings, Listen und Tupeln."),
                parts: [
                    ["s[0] s[-1]", L("First and last", "Erstes und letztes")],
                    ["s[a:b]", L("From `a` up to, not including, `b`", "Ab `a` bis ausschließlich `b`")],
                    ["s[::-1]", L("Backwards", "Rückwärts")],
                ],
                examples: [['"Python"[1:4]', same("'yth'")]],
            },
        ],
    },
    {
        id: "collections",
        title: L("Collections", "Sammlungen"),
        entries: [
            {
                id: "lists",
                name: "list",
                summary: L("An ordered, changeable collection.", "Eine geordnete, veränderbare Sammlung."),
                parts: [
                    ["append(x)", L("Add at the end", "Hinten anfügen")],
                    ["pop(i=-1)", L("Remove and return an item", "Element entfernen und zurückgeben")],
                    ["sort(key=...)", L("Sort in place", "An Ort und Stelle sortieren")],
                    ["xs[a:b:step]", L("Slice: from `a` up to, not including, `b`", "Ausschnitt: ab `a` bis ausschließlich `b`")],
                ],
                examples: [
                    ["xs[::-1]", L("A reversed copy", "Eine umgekehrte Kopie")],
                    ["sorted(xs, key=len, reverse=True)", L("A new list, longest first", "Eine neue Liste, längste zuerst")],
                ],
            },
            {
                id: "dicts",
                name: "dict",
                summary: L("Keys to values. Look up in constant time.", "Schlüssel zu Werten. Nachschlagen geht in konstanter Zeit."),
                parts: [
                    ["d[key]", L("Value, or `KeyError` if missing", "Wert, oder `KeyError` wenn er fehlt")],
                    ["d.get(key, default)", L("Value, or the default", "Wert, oder der Standardwert")],
                    ["d.items()", L("Pairs of (key, value)", "Paare aus (Schlüssel, Wert)")],
                    ["d.setdefault(key, v)", L("Insert `v` only if key is missing", "`v` nur einsetzen, wenn der Schlüssel fehlt")],
                ],
                examples: [
                    ["for name, score in scores.items():\n    print(name, score)", L("Walk over keys and values", "Über Schlüssel und Werte laufen")],
                    ["counts[w] = counts.get(w, 0) + 1", L("Count things", "Dinge zählen")],
                ],
            },
            {
                id: "tuples-sets",
                name: "tuple / set",
                summary: L("A tuple is a fixed list. A set holds each item once.", "Ein Tupel ist eine feste Liste. Ein Set enthält jedes Element nur einmal."),
                parts: [
                    ["a, b = pair", L("Unpack a tuple", "Ein Tupel auspacken")],
                    ["a | b", L("Union of two sets", "Vereinigung zweier Sets")],
                    ["a & b", L("Items in both", "Elemente in beiden")],
                    ["a - b", L("Items in `a` but not in `b`", "Elemente in `a`, aber nicht in `b`")],
                ],
                examples: [
                    ["x, *rest = [1, 2, 3]", L("`x` is 1, `rest` is `[2, 3]`", "`x` ist 1, `rest` ist `[2, 3]`")],
                    ["len(set(words))", L("How many different words", "Wie viele verschiedene Wörter")],
                ],
            },
            {
                id: "comprehensions",
                name: L("comprehensions", "Comprehensions"),
                summary: L("Build a list, dict or set from a loop in one line.", "Eine Liste, ein Dict oder ein Set in einer Zeile aus einer Schleife bauen."),
                syntax: "[expr for x in items if condition]",
                examples: [
                    ["[n * n for n in range(5) if n % 2 == 0]", same("[0, 4, 16]")],
                    ["{w: len(w) for w in words}", L("A dict of word to length", "Ein Dict von Wort zu Länge")],
                    ["{c for c in text}", L("A set of the characters", "Ein Set der Zeichen")],
                ],
            },
            {
                id: "enumerate-zip",
                name: "enumerate / zip / map / filter",
                summary: L("Iterate smarter. These are lazy: wrap in `list()` to see all.", "Schlauer iterieren. Sie sind faul: mit `list()` siehst du alles."),
                parts: [
                    ["enumerate(xs, 1)", L("Pairs of (position, item), counting from 1", "Paare aus (Position, Element), ab 1 gezählt")],
                    ["zip(a, b)", L("Walk two lists together", "Zwei Listen gemeinsam durchlaufen")],
                    ["any(...) all(...)", L("At least one / every item is true", "Mindestens ein / jedes Element ist wahr")],
                ],
                examples: [
                    ["for i, x in enumerate(xs, 1):\n    print(i, x)", L("Numbered output", "Nummerierte Ausgabe")],
                    ["dict(zip(keys, values))", L("Two lists into a dict", "Zwei Listen zu einem Dict")],
                ],
            },
            {
                id: "deque",
                name: "collections.deque",
                summary: L("A queue: fast to add and remove at both ends.", "Eine Warteschlange: an beiden Enden schnell hinzufügen und entfernen."),
                syntax: "from collections import deque\nqueue = deque([start])",
                parts: [
                    ["append(x)", L("Add at the back", "Hinten anhängen")],
                    ["popleft()", L("Take from the front", "Vorne herausnehmen")],
                ],
                examples: [["while queue:\n    node = queue.popleft()", L("The loop of a breadth-first search", "Die Schleife einer Breitensuche")]],
            },
        ],
    },
    {
        id: "functions-errors",
        title: L("Functions and errors", "Funktionen und Fehler"),
        entries: [
            {
                id: "functions",
                name: "def",
                summary: L("A named, reusable block. `return` hands a value back (otherwise `None`).", "Ein benannter, wiederverwendbarer Block. `return` gibt einen Wert zurück (sonst `None`)."),
                syntax: "def name(a, b=0, *args, **kwargs):\n    return a + b",
                parts: [
                    ["b=0", L("A default for when the caller leaves it out", "Ein Standardwert, wenn der Aufruf ihn weglässt")],
                    ["*args", L("Extra positional arguments, as a tuple", "Weitere Positionsargumente als Tupel")],
                    ["**kwargs", L("Extra keyword arguments, as a dict", "Weitere Schlüsselwortargumente als Dict")],
                ],
                examples: [
                    ["def stats(xs):\n    return min(xs), max(xs)", L("Return several values as a tuple", "Mehrere Werte als Tupel zurückgeben")],
                    ["sorted(people, key=lambda p: p['age'])", L("A lambda is a tiny nameless function", "Ein Lambda ist eine winzige namenlose Funktion")],
                ],
            },
            {
                id: "try-except",
                name: "try / except",
                summary: L("Handle an error where you can do something about it.", "Einen Fehler dort behandeln, wo du etwas dagegen tun kannst."),
                syntax: "try:\n    ...\nexcept ValueError as error:\n    ...\nelse:\n    ...\nfinally:\n    ...",
                parts: [
                    ["else", L("Runs only when nothing was raised", "Läuft nur, wenn nichts ausgelöst wurde")],
                    ["finally", L("Always runs, for cleanup", "Läuft immer, zum Aufräumen")],
                    ["raise", L("Raise an error yourself (or re-raise inside `except`)", "Selbst einen Fehler auslösen (oder in `except` erneut auslösen)")],
                ],
                examples: [
                    ['try:\n    n = int(text)\nexcept ValueError:\n    n = 0', L("Fall back when the text is not a number", "Rückfall, wenn der Text keine Zahl ist")],
                    ['raise ValueError("age must be positive")', L("Reject bad input", "Falsche Eingabe zurückweisen")],
                ],
            },
            {
                id: "files-json",
                name: L("files and JSON", "Dateien und JSON"),
                summary: L("Read and write text; turn data into text and back.", "Text lesen und schreiben; Daten in Text verwandeln und zurück."),
                parts: [
                    ["open(path, 'r' | 'w' | 'a')", L("Read, write (replaces), append", "Lesen, Schreiben (ersetzt), Anhängen")],
                    ["json.dumps(x) / json.loads(s)", L("Python to JSON text and back", "Python zu JSON-Text und zurück")],
                ],
                examples: [
                    ["with open('notes.txt') as f:\n    lines = f.read().splitlines()", L("The file closes by itself", "Die Datei schließt sich von selbst")],
                    ["json.dumps(data, indent=2)", L("Readable JSON", "Lesbares JSON")],
                ],
            },
            {
                id: "regex",
                name: "re",
                summary: L("Find patterns in text.", "Muster in Text finden."),
                parts: [
                    ["re.search(p, s)", L("First match or `None`", "Erster Treffer oder `None`")],
                    ["re.findall(p, s)", L("All matches as a list", "Alle Treffer als Liste")],
                    ["re.sub(p, new, s)", L("Replace matches", "Treffer ersetzen")],
                    ["\\d \\w \\s", L("A digit, a word character, whitespace", "Eine Ziffer, ein Wortzeichen, Leerraum")],
                ],
                examples: [
                    ["re.findall(r'\\d+', 'a1 b22')", same("['1', '22']")],
                    ["re.sub(r'\\s+', ' ', text)", L("Collapse whitespace", "Leerraum zusammenfassen")],
                ],
            },
        ],
    },
    {
        id: "classes",
        title: L("Classes", "Klassen"),
        entries: [
            {
                id: "classes-basics",
                name: "class",
                summary: L("Bundle data and the functions that work on it.", "Daten und die Funktionen, die damit arbeiten, bündeln."),
                syntax: "class Name:\n    def __init__(self, x):\n        self.x = x",
                parts: [
                    ["__init__", L("Runs when you create an object", "Läuft, wenn du ein Objekt erzeugst")],
                    ["__repr__ / __str__", L("How it prints for developers / users", "Wie es für Entwickler / Nutzer ausgegeben wird")],
                    ["__eq__ __lt__ __len__", L("Make `==`, `<` and `len()` work", "Damit funktionieren `==`, `<` und `len()`")],
                ],
                examples: [
                    ["class Dog(Animal):\n    def speak(self):\n        return super().speak() + '!'", L("Inherit and extend", "Erben und erweitern")],
                    ["@classmethod\ndef from_text(cls, text): ...", L("An alternative constructor", "Ein alternativer Konstruktor")],
                ],
            },
            {
                id: "dataclass",
                name: "@dataclass",
                summary: L("A class that is mostly data: `__init__`, `__repr__` and `==` come for free.", "Eine Klasse, die vor allem Daten ist: `__init__`, `__repr__` und `==` gibt es gratis."),
                syntax: "@dataclass\nclass Point:\n    x: float\n    y: float = 0.0",
                parts: [
                    ["frozen=True", L("Make instances immutable", "Instanzen unveränderlich machen")],
                    ["field(default_factory=list)", L("A fresh mutable default per object", "Ein frischer veränderlicher Standardwert pro Objekt")],
                ],
                examples: [["Point(1, 2) == Point(1, 2)", L("`True`: compared by value", "`True`: nach Wert verglichen")]],
            },
            {
                id: "property",
                name: "@property",
                summary: L("Look like an attribute, run like a function.", "Wie ein Attribut aussehen, wie eine Funktion laufen."),
                syntax: "@property\ndef area(self):\n    return self.w * self.h",
                examples: [["@area.setter\ndef area(self, value): ...", L("Run code when someone assigns", "Code ausführen, wenn jemand zuweist")]],
            },
        ],
    },
    {
        id: "pro",
        title: L("Pro tools", "Profi-Werkzeuge"),
        entries: [
            {
                id: "decorators",
                name: L("decorators", "Decorators"),
                summary: L("A function that wraps a function. `@d` above `def f` means `f = d(f)`.", "Eine Funktion, die eine Funktion umhüllt. `@d` über `def f` heißt `f = d(f)`."),
                syntax: "def logged(fn):\n    @functools.wraps(fn)\n    def wrapper(*args, **kwargs):\n        return fn(*args, **kwargs)\n    return wrapper",
                parts: [["functools.wraps", L("Keep the wrapped function's name and docstring", "Name und Docstring der umhüllten Funktion behalten")]],
                examples: [["@lru_cache(maxsize=None)\ndef fib(n): ...", L("Memoize: remember results by arguments", "Memoization: Ergebnisse je Argumenten merken")]],
            },
            {
                id: "generators",
                name: "yield",
                summary: L("A function that hands out values one at a time, lazily.", "Eine Funktion, die Werte einzeln und faul herausgibt."),
                syntax: "def count_up(n):\n    for i in range(n):\n        yield i",
                parts: [
                    ["next(gen)", L("Get the next value (`StopIteration` at the end)", "Den nächsten Wert holen (am Ende `StopIteration`)")],
                    ["(x for x in xs)", L("A generator expression", "Ein Generatorausdruck")],
                ],
                examples: [["sum(x * x for x in range(10))", L("No list is built", "Es wird keine Liste gebaut")]],
            },
            {
                id: "context-managers",
                name: "with",
                summary: L("Set something up and always tear it down.", "Etwas einrichten und immer wieder abbauen."),
                syntax: "@contextmanager\ndef opened():\n    setup()\n    try:\n        yield\n    finally:\n        teardown()",
                examples: [["with opened():\n    ...", L("`teardown()` runs even after an error", "`teardown()` läuft auch nach einem Fehler")]],
            },
            {
                id: "match",
                name: "match / case",
                summary: L("Pattern matching: compare the shape of data.", "Mustervergleich: die Form von Daten vergleichen."),
                syntax: "match command:\n    case [\"go\", direction]:\n        ...\n    case _:\n        ...",
                parts: [
                    ["case _", L("The catch-all", "Der Auffangfall")],
                    ["case Point(x=0)", L("Match an object by attributes", "Ein Objekt nach Attributen vergleichen")],
                ],
                examples: [['match status:\n    case 200 | 201:\n        print("ok")', L("Several values in one case", "Mehrere Werte in einem Fall")]],
            },
            {
                id: "typing",
                name: L("type hints", "Type Hints"),
                summary: L("Annotations for readers and tools. Python does not enforce them.", "Annotationen für Leser und Werkzeuge. Python erzwingt sie nicht."),
                syntax: "def total(xs: list[int], tax: float = 0.0) -> float: ...",
                parts: [
                    ["int | None", L("An `int` or nothing", "Ein `int` oder nichts")],
                    ["Protocol", L("Describe what an object can do, not what it is", "Beschreiben, was ein Objekt kann, nicht was es ist")],
                ],
                examples: [["names: dict[str, list[int]] = {}", L("A dict of lists", "Ein Dict aus Listen")]],
            },
            {
                id: "asyncio",
                name: "async / await",
                summary: L("Do other work while waiting. `await` only works inside `async def`.", "Während des Wartens anderes erledigen. `await` geht nur in `async def`."),
                syntax: "async def main():\n    value = await job()\n\nasyncio.run(main())",
                parts: [
                    ["asyncio.sleep(s)", L("Pause this coroutine only", "Nur diese Coroutine pausieren")],
                    ["asyncio.gather(*coros)", L("Run together; results in the order given", "Gemeinsam ausführen; Ergebnisse in der übergebenen Reihenfolge")],
                    ["asyncio.TaskGroup()", L("Run tasks together; one failure cancels the rest", "Tasks gemeinsam ausführen; scheitert einer, werden die anderen abgebrochen")],
                ],
                examples: [["a, b = await asyncio.gather(load(1), load(2))", L("Both waits overlap", "Beide Wartezeiten überlappen")]],
            },
            {
                id: "testing",
                name: "assert / unittest",
                summary: L("Check that your code does what it should.", "Prüfen, ob dein Code tut, was er soll."),
                syntax: "class SumTest(unittest.TestCase):\n    def test_sum(self):\n        self.assertEqual(sum([1, 2]), 3)",
                parts: [
                    ["assert x == y", L("Raise `AssertionError` when false", "Löst `AssertionError` aus, wenn falsch")],
                    ["assertRaises(Error)", L("The block must raise this error", "Der Block muss diesen Fehler auslösen")],
                    ["setUp()", L("Runs before every test method", "Läuft vor jeder Testmethode")],
                    ["python -m unittest", L("Run the tests from a terminal", "Die Tests im Terminal ausführen")],
                ],
                examples: [["def test_double():\n    assert double(4) == 8", L("A test in the style of pytest", "Ein Test im Stil von pytest")]],
            },
        ],
    },
];
