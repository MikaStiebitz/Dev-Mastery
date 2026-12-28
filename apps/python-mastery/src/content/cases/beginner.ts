import type { CaseMap } from "../types";

/** Raw template tag: Python code with backslashes stays exactly as written. */
const py = String.raw;

export const BEGINNER_CASES: CaseMap = {
    "type-conversion": [
        {
            name: "converts in another order",
            code: py`digits = str(number)
print(len(digits))
w, h = float(width), float(height)
print(w * h)
print(int(w * h))`,
            pass: true,
        },
        {
            name: "cuts with floor division",
            code: py`print(len(f"{number}"))
area = float(width) * float(height)
print(area)
print(int(area // 1))`,
            pass: true,
        },
        {
            name: "rounds instead of cutting off",
            code: py`print(len(str(number)))
area = float(width) * float(height)
print(area)
print(round(area))`,
            pass: false,
        },
        {
            name: "int instead of float for the sides",
            code: py`print(len(str(number)))
area = int(float(width)) * int(float(height))
print(area)
print(int(area))`,
            pass: false,
        },
        {
            name: "digits from the size of the number",
            code: py`print(4 if number > 100 else 1)
area = float(width) * float(height)
print(area)
print(int(area))`,
            pass: false,
        },
    ],
    "string-slicing": [
        {
            name: "positive indexes from len",
            code: py`n = len(word)
print(word[0] + word[n - 1])
print(word[1:n - 1])
backwards = ""
for char in word:
    backwards = char + backwards
print(backwards)
print(word[0:n:2])`,
            pass: true,
        },
        {
            name: "f-string for the two ends",
            code: py`print(f"{word[0]}{word[-1]}")
print(word[1:-1])
print(word[-1::-1])
print(word[::2])`,
            pass: true,
        },
        {
            name: "fixed last index",
            code: py`print(word[0] + word[5])
print(word[1:5])
print(word[::-1])
print(word[::2])`,
            pass: false,
        },
        {
            name: "every second from the second character",
            code: py`print(word[0] + word[-1])
print(word[1:-1])
print(word[::-1])
print(word[1::2])`,
            pass: false,
        },
        {
            name: "ends printed with a space",
            code: py`print(word[0], word[-1])
print(word[1:-1])
print(word[::-1])
print(word[::2])`,
            pass: false,
        },
    ],
    "tuples-basics": [
        {
            name: "index access and max with a key",
            code: py`for player in players:
    print(player[0] + ": " + str(player[1]))
print(max(players, key=lambda player: player[1]))`,
            pass: true,
        },
        {
            name: "keeps the whole tuple",
            code: py`best = None
for player in players:
    name, score = player
    print(f"{name}: {score}")
    if best is None or score > best[1]:
        best = player
print(best)`,
            pass: true,
        },
        {
            name: "best score starts at zero",
            code: py`top = 0
best = None
for name, score in players:
    print(f"{name}: {score}")
    if score > top:
        top = score
        best = (name, score)
print(best)`,
            pass: false,
        },
        {
            name: "takes the last of a tie",
            code: py`best = players[0]
for name, score in players:
    print(f"{name}: {score}")
    if score >= best[1]:
        best = (name, score)
print(best)`,
            pass: false,
        },
        {
            name: "prints only the name of the best",
            code: py`best = players[0]
for name, score in players:
    print(f"{name}: {score}")
    if score > best[1]:
        best = (name, score)
print(best[0])`,
            pass: false,
        },
    ],
    "hello-world": [
        { name: "single quotes", code: "print('Hello, Python!')", pass: true },
        { name: "two prints on one line", code: 'print("Hello,", end=" ")\nprint("Python!")', pass: true },
        { name: "wrong capitalisation", code: 'print("hello, python!")', pass: false },
        { name: "missing exclamation mark", code: 'print("Hello, Python")', pass: false },
    ],
    "variables": [
        { name: "tuple swap", code: `a, b = b, a`, pass: true },
        { name: "other name for the helper", code: `old_a = a\na = b\nb = old_a`, pass: true },
        { name: "only a is overwritten", code: `a = b`, pass: false },
        { name: "b copies the new a", code: `a = b\nb = a`, pass: false },
        { name: "hard-coded values", code: `a = 2\nb = 1`, pass: false },
    ],
    "numbers-and-math": [
        { name: "subtract the hours first", code: `hours = total_seconds // 3600\nrest = total_seconds - hours * 3600\nprint(hours)\nprint(rest // 60)\nprint(rest % 60)`, pass: true },
        { name: "divmod-free chain", code: `minutes_all = total_seconds // 60\nprint(minutes_all // 60)\nprint(minutes_all % 60)\nprint(total_seconds % 60)`, pass: true },
        { name: "minutes not reduced", code: `print(total_seconds // 3600)\nprint(total_seconds // 60)\nprint(total_seconds % 60)`, pass: false },
        { name: "true division gives decimals", code: `print(total_seconds / 3600)\nprint(total_seconds % 3600 // 60)\nprint(total_seconds % 60)`, pass: false },
        { name: "only the visible answer", code: `print(1)\nprint(2)\nprint(5)`, pass: false },
    ],
    "text-and-fstrings": [
        { name: "concatenation with str()", code: `print("Hello, " + name + "!")\nprint(name + " has " + str(len(name)) + " letters and is " + str(age) + " years old.")`, pass: true },
        { name: "length in a variable", code: `letters = len(name)\nprint(f"Hello, {name}!")\nprint(f"{name} has {letters} letters and is {age} years old.")`, pass: true },
        { name: "missing exclamation mark", code: `print(f"Hello, {name}")\nprint(f"{name} has {len(name)} letters and is {age} years old.")`, pass: false },
        { name: "len() of a number", code: `print(f"Hello, {name}!")\nprint(f"{name} has {len(age)} letters and is {age} years old.")`, pass: false },
        { name: "only the visible answer", code: `print("Hello, Ada!")\nprint("Ada has 3 letters and is 36 years old.")`, pass: false },
    ],
    "user-input": [
        { name: "asks with prompts", code: "name = input(\"Name: \")\nprice = float(input(\"Price: \"))\nquantity = int(input(\"How many? \"))\nprint(f\"{name}: {price * quantity}\")", pass: true },
        { name: "prints the answer inside a prompt", code: "name = input()\nprice = float(input())\nquantity = int(input(f\"{name}: {price}\"))", pass: false },
        { name: "concatenation", code: `name = input()\nprice = float(input())\nquantity = int(input())\nprint(name + ": " + str(price * quantity))`, pass: true },
        { name: "quantity left as text", code: `name = input()\nprice = float(input())\nquantity = input()\nprint(f"{name}: {price * quantity}")`, pass: false },
        { name: "price read as int", code: `name = input()\nprice = int(input())\nquantity = int(input())\nprint(f"{name}: {price * quantity}")`, pass: false },
        { name: "missing colon", code: `name = input()\nprice = float(input())\nquantity = int(input())\nprint(f"{name} {price * quantity}")`, pass: false },
        { name: "only the visible answer", code: `name = input()\nprice = input()\nquantity = input()\nprint("Tea: 10.0")`, pass: false },
    ],
    "comparisons": [
        { name: "swapped operands", code: `print(b < a)\nprint(b == a)\nprint(b >= a)`, pass: true },
        { name: "results in variables", code: `bigger = a > b\nsame = a == b\nsmaller_or_same = a <= b\nprint(bigger)\nprint(same)\nprint(smaller_or_same)`, pass: true },
        { name: "strictly smaller", code: `print(a > b)\nprint(a == b)\nprint(a < b)`, pass: false },
        { name: "greater or equal", code: `print(a >= b)\nprint(a == b)\nprint(a <= b)`, pass: false },
        { name: "only the visible answer", code: `print(False)\nprint(False)\nprint(True)`, pass: false },
    ],
    "if-else": [
        { name: "check for odd first", code: `n = int(input())\nif n % 2 == 1:\n    print("odd")\nelse:\n    print("even")`, pass: true },
        { name: "not equal zero", code: `n = int(input())\nif n % 2 != 0:\n    print("odd")\nelse:\n    print("even")`, pass: true },
        { name: "no else branch", code: `n = int(input())\nif n % 2 == 0:\n    print("even")`, pass: false },
        { name: "capital letters", code: `n = int(input())\nif n % 2 == 0:\n    print("Even")\nelse:\n    print("Odd")`, pass: false },
        { name: "only the visible examples", code: `n = int(input())\nif n == 4:\n    print("even")\nelse:\n    print("odd")`, pass: false },
    ],
    "elif-chain": [
        { name: "ascending comparisons", code: `score = int(input())\nif score < 60:\n    print("F")\nelif score < 70:\n    print("D")\nelif score < 80:\n    print("C")\nelif score < 90:\n    print("B")\nelse:\n    print("A")`, pass: true },
        { name: "grade in a variable", code: `score = int(input())\ngrade = "F"\nif score >= 90:\n    grade = "A"\nelif score >= 80:\n    grade = "B"\nelif score >= 70:\n    grade = "C"\nelif score >= 60:\n    grade = "D"\nprint(grade)`, pass: true },
        { name: "separate ifs print several grades", code: `score = int(input())\nif score >= 90:\n    print("A")\nif score >= 80:\n    print("B")\nif score >= 70:\n    print("C")\nif score >= 60:\n    print("D")\nelse:\n    print("F")`, pass: false },
        { name: "greater than instead of at least", code: `score = int(input())\nif score > 90:\n    print("A")\nelif score > 80:\n    print("B")\nelif score > 70:\n    print("C")\nelif score > 60:\n    print("D")\nelse:\n    print("F")`, pass: false },
        { name: "wrong order", code: `score = int(input())\nif score >= 60:\n    print("D")\nelif score >= 70:\n    print("C")\nelif score >= 80:\n    print("B")\nelif score >= 90:\n    print("A")\nelse:\n    print("F")`, pass: false },
        { name: "only the visible examples", code: `score = int(input())\nif score == 95:\n    print("A")\nelse:\n    print("C")`, pass: false },
    ],
    "logic-operators": [
        { name: "nested ifs", code: `year = int(input())\nif year % 400 == 0:\n    print("leap")\nelif year % 100 == 0:\n    print("common")\nelif year % 4 == 0:\n    print("leap")\nelse:\n    print("common")`, pass: true },
        { name: "with not", code: `year = int(input())\nif year % 400 == 0 or (year % 4 == 0 and not year % 100 == 0):\n    print("leap")\nelse:\n    print("common")`, pass: true },
        { name: "only divisible by 4", code: `year = int(input())\nif year % 4 == 0:\n    print("leap")\nelse:\n    print("common")`, pass: false },
        { name: "forgets the 400 rule", code: `year = int(input())\nif year % 4 == 0 and year % 100 != 0:\n    print("leap")\nelse:\n    print("common")`, pass: false },
        { name: "or instead of and", code: `year = int(input())\nif year % 4 == 0 or year % 400 == 0:\n    print("leap")\nelse:\n    print("common")`, pass: false },
    ],
    "while-loop": [
        { name: "for loop under a comment that says while", code: "# count down with a while loop\nn = int(input())\nfor i in range(n, 0, -1):\n    print(i)\nprint(\"Liftoff!\")", pass: false },
        { name: "main() wrapper with type hints", code: "def main() -> None:\n    n: int = int(input())\n    while n > 0:\n        print(n)\n        n -= 1\n    print(\"Liftoff!\")\n\n\nif __name__ == \"__main__\":\n    main()\n", pass: true },
        { name: "while True with break", code: `n = int(input())\nwhile True:\n    if n <= 0:\n        break\n    print(n)\n    n = n - 1\nprint("Liftoff!")`, pass: true },
        { name: "separate counter", code: `n = int(input())\ncurrent = n\nwhile current >= 1:\n    print(current)\n    current -= 1\nprint("Liftoff!")`, pass: true },
        { name: "prints 0 as well", code: `n = int(input())\nwhile n >= 0:\n    print(n)\n    n -= 1\nprint("Liftoff!")`, pass: false },
        { name: "stops one too early", code: `n = int(input())\nwhile n > 1:\n    print(n)\n    n -= 1\nprint("Liftoff!")`, pass: false },
        { name: "for loop instead of while", code: `n = int(input())\nfor i in range(n, 0, -1):\n    print(i)\nprint("Liftoff!")`, pass: false },
        { name: "no liftoff", code: `n = int(input())\nwhile n > 0:\n    print(n)\n    n -= 1`, pass: false },
    ],
    "for-range": [
        { name: "range from zero", code: `n = int(input())\ntotal = 0\nfor i in range(n + 1):\n    total += i\nprint(total)`, pass: true },
        { name: "add i plus one", code: `n = int(input())\ntotal = 0\nfor i in range(n):\n    total = total + i + 1\nprint(total)`, pass: true },
        { name: "end value left out", code: `n = int(input())\ntotal = 0\nfor i in range(1, n):\n    total += i\nprint(total)`, pass: false },
        { name: "formula without a loop", code: `n = int(input())\nprint(n * (n + 1) // 2)`, pass: false },
        { name: "only the visible answers", code: `n = int(input())\nif n == 4:\n    print(10)\nelse:\n    print(55)`, pass: false },
    ],
    "lists": [
        { name: "negative index not used", code: `scores.append(100)\nprint(scores[0])\nprint(scores[len(scores) - 1])\nprint(len(scores))`, pass: true },
        { name: "plus instead of append", code: `scores = scores + [100]\nprint(scores[0])\nprint(scores[-1])\nprint(len(scores))`, pass: true },
        { name: "length before append", code: `print(scores[0])\nprint(len(scores))\nscores.append(100)\nprint(scores[-1])`, pass: false },
        { name: "last item before append", code: `last = scores[-1]\nscores.append(100)\nprint(scores[0])\nprint(last)\nprint(len(scores))`, pass: false },
        { name: "only the visible answers", code: `print(70)\nprint(100)\nprint(4)`, pass: false },
    ],
    "list-methods-and-slicing": [
        { name: "sorted copy", code: `print(sorted(numbers)[:3])`, pass: true },
        { name: "sort then slice with 0", code: `numbers.sort()\nsmall = numbers[0:3]\nprint(small)`, pass: true },
        { name: "slices before sorting", code: `print(numbers[:3])`, pass: false },
        { name: "three largest", code: `numbers.sort()\nprint(numbers[-3:])`, pass: false },
        { name: "prints the result of sort()", code: `print(numbers.sort()[:3])`, pass: false },
        { name: "only two items", code: `numbers.sort()\nprint(numbers[:2])`, pass: false },
    ],
    "loop-over-lists": [
        { name: "a comment that mentions sum() and max()", code: "# by hand, without sum() or max()\ntotal = 0\nbest = prices[0]\nfor price in prices:\n    total = total + price\n    if price > best:\n        best = price\nprint(total)\nprint(best)", pass: true },
        { name: "loop over the indexes", code: `total = 0\nbest = prices[0]\nfor i in range(len(prices)):\n    total = total + prices[i]\n    if prices[i] > best:\n        best = prices[i]\nprint(total)\nprint(best)`, pass: true },
        { name: "two separate loops", code: `total = 0\nfor price in prices:\n    total += price\nbest = prices[0]\nfor price in prices:\n    if price >= best:\n        best = price\nprint(total)\nprint(best)`, pass: true },
        { name: "starts the maximum at 0", code: `total = 0\nbest = 0\nfor price in prices:\n    total += price\n    if price > best:\n        best = price\nprint(total)\nprint(best)`, pass: false },
        { name: "uses the shortcuts", code: `total = 0\nfor price in prices:\n    total += price\nprint(total)\nprint(max(prices))`, pass: false },
        { name: "prints the last item as the largest", code: `total = 0\nfor price in prices:\n    total += price\nprint(total)\nprint(price)`, pass: false },
        { name: "only the visible answers", code: `for price in prices:\n    pass\nprint(16)\nprint(8)`, pass: false },
    ],
    "fizzbuzz": [
        { name: "builds the word", code: `n = int(input())\nfor i in range(1, n + 1):\n    word = ""\n    if i % 3 == 0:\n        word += "Fizz"\n    if i % 5 == 0:\n        word += "Buzz"\n    if word == "":\n        print(i)\n    else:\n        print(word)`, pass: true },
        { name: "and written out", code: `n = int(input())\nfor i in range(1, n + 1):\n    if i % 3 == 0 and i % 5 == 0:\n        print("FizzBuzz")\n    elif i % 5 == 0:\n        print("Buzz")\n    elif i % 3 == 0:\n        print("Fizz")\n    else:\n        print(i)`, pass: true },
        { name: "combined case last", code: `n = int(input())\nfor i in range(1, n + 1):\n    if i % 3 == 0:\n        print("Fizz")\n    elif i % 5 == 0:\n        print("Buzz")\n    elif i % 15 == 0:\n        print("FizzBuzz")\n    else:\n        print(i)`, pass: false },
        { name: "n is left out", code: `n = int(input())\nfor i in range(1, n):\n    if i % 15 == 0:\n        print("FizzBuzz")\n    elif i % 3 == 0:\n        print("Fizz")\n    elif i % 5 == 0:\n        print("Buzz")\n    else:\n        print(i)`, pass: false },
        { name: "or instead of and", code: `n = int(input())\nfor i in range(1, n + 1):\n    if i % 3 == 0 or i % 5 == 0:\n        print("FizzBuzz")\n    else:\n        print(i)`, pass: false },
        { name: "only the visible answer", code: `n = int(input())\nprint("1\\n2\\nFizz\\n4\\nBuzz\\nFizz\\n7")`, pass: false },
    ],
    "string-methods": [
        { name: "upper before strip", code: `text = input()\nprint(text.upper().strip())\nwords = text.split()\nprint(len(words))\nprint("-".join(words))`, pass: true },
        { name: "words list first", code: `text = input()\nwords = text.split()\nclean = text.strip()\nprint(clean.upper())\ncount = len(words)\nprint(count)\njoined = "-".join(words)\nprint(joined)`, pass: true },
        { name: "forgets to strip", code: `text = input()\nprint(text.upper())\nwords = text.split()\nprint(len(words))\nprint("-".join(words))`, pass: false },
        { name: "counts characters instead of words", code: `text = input()\nprint(text.strip().upper())\nprint(len(text.strip()))\nprint("-".join(text.split()))`, pass: false },
        { name: "replace leaves repeated spaces", code: `text = input()\nprint(text.strip().upper())\nprint(len(text.split()))\nprint(text.strip().replace(" ", "-"))`, pass: false },
        { name: "normalises inner spaces in line 1", code: `text = input()\nwords = text.split()\nprint(" ".join(words).upper())\nprint(len(words))\nprint("-".join(words))`, pass: false },
    ],
    "dictionaries": [
        { name: "get with a default", code: `item = input()\nn = int(input())\nstock[item] = stock.get(item, 0) + n\nprint(stock[item])`, pass: true },
        { name: "try the key first", code: `item = input()\nn = int(input())\nif item not in stock:\n    stock[item] = 0\nstock[item] += n\nprint(stock[item])`, pass: true },
        { name: "does not update the dictionary", code: `item = input()\nn = int(input())\nif item in stock:\n    print(stock[item] + n)\nelse:\n    print(n)`, pass: false },
        { name: "overwrites instead of adding", code: `item = input()\nn = int(input())\nstock[item] = n\nprint(stock[item])`, pass: false },
        { name: "KeyError for new items", code: `item = input()\nn = int(input())\nstock[item] += n\nprint(stock[item])`, pass: false },
        { name: "only the visible answers", code: `item = input()\nn = int(input())\nif item == "apple":\n    print(7)\nelse:\n    print(2)`, pass: false },
    ],
    "functions": [
        { name: "conditional expression", code: `def bigger(a, b):\n    return a if a > b else b`, pass: true },
        { name: "else branch", code: `def bigger(a, b):\n    if a > b:\n        return a\n    else:\n        return b`, pass: true },
        { name: "prints instead of returning", code: `def bigger(a, b):\n    if a >= b:\n        print(a)\n    else:\n        print(b)`, pass: false },
        { name: "returns the smaller", code: `def bigger(a, b):\n    if a < b:\n        return a\n    return b`, pass: false },
        { name: "uses max", code: `def bigger(a, b):\n    return max(a, b)`, pass: false },
        { name: "only the visible answers", code: `def bigger(a, b):\n    if a == 3:\n        return 8\n    return 9`, pass: false },
    ],
    "function-defaults": [
        { name: "variables first", code: `def divide(a, b=2):\n    quotient = a // b\n    remainder = a % b\n    return quotient, remainder`, pass: true },
        { name: "brackets around the tuple", code: `def divide(a, b=2):\n    return (a // b, a % b)`, pass: true },
        { name: "no default value", code: `def divide(a, b):\n    return a // b, a % b`, pass: false },
        { name: "wrong order", code: `def divide(a, b=2):\n    return a % b, a // b`, pass: false },
        { name: "returns a list", code: `def divide(a, b=2):\n    return [a // b, a % b]`, pass: false },
        { name: "true division", code: `def divide(a, b=2):\n    return a / b, a % b`, pass: false },
        { name: "only the visible answers", code: `def divide(a, b=2):\n    if b == 5:\n        return 3, 2\n    return 8, 1`, pass: false },
    ],
    "word-count": [
        { name: "get with a default", code: `words = input().lower().split()\ncounts = {}\nfor word in words:\n    counts[word] = counts.get(word, 0) + 1\nfor word in counts:\n    print(word + ": " + str(counts[word]))`, pass: true },
        { name: "count each new word once", code: `words = input().lower().split()\nseen = []\nfor word in words:\n    if word not in seen:\n        seen.append(word)\n        print(f"{word}: {words.count(word)}")`, pass: true },
        { name: "case matters", code: `words = input().split()\ncounts = {}\nfor word in words:\n    if word in counts:\n        counts[word] += 1\n    else:\n        counts[word] = 1\nfor word in counts:\n    print(f"{word}: {counts[word]}")`, pass: false },
        { name: "alphabetical order", code: `words = input().lower().split()\ncounts = {}\nfor word in words:\n    if word in counts:\n        counts[word] += 1\n    else:\n        counts[word] = 1\nfor word in sorted(counts):\n    print(f"{word}: {counts[word]}")`, pass: false },
        { name: "prints the dictionary", code: `words = input().lower().split()\ncounts = {}\nfor word in words:\n    counts[word] = counts.get(word, 0) + 1\nprint(counts)`, pass: false },
        { name: "every word on its own", code: `words = input().lower().split()\nfor word in words:\n    print(f"{word}: 1")`, pass: false },
    ],
};
/** Cases for the exam tasks (content/exams/beginner.ts), by task id. */
export const BEGINNER_EXAM_CASES: CaseMap = {
    "exam-digit-sum": [
        { name: "through a string", code: `def digit_sum(n):\n    total = 0\n    for digit in str(n):\n        total += int(digit)\n    return total`, pass: true },
        { name: "while loop with divmod-free steps", code: `def digit_sum(n):\n    total = 0\n    while n:\n        total = total + n % 10\n        n //= 10\n    return total`, pass: true },
        { name: "counts the digits", code: `def digit_sum(n):\n    return len(str(n))`, pass: false },
        { name: "stops too early", code: `def digit_sum(n):\n    total = 0\n    while n > 1:\n        total += n % 10\n        n = n // 10\n    return total`, pass: false },
        { name: "prints instead of returning", code: `def digit_sum(n):\n    total = 0\n    while n > 0:\n        total += n % 10\n        n = n // 10\n    print(total)`, pass: false },
        { name: "only the visible answers", code: `def digit_sum(n):\n    if n == 123:\n        return 6\n    return 9`, pass: false },
    ],
    "exam-shopping-total": [
        { name: "get with a default", code: `total = 0\nfor item in cart:\n    total += prices.get(item, 0)\nprint(total)`, pass: true },
        { name: "count per item", code: `total = 0\nfor item in prices:\n    total += prices[item] * cart.count(item)\nprint(total)`, pass: true },
        { name: "KeyError for unknown items", code: `total = 0\nfor item in cart:\n    total += prices[item]\nprint(total)`, pass: false },
        { name: "each distinct item once", code: `total = 0\nfor item in prices:\n    if item in cart:\n        total += prices[item]\nprint(total)`, pass: false },
        { name: "prints in the loop", code: `total = 0\nfor item in cart:\n    if item in prices:\n        total += prices[item]\n    print(total)`, pass: false },
        { name: "only the visible answers", code: `print(7)`, pass: false },
    ],
    "exam-palindrome": [
        { name: "builds the reverse in a loop", code: `def is_palindrome(text):\n    cleaned = text.lower().replace(" ", "")\n    reverse = ""\n    for letter in cleaned:\n        reverse = letter + reverse\n    return cleaned == reverse`, pass: true },
        { name: "compares pairs from both ends", code: `def is_palindrome(text):\n    cleaned = text.lower().replace(" ", "")\n    for i in range(len(cleaned) // 2):\n        if cleaned[i] != cleaned[-1 - i]:\n            return False\n    return True`, pass: true },
        { name: "case matters", code: `def is_palindrome(text):\n    cleaned = text.replace(" ", "")\n    return cleaned == cleaned[::-1]`, pass: false },
        { name: "spaces count", code: `def is_palindrome(text):\n    cleaned = text.lower()\n    return cleaned == cleaned[::-1]`, pass: false },
        { name: "only first and last letter", code: `def is_palindrome(text):\n    cleaned = text.lower().replace(" ", "")\n    return cleaned == "" or cleaned[0] == cleaned[-1]`, pass: false },
        { name: "prints instead of returning", code: `def is_palindrome(text):\n    cleaned = text.lower().replace(" ", "")\n    print(cleaned == cleaned[::-1])`, pass: false },
    ],
    "exam-collatz": [
        { name: "for loop with a break", code: `def collatz_steps(n):\n    steps = 0\n    while True:\n        if n == 1:\n            return steps\n        if n % 2 == 0:\n            n //= 2\n        else:\n            n = n * 3 + 1\n        steps += 1`, pass: true },
        { name: "counter starts at one", code: `def collatz_steps(n):\n    steps = 1\n    while n != 1:\n        if n % 2 == 0:\n            n = n // 2\n        else:\n            n = 3 * n + 1\n        steps += 1\n    return steps`, pass: false },
        { name: "counts only the halvings", code: `def collatz_steps(n):\n    steps = 0\n    while n != 1:\n        if n % 2 == 0:\n            n = n // 2\n            steps += 1\n        else:\n            n = 3 * n + 1\n    return steps`, pass: false },
        { name: "returns n instead of the steps", code: `def collatz_steps(n):\n    while n != 1:\n        if n % 2 == 0:\n            n = n // 2\n        else:\n            n = 3 * n + 1\n    return n`, pass: false },
        { name: "only the visible answers", code: `def collatz_steps(n):\n    if n == 6:\n        return 8\n    return 0`, pass: false },
    ],
    "exam-grade-report": [
        { name: "scores in a list first", code: `n = int(input())\nscores = []\nfor i in range(n):\n    scores.append(int(input()))\ntotal = 0\npassed = 0\nfor score in scores:\n    total += score\n    if score >= 50:\n        passed += 1\nbest = scores[0]\nfor score in scores:\n    if score > best:\n        best = score\nprint("Average: " + str(round(total / n, 1)))\nprint("Best: " + str(best))\nprint("Passed: " + str(passed))`, pass: true },
        { name: "while loop", code: `n = int(input())\ncount = 0\ntotal = 0\nbest = 0\npassed = 0\nwhile count < n:\n    score = int(input())\n    total += score\n    best = score if score > best else best\n    if score >= 50:\n        passed += 1\n    count += 1\nprint(f"Average: {round(total / n, 1)}")\nprint(f"Best: {best}")\nprint(f"Passed: {passed}")`, pass: true },
        { name: "average not rounded", code: `n = int(input())\ntotal = 0\nbest = 0\npassed = 0\nfor i in range(n):\n    score = int(input())\n    total += score\n    if score > best:\n        best = score\n    if score >= 50:\n        passed += 1\nprint(f"Average: {total / n}")\nprint(f"Best: {best}")\nprint(f"Passed: {passed}")`, pass: false },
        { name: "50 does not pass", code: `n = int(input())\ntotal = 0\nbest = 0\npassed = 0\nfor i in range(n):\n    score = int(input())\n    total += score\n    if score > best:\n        best = score\n    if score > 50:\n        passed += 1\nprint(f"Average: {round(total / n, 1)}")\nprint(f"Best: {best}")\nprint(f"Passed: {passed}")`, pass: false },
        { name: "whole-number average", code: `n = int(input())\ntotal = 0\nbest = 0\npassed = 0\nfor i in range(n):\n    score = int(input())\n    total += score\n    if score > best:\n        best = score\n    if score >= 50:\n        passed += 1\nprint(f"Average: {total // n}")\nprint(f"Best: {best}")\nprint(f"Passed: {passed}")`, pass: false },
        { name: "best is the last score", code: `n = int(input())\ntotal = 0\npassed = 0\nfor i in range(n):\n    score = int(input())\n    total += score\n    if score >= 50:\n        passed += 1\nprint(f"Average: {round(total / n, 1)}")\nprint(f"Best: {score}")\nprint(f"Passed: {passed}")`, pass: false },
    ],
    "exam-group-by-length": [
        { name: "setdefault", code: `def group_by_length(words):\n    groups = {}\n    for word in words:\n        groups.setdefault(len(word), []).append(word)\n    return groups`, pass: true },
        { name: "builds a list per key", code: `def group_by_length(words):\n    groups = {}\n    for word in words:\n        if len(word) in groups:\n            groups[len(word)] = groups[len(word)] + [word]\n        else:\n            groups[len(word)] = [word]\n    return groups`, pass: true },
        { name: "keys sorted", code: `def group_by_length(words):\n    groups = {}\n    for length in sorted(len(word) for word in words):\n        groups[length] = [word for word in words if len(word) == length]\n    return groups`, pass: false },
        { name: "counts instead of collecting", code: `def group_by_length(words):\n    groups = {}\n    for word in words:\n        groups[len(word)] = groups.get(len(word), 0) + 1\n    return groups`, pass: false },
        { name: "overwrites the list", code: `def group_by_length(words):\n    groups = {}\n    for word in words:\n        groups[len(word)] = [word]\n    return groups`, pass: false },
        { name: "drops repeated words", code: `def group_by_length(words):\n    groups = {}\n    for word in words:\n        if len(word) not in groups:\n            groups[len(word)] = []\n        if word not in groups[len(word)]:\n            groups[len(word)].append(word)\n    return groups`, pass: false },
        { name: "prints instead of returning", code: `def group_by_length(words):\n    groups = {}\n    for word in words:\n        groups.setdefault(len(word), []).append(word)\n    print(groups)`, pass: false },
    ],
};
