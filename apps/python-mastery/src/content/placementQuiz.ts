import { L, m, same } from "@mastery/i18n/text";
import type { QuizQuestion } from "@mastery/app/quiz";

import { codeText } from "./codeText";

/**
 * The one-minute placement quiz (`@mastery/app/quiz`): spot checks across the three courses. The
 * right option comes first here; the quiz shuffles. Every snippet was run in CPython 3.13.
 */

export const PYTHON_PLACEMENT_QUIZ: readonly QuizQuestion[] = [
    {
        id: "range",
        tier: "beginner",
        topic: same("range"),
        prompt: L("What does this give?", "Was ergibt das?"),
        code: "list(range(1, 5))",
        options: [
            codeText("[1, 2, 3, 4]"),
            codeText("[1, 2, 3, 4, 5]"),
            codeText("[0, 1, 2, 3, 4]"),
            codeText("[1, 5]"),
        ],
        answer: 0,
    },
    {
        id: "floor-division",
        tier: "beginner",
        topic: L("Numbers", "Zahlen"),
        prompt: L("What does this give?", "Was ergibt das?"),
        code: "7 // 2",
        options: [same("3"), same("3.5"), same("4"), same("1")],
        answer: 0,
    },
    {
        id: "slicing",
        tier: "beginner",
        topic: L("Slicing", "Slicing"),
        prompt: L("What does this give?", "Was ergibt das?"),
        code: "'Python'[1:4]",
        options: [codeText("'yth'"), codeText("'Pyth'"), codeText("'ytho'"), codeText("'tho'")],
        answer: 0,
    },
    {
        id: "input-type",
        tier: "beginner",
        topic: codeText("input()"),
        prompt: L(
            m`The user types 42. What type does ${codeText("input()")} return?`,
            m`Jemand tippt 42 ein. Welchen Typ liefert ${codeText("input()")}?`,
        ),
        options: [same("str"), same("int"), same("float"), L("Whatever fits the text", "Je nachdem, was passt")],
        answer: 0,
    },
    {
        id: "dict-get",
        tier: "beginner",
        topic: L("Dictionaries", "Dictionaries"),
        prompt: L("What does the last line give?", "Was ergibt die letzte Zeile?"),
        code: "ages = {'ana': 30}\nages.get('bob', 0)",
        options: [same("0"), same("None"), same("KeyError"), codeText("'bob'")],
        answer: 0,
    },
    {
        id: "comprehension",
        tier: "advanced",
        topic: L("Comprehensions", "Comprehensions"),
        prompt: L("What does this give?", "Was ergibt das?"),
        code: "[x * x for x in range(4) if x % 2 == 0]",
        options: [codeText("[0, 4]"), codeText("[0, 1, 4, 9]"), codeText("[4]"), codeText("[1, 9]")],
        answer: 0,
    },
    {
        id: "sorted-key",
        tier: "advanced",
        topic: L("Sorting with key", "Sortieren mit key"),
        prompt: L("What does this give?", "Was ergibt das?"),
        code: "sorted(['bb', 'a', 'ccc'], key=len, reverse=True)",
        options: [
            codeText("['ccc', 'bb', 'a']"),
            codeText("['a', 'bb', 'ccc']"),
            codeText("['ccc', 'a', 'bb']"),
            codeText("['bb', 'a', 'ccc']"),
        ],
        answer: 0,
    },
    {
        id: "set-and",
        tier: "advanced",
        topic: L("Sets", "Sets"),
        prompt: L("What does this give?", "Was ergibt das?"),
        code: "{1, 2, 3} & {2, 3, 4}",
        options: [codeText("{2, 3}"), codeText("{1, 2, 3, 4}"), codeText("{1, 4}"), codeText("{1}")],
        answer: 0,
    },
    {
        id: "enumerate",
        tier: "advanced",
        topic: same("enumerate"),
        prompt: L("What does this give?", "Was ergibt das?"),
        code: "list(enumerate('ab'))",
        options: [
            codeText("[(0, 'a'), (1, 'b')]"),
            codeText("[('a', 0), ('b', 1)]"),
            codeText("[(1, 'a'), (2, 'b')]"),
            codeText("['0a', '1b']"),
        ],
        answer: 0,
    },
    {
        id: "value-error",
        tier: "advanced",
        topic: L("Exceptions", "Exceptions"),
        prompt: L("Which exception does this raise?", "Welche Exception löst das aus?"),
        code: "int('x')",
        options: [same("ValueError"), same("TypeError"), same("SyntaxError"), same("KeyError")],
        answer: 0,
    },
    {
        id: "generator-once",
        tier: "pro",
        topic: L("Generators", "Generatoren"),
        prompt: L("What do the two prints show?", "Was zeigen die beiden prints?"),
        code: "g = (n * 2 for n in range(3))\nprint(list(g))\nprint(list(g))",
        options: [
            L(
                m`${codeText("[0, 2, 4]")} and then ${codeText("[]")}`,
                m`${codeText("[0, 2, 4]")} und dann ${codeText("[]")}`,
            ),
            L(m`${codeText("[0, 2, 4]")} twice`, m`Zweimal ${codeText("[0, 2, 4]")}`),
            L(
                m`${codeText("[]")} and then ${codeText("[0, 2, 4]")}`,
                m`${codeText("[]")} und dann ${codeText("[0, 2, 4]")}`,
            ),
            L("An error on the second print", "Einen Fehler beim zweiten print"),
        ],
        answer: 0,
    },
    {
        id: "closure",
        tier: "pro",
        topic: L("Closures", "Closures"),
        prompt: L("What does the last line print?", "Was gibt die letzte Zeile aus?"),
        code: "def counter():\n    n = 0\n    def inc():\n        nonlocal n\n        n += 1\n        return n\n    return inc\n\nc = counter()\nc()\nprint(c())",
        options: [same("2"), same("1"), same("0"), same("UnboundLocalError")],
        answer: 0,
    },
    {
        id: "decorator",
        tier: "pro",
        topic: L("Decorators", "Decorators"),
        prompt: L(
            m`Writing ${codeText("@timer")} above ${codeText("def f(): …")} is the same as…`,
            m`${codeText("@timer")} über ${codeText("def f(): …")} zu schreiben ist dasselbe wie …`,
        ),
        options: [codeText("f = timer(f)"), codeText("timer = f(timer)"), codeText("f = timer"), codeText("f(timer)")],
        answer: 0,
    },
    {
        id: "dataclass",
        tier: "pro",
        topic: L("Dataclasses", "Dataclasses"),
        prompt: L(
            m`What does a plain ${codeText("@dataclass")} write for you?`,
            m`Was schreibt ein einfaches ${codeText("@dataclass")} für dich?`,
        ),
        options: [
            codeText("__init__, __repr__, __eq__"),
            L("A database table", "Eine Datenbanktabelle"),
            L("Getters and setters", "Getter und Setter"),
            L(m`Only ${codeText("__hash__")}`, m`Nur ${codeText("__hash__")}`),
        ],
        answer: 0,
    },
    {
        id: "mutable-default",
        tier: "pro",
        topic: L("Default arguments", "Standardargumente"),
        prompt: L("What does the last line print?", "Was gibt die letzte Zeile aus?"),
        code: "def add(x, items=[]):\n    items.append(x)\n    return items\n\nadd(1)\nprint(add(2))",
        options: [codeText("[1, 2]"), codeText("[2]"), codeText("[1]"), codeText("[2, 1]")],
        answer: 0,
    },
];
