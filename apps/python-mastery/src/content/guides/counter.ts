import type { Guide } from "@mastery/app/guide";

export const counterGuide: Guide = {
    slug: "python-counter",
    title: "Python Counter: count items with collections.Counter",
    description:
        "How to use collections.Counter in Python: count letters and words, get the most common items, add and subtract counts, and use Counter as a dictionary.",
    levelId: "stdlib-counter",
    intro: [
        '**`collections.Counter` counts how often each item appears in a list, string or any other iterable.** `Counter("mississippi")` gives you the count of every letter in one line, and `.most_common(2)` returns the two that appear most often.',
        "A Counter is a dictionary that maps items to numbers, so everything you know about dictionaries works. On top of that it has methods for the typical counting jobs. This guide goes through them with the exact output.",
    ],
    sections: [
        {
            id: "create",
            heading: "Create a Counter",
            blocks: [
                {
                    kind: "p",
                    text: "Import it from the `collections` module and pass any iterable. Strings are counted per character, a list per element.",
                },
                {
                    kind: "code",
                    lang: "python",
                    code: `from collections import Counter

letters = Counter("mississippi")
print(letters)
# Counter({'i': 4, 's': 4, 'p': 2, 'm': 1})

words = "the cat and the hat and the bat".split()
print(Counter(words))
# Counter({'the': 3, 'and': 2, 'cat': 1, 'hat': 1, 'bat': 1})`,
                },
                {
                    kind: "p",
                    text: 'You can also start from keyword arguments or a dictionary: `Counter(a=3, b=1)` or `Counter({"a": 3, "b": 1})`. A Counter prints sorted by count, with the largest first.',
                },
            ],
        },
        {
            id: "access",
            heading: "Read counts: a missing item is 0",
            blocks: [
                {
                    kind: "p",
                    text: "You read a count like a dictionary value. Unlike a normal dictionary, a Counter returns `0` for an item it has never seen instead of raising a `KeyError`.",
                },
                {
                    kind: "code",
                    lang: "python",
                    code: `letters = Counter("mississippi")
print(letters["s"])         # 4
print(letters["z"])         # 0, not a KeyError
print(sum(letters.values()))  # 11, the number of items counted
print(letters.total())      # 11 too (Python 3.10 and later)`,
                },
            ],
        },
        {
            id: "most-common",
            heading: "most_common: the top items",
            blocks: [
                {
                    kind: "p",
                    text: "`most_common(n)` returns a list of `(item, count)` pairs, the biggest count first. Without an argument it returns all items. Items with the same count keep the order in which they were first seen.",
                },
                {
                    kind: "code",
                    lang: "python",
                    code: `wc = Counter("the cat and the hat and the bat".split())
print(wc.most_common(2))
# [('the', 3), ('and', 2)]

word, count = wc.most_common(1)[0]
print(word, count)          # the 3`,
                },
                {
                    kind: "tip",
                    text: "For the least common items use a slice from the end: `wc.most_common()[:-4:-1]` gives the last three, starting from the rarest.",
                },
            ],
        },
        {
            id: "update",
            heading: "Update, subtract and elements",
            blocks: [
                {
                    kind: "p",
                    text: "`update` adds counts to an existing Counter, from another Counter or from any iterable. `subtract` takes them away, and unlike the minus operator it keeps zero and negative counts.",
                },
                {
                    kind: "code",
                    lang: "python",
                    code: `c = Counter(a=3, b=1)
c.update("aab")             # counts the letters a, a, b
print(c)                    # Counter({'a': 5, 'b': 2})

c.subtract(Counter(a=10))
print(c)                    # Counter({'b': 2, 'a': -5})
print(+c)                   # Counter({'b': 2}), + drops zero and negative counts

print(list(Counter(a=2, b=1).elements()))  # ['a', 'a', 'b']`,
                },
                {
                    kind: "p",
                    text: "`elements()` is the reverse of counting: it repeats every item as many times as its count.",
                },
            ],
        },
        {
            id: "math",
            heading: "Add, subtract, intersect and unite Counters",
            blocks: [
                {
                    kind: "code",
                    lang: "python",
                    code: `a = Counter(a=3, b=1)
b = Counter(a=1, b=2)

print(a + b)   # Counter({'a': 4, 'b': 3})  counts added
print(a - b)   # Counter({'a': 2})          counts subtracted, only positive ones kept
print(a & b)   # Counter({'a': 1, 'b': 1})  the smaller count of each
print(a | b)   # Counter({'a': 3, 'b': 2})  the larger count of each`,
                },
                {
                    kind: "p",
                    text: "`&` and `|` are handy for comparing two collections: for example, `a & b` tells you how many of each item both have in common.",
                },
            ],
        },
        {
            id: "when",
            heading: "Counter or a dictionary?",
            blocks: [
                {
                    kind: "p",
                    text: "Before Counter, the usual way to count was a dictionary with a check for each new key. It still works, but it is longer and easier to get wrong.",
                },
                {
                    kind: "code",
                    lang: "python",
                    code: `# by hand
counts = {}
for ch in "hello":
    counts[ch] = counts.get(ch, 0) + 1

# with Counter
counts = Counter("hello")
print(dict(counts))   # {'h': 1, 'e': 1, 'l': 2, 'o': 1}`,
                },
                {
                    kind: "p",
                    text: "Use a Counter whenever the job is counting. Use a plain dictionary or `defaultdict` when the values are lists or other things that are not counts.",
                },
            ],
        },
    ],
    faq: [
        {
            q: "How do I count the items in a list in Python?",
            a: "`Counter(my_list)` returns a dictionary-like object with the count of each item. For one single item you can also use `my_list.count(item)`, but that walks the list every time.",
        },
        {
            q: "How do I get the most common element?",
            a: "`Counter(items).most_common(1)[0]` gives the pair `(item, count)` of the most frequent item. Take `[0]` of that pair for just the item.",
        },
        {
            q: "What happens when I read a key that is not in a Counter?",
            a: 'You get 0. A Counter does not raise a `KeyError`, but it also does not add the key. `"z" in counter` stays `False`.',
        },
        {
            q: "Is Counter a dictionary?",
            a: "It is a subclass of `dict`, so you can use `keys()`, `values()`, `items()`, loops and `len()`. `dict(counter)` turns it into a plain dictionary.",
        },
        {
            q: "How do I sort a Counter by key instead of by count?",
            a: "Use `sorted(counter.items())`. `most_common()` always orders by count, so sorting by key needs `sorted` with the items.",
        },
    ],
    related: ["python-sort-with-lambda"],
    updated: "2026-12-27",
};
