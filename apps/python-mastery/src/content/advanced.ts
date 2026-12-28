import { L, m, same } from "@mastery/i18n/text";

import type { PythonLevel } from "./types";

/**
 * Python Advanced: comprehensions, the standard library, exceptions and classes.
 * Level ids are never renamed (saves and accounts key on them); add a level instead.
 */
export const ADVANCED_LEVELS: readonly PythonLevel[] = [
    {
        id: "comp-list",
        title: { en: "List comprehensions", de: "List Comprehensions" },
        lesson: {
            en: "A **list comprehension** builds a new list in a single line. It replaces the usual pattern of creating an empty list, looping and appending.\n\n```python\nsquares = [n * n for n in range(5)]   # [0, 1, 4, 9, 16]\n```\n\nAdd a condition at the end to keep only some items:\n\n```python\nevens = [n for n in range(10) if n % 2 == 0]\n```\n\nRead it as: \"give me `n` for every `n` in the range, if `n` is even\". The part before `for` is what goes into the new list, so it can be any expression, like `n * n` or `name.upper()`.",
            de: "Eine **List Comprehension** baut eine neue Liste in einer einzigen Zeile. Sie ersetzt das übliche Muster: leere Liste anlegen, durchlaufen und anhängen.\n\n```python\nsquares = [n * n for n in range(5)]   # [0, 1, 4, 9, 16]\n```\n\nMit einer Bedingung am Ende behältst du nur einen Teil der Elemente:\n\n```python\nevens = [n for n in range(10) if n % 2 == 0]\n```\n\nLies es so: „gib mir `n` für jedes `n` im Bereich, wenn `n` gerade ist“. Der Teil vor `for` landet in der neuen Liste, es kann also ein beliebiger Ausdruck sein, etwa `n * n` oder `name.upper()`.",
        },
        task: {
            en: "Write a function `even_squares(numbers)` that returns a list with the square of every even number in `numbers`, in the original order. Use a list comprehension.",
            de: "Schreibe eine Funktion `even_squares(numbers)`, die eine Liste mit dem Quadrat jeder geraden Zahl aus `numbers` zurückgibt, in der ursprünglichen Reihenfolge. Verwende eine List Comprehension.",
        },
        starter: m`# even_squares(numbers): ${L("squares of the even numbers, as a list comprehension", "Quadrate der geraden Zahlen, als List Comprehension")}\ndef even_squares(numbers):\n    pass\n`,
        solution: "def even_squares(numbers):\n    return [n * n for n in numbers if n % 2 == 0]\n",
        tests: [
            { call: "even_squares([1, 2, 3, 4, 5, 6])" },
            { call: "even_squares([7, 9])" },
            { call: "even_squares([])", hidden: true },
            { call: "even_squares([-2, 3, -4, 0])", hidden: true },
            { call: "even_squares([10, 11, 12, 13, 14])", hidden: true },
        ],
        rules: [
            { pattern: "\\[(?:[^\\[\\]]|\\[[^\\[\\]]*\\])*\\bfor\\b", message: { en: "Build the list with a list comprehension: `[... for ... in ...]`.", de: "Baue die Liste mit einer List Comprehension: `[... for ... in ...]`." } },
        ],
        hint: {
            en: "Start from `[n * n for n in numbers]` and add an `if` at the end that checks `n % 2 == 0`.",
            de: "Beginne mit `[n * n for n in numbers]` und hänge ein `if` an, das `n % 2 == 0` prüft.",
        },
    },
    {
        id: "comp-dict-set",
        title: { en: "Dict and set comprehensions", de: "Dict- und Set-Comprehensions" },
        lesson: {
            en: "Comprehensions also work for dictionaries and sets. Use curly braces. A **dict comprehension** has `key: value` before the `for`; a **set comprehension** has a single expression and drops duplicates automatically.\n\n```python\nwords = [\"tea\", \"coffee\", \"tea\"]\nlengths = {w: len(w) for w in words}    # {'tea': 3, 'coffee': 6}\nfirsts = {w[0] for w in words}          # {'t', 'c'}\n```\n\nA set has no order and no duplicates, which makes it ideal for \"which different values appear?\". An `if` at the end works here too:\n\n```python\nlong_words = {w: len(w) for w in words if len(w) > 3}\n```\n\nIf the same key appears twice in a dict comprehension, the later value wins.",
            de: "Comprehensions gibt es auch für Dictionaries und Sets. Du nutzt geschweifte Klammern. Eine **Dict-Comprehension** hat `key: value` vor dem `for`; eine **Set-Comprehension** hat nur einen Ausdruck und entfernt Duplikate automatisch.\n\n```python\nwords = [\"tea\", \"coffee\", \"tea\"]\nlengths = {w: len(w) for w in words}    # {'tea': 3, 'coffee': 6}\nfirsts = {w[0] for w in words}          # {'t', 'c'}\n```\n\nEin Set hat keine Reihenfolge und keine Duplikate, ideal für die Frage „welche verschiedenen Werte kommen vor?“. Ein `if` am Ende funktioniert auch hier:\n\n```python\nlong_words = {w: len(w) for w in words if len(w) > 3}\n```\n\nTaucht derselbe Schlüssel mehrfach auf, gewinnt der spätere Wert.",
        },
        task: {
            en: "Write `length_map(words)`, which returns a dict mapping each word to its length, and `distinct_lengths(words)`, which returns the **set** of different word lengths. Use a dict comprehension and a set comprehension.",
            de: "Schreibe `length_map(words)`, das ein Dict von jedem Wort auf seine Länge zurückgibt, und `distinct_lengths(words)`, das die **Menge** der verschiedenen Wortlängen zurückgibt. Verwende eine Dict- und eine Set-Comprehension.",
        },
        starter: m`# length_map(words): ${L("dict word -> length", "Dict Wort -> Länge")}\n# distinct_lengths(words): ${L("set of the different lengths", "Set der verschiedenen Längen")}\ndef length_map(words):\n    pass\n\ndef distinct_lengths(words):\n    pass\n`,
        solution: "def length_map(words):\n    return {w: len(w) for w in words}\n\ndef distinct_lengths(words):\n    return {len(w) for w in words}\n",
        tests: [
            { call: "length_map([\"tea\", \"coffee\", \"tea\"])" },
            { call: "sorted(distinct_lengths([\"a\", \"bb\", \"cc\", \"d\"]))" },
            { call: "length_map([])", hidden: true },
            { call: "sorted(distinct_lengths([]))", hidden: true },
            { call: "type(distinct_lengths([\"x\"])).__name__", hidden: true },
            { call: "length_map([\"kiwi\", \"fig\", \"plum\"])", hidden: true },
        ],
        rules: [
            { pattern: "\\{[^{}]*:[^{}]*\\bfor\\b", message: { en: "Build the dict with a dict comprehension: `{key: value for ...}`.", de: "Baue das Dict mit einer Dict-Comprehension: `{key: value for ...}`." } },
            { pattern: "\\{\\s*[^{}:]+\\bfor\\b[^{}:]*\\}", message: { en: "Build the set with a set comprehension: `{expression for ...}`.", de: "Baue das Set mit einer Set-Comprehension: `{ausdruck for ...}`." } },
        ],
        hint: {
            en: "Dict: `{w: len(w) for w in words}`. Set: the same idea without the key and the colon.",
            de: "Dict: `{w: len(w) for w in words}`. Set: dieselbe Idee ohne Schlüssel und Doppelpunkt.",
        },
    },
    {
        id: "tuples-unpacking",
        title: { en: "Tuples and unpacking", de: "Tupel und Entpacken" },
        lesson: {
            en: "A **tuple** is like a list that cannot be changed: `point = (3, 4)`. Functions often return several values as a tuple, and you can **unpack** it into separate variables in one step:\n\n```python\nx, y = (3, 4)\na, b = b, a                    # swap two variables\n\nfirst, *rest = [1, 2, 3, 4]    # first=1, rest=[2, 3, 4]\nhead, *mid, last = \"abcde\"     # 'a', ['b', 'c', 'd'], 'e'\n```\n\nThe variable with a star collects whatever is left over, always as a **list**. Returning `a, b` from a function is the same as returning the tuple `(a, b)`, and the caller can unpack it: `low, high = min_max(data)`.",
            de: "Ein **Tupel** ist wie eine Liste, die man nicht verändern kann: `point = (3, 4)`. Funktionen geben oft mehrere Werte als Tupel zurück, und du kannst es in einem Schritt in einzelne Variablen **entpacken**:\n\n```python\nx, y = (3, 4)\na, b = b, a                    # zwei Variablen tauschen\n\nfirst, *rest = [1, 2, 3, 4]    # first=1, rest=[2, 3, 4]\nhead, *mid, last = \"abcde\"     # 'a', ['b', 'c', 'd'], 'e'\n```\n\nDie Variable mit dem Stern sammelt alles, was übrig bleibt, immer als **Liste**. `return a, b` gibt dasselbe zurück wie das Tupel `(a, b)`, und der Aufrufer kann es entpacken: `low, high = min_max(data)`.",
        },
        task: {
            en: "Write `split_ends(items)` that returns a tuple `(first, middle, last)`: the first item, a **list** of everything in between, and the last item. `items` always has at least two elements. Use star unpacking.",
            de: "Schreibe `split_ends(items)`, das ein Tupel `(first, middle, last)` zurückgibt: das erste Element, eine **Liste** mit allem dazwischen und das letzte Element. `items` hat immer mindestens zwei Elemente. Verwende Star-Entpacken.",
        },
        starter: "# split_ends(items) -> (first, middle_list, last)\ndef split_ends(items):\n    pass\n",
        solution: "def split_ends(items):\n    first, *middle, last = items\n    return first, middle, last\n",
        tests: [
            { call: "split_ends([1, 2, 3, 4])" },
            { call: "split_ends([\"a\", \"b\"])" },
            { call: "split_ends([5, 6])", hidden: true },
            { call: "split_ends(\"hello\")", hidden: true },
            { call: "split_ends([[1], [2], [3]])", hidden: true },
            { call: "split_ends([True, None, 0.5, 7])", hidden: true },
        ],
        rules: [
            { pattern: "\\*\\s*\\w+\\s*,|,\\s*\\*\\s*\\w+", message: { en: "Use star unpacking, e.g. `first, *middle, last = items`.", de: "Verwende Star-Entpacken, z. B. `first, *middle, last = items`." } },
        ],
        hint: {
            en: "`first, *middle, last = items` does the whole split in one line.",
            de: "`first, *middle, last = items` erledigt die ganze Aufteilung in einer Zeile.",
        },
    },
    {
        id: "sets-operations",
        title: { en: "Sets and set operations", de: "Mengen und Mengenoperationen" },
        lesson: {
            en: "A **set** holds unique items in no particular order. `set([1, 2, 2, 3])` gives `{1, 2, 3}`, and checking `x in some_set` is very fast. Sets support operations known from maths class:\n\n```python\na = {1, 2, 3}\nb = {2, 3, 4}\na & b    # {2, 3}        in both (intersection)\na | b    # {1, 2, 3, 4}  in either (union)\na - b    # {1}           only in a (difference)\na ^ b    # {1, 4}        in exactly one of them\n```\n\nAn empty set is `set()`, because `{}` is an empty dict. Since a set has no order, wrap it in `sorted(...)` when you need a list in a predictable order. `set(some_list)` is also the quickest way to remove duplicates.",
            de: "Ein **Set** (eine Menge) enthält eindeutige Elemente ohne feste Reihenfolge. `set([1, 2, 2, 3])` ergibt `{1, 2, 3}`, und die Prüfung `x in some_set` ist sehr schnell. Mengen kennen die Operationen aus dem Mathe-Unterricht:\n\n```python\na = {1, 2, 3}\nb = {2, 3, 4}\na & b    # {2, 3}        in beiden (Schnittmenge)\na | b    # {1, 2, 3, 4}  in mindestens einer (Vereinigung)\na - b    # {1}           nur in a (Differenz)\na ^ b    # {1, 4}        in genau einer von beiden\n```\n\nEine leere Menge ist `set()`, denn `{}` ist ein leeres Dict. Weil ein Set keine Reihenfolge hat, packst du es in `sorted(...)`, wenn du eine Liste in vorhersehbarer Reihenfolge brauchst. `set(some_list)` ist außerdem der schnellste Weg, Duplikate zu entfernen.",
        },
        task: {
            en: "Write `compare(a, b)` for two lists. Return a tuple of three **sorted lists**: the items in both, the items only in `a`, and the items only in `b`. Each item appears at most once. Turn the lists into sets with `set()` first.",
            de: "Schreibe `compare(a, b)` für zwei Listen. Gib ein Tupel aus drei **sortierten Listen** zurück: die Elemente in beiden, die Elemente nur in `a` und die Elemente nur in `b`. Jedes Element kommt höchstens einmal vor. Wandle die Listen zuerst mit `set()` in Sets um.",
        },
        starter: m`# compare(a, b) -> ${L("(in both, only in `a`, only in `b`), each a sorted list", "(in beiden, nur in `a`, nur in `b`), jeweils eine sortierte Liste")}\ndef compare(a, b):\n    pass\n`,
        solution: "def compare(a, b):\n    sa, sb = set(a), set(b)\n    return sorted(sa & sb), sorted(sa - sb), sorted(sb - sa)\n",
        tests: [
            { call: "compare([1, 2, 3], [2, 3, 4])" },
            { call: "compare([\"x\", \"y\"], [\"y\", \"z\"])" },
            { call: "compare([], [1, 2])", hidden: true },
            { call: "compare([1, 1, 2, 2], [2, 2, 3])", hidden: true },
            { call: "compare([5], [5])", hidden: true },
            { call: "compare([3, 1, 2], [2, 3, 1])", hidden: true },
        ],
        rules: [
            { pattern: "\\bset\\s*\\(", message: { en: "Turn the lists into sets with `set(...)`.", de: "Wandle die Listen mit `set(...)` in Sets um." } },
        ],
        hint: {
            en: "Turn both lists into sets first. `&` gives the items in both sets, `-` the items that are only in the left one, so use `-` once in each direction. Sort each result.",
            de: "Wandle zuerst beide Listen in Sets um. `&` liefert die Elemente, die in beiden Sets sind, `-` die Elemente, die nur im linken sind. Nutze `-` also einmal in jede Richtung. Sortiere jedes Ergebnis.",
        },
    },
    {
        id: "enumerate-zip",
        title: { en: "enumerate and zip", de: "enumerate und zip" },
        lesson: {
            en: "`enumerate()` gives you the position **and** the item at the same time, so you do not need `range(len(...))`. `zip()` walks through two (or more) lists in step.\n\n```python\nnames = [\"Ana\", \"Ben\"]\nscores = [90, 75]\n\nfor i, name in enumerate(names, start=1):\n    print(i, name)               # 1 Ana, then 2 Ben\n\nfor name, score in zip(names, scores):\n    print(name, score)           # Ana 90, then Ben 75\n```\n\n`start=1` makes the counter begin at 1 instead of 0. `zip` stops at the shorter list. Both produce tuples that you unpack right in the `for` line. You can combine them, with extra brackets for the inner pair:\n\n```python\nfor i, (name, score) in enumerate(zip(names, scores)):\n    ...\n```",
            de: "`enumerate()` liefert dir die Position **und** das Element gleichzeitig, du brauchst also kein `range(len(...))`. `zip()` läuft gleichzeitig durch zwei (oder mehr) Listen.\n\n```python\nnames = [\"Ana\", \"Ben\"]\nscores = [90, 75]\n\nfor i, name in enumerate(names, start=1):\n    print(i, name)               # 1 Ana, dann 2 Ben\n\nfor name, score in zip(names, scores):\n    print(name, score)           # Ana 90, dann Ben 75\n```\n\nMit `start=1` beginnt der Zähler bei 1 statt bei 0. `zip` hört bei der kürzeren Liste auf. Beide liefern Tupel, die du direkt in der `for`-Zeile entpackst. Du kannst sie kombinieren, mit zusätzlichen Klammern um das innere Paar:\n\n```python\nfor i, (name, score) in enumerate(zip(names, scores)):\n    ...\n```",
        },
        task: {
            en: "Write `ranking(names, scores)` that returns a list of strings like `\"1. Ana: 90\"`, one per pair, numbered from 1, in the given order. If the lists differ in length, stop at the shorter one. Use `enumerate` and `zip`.",
            de: "Schreibe `ranking(names, scores)`, das eine Liste von Strings wie `\"1. Ana: 90\"` zurückgibt, einen pro Paar, ab 1 nummeriert, in der gegebenen Reihenfolge. Sind die Listen unterschiedlich lang, hörst du bei der kürzeren auf. Verwende `enumerate` und `zip`.",
        },
        starter: "# ranking(names, scores) -> [\"1. Ana: 90\", ...]\ndef ranking(names, scores):\n    pass\n",
        solution: "def ranking(names, scores):\n    return [f\"{i}. {name}: {score}\" for i, (name, score) in enumerate(zip(names, scores), start=1)]\n",
        tests: [
            { call: "ranking([\"Ana\", \"Ben\"], [90, 75])" },
            { call: "ranking([\"Zoe\"], [100])" },
            { call: "ranking([], [])", hidden: true },
            { call: "ranking([\"a\", \"b\", \"c\"], [1, 2])", hidden: true },
            { call: "ranking([\"Z\"], [0, 5, 6])", hidden: true },
            { call: "ranking([\"x\", \"y\", \"z\"], [3.5, -1, 20])", hidden: true },
        ],
        rules: [
            { pattern: "\\benumerate\\s*\\(", message: { en: "Use `enumerate()` for the numbering.", de: "Verwende `enumerate()` für die Nummerierung." } },
            { pattern: "\\bzip\\s*\\(", message: { en: "Use `zip()` to go through both lists together.", de: "Verwende `zip()`, um beide Listen gemeinsam zu durchlaufen." } },
        ],
        hint: {
            en: "`enumerate(zip(names, scores), start=1)` gives pairs like (number, (name, score)) to unpack.",
            de: "`enumerate(zip(names, scores), start=1)` liefert Paare der Form (Nummer, (Name, Punkte)) zum Entpacken.",
        },
    },
    {
        id: "sort-key",
        title: { en: "Sorting with key and lambda", de: "Sortieren mit key und lambda" },
        lesson: {
            en: "`sorted(items)` returns a new sorted list; `items.sort()` sorts in place. For any other order, pass a `key` function that turns each item into the value to compare by. A **lambda** is a tiny one-line function without a name:\n\n```python\nwords = [\"pear\", \"fig\", \"banana\"]\nsorted(words, key=len)                  # ['fig', 'pear', 'banana']\nsorted(words, key=lambda w: w[-1])      # by last letter\nsorted(words, key=len, reverse=True)    # longest first\n```\n\nTo sort by several things, return a tuple from the key: Python compares tuples element by element. A minus sign reverses the order of a number:\n\n```python\nsorted(people, key=lambda p: (-p[1], p[0]))\n```\n\nThis means: by the second value descending, ties by the first value ascending.",
            de: "`sorted(items)` gibt eine neue sortierte Liste zurück; `items.sort()` sortiert an Ort und Stelle. Für jede andere Reihenfolge übergibst du eine `key`-Funktion, die jedes Element in den Wert verwandelt, nach dem verglichen wird. Ein **Lambda** ist eine winzige einzeilige Funktion ohne Namen:\n\n```python\nwords = [\"pear\", \"fig\", \"banana\"]\nsorted(words, key=len)                  # ['fig', 'pear', 'banana']\nsorted(words, key=lambda w: w[-1])      # nach dem letzten Buchstaben\nsorted(words, key=len, reverse=True)    # längste zuerst\n```\n\nUm nach mehreren Dingen zu sortieren, gibst du im Key ein Tupel zurück: Python vergleicht Tupel Element für Element. Ein Minuszeichen kehrt die Reihenfolge einer Zahl um:\n\n```python\nsorted(people, key=lambda p: (-p[1], p[0]))\n```\n\nDas heißt: nach dem zweiten Wert absteigend, bei Gleichstand nach dem ersten aufsteigend.",
        },
        task: {
            en: "Write `sort_players(players)`. `players` is a list of `(name, points)` tuples. Return a **new** list sorted by points, highest first; players with equal points are ordered by name from A to Z. The original list must stay unchanged. Sort with a `key`.",
            de: "Schreibe `sort_players(players)`. `players` ist eine Liste von `(name, points)`-Tupeln. Gib eine **neue** Liste zurück, sortiert nach Punkten, höchste zuerst; bei gleichen Punkten nach Namen von A bis Z. Die ursprüngliche Liste muss unverändert bleiben. Sortiere mit einem `key`.",
        },
        starter: m`# sort_players(players): ${L("by points descending, then name ascending", "nach Punkten absteigend, dann nach Name aufsteigend")}\ndef sort_players(players):\n    pass\n`,
        solution: "def sort_players(players):\n    return sorted(players, key=lambda p: (-p[1], p[0]))\n",
        tests: [
            { call: "sort_players([(\"Ben\", 5), (\"Ana\", 9), (\"Cleo\", 5)])" },
            { call: "sort_players([(\"Zed\", 1), (\"Amy\", 3)])" },
            { call: "sort_players([])", hidden: true },
            { call: "sort_players([(\"d\", 2), (\"c\", 2), (\"b\", 2)])", hidden: true },
            { call: "sort_players([(\"x\", -1), (\"y\", -5), (\"z\", 0)])", hidden: true },
            { call: "(lambda p: (sort_players(p), p))([(\"b\", 1), (\"a\", 2)])", hidden: true },
        ],
        rules: [
            { pattern: "\\bkey\\s*=", message: { en: "Sort with the `key=` argument.", de: "Sortiere mit dem Argument `key=`." } },
        ],
        hint: {
            en: "Make the key return a tuple: the negated points first, then the name.",
            de: "Lass den Key ein Tupel zurückgeben: zuerst die negierten Punkte, dann den Namen.",
        },
    },
    {
        id: "map-filter-any-all",
        title: { en: "map, filter, any and all", de: "map, filter, any und all" },
        lesson: {
            en: "`map(f, items)` applies a function to every item, `filter(f, items)` keeps the items for which the function returns true. Both are lazy (they produce items only when asked), so wrap them in `list()` to see the result. `any()` and `all()` ask a yes/no question about a whole collection:\n\n```python\nnums = [3, -1, 4, -5]\nlist(map(lambda n: n * 2, nums))      # [6, -2, 8, -10]\nlist(filter(lambda n: n > 0, nums))   # [3, 4]\nany(n < 0 for n in nums)              # True: at least one negative\nall(n > 0 for n in nums)              # False: not all positive\n```\n\n`any([])` is `False` and `all([])` is `True`: with nothing to check, \"at least one\" cannot hold, but \"every one\" holds trivially. Comprehensions often read better than `map` and `filter`, but you will meet both styles in other people's code.",
            de: "`map(f, items)` wendet eine Funktion auf jedes Element an, `filter(f, items)` behält die Elemente, für die die Funktion wahr liefert. Beide arbeiten „lazy“ (sie liefern Elemente erst auf Anfrage), also packst du sie in `list()`, um das Ergebnis zu sehen. `any()` und `all()` stellen eine Ja/Nein-Frage über eine ganze Sammlung:\n\n```python\nnums = [3, -1, 4, -5]\nlist(map(lambda n: n * 2, nums))      # [6, -2, 8, -10]\nlist(filter(lambda n: n > 0, nums))   # [3, 4]\nany(n < 0 for n in nums)              # True: mindestens eine negative\nall(n > 0 for n in nums)              # False: nicht alle positiv\n```\n\n`any([])` ist `False` und `all([])` ist `True`: Gibt es nichts zu prüfen, kann „mindestens eines“ nicht zutreffen, „jedes“ trifft aber trivial zu. Comprehensions lesen sich oft besser als `map` und `filter`, aber du begegnest beiden Stilen in fremdem Code.",
        },
        task: {
            en: "Write `analyse(numbers)` returning a tuple of three values: whether any number is negative (use `any()`), whether all numbers are even (use `all()`), and a list of the positive numbers doubled, built with `map` and `filter`.",
            de: "Schreibe `analyse(numbers)`, das ein Tupel aus drei Werten zurückgibt: ob irgendeine Zahl negativ ist (mit `any()`), ob alle Zahlen gerade sind (mit `all()`) und eine Liste der verdoppelten positiven Zahlen, gebaut mit `map` und `filter`.",
        },
        starter: m`# analyse(numbers) -> ${L("(any negative, all even, positives doubled)", "(irgendeine negativ, alle gerade, positive verdoppelt)")}\ndef analyse(numbers):\n    pass\n`,
        solution: "def analyse(numbers):\n    has_negative = any(n < 0 for n in numbers)\n    all_even = all(n % 2 == 0 for n in numbers)\n    doubled = list(map(lambda n: n * 2, filter(lambda n: n > 0, numbers)))\n    return has_negative, all_even, doubled\n",
        tests: [
            { call: "analyse([3, -1, 4, -5])" },
            { call: "analyse([2, 4, 6])" },
            { call: "analyse([])", hidden: true },
            { call: "analyse([0])", hidden: true },
            { call: "analyse([-2, -4])", hidden: true },
            { call: "analyse([1])", hidden: true },
        ],
        rules: [
            { pattern: "\\bany\\s*\\(", message: { en: "Use `any()` for the negative check.", de: "Verwende `any()` für die Prüfung auf negative Zahlen." } },
            { pattern: "\\ball\\s*\\(", message: { en: "Use `all()` for the even check.", de: "Verwende `all()` für die Prüfung auf gerade Zahlen." } },
            { pattern: "^(?=[\\s\\S]*\\bmap\\s*\\()(?=[\\s\\S]*\\bfilter\\s*\\()", message: { en: "Build the doubled list with `map()` and `filter()`.", de: "Baue die Liste der Verdoppelten mit `map()` und `filter()`." } },
        ],
        hint: {
            en: "`any(n < 0 for n in numbers)`, `all(n % 2 == 0 for n in numbers)`, and `list(map(..., filter(..., numbers)))`.",
            de: "`any(n < 0 for n in numbers)`, `all(n % 2 == 0 for n in numbers)` und `list(map(..., filter(..., numbers)))`.",
        },
    },
    {
        id: "args-kwargs",
        title: L(m`${same("*args")} and ${same("**kwargs")}`, m`${same("*args")} und ${same("**kwargs")}`),
        lesson: {
            en: "A parameter with one star, `*args`, collects extra positional arguments into a **tuple**. A parameter with two stars, `**kwargs`, collects extra keyword arguments into a **dict**.\n\n```python\ndef show(title, *items, **options):\n    print(title, items, options)\n\nshow(\"Menu\", \"tea\", \"cake\", sugar=2, milk=True)\n# Menu ('tea', 'cake') {'sugar': 2, 'milk': True}\n```\n\nThe names `args` and `kwargs` are only convention. Stars also work when **calling**: `show(*[\"a\", \"b\"])` spreads a list into separate arguments, and `show(\"Menu\", **{\"x\": 1})` spreads a dict into keyword arguments. Use this for functions that accept \"any number of\" inputs, like `print` itself.\n\nTo loop over a dict's keys and values together, use `.items()`: `for key, value in options.items():`.",
            de: "Ein Parameter mit einem Stern, `*args`, sammelt zusätzliche Positionsargumente in einem **Tupel**. Ein Parameter mit zwei Sternen, `**kwargs`, sammelt zusätzliche Schlüsselwortargumente in einem **Dict**.\n\n```python\ndef show(title, *items, **options):\n    print(title, items, options)\n\nshow(\"Menu\", \"tea\", \"cake\", sugar=2, milk=True)\n# Menu ('tea', 'cake') {'sugar': 2, 'milk': True}\n```\n\nDie Namen `args` und `kwargs` sind nur Konvention. Sterne funktionieren auch beim **Aufruf**: `show(*[\"a\", \"b\"])` verteilt eine Liste auf einzelne Argumente, und `show(\"Menu\", **{\"x\": 1})` verteilt ein Dict auf Schlüsselwortargumente. Nutze das für Funktionen, die „beliebig viele“ Eingaben annehmen, wie `print` selbst.\n\nUm Schlüssel und Werte eines Dicts gemeinsam zu durchlaufen, nimmst du `.items()`: `for key, value in options.items():`.",
        },
        task: {
            en: "Write `tag(name, *children, **attrs)` that returns an HTML string: `tag(\"a\", \"hi\", href=\"/x\")` gives `<a href=\"/x\">hi</a>`. Attributes appear as `key=\"value\"` with a space before each, in the order given; all children are joined without separators.",
            de: "Schreibe `tag(name, *children, **attrs)`, das einen HTML-String zurückgibt: `tag(\"a\", \"hi\", href=\"/x\")` ergibt `<a href=\"/x\">hi</a>`. Attribute erscheinen als `key=\"value\"` mit einem Leerzeichen davor, in der angegebenen Reihenfolge; alle Kinder werden ohne Trennzeichen aneinandergehängt.",
        },
        starter: "# tag(name, *children, **attrs) -> '<a href=\"/x\">hi</a>'\ndef tag(name):\n    pass\n",
        solution: "def tag(name, *children, **attrs):\n    attributes = \"\".join(f' {key}=\"{value}\"' for key, value in attrs.items())\n    inner = \"\".join(children)\n    return f\"<{name}{attributes}>{inner}</{name}>\"\n",
        tests: [
            { call: "tag(\"b\", \"bold\")" },
            { call: "tag(\"a\", \"click\", href=\"/x\")" },
            { call: "tag(\"br\")", hidden: true },
            { call: "tag(\"p\", \"a\", \"b\", \"c\")", hidden: true },
            { call: "tag(\"img\", src=\"a.png\", alt=\"cat\", width=10)", hidden: true },
            { call: "tag(\"div\", \"x\", id=\"main\", cls=\"box\")", hidden: true },
        ],
        rules: [
            { pattern: "def\\s+tag\\s*\\([^)]*(?<!\\*)\\*\\w+", message: { en: "Collect the children with `*children`.", de: "Sammle die Kinder mit `*children`." } },
            { pattern: "def\\s+tag\\s*\\([^)]*\\*\\*\\w+", message: { en: "Collect the attributes with `**attrs`.", de: "Sammle die Attribute mit `**attrs`." } },
        ],
        hint: {
            en: "Build the attribute text with a `join` over `attrs.items()`, and `join` the children tuple with an empty string.",
            de: "Baue den Attribut-Text mit einem `join` über `attrs.items()` und füge das Kinder-Tupel mit einem leeren String zusammen.",
        },
    },
    {
        id: "recursion",
        title: { en: "Recursion", de: "Rekursion" },
        lesson: {
            en: "A **recursive** function calls itself on a smaller version of the problem. Every recursive function needs a **base case** that stops the recursion, and a **recursive case** that moves closer to it.\n\n```python\ndef countdown(n):\n    if n == 0:                       # base case\n        return [\"liftoff\"]\n    return [n] + countdown(n - 1)    # smaller problem\n\ncountdown(3)    # [3, 2, 1, 'liftoff']\n```\n\nRecursion shines on nested data, where you do not know how deep it goes. To test whether an item is itself a list, use `isinstance(item, list)`. `result.extend(other)` appends every item of the list `other` to `result`. Without a base case Python gives up after about 1000 calls with a `RecursionError`, so always ask: \"what is the smallest input, and what does the function return for it?\"",
            de: "Eine **rekursive** Funktion ruft sich selbst für eine kleinere Version des Problems auf. Jede rekursive Funktion braucht einen **Basisfall**, der die Rekursion beendet, und einen **rekursiven Fall**, der sich dem Basisfall nähert.\n\n```python\ndef countdown(n):\n    if n == 0:                       # Basisfall\n        return [\"liftoff\"]\n    return [n] + countdown(n - 1)    # kleineres Problem\n\ncountdown(3)    # [3, 2, 1, 'liftoff']\n```\n\nRekursion glänzt bei verschachtelten Daten, bei denen du nicht weißt, wie tief sie gehen. Ob ein Element selbst eine Liste ist, prüfst du mit `isinstance(item, list)`. `result.extend(other)` hängt jedes Element der Liste `other` an `result` an. Ohne Basisfall gibt Python nach etwa 1000 Aufrufen mit einem `RecursionError` auf. Frage dich also immer: „Was ist die kleinste Eingabe, und was liefert die Funktion dafür?“",
        },
        task: {
            en: "Write `flatten(items)` that takes a list which may contain further lists, nested to any depth, and returns one flat list of all the non-list items in their original order. The function must call itself.",
            de: "Schreibe `flatten(items)`, das eine Liste entgegennimmt, die weitere Listen in beliebiger Tiefe enthalten kann, und eine flache Liste aller Nicht-Listen-Elemente in ursprünglicher Reihenfolge zurückgibt. Die Funktion muss sich selbst aufrufen.",
        },
        starter: "# flatten(items): [1, [2, [3]], 4] -> [1, 2, 3, 4]\ndef flatten(items):\n    pass\n",
        solution: "def flatten(items):\n    flat = []\n    for item in items:\n        if isinstance(item, list):\n            flat.extend(flatten(item))\n        else:\n            flat.append(item)\n    return flat\n",
        tests: [
            { call: "flatten([1, [2, [3, 4]], 5])" },
            { call: "flatten([[1, 2], [3]])" },
            { call: "flatten([])", hidden: true },
            { call: "flatten([[], [[]]])", hidden: true },
            { call: "flatten([1, 2, 3])", hidden: true },
            { call: "flatten([[[[\"deep\"]]]])", hidden: true },
            { call: "flatten([\"ab\", [\"cd\", [\"e\", [\"f\"]]], \"g\"])", hidden: true },
        ],
        rules: [
            { pattern: "def\\s+flatten[\\s\\S]*\\bflatten\\s*\\(", message: { en: "`flatten` must call itself.", de: "`flatten` muss sich selbst aufrufen." } },
        ],
        hint: {
            en: "Loop over the items: if an item is a list, extend your result with `flatten(item)`; otherwise append it.",
            de: "Gehe die Elemente durch: Ist ein Element eine Liste, erweitere dein Ergebnis um `flatten(item)`; sonst hänge es an.",
        },
    },
    {
        id: "try-except",
        title: { en: "try and except", de: "try und except" },
        lesson: {
            en: "When code can fail, put the risky part in `try` and say what to do in `except`. Without it, the program stops with an error message.\n\n```python\ntry:\n    n = int(text)\nexcept ValueError:\n    n = 0\nelse:\n    print(\"parsed\", n)      # only if nothing went wrong\nfinally:\n    print(\"done\")          # always runs\n```\n\n- `except ValueError:` catches only that type of error. Always name it: a bare `except:` also hides real bugs.\n- `else` runs when the `try` block had no error.\n- `finally` runs in every case, handy for cleaning up.\n\nCommon errors: `ValueError` (bad conversion), `ZeroDivisionError`, `KeyError`, `IndexError`, `TypeError`. Keep the `try` block small, so you know which line failed.",
            de: "Wenn Code scheitern kann, steckst du den riskanten Teil in `try` und sagst in `except`, was dann passieren soll. Ohne das bricht das Programm mit einer Fehlermeldung ab.\n\n```python\ntry:\n    n = int(text)\nexcept ValueError:\n    n = 0\nelse:\n    print(\"parsed\", n)      # nur wenn nichts schiefging\nfinally:\n    print(\"done\")          # läuft immer\n```\n\n- `except ValueError:` fängt nur diese Fehlerart. Nenne sie immer: Ein nacktes `except:` versteckt auch echte Bugs.\n- `else` läuft, wenn der `try`-Block fehlerfrei war.\n- `finally` läuft in jedem Fall, praktisch zum Aufräumen.\n\nHäufige Fehler: `ValueError` (falsche Umwandlung), `ZeroDivisionError`, `KeyError`, `IndexError`, `TypeError`. Halte den `try`-Block klein, damit du weißt, welche Zeile gescheitert ist.",
        },
        task: {
            en: "Read lines with `input()` until a line is `done`. Convert every other line with `int()` and add it to a total; lines that cannot be converted are skipped with `try` and `except ValueError`. Print `Sum: <total>` and then `Ignored: <count>`, where the count is how many lines were skipped.",
            de: "Lies mit `input()` Zeilen, bis eine Zeile `done` lautet. Wandle jede andere Zeile mit `int()` um und addiere sie zu einer Summe; Zeilen, die sich nicht umwandeln lassen, überspringst du mit `try` und `except ValueError`. Gib `Sum: <summe>` und dann `Ignored: <anzahl>` aus, wobei die Anzahl angibt, wie viele Zeilen übersprungen wurden.",
        },
        starter: m`# ${L('Read lines until `"done"`; add up what `int()` accepts, count the rest.', 'Lies Zeilen bis `"done"`; addiere, was `int()` annimmt, und zähle den Rest.')}\ntotal = 0\nignored = 0\n`,
        solution: "total = 0\nignored = 0\nwhile True:\n    line = input()\n    if line == \"done\":\n        break\n    try:\n        total += int(line)\n    except ValueError:\n        ignored += 1\nprint(\"Sum:\", total)\nprint(\"Ignored:\", ignored)\n",
        tests: [
            { stdin: ["4", "x", "6", "done"] },
            { stdin: ["10", "20", "30", "done"] },
            { stdin: ["done"], hidden: true },
            { stdin: ["a", "b", "done"], hidden: true },
            { stdin: ["-5", "10", "3.5", " 2 ", "", "done"], hidden: true },
            { stdin: ["7", "done", "8"], hidden: true },
        ],
        rules: [
            { pattern: "\\btry\\s*:[\\s\\S]*\\bexcept\\b", message: { en: "Use `try` and `except` around the conversion.", de: "Verwende `try` und `except` um die Umwandlung." } },
            { pattern: "\\bexcept\\s*:", mode: "forbid", message: { en: "Name the error type, e.g. `except ValueError:`, instead of a bare except.", de: "Nenne den Fehlertyp, z. B. `except ValueError:`, statt eines nackten except." } },
        ],
        hint: {
            en: "Put only the line `total += int(line)` in the `try` block and count the skipped lines in the `except ValueError` branch.",
            de: "Setze nur die Zeile `total += int(line)` in den `try`-Block und zähle die übersprungenen Zeilen im `except ValueError`-Zweig.",
        },
    },
    {
        id: "read-text-files",
        title: { en: "Reading text files", de: "Textdateien lesen" },
        lesson: {
            en: "Real programs read files with `open()`. Here there are no files, but Python has a stand-in that behaves the same way: `io.StringIO(text)` is a \"file\" whose content is a string. `import io` loads the module it lives in. Code written for it works unchanged with real files.\n\n```python\nimport io\n\ntext = \"alpha\\nbeta\\n\"\nwith io.StringIO(text) as f:\n    for line in f:\n        print(line.strip())\n```\n\n- `with` closes the file for you when the block ends, even if an error happens.\n- Looping over a file gives one line at a time, each ending in `\\n`. Use `.strip()` to remove it and surrounding spaces.\n- `f.read()` returns everything as one string, `f.readlines()` a list of lines.\n- `f.write(\"...\")` writes to a file opened for writing, or to a `StringIO()`, whose content you get back with `getvalue()`.\n\nHandy for each line: `line.startswith(\"#\")` checks how it begins, and `line.split(\":\")` cuts it at the colons.",
            de: "Echte Programme lesen Dateien mit `open()`. Hier gibt es keine Dateien, aber Python hat einen Ersatz, der sich genauso verhält: `io.StringIO(text)` ist eine „Datei“, deren Inhalt ein String ist. `import io` lädt das Modul, in dem es steckt. Code dafür funktioniert unverändert mit echten Dateien.\n\n```python\nimport io\n\ntext = \"alpha\\nbeta\\n\"\nwith io.StringIO(text) as f:\n    for line in f:\n        print(line.strip())\n```\n\n- `with` schließt die Datei für dich, wenn der Block endet, auch bei einem Fehler.\n- Eine Schleife über eine Datei liefert eine Zeile nach der anderen, jeweils mit `\\n` am Ende. Mit `.strip()` entfernst du es samt umgebender Leerzeichen.\n- `f.read()` liefert alles als einen String, `f.readlines()` eine Liste von Zeilen.\n- `f.write(\"...\")` schreibt in eine zum Schreiben geöffnete Datei oder in ein `StringIO()`, dessen Inhalt du mit `getvalue()` zurückbekommst.\n\nPraktisch für jede Zeile: `line.startswith(\"#\")` prüft, womit sie beginnt, und `line.split(\":\")` trennt sie an den Doppelpunkten.",
        },
        task: {
            en: "Write `read_scores(text)`. Open `text` with `io.StringIO` in a `with` block and read it line by line. Each line looks like `name: score`; ignore spaces around the line and around the name. Skip blank lines and lines starting with `#`. Return a dict mapping each name to its score as an `int`.",
            de: "Schreibe `read_scores(text)`. Öffne `text` mit `io.StringIO` in einem `with`-Block und lies zeilenweise. Jede Zeile sieht aus wie `name: score`; Leerzeichen am Rand der Zeile und um den Namen zählen nicht. Überspringe leere Zeilen und Zeilen, die mit `#` beginnen. Gib ein Dict zurück, das jeden Namen auf seine Punktzahl als `int` abbildet.",
        },
        starter: "import io\n\n# read_scores(text): \"ana: 5\\nben: 7\" -> {\"ana\": 5, \"ben\": 7}\ndef read_scores(text):\n    pass\n",
        solution: "import io\n\ndef read_scores(text):\n    scores = {}\n    with io.StringIO(text) as f:\n        for line in f:\n            line = line.strip()\n            if not line or line.startswith(\"#\"):\n                continue\n            name, score = line.split(\":\")\n            scores[name.strip()] = int(score)\n    return scores\n",
        tests: [
            { call: "read_scores(\"ana: 5\\nben: 7\\n\")" },
            { call: "read_scores(\"# header\\n\\nana: 5\\n\\n ben :  7 \\n\")" },
            { call: "read_scores(\"\")", hidden: true },
            { call: "read_scores(\"# only a comment\\n\")", hidden: true },
            { call: "read_scores(\"a: 1\\na: 2\\nb: -3\")", hidden: true },
            { call: "read_scores(\"   \\n  # indented comment\\nzoe: 100\\n\")", hidden: true },
        ],
        rules: [
            { pattern: "\\bStringIO\\s*\\(", message: { en: "Open the text with `io.StringIO(...)`.", de: "Öffne den Text mit `io.StringIO(...)`." } },
            { pattern: "\\bwith\\b", message: { en: "Use a `with` block.", de: "Verwende einen `with`-Block." } },
        ],
        hint: {
            en: "Strip each line first, `continue` past it if it is empty or starts with `'#'`, then split on `':'` and strip the name.",
            de: "Entferne zuerst den Leerraum am Rand der Zeile, überspringe sie mit `continue`, wenn sie leer ist oder mit `'#'` beginnt, teile sie dann bei `':'` und entferne auch den Leerraum um den Namen.",
        },
    },
    {
        id: "stdlib-counter",
        title: { en: "The standard library: Counter", de: "Die Standardbibliothek: Counter" },
        lesson: {
            en: "Python's standard library ships many ready-made tools; you just `import` them. `collections.Counter` counts things for you:\n\n```python\nfrom collections import Counter\n\ncounts = Counter(\"banana\")    # Counter({'a': 3, 'n': 2, 'b': 1})\ncounts[\"a\"]                   # 3 (and 0 for anything missing)\ncounts.most_common(2)         # [('a', 3), ('n', 2)]\n```\n\nItems with equal counts keep the order in which they first appeared. Good to know in the same toolbox:\n\n- `defaultdict(list)` is a dict that creates an empty list for a new key\n- `deque` is a list with fast adding and removing at both ends\n- `math` has `sqrt`, `gcd`, `ceil` and `pi`\n- `itertools` has `combinations`, `permutations` and `chain`\n\nLook in the documentation before you write a helper yourself.",
            de: "Pythons Standardbibliothek bringt viele fertige Werkzeuge mit; du musst sie nur `import`ieren. `collections.Counter` zählt Dinge für dich:\n\n```python\nfrom collections import Counter\n\ncounts = Counter(\"banana\")    # Counter({'a': 3, 'n': 2, 'b': 1})\ncounts[\"a\"]                   # 3 (und 0 für alles Fehlende)\ncounts.most_common(2)         # [('a', 3), ('n', 2)]\n```\n\nElemente mit gleicher Anzahl behalten die Reihenfolge ihres ersten Auftretens. Nützlich im selben Werkzeugkasten:\n\n- `defaultdict(list)` ist ein Dict, das für einen neuen Schlüssel eine leere Liste anlegt\n- `deque` ist eine Liste mit schnellem Einfügen und Entfernen an beiden Enden\n- `math` hat `sqrt`, `gcd`, `ceil` und `pi`\n- `itertools` hat `combinations`, `permutations` und `chain`\n\nSchau in die Dokumentation, bevor du dir selbst einen Helfer schreibst.",
        },
        task: {
            en: "Write `top_words(text, n)` that lowercases `text`, splits it on whitespace and returns the `n` most common words as a list of `(word, count)` tuples, most frequent first. Words with equal counts keep their order of first appearance. Count with `Counter`.",
            de: "Schreibe `top_words(text, n)`, das `text` in Kleinbuchstaben umwandelt, an Leerraum teilt und die `n` häufigsten Wörter als Liste von `(word, count)`-Tupeln zurückgibt, häufigstes zuerst. Wörter mit gleicher Anzahl behalten die Reihenfolge ihres ersten Auftretens. Zähle mit `Counter`.",
        },
        starter: "from collections import Counter\n\n# top_words(text, n) -> [(word, count), ...]\ndef top_words(text, n):\n    pass\n",
        solution: "from collections import Counter\n\ndef top_words(text, n):\n    return Counter(text.lower().split()).most_common(n)\n",
        tests: [
            { call: "top_words(\"the cat and the hat and the bat\", 2)" },
            { call: "top_words(\"a b a c b a\", 3)" },
            { call: "top_words(\"\", 3)", hidden: true },
            { call: "top_words(\"Go go GO stop\", 1)", hidden: true },
            { call: "top_words(\"x y z\", 5)", hidden: true },
            { call: "top_words(\"b a\", 2)", hidden: true },
        ],
        rules: [
            { pattern: "\\bCounter\\s*\\(", message: { en: "Use `collections.Counter`.", de: "Verwende `collections.Counter`." } },
        ],
        hint: {
            en: "`Counter(words)` counts them, and its `most_common(n)` method already returns the right list of tuples.",
            de: "`Counter(words)` zählt sie, und die Methode `most_common(n)` liefert schon die richtige Liste von Tupeln.",
        },
    },
    {
        id: "json-module",
        title: { en: "JSON: dumps and loads", de: "JSON: dumps und loads" },
        lesson: {
            en: "JSON is the text format most programs and web services use to exchange data. The `json` module converts between Python data and JSON text:\n\n```python\nimport json\n\ndata = {\"name\": \"Ana\", \"tags\": [\"a\", \"b\"], \"ok\": True}\ntext = json.dumps(data)           # '{\"name\": \"Ana\", \"tags\": [\"a\", \"b\"], \"ok\": true}'\nback = json.loads(text)           # a dict again\njson.dumps(data, sort_keys=True)  # keys in alphabetical order\njson.dumps(data, indent=2)        # pretty-printed over several lines\n```\n\n`dumps` turns Python into a string, `loads` turns a string into Python (the `s` stands for string). JSON only knows objects (dicts), arrays (lists), strings, numbers, `true`, `false` and `null`: Python's `True`, `False` and `None` are converted to those words. JSON text always uses double quotes.",
            de: "JSON ist das Textformat, mit dem die meisten Programme und Webdienste Daten austauschen. Das Modul `json` wandelt zwischen Python-Daten und JSON-Text um:\n\n```python\nimport json\n\ndata = {\"name\": \"Ana\", \"tags\": [\"a\", \"b\"], \"ok\": True}\ntext = json.dumps(data)           # '{\"name\": \"Ana\", \"tags\": [\"a\", \"b\"], \"ok\": true}'\nback = json.loads(text)           # wieder ein Dict\njson.dumps(data, sort_keys=True)  # Schlüssel in alphabetischer Reihenfolge\njson.dumps(data, indent=2)        # schön formatiert über mehrere Zeilen\n```\n\n`dumps` macht aus Python einen String, `loads` macht aus einem String Python (das `s` steht für „string“). JSON kennt nur Objekte (Dicts), Arrays (Listen), Strings, Zahlen, `true`, `false` und `null`: Pythons `True`, `False` und `None` werden zu diesen Wörtern. JSON-Text verwendet immer doppelte Anführungszeichen.",
        },
        task: {
            en: "Write `summarize(text)`. `text` is JSON holding a list of objects like `{\"name\": \"Ana\", \"age\": 30}`. Return **JSON text** (with keys sorted) of a dict with `count` (number of people), `names` (the names sorted A to Z) and `average_age` (rounded to 1 decimal, or `0` for an empty list).",
            de: "Schreibe `summarize(text)`. `text` ist JSON mit einer Liste von Objekten wie `{\"name\": \"Ana\", \"age\": 30}`. Gib **JSON-Text** (mit sortierten Schlüsseln) eines Dicts mit `count` (Anzahl der Personen), `names` (die Namen von A bis Z sortiert) und `average_age` (das Durchschnittsalter, auf 1 Nachkommastelle gerundet, oder `0` bei leerer Liste) zurück.",
        },
        starter: m`import json\n\n# summarize(text): ${L("JSON in, JSON out", "JSON rein, JSON raus")}\ndef summarize(text):\n    pass\n`,
        solution: "import json\n\ndef summarize(text):\n    people = json.loads(text)\n    ages = [p[\"age\"] for p in people]\n    result = {\n        \"count\": len(people),\n        \"names\": sorted(p[\"name\"] for p in people),\n        \"average_age\": round(sum(ages) / len(ages), 1) if ages else 0,\n    }\n    return json.dumps(result, sort_keys=True)\n",
        tests: [
            { call: "summarize('[{\"name\": \"Ben\", \"age\": 30}, {\"name\": \"Ana\", \"age\": 25}]')" },
            { call: "summarize('[{\"name\": \"Zoe\", \"age\": 41}]')" },
            { call: "summarize(\"[]\")", hidden: true },
            { call: "summarize('[{\"name\": \"a\", \"age\": 20}, {\"name\": \"b\", \"age\": 21}]')", hidden: true },
            { call: "summarize('[{\"age\": 10, \"name\": \"m\"}, {\"age\": 11, \"name\": \"k\"}, {\"age\": 11, \"name\": \"l\"}]')", hidden: true },
        ],
        rules: [
            { pattern: "\\bloads\\s*\\(", message: { en: "Parse the input with `json.loads`.", de: "Parse die Eingabe mit `json.loads`." } },
            { pattern: "\\bdumps\\s*\\(", message: { en: "Produce the output with `json.dumps`.", de: "Erzeuge die Ausgabe mit `json.dumps`." } },
        ],
        hint: {
            en: "Parse with `json.loads`, build the result dict, and finish with `json.dumps(result, sort_keys=True)`.",
            de: "Parse mit `json.loads`, baue das Ergebnis-Dict und beende mit `json.dumps(result, sort_keys=True)`.",
        },
    },
    {
        id: "regex-re",
        title: { en: "Regular expressions", de: "Reguläre Ausdrücke" },
        lesson: {
            en: "The `re` module finds patterns in text. A **regular expression** describes the pattern; write it as a raw string `r\"...\"` so that backslashes survive.\n\n```python\nimport re\n\nre.findall(r\"\\d+\", \"a1 b22 c333\")                # ['1', '22', '333']\nre.search(r\"(\\w+)@(\\w+)\\.com\", \"ana@mail.com\")   # a match object, or None\nre.sub(r\"\\s+\", \" \", \"too   many   spaces\")       # 'too many spaces'\n```\n\n- `\\d` a digit, `\\w` a letter, digit or underscore, `\\s` whitespace\n- `+` one or more, `*` zero or more, `?` optional, `{4}` exactly four\n- `[abc]` one of these characters, `[a-z]` any letter from a to z; `( )` marks a **group** to extract\n- With one group, `findall` returns that part; with several, tuples of the groups; `match.group(1)` is the first group\n- A literal dot must be escaped: `\\.`",
            de: "Das Modul `re` findet Muster in Text. Ein **regulärer Ausdruck** beschreibt das Muster; schreibe ihn als Raw-String `r\"...\"`, damit Backslashes erhalten bleiben.\n\n```python\nimport re\n\nre.findall(r\"\\d+\", \"a1 b22 c333\")                # ['1', '22', '333']\nre.search(r\"(\\w+)@(\\w+)\\.com\", \"ana@mail.com\")   # ein Match-Objekt oder None\nre.sub(r\"\\s+\", \" \", \"too   many   spaces\")       # 'too many spaces'\n```\n\n- `\\d` eine Ziffer, `\\w` ein Buchstabe, eine Ziffer oder Unterstrich, `\\s` Leerraum\n- `+` eins oder mehr, `*` null oder mehr, `?` optional, `{4}` genau vier\n- `[abc]` eines dieser Zeichen, `[a-z]` ein beliebiger Buchstabe von a bis z; `( )` markiert eine **Gruppe** zum Herausholen\n- Mit einer Gruppe liefert `findall` diesen Teil, mit mehreren Tupel der Gruppen; `match.group(1)` ist die erste Gruppe\n- Ein echter Punkt muss maskiert werden: `\\.`",
        },
        task: {
            en: "Write `find_dates(text)` that finds every date written as `DD.MM.YYYY` (two digits, two digits, four digits) and returns them, in the order they appear in the text, as a list of `(year, month, day)` tuples of ints. Use the `re` module.",
            de: "Schreibe `find_dates(text)`, das jedes als `TT.MM.JJJJ` geschriebene Datum (zwei Ziffern, zwei Ziffern, vier Ziffern) findet und in der Reihenfolge des Textes als Liste von `(Jahr, Monat, Tag)`-Tupeln aus ints zurückgibt. Verwende das Modul `re`.",
        },
        starter: "import re\n\n# find_dates(\"Born 07.03.2024\") -> [(2024, 3, 7)]\ndef find_dates(text):\n    pass\n",
        solution: "import re\n\ndef find_dates(text):\n    found = re.findall(r\"(\\d{2})\\.(\\d{2})\\.(\\d{4})\", text)\n    return [(int(year), int(month), int(day)) for day, month, year in found]\n",
        tests: [
            { call: "find_dates(\"Born 07.03.2024, moved 15.11.2025.\")" },
            { call: "find_dates(\"no dates here\")" },
            { call: "find_dates(\"\")", hidden: true },
            { call: "find_dates(\"1.2.2024 is not in the format\")", hidden: true },
            { call: "find_dates(\"31.12.1999\")", hidden: true },
            { call: "find_dates(\"01.01.2000 and 02.02.2002 and 03.03.2003\")", hidden: true },
        ],
        rules: [
            { pattern: "\\bre\\.\\w+\\s*\\(|\\bfrom\\s+re\\s+import\\b", message: { en: "Use the `re` module, e.g. `re.findall(...)`.", de: "Verwende das Modul `re`, z. B. `re.findall(...)`." } },
        ],
        hint: {
            en: "The pattern `r\"(\\d{2})\\.(\\d{2})\\.(\\d{4})\"` with `findall` gives (day, month, year) strings; convert and reorder them.",
            de: "Das Muster `r\"(\\d{2})\\.(\\d{2})\\.(\\d{4})\"` liefert mit `findall` (Tag, Monat, Jahr) als Strings; wandle sie um und ordne sie neu.",
        },
    },
    {
        id: "classes-objects",
        title: { en: "Classes and objects", de: "Klassen und Objekte" },
        lesson: {
            en: "A **class** is a blueprint for objects that bundle data (**attributes**) and behaviour (**methods**). `__init__` runs when an object is created, and `self` is the object itself.\n\n```python\nclass Tally:\n    def __init__(self, start=0):\n        self.value = start           # an attribute\n\n    def add(self, step=1):           # a method\n        self.value += step\n        return self.value\n\nt = Tally()\nt.add()\nt.add(5)\nprint(t.value)                       # 6\n```\n\nEvery method receives `self` as its first parameter automatically; you do not pass it when calling `t.add(5)`. Each object has its own attributes, so two tallies never share their `value`. Class names are written in CamelCase, like `Tally` or `BankAccount`.",
            de: "Eine **Klasse** ist eine Vorlage für Objekte, die Daten (**Attribute**) und Verhalten (**Methoden**) bündeln. `__init__` läuft, wenn ein Objekt erzeugt wird, und `self` ist das Objekt selbst.\n\n```python\nclass Tally:\n    def __init__(self, start=0):\n        self.value = start           # ein Attribut\n\n    def add(self, step=1):           # eine Methode\n        self.value += step\n        return self.value\n\nt = Tally()\nt.add()\nt.add(5)\nprint(t.value)                       # 6\n```\n\nJede Methode bekommt `self` automatisch als ersten Parameter; beim Aufruf `t.add(5)` gibst du es nicht an. Jedes Objekt hat seine eigenen Attribute, zwei Tallys teilen sich also nie ihren `value`. Klassennamen schreibt man in CamelCase, wie `Tally` oder `BankAccount`.",
        },
        task: {
            en: "Write a class `Account` with `__init__(self, owner, balance=0)` that stores `owner` and `balance`, a method `deposit(amount)` that adds to the balance, and a method `withdraw(amount)` that subtracts it and returns `True`. If the balance is too low, `withdraw` changes nothing and returns `False`.",
            de: "Schreibe eine Klasse `Account` mit `__init__(self, owner, balance=0)`, die `owner` und `balance` speichert, einer Methode `deposit(amount)`, die zum Kontostand addiert, und einer Methode `withdraw(amount)`, die abzieht und `True` zurückgibt. Reicht der Kontostand nicht, ändert `withdraw` nichts und gibt `False` zurück.",
        },
        starter: m`# ${L("`class Account` with `owner`, `balance`, `deposit()` and `withdraw()`", "`class Account` mit `owner`, `balance`, `deposit()` und `withdraw()`")}\nclass Account:\n    pass\n`,
        solution: "class Account:\n    def __init__(self, owner, balance=0):\n        self.owner = owner\n        self.balance = balance\n\n    def deposit(self, amount):\n        self.balance += amount\n\n    def withdraw(self, amount):\n        if amount > self.balance:\n            return False\n        self.balance -= amount\n        return True\n",
        tests: [
            { call: "(lambda a: (a.deposit(50), a.withdraw(30), a.withdraw(500), a.balance, a.owner)[1:])(Account(\"Ana\", 100))" },
            { call: "(lambda a, b: (a.deposit(5), a.balance, b.balance)[1:])(Account(\"x\"), Account(\"y\", 7))" },
            { call: "(lambda a: (a.withdraw(0), a.balance))(Account(\"z\"))", hidden: true },
            { call: "(lambda a: (a.withdraw(10), a.balance))(Account(\"q\", 10))", hidden: true },
            { call: "(lambda a, b: (a.deposit(1), b.balance)[1:])(Account(\"a\"), Account(\"b\"))", hidden: true },
            { call: "(lambda a: (a.withdraw(11), a.balance))(Account(\"r\", 10))", hidden: true },
        ],
        hint: {
            en: "Store everything on `self` (`self.owner`, `self.balance`); `withdraw` checks the balance first and only then subtracts.",
            de: "Speichere alles auf `self` (`self.owner`, `self.balance`); `withdraw` prüft zuerst den Kontostand und zieht erst dann ab.",
        },
    },
    {
        id: "dunder-methods",
        title: { en: "Dunder methods", de: "Dunder-Methoden" },
        lesson: {
            en: "Methods with double underscores, called **dunder methods**, let your objects work with Python's own syntax:\n\n- `__repr__` gives the text shown in the console and in lists; ideally it looks like the code that creates the object\n- `__str__` is what `print()` and f-strings use; without it Python falls back to `__repr__`\n- `__eq__` defines `==`, `__add__` defines `+`, `__len__` defines `len(obj)`, `__lt__` defines `<`\n- in an f-string, `{value!r}` inserts `repr(value)`, so a string keeps its quotes\n\n```python\nclass Point:\n    def __init__(self, x, y):\n        self.x, self.y = x, y\n\n    def __repr__(self):\n        return f\"Point({self.x}, {self.y})\"\n\n    def __add__(self, other):\n        return Point(self.x + other.x, self.y + other.y)\n\n    def __eq__(self, other):\n        return self.x == other.x and self.y == other.y\n\nPoint(1, 2) + Point(3, 4)    # Point(4, 6)\n```",
            de: "Methoden mit doppelten Unterstrichen, **Dunder-Methoden** genannt, lassen deine Objekte mit Pythons eigener Syntax zusammenarbeiten:\n\n- `__repr__` liefert den Text in der Konsole und in Listen; idealerweise sieht er aus wie der Code, der das Objekt erzeugt\n- `__str__` nutzen `print()` und f-Strings; ohne sie greift Python auf `__repr__` zurück\n- `__eq__` definiert `==`, `__add__` definiert `+`, `__len__` definiert `len(obj)`, `__lt__` definiert `<`\n- im f-String setzt `{value!r}` das `repr(value)` ein, ein String behält also seine Anführungszeichen\n\n```python\nclass Point:\n    def __init__(self, x, y):\n        self.x, self.y = x, y\n\n    def __repr__(self):\n        return f\"Point({self.x}, {self.y})\"\n\n    def __add__(self, other):\n        return Point(self.x + other.x, self.y + other.y)\n\n    def __eq__(self, other):\n        return self.x == other.x and self.y == other.y\n\nPoint(1, 2) + Point(3, 4)    # Point(4, 6)\n```",
        },
        task: {
            en: "Write a class `Vector(x, y)` with attributes `x` and `y`. Make `repr(Vector(1, 2))` give `Vector(1, 2)`, `str(Vector(1, 2))` give `(1, 2)`, make `+` add two vectors (returning a new `Vector`) and make `==` compare two vectors by their coordinates.",
            de: "Schreibe eine Klasse `Vector(x, y)` mit den Attributen `x` und `y`. Sorge dafür, dass `repr(Vector(1, 2))` `Vector(1, 2)` ergibt, `str(Vector(1, 2))` `(1, 2)`, dass `+` zwei Vektoren addiert (und einen neuen `Vector` liefert) und dass `==` zwei Vektoren anhand ihrer Koordinaten vergleicht.",
        },
        starter: m`# ${L("`class Vector` with `__repr__`, `__str__`, `__add__` and `__eq__`", "`class Vector` mit `__repr__`, `__str__`, `__add__` und `__eq__`")}\nclass Vector:\n    def __init__(self, x, y):\n        self.x = x\n        self.y = y\n`,
        solution: "class Vector:\n    def __init__(self, x, y):\n        self.x = x\n        self.y = y\n\n    def __repr__(self):\n        return f\"Vector({self.x}, {self.y})\"\n\n    def __str__(self):\n        return f\"({self.x}, {self.y})\"\n\n    def __add__(self, other):\n        return Vector(self.x + other.x, self.y + other.y)\n\n    def __eq__(self, other):\n        return self.x == other.x and self.y == other.y\n",
        tests: [
            { call: "Vector(1, 2) + Vector(3, 4)" },
            { call: "str(Vector(1, 2))" },
            { call: "Vector(1, 2) == Vector(1, 2)" },
            { call: "Vector(1, 2) == Vector(2, 1)", hidden: true },
            { call: "Vector(1, 2) == Vector(1, 3)", hidden: true },
            { call: "Vector(-1, 0.5) + Vector(1, 0.5)", hidden: true },
            { call: "Vector(0, 0) in [Vector(5, 5), Vector(0, 0)]", hidden: true },
            { call: "str(Vector(0, 0) + Vector(0, 0))", hidden: true },
            { call: "(Vector(1, 2) + Vector(1, 1)) == Vector(2, 3)", hidden: true },
        ],
        rules: [
            { pattern: "def\\s+__repr__", message: { en: "Define `__repr__`.", de: "Definiere `__repr__`." } },
            { pattern: "def\\s+__add__", message: { en: "Define `__add__`.", de: "Definiere `__add__`." } },
        ],
        hint: {
            en: "You need four dunder methods: `__repr__`, `__str__`, `__add__` and `__eq__`. `__add__` must return a new `Vector`.",
            de: "Du brauchst vier Dunder-Methoden: `__repr__`, `__str__`, `__add__` und `__eq__`. `__add__` muss einen neuen `Vector` zurückgeben.",
        },
    },
    {
        id: "inheritance-super",
        title: L(m`Inheritance and ${same("super()")}`, m`Vererbung und ${same("super()")}`),
        lesson: {
            en: "A **subclass** inherits everything from its parent class and can add or replace behaviour. Put the parent in parentheses. `super()` gives access to the parent's version of a method:\n\n```python\nclass Animal:\n    def __init__(self, name):\n        self.name = name\n\n    def speak(self):\n        return f\"{self.name} makes a sound\"\n\nclass Dog(Animal):\n    def __init__(self, name, tricks):\n        super().__init__(name)      # let Animal store the name\n        self.tricks = tricks\n\n    def speak(self):                # overrides Animal.speak\n        return f\"{self.name} barks\"\n```\n\nA `Dog` has `name`, `tricks` and `speak()`, and `isinstance(d, Animal)` is `True`. Overriding lets one piece of code treat many kinds of objects alike: it calls `.speak()` and each object answers in its own way.",
            de: "Eine **Unterklasse** erbt alles von ihrer Elternklasse und kann Verhalten ergänzen oder ersetzen. Die Elternklasse steht in Klammern. `super()` gibt Zugriff auf die Version der Elternklasse:\n\n```python\nclass Animal:\n    def __init__(self, name):\n        self.name = name\n\n    def speak(self):\n        return f\"{self.name} makes a sound\"\n\nclass Dog(Animal):\n    def __init__(self, name, tricks):\n        super().__init__(name)      # Animal speichert den Namen\n        self.tricks = tricks\n\n    def speak(self):                # überschreibt Animal.speak\n        return f\"{self.name} barks\"\n```\n\nEin `Dog` hat `name`, `tricks` und `speak()`, und `isinstance(d, Animal)` ist `True`. Durch Überschreiben kann derselbe Code viele Objektarten gleich behandeln: Er ruft `.speak()` auf, und jedes Objekt antwortet auf seine Weise.",
        },
        task: {
            en: "The starter has the class `Shape`. Add `Rectangle(width, height)` and `Circle(radius)` as subclasses of `Shape` (each calls `super().__init__` with its own name and overrides `area()`, using `math.pi` for the circle), and `Square(side)` as a subclass of `Rectangle` whose name is `\"Square\"`.",
            de: "Der Starter enthält die Klasse `Shape`. Ergänze `Rectangle(width, height)` und `Circle(radius)` als Unterklassen von `Shape` (jede ruft `super().__init__` mit ihrem eigenen Namen auf und überschreibt `area()`, beim Kreis mit `math.pi`) sowie `Square(side)` als Unterklasse von `Rectangle` mit dem Namen `\"Square\"`.",
        },
        starter: m`import math\n\nclass Shape:\n    def __init__(self, name):\n        self.name = name\n\n    def area(self):\n        return 0\n\n    def describe(self):\n        return f"{self.name} with area {self.area():.2f}"\n\n# ${L("Add `Rectangle`, `Circle` and `Square` below", "Ergänze darunter `Rectangle`, `Circle` und `Square`")}\n`,
        solution: "import math\n\nclass Shape:\n    def __init__(self, name):\n        self.name = name\n\n    def area(self):\n        return 0\n\n    def describe(self):\n        return f\"{self.name} with area {self.area():.2f}\"\n\nclass Rectangle(Shape):\n    def __init__(self, width, height):\n        super().__init__(\"Rectangle\")\n        self.width = width\n        self.height = height\n\n    def area(self):\n        return self.width * self.height\n\nclass Circle(Shape):\n    def __init__(self, radius):\n        super().__init__(\"Circle\")\n        self.radius = radius\n\n    def area(self):\n        return math.pi * self.radius ** 2\n\nclass Square(Rectangle):\n    def __init__(self, side):\n        super().__init__(side, side)\n        self.name = \"Square\"\n",
        tests: [
            { call: "Rectangle(3, 4).describe()" },
            { call: "Circle(1).describe()" },
            { call: "Square(5).describe()" },
            { call: "Circle(2).describe()", hidden: true },
            { call: "isinstance(Square(2), Rectangle)", hidden: true },
            { call: "Shape(\"Blob\").describe()", hidden: true },
            { call: "[s.describe() for s in (Circle(0), Rectangle(1, 2.5), Square(1.5))]", hidden: true },
            { call: "(Square(3).width, Square(3).height, Square(3).area())", hidden: true },
        ],
        rules: [
            { pattern: "\\bsuper\\s*\\(", message: { en: "Call the parent's `__init__` with `super()`.", de: "Rufe das `__init__` der Elternklasse mit `super()` auf." } },
            { pattern: "class\\s+Square\\s*\\(\\s*Rectangle\\s*\\)", message: { en: "`Square` must be a subclass of `Rectangle`.", de: "`Square` muss eine Unterklasse von `Rectangle` sein." } },
        ],
        hint: {
            en: "`Rectangle`: `super().__init__(\"Rectangle\")`. `Square`: call `super().__init__(side, side)`, then set `self.name = \"Square\"`.",
            de: "`Rectangle`: `super().__init__(\"Rectangle\")`. `Square`: rufe `super().__init__(side, side)` auf und setze dann `self.name = \"Square\"`.",
        },
    },
    {
        id: "class-static-methods",
        title: { en: "Class and static methods", de: "Klassen- und statische Methoden" },
        lesson: {
            en: "Not every method needs an object. A **class method** receives the class (`cls`) instead of `self` and is often an alternative constructor. A **static method** receives nothing special: it is a plain function that lives in the class because it belongs to the topic.\n\n```python\nclass Temperature:\n    def __init__(self, celsius):\n        self.celsius = celsius\n\n    @classmethod\n    def from_fahrenheit(cls, f):\n        return cls((f - 32) * 5 / 9)\n\n    @staticmethod\n    def is_valid(celsius):\n        return celsius >= -273.15\n\nt = Temperature.from_fahrenheit(212)\nprint(t.celsius, Temperature.is_valid(-300))    # 100.0 False\n```\n\nBoth are called on the class, no object needed. Write `cls(...)` rather than the class name, so that subclasses build objects of their own type.\n\nTwo helpers for formatting times: `divmod(a, b)` returns `(a // b, a % b)`, and `f\"{n:02d}\"` pads `n` with a zero to two digits.",
            de: "Nicht jede Methode braucht ein Objekt. Eine **Klassenmethode** bekommt die Klasse (`cls`) statt `self` und ist oft ein alternativer Konstruktor. Eine **statische Methode** bekommt nichts Besonderes: Sie ist eine gewöhnliche Funktion, die in der Klasse wohnt, weil sie zum Thema gehört.\n\n```python\nclass Temperature:\n    def __init__(self, celsius):\n        self.celsius = celsius\n\n    @classmethod\n    def from_fahrenheit(cls, f):\n        return cls((f - 32) * 5 / 9)\n\n    @staticmethod\n    def is_valid(celsius):\n        return celsius >= -273.15\n\nt = Temperature.from_fahrenheit(212)\nprint(t.celsius, Temperature.is_valid(-300))    # 100.0 False\n```\n\nBeide rufst du an der Klasse auf, ohne Objekt. Schreibe `cls(...)` statt des Klassennamens, damit Unterklassen Objekte ihres eigenen Typs bauen.\n\nZwei Helfer zum Formatieren von Zeiten: `divmod(a, b)` liefert `(a // b, a % b)`, und `f\"{n:02d}\"` füllt `n` mit einer Null auf zwei Stellen auf.",
        },
        task: {
            en: "Write a class `Duration` that stores `seconds`. Add the class method `from_text(text)` that parses `\"1:30\"` or `\"2:05:09\"` (minutes:seconds or hours:minutes:seconds) into a `Duration`, the static method `pad(number)` that returns the number as a two-digit string (`7` gives `\"07\"`), and `__str__` returning `H:MM:SS`, e.g. `1:02:05`.",
            de: "Schreibe eine Klasse `Duration`, die `seconds` speichert. Ergänze die Klassenmethode `from_text(text)`, die `\"1:30\"` oder `\"2:05:09\"` (Minuten:Sekunden oder Stunden:Minuten:Sekunden) in eine `Duration` umwandelt, die statische Methode `pad(number)`, die die Zahl als zweistelligen String zurückgibt (`7` ergibt `\"07\"`), und `__str__`, das `H:MM:SS` zurückgibt, z. B. `1:02:05`.",
        },
        starter: "# class Duration: seconds, from_text (classmethod), pad (staticmethod), __str__\nclass Duration:\n    def __init__(self, seconds):\n        self.seconds = seconds\n",
        solution: "class Duration:\n    def __init__(self, seconds):\n        self.seconds = seconds\n\n    @classmethod\n    def from_text(cls, text):\n        total = 0\n        for part in text.split(\":\"):\n            total = total * 60 + int(part)\n        return cls(total)\n\n    @staticmethod\n    def pad(number):\n        return f\"{number:02d}\"\n\n    def __str__(self):\n        hours, rest = divmod(self.seconds, 3600)\n        minutes, seconds = divmod(rest, 60)\n        return f\"{hours}:{Duration.pad(minutes)}:{Duration.pad(seconds)}\"\n",
        tests: [
            { call: "str(Duration.from_text(\"1:30\"))" },
            { call: "Duration.from_text(\"2:05:09\").seconds" },
            { call: "Duration.pad(7)" },
            { call: "Duration.pad(12)", hidden: true },
            { call: "str(Duration(3725))", hidden: true },
            { call: "str(Duration(0))", hidden: true },
            { call: "Duration.from_text(\"10:00:00\").seconds", hidden: true },
            { call: "type(type(\"Sub\", (Duration,), {}).from_text(\"1:00\")).__name__", hidden: true },
        ],
        rules: [
            { pattern: "@classmethod", message: { en: "Mark `from_text` with `@classmethod`.", de: "Markiere `from_text` mit `@classmethod`." } },
            { pattern: "@staticmethod", message: { en: "Mark `pad` with `@staticmethod`.", de: "Markiere `pad` mit `@staticmethod`." } },
        ],
        hint: {
            en: "For `from_text`, fold the parts: `total = total * 60 + int(part)` for each part, then `return cls(total)`. `divmod` helps in `__str__`.",
            de: "Für `from_text` faltest du die Teile: `total = total * 60 + int(part)` für jeden Teil, dann `return cls(total)`. In `__str__` hilft `divmod`.",
        },
    },
    {
        id: "raise-custom-errors",
        title: { en: "Raising and custom exceptions", de: "Fehler auslösen und eigene Exceptions" },
        lesson: {
            en: "Use `raise` to signal that something is wrong. To create your own error type, write a class that inherits from `Exception`. It gets everything it needs from there, so `pass` as its body is enough.\n\n```python\nclass TooYoungError(Exception):\n    pass\n\ndef check_age(age):\n    if age < 18:\n        raise TooYoungError(f\"{age} is too young\")\n    return age\n\ntry:\n    check_age(12)\nexcept TooYoungError as error:\n    print(\"Refused:\", error)    # Refused: 12 is too young\n```\n\nThe text you give the error becomes `str(error)`. Use a built-in error when one fits (`ValueError` for a bad value, `TypeError` for a wrong type) and your own class for problems specific to your program, so callers can catch exactly that case. A `raise` ends the function right away, like `return`.",
            de: "Mit `raise` meldest du, dass etwas nicht stimmt. Einen eigenen Fehlertyp erstellst du als Klasse, die von `Exception` erbt. Sie bekommt von dort alles Nötige, deshalb genügt `pass` als Rumpf.\n\n```python\nclass TooYoungError(Exception):\n    pass\n\ndef check_age(age):\n    if age < 18:\n        raise TooYoungError(f\"{age} is too young\")\n    return age\n\ntry:\n    check_age(12)\nexcept TooYoungError as error:\n    print(\"Refused:\", error)    # Refused: 12 is too young\n```\n\nDer Text, den du dem Fehler mitgibst, wird zu `str(error)`. Nimm einen eingebauten Fehler, wenn einer passt (`ValueError` für einen falschen Wert, `TypeError` für einen falschen Typ), und eine eigene Klasse für Probleme deines Programms, damit Aufrufer genau diesen Fall abfangen können. Ein `raise` beendet die Funktion sofort, wie `return`.",
        },
        task: {
            en: "Define `class InsufficientFunds(Exception)` and a function `withdraw(balance, amount)` that returns `balance - amount`. If `amount` is not positive, raise `ValueError(\"amount must be positive\")`. If `amount` is larger than `balance`, raise `InsufficientFunds(\"not enough money\")`.",
            de: "Definiere `class InsufficientFunds(Exception)` und eine Funktion `withdraw(balance, amount)`, die `balance - amount` zurückgibt. Ist `amount` nicht positiv, löse `ValueError(\"amount must be positive\")` aus. Ist `amount` größer als `balance`, löse `InsufficientFunds(\"not enough money\")` aus.",
        },
        starter: m`# ${L("`class InsufficientFunds` and `withdraw(balance, amount)`", "`class InsufficientFunds` und `withdraw(balance, amount)`")}\nclass InsufficientFunds(Exception):\n    pass\n\ndef withdraw(balance, amount):\n    pass\n`,
        solution: "class InsufficientFunds(Exception):\n    pass\n\ndef withdraw(balance, amount):\n    if amount <= 0:\n        raise ValueError(\"amount must be positive\")\n    if amount > balance:\n        raise InsufficientFunds(\"not enough money\")\n    return balance - amount\n",
        tests: [
            { call: "attempt(withdraw, 100, 30)", setup: "def attempt(f, *args):\n    try:\n        return (\"ok\", f(*args))\n    except Exception as error:\n        return (\"error\", type(error).__name__, str(error))" },
            { call: "attempt(withdraw, 10, 50)", setup: "def attempt(f, *args):\n    try:\n        return (\"ok\", f(*args))\n    except Exception as error:\n        return (\"error\", type(error).__name__, str(error))" },
            { call: "attempt(withdraw, 10, 0)", setup: "def attempt(f, *args):\n    try:\n        return (\"ok\", f(*args))\n    except Exception as error:\n        return (\"error\", type(error).__name__, str(error))", hidden: true },
            { call: "attempt(withdraw, 10, -5)", setup: "def attempt(f, *args):\n    try:\n        return (\"ok\", f(*args))\n    except Exception as error:\n        return (\"error\", type(error).__name__, str(error))", hidden: true },
            { call: "attempt(withdraw, 50, 50)", setup: "def attempt(f, *args):\n    try:\n        return (\"ok\", f(*args))\n    except Exception as error:\n        return (\"error\", type(error).__name__, str(error))", hidden: true },
            { call: "issubclass(InsufficientFunds, Exception)", setup: "def attempt(f, *args):\n    try:\n        return (\"ok\", f(*args))\n    except Exception as error:\n        return (\"error\", type(error).__name__, str(error))", hidden: true },
        ],
        rules: [
            { pattern: "class\\s+InsufficientFunds\\s*\\(\\s*Exception\\s*\\)", message: { en: "Define `class InsufficientFunds(Exception)`.", de: "Definiere `class InsufficientFunds(Exception)`." } },
        ],
        hint: {
            en: "Check the two bad cases first with `if`, each with its own `raise`, then return the difference.",
            de: "Prüfe zuerst die beiden Fehlerfälle mit `if`, jeweils mit eigenem `raise`, und gib dann die Differenz zurück.",
        },
    },
    {
        id: "capstone-inventory",
        title: { en: "Capstone: a shop inventory", de: "Abschluss: ein Warenlager" },
        lesson: {
            en: "Time to combine what you know. A well-built class keeps its state in attributes, offers a few clear methods, reports problems with its own exceptions and works with Python's syntax through dunder methods.\n\n```python\nclass Basket:\n    def __init__(self):\n        self.items = {}                  # state lives in attributes\n\n    def add(self, name):\n        self.items[name] = self.items.get(name, 0) + 1\n\n    def __len__(self):\n        return sum(self.items.values())\n```\n\nPlan before you type:\n\n- which data do I store, and in which shape?\n- which methods change it, which only read it?\n- which situations are errors, and which exception fits?\n\nThen build one method at a time and try it. `del self.items[name]` removes an entry from a dict. A dict of dicts converts to JSON with `json.dumps` without extra work.",
            de: "Zeit, alles zu kombinieren. Eine gut gebaute Klasse hält ihren Zustand in Attributen, bietet wenige klare Methoden, meldet Probleme mit eigenen Exceptions und arbeitet über Dunder-Methoden mit Pythons Syntax zusammen.\n\n```python\nclass Basket:\n    def __init__(self):\n        self.items = {}                  # Zustand steckt in Attributen\n\n    def add(self, name):\n        self.items[name] = self.items.get(name, 0) + 1\n\n    def __len__(self):\n        return sum(self.items.values())\n```\n\nPlane, bevor du tippst:\n\n- welche Daten speichere ich, und in welcher Form?\n- welche Methoden ändern sie, welche lesen nur?\n- welche Situationen sind Fehler, und welche Exception passt?\n\nBaue dann Methode für Methode und probiere sie aus. `del self.items[name]` entfernt einen Eintrag aus einem Dict. Ein Dict aus Dicts wird mit `json.dumps` ohne Mehraufwand zu JSON.",
        },
        task: {
            en: "Write `class OutOfStock(Exception)` and `class Inventory` with `add(name, quantity, price)` (adds the quantity and sets the price), `remove(name, quantity)` (takes stock out; if there is too little or the item is unknown, raise `OutOfStock(f\"only {have} {name} left\")` where `have` is the current quantity, 0 if unknown; an item that reaches 0 disappears) and `total_value()` (sum of quantity times price, rounded to 2 decimals). Also support `len(inventory)` for the number of different items and `to_json()`, which returns JSON text of `{name: {\"quantity\": q, \"price\": p}}` with sorted keys.",
            de: "Schreibe `class OutOfStock(Exception)` und `class Inventory` mit `add(name, quantity, price)` (erhöht die Menge und setzt den Preis), `remove(name, quantity)` (nimmt Bestand heraus; ist zu wenig da oder der Artikel unbekannt, löse `OutOfStock(f\"only {have} {name} left\")` aus, wobei `have` die aktuelle Menge ist, 0 bei unbekannten Artikeln; ein Artikel mit Menge 0 verschwindet) und `total_value()` (Summe aus Menge mal Preis, auf 2 Nachkommastellen gerundet). Außerdem soll `len(inventory)` die Zahl der verschiedenen Artikel liefern und `to_json()` den JSON-Text von `{name: {\"quantity\": q, \"price\": p}}` mit sortierten Schlüsseln zurückgeben.",
        },
        starter: m`import json\n\n# ${L("`Inventory` with `add`, `remove`, `total_value`, `__len__` and `to_json`", "`Inventory` mit `add`, `remove`, `total_value`, `__len__` und `to_json`")}\nclass OutOfStock(Exception):\n    pass\n\nclass Inventory:\n    pass\n`,
        solution: "import json\n\nclass OutOfStock(Exception):\n    pass\n\nclass Inventory:\n    def __init__(self):\n        self.items = {}\n\n    def add(self, name, quantity, price):\n        have = self.items.get(name, {\"quantity\": 0})[\"quantity\"]\n        self.items[name] = {\"quantity\": have + quantity, \"price\": price}\n\n    def remove(self, name, quantity):\n        have = self.items.get(name, {\"quantity\": 0})[\"quantity\"]\n        if quantity > have:\n            raise OutOfStock(f\"only {have} {name} left\")\n        if name in self.items:\n            self.items[name][\"quantity\"] -= quantity\n            if self.items[name][\"quantity\"] == 0:\n                del self.items[name]\n\n    def total_value(self):\n        return round(sum(i[\"quantity\"] * i[\"price\"] for i in self.items.values()), 2)\n\n    def __len__(self):\n        return len(self.items)\n\n    def to_json(self):\n        return json.dumps(self.items, sort_keys=True)\n",
        tests: [
            { call: "(lambda i: (i.total_value(), len(i), i.to_json()))(build())", setup: "def attempt(f, *args):\n    try:\n        return (\"ok\", f(*args))\n    except Exception as error:\n        return (\"error\", type(error).__name__, str(error))\n\ndef build():\n    inv = Inventory()\n    inv.add(\"pear\", 4, 0.5)\n    inv.add(\"apple\", 3, 1.25)\n    return inv" },
            { call: "(lambda i: (i.remove(\"pear\", 4), len(i), i.total_value())[1:])(build())", setup: "def attempt(f, *args):\n    try:\n        return (\"ok\", f(*args))\n    except Exception as error:\n        return (\"error\", type(error).__name__, str(error))\n\ndef build():\n    inv = Inventory()\n    inv.add(\"pear\", 4, 0.5)\n    inv.add(\"apple\", 3, 1.25)\n    return inv" },
            { call: "attempt(lambda i: i.remove(\"apple\", 5), build())", setup: "def attempt(f, *args):\n    try:\n        return (\"ok\", f(*args))\n    except Exception as error:\n        return (\"error\", type(error).__name__, str(error))\n\ndef build():\n    inv = Inventory()\n    inv.add(\"pear\", 4, 0.5)\n    inv.add(\"apple\", 3, 1.25)\n    return inv", hidden: true },
            { call: "attempt(lambda i: i.remove(\"kiwi\", 1), build())", setup: "def attempt(f, *args):\n    try:\n        return (\"ok\", f(*args))\n    except Exception as error:\n        return (\"error\", type(error).__name__, str(error))\n\ndef build():\n    inv = Inventory()\n    inv.add(\"pear\", 4, 0.5)\n    inv.add(\"apple\", 3, 1.25)\n    return inv", hidden: true },
            { call: "(lambda i: (i.add(\"apple\", 2, 2.0), i.total_value(), len(i))[1:])(build())", setup: "def attempt(f, *args):\n    try:\n        return (\"ok\", f(*args))\n    except Exception as error:\n        return (\"error\", type(error).__name__, str(error))\n\ndef build():\n    inv = Inventory()\n    inv.add(\"pear\", 4, 0.5)\n    inv.add(\"apple\", 3, 1.25)\n    return inv", hidden: true },
            { call: "(lambda i: (len(i), i.total_value(), i.to_json()))(Inventory())", setup: "def attempt(f, *args):\n    try:\n        return (\"ok\", f(*args))\n    except Exception as error:\n        return (\"error\", type(error).__name__, str(error))\n\ndef build():\n    inv = Inventory()\n    inv.add(\"pear\", 4, 0.5)\n    inv.add(\"apple\", 3, 1.25)\n    return inv", hidden: true },
            { call: "(lambda i: (i.add(\"x\", 3, 0.1), i.total_value())[1:])(Inventory())", setup: "def attempt(f, *args):\n    try:\n        return (\"ok\", f(*args))\n    except Exception as error:\n        return (\"error\", type(error).__name__, str(error))\n\ndef build():\n    inv = Inventory()\n    inv.add(\"pear\", 4, 0.5)\n    inv.add(\"apple\", 3, 1.25)\n    return inv", hidden: true },
            { call: "(lambda i: (i.remove(\"apple\", 1), i.to_json())[1:])(build())", setup: "def attempt(f, *args):\n    try:\n        return (\"ok\", f(*args))\n    except Exception as error:\n        return (\"error\", type(error).__name__, str(error))\n\ndef build():\n    inv = Inventory()\n    inv.add(\"pear\", 4, 0.5)\n    inv.add(\"apple\", 3, 1.25)\n    return inv", hidden: true },
        ],
        rules: [
            { pattern: "def\\s+__len__", message: { en: "Define `__len__` so `len(inventory)` works.", de: "Definiere `__len__`, damit `len(inventory)` funktioniert." } },
            { pattern: "\\bdumps\\s*\\(", message: { en: "Build `to_json` with `json.dumps`.", de: "Baue `to_json` mit `json.dumps`." } },
        ],
        hint: {
            en: "Store items as `{name: {\"quantity\": q, \"price\": p}}`: then `to_json` is one `json.dumps` call and `__len__` is `len(self.items)`.",
            de: "Speichere Artikel als `{name: {\"quantity\": q, \"price\": p}}`: Dann ist `to_json` ein einziger `json.dumps`-Aufruf und `__len__` einfach `len(self.items)`.",
        },
    },
];
