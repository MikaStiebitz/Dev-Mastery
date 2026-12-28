import { L, m, same } from "@mastery/i18n/text";

import type { PythonLevel } from "./types";

/**
 * Python Basics: from the first print() to functions and dictionaries.
 * Level ids are never renamed (saves and accounts key on them); add a level instead.
 */
export const BEGINNER_LEVELS: readonly PythonLevel[] = [
    {
        id: "hello-world",
        title: { en: "Hello, Python", de: "Hallo, Python" },
        lesson: {
            en: "A program is a list of instructions that Python runs from top to bottom.\n\n`print()` shows something on the screen. Text goes in quotes:\n\n```python\nprint(\"Hello!\")\n```\n\nThe quotes can be single or double, but they must match. Everything between them is printed exactly as written.\n\nA line that starts with `#` is a **comment**: a note for people, which Python skips.",
            de: "Ein Programm ist eine Liste von Anweisungen, die Python von oben nach unten ausführt.\n\n`print()` zeigt etwas auf dem Bildschirm an. Text steht in Anführungszeichen:\n\n```python\nprint(\"Hallo!\")\n```\n\nDie Anführungszeichen dürfen einfach oder doppelt sein, müssen aber zusammenpassen. Alles dazwischen wird genau so ausgegeben.\n\nEine Zeile, die mit `#` beginnt, ist ein **Kommentar**: eine Notiz für Menschen, die Python überspringt.",
        },
        task: {
            en: "Print the text `Hello, Python!` on one line.",
            de: "Gib den Text `Hello, Python!` in einer Zeile aus.",
        },
        starter: m`# ${L("Print the greeting", "Gib die Begrüßung aus")}\n`,
        solution: 'print("Hello, Python!")',
        // The same output every time: the hidden test only guards against an answer that is not a program at all.
        tests: [{}, { hidden: true, stdin: ["ignored"] }, { hidden: true, setup: "x = 1" }],
        hint: {
            en: "Put the text between quotes inside the parentheses of `print()`.",
            de: "Setze den Text in Anführungszeichen in die Klammern von `print()`.",
        },
    },
    {
        id: "variables",
        title: { en: "Variables", de: "Variablen" },
        lesson: {
            en: "A variable is a name for a value. You create it with `=`:\n\n```python\nscore = 10\nscore = score + 1\nprint(score)\n```\n\nThe line `score = score + 1` first works out the right side (10 + 1) and then stores the result under the name `score`, so this prints `11`.\n\nTo copy a value into another variable, write `b = a`. Both names now hold the same value. If you overwrite a variable, its old value is gone, unless you saved it somewhere first.",
            de: "Eine Variable ist ein Name für einen Wert. Du legst sie mit `=` an:\n\n```python\nscore = 10\nscore = score + 1\nprint(score)\n```\n\nDie Zeile `score = score + 1` rechnet zuerst die rechte Seite aus (10 + 1) und speichert das Ergebnis dann unter dem Namen `score`. Das Programm gibt also `11` aus.\n\nUm einen Wert in eine andere Variable zu kopieren, schreibst du `b = a`. Beide Namen halten dann denselben Wert. Überschreibst du eine Variable, ist der alte Wert weg, es sei denn, du hast ihn vorher irgendwo gesichert.",
        },
        task: {
            en: "The variables `a` and `b` already exist. Swap their values, so that `a` holds the old value of `b` and `b` the old value of `a`.",
            de: "Die Variablen `a` und `b` gibt es schon. Vertausche ihre Werte, sodass `a` den alten Wert von `b` hält und `b` den alten Wert von `a`.",
        },
        starter: m`# ${L("`a` and `b` already exist with some values.", "`a` und `b` gibt es schon, mit irgendwelchen Werten.")}\n# ${L("Swap them. Do not print anything.", "Vertausche sie. Gib nichts aus.")}\n`,
        solution: `temp = a\na = b\nb = temp`,
        tests: [
            { setup: "a = 1\nb = 2", call: "(a, b)" },
            { setup: "a = 'left'\nb = 'right'", call: "(a, b)" },
            { setup: "a = 10\nb = -4", call: "(a, b)", hidden: true },
            { setup: "a = 0\nb = 0", call: "(a, b)", hidden: true },
            { setup: "a = 3.5\nb = 'x'", call: "(a, b)", hidden: true },
        ],
        hint: {
            en: "Overwriting `a` destroys its value. Park one of the values in a third variable first.",
            de: "Wenn du `a` überschreibst, ist sein Wert weg. Lege einen der Werte zuerst in einer dritten Variable ab.",
        },
    },
    {
        id: "numbers-and-math",
        title: { en: "Numbers and math", de: "Zahlen und Rechnen" },
        lesson: {
            en: "Python is a calculator: `+`, `-`, `*`, `/` (always a decimal result), `//` (division that rounds down to a whole number), `%` (the remainder) and `**` (power).\n\n```python\nprint(7 / 2)     # 3.5\nprint(7 // 2)    # 3\nprint(7 % 2)     # 1\nprint(2 ** 10)   # 1024\nprint(round(3.14159, 2))   # 3.14\n```\n\n`//` and `%` belong together: 130 seconds are `130 // 60` = 2 minutes and `130 % 60` = 10 seconds left over. Brackets work as in maths, and `*`, `/`, `//`, `%` bind tighter than `+` and `-`.",
            de: "Python ist ein Taschenrechner: `+`, `-`, `*`, `/` (Ergebnis immer mit Komma), `//` (Division, die auf eine ganze Zahl abrundet), `%` (der Rest) und `**` (Potenz).\n\n```python\nprint(7 / 2)     # 3.5\nprint(7 // 2)    # 3\nprint(7 % 2)     # 1\nprint(2 ** 10)   # 1024\nprint(round(3.14159, 2))   # 3.14\n```\n\n`//` und `%` gehören zusammen: 130 Sekunden sind `130 // 60` = 2 Minuten und `130 % 60` = 10 Sekunden Rest. Klammern funktionieren wie in der Mathematik, und `*`, `/`, `//`, `%` binden stärker als `+` und `-`.",
        },
        task: {
            en: "The variable `total_seconds` exists. Print the hours, the minutes and the seconds it consists of, each on its own line (3725 seconds are 1 hour, 2 minutes and 5 seconds).",
            de: "Die Variable `total_seconds` gibt es schon. Gib die Stunden, die Minuten und die Sekunden aus, aus denen sie besteht, jeweils in einer eigenen Zeile (3725 Sekunden sind 1 Stunde, 2 Minuten und 5 Sekunden).",
        },
        starter: m`# ${L("`total_seconds` already exists.", "`total_seconds` gibt es schon.")}\n# ${L("Print hours, minutes and seconds, one per line.", "Gib Stunden, Minuten und Sekunden aus, je eine Zeile.")}\nhours = total_seconds // 3600\n`,
        solution: `hours = total_seconds // 3600\nminutes = total_seconds % 3600 // 60\nseconds = total_seconds % 60\nprint(hours)\nprint(minutes)\nprint(seconds)`,
        tests: [
            { setup: "total_seconds = 3725" },
            { setup: "total_seconds = 125" },
            { setup: "total_seconds = 59", hidden: true },
            { setup: "total_seconds = 3600", hidden: true },
            { setup: "total_seconds = 90061", hidden: true },
            { setup: "total_seconds = 0", hidden: true },
        ],
        hint: {
            en: "Hours: `// 3600`. After that, `% 3600` is what is left over. Work out the minutes from the leftover.",
            de: "Stunden: `// 3600`. Danach ist `% 3600` der Rest. Berechne die Minuten aus diesem Rest.",
        },
    },
    {
        id: "text-and-fstrings",
        title: { en: "Text and f-strings", de: "Text und f-Strings" },
        lesson: {
            en: "Text in Python is called a **string**. You can join strings with `+`, but it is much more convenient to use an **f-string**: write an `f` before the quotes and put variables or whole expressions in curly braces.\n\n```python\nname = 'Ada'\nprint('Hi, ' + name + '!')\nprint(f'Hi, {name}! Your name has {len(name)} letters.')\n```\n\n`len()` counts the characters of a string. `+` can only join a string with another string, while an f-string happily takes numbers as well and converts them for you.",
            de: "Text heißt in Python **String**. Strings kannst du mit `+` verbinden, bequemer sind aber **f-Strings**: Schreibe ein `f` vor die Anführungszeichen und setze Variablen oder ganze Ausdrücke in geschweifte Klammern.\n\n```python\nname = 'Ada'\nprint('Hi, ' + name + '!')\nprint(f'Hi, {name}! Dein Name hat {len(name)} Buchstaben.')\n```\n\n`len()` zählt die Zeichen eines Strings. `+` kann einen String nur mit einem anderen String verbinden, ein f-String nimmt dagegen auch Zahlen und wandelt sie für dich um.",
        },
        task: {
            en: "The variables `name` (text) and `age` (number) exist. Print two lines: `Hello, <name>!` and `<name> has <n> letters and is <age> years old.` where `<n>` is the length of the name.",
            de: "Die Variablen `name` (Text) und `age` (Zahl) gibt es schon. Gib zwei Zeilen aus: `Hello, <name>!` und `<name> has <n> letters and is <age> years old.`, wobei `<n>` die Länge des Namens ist.",
        },
        starter: m`# ${L("`name` and `age` already exist.", "`name` und `age` gibt es schon.")}\n# ${L("Line 1: `Hello, <name>!`", "Zeile 1: `Hello, <name>!`")}\n# ${L("Line 2: `<name> has <n> letters and is <age> years old.`", "Zeile 2: `<name> has <n> letters and is <age> years old.`")}\nprint(f"Hello, {name}!")\n`,
        solution: `print(f"Hello, {name}!")\nprint(f"{name} has {len(name)} letters and is {age} years old.")`,
        tests: [
            { setup: "name = 'Ada'\nage = 36" },
            { setup: "name = 'Alexander'\nage = 7" },
            { setup: "name = 'Jo'\nage = 100", hidden: true },
            { setup: "name = 'Bartholomew'\nage = 1", hidden: true },
            { setup: "name = ''\nage = 0", hidden: true },
        ],
        hint: {
            en: "Write `f\"...\"` and put `{name}`, `{len(name)}` and `{age}` where they belong.",
            de: "Schreibe `f\"...\"` und setze `{name}`, `{len(name)}` und `{age}` an die passenden Stellen.",
        },
    },
    {
        id: "user-input",
        title: { en: "Asking the user", de: "Eingaben abfragen" },
        lesson: {
            en: "`input()` waits for the user to type a line and returns it as **text**, even if it looks like a number. Convert it with `int()` for whole numbers or `float()` for decimals:\n\n```python\nname = input()\nage = int(input())\nheight = float(input())\nprint(f'{name} is {age + 1} next year')\n```\n\nEvery `input()` call reads the next line. Without a conversion `'3' + '4'` would be `'34'`, not `7`. You can put a question in the brackets, like `input('Your name? ')`. It is shown before the program waits, and the tests ignore it: they only compare what you `print()`.",
            de: "`input()` wartet, bis der Nutzer eine Zeile tippt, und liefert sie als **Text** zurück, auch wenn sie wie eine Zahl aussieht. Mit `int()` wandelst du in eine ganze Zahl um, mit `float()` in eine Dezimalzahl:\n\n```python\nname = input()\nage = int(input())\nheight = float(input())\nprint(f'{name} ist nächstes Jahr {age + 1}')\n```\n\nJeder `input()`-Aufruf liest die nächste Zeile. Ohne Umwandlung wäre `'3' + '4'` gleich `'34'`, nicht `7`. Du kannst eine Frage in die Klammern schreiben, etwa `input('Wie heißt du? ')`. Sie erscheint, bevor das Programm wartet, und die Tests ignorieren sie: Sie vergleichen nur, was du mit `print()` ausgibst.",
        },
        task: {
            en: "Read a name, then a price (a decimal like `2.5`), then a quantity (a whole number), each on its own line. Print `<name>: <price * quantity>`, for example `Tea: 10.0`.",
            de: "Lies einen Namen, dann einen Preis (eine Dezimalzahl wie `2.5`) und dann eine Menge (eine ganze Zahl), jeweils in einer eigenen Zeile. Gib `<Name>: <Preis * Menge>` aus, zum Beispiel `Tea: 10.0`.",
        },
        starter: m`# ${L('Read name, price and quantity (one line each), then print "<name>: <price * quantity>".', 'Lies Name, Preis und Menge (je eine Zeile) und gib dann "<Name>: <Preis * Menge>" aus.')}\nname = input()\n`,
        solution: `name = input()\nprice = float(input())\nquantity = int(input())\nprint(f"{name}: {price * quantity}")`,
        tests: [
            { stdin: ["Tea", "2.5", "4"] },
            { stdin: ["Cake", "3.25", "2"] },
            { stdin: ["Pen", "0.5", "0"], hidden: true },
            { stdin: ["Book", "12", "1"], hidden: true },
            { stdin: ["Stamp", "0.75", "8"], hidden: true },
        ],
        hint: {
            en: "The price needs `float(input())`, the quantity `int(input())`. Then multiply them inside the f-string.",
            de: "Der Preis braucht `float(input())`, die Menge `int(input())`. Multipliziere die beiden dann im f-String.",
        },
    },
    {
        id: "type-conversion",
        title: { en: "Changing types", de: "Typen umwandeln" },
        lesson: {
            en: "Every value has a **type**: `str` (text), `int` (whole number), `float` (decimal number) or `bool`. `type(value)` tells you which one it is. Python does not mix text and numbers on its own: `'Age: ' + 36` is a `TypeError`. You **convert** the value first:\n\n```python\nprint('Age: ' + str(36))   # Age: 36\nprint(int('12') + 1)       # 13\nprint(float('2.5') * 2)    # 5.0\nprint(int(3.9))            # 3\nprint(len(str(2026)))      # 4\n```\n\n`str()` turns anything into text, `int()` and `float()` read a number from text. `int('2.5')` raises a `ValueError`: go through `float` first. From a `float`, `int()` cuts off the decimals and does not round.",
            de: "Jeder Wert hat einen **Typ**: `str` (Text), `int` (ganze Zahl), `float` (Dezimalzahl) oder `bool`. `type(wert)` verrät dir, welcher es ist. Python mischt Text und Zahlen nicht von allein: `'Alter: ' + 36` ist ein `TypeError`. Du **wandelst** den Wert zuerst um:\n\n```python\nprint('Alter: ' + str(36))   # Alter: 36\nprint(int('12') + 1)       # 13\nprint(float('2.5') * 2)    # 5.0\nprint(int(3.9))            # 3\nprint(len(str(2026)))      # 4\n```\n\n`str()` macht aus allem einen Text, `int()` und `float()` lesen eine Zahl aus einem Text. `int('2.5')` löst einen `ValueError` aus: Geh zuerst über `float`. Bei einem `float` schneidet `int()` die Nachkommastellen ab und rundet nicht.",
        },
        task: {
            en: "The variables `number` (a whole number, 0 or more), `width` and `height` (texts holding numbers, like `'2.5'`) exist. Print three lines: how many digits `number` has; the area `width` times `height` as a decimal number; and that area with the decimals cut off.",
            de: "Die Variablen `number` (eine ganze Zahl, mindestens 0), `width` und `height` (Texte mit Zahlen, etwa `'2.5'`) gibt es schon. Gib drei Zeilen aus: wie viele Ziffern `number` hat; die Fläche `width` mal `height` als Dezimalzahl; und diese Fläche mit abgeschnittenen Nachkommastellen.",
        },
        starter: m`# ${L("`number`, `width` and `height` already exist.", "`number`, `width` und `height` gibt es schon.")}\n# ${L("Print the number of digits, the area and the area without decimals.", "Gib die Anzahl der Ziffern, die Fläche und die Fläche ohne Nachkommastellen aus.")}\n`,
        solution: `print(len(str(number)))\narea = float(width) * float(height)\nprint(area)\nprint(int(area))`,
        tests: [
            { setup: "number = 2026\nwidth = '2.5'\nheight = '4'" },
            { setup: "number = 7\nwidth = '1.5'\nheight = '3'" },
            { setup: "number = 0\nwidth = '10'\nheight = '10'", hidden: true },
            { setup: "number = 1000000\nwidth = '0.5'\nheight = '0.5'", hidden: true },
            { setup: "number = 45\nwidth = '2.5'\nheight = '1.5'", hidden: true },
        ],
        hint: {
            en: "`len()` does not work on a number, but it does on `str(number)`. Turn `width` and `height` into numbers with `float()`.",
            de: "`len()` funktioniert nicht bei einer Zahl, wohl aber bei `str(number)`. Mach aus `width` und `height` mit `float()` Zahlen.",
        },
    },
    {
        id: "comparisons",
        title: { en: "Comparisons", de: "Vergleiche" },
        lesson: {
            en: "A comparison asks a yes/no question and gives a **boolean**: `True` or `False`.\n\n```python\nage = 17\nprint(age >= 18)   # False\nprint(age == 17)   # True\nprint(age != 17)   # False\n```\n\nThe operators are `==` (equal), `!=` (not equal), `<` and `>` (smaller, greater) and `<=` and `>=` (smaller or equal, greater or equal). Careful: a single `=` stores a value, a double `==` compares. Strings can be compared too, and capitals matter: `'A' == 'a'` is `False`.",
            de: "Ein Vergleich stellt eine Ja/Nein-Frage und liefert einen **Boolean**: `True` oder `False`.\n\n```python\nage = 17\nprint(age >= 18)   # False\nprint(age == 17)   # True\nprint(age != 17)   # False\n```\n\nDie Operatoren sind `==` (gleich), `!=` (ungleich), `<` und `>` (kleiner, größer) sowie `<=` und `>=` (kleiner oder gleich, größer oder gleich). Vorsicht: Ein einzelnes `=` speichert einen Wert, ein doppeltes `==` vergleicht. Auch Strings lassen sich vergleichen, und Großbuchstaben zählen: `'A' == 'a'` ist `False`.",
        },
        task: {
            en: "The variables `a` and `b` exist. Print three lines: whether `a` is greater than `b`, whether `a` equals `b`, and whether `a` is less than or equal to `b`.",
            de: "Die Variablen `a` und `b` gibt es schon. Gib drei Zeilen aus: ob `a` größer als `b` ist, ob `a` gleich `b` ist und ob `a` kleiner oder gleich `b` ist.",
        },
        starter: m`# ${L("`a` and `b` already exist.", "`a` und `b` gibt es schon.")}\n# ${L('Print: `a > b`, `a == b`, and "`a` is less than or equal to `b`".', 'Gib aus: `a > b`, `a == b` und "`a` ist kleiner oder gleich `b`".')}\nprint(a > b)\n`,
        solution: `print(a > b)\nprint(a == b)\nprint(a <= b)`,
        tests: [
            { setup: "a = 3\nb = 5" },
            { setup: "a = 8\nb = 2" },
            { setup: "a = 5\nb = 5", hidden: true },
            { setup: "a = -4\nb = -9", hidden: true },
            { setup: "a = 'apple'\nb = 'apple'", hidden: true },
        ],
        hint: {
            en: "Each line is one `print()` of one comparison. For the last one you need `<=`.",
            de: "Jede Zeile ist ein `print()` mit einem Vergleich. Für die letzte brauchst du `<=`.",
        },
    },
    {
        id: "if-else",
        title: { en: "if and else", de: "if und else" },
        lesson: {
            en: "`if` runs a block of code only when a condition is `True`. `else` is the alternative. The line before a block ends with a colon, and the block itself is **indented** by four spaces:\n\n```python\ntemperature = int(input())\nif temperature > 25:\n    print('warm')\nelse:\n    print('cool')\n```\n\nThe indentation is how Python knows which lines belong to the `if`. A typical condition is a remainder check: `n % 5 == 0` asks whether `n` is divisible by 5.",
            de: "`if` führt einen Codeblock nur aus, wenn eine Bedingung `True` ist. `else` ist die Alternative. Die Zeile vor einem Block endet mit einem Doppelpunkt, und der Block selbst ist um vier Leerzeichen **eingerückt**:\n\n```python\ntemperature = int(input())\nif temperature > 25:\n    print('warm')\nelse:\n    print('kühl')\n```\n\nAn der Einrückung erkennt Python, welche Zeilen zum `if` gehören. Eine typische Bedingung ist ein Resttest: `n % 5 == 0` fragt, ob `n` durch 5 teilbar ist.",
        },
        task: {
            en: "Read a whole number and print `even` if it is even, otherwise `odd`.",
            de: "Lies eine ganze Zahl und gib `even` aus, wenn sie gerade ist, sonst `odd`.",
        },
        starter: m`# ${L('Read a whole number. Print `"even"` or `"odd"`.', 'Lies eine ganze Zahl. Gib `"even"` oder `"odd"` aus.')}\nn = int(input())\n`,
        solution: `n = int(input())\nif n % 2 == 0:\n    print("even")\nelse:\n    print("odd")`,
        tests: [
            { stdin: ["4"] },
            { stdin: ["7"] },
            { stdin: ["0"], hidden: true },
            { stdin: ["-3"], hidden: true },
            { stdin: ["1001"], hidden: true },
        ],
        hint: {
            en: "A number is even when dividing it by 2 leaves remainder 0: `n % 2 == 0`.",
            de: "Eine Zahl ist gerade, wenn die Division durch 2 den Rest 0 lässt: `n % 2 == 0`.",
        },
    },
    {
        id: "elif-chain",
        title: { en: "Many cases with elif", de: "Viele Fälle mit elif" },
        lesson: {
            en: "For more than two outcomes, chain conditions with `elif` (short for \"else if\"). Python checks them from top to bottom and runs only the **first** block whose condition is true:\n\n```python\nscore = int(input())\nif score >= 90:\n    print('A')\nelif score >= 80:\n    print('B')\nelse:\n    print('C or below')\n```\n\nBecause the order matters, put the strictest condition first. The final `else` is optional and catches everything that is left. Separate `if` statements in a row are different: each of them is checked on its own.",
            de: "Bei mehr als zwei Ergebnissen verkettest du Bedingungen mit `elif` (kurz für „else if“). Python prüft sie von oben nach unten und führt nur den **ersten** Block aus, dessen Bedingung stimmt:\n\n```python\nscore = int(input())\nif score >= 90:\n    print('A')\nelif score >= 80:\n    print('B')\nelse:\n    print('C oder schlechter')\n```\n\nWeil die Reihenfolge zählt, steht die strengste Bedingung zuerst. Das abschließende `else` ist optional und fängt alles auf, was übrig bleibt. Mehrere `if` hintereinander sind etwas anderes: Jedes wird für sich geprüft.",
        },
        task: {
            en: "Read a score from 0 to 100 and print its grade: `A` from 90, `B` from 80, `C` from 70, `D` from 60, otherwise `F`.",
            de: "Lies eine Punktzahl von 0 bis 100 und gib die Note aus: `A` ab 90, `B` ab 80, `C` ab 70, `D` ab 60, sonst `F`.",
        },
        starter: m`# ${L("Read a score and print its grade: `A` (90+), `B` (80+), `C` (70+), `D` (60+), else `F`.", "Lies eine Punktzahl und gib die Note aus: `A` (90+), `B` (80+), `C` (70+), `D` (60+), sonst `F`.")}\nscore = int(input())\nif score >= 90:\n    print("A")\n`,
        solution: `score = int(input())\nif score >= 90:\n    print("A")\nelif score >= 80:\n    print("B")\nelif score >= 70:\n    print("C")\nelif score >= 60:\n    print("D")\nelse:\n    print("F")`,
        tests: [
            { stdin: ["95"] },
            { stdin: ["72"] },
            { stdin: ["90"], hidden: true },
            { stdin: ["79"], hidden: true },
            { stdin: ["60"], hidden: true },
            { stdin: ["59"], hidden: true },
        ],
        hint: {
            en: "Start with `>= 90`, then continue with `elif` for 80, 70 and 60. `else` handles the rest.",
            de: "Beginne mit `>= 90`, mache dann mit `elif` für 80, 70 und 60 weiter. `else` übernimmt den Rest.",
        },
    },
    {
        id: "logic-operators",
        title: same("and, or, not, in"),
        lesson: {
            en: "`and`, `or` and `not` combine conditions. `a and b` needs both to be true, `a or b` needs at least one, `not a` flips the answer. `in` asks whether something is contained in a string (or, later, in a list):\n\n```python\nage = 15\nprint(age >= 13 and age < 20)   # True\nprint(age < 6 or age > 65)      # False\nprint(not age == 15)            # False\nprint('a' in 'banana')          # True\n```\n\nWhen you mix `and` with `or`, use brackets to make the order clear: `a and (b or c)`.",
            de: "`and`, `or` und `not` verknüpfen Bedingungen. `a and b` braucht beide wahr, `a or b` mindestens eine, `not a` dreht das Ergebnis um. `in` fragt, ob etwas in einem String (oder später in einer Liste) enthalten ist:\n\n```python\nage = 15\nprint(age >= 13 and age < 20)   # True\nprint(age < 6 or age > 65)      # False\nprint(not age == 15)            # False\nprint('a' in 'banana')          # True\n```\n\nWenn du `and` mit `or` mischst, setze Klammern, damit die Reihenfolge klar ist: `a and (b or c)`.",
        },
        task: {
            en: "Read a year and print `leap` if it is a leap year, otherwise `common`. A year is a leap year if it is divisible by 4, but not by 100, unless it is also divisible by 400 (2000 was a leap year, 1900 was not).",
            de: "Lies ein Jahr und gib `leap` aus, wenn es ein Schaltjahr ist, sonst `common`. Ein Jahr ist ein Schaltjahr, wenn es durch 4 teilbar ist, aber nicht durch 100, es sei denn, es ist auch durch 400 teilbar (2000 war ein Schaltjahr, 1900 nicht).",
        },
        starter: m`# ${L('Read a year. Print `"leap"` or `"common"`.', 'Lies ein Jahr. Gib `"leap"` oder `"common"` aus.')}\nyear = int(input())\nif year % 4 == 0:\n    print("leap")\nelse:\n    print("common")\n`,
        solution: `year = int(input())\nif year % 4 == 0 and (year % 100 != 0 or year % 400 == 0):\n    print("leap")\nelse:\n    print("common")`,
        tests: [
            { stdin: ["2024"] },
            { stdin: ["2023"] },
            { stdin: ["1900"], hidden: true },
            { stdin: ["2000"], hidden: true },
            { stdin: ["1996"], hidden: true },
        ],
        hint: {
            en: "Divisible by 4 and (not divisible by 100 or divisible by 400). Mind the brackets.",
            de: "Durch 4 teilbar und (nicht durch 100 teilbar oder durch 400 teilbar). Achte auf die Klammern.",
        },
    },
    {
        id: "while-loop",
        title: { en: "The while loop", de: "Die while-Schleife" },
        lesson: {
            en: "A `while` loop repeats its block as long as the condition is `True`. Something inside the loop has to change the condition, otherwise it never ends:\n\n```python\ncount = 1\nwhile count <= 3:\n    print(count)\n    count += 1\nprint('done')\n```\n\nThis prints 1, 2, 3 and then `done` (the last line is not indented, so it runs once after the loop). `count += 1` is short for `count = count + 1`. The condition is checked before every round, so a loop may also run zero times.\n\nInside a loop, `break` leaves it at once and `continue` jumps to the next round.",
            de: "Eine `while`-Schleife wiederholt ihren Block, solange die Bedingung `True` ist. Irgendetwas in der Schleife muss die Bedingung ändern, sonst endet sie nie:\n\n```python\ncount = 1\nwhile count <= 3:\n    print(count)\n    count += 1\nprint('fertig')\n```\n\nDas gibt 1, 2, 3 und dann `fertig` aus (die letzte Zeile ist nicht eingerückt, läuft also einmal nach der Schleife). `count += 1` ist die Kurzform von `count = count + 1`. Die Bedingung wird vor jeder Runde geprüft, eine Schleife kann also auch null Mal laufen.\n\nIn einer Schleife verlässt `break` sie sofort, und `continue` springt zur nächsten Runde.",
        },
        task: {
            en: "Read a whole number `n` and count down with a `while` loop: print n, n-1, ... down to 1, one per line, then print `Liftoff!`. If n is 0 or less, print only `Liftoff!`.",
            de: "Lies eine ganze Zahl `n` und zähle mit einer `while`-Schleife herunter: Gib n, n-1, ... bis 1 aus, je eine pro Zeile, und danach `Liftoff!`. Ist n gleich 0 oder kleiner, gib nur `Liftoff!` aus.",
        },
        starter: m`# ${L('Count down from `n` to 1 with a `while` loop, then print `"Liftoff!"`.', 'Zähle mit einer `while`-Schleife von `n` bis 1 herunter und gib dann `"Liftoff!"` aus.')}\nn = int(input())\n`,
        solution: `n = int(input())\nwhile n > 0:\n    print(n)\n    n -= 1\nprint("Liftoff!")`,
        tests: [
            { stdin: ["3"] },
            { stdin: ["1"], hidden: true },
            { stdin: ["0"], hidden: true },
            { stdin: ["10"], hidden: true },
            { stdin: ["-2"], hidden: true },
        ],
        rules: [
            {
                pattern: "\\bwhile\\b",
                message: { en: "Use a `while` loop for the countdown.", de: "Benutze eine `while`-Schleife für den Countdown." },
            },
        ],
        hint: {
            en: "Loop while `n > 0`: print `n`, then reduce it by 1. Print `Liftoff!` after the loop.",
            de: "Wiederhole, solange `n > 0` gilt: `n` ausgeben, dann um 1 verkleinern. `Liftoff!` kommt nach der Schleife.",
        },
    },
    {
        id: "for-range",
        title: { en: "for and range", de: "for und range" },
        lesson: {
            en: "A `for` loop runs its block once for every value of a sequence. `range(n)` produces 0 up to n-1, and `range(a, b)` produces a up to b-1:\n\n```python\nfor i in range(3):\n    print(i)          # 0, 1, 2\n\ntotal = 0\nfor i in range(1, 4):\n    total += i        # adds 1, 2, 3\nprint(total)          # 6\n```\n\nThe end value is never included. Use `for` when you know how many rounds you need. Starting with `total = 0` before the loop and adding to it inside is the classic way to sum things up.",
            de: "Eine `for`-Schleife führt ihren Block einmal für jeden Wert einer Folge aus. `range(n)` liefert 0 bis n-1, und `range(a, b)` liefert a bis b-1:\n\n```python\nfor i in range(3):\n    print(i)          # 0, 1, 2\n\ntotal = 0\nfor i in range(1, 4):\n    total += i        # addiert 1, 2, 3\nprint(total)          # 6\n```\n\nDer Endwert ist nie dabei. Nimm `for`, wenn du weißt, wie viele Runden du brauchst. Mit `total = 0` vor der Schleife zu starten und darin draufzuaddieren ist der klassische Weg, etwas aufzusummieren.",
        },
        task: {
            en: "Read a whole number `n` and, with a `for` loop, add up all whole numbers from 1 to n, including n. Print the sum. For n = 4 that is 1 + 2 + 3 + 4 = 10, for n = 0 it is 0.",
            de: "Lies eine ganze Zahl `n` und addiere mit einer `for`-Schleife alle ganzen Zahlen von 1 bis n, n eingeschlossen. Gib die Summe aus. Für n = 4 sind das 1 + 2 + 3 + 4 = 10, für n = 0 ist es 0.",
        },
        starter: m`# ${L("Print `1 + 2 + ... + n`", "Gib `1 + 2 + ... + n` aus")}\nn = int(input())\ntotal = 0\n`,
        solution: `n = int(input())\ntotal = 0\nfor i in range(1, n + 1):\n    total += i\nprint(total)`,
        tests: [
            { stdin: ["4"] },
            { stdin: ["10"] },
            { stdin: ["1"], hidden: true },
            { stdin: ["0"], hidden: true },
            { stdin: ["100"], hidden: true },
        ],
        rules: [
            {
                pattern: "\\bfor\\b",
                message: { en: "Use a `for` loop to add the numbers up.", de: "Addiere die Zahlen mit einer `for`-Schleife auf." },
            },
        ],
        hint: {
            en: "`range(1, n + 1)` includes `n`. Add each `i` to `total` and print `total` after the loop.",
            de: "`range(1, n + 1)` schließt `n` ein. Addiere jedes `i` zu `total` und gib `total` nach der Schleife aus.",
        },
    },
    {
        id: "lists",
        title: { en: "Lists", de: "Listen" },
        lesson: {
            en: "A list holds several values in order. Write them in square brackets, separated by commas:\n\n```python\nscores = [70, 85, 90]\nprint(scores[0])      # 70, the first item\nprint(scores[-1])     # 90, the last item\nscores.append(100)    # add to the end\nprint(len(scores))    # 4\nscores[1] = 80        # replace an item\n```\n\nIndexes start at **0**. Negative indexes count from the end, so `-1` is the last item. Asking for an index that does not exist is an error (`IndexError`). `len()` tells you how many items a list has.",
            de: "Eine Liste hält mehrere Werte in einer Reihenfolge. Du schreibst sie in eckige Klammern, durch Kommas getrennt:\n\n```python\nscores = [70, 85, 90]\nprint(scores[0])      # 70, das erste Element\nprint(scores[-1])     # 90, das letzte Element\nscores.append(100)    # hinten anhängen\nprint(len(scores))    # 4\nscores[1] = 80        # ein Element ersetzen\n```\n\nIndizes beginnen bei **0**. Negative Indizes zählen von hinten, `-1` ist also das letzte Element. Ein Index, den es nicht gibt, ist ein Fehler (`IndexError`). `len()` sagt dir, wie viele Elemente eine Liste hat.",
        },
        task: {
            en: "The list `scores` exists and has at least one item. Add the number 100 to its end, then print the first item, the last item and the length of the list, each on its own line.",
            de: "Die Liste `scores` gibt es schon, sie hat mindestens ein Element. Hänge die Zahl 100 hinten an und gib dann das erste Element, das letzte Element und die Länge der Liste aus, jeweils in einer eigenen Zeile.",
        },
        starter: m`# ${L("`scores` already exists.", "`scores` gibt es schon.")}\n# ${L("Add 100 at the end, then print the first item, the last item and the length.", "Hänge 100 hinten an und gib dann das erste Element, das letzte Element und die Länge aus.")}\n`,
        solution: `scores.append(100)\nprint(scores[0])\nprint(scores[-1])\nprint(len(scores))`,
        tests: [
            { setup: "scores = [70, 85, 90]" },
            { setup: "scores = [60, 40]" },
            { setup: "scores = [5]", hidden: true },
            { setup: "scores = [1, 2, 3, 4, 5, 6]", hidden: true },
            { setup: "scores = [0, -4]", hidden: true },
        ],
        hint: {
            en: "`append(100)` first. The last item is `scores[-1]`.",
            de: "Zuerst `append(100)`. Das letzte Element ist `scores[-1]`.",
        },
    },
    {
        id: "list-methods-and-slicing",
        title: { en: "List methods and slicing", de: "Listenmethoden und Slicing" },
        lesson: {
            en: "Lists have methods: `append(x)` adds at the end, `insert(i, x)` at position i, `remove(x)` deletes the first x, `pop()` removes and returns the last item, `sort()` sorts the list and `reverse()` flips it.\n\n```python\nnums = [4, 1, 3]\nnums.sort()\nprint(nums)         # [1, 3, 4]\nprint(nums[1:])     # [3, 4]\nprint(nums[:2])     # [1, 3]\nprint(nums[::-1])   # [4, 3, 1]\n```\n\nA **slice** `list[start:stop]` takes the items from `start` up to, but not including, `stop`. Leave one side out to go to the very start or end. `sort()` changes the list itself and returns nothing.\n\nIndexes and slices work on strings too: `'Python'[1:4]` is `'yth'`. A third number is the step, so `[::-1]` walks backwards.",
            de: "Listen haben Methoden: `append(x)` hängt hinten an, `insert(i, x)` fügt an Position i ein, `remove(x)` löscht das erste x, `pop()` entfernt und liefert das letzte Element, `sort()` sortiert die Liste und `reverse()` dreht sie um.\n\n```python\nnums = [4, 1, 3]\nnums.sort()\nprint(nums)         # [1, 3, 4]\nprint(nums[1:])     # [3, 4]\nprint(nums[:2])     # [1, 3]\nprint(nums[::-1])   # [4, 3, 1]\n```\n\nEin **Slice** `liste[start:stop]` nimmt die Elemente ab `start` bis vor `stop`. Lässt du eine Seite weg, geht es bis ganz an den Anfang oder das Ende. `sort()` ändert die Liste selbst und gibt nichts zurück.\n\nIndizes und Slices funktionieren auch bei Strings: `'Python'[1:4]` ist `'yth'`. Eine dritte Zahl ist die Schrittweite, `[::-1]` läuft also rückwärts.",
        },
        task: {
            en: "The list `numbers` exists and has at least three items. Print a list of its three smallest items in ascending order, for example `[1, 2, 3]`.",
            de: "Die Liste `numbers` gibt es schon, sie hat mindestens drei Elemente. Gib eine Liste mit den drei kleinsten Elementen in aufsteigender Reihenfolge aus, zum Beispiel `[1, 2, 3]`.",
        },
        starter: m`# ${L("`numbers` already exists.", "`numbers` gibt es schon.")}\n# ${L("Print the three smallest items as a list.", "Gib die drei kleinsten Elemente als Liste aus.")}\n`,
        solution: `numbers.sort()\nprint(numbers[:3])`,
        tests: [
            { setup: "numbers = [5, 1, 4, 2, 3]" },
            { setup: "numbers = [9, 8, 7]" },
            { setup: "numbers = [3, 3, 1, 2, 2]", hidden: true },
            { setup: "numbers = [-1, 10, 0, -5, 7, 7]", hidden: true },
            { setup: "numbers = [100, 1, 2, 3]", hidden: true },
        ],
        hint: {
            en: "Sort first, then take the first three items with a slice.",
            de: "Sortiere zuerst, nimm dann mit einem Slice die ersten drei Elemente.",
        },
    },
    {
        id: "string-slicing",
        title: { en: "Strings: indexes and slices", de: "Strings: Indizes und Slices" },
        lesson: {
            en: "A string is a row of characters, and you can pick them out like items of a list. Indexes start at `0`, negative ones count from the end:\n\n```python\nword = 'Python'\nprint(word[0])      # P\nprint(word[-1])     # n\nprint(word[2:4])    # th\nprint(word[:3])     # Pyt\nprint(word[3:])     # hon\nprint(word[::2])    # Pto\nprint(word[::-1])   # nohtyP\n```\n\nA **slice** `[start:stop:step]` begins at `start`, stops **before** `stop` and moves by `step`. Every part may be left out. A slice that reaches too far is simply shorter, but a single index that does not exist is an `IndexError`.\n\nStrings cannot be changed: `word[0] = 'J'` is an error. Build a new one instead: `'J' + word[1:]`.",
            de: "Ein String ist eine Reihe von Zeichen, und du kannst sie herausgreifen wie die Elemente einer Liste. Indizes beginnen bei `0`, negative zählen von hinten:\n\n```python\nword = 'Python'\nprint(word[0])      # P\nprint(word[-1])     # n\nprint(word[2:4])    # th\nprint(word[:3])     # Pyt\nprint(word[3:])     # hon\nprint(word[::2])    # Pto\nprint(word[::-1])   # nohtyP\n```\n\nEin **Slice** `[start:stop:schritt]` beginnt bei `start`, endet **vor** `stop` und geht in Schritten von `schritt` weiter. Jeden Teil kannst du weglassen. Ein Slice, der zu weit reicht, wird einfach kürzer, ein einzelner Index, den es nicht gibt, ist dagegen ein `IndexError`.\n\nStrings lassen sich nicht ändern: `word[0] = 'J'` ist ein Fehler. Baue stattdessen einen neuen: `'J' + word[1:]`.",
        },
        task: {
            en: "The variable `word` (text, at least 4 characters) exists. Print four lines: its first and last character together; the word without its first and last character; the word backwards; and every second character, starting with the first.",
            de: "Die Variable `word` (Text, mindestens 4 Zeichen) gibt es schon. Gib vier Zeilen aus: das erste und das letzte Zeichen zusammen; das Wort ohne sein erstes und letztes Zeichen; das Wort rückwärts; und jedes zweite Zeichen, beginnend beim ersten.",
        },
        starter: m`# ${L("`word` already exists.", "`word` gibt es schon.")}\n# ${L("Print: first and last character, the middle, backwards, every second character.", "Gib aus: erstes und letztes Zeichen, die Mitte, rückwärts, jedes zweite Zeichen.")}\nprint(word[0])\n`,
        solution: `print(word[0] + word[-1])\nprint(word[1:-1])\nprint(word[::-1])\nprint(word[::2])`,
        tests: [
            { setup: "word = 'Python'" },
            { setup: "word = 'level'" },
            { setup: "word = 'abcd'", hidden: true },
            { setup: "word = 'Mississippi'", hidden: true },
            { setup: "word = 'a b c d!'", hidden: true },
        ],
        hint: {
            en: "`+` glues two characters together. The middle is the slice from `1` to `-1`, and a step of `-1` or `2` does the rest.",
            de: "`+` klebt zwei Zeichen zusammen. Die Mitte ist der Slice von `1` bis `-1`, und eine Schrittweite von `-1` oder `2` erledigt den Rest.",
        },
    },
    {
        id: "loop-over-lists",
        title: { en: "Looping over lists", de: "Listen durchlaufen" },
        lesson: {
            en: "A `for` loop can walk through a list directly, no index needed. The loop variable takes each item in turn:\n\n```python\nprices = [3, 5, 8]\ntotal = 0\nfor price in prices:\n    total += price\nprint(total)   # 16\n```\n\nTo find the largest item, remember the best one seen so far and compare every item with it. Start with the first item (`best = prices[0]`), not with 0: a list of negative numbers would otherwise give a wrong answer. Python has `sum()` and `max()` for this, but doing it by hand once teaches the pattern. Strings can be looped over as well, one character at a time.",
            de: "Eine `for`-Schleife kann direkt durch eine Liste laufen, ganz ohne Index. Die Schleifenvariable nimmt nacheinander jedes Element an:\n\n```python\nprices = [3, 5, 8]\ntotal = 0\nfor price in prices:\n    total += price\nprint(total)   # 16\n```\n\nUm das größte Element zu finden, merkst du dir das bisher beste und vergleichst jedes Element damit. Starte mit dem ersten Element (`best = prices[0]`), nicht mit 0: Bei einer Liste negativer Zahlen käme sonst ein falsches Ergebnis heraus. Python hat dafür `sum()` und `max()`, aber einmal von Hand zu rechnen lehrt das Muster. Auch Strings kannst du durchlaufen, Zeichen für Zeichen.",
        },
        task: {
            en: "The list `prices` (numbers, at least one item) exists. With a `for` loop, print the sum of all prices, and on the next line the largest price. `sum()`, `max()` and `min()` are not allowed.",
            de: "Die Liste `prices` (Zahlen, mindestens ein Element) gibt es schon. Gib mit einer `for`-Schleife die Summe aller Preise aus und in der nächsten Zeile den größten Preis. `sum()`, `max()` und `min()` sind nicht erlaubt.",
        },
        starter: m`# ${L("`prices` already exists. Use a `for` loop: print the sum, then the largest price.", "`prices` gibt es schon. Benutze eine `for`-Schleife: Gib die Summe aus, dann den größten Preis.")}\ntotal = 0\nbest = prices[0]\n`,
        solution: `total = 0\nbest = prices[0]\nfor price in prices:\n    total += price\n    if price > best:\n        best = price\nprint(total)\nprint(best)`,
        tests: [
            { setup: "prices = [3, 5, 8]" },
            { setup: "prices = [10, 2, 30, 4]" },
            { setup: "prices = [-5, -2, -9]", hidden: true },
            { setup: "prices = [7]", hidden: true },
            { setup: "prices = [4, 4, 4, 4]", hidden: true },
        ],
        rules: [
            {
                pattern: "\\bfor\\b",
                message: { en: "Use a `for` loop.", de: "Benutze eine `for`-Schleife." },
            },
            {
                pattern: "\\b(sum|max|min)\\s*\\(",
                mode: "forbid",
                message: {
                    en: "Do it by hand: no `sum()`, `max()` or `min()`.",
                    de: "Mach es von Hand: kein `sum()`, `max()` oder `min()`.",
                },
            },
        ],
        hint: {
            en: "Inside the loop: add the price to `total`, and if it is bigger than `best`, replace `best`.",
            de: "In der Schleife: Preis zu `total` addieren, und wenn er größer als `best` ist, `best` ersetzen.",
        },
    },
    {
        id: "tuples-basics",
        title: { en: "Tuples", de: "Tupel" },
        lesson: {
            en: "A **tuple** is a row of values that belong together, written with parentheses. You read it like a list, but you cannot change it:\n\n```python\npoint = (3, 5)\nprint(point[0])     # 3\nprint(len(point))   # 2\nprint(point)        # (3, 5)\n\nx, y = point        # unpacking\nprint(y)            # 5\n\nfor name, age in [('Ada', 36), ('Alan', 41)]:\n    print(name, age)\n```\n\n**Unpacking** gives each value its own name in one step; the number of names must match. It also swaps two variables: `a, b = b, a`.\n\n`point[0] = 4` is a `TypeError`. A tuple with one item needs a comma, `(5,)`, because `(5)` is just the number 5. Use a list for a collection that grows, and a tuple for a fixed record.",
            de: "Ein **Tupel** ist eine Reihe von Werten, die zusammengehören, geschrieben in runden Klammern. Du liest es wie eine Liste, kannst es aber nicht ändern:\n\n```python\npoint = (3, 5)\nprint(point[0])     # 3\nprint(len(point))   # 2\nprint(point)        # (3, 5)\n\nx, y = point        # Entpacken\nprint(y)            # 5\n\nfor name, age in [('Ada', 36), ('Alan', 41)]:\n    print(name, age)\n```\n\n**Entpacken** gibt jedem Wert in einem Schritt einen eigenen Namen; die Anzahl der Namen muss passen. So tauschst du auch zwei Variablen: `a, b = b, a`.\n\n`point[0] = 4` ist ein `TypeError`. Ein Tupel mit einem Element braucht ein Komma, `(5,)`, denn `(5)` ist nur die Zahl 5. Nimm eine Liste für eine Sammlung, die wächst, und ein Tupel für einen festen Datensatz.",
        },
        task: {
            en: "The list `players` exists: at least one tuple `(name, score)`. Print each player as `<name>: <score>`, one per line. Then print the tuple of the player with the highest score, for example `('Ada', 90)`. If two have the highest score, take the first one.",
            de: "Die Liste `players` gibt es schon: mindestens ein Tupel `(name, score)`. Gib jede Person als `<name>: <score>` aus, je eine Zeile. Gib danach das Tupel der Person mit der höchsten Punktzahl aus, zum Beispiel `('Ada', 90)`. Haben zwei die höchste Punktzahl, nimm die erste.",
        },
        starter: m`# ${L("`players` already exists: a list of `(name, score)` tuples.", "`players` gibt es schon: eine Liste von `(name, score)`-Tupeln.")}\n# ${L("Print every player, then the tuple of the best one.", "Gib jede Person aus, dann das Tupel der besten.")}\nbest = players[0]\nfor name, score in players:\n    print(name, score)\n`,
        solution: `best = players[0]\nfor name, score in players:\n    print(f"{name}: {score}")\n    if score > best[1]:\n        best = (name, score)\nprint(best)`,
        tests: [
            { setup: "players = [('Ada', 90), ('Alan', 75)]" },
            { setup: "players = [('Mia', 4), ('Noah', 9), ('Lena', 7)]" },
            { setup: "players = [('Solo', 0)]", hidden: true },
            { setup: "players = [('Kim', 8), ('Lee', 8), ('Sam', 3)]", hidden: true },
            { setup: "players = [('A', -5), ('B', -2), ('C', -9)]", hidden: true },
        ],
        hint: {
            en: "Start with `best = players[0]`; `best[1]` is its score. Replace `best` only when a score is **greater**.",
            de: "Beginne mit `best = players[0]`; `best[1]` ist die Punktzahl. Ersetze `best` nur, wenn eine Punktzahl **größer** ist.",
        },
    },
    {
        id: "fizzbuzz",
        title: same("FizzBuzz"),
        lesson: {
            en: "Loops and conditions work together: a `for` loop goes through the numbers and an `if`/`elif` chain decides what to print for each one. When one case is a combination of two others, test the combined case **first**:\n\n```python\nfor i in range(1, 7):\n    if i % 6 == 0:\n        print('both')\n    elif i % 2 == 0:\n        print('even')\n    elif i % 3 == 0:\n        print('three')\n    else:\n        print(i)\n```\n\nIf `i % 2 == 0` came first, 6 would be printed as `even` and the `both` branch could never run.",
            de: "Schleifen und Bedingungen arbeiten zusammen: Eine `for`-Schleife läuft durch die Zahlen, und eine `if`/`elif`-Kette entscheidet, was für jede ausgegeben wird. Ist ein Fall die Kombination zweier anderer, prüfe den kombinierten Fall **zuerst**:\n\n```python\nfor i in range(1, 7):\n    if i % 6 == 0:\n        print('beide')\n    elif i % 2 == 0:\n        print('gerade')\n    elif i % 3 == 0:\n        print('drei')\n    else:\n        print(i)\n```\n\nStünde `i % 2 == 0` zuerst, würde 6 als `gerade` ausgegeben, und der Zweig `beide` könnte nie laufen.",
        },
        task: {
            en: "Read a whole number `n` and print the numbers from 1 to n, one per line. Print `Fizz` instead of multiples of 3, `Buzz` instead of multiples of 5 and `FizzBuzz` instead of multiples of both.",
            de: "Lies eine ganze Zahl `n` und gib die Zahlen von 1 bis n aus, je eine pro Zeile. Gib statt Vielfachen von 3 `Fizz` aus, statt Vielfachen von 5 `Buzz` und statt Vielfachen von beiden `FizzBuzz`.",
        },
        starter: m`# ${L("Print `1..n`, but `Fizz` for multiples of 3, `Buzz` for 5, `FizzBuzz` for both.", "Gib `1..n` aus, aber `Fizz` bei Vielfachen von 3, `Buzz` bei 5 und `FizzBuzz` bei beiden.")}\nn = int(input())\nfor i in range(1, n + 1):\n    print(i)\n`,
        solution: `n = int(input())\nfor i in range(1, n + 1):\n    if i % 15 == 0:\n        print("FizzBuzz")\n    elif i % 3 == 0:\n        print("Fizz")\n    elif i % 5 == 0:\n        print("Buzz")\n    else:\n        print(i)`,
        tests: [
            { stdin: ["7"] },
            { stdin: ["15"], hidden: true },
            { stdin: ["1"], hidden: true },
            { stdin: ["0"], hidden: true },
            { stdin: ["30"], hidden: true },
        ],
        hint: {
            en: "Check \"divisible by 3 and by 5\" first, then 3, then 5, and print `i` otherwise.",
            de: "Prüfe zuerst „durch 3 und durch 5 teilbar“, dann 3, dann 5, sonst gib `i` aus.",
        },
    },
    {
        id: "string-methods",
        title: { en: "String methods", de: "String-Methoden" },
        lesson: {
            en: "Strings have methods too: `upper()` (everything in upper case), `lower()` (everything in lower case), `strip()` (removes spaces at both ends), `replace(old, new)`, `split()` (cuts a string into a list of words) and `join(list)` (glues a list of strings into one).\n\n```python\ntext = '  Hello big world  '\nprint(text.strip().upper())     # HELLO BIG WORLD\nwords = text.split()\nprint(words)                    # ['Hello', 'big', 'world']\nprint('-'.join(words))          # Hello-big-world\nprint(text.replace('big', 'small'))\n```\n\nStrings never change in place: every method returns a **new** string, so use the result. `split()` without an argument cuts at any amount of whitespace.",
            de: "Auch Strings haben Methoden: `upper()` (alles in Großbuchstaben), `lower()` (alles in Kleinbuchstaben), `strip()` (entfernt Leerzeichen an beiden Enden), `replace(alt, neu)`, `split()` (zerlegt einen String in eine Liste von Wörtern) und `join(liste)` (fügt eine Liste von Strings zu einem zusammen).\n\n```python\ntext = '  Hello big world  '\nprint(text.strip().upper())     # HELLO BIG WORLD\nwords = text.split()\nprint(words)                    # ['Hello', 'big', 'world']\nprint('-'.join(words))          # Hello-big-world\nprint(text.replace('big', 'small'))\n```\n\nStrings ändern sich nie an Ort und Stelle: Jede Methode liefert einen **neuen** String, benutze also das Ergebnis. `split()` ohne Argument trennt bei beliebig vielen Leerzeichen.",
        },
        task: {
            en: "Read one line of text and print three lines: the text without spaces at both ends, in upper case; the number of words in it; and the words joined with `-`.",
            de: "Lies eine Textzeile und gib drei Zeilen aus: den Text ohne Leerzeichen an beiden Enden in Großbuchstaben; die Anzahl der Wörter; und die Wörter, mit `-` verbunden.",
        },
        starter: m`# ${L('Read a line. Print: 1) stripped and upper case, 2) number of words, 3) words joined with `"-"`.', 'Lies eine Zeile. Gib aus: 1) ohne Leerzeichen am Rand, in Großbuchstaben, 2) Anzahl der Wörter, 3) Wörter mit `"-"` verbunden.')}\ntext = input()\n`,
        solution: `text = input()\nprint(text.strip().upper())\nwords = text.split()\nprint(len(words))\nprint("-".join(words))`,
        tests: [
            { stdin: ["  hello big world  "] },
            { stdin: ["python"] },
            { stdin: ["The quick  brown fox"], hidden: true },
            { stdin: ["   "], hidden: true },
            { stdin: ["  a  b  "], hidden: true },
        ],
        hint: {
            en: "`text.strip().upper()` for line 1; `words = text.split()` gives you the list for lines 2 and 3.",
            de: "`text.strip().upper()` für Zeile 1; `words = text.split()` liefert dir die Liste für Zeile 2 und 3.",
        },
    },
    {
        id: "dictionaries",
        title: { en: "Dictionaries", de: "Dictionaries" },
        lesson: {
            en: "A dictionary stores **key: value** pairs and finds a value by its key instead of by position:\n\n```python\nages = {'Ada': 36, 'Linus': 28}\nprint(ages['Ada'])        # 36\nages['Grace'] = 45        # add a new key\nages['Ada'] = 37          # change an existing one\nprint('Linus' in ages)    # True, checks the keys\nprint(len(ages))          # 3\nfor name in ages:\n    print(name, ages[name])\n```\n\nAsking for a key that does not exist is a `KeyError`, so check with `in` first. A `for` loop over a dictionary goes through its keys, in the order they were added. `ages.get('Bob', 0)` gives `0` instead of an error when the key is missing.",
            de: "Ein Dictionary speichert **Schlüssel: Wert**-Paare und findet einen Wert über seinen Schlüssel statt über die Position:\n\n```python\nages = {'Ada': 36, 'Linus': 28}\nprint(ages['Ada'])        # 36\nages['Grace'] = 45        # neuen Schlüssel anlegen\nages['Ada'] = 37          # vorhandenen ändern\nprint('Linus' in ages)    # True, prüft die Schlüssel\nprint(len(ages))          # 3\nfor name in ages:\n    print(name, ages[name])\n```\n\nEin Schlüssel, den es nicht gibt, löst einen `KeyError` aus, prüfe also vorher mit `in`. Eine `for`-Schleife über ein Dictionary läuft durch die Schlüssel, in der Reihenfolge, in der sie hinzugefügt wurden. `ages.get('Bob', 0)` liefert `0` statt eines Fehlers, wenn der Schlüssel fehlt.",
        },
        task: {
            en: "The dictionary `stock` maps item names to quantities. Read an item name and then a whole number `n`, each on its own line. Add `n` to that item's quantity (an item that is not in `stock` yet is added with the quantity `n`) and print the new quantity.",
            de: "Das Dictionary `stock` ordnet Artikelnamen Mengen zu. Lies einen Artikelnamen und dann eine ganze Zahl `n`, jeweils in einer eigenen Zeile. Addiere `n` zur Menge dieses Artikels (ein Artikel, der noch nicht in `stock` steht, kommt mit der Menge `n` dazu) und gib die neue Menge aus.",
        },
        starter: m`# ${L('`stock` already exists, e.g. `{"apple": 3}`.', '`stock` gibt es schon, z. B. `{"apple": 3}`.')}\n# ${L("Read an item and a number `n`, add `n` to the item's quantity, print the new quantity.", "Lies einen Artikel und eine Zahl `n`, addiere `n` zur Menge des Artikels und gib die neue Menge aus.")}\nitem = input()\nn = int(input())\n`,
        solution: `item = input()\nn = int(input())\nif item in stock:\n    stock[item] = stock[item] + n\nelse:\n    stock[item] = n\nprint(stock[item])`,
        tests: [
            { setup: "stock = {'apple': 3, 'pear': 0}", stdin: ["apple", "4"] },
            { setup: "stock = {'apple': 3, 'pear': 0}", stdin: ["kiwi", "2"] },
            { setup: "stock = {'apple': 3, 'pear': 0}", stdin: ["pear", "5"], hidden: true },
            { setup: "stock = {'tea': 4}", stdin: ["tea", "-1"], hidden: true },
            { setup: "stock = {}", stdin: ["x", "0"], hidden: true },
            // The dictionary itself must be updated, not just the printed number.
            { setup: "stock = {'a': 1}", stdin: ["b", "2"], call: "stock", hidden: true },
        ],
        hint: {
            en: "Use `if item in stock:` to tell the two cases apart, then assign to `stock[item]`.",
            de: "Unterscheide die zwei Fälle mit `if item in stock:` und weise dann `stock[item]` etwas zu.",
        },
    },
    {
        id: "functions",
        title: { en: "Functions", de: "Funktionen" },
        lesson: {
            en: "A function is a named block of code you can run again and again. `def` defines it, the parameters go in brackets, and `return` hands a result back:\n\n```python\ndef double(x):\n    return x * 2\n\nprint(double(4))      # 8\nresult = double(10)   # 20\n```\n\nDefining a function does not run it; calling `double(4)` does. `return` ends the function at once and gives the value to whoever called it. That is different from `print`, which only shows something on the screen. Variables created inside a function are local: they do not exist outside of it.\n\nThe `pass` in the starter code does nothing. It is a placeholder: replace it with your code.",
            de: "Eine Funktion ist ein benannter Codeblock, den du immer wieder ausführen kannst. `def` definiert sie, die Parameter stehen in Klammern, und `return` gibt ein Ergebnis zurück:\n\n```python\ndef double(x):\n    return x * 2\n\nprint(double(4))      # 8\nresult = double(10)   # 20\n```\n\nDie Definition führt die Funktion nicht aus, erst der Aufruf `double(4)` tut das. `return` beendet die Funktion sofort und gibt den Wert an den Aufrufer. Das ist etwas anderes als `print`, das nur etwas auf dem Bildschirm zeigt. Variablen, die in einer Funktion entstehen, sind lokal: Außerhalb gibt es sie nicht.\n\nDas `pass` im Startcode tut nichts. Es ist ein Platzhalter: Ersetze es durch deinen Code.",
        },
        task: {
            en: "Write a function `bigger(a, b)` that returns the larger of two numbers (if they are equal, return that number). It must return the value, not print it, and the built-in `max()` is not allowed.",
            de: "Schreibe eine Funktion `bigger(a, b)`, die die größere von zwei Zahlen zurückgibt (sind sie gleich, gib diese Zahl zurück). Sie muss den Wert zurückgeben, nicht ausgeben, und das eingebaute `max()` ist nicht erlaubt.",
        },
        starter: m`# ${L("Write `bigger(a, b)`: return the larger of the two numbers.", "Schreibe `bigger(a, b)`: Gib die größere der beiden Zahlen zurück.")}\ndef bigger(a, b):\n    pass\n`,
        solution: `def bigger(a, b):\n    if a >= b:\n        return a\n    return b`,
        tests: [
            { call: "bigger(3, 8)" },
            { call: "bigger(9, 2)" },
            { call: "bigger(5, 5)", hidden: true },
            { call: "bigger(-1, -7)", hidden: true },
            { call: "bigger(0, -3)", hidden: true },
            { call: "bigger(2.5, 2.25)", hidden: true },
        ],
        rules: [
            {
                pattern: "\\bmax\\s*\\(",
                mode: "forbid",
                message: { en: "Write the comparison yourself: no `max()`.", de: "Schreibe den Vergleich selbst: kein `max()`." },
            },
        ],
        hint: {
            en: "Compare `a` and `b` with `if`, and `return` the winner in each branch.",
            de: "Vergleiche `a` und `b` mit `if` und gib in jedem Zweig den Sieger mit `return` zurück.",
        },
    },
    {
        id: "function-defaults",
        title: { en: "Defaults and several return values", de: "Standardwerte und mehrere Rückgabewerte" },
        lesson: {
            en: "A parameter can have a **default value**, used when the caller leaves that argument out. Parameters with defaults come after those without:\n\n```python\ndef greet(name, greeting='Hello'):\n    return f'{greeting}, {name}!'\n\nprint(greet('Ada'))               # Hello, Ada!\nprint(greet('Ada', 'Hi'))         # Hi, Ada!\nprint(greet(greeting='Hey', name='Bo'))\n```\n\nA function can also return **several values**: separate them with commas. Python packs them into a tuple, which you can unpack on the other side:\n\n```python\ndef both(a, b):\n    return a + b, a * b\n\ntotal, product = both(3, 4)\n```",
            de: "Ein Parameter kann einen **Standardwert** haben, der gilt, wenn der Aufrufer das Argument weglässt. Parameter mit Standardwert stehen hinter denen ohne:\n\n```python\ndef greet(name, greeting='Hallo'):\n    return f'{greeting}, {name}!'\n\nprint(greet('Ada'))               # Hallo, Ada!\nprint(greet('Ada', 'Hi'))         # Hi, Ada!\nprint(greet(greeting='Hey', name='Bo'))\n```\n\nEine Funktion kann auch **mehrere Werte** zurückgeben: Trenne sie mit Kommas. Python packt sie in ein Tupel, das du auf der anderen Seite auspacken kannst:\n\n```python\ndef both(a, b):\n    return a + b, a * b\n\ntotal, product = both(3, 4)\n```",
        },
        task: {
            en: "Write a function `divide(a, b=2)` that returns two values: the whole-number quotient `a // b` and the remainder `a % b`, in this order. If `b` is left out, it is 2.",
            de: "Schreibe eine Funktion `divide(a, b=2)`, die zwei Werte zurückgibt: den ganzzahligen Quotienten `a // b` und den Rest `a % b`, in dieser Reihenfolge. Fehlt `b`, ist es 2.",
        },
        starter: m`# ${L("Write `divide(a, b=2)`: return the quotient and the remainder.", "Schreibe `divide(a, b=2)`: Gib den Quotienten und den Rest zurück.")}\ndef divide(a, b=2):\n    pass\n`,
        solution: `def divide(a, b=2):\n    return a // b, a % b`,
        tests: [
            { call: "divide(17, 5)" },
            { call: "divide(17)" },
            { call: "divide(0)", hidden: true },
            { call: "divide(9, 3)", hidden: true },
            { call: "divide(b=4, a=10)", hidden: true },
            { call: "divide(100, 7)", hidden: true },
        ],
        hint: {
            en: "Put `b=2` in the `def` line and `return` two expressions separated by a comma.",
            de: "Schreibe `b=2` in die `def`-Zeile und gib mit `return` zwei Ausdrücke zurück, durch ein Komma getrennt.",
        },
    },
    {
        id: "word-count",
        title: { en: "Capstone: word counter", de: "Abschluss: Wörter zählen" },
        lesson: {
            en: "Time to combine what you know. Counting things is a job for a dictionary: the keys are the things, the values say how often you saw them.\n\n```python\ncounts = {}\nfor letter in 'banana':\n    if letter in counts:\n        counts[letter] += 1\n    else:\n        counts[letter] = 1\nprint(counts)   # {'b': 1, 'a': 3, 'n': 2}\n```\n\nFor words, cut the sentence with `split()` and use `lower()` so that `The` and `the` count as one word. Dictionaries remember the order in which keys were added, so a loop over `counts` visits the words in order of first appearance.",
            de: "Zeit, alles zu kombinieren. Dinge zählen ist ein Job für ein Dictionary: Die Schlüssel sind die Dinge, die Werte sagen, wie oft du sie gesehen hast.\n\n```python\ncounts = {}\nfor letter in 'banana':\n    if letter in counts:\n        counts[letter] += 1\n    else:\n        counts[letter] = 1\nprint(counts)   # {'b': 1, 'a': 3, 'n': 2}\n```\n\nBei Wörtern zerlegst du den Satz mit `split()` und nutzt `lower()`, damit `The` und `the` als ein Wort zählen. Dictionaries merken sich die Reihenfolge, in der Schlüssel hinzugefügt wurden, eine Schleife über `counts` besucht die Wörter also in der Reihenfolge ihres ersten Auftretens.",
        },
        task: {
            en: "Read one line of text. Count how often each word occurs, ignoring upper and lower case, and print one line `word: count` for every distinct word (the word in lower case), in order of first appearance. An empty line prints nothing.",
            de: "Lies eine Textzeile. Zähle, wie oft jedes Wort vorkommt, ohne Groß- und Kleinschreibung zu beachten, und gib für jedes verschiedene Wort eine Zeile `Wort: Anzahl` aus (das Wort in Kleinbuchstaben), in der Reihenfolge des ersten Auftretens. Bei einer leeren Zeile wird nichts ausgegeben.",
        },
        starter: m`# ${L('Read a line, count its words (ignoring case), print "word: count" per word.', 'Lies eine Zeile, zähle ihre Wörter (ohne auf Groß- und Kleinschreibung zu achten) und gib pro Wort "Wort: Anzahl" aus.')}\ntext = input()\nwords = text.lower().split()\ncounts = {}\n`,
        solution: `text = input()\nwords = text.lower().split()\ncounts = {}\nfor word in words:\n    if word in counts:\n        counts[word] += 1\n    else:\n        counts[word] = 1\nfor word in counts:\n    print(f"{word}: {counts[word]}")`,
        tests: [
            { stdin: ["the cat and the hat"] },
            { stdin: ["Go go GO"] },
            { stdin: ["one"], hidden: true },
            { stdin: [""], hidden: true },
            { stdin: ["a b a c b a"], hidden: true },
            { stdin: ["  spaced   out  words out "], hidden: true },
        ],
        hint: {
            en: "Loop over `words`, update `counts` as in the lesson, then loop over `counts` and print each pair.",
            de: "Laufe über `words`, aktualisiere `counts` wie in der Lektion und laufe dann über `counts`, um jedes Paar auszugeben.",
        },
    },
];
