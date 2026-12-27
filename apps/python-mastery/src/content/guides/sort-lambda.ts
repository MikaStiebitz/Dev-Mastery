import type { Guide } from "@mastery/app/guide";

export const sortLambdaGuide: Guide = {
    slug: "python-sort-with-lambda",
    title: "Sort with a lambda in Python: sorted() and list.sort() with key",
    description:
        "How to sort in Python with a lambda key: sort by length, by a tuple field or dictionary value, in reverse, by several keys at once, and why sorting is stable.",
    levelId: "sort-key",
    intro: [
        "**To sort by something other than the items themselves, pass a function as `key`: `sorted(words, key=lambda w: len(w))`.** Python calls the function once for every item and sorts by the values it returns. A lambda is the short way to write such a one-off function.",
        "This guide shows the patterns you will use most: sorting by length, by one field of a tuple, by a dictionary value, in reverse, and by several criteria at once.",
    ],
    sections: [
        {
            id: "key",
            heading: "The key argument",
            blocks: [
                {
                    kind: "p",
                    text: "`sorted(items)` returns a new sorted list and leaves the original alone. `items.sort()` sorts the list in place and returns `None`. Both take the same `key` and `reverse` arguments.",
                },
                {
                    kind: "code",
                    lang: "python",
                    code: `words = ["pear", "fig", "banana", "kiwi"]

print(sorted(words))                          # ['banana', 'fig', 'kiwi', 'pear']
print(sorted(words, key=lambda w: len(w)))    # ['fig', 'pear', 'kiwi', 'banana']
print(sorted(words, key=len))                 # same: len is already a function`,
                },
                {
                    kind: "p",
                    text: "The `key` function receives one item and returns the value to compare. The items themselves are not changed: only their order is. If you already have a function that does the job, such as `len` or `str.lower`, pass it directly without a lambda.",
                },
            ],
        },
        {
            id: "reverse",
            heading: "Reverse order",
            blocks: [
                {
                    kind: "code",
                    lang: "python",
                    code: `print(sorted(words, key=len, reverse=True))
# ['banana', 'pear', 'kiwi', 'fig']`,
                },
                {
                    kind: "p",
                    text: "Notice that `pear` stays before `kiwi`, although both have four letters. Python's sort is **stable**: items with equal keys keep the order they had in the original list. Reversing with `reverse=True` keeps that rule, too.",
                },
            ],
        },
        {
            id: "tuples",
            heading: "Sort tuples and dictionaries",
            blocks: [
                {
                    kind: "p",
                    text: "For a list of tuples, the lambda picks the field to sort by. Indexing starts at 0.",
                },
                {
                    kind: "code",
                    lang: "python",
                    code: `people = [("Ana", 31), ("Ben", 25), ("Cy", 31)]
print(sorted(people, key=lambda p: p[1]))
# [('Ben', 25), ('Ana', 31), ('Cy', 31)]

scores = {"a": 3, "b": 1, "c": 2}
print(sorted(scores.items(), key=lambda kv: kv[1]))
# [('b', 1), ('c', 2), ('a', 3)]

print(dict(sorted(scores.items(), key=lambda kv: kv[1], reverse=True)))
# {'a': 3, 'c': 2, 'b': 1}`,
                },
                {
                    kind: "p",
                    text: "`scores.items()` gives `(key, value)` pairs, so `kv[1]` is the value. Sorting a dictionary returns a list of pairs, and `dict(...)` turns it back into a dictionary that keeps the new order.",
                },
            ],
        },
        {
            id: "several",
            heading: "Sort by several criteria",
            blocks: [
                {
                    kind: "p",
                    text: "Return a tuple from the key function. Python compares tuples element by element, so the second value only matters when the first ones are equal.",
                },
                {
                    kind: "code",
                    lang: "python",
                    code: `# oldest first, and by name among people of the same age
print(sorted(people, key=lambda p: (-p[1], p[0])))
# [('Ana', 31), ('Cy', 31), ('Ben', 25)]

# longest word first, then alphabetical
print(sorted(words, key=lambda w: (-len(w), w)))
# ['banana', 'kiwi', 'pear', 'fig']`,
                },
                {
                    kind: "p",
                    text: "The minus sign reverses a number criterion while the other one stays ascending. It only works for numbers: for text you can sort twice, first by the lesser criterion and then by the main one, because the sort is stable.",
                },
            ],
        },
        {
            id: "case",
            heading: "Case-insensitive sorting and min/max",
            blocks: [
                {
                    kind: "code",
                    lang: "python",
                    code: `names = ["b", "A", "c", "B"]
print(sorted(names))                  # ['A', 'B', 'b', 'c']  capitals first
print(sorted(names, key=str.lower))   # ['A', 'b', 'B', 'c']  ignores the case

print(max(words, key=len))            # banana
print(min(words, key=lambda w: w[-1]))   # banana: its last letter 'a' is the smallest`,
                },
                {
                    kind: "p",
                    text: "`min`, `max`, `heapq.nlargest` and `itertools.groupby` use the same `key` idea, so once you know it for `sorted` you know it for all of them.",
                },
            ],
        },
        {
            id: "operator",
            heading: "itemgetter instead of a lambda",
            blocks: [
                {
                    kind: "p",
                    text: 'For plain "take field N" jobs, `operator.itemgetter` does the same as the lambda and is a little faster. It also reads well.',
                },
                {
                    kind: "code",
                    lang: "python",
                    code: `from operator import itemgetter

print(sorted(people, key=itemgetter(1)))
# [('Ben', 25), ('Ana', 31), ('Cy', 31)]`,
                },
            ],
        },
    ],
    faq: [
        {
            q: "What is the difference between sort() and sorted()?",
            a: "`sorted(x)` returns a new list and works on any iterable. `x.sort()` changes the list in place and returns `None`, so `x = x.sort()` throws your list away by mistake.",
        },
        {
            q: "How do I sort a list of tuples by the second element?",
            a: "`sorted(items, key=lambda t: t[1])`, or `key=itemgetter(1)` from the `operator` module.",
        },
        {
            q: "How do I sort a dictionary by value?",
            a: "`sorted(d.items(), key=lambda kv: kv[1])` gives a list of pairs ordered by value. Wrap it in `dict()` to get a dictionary back, add `reverse=True` for the largest first.",
        },
        {
            q: "Is Python's sort stable?",
            a: "Yes. Items that compare equal stay in the same relative order as before. That is what makes sorting by several criteria in steps work.",
        },
        {
            q: "What does lambda mean?",
            a: "A lambda is a small function without a name: `lambda x: x * 2` takes `x` and returns `x * 2`. It can only contain one expression, which is all a sort key needs.",
        },
    ],
    related: ["python-counter"],
    updated: "2026-12-27",
};
