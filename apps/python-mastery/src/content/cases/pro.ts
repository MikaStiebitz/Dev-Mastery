import type { CaseMap } from "../types";

/** Raw template tag: Python code with backslashes stays exactly as written. */
const py = String.raw;

export const PRO_CASES: CaseMap = {
    "bfs-shortest-path": [
        {
            name: "level by level with a parents dict",
            code: py`from collections import deque

def distances(graph, start):
    queue = deque([(start, 0)])
    seen = {}
    while queue:
        node, steps = queue.popleft()
        if node in seen:
            continue
        seen[node] = steps
        for nxt in graph.get(node, []):
            queue.append((nxt, steps + 1))
    return seen
`,
            pass: true,
        },
        {
            name: "pop takes the newest first: depth-first",
            code: py`from collections import deque

def distances(graph, start):
    result = {start: 0}
    queue = deque([start])
    while queue:
        node = queue.pop()
        for nxt in graph.get(node, []):
            if nxt not in result:
                result[nxt] = result[node] + 1
                queue.append(nxt)
    return result
`,
            pass: false,
        },
        {
            name: "list.pop(0) instead of a deque",
            code: py`def distances(graph, start):
    result = {start: 0}
    queue = [start]
    while queue:
        node = queue.pop(0)
        for nxt in graph.get(node, []):
            if nxt not in result:
                result[nxt] = result[node] + 1
                queue.append(nxt)
    return result
`,
            pass: false,
        },
        {
            name: "a later, longer way overwrites the distance",
            code: py`from collections import deque

def distances(graph, start):
    result = {start: 0}
    seen = set()
    queue = deque([start])
    while queue:
        node = queue.popleft()
        if node in seen:
            continue
        seen.add(node)
        for nxt in graph.get(node, []):
            result[nxt] = result[node] + 1
            queue.append(nxt)
    return result
`,
            pass: false,
        },
        {
            name: "crashes on nodes that are not keys",
            code: py`from collections import deque

def distances(graph, start):
    result = {start: 0}
    queue = deque([start])
    while queue:
        node = queue.popleft()
        for nxt in graph[node]:
            if nxt not in result:
                result[nxt] = result[node] + 1
                queue.append(nxt)
    return result
`,
            pass: false,
        },
    ],
    "testing-asserts": [
        {
            name: "one test with every assert, ValueError via a flag",
            code: py`def test_shipping():
    for total in (0, 1, 49, 49.5, 49.99):
        assert shipping_cost(total) == 5, total
    assert shipping_cost(50) == 0
    assert shipping_cost(1000) == 0
    for bad in (-0.5, -200):
        raised = False
        try:
            shipping_cost(bad)
        except ValueError:
            raised = True
        assert raised
`,
            pass: true,
        },
        {
            name: "guarded main calls the tests itself",
            code: py`def test_limits():
    assert shipping_cost(49.99) == 5
    assert shipping_cost(50) == 0
    assert shipping_cost(0) == 5

def test_negative():
    try:
        shipping_cost(-5)
        assert False, "no error"
    except ValueError:
        pass

if __name__ == "__main__":
    test_limits()
    test_negative()
`,
            pass: true,
        },
        {
            name: "never tries the limit",
            code: py`def test_orders():
    assert shipping_cost(0) == 5
    assert shipping_cost(10) == 5
    assert shipping_cost(80) == 0
    try:
        shipping_cost(-1)
    except ValueError:
        pass
    else:
        raise AssertionError
`,
            pass: false,
        },
        {
            name: "no test for negative totals",
            code: py`def test_orders():
    assert shipping_cost(0) == 5
    assert shipping_cost(49.99) == 5
    assert shipping_cost(50) == 0
`,
            pass: false,
        },
        {
            name: "a try without else passes even when nothing is raised",
            code: py`def test_orders():
    assert shipping_cost(0) == 5
    assert shipping_cost(49.99) == 5
    assert shipping_cost(50) == 0

def test_negative():
    try:
        shipping_cost(-1)
    except ValueError:
        pass
`,
            pass: false,
        },
        {
            name: "a wrong expectation fails on the correct code",
            code: py`def test_orders():
    assert shipping_cost(0) == 0
    assert shipping_cost(49.99) == 5
    assert shipping_cost(50) == 0
    try:
        shipping_cost(-1)
    except ValueError:
        pass
    else:
        raise AssertionError
`,
            pass: false,
        },
        {
            name: "a test that always fails",
            code: py`def test_nothing():
    assert False
`,
            pass: false,
        },
        {
            name: "functions without the test_ prefix",
            code: py`def check():
    assert shipping_cost(50) == 0
`,
            pass: false,
        },
    ],
    "testing-unittest": [
        {
            name: "imports TestCase and calls unittest.main",
            code: py`from unittest import TestCase, main

class Tests(TestCase):
    def test_empty(self):
        self.assertEqual(Cart().count(), 0)

    def test_sums(self):
        cart = Cart()
        cart.add("a", 4, 2)
        self.assertEqual((cart.total(), cart.count()), (8, 2))

    def test_errors(self):
        for price, quantity in ((-1, 1), (1, 0)):
            with self.assertRaises(ValueError):
                Cart().add("a", price, quantity)

if __name__ == "__main__":
    main()
`,
            pass: true,
        },
        {
            name: "never adds more than one piece",
            code: py`import unittest

class CartTest(unittest.TestCase):
    def test_add(self):
        cart = Cart()
        cart.add("tea", 2)
        self.assertEqual(cart.total(), 2)
        self.assertEqual(cart.count(), 1)
        with self.assertRaises(ValueError):
            cart.add("tea", -1)
        with self.assertRaises(ValueError):
            cart.add("tea", 1, 0)
`,
            pass: false,
        },
        {
            name: "does not test the errors",
            code: py`import unittest

class CartTest(unittest.TestCase):
    def test_add(self):
        cart = Cart()
        cart.add("tea", 2, 3)
        self.assertEqual(cart.total(), 6)
        self.assertEqual(cart.count(), 3)
`,
            pass: false,
        },
        {
            name: "expects the wrong total",
            code: py`import unittest

class CartTest(unittest.TestCase):
    def test_add(self):
        cart = Cart()
        cart.add("tea", 2, 3)
        self.assertEqual(cart.total(), 2)
`,
            pass: false,
        },
        {
            name: "a class that is no TestCase",
            code: py`class CartTest:
    def test_add(self):
        assert Cart().total() == 0
`,
            pass: false,
        },
    ],
    "async-await-basics": [
        {
            name: "awaits inside a list comprehension",
            code: py`import asyncio

async def total_price(items):
    return sum([await fetch_price(item) for item in items])
`,
            pass: true,
        },
        {
            name: "gathers all prices at once",
            code: py`import asyncio

async def total_price(items):
    return sum(await asyncio.gather(*(fetch_price(item) for item in items)))
`,
            pass: true,
        },
        {
            name: "forgets await",
            code: py`import asyncio

async def total_price(items):
    total = 0
    for item in items:
        total += fetch_price(item)
    await asyncio.sleep(0)
    return total
`,
            pass: false,
        },
        {
            name: "a normal function that runs the loop itself",
            code: py`import asyncio

def total_price(items):
    async def add():
        return sum([await fetch_price(item) for item in items])
    return asyncio.run(add())
`,
            pass: false,
        },
        {
            name: "awaits only the first item",
            code: py`async def total_price(items):
    return await fetch_price(items[0]) if items else 0
`,
            pass: false,
        },
    ],
    "async-gather": [
        {
            name: "TaskGroup",
            code: py`import asyncio

async def download_all(files):
    async with asyncio.TaskGroup() as group:
        tasks = [group.create_task(download(name, seconds)) for name, seconds in files]
    return [task.result() for task in tasks]
`,
            pass: true,
        },
        {
            name: "tasks first, then awaits them",
            code: py`import asyncio

async def download_all(files):
    tasks = [asyncio.create_task(download(*file)) for file in files]
    return [await task for task in tasks]
`,
            pass: true,
        },
        {
            name: "one after the other",
            code: py`async def download_all(files):
    return [await download(name, seconds) for name, seconds in files]
`,
            pass: false,
        },
        {
            name: "results in the order they finish",
            code: py`import asyncio

async def download_all(files):
    jobs = [download(name, seconds) for name, seconds in files]
    return [await job for job in asyncio.as_completed(jobs)]
`,
            pass: false,
        },
        {
            name: "time.sleep in a loop of its own blocks everything",
            code: py`import asyncio, time

async def fake(name, seconds):
    time.sleep(seconds)
    return f"<{name}>"

async def download_all(files):
    return await asyncio.gather(*[fake(name, seconds) for name, seconds in files])
`,
            pass: false,
        },
    ],
    "closures-nonlocal": [
        {
            name: "mutable list instead of nonlocal",
            code: py`def make_counter(start=0):
    box = [start]

    def counter():
        box[0] += 1
        return box[0]

    return counter
`,
            pass: true,
        },
        {
            name: "callable class",
            code: py`class _Counter:
    def __init__(self, start):
        self.count = start

    def __call__(self):
        self.count += 1
        return self.count


def make_counter(start=0):
    return _Counter(start)
`,
            pass: true,
        },
        {
            name: "global variable shared by all counters",
            code: py`count = 0


def make_counter(start=0):
    global count
    count = start

    def counter():
        global count
        count += 1
        return count

    return counter
`,
            pass: false,
        },
        {
            name: "ignores start",
            code: py`def make_counter(start=0):
    count = 0

    def counter():
        nonlocal count
        count += 1
        return count

    return counter
`,
            pass: false,
        },
        {
            name: "always returns the same number",
            code: py`def make_counter(start=0):
    return lambda: start + 1
`,
            pass: false,
        },
    ],
    "functools-partial-reduce": [
        {
            name: "operator.mul and partial with a keyword",
            code: py`from functools import partial, reduce
from operator import mul


def product(numbers):
    return reduce(mul, numbers, 1)


from_binary = partial(int, base=2)
`,
            pass: true,
        },
        {
            name: "product by a loop instead of reduce",
            code: py`from functools import partial, reduce


def product(numbers):
    result = 1
    for n in numbers:
        result *= n
    return result


from_binary = partial(int, base=2)
`,
            pass: false,
        },
        {
            name: "reduce without a start value fails on an empty list",
            code: py`from functools import partial, reduce


def product(numbers):
    return reduce(lambda a, b: a * b, numbers)


from_binary = partial(int, base=2)
`,
            pass: false,
        },
        {
            name: "lambda instead of partial",
            code: py`from functools import partial, reduce


def product(numbers):
    return reduce(lambda a, b: a * b, numbers, 1)


from_binary = lambda text: int(text, 2)
`,
            pass: false,
        },
        {
            name: "sum instead of product",
            code: py`from functools import partial, reduce


def product(numbers):
    return reduce(lambda a, b: a + b, numbers, 0)


from_binary = partial(int, base=2)
`,
            pass: false,
        },
    ],
    "decorator-basics": [
        {
            name: "with functools.wraps and a different statement",
            code: py`from functools import wraps


def count_calls(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        wrapper.calls = wrapper.calls + 1
        return func(*args, **kwargs)

    wrapper.calls = 0
    return wrapper


@count_calls
def double(x):
    return x * 2
`,
            pass: true,
        },
        {
            name: "result is not returned",
            code: py`def count_calls(func):
    def wrapper(*args, **kwargs):
        wrapper.calls += 1
        func(*args, **kwargs)

    wrapper.calls = 0
    return wrapper


@count_calls
def hello():
    return "hi"
`,
            pass: false,
        },
        {
            name: "keyword arguments are not supported",
            code: py`def count_calls(func):
    def wrapper(*args):
        wrapper.calls += 1
        return func(*args)

    wrapper.calls = 0
    return wrapper


@count_calls
def hello():
    return "hi"
`,
            pass: false,
        },
        {
            name: "counter is reset on every call",
            code: py`def count_calls(func):
    def wrapper(*args, **kwargs):
        wrapper.calls = 0
        wrapper.calls += 1
        return func(*args, **kwargs)

    wrapper.calls = 0
    return wrapper


@count_calls
def hello():
    return "hi"
`,
            pass: false,
        },
        {
            name: "counts but never applies the decorator with @",
            code: py`def count_calls(func):
    def wrapper(*args, **kwargs):
        wrapper.calls += 1
        return func(*args, **kwargs)

    wrapper.calls = 0
    return wrapper
`,
            pass: false,
        },
    ],
    "decorator-factory-wraps": [
        {
            name: "functools.wraps with the module name",
            code: py`import functools


def repeat(times):
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            result = None
            for _ in range(times):
                result = func(*args, **kwargs)
            return result

        return wrapper

    return decorator
`,
            pass: true,
        },
        {
            name: "while loop",
            code: py`from functools import wraps


def repeat(times):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            result = None
            done = 0
            while done < times:
                result = func(*args, **kwargs)
                done += 1
            return result

        return wrapper

    return decorator
`,
            pass: true,
        },
        {
            name: "forgot wraps: name becomes wrapper",
            code: py`from functools import wraps


def repeat(times):
    def decorator(func):
        def wrapper(*args, **kwargs):
            result = None
            for _ in range(times):
                result = func(*args, **kwargs)
            return result

        return wrapper

    return decorator
`,
            pass: false,
        },
        {
            name: "returns a list of results",
            code: py`from functools import wraps


def repeat(times):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            return [func(*args, **kwargs) for _ in range(times)]

        return wrapper

    return decorator
`,
            pass: false,
        },
        {
            name: "ignores times and runs once",
            code: py`from functools import wraps


def repeat(times):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            return func(*args, **kwargs)

        return wrapper

    return decorator
`,
            pass: false,
        },
        {
            name: "times=0 still runs once (loop starts at 1 with <=)",
            code: py`from functools import wraps


def repeat(times):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            result = func(*args, **kwargs)
            for _ in range(times - 1):
                result = func(*args, **kwargs)
            return result

        return wrapper

    return decorator
`,
            pass: false,
        },
    ],
    "generator-yield": [
        {
            name: "for loop over range with a break",
            code: py`def squares(limit):
    for n in range(1, limit + 2):
        if n * n > limit:
            break
        yield n * n
`,
            pass: true,
        },
        {
            name: "returns a list, no yield",
            code: py`def squares(limit):
    result = []
    n = 1
    while n * n <= limit:
        result.append(n * n)
        n += 1
    return result
`,
            pass: false,
        },
        {
            name: "strict comparison drops the square equal to limit",
            code: py`def squares(limit):
    n = 1
    while n * n < limit:
        yield n * n
        n += 1
`,
            pass: false,
        },
        {
            name: "starts at zero",
            code: py`def squares(limit):
    n = 0
    while n * n <= limit:
        yield n * n
        n += 1
`,
            pass: false,
        },
        {
            name: "only fits the visible tests",
            code: py`def squares(limit):
    for value in [1, 4, 9, 16, 25]:
        yield value
`,
            pass: false,
        },
    ],
    "generator-pipeline-islice": [
        {
            name: "islice imported but the batches are built by hand",
            code: py`from itertools import islice


def batches(iterable, size):
    batch = []
    for item in iterable:
        batch.append(item)
        if len(batch) == size:
            yield batch
            batch = []
    if batch:
        yield batch
`,
            pass: false,
        },
        {
            name: "explicit loop with a return",
            code: py`from itertools import islice


def batches(iterable, size):
    it = iter(iterable)
    while True:
        batch = list(islice(it, size))
        if not batch:
            return
        yield batch
`,
            pass: true,
        },
        {
            name: "slicing the iterable: breaks on iterators and endless sources",
            code: py`from itertools import islice


def batches(iterable, size):
    for start in range(0, len(iterable), size):
        yield list(iterable[start:start + size])
`,
            pass: false,
        },
        {
            name: "the last short batch is dropped",
            code: py`from itertools import islice


def batches(iterable, size):
    it = iter(iterable)
    while True:
        batch = list(islice(it, size))
        if len(batch) < size:
            return
        yield batch
`,
            pass: false,
        },
        {
            name: "yields tuples instead of lists",
            code: py`from itertools import islice


def batches(iterable, size):
    it = iter(iterable)
    while batch := tuple(islice(it, size)):
        yield batch
`,
            pass: false,
        },
        {
            name: "only fits the visible tests",
            code: py`from itertools import islice


def batches(iterable, size):
    if size == 3:
        yield [0, 1, 2]
        yield [3, 4, 5]
        yield [6]
    else:
        yield ["a", "b"]
        yield ["c", "d"]
`,
            pass: false,
        },
    ],
    "iterator-protocol": [
        {
            name: "counts with a different attribute name and a while-free next",
            code: py`class Countdown:
    def __init__(self, start):
        self.n = start + 1

    def __iter__(self):
        return self

    def __next__(self):
        self.n -= 1
        if self.n < 1:
            self.n = 0
            raise StopIteration
        return self.n
`,
            pass: true,
        },
        {
            name: "__iter__ returns a generator, so the iterator never gets used up",
            code: py`class Countdown:
    def __init__(self, start):
        self.start = start

    def __iter__(self):
        n = self.start
        while n > 0:
            yield n
            n -= 1
`,
            pass: false,
        },
        {
            name: "includes zero",
            code: py`class Countdown:
    def __init__(self, start):
        self.current = start

    def __iter__(self):
        return self

    def __next__(self):
        if self.current < 0:
            raise StopIteration
        value = self.current
        self.current -= 1
        return value
`,
            pass: false,
        },
        {
            name: "__iter__ restarts the countdown",
            code: py`class Countdown:
    def __init__(self, start):
        self.start = start
        self.current = start

    def __iter__(self):
        self.current = self.start
        return self

    def __next__(self):
        if self.current <= 0:
            raise StopIteration
        value = self.current
        self.current -= 1
        return value
`,
            pass: false,
        },
        {
            name: "__next__ missing: not an iterator",
            code: py`class Countdown:
    def __init__(self, start):
        self.items = list(range(start, 0, -1))

    def __iter__(self):
        return iter(self.items)
`,
            pass: false,
        },
    ],
    "context-manager-class": [
        {
            name: "returns None instead of False",
            code: py`class Section:
    def __init__(self, name, log):
        self.name = name
        self.log = log

    def __enter__(self):
        self.log.append("enter " + self.name)
        return self

    def __exit__(self, exc_type, exc, tb):
        if exc_type:
            self.log.append("error " + exc_type.__name__)
        self.log.append("exit " + self.name)
`,
            pass: true,
        },
        {
            name: "swallows the exception",
            code: py`class Section:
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
        return True
`,
            pass: false,
        },
        {
            name: "does not log the error",
            code: py`class Section:
    def __init__(self, name, log):
        self.name = name
        self.log = log

    def __enter__(self):
        self.log.append(f"enter {self.name}")
        return self

    def __exit__(self, exc_type, exc, tb):
        self.log.append(f"exit {self.name}")
        return False
`,
            pass: false,
        },
        {
            name: "__enter__ returns nothing, so as-target is None",
            code: py`class Section:
    def __init__(self, name, log):
        self.name = name
        self.log = log

    def __enter__(self):
        self.log.append(f"enter {self.name}")

    def __exit__(self, exc_type, exc, tb):
        if exc_type is not None:
            self.log.append(f"error {exc_type.__name__}")
        self.log.append(f"exit {self.name}")
        return False
`,
            pass: false,
        },
        {
            name: "exit is only logged when nothing went wrong",
            code: py`class Section:
    def __init__(self, name, log):
        self.name = name
        self.log = log

    def __enter__(self):
        self.log.append(f"enter {self.name}")
        return self

    def __exit__(self, exc_type, exc, tb):
        if exc_type is None:
            self.log.append(f"exit {self.name}")
        else:
            self.log.append(f"error {exc_type.__name__}")
        return False
`,
            pass: false,
        },
    ],
    "contextlib-contextmanager": [
        {
            name: "contextlib.contextmanager with the module name",
            code: py`import contextlib


@contextlib.contextmanager
def temporarily(mapping, key, value):
    had = key in mapping
    old = mapping.get(key)
    mapping[key] = value
    try:
        yield
    finally:
        if had:
            mapping[key] = old
        else:
            del mapping[key]
`,
            pass: true,
        },
        {
            name: "key-in-mapping check instead of a marker object",
            code: py`from contextlib import contextmanager


@contextmanager
def temporarily(mapping, key, value):
    existed = key in mapping
    old = mapping.get(key)
    mapping[key] = value
    try:
        yield
    finally:
        if existed:
            mapping[key] = old
        else:
            mapping.pop(key, None)
`,
            pass: true,
        },
        {
            name: "no try/finally: an exception skips the restore",
            code: py`from contextlib import contextmanager


@contextmanager
def temporarily(mapping, key, value):
    existed = key in mapping
    old = mapping.get(key)
    mapping[key] = value
    yield
    if existed:
        mapping[key] = old
    else:
        del mapping[key]
`,
            pass: false,
        },
        {
            name: "a new key is left behind as None",
            code: py`from contextlib import contextmanager


@contextmanager
def temporarily(mapping, key, value):
    old = mapping.get(key)
    mapping[key] = value
    try:
        yield
    finally:
        mapping[key] = old
`,
            pass: false,
        },
        {
            name: "never restores anything",
            code: py`from contextlib import contextmanager


@contextmanager
def temporarily(mapping, key, value):
    mapping[key] = value
    yield
`,
            pass: false,
        },
        {
            name: "removes the key even if it existed before",
            code: py`from contextlib import contextmanager


@contextmanager
def temporarily(mapping, key, value):
    mapping[key] = value
    try:
        yield
    finally:
        del mapping[key]
`,
            pass: false,
        },
    ],
    "dataclass-basics": [
        {
            name: "dataclasses used with the module name",
            code: py`import dataclasses


@dataclasses.dataclass
class Item:
    name: str
    price: float
    quantity: int = 1
    tags: list[str] = dataclasses.field(default_factory=list)

    def total(self) -> float:
        return self.price * self.quantity
`,
            pass: true,
        },
        {
            name: "lambda as default factory and a class-level method",
            code: py`from dataclasses import dataclass, field


@dataclass
class Item:
    name: str
    price: float
    quantity: int = 1
    tags: list[str] = field(default_factory=lambda: [])

    def total(self):
        return self.quantity * self.price
`,
            pass: true,
        },
        {
            name: "mutable default is refused by dataclass",
            code: py`from dataclasses import dataclass, field


@dataclass
class Item:
    name: str
    price: float
    quantity: int = 1
    tags: list = field(default_factory=list)

    def total(self):
        return self.price
`,
            pass: false,
        },
        {
            name: "handwritten class instead of a dataclass",
            code: py`from dataclasses import dataclass, field


class Item:
    def __init__(self, name, price, quantity=1, tags=None):
        self.name = name
        self.price = price
        self.quantity = quantity
        self.tags = tags if tags is not None else []

    def total(self):
        return self.price * self.quantity
`,
            pass: false,
        },
        {
            name: "tags list is shared between instances",
            code: py`from dataclasses import dataclass, field

_shared = []


@dataclass
class Item:
    name: str
    price: float
    quantity: int = 1
    tags: list = field(default_factory=lambda: _shared)

    def total(self):
        return self.price * self.quantity
`,
            pass: false,
        },
        {
            name: "wrong default quantity",
            code: py`from dataclasses import dataclass, field


@dataclass
class Item:
    name: str
    price: float
    quantity: int = 0
    tags: list = field(default_factory=list)

    def total(self):
        return self.price * self.quantity
`,
            pass: false,
        },
    ],
    "protocol-structural": [
        {
            name: "typing used with the module name",
            code: py`import typing


@typing.runtime_checkable
class Speaker(typing.Protocol):
    def speak(self) -> str: ...


def voices(items: list) -> list[str]:
    return [item.speak() for item in items if isinstance(item, Speaker)]
`,
            pass: true,
        },
        {
            name: "loop and a docstring body",
            code: py`from typing import Protocol, runtime_checkable


@runtime_checkable
class Speaker(Protocol):
    def speak(self) -> str:
        """Return what this object says."""


def voices(items: list) -> list[str]:
    result = []
    for item in items:
        if isinstance(item, Speaker):
            result.append(item.speak())
    return result
`,
            pass: true,
        },
        {
            name: "Protocol without runtime_checkable: isinstance raises",
            code: py`from typing import Protocol, runtime_checkable


class Speaker(Protocol):
    def speak(self) -> str: ...


def voices(items: list) -> list[str]:
    return [item.speak() for item in items if isinstance(item, Speaker)]
`,
            pass: false,
        },
        {
            name: "does not skip objects that cannot speak",
            code: py`from typing import Protocol, runtime_checkable


@runtime_checkable
class Speaker(Protocol):
    def speak(self) -> str: ...


def voices(items: list) -> list[str]:
    return [item.speak() for item in items]
`,
            pass: false,
        },
        {
            name: "hasattr instead of the protocol",
            code: py`from typing import Protocol, runtime_checkable


class Speaker(Protocol):
    def speak(self) -> str: ...


def voices(items: list) -> list[str]:
    return [item.speak() for item in items if hasattr(item, "speak")]
`,
            pass: false,
        },
        {
            name: "only checks for the visible classes by name",
            code: py`from typing import Protocol, runtime_checkable


@runtime_checkable
class Speaker(Protocol):
    def speak(self) -> str: ...


def voices(items: list) -> list[str]:
    return [item.speak() for item in items if type(item).__name__ in ("Dog", "Robot")]
`,
            pass: false,
        },
    ],
    "property-validation": [
        {
            name: "property() call syntax is not accepted, but decorators with other names are",
            code: py`class Thermostat:
    def __init__(self, celsius):
        self.celsius = celsius

    @property
    def celsius(self):
        return self._temp

    @celsius.setter
    def celsius(self, new):
        if new < -273.15:
            raise ValueError("below absolute zero")
        self._temp = new

    @property
    def fahrenheit(self):
        return self.celsius * 9 / 5 + 32
`,
            pass: true,
        },
        {
            name: "limit is excluded too (<=)",
            code: py`class Thermostat:
    def __init__(self, celsius):
        self.celsius = celsius

    @property
    def celsius(self):
        return self._celsius

    @celsius.setter
    def celsius(self, value):
        if value <= -273.15:
            raise ValueError("below absolute zero")
        self._celsius = value

    @property
    def fahrenheit(self):
        return self._celsius * 9 / 5 + 32
`,
            pass: false,
        },
        {
            name: "constructor bypasses the setter",
            code: py`class Thermostat:
    def __init__(self, celsius):
        self._celsius = celsius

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
            pass: false,
        },
        {
            name: "fahrenheit is a method, not a property",
            code: py`class Thermostat:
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

    def fahrenheit(self):
        return self._celsius * 9 / 5 + 32
`,
            pass: false,
        },
        {
            name: "fahrenheit can be assigned",
            code: py`class Thermostat:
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

    @fahrenheit.setter
    def fahrenheit(self, value):
        self._celsius = (value - 32) * 5 / 9
`,
            pass: false,
        },
    ],
    "abc-abstract-shape": [
        {
            name: "abc used with the module name",
            code: py`import abc
import math


class Shape(abc.ABC):
    @abc.abstractmethod
    def area(self):
        raise NotImplementedError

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
            pass: true,
        },
        {
            name: "ABCMeta and pi from an import",
            code: py`from abc import ABCMeta, abstractmethod
from math import pi


class Shape(metaclass=ABCMeta):
    @abstractmethod
    def area(self):
        raise NotImplementedError

    def describe(self):
        return "{} with area {:.2f}".format(self.__class__.__name__, self.area())


class Rectangle(Shape):
    def __init__(self, width, height):
        self.width, self.height = width, height

    def area(self):
        return self.width * self.height


class Circle(Shape):
    def __init__(self, radius):
        self.radius = radius

    def area(self):
        return pi * self.radius * self.radius
`,
            pass: true,
        },
        {
            name: "area is not abstract, Shape can be created",
            code: py`import math
from abc import ABC, abstractmethod


class Shape(ABC):
    def area(self):
        raise NotImplementedError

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
            pass: false,
        },
        {
            name: "Shape does not inherit from ABC",
            code: py`import math
from abc import ABC, abstractmethod


class Shape:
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
            pass: false,
        },
        {
            name: "pi rounded to 3.14",
            code: py`import math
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
        return 3.14 * self.radius ** 2
`,
            pass: false,
        },
        {
            name: "one decimal place",
            code: py`import math
from abc import ABC, abstractmethod


class Shape(ABC):
    @abstractmethod
    def area(self):
        ...

    def describe(self):
        return f"{type(self).__name__} with area {self.area():.1f}"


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
            pass: false,
        },
    ],
    "operator-overloading": [
        {
            name: "dataclass-free version with separate __rmul__ and a tuple compare",
            code: py`class Vec:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __add__(self, other):
        if isinstance(other, Vec):
            return Vec(self.x + other.x, self.y + other.y)
        return NotImplemented

    def __mul__(self, k):
        return Vec(self.x * k, self.y * k)

    def __rmul__(self, k):
        return self * k

    def __eq__(self, other):
        return isinstance(other, Vec) and self.x == other.x and self.y == other.y

    def __repr__(self):
        return "Vec(%s, %s)" % (self.x, self.y)
`,
            pass: true,
        },
        {
            name: "no __rmul__: 3 * v fails",
            code: py`class Vec:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __add__(self, other):
        if not isinstance(other, Vec):
            return NotImplemented
        return Vec(self.x + other.x, self.y + other.y)

    def __mul__(self, k):
        return Vec(self.x * k, self.y * k)

    def __eq__(self, other):
        if not isinstance(other, Vec):
            return NotImplemented
        return self.x == other.x and self.y == other.y

    def __repr__(self):
        return f"Vec({self.x}, {self.y})"
`,
            pass: false,
        },
        {
            name: "__eq__ crashes on other types",
            code: py`class Vec:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __add__(self, other):
        if not isinstance(other, Vec):
            return NotImplemented
        return Vec(self.x + other.x, self.y + other.y)

    def __mul__(self, k):
        return Vec(self.x * k, self.y * k)

    __rmul__ = __mul__

    def __eq__(self, other):
        return self.x == other.x and self.y == other.y

    def __repr__(self):
        return f"Vec({self.x}, {self.y})"
`,
            pass: false,
        },
        {
            name: "__add__ changes self",
            code: py`class Vec:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __add__(self, other):
        if not isinstance(other, Vec):
            return NotImplemented
        self.x += other.x
        self.y += other.y
        return self

    def __mul__(self, k):
        return Vec(self.x * k, self.y * k)

    __rmul__ = __mul__

    def __eq__(self, other):
        if not isinstance(other, Vec):
            return NotImplemented
        return self.x == other.x and self.y == other.y

    def __repr__(self):
        return f"Vec({self.x}, {self.y})"
`,
            pass: false,
        },
        {
            name: "repr without the space",
            code: py`class Vec:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __add__(self, other):
        if not isinstance(other, Vec):
            return NotImplemented
        return Vec(self.x + other.x, self.y + other.y)

    def __mul__(self, k):
        return Vec(self.x * k, self.y * k)

    __rmul__ = __mul__

    def __eq__(self, other):
        if not isinstance(other, Vec):
            return NotImplemented
        return self.x == other.x and self.y == other.y

    def __repr__(self):
        return f"Vec({self.x},{self.y})"
`,
            pass: false,
        },
    ],
    "pattern-matching-commands": [
        {
            name: "length-guarded patterns with a different style",
            code: py`def run(command):
    match command:
        case ["quit"]:
            return "Bye"
        case ["go", ("north" | "south" | "east" | "west") as d]:
            return "Going " + d
        case ["go", d]:
            return "Cannot go " + d
        case ["take", *items] if items:
            return "Taking " + ", ".join(items)
        case ["take"]:
            return "Nothing to take"
        case _:
            return "Unknown command"
`,
            pass: true,
        },
        {
            name: "if/elif chain instead of match",
            code: py`def run(command):
    if command == ["quit"]:
        return "Bye"
    if len(command) == 2 and command[0] == "go":
        if command[1] in ("north", "south", "east", "west"):
            return "Going " + command[1]
        return "Cannot go " + command[1]
    if command and command[0] == "take":
        if len(command) == 1:
            return "Nothing to take"
        return "Taking " + ", ".join(command[1:])
    return "Unknown command"
`,
            pass: false,
        },
        {
            name: "bare take case wins first and swallows take lamp",
            code: py`def run(command):
    match command:
        case ["quit"]:
            return "Bye"
        case ["go", d] if d in ("north", "south", "east", "west"):
            return f"Going {d}"
        case ["go", d]:
            return f"Cannot go {d}"
        case ["take", *items]:
            return "Nothing to take"
        case _:
            return "Unknown command"
`,
            pass: false,
        },
        {
            name: "no guard: every direction is accepted",
            code: py`def run(command):
    match command:
        case ["quit"]:
            return "Bye"
        case ["go", d]:
            return f"Going {d}"
        case ["take"]:
            return "Nothing to take"
        case ["take", *items]:
            return "Taking " + ", ".join(items)
        case _:
            return "Unknown command"
`,
            pass: false,
        },
        {
            name: "only fits the visible tests",
            code: py`def run(command):
    match command:
        case ["go", "north"]:
            return "Going north"
        case ["quit"]:
            return "Bye"
        case ["take", "lamp"]:
            return "Taking lamp"
        case _:
            return "Unknown command"
`,
            pass: false,
        },
    ],
    "lru-cache-memo": [
        {
            name: "functools.cache and a conditional expression",
            code: py`import functools


@functools.cache
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)
`,
            pass: true,
        },
        {
            name: "hand-written dictionary memo, no lru_cache",
            code: py`_memo = {}


def fib(n):
    if n in _memo:
        return _memo[n]
    result = n if n < 2 else fib(n - 1) + fib(n - 2)
    _memo[n] = result
    return result
`,
            pass: false,
        },
        {
            name: "wrong base case",
            code: py`from functools import lru_cache


@lru_cache(maxsize=None)
def fib(n):
    if n < 2:
        return 1
    return fib(n - 1) + fib(n - 2)
`,
            pass: false,
        },
        {
            name: "no memoization at all",
            code: py`def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)
`,
            pass: false,
        },
    ],
    "exception-hierarchy-chaining": [
        { name: "raise ... from spread over several lines", code: "class ConfigError(Exception):\n    pass\n\nclass MissingKey(ConfigError):\n    pass\n\nclass BadValue(ConfigError):\n    pass\n\ndef get_port(config):\n    try:\n        raw = config[\"port\"]\n    except KeyError as error:\n        raise MissingKey(\n            \"port is missing\"\n        ) from error\n    try:\n        port = int(raw)\n    except (TypeError, ValueError) as error:\n        raise BadValue(\n            f\"bad port: {raw!r}\"\n        ) from error\n    if not 1 <= port <= 65535:\n        raise BadValue(f\"port out of range: {port}\")\n    return port\n", pass: true },
        {
            name: "single try with two excepts and extra TypeError handling",
            code: py`class ConfigError(Exception):
    pass


class MissingKey(ConfigError):
    pass


class BadValue(ConfigError):
    pass


def get_port(config):
    try:
        raw = config["port"]
    except KeyError as exc:
        raise MissingKey("port is missing") from exc
    try:
        port = int(raw)
    except (ValueError, TypeError) as exc:
        raise BadValue("bad port: " + repr(raw)) from exc
    if port < 1 or port > 65535:
        raise BadValue("port out of range: %d" % port)
    return port
`,
            pass: true,
        },
        {
            name: "no chaining: __cause__ stays empty",
            code: py`class ConfigError(Exception):
    pass


class MissingKey(ConfigError):
    pass


class BadValue(ConfigError):
    pass


def get_port(config):
    if "port" not in config:
        raise MissingKey("port is missing")
    raw = config["port"]
    try:
        port = int(raw)
    except (TypeError, ValueError):
        raise BadValue(f"bad port: {raw!r}")
    if not 1 <= port <= 65535:
        raise BadValue(f"port out of range: {port}")
    return port
`,
            pass: false,
        },
        {
            name: "BadValue is not a ConfigError",
            code: py`class ConfigError(Exception):
    pass


class MissingKey(ConfigError):
    pass


class BadValue(Exception):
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
            pass: false,
        },
        {
            name: "off by one: port 1 is rejected",
            code: py`class ConfigError(Exception):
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
    if not 1 < port <= 65535:
        raise BadValue(f"port out of range: {port}")
    return port
`,
            pass: false,
        },
        {
            name: "TypeError from None is not caught",
            code: py`class ConfigError(Exception):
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
    except ValueError as error:
        raise BadValue(f"bad port: {raw!r}") from error
    if not 1 <= port <= 65535:
        raise BadValue(f"port out of range: {port}")
    return port
`,
            pass: false,
        },
    ],
    "capstone-lru-cache-class": [
        { name: "put also returns the cache", code: "from collections import OrderedDict\n\nclass LRUCache:\n    def __init__(self, capacity):\n        if capacity < 1:\n            raise ValueError(\"capacity\")\n        self.capacity = capacity\n        self._data = OrderedDict()\n\n    def put(self, key, value):\n        self._data[key] = value\n        self._data.move_to_end(key)\n        if len(self._data) > self.capacity:\n            self._data.popitem(last=False)\n        return self\n\n    def get(self, key, default=None):\n        if key not in self._data:\n            return default\n        self._data.move_to_end(key)\n        return self._data[key]\n\n    def keys(self):\n        return list(self._data)\n\n    def __len__(self):\n        return len(self._data)\n\n    def __contains__(self, key):\n        return key in self._data\n", pass: true },
        {
            name: "plain dict (insertion ordered) with pop and re-insert",
            code: py`class LRUCache:
    def __init__(self, capacity):
        if capacity < 1:
            raise ValueError("capacity must be positive")
        self.capacity = capacity
        self.items = {}

    def put(self, key, value):
        self.items.pop(key, None)
        self.items[key] = value
        if len(self.items) > self.capacity:
            del self.items[next(iter(self.items))]

    def get(self, key, default=None):
        if key not in self.items:
            return default
        value = self.items.pop(key)
        self.items[key] = value
        return value

    def keys(self):
        return list(self.items)

    def __len__(self):
        return len(self.items)

    def __contains__(self, key):
        return key in self.items
`,
            pass: true,
        },
        {
            name: "get does not refresh: FIFO instead of LRU",
            code: py`from collections import OrderedDict


class LRUCache:
    def __init__(self, capacity):
        if capacity < 1:
            raise ValueError("capacity")
        self.capacity = capacity
        self._data = OrderedDict()

    def put(self, key, value):
        self._data[key] = value
        if len(self._data) > self.capacity:
            self._data.popitem(last=False)

    def get(self, key, default=None):
        return self._data.get(key, default)

    def keys(self):
        return list(self._data)

    def __len__(self):
        return len(self._data)

    def __contains__(self, key):
        return key in self._data
`,
            pass: false,
        },
        {
            name: "updating an existing key does not refresh it",
            code: py`from collections import OrderedDict


class LRUCache:
    def __init__(self, capacity):
        if capacity < 1:
            raise ValueError("capacity")
        self.capacity = capacity
        self._data = OrderedDict()

    def put(self, key, value):
        if key in self._data:
            self._data[key] = value
            return
        self._data[key] = value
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
            pass: false,
        },
        {
            name: "contains counts as a use",
            code: py`from collections import OrderedDict


class LRUCache:
    def __init__(self, capacity):
        if capacity < 1:
            raise ValueError("capacity")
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
        if key in self._data:
            self._data.move_to_end(key)
            return True
        return False
`,
            pass: false,
        },
        {
            name: "capacity is not validated",
            code: py`from collections import OrderedDict


class LRUCache:
    def __init__(self, capacity):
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
            pass: false,
        },
    ],
};
/** Cases for the exam tasks (content/exams/pro.ts), by task id. */
export const PRO_EXAM_CASES: CaseMap = {
    "exam-logged-calls": [
        {
            name: "logs in a try/finally-free style with kwargs ignored",
            code: py`import functools


def logged(log, label):
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            value = func(*args, **kwargs)
            log.append((label, func.__name__, args, value))
            return value

        return wrapper

    return decorator
`,
            pass: true,
        },
        {
            name: "logs before the call, so a raising function is still logged",
            code: py`from functools import wraps


def logged(log, label):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            log.append((label, func.__name__, args, None))
            return func(*args, **kwargs)

        return wrapper

    return decorator
`,
            pass: false,
        },
        {
            name: "forgot wraps",
            code: py`def logged(log, label):
    def decorator(func):
        def wrapper(*args, **kwargs):
            result = func(*args, **kwargs)
            log.append((label, func.__name__, args, result))
            return result

        return wrapper

    return decorator
`,
            pass: false,
        },
    ],
    "exam-moving-average": [
        {
            name: "running sum with a plain list",
            code: py`def moving_average(values, window):
    if window < 1:
        raise ValueError("window")
    recent = []
    for value in values:
        recent.append(value)
        if len(recent) > window:
            recent.pop(0)
        if len(recent) == window:
            yield sum(recent) / window
`,
            pass: true,
        },
        {
            name: "builds a list first: fails on endless input",
            code: py`def moving_average(values, window):
    if window < 1:
        raise ValueError("window")
    values = list(values)
    for i in range(len(values) - window + 1):
        yield sum(values[i:i + window]) / window
`,
            pass: false,
        },
        {
            name: "also yields partial windows at the start",
            code: py`from collections import deque


def moving_average(values, window):
    if window < 1:
        raise ValueError("window")
    recent = deque(maxlen=window)
    for value in values:
        recent.append(value)
        yield sum(recent) / len(recent)
`,
            pass: false,
        },
        {
            name: "integer division",
            code: py`from collections import deque


def moving_average(values, window):
    if window < 1:
        raise ValueError("window")
    recent = deque(maxlen=window)
    for value in values:
        recent.append(value)
        if len(recent) == window:
            yield sum(recent) // window
`,
            pass: false,
        },
    ],
    "exam-transaction": [
        {
            name: "deep-ish copy and replace in place",
            code: py`import copy


class Transaction:
    def __init__(self, data):
        self.data = data

    def __enter__(self):
        self.snapshot = copy.deepcopy(self.data)
        return self.data

    def __exit__(self, exc_type, exc, tb):
        if exc_type:
            self.data.clear()
            self.data.update(self.snapshot)
`,
            pass: true,
        },
        {
            name: "swallows the exception",
            code: py`class Transaction:
    def __init__(self, data):
        self.data = data

    def __enter__(self):
        self.snapshot = dict(self.data)
        return self.data

    def __exit__(self, exc_type, exc, tb):
        if exc_type is not None:
            self.data.clear()
            self.data.update(self.snapshot)
        return True
`,
            pass: false,
        },
        {
            name: "restores values but not added or removed keys",
            code: py`class Transaction:
    def __init__(self, data):
        self.data = data

    def __enter__(self):
        self.snapshot = dict(self.data)
        return self.data

    def __exit__(self, exc_type, exc, tb):
        if exc_type is not None:
            for key, value in self.snapshot.items():
                self.data[key] = value
        return False
`,
            pass: false,
        },
        {
            name: "rolls back even when everything went well",
            code: py`class Transaction:
    def __init__(self, data):
        self.data = data

    def __enter__(self):
        self.snapshot = dict(self.data)
        return self.data

    def __exit__(self, exc_type, exc, tb):
        self.data.clear()
        self.data.update(self.snapshot)
        return False
`,
            pass: false,
        },
    ],
    "exam-shortest-path": [
        {
            name: "queue of whole paths",
            code: py`from collections import deque


def shortest_path(graph, start, goal):
    seen = {start}
    queue = deque([[start]])
    while queue:
        path = queue.popleft()
        node = path[-1]
        if node == goal:
            return path
        for nxt in graph.get(node, ()):
            if nxt not in seen:
                seen.add(nxt)
                queue.append(path + [nxt])
    return None
`,
            pass: true,
        },
        {
            name: "depth-first search finds a longer path",
            code: py`def shortest_path(graph, start, goal, seen=None):
    seen = seen or set()
    if start == goal:
        return [start]
    seen.add(start)
    for nxt in graph.get(start, []):
        if nxt not in seen:
            rest = shortest_path(graph, nxt, goal, seen)
            if rest:
                return [start] + rest
    return None
`,
            pass: false,
        },
        {
            name: "no visited set, a depth cap stops it but long paths are missed",
            code: py`from collections import deque


def shortest_path(graph, start, goal):
    queue = deque([[start]])
    while queue:
        path = queue.popleft()
        if path[-1] == goal:
            return path
        if len(path) > 3:
            continue
        for nxt in graph.get(path[-1], []):
            queue.append(path + [nxt])
    return None
`,
            pass: false,
        },
        {
            name: "crashes on nodes that are not keys",
            code: py`from collections import deque


def shortest_path(graph, start, goal):
    seen = {start}
    queue = deque([[start]])
    while queue:
        path = queue.popleft()
        if path[-1] == goal:
            return path
        for nxt in graph[path[-1]]:
            if nxt not in seen:
                seen.add(nxt)
                queue.append(path + [nxt])
    return None
`,
            pass: false,
        },
    ],
    "exam-task-queue": [
        { name: "add also returns the queue", code: "import heapq\nfrom itertools import count\n\nclass TaskQueue:\n    def __init__(self):\n        self._heap = []\n        self._order = count()\n\n    def add(self, priority, name):\n        heapq.heappush(self._heap, (priority, next(self._order), name))\n        return self\n\n    def pop(self):\n        if not self._heap:\n            raise IndexError(\"queue is empty\")\n        return heapq.heappop(self._heap)[2]\n\n    def __len__(self):\n        return len(self._heap)\n\n    def drain(self):\n        while self._heap:\n            yield self.pop()\n", pass: true },
        {
            name: "counter attribute as tie-breaker and negative index",
            code: py`import heapq


class TaskQueue:
    def __init__(self):
        self._heap = []
        self._n = 0

    def add(self, priority, name):
        heapq.heappush(self._heap, (priority, self._n, name))
        self._n += 1

    def pop(self):
        if not self._heap:
            raise IndexError("empty")
        return heapq.heappop(self._heap)[-1]

    def __len__(self):
        return len(self._heap)

    def drain(self):
        while len(self):
            yield self.pop()
`,
            pass: true,
        },
        {
            name: "no tie-breaker: equal priorities compare the names",
            code: py`import heapq


class TaskQueue:
    def __init__(self):
        self._heap = []

    def add(self, priority, name):
        heapq.heappush(self._heap, (priority, name))

    def pop(self):
        if not self._heap:
            raise IndexError("empty")
        return heapq.heappop(self._heap)[1]

    def __len__(self):
        return len(self._heap)

    def drain(self):
        while self._heap:
            yield self.pop()
`,
            pass: false,
        },
        {
            name: "drain returns a list instead of being a generator",
            code: py`import heapq
from itertools import count


class TaskQueue:
    def __init__(self):
        self._heap = []
        self._c = count()

    def add(self, priority, name):
        heapq.heappush(self._heap, (priority, next(self._c), name))

    def pop(self):
        if not self._heap:
            raise IndexError("empty")
        return heapq.heappop(self._heap)[2]

    def __len__(self):
        return len(self._heap)

    def drain(self):
        return [self.pop() for _ in range(len(self._heap))]
`,
            pass: false,
        },
        {
            name: "relies on heappop raising IndexError itself",
            code: py`import heapq
from itertools import count


class TaskQueue:
    def __init__(self):
        self._heap = []
        self._c = count()

    def add(self, priority, name):
        heapq.heappush(self._heap, (priority, next(self._c), name))

    def pop(self):
        return heapq.heappop(self._heap)[2]

    def __len__(self):
        return len(self._heap)

    def drain(self):
        while self._heap:
            yield self.pop()
`,
            pass: true,
        },
    ],
    "exam-evaluate-expression": [
        {
            name: "list patterns and guard-free arity",
            code: py`def evaluate(expr):
    match expr:
        case int() | float():
            return expr
        case ["add", a, b]:
            return evaluate(a) + evaluate(b)
        case ["sub", a, b]:
            return evaluate(a) - evaluate(b)
        case ["mul", a, b]:
            return evaluate(a) * evaluate(b)
        case ["neg", a]:
            return -evaluate(a)
        case ["sum", *rest]:
            return sum(map(evaluate, rest))
        case other:
            raise ValueError(f"unknown expression: {other!r}")
`,
            pass: true,
        },
        {
            name: "if chain instead of match",
            code: py`def evaluate(expr):
    if isinstance(expr, (int, float)):
        return expr
    if isinstance(expr, tuple) and expr:
        op, *args = expr
        if op == "add" and len(args) == 2:
            return evaluate(args[0]) + evaluate(args[1])
        if op == "sub" and len(args) == 2:
            return evaluate(args[0]) - evaluate(args[1])
        if op == "mul" and len(args) == 2:
            return evaluate(args[0]) * evaluate(args[1])
        if op == "neg" and len(args) == 1:
            return -evaluate(args[0])
        if op == "sum":
            return sum(evaluate(a) for a in args)
    raise ValueError(f"unknown expression: {expr!r}")
`,
            pass: false,
        },
        {
            name: "operands are not evaluated recursively",
            code: py`def evaluate(expr):
    match expr:
        case int() | float():
            return expr
        case ("add", a, b):
            return a + b
        case ("sub", a, b):
            return a - b
        case ("mul", a, b):
            return a * b
        case ("neg", a):
            return -a
        case ("sum", *items):
            return sum(items)
        case _:
            raise ValueError(f"unknown expression: {expr!r}")
`,
            pass: false,
        },
        {
            name: "wrong error message",
            code: py`def evaluate(expr):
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
            raise ValueError("unknown expression")
`,
            pass: false,
        },
    ],
};
