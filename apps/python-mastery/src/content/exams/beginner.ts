import { L, m } from "@mastery/i18n/text";

import type { ExamTask } from "../types";

export const BEGINNER_EXAM: readonly ExamTask[] = [
    {
        id: "exam-digit-sum",
        title: { en: "Digit sum", de: "Quersumme" },
        task: {
            en: "Write a function `digit_sum(n)` that returns the sum of the digits of a whole number `n` that is 0 or greater. For example `digit_sum(123)` is 6.",
            de: "Schreibe eine Funktion `digit_sum(n)`, die die Summe der Ziffern einer ganzen Zahl `n` (0 oder größer) zurückgibt. Zum Beispiel ist `digit_sum(123)` gleich 6.",
        },
        starter: m`# ${L("Write `digit_sum(n)`: return the sum of the digits of `n`.", "Schreibe `digit_sum(n)`: Gib die Quersumme von `n` zurück.")}\ndef digit_sum(n):\n    pass\n`,
        solution: `def digit_sum(n):\n    total = 0\n    while n > 0:\n        total += n % 10\n        n = n // 10\n    return total`,
        tests: [
            { call: "digit_sum(123)" },
            { call: "digit_sum(9)" },
            { call: "digit_sum(0)", hidden: true },
            { call: "digit_sum(1000)", hidden: true },
            { call: "digit_sum(98765)", hidden: true },
            { call: "digit_sum(9999999)", hidden: true },
        ],
        points: 10,
    },
    {
        id: "exam-shopping-total",
        title: { en: "Shopping cart", de: "Warenkorb" },
        task: {
            en: "The dictionary `prices` maps item names to prices (whole numbers) and the list `cart` holds the names of the bought items; an item can appear several times. Print the total price. Items that are not in `prices` are free.",
            de: "Das Dictionary `prices` ordnet Artikelnamen Preise (ganze Zahlen) zu, und die Liste `cart` enthält die Namen der gekauften Artikel; ein Artikel kann mehrfach vorkommen. Gib den Gesamtpreis aus. Artikel, die nicht in `prices` stehen, sind gratis.",
        },
        starter: m`# ${L("`prices` (dictionary) and `cart` (list) already exist.", "`prices` (Dictionary) und `cart` (Liste) gibt es schon.")}\n# ${L("Print the total price of the cart.", "Gib den Gesamtpreis des Warenkorbs aus.")}\ntotal = 0\n`,
        solution: `total = 0\nfor item in cart:\n    if item in prices:\n        total += prices[item]\nprint(total)`,
        tests: [
            { setup: "prices = {'apple': 2, 'pear': 3}\ncart = ['apple', 'pear', 'apple']" },
            { setup: "prices = {'tea': 4}\ncart = ['tea', 'tea', 'tea', 'tea']" },
            { setup: "prices = {'apple': 2, 'pear': 3}\ncart = []", hidden: true },
            { setup: "prices = {'apple': 2, 'pear': 3}\ncart = ['kiwi', 'apple']", hidden: true },
            { setup: "prices = {}\ncart = ['x']", hidden: true },
            { setup: "prices = {'a': 10, 'b': 0, 'c': 7}\ncart = ['c', 'b', 'a', 'c', 'zzz', 'a']", hidden: true },
        ],
        points: 15,
    },
    {
        id: "exam-palindrome",
        title: { en: "Palindrome", de: "Palindrom" },
        task: {
            en: "Write a function `is_palindrome(text)` that returns `True` if the text reads the same forwards and backwards, ignoring upper and lower case and spaces, otherwise `False`. For example \"Racecar\" and \"No lemon no melon\" are palindromes.",
            de: "Schreibe eine Funktion `is_palindrome(text)`, die `True` zurückgibt, wenn der Text vorwärts und rückwärts gleich gelesen wird, ohne Groß- und Kleinschreibung und Leerzeichen zu beachten, sonst `False`. Zum Beispiel sind „Racecar“ und „No lemon no melon“ Palindrome.",
        },
        starter: m`# ${L("Write `is_palindrome(text)`: `True` or `False`, ignoring case and spaces.", "Schreibe `is_palindrome(text)`: `True` oder `False`, ohne Groß- und Kleinschreibung und Leerzeichen zu beachten.")}\ndef is_palindrome(text):\n    pass\n`,
        solution: `def is_palindrome(text):\n    cleaned = text.lower().replace(" ", "")\n    return cleaned == cleaned[::-1]`,
        tests: [
            { call: "is_palindrome('Racecar')" },
            { call: "is_palindrome('hello')" },
            { call: "is_palindrome('A man a plan a canal Panama')", hidden: true },
            { call: "is_palindrome('')", hidden: true },
            { call: "is_palindrome('ab')", hidden: true },
            { call: "is_palindrome('abca')", hidden: true },
            { call: "is_palindrome('No lemon no melon')", hidden: true },
            { call: "is_palindrome('Was it a car')", hidden: true },
        ],
        points: 15,
    },
    {
        id: "exam-collatz",
        title: { en: "Collatz steps", de: "Collatz-Schritte" },
        task: {
            en: "Write a function `collatz_steps(n)` for a whole number `n` of 1 or more. Repeat until n is 1: if n is even, halve it, otherwise replace it with `3 * n + 1`. Return how many steps that took. For example `collatz_steps(6)` is 8 (6, 3, 10, 5, 16, 8, 4, 2, 1).",
            de: "Schreibe eine Funktion `collatz_steps(n)` für eine ganze Zahl `n` ab 1. Wiederhole, bis n gleich 1 ist: Ist n gerade, halbiere es, sonst ersetze es durch `3 * n + 1`. Gib zurück, wie viele Schritte das gedauert hat. Zum Beispiel ist `collatz_steps(6)` gleich 8 (6, 3, 10, 5, 16, 8, 4, 2, 1).",
        },
        starter: m`# ${L("Write `collatz_steps(n)`: count the steps until `n` reaches 1.", "Schreibe `collatz_steps(n)`: Zähle die Schritte, bis `n` bei 1 ankommt.")}\ndef collatz_steps(n):\n    pass\n`,
        solution: `def collatz_steps(n):\n    steps = 0\n    while n != 1:\n        if n % 2 == 0:\n            n = n // 2\n        else:\n            n = 3 * n + 1\n        steps += 1\n    return steps`,
        tests: [
            { call: "collatz_steps(6)" },
            { call: "collatz_steps(1)" },
            { call: "collatz_steps(2)", hidden: true },
            { call: "collatz_steps(7)", hidden: true },
            { call: "collatz_steps(27)", hidden: true },
            { call: "collatz_steps(97)", hidden: true },
        ],
        points: 15,
    },
    {
        id: "exam-grade-report",
        title: { en: "Grade report", de: "Notenbericht" },
        task: {
            en: "Read a whole number `n` (at least 1), then `n` scores (whole numbers), one per line. Print three lines: `Average: X` (the average, rounded to one decimal with `round()`), `Best: M` (the highest score) and `Passed: K` (how many scores are 50 or more).",
            de: "Lies eine ganze Zahl `n` (mindestens 1) und dann `n` Punktzahlen (ganze Zahlen), je eine pro Zeile. Gib drei Zeilen aus: `Average: X` (der Durchschnitt, mit `round()` auf eine Nachkommastelle gerundet), `Best: M` (die höchste Punktzahl) und `Passed: K` (wie viele Punktzahlen 50 oder mehr sind).",
        },
        starter: m`# ${L("Read `n`, then `n` scores. Print `Average` (rounded to 1 decimal), `Best` and `Passed` (`>= 50`).", "Lies `n`, dann `n` Punktzahlen. Gib `Average` (auf 1 Nachkommastelle gerundet), `Best` und `Passed` (`>= 50`) aus.")}\nn = int(input())\n`,
        solution: `n = int(input())\ntotal = 0\nbest = 0\npassed = 0\nfor i in range(n):\n    score = int(input())\n    total += score\n    if score > best:\n        best = score\n    if score >= 50:\n        passed += 1\nprint(f"Average: {round(total / n, 1)}")\nprint(f"Best: {best}")\nprint(f"Passed: {passed}")`,
        tests: [
            { stdin: ["3", "70", "80", "90"] },
            { stdin: ["4", "50", "49", "31", "100"] },
            { stdin: ["1", "49"], hidden: true },
            { stdin: ["3", "33", "34", "34"], hidden: true },
            { stdin: ["2", "100", "100"], hidden: true },
            { stdin: ["3", "50", "60", "40"], hidden: true },
            { stdin: ["5", "0", "10", "20", "30", "90"], hidden: true },
        ],
        points: 20,
    },
    {
        id: "exam-group-by-length",
        title: { en: "Group by length", de: "Nach Länge gruppieren" },
        task: {
            en: "Write a function `group_by_length(words)` that gets a list of words and returns a dictionary: each key is a word length, each value the list of words with that length, in their original order. The keys appear in the order in which the lengths first occur. For `['a', 'bb', 'c']` the result is `{1: ['a', 'c'], 2: ['bb']}`.",
            de: "Schreibe eine Funktion `group_by_length(words)`, die eine Liste von Wörtern bekommt und ein Dictionary zurückgibt: Jeder Schlüssel ist eine Wortlänge, jeder Wert die Liste der Wörter dieser Länge in ihrer ursprünglichen Reihenfolge. Die Schlüssel stehen in der Reihenfolge, in der die Längen zum ersten Mal vorkommen. Für `['a', 'bb', 'c']` ist das Ergebnis `{1: ['a', 'c'], 2: ['bb']}`.",
        },
        starter: m`# ${L("Write `group_by_length(words)`: return {length: [words with that length]}.", "Schreibe `group_by_length(words)`: Gib {Länge: [Wörter mit dieser Länge]} zurück.")}\ndef group_by_length(words):\n    groups = {}\n    return groups\n`,
        solution: `def group_by_length(words):\n    groups = {}\n    for word in words:\n        length = len(word)\n        if length not in groups:\n            groups[length] = []\n        groups[length].append(word)\n    return groups`,
        tests: [
            { call: "group_by_length(['a', 'bb', 'c'])" },
            { call: "group_by_length(['to', 'be', 'or', 'not', 'to', 'be'])" },
            { call: "group_by_length([])", hidden: true },
            { call: "group_by_length(['hello'])", hidden: true },
            { call: "group_by_length(['', 'a', ''])", hidden: true },
            { call: "group_by_length(['cat', 'dog', 'bird', 'fish', 'ox'])", hidden: true },
        ],
        points: 25,
    },
];
