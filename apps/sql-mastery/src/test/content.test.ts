// @vitest-environment node
import { loadCatalogs } from "@mastery/i18n/testing";
import { localize } from "@mastery/i18n/text";
import { DEFAULT_DETERMINISM, gradeAttempt } from "@mastery/sql-engine";
import { createNodeSandboxFactory } from "@mastery/sql-engine/node";
import { beforeAll, describe, expect, it } from "vitest";

import {
    ALL_LEVELS,
    COURSES,
    courseLevels,
    findCourse,
    findLevel,
    levelHiddenSeed,
    levelSeed,
    visibleSeed,
} from "~/content";
import { LANGUAGES } from "~/lib/languages";
import { catalogs } from "~/locales";

/**
 * The courses' own test: every level is solvable, the hidden data actually tests something, and the
 * typical wrong answers really fail. A level that breaks here would strand a learner, so this runs
 * every solution in the same SQLite build the browser uses.
 */

const factory = createNodeSandboxFactory();
const codes = LANGUAGES.map(language => language.code);

beforeAll(() => loadCatalogs(catalogs));

/** Levels whose answer cannot depend on the shop's rows. */
const SAME_ON_BOTH = new Set([
    "create-table",
    // Schema levels: the plan, the indexes and the constraints do not depend on the rows.
    "explain-plan",
    "drop-index",
    "create-index",
    "composite-index",
    "unique-index",
    "check-constraint",
    "foreign-key",
]);

/** The text values of a statement ('Munich', 'Super%'), without dates and single letters. */
const wordsInQuotes = (sql: string) =>
    [...sql.matchAll(/'([^']*)'/g)].map(match => match[1]!).filter(value => /\p{L}{2}/u.test(value));

const grade = (levelId: string, history: string[]) => {
    const entry = findLevel(levelId)!;
    return gradeAttempt({
        factory,
        datasets: {
            visible: levelSeed(entry.course, entry.level),
            hidden: levelHiddenSeed(entry.course, entry.level),
        },
        task: entry.level.task,
        history,
    });
};

describe("course structure", () => {
    it("has unique level ids that are safe in a URL", () => {
        const ids = ALL_LEVELS.map(entry => entry.level.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    });

    it("has unique course and stage ids, and each course requires an earlier one", () => {
        const courseIds = COURSES.map(course => course.id);
        expect(new Set(courseIds).size).toBe(courseIds.length);
        const stageIds = COURSES.flatMap(course => course.stages.map(stage => stage.id));
        expect(new Set(stageIds).size).toBe(stageIds.length);
        COURSES.forEach((course, index) => {
            expect(course.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
            if (index === 0) expect(course.requires).toBeUndefined();
            else expect(courseIds.slice(0, index)).toContain(course.requires);
            expect(courseLevels(course).length, course.id).toBeGreaterThan(0);
        });
    });

    it("carries the app in every course id it adds after the beginner course", () => {
        // The tier names alone are Git Mastery's ids on the account server.
        for (const course of COURSES.slice(1)) expect(course.id).toMatch(/^sql-/);
    });

    it("numbers levels and links neighbours within each course only", () => {
        for (const course of COURSES) {
            const levels = courseLevels(course);
            levels.forEach((entry, index) => {
                expect(entry.course).toBe(course);
                expect(entry.number).toBe(index + 1);
                expect(entry.previous?.id).toBe(levels[index - 1]?.level.id);
                expect(entry.next?.id).toBe(levels[index + 1]?.level.id);
            });
        }
        expect(courseLevels(COURSES[0]!).at(-1)!.nextCourse).toBe(findCourse("sql-advanced"));
        expect(courseLevels(COURSES.at(-1)!).at(-1)!.nextCourse).toBeUndefined();
    });

    it("writes every text in every language", () => {
        for (const course of COURSES) {
            for (const stage of course.stages) {
                for (const text of [stage.title, stage.summary]) {
                    for (const code of codes) expect(localize(text, code).trim(), `${stage.id} ${code}`).not.toBe("");
                }
                for (const level of stage.levels) {
                    const texts = [level.title, level.goal, level.lesson, ...level.objectives, ...level.hints];
                    if (level.story) texts.push(level.story);
                    for (const text of texts) {
                        for (const code of codes)
                            expect(localize(text, code).trim(), `${level.id} ${code}`).not.toBe("");
                    }
                    expect(level.objectives.length, level.id).toBeGreaterThan(0);
                    expect(level.hints.length, level.id).toBeGreaterThanOrEqual(2);
                }
            }
        }
    });

    it("keeps backticks balanced, so code chips never swallow a sentence", () => {
        for (const { level } of ALL_LEVELS) {
            const texts = [level.title, level.goal, level.lesson, ...level.objectives, ...level.hints];
            for (const text of texts) {
                for (const code of codes) {
                    const value = localize(text, code);
                    expect((value.match(/`/g) ?? []).length % 2, `${level.id}: ${value}`).toBe(0);
                }
            }
        }
    });

    it("names the values an answer needs as they stand in the data, in every language", () => {
        // `Munich` stays `Munich`: a translated city would send the learner looking for a row that is not there.
        for (const { level } of ALL_LEVELS) {
            const texts = [level.goal, ...level.objectives, ...level.hints];
            const values = wordsInQuotes(level.task.solution);
            for (const code of codes) {
                const shown = texts.map(text => localize(text, code)).join("\n");
                for (const value of values) expect(shown, `${level.id} ${code}`).toContain(value);
            }
        }
    });

    it("shows lesson examples that find rows in the shop the learner sees", async () => {
        // A beginner tries the example right away; "No rows" would read as "this does not work".
        for (const { course, level } of ALL_LEVELS) {
            const lessons = codes.map(code => localize(level.lesson, code));
            const examples = new Set(
                lessons.flatMap(text => [...text.matchAll(/`((?:SELECT|WITH) [^`]+;)`/g)].map(match => match[1]!)),
            );
            for (const sql of examples) {
                const sandbox = await factory(levelSeed(course, level));
                const outcome = await sandbox.exec(sql);
                await sandbox.close();
                expect(outcome.ok, `${level.id}: ${sql}`).toBe(true);
                const rows = outcome.ok ? (outcome.results[0]?.rows.length ?? 0) : 0;
                expect(rows, `${level.id}: ${sql}`).toBeGreaterThan(0);
            }
        }
    });

    it("pins the clock that the date levels talk about", async () => {
        // The date level says "today is 2 March 2026"; both the browser and the tests use this clock.
        expect(new Date(DEFAULT_DETERMINISM.nowMs).toISOString().slice(0, 10)).toBe("2026-03-02");
        const { goal } = findLevel("date-functions")!.level;
        expect(goal.en).toContain("today is 2 March 2026");
        expect(goal.de).toContain("heute der 2. März 2026");
        const sandbox = await factory(visibleSeed(findCourse("sql-advanced")!));
        const outcome = await sandbox.exec("SELECT date('now'), date('now', '-30 days');");
        await sandbox.close();
        expect(outcome.ok && outcome.results[0]!.display[0]).toEqual(["2026-03-02", "2026-01-31"]);
    });

    it("gives state tasks a check query", () => {
        for (const { level } of ALL_LEVELS) {
            if (level.task.kind === "state") expect(level.task.checkQuery, level.id).toBeTruthy();
        }
    });
});

describe.each(ALL_LEVELS.map(entry => [entry.level.id, entry] as const))("level %s", (id, entry) => {
    it("passes its own solution on both datasets", async () => {
        const result = await grade(id, [entry.level.task.solution]);
        expect(result.missingKeywords).toEqual([]);
        expect(result.visible.comparison).toEqual({ equal: true });
        expect(result.hidden?.comparison).toEqual({ equal: true });
        expect(result.passed).toBe(true);
    });

    it("expects a different answer on the hidden data", async ({ skip }) => {
        // A new table the learner builds from scratch looks the same whatever rows the shop holds.
        if (SAME_ON_BOTH.has(id)) skip();
        const result = await grade(id, [entry.level.task.solution]);
        const visible = result.visible.expected!;
        const hidden = result.hidden!.expected!;
        expect(JSON.stringify(hidden.rows)).not.toBe(JSON.stringify(visible.rows));
    });

    it("passes the hint's own code where the last hint is a full answer", async () => {
        const last = entry.level.hints[entry.level.hints.length - 1]!;
        for (const text of new Set(codes.map(language => localize(last, language)))) {
            const code = /^`([^`]+)`$/.exec(text.trim())?.[1];
            if (!code) continue;
            // A state task's last hint can be the second of two statements; replay the first hint's
            // code ahead of it when the hint alone does not reach the goal.
            const result = await grade(id, [code]);
            if (!result.passed && entry.level.task.kind === "state") {
                const first = /`(CREATE TABLE[^`]+)`/.exec(entry.level.hints[0]!.en)?.[1];
                expect(first, `${id}: last hint does not pass on its own`).toBeTruthy();
                expect((await grade(id, [first!, code])).passed).toBe(true);
            } else {
                expect(result.passed, `${id}: ${code}`).toBe(true);
            }
        }
    });
});

/** Answers a learner could plausibly write. Each must pass or fail as listed. */
const CASES: Record<string, { pass?: string[]; fail?: string[] }> = {
    "select-all": {
        pass: [
            "select * from products",
            "SELECT id, name, category, price, stock, released FROM products;",
            // "Every column" names no order.
            "SELECT name, price, id, category, stock, released FROM products;",
        ],
        fail: [
            "SELECT name FROM products;",
            "SELECT * FROM customers;",
            "SELECT * FROM products LIMIT 5;",
            "SELECT name, price, id, category, stock, stock FROM products;",
        ],
    },
    "pick-columns": {
        pass: ["SELECT p.name, p.price AS cost FROM products p;"],
        fail: ["SELECT price, name FROM products;", "SELECT * FROM products;"],
    },
    calculate: {
        pass: [
            "SELECT name, stock * price AS STOCK_VALUE FROM products;",
            "SELECT name, price*stock stock_value FROM products;",
        ],
        fail: ["SELECT name, price * stock FROM products;", "SELECT name, price + stock AS stock_value FROM products;"],
    },
    distinct: {
        pass: ["SELECT DISTINCT category FROM products ORDER BY category;"],
        fail: [
            "SELECT category FROM products;",
            "SELECT category FROM products GROUP BY category;",
            "SELECT DISTINCT category FROM products WHERE category IN ('Game', 'Console', 'Accessory');",
            "SELECT COUNT(DISTINCT category) FROM products;",
        ],
    },
    where: {
        pass: ["SELECT name, price FROM products WHERE 'Console' = category;"],
        fail: [
            "SELECT name, price FROM products WHERE category = 'console';",
            "SELECT name, price FROM products WHERE id IN (2, 5, 9);",
        ],
    },
    compare: {
        pass: ["SELECT name, price FROM products WHERE price < 20.0 ORDER BY price;"],
        fail: [
            "SELECT name, price FROM products WHERE price <= 20;",
            "SELECT name, price FROM products WHERE price > 20;",
        ],
    },
    "and-or": {
        pass: ["SELECT name, price FROM products WHERE price < 30 AND category = 'Game';"],
        fail: [
            "SELECT name, price FROM products WHERE category = 'Game' AND price <= 30;",
            "SELECT name, price FROM products WHERE category = 'Game' OR price < 30;",
            "SELECT name, price FROM products WHERE category = 'Game';",
        ],
    },
    in: {
        pass: ["SELECT name, city FROM customers WHERE city IN ('Munich', 'Hamburg', 'Berlin') ORDER BY name;"],
        fail: [
            "SELECT name, city FROM customers WHERE city IN ('Berlin', 'Hamburg', 'München');",
            "SELECT name, city FROM customers WHERE city IN ('Berlin', 'Hamburg');",
        ],
    },
    like: {
        pass: ["SELECT name FROM products WHERE name LIKE 'super%';"],
        fail: [
            "SELECT name FROM products WHERE name LIKE '%Super';",
            "SELECT name FROM products WHERE name LIKE '%Super%';",
            "SELECT name FROM products WHERE name LIKE 'Super';",
            "SELECT name FROM products WHERE name LIKE 'Super C%';",
        ],
    },
    null: {
        pass: ["SELECT name FROM customers WHERE email IS NULL ORDER BY name;"],
        fail: [
            "SELECT name FROM customers WHERE email = NULL;",
            "SELECT name FROM customers WHERE email IS NOT NULL;",
            "SELECT name FROM customers WHERE city IS NULL;",
            "SELECT name FROM customers WHERE email = '';",
        ],
    },
    "order-by": {
        pass: ["SELECT name, price FROM products ORDER BY price ASC;"],
        fail: [
            "SELECT name, price FROM products ORDER BY price DESC;",
            "SELECT name, price FROM products ORDER BY name;",
        ],
    },
    "multi-sort": {
        pass: ["SELECT name, category, price FROM products ORDER BY category ASC, price DESC;"],
        fail: [
            "SELECT name, category, price FROM products ORDER BY category, price;",
            "SELECT name, category, price FROM products ORDER BY category DESC, price DESC;",
            "SELECT name, category, price FROM products ORDER BY price DESC;",
        ],
    },
    limit: {
        pass: ["SELECT name, price FROM products ORDER BY price DESC LIMIT 3 OFFSET 0;"],
        fail: [
            "SELECT name, price FROM products ORDER BY price LIMIT 3;",
            "SELECT name, price FROM products ORDER BY price DESC LIMIT 4;",
            "SELECT name, price FROM products ORDER BY id LIMIT 3;",
        ],
    },
    offset: {
        pass: ["SELECT name FROM customers ORDER BY name LIMIT 5, 5;"],
        fail: [
            "SELECT name FROM customers ORDER BY name LIMIT 5;",
            "SELECT name FROM customers ORDER BY id LIMIT 5 OFFSET 5;",
            "SELECT name FROM customers ORDER BY name LIMIT 5 OFFSET 10;",
            "SELECT name FROM customers ORDER BY name LIMIT 5 OFFSET 4;",
        ],
    },
    insert: {
        pass: [
            "INSERT INTO products (name, category, price, stock, released) VALUES ('Pixel Racer', 'Game', 24.99, 10, 2026);",
            "INSERT INTO products VALUES (100, 'Pixel Racer', 'Game', 24.99, 10, 2026);",
        ],
        fail: [
            "INSERT INTO products (name, category, price, stock, released) VALUES ('Pixel Racer', 'Game', 24.99, 10, 2025);",
            "INSERT INTO products (name, category, price, stock) VALUES ('Pixel Racer', 'Game', 24.99, 10);",
        ],
    },
    update: {
        pass: [
            "UPDATE products SET stock = stock + 5 WHERE stock = 0;",
            "UPDATE products SET stock = 5 WHERE stock < 1;",
        ],
        fail: [
            "UPDATE products SET stock = 5;",
            "UPDATE products SET stock = 5 WHERE id IN (3, 5, 8);",
            "UPDATE products SET stock = stock + 5;",
        ],
    },
    delete: {
        pass: ["DELETE FROM orders WHERE status IN ('cancelled');"],
        fail: [
            "DELETE FROM orders;",
            "DELETE FROM orders WHERE id IN (3, 8, 12);",
            "DELETE FROM orders WHERE status <> 'shipped';",
        ],
    },
    concat: {
        pass: [
            "SELECT p.name || ' (' || p.category || ')' label FROM products p;",
            "SELECT concat(name, ' (', category, ')') AS label FROM products;",
        ],
        fail: [
            "SELECT name || '(' || category || ')' AS label FROM products;",
            "SELECT name, category FROM products;",
            "SELECT name || ' (' || category || ')' FROM products;",
        ],
    },
    between: {
        pass: ["SELECT name, released FROM products WHERE released BETWEEN 1990 AND 1999 ORDER BY released;"],
        fail: [
            "SELECT name, released FROM products WHERE released BETWEEN 1991 AND 1998;",
            "SELECT name, released FROM products WHERE released > 1990 AND released < 1999;",
            "SELECT name, released FROM products WHERE released BETWEEN 1990 AND 2000;",
            // Right rows, but the level is about BETWEEN.
            "SELECT name, released FROM products WHERE released >= 1990 AND released <= 1999;",
        ],
    },
    "not-like": {
        pass: ["SELECT name FROM products WHERE NOT name LIKE '%Super%';"],
        fail: [
            "SELECT name FROM products WHERE name NOT LIKE 'Super%';",
            "SELECT name FROM products WHERE name LIKE '%Super%';",
            "SELECT name FROM products WHERE name <> 'Super';",
        ],
    },
    "create-table": {
        pass: [
            "CREATE TABLE reviews (id INTEGER PRIMARY KEY, product_id INTEGER, rating INTEGER, comment TEXT); INSERT INTO reviews (product_id, rating, comment) VALUES (1, 4, 'A classic.'); INSERT INTO reviews (product_id, rating, comment) VALUES (4, 5, 'Great fun!');",
        ],
        fail: [
            "CREATE TABLE reviews (product_id INTEGER, rating INTEGER, comment TEXT);",
            "CREATE TABLE reviews (product_id INTEGER, rating INTEGER, comment TEXT); INSERT INTO reviews VALUES (4, 5, 'Great fun!');",
            "CREATE TABLE review (product_id INTEGER, rating INTEGER, comment TEXT); INSERT INTO review VALUES (4, 5, 'Great fun!'), (1, 4, 'A classic.');",
        ],
    },

    "alter-table": {
        pass: [
            "ALTER TABLE customers ADD vip INTEGER NOT NULL DEFAULT 0; UPDATE customers SET vip = 1 WHERE joined < '2023';",
            "ALTER TABLE customers ADD COLUMN vip INTEGER DEFAULT 0; UPDATE customers SET vip = 1 WHERE joined <= '2022-12-31';",
        ],
        fail: [
            "ALTER TABLE customers ADD COLUMN vip INTEGER; UPDATE customers SET vip = 1 WHERE joined < '2023-01-01';",
            "ALTER TABLE customers ADD COLUMN vip INTEGER DEFAULT 0; UPDATE customers SET vip = 1;",
            "ALTER TABLE customers ADD COLUMN vip INTEGER DEFAULT 0; UPDATE customers SET vip = 1 WHERE id IN (4, 7, 9, 12);",
            "ALTER TABLE customers ADD COLUMN vip INTEGER DEFAULT 0;",
        ],
    },

    // ── Advanced course ──────────────────────────────────────────────────────
    "count-rows": {
        pass: [
            "select count(*) as in_stock from products where stock > 0",
            "SELECT COUNT(id) FROM products WHERE stock <> 0;",
        ],
        fail: [
            "SELECT COUNT(*) FROM products;",
            "SELECT COUNT(*) FROM products WHERE stock >= 0;",
            "SELECT SUM(stock) FROM products;",
            "SELECT * FROM products WHERE stock > 0;",
            "SELECT 13;",
            "SELECT COUNT(*) FROM products WHERE id NOT IN (3, 5, 8);",
        ],
    },
    "count-null": {
        pass: [
            "SELECT COUNT(id) AS total, COUNT(email) AS with_email FROM customers;",
            "SELECT COUNT(*), SUM(email IS NOT NULL) FROM customers;",
        ],
        fail: [
            "SELECT COUNT(*), COUNT(*) FROM customers;",
            "SELECT COUNT(email), COUNT(*) FROM customers;",
            "SELECT COUNT(*) FROM customers WHERE email IS NOT NULL;",
            "SELECT COUNT(*), COUNT(city) FROM customers;",
            "SELECT 14, 11;",
        ],
    },
    "sum-avg": {
        pass: ["SELECT SUM(stock) AS units, ROUND(AVG(price), 2) AS average FROM products;"],
        fail: [
            "SELECT SUM(stock), AVG(price) FROM products;",
            "SELECT SUM(price), ROUND(AVG(price), 2) FROM products;",
            "SELECT COUNT(stock), ROUND(AVG(price), 2) FROM products;",
            "SELECT SUM(stock), ROUND(AVG(price), 1) FROM products;",
            "SELECT ROUND(AVG(price), 2), SUM(stock) FROM products;",
        ],
    },
    "min-max": {
        pass: ["SELECT MIN(price) AS cheapest, MAX(price) AS dearest FROM products WHERE category IN ('Game');"],
        fail: [
            "SELECT MIN(price), MAX(price) FROM products;",
            "SELECT MAX(price), MIN(price) FROM products WHERE category = 'Game';",
            "SELECT MIN(price), MAX(price) FROM products WHERE category = 'game';",
            "SELECT price FROM products WHERE category = 'Game' ORDER BY price LIMIT 1;",
        ],
    },
    "group-by": {
        pass: ["SELECT category, COUNT(id) AS products FROM products GROUP BY category ORDER BY category;"],
        fail: [
            "SELECT category, COUNT(*) FROM products;",
            "SELECT DISTINCT category FROM products;",
            "SELECT category, SUM(stock) FROM products GROUP BY category;",
            "SELECT category, COUNT(*) FROM products WHERE category IN ('Game', 'Console', 'Accessory') GROUP BY category;",
        ],
    },
    "group-sum": {
        pass: ["SELECT product_id, SUM(quantity) AS units FROM order_items GROUP BY product_id ORDER BY units DESC;"],
        fail: [
            "SELECT product_id, COUNT(*) FROM order_items GROUP BY product_id;",
            "SELECT product_id, quantity FROM order_items;",
            "SELECT SUM(quantity) FROM order_items;",
            "SELECT order_id, SUM(quantity) FROM order_items GROUP BY order_id;",
        ],
    },
    having: {
        pass: [
            "SELECT customer_id, COUNT(id) AS n FROM orders GROUP BY customer_id HAVING n >= 3;",
            "SELECT customer_id, COUNT(*) FROM orders GROUP BY customer_id HAVING COUNT(*) > 2 ORDER BY customer_id;",
        ],
        fail: [
            "SELECT customer_id, COUNT(*) FROM orders GROUP BY customer_id HAVING COUNT(*) > 3;",
            "SELECT customer_id, COUNT(*) FROM orders GROUP BY customer_id;",
            "SELECT customer_id, COUNT(*) FROM orders WHERE COUNT(*) >= 3 GROUP BY customer_id;",
            "SELECT customer_id, COUNT(*) FROM orders GROUP BY customer_id HAVING customer_id IN (1, 3, 6, 10, 11, 12);",
        ],
    },
    "group-month": {
        pass: ["SELECT substr(ordered_at, 1, 7) AS m, COUNT(*) FROM orders GROUP BY m ORDER BY m ASC;"],
        fail: [
            "SELECT strftime('%Y-%m', ordered_at) AS month, COUNT(*) FROM orders GROUP BY month;",
            "SELECT strftime('%Y-%m', ordered_at) AS month, COUNT(*) FROM orders GROUP BY month ORDER BY month DESC;",
            "SELECT ordered_at, COUNT(*) FROM orders GROUP BY ordered_at ORDER BY ordered_at;",
            "SELECT strftime('%m', ordered_at) AS month, COUNT(*) FROM orders GROUP BY month ORDER BY month;",
            "SELECT strftime('%Y-%m', ordered_at) AS month, COUNT(*) FROM orders GROUP BY month ORDER BY COUNT(*);",
        ],
    },
    "inner-join": {
        pass: [
            "SELECT orders.id, customers.name FROM customers INNER JOIN orders ON orders.customer_id = customers.id;",
        ],
        fail: [
            "SELECT o.id, c.name FROM orders o JOIN customers c ON c.id = o.id;",
            "SELECT id, customer_id FROM orders;",
            "SELECT c.id, c.name FROM orders o JOIN customers c ON c.id = o.customer_id;",
            "SELECT o.id, c.name FROM orders o JOIN customers c;",
        ],
    },
    "join-three": {
        pass: [
            "SELECT oi.order_id, p.name, oi.quantity FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id IN (SELECT id FROM orders WHERE status = 'pending');",
        ],
        fail: [
            "SELECT o.id, p.name, oi.quantity FROM orders o JOIN order_items oi ON oi.order_id = o.id JOIN products p ON p.id = oi.product_id;",
            "SELECT o.id, p.name, oi.quantity FROM orders o JOIN order_items oi ON oi.order_id = o.id JOIN products p ON p.id = oi.product_id WHERE o.status <> 'shipped';",
            "SELECT o.id, p.name, oi.quantity FROM orders o JOIN order_items oi ON oi.order_id = o.id JOIN products p ON p.id = oi.order_id WHERE o.status = 'pending';",
            "SELECT o.id, p.name, oi.quantity FROM orders o JOIN order_items oi ON oi.order_id = o.id JOIN products p ON p.id = oi.product_id WHERE o.id IN (27, 29, 30);",
        ],
    },
    "left-join": {
        pass: [
            "SELECT c.name FROM customers c LEFT OUTER JOIN orders o ON c.id = o.customer_id WHERE o.customer_id IS NULL;",
        ],
        fail: [
            "SELECT c.name FROM customers c JOIN orders o ON o.customer_id = c.id WHERE o.id IS NULL;",
            "SELECT c.name FROM customers c LEFT JOIN orders o ON o.customer_id = c.id;",
            "SELECT c.name FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.id IS NOT NULL;",
            "SELECT name FROM customers WHERE id NOT IN (SELECT customer_id FROM orders);",
            "SELECT c.name FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE c.id IN (13, 14) AND o.id IS NULL;",
        ],
    },
    "left-join-count": {
        pass: [
            "SELECT c.name, COUNT(o.customer_id) AS orders FROM customers c LEFT JOIN orders o ON c.id = o.customer_id GROUP BY c.id, c.name;",
        ],
        fail: [
            "SELECT c.name, COUNT(*) FROM customers c LEFT JOIN orders o ON o.customer_id = c.id GROUP BY c.id;",
            "SELECT c.name, COUNT(o.id) FROM customers c JOIN orders o ON o.customer_id = c.id GROUP BY c.id;",
            "SELECT c.name, COUNT(o.id) FROM customers c LEFT JOIN orders o ON o.customer_id = c.id GROUP BY c.name;",
            "SELECT c.name, COUNT(o.id) FROM customers c LEFT JOIN orders o ON o.customer_id = c.id;",
            // Right numbers, but not the LEFT JOIN the level teaches.
            "SELECT c.name, (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) FROM customers c GROUP BY c.id;",
        ],
    },
    "join-revenue": {
        pass: [
            "SELECT p.category, ROUND(SUM(oi.unit_price * oi.quantity), 2) AS revenue FROM orders o JOIN order_items oi ON oi.order_id = o.id JOIN products p ON p.id = oi.product_id WHERE o.status = 'shipped' GROUP BY p.category ORDER BY revenue DESC;",
        ],
        fail: [
            "SELECT p.category, SUM(oi.quantity * p.price) FROM order_items oi JOIN orders o ON o.id = oi.order_id JOIN products p ON p.id = oi.product_id WHERE o.status = 'shipped' GROUP BY p.category;",
            "SELECT p.category, SUM(oi.quantity * oi.unit_price) FROM order_items oi JOIN products p ON p.id = oi.product_id GROUP BY p.category;",
            "SELECT p.category, SUM(oi.quantity * oi.unit_price) FROM order_items oi JOIN orders o ON o.id = oi.order_id JOIN products p ON p.id = oi.product_id WHERE o.status <> 'cancelled' GROUP BY p.category;",
            "SELECT p.category, SUM(oi.unit_price) FROM order_items oi JOIN orders o ON o.id = oi.order_id JOIN products p ON p.id = oi.product_id WHERE o.status = 'shipped' GROUP BY p.category;",
        ],
    },
    "self-join": {
        pass: ["SELECT e.name employee, m.name manager FROM staff m INNER JOIN staff e ON e.manager_id = m.id;"],
        fail: [
            "SELECT e.name, m.name FROM staff e JOIN staff m ON m.id = e.manager_id;",
            "SELECT e.name AS employee, m.name AS manager FROM staff e JOIN staff m ON e.id = m.manager_id;",
            "SELECT e.name AS employee, m.name AS manager FROM staff e LEFT JOIN staff m ON m.id = e.manager_id;",
            "SELECT name AS employee, manager_id AS manager FROM staff WHERE manager_id IS NOT NULL;",
        ],
    },
    case: {
        pass: [
            "SELECT name, CASE WHEN price >= 50 THEN 'premium' WHEN price >= 20 THEN 'standard' ELSE 'budget' END AS band FROM products;",
        ],
        fail: [
            "SELECT name, CASE WHEN price <= 20 THEN 'budget' WHEN price < 50 THEN 'standard' ELSE 'premium' END AS band FROM products;",
            "SELECT name, CASE WHEN price < 20 THEN 'budget' WHEN price <= 50 THEN 'standard' ELSE 'premium' END AS band FROM products;",
            "SELECT name, CASE WHEN price < 20 THEN 'budget' WHEN price < 50 THEN 'standard' ELSE 'premium' END FROM products;",
            "SELECT name, CASE WHEN price < 20 THEN 'Budget' WHEN price < 50 THEN 'Standard' ELSE 'Premium' END AS band FROM products;",
        ],
    },
    coalesce: {
        pass: ["SELECT name, COALESCE(city, 'unknown') AS city FROM customers ORDER BY name;"],
        fail: [
            "SELECT name, city FROM customers;",
            "SELECT name, COALESCE(city, 'unknown') FROM customers WHERE city IS NOT NULL;",
            "SELECT name, COALESCE(city, 'Unknown') FROM customers;",
            "SELECT name, COALESCE(city, '') FROM customers;",
            "SELECT name, IFNULL(city, 'unknown') FROM customers;",
        ],
    },
    "string-functions": {
        pass: [
            "SELECT name, substr(email, instr(email, '@') + 1) AS domain FROM customers WHERE email LIKE '%@%';",
            "SELECT name, REPLACE(email, SUBSTR(email, 1, INSTR(email, '@')), '') FROM customers WHERE email IS NOT NULL;",
        ],
        fail: [
            "SELECT name, SUBSTR(email, INSTR(email, '@')) FROM customers WHERE email IS NOT NULL;",
            "SELECT name, SUBSTR(email, INSTR(email, '@') + 1) FROM customers;",
            "SELECT name, email FROM customers WHERE email IS NOT NULL;",
            "SELECT name, SUBSTR(email, 1, INSTR(email, '@') - 1) FROM customers WHERE email IS NOT NULL;",
        ],
    },
    "date-functions": {
        pass: [
            "SELECT id, ordered_at FROM orders WHERE ordered_at BETWEEN date('now', '-30 days') AND date('now');",
            "SELECT id, ordered_at FROM orders WHERE date(ordered_at) >= DATE('now', '-30 day') ORDER BY ordered_at;",
        ],
        fail: [
            "SELECT id, ordered_at FROM orders WHERE ordered_at > date('now', '-30 days');",
            "SELECT id, ordered_at FROM orders WHERE ordered_at >= date('now', '-1 month');",
            "SELECT id, ordered_at FROM orders WHERE ordered_at >= date('now', '-31 days');",
            "SELECT id, ordered_at FROM orders WHERE ordered_at >= '2026-02-01';",
            "SELECT id, ordered_at FROM orders WHERE ordered_at >= datetime('now', '-30 days');",
        ],
    },
    "subquery-scalar": {
        pass: [
            "SELECT p.name, p.price FROM products p WHERE p.price > (SELECT AVG(price) FROM products) ORDER BY p.price DESC;",
        ],
        fail: [
            "SELECT name, price FROM products WHERE price > 45.59;",
            "SELECT name, price FROM products WHERE price > AVG(price);",
            "SELECT name, price FROM products WHERE price < (SELECT AVG(price) FROM products);",
            "SELECT name, price FROM products WHERE price > (SELECT AVG(price) FROM products WHERE category = 'Game');",
        ],
    },
    "subquery-in": {
        pass: [
            "SELECT c.name FROM customers c WHERE c.id IN (SELECT customer_id FROM orders WHERE id IN (SELECT order_id FROM order_items WHERE product_id IN (SELECT id FROM products WHERE category = 'Console')));",
        ],
        fail: [
            "SELECT c.name FROM customers c JOIN orders o ON o.customer_id = c.id JOIN order_items oi ON oi.order_id = o.id JOIN products p ON p.id = oi.product_id WHERE p.category = 'Console' AND c.id IN (SELECT customer_id FROM orders);",
            "SELECT name FROM customers WHERE id IN (SELECT customer_id FROM orders);",
            "SELECT name FROM customers WHERE id IN (1, 3, 4, 6, 11);",
            "SELECT name FROM customers WHERE id IN (SELECT product_id FROM order_items WHERE product_id IN (SELECT id FROM products WHERE category = 'Console'));",
        ],
    },
    union: {
        pass: ["SELECT name FROM staff UNION SELECT name FROM customers ORDER BY name;"],
        fail: [
            "SELECT name FROM customers UNION ALL SELECT name FROM staff;",
            "SELECT name FROM customers;",
            "SELECT c.name FROM customers c JOIN staff s ON s.name = c.name;",
            "SELECT name FROM customers UNION SELECT role FROM staff;",
            // Keeps the two hidden customers called Noah Weber apart: every name must appear once.
            "SELECT name FROM customers UNION ALL SELECT name FROM staff WHERE name NOT IN (SELECT name FROM customers);",
        ],
    },
    "count-distinct": {
        pass: ["select count(distinct customer_id) from orders where status != 'cancelled'"],
        fail: [
            "SELECT COUNT(customer_id) FROM orders WHERE status <> 'cancelled';",
            "SELECT COUNT(DISTINCT customer_id) FROM orders;",
            "SELECT COUNT(*) FROM orders WHERE status <> 'cancelled';",
        ],
    },
    "group-multi": {
        pass: ["SELECT substr(ordered_at, 1, 7) AS month, status, COUNT(id) FROM orders GROUP BY 1, 2 ORDER BY 1;"],
        fail: [
            "SELECT strftime('%Y-%m', ordered_at) AS month, status, COUNT(*) FROM orders GROUP BY month;",
            "SELECT strftime('%m', ordered_at) AS month, status, COUNT(*) FROM orders GROUP BY month, status;",
            "SELECT status, COUNT(*) FROM orders GROUP BY status;",
        ],
    },
    "case-sum": {
        pass: [
            "SELECT category, SUM(CASE stock WHEN 0 THEN 1 ELSE 0 END), COUNT(id) FROM products GROUP BY category;",
            "SELECT category, COUNT(CASE WHEN stock = 0 THEN 1 END) AS sold_out, COUNT(*) AS products FROM products GROUP BY category;",
        ],
        fail: [
            "SELECT category, COUNT(*) FROM products WHERE stock = 0 GROUP BY category;",
            "SELECT category, SUM(CASE WHEN stock = 0 THEN 0 ELSE 1 END), COUNT(*) FROM products GROUP BY category;",
            "SELECT category, COUNT(CASE WHEN stock = 0 THEN 1 ELSE 0 END), COUNT(*) FROM products GROUP BY category;",
        ],
    },
    exists: {
        pass: [
            "SELECT name FROM customers WHERE EXISTS (SELECT * FROM reviews WHERE reviews.customer_id = customers.id);",
        ],
        fail: [
            // A join repeats a customer per review, and DISTINCT merges the two hidden Noah Webers.
            "SELECT DISTINCT c.name FROM customers c JOIN reviews r ON r.customer_id = c.id WHERE EXISTS (SELECT 1);",
            "SELECT c.name FROM customers c WHERE EXISTS (SELECT 1 FROM reviews r);",
            "SELECT c.name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM reviews r WHERE r.customer_id = c.id);",
        ],
    },
    "correlated-subquery": {
        pass: [
            "SELECT p.name, p.category, p.price FROM products p WHERE p.price > (SELECT AVG(q.price) FROM products q WHERE q.category = p.category) ORDER BY p.category;",
        ],
        fail: [
            "SELECT name, category, price FROM products WHERE price > (SELECT AVG(price) FROM products);",
            "SELECT name, category, price FROM products p WHERE price < (SELECT AVG(price) FROM products WHERE category = p.category);",
        ],
    },
    "derived-table": {
        pass: [
            "SELECT ROUND(SUM(quantity * unit_price) / COUNT(DISTINCT order_id), 2) FROM order_items;",
            "SELECT ROUND(AVG(t.total), 2) FROM (SELECT SUM(quantity * unit_price) AS total FROM order_items GROUP BY order_id) AS t;",
        ],
        fail: [
            "SELECT ROUND(AVG(quantity * unit_price), 2) FROM order_items;",
            "SELECT ROUND(AVG(total), 2) FROM (SELECT order_id, SUM(unit_price) AS total FROM order_items GROUP BY order_id);",
        ],
    },
    except: {
        pass: [
            "SELECT city FROM customers WHERE city IS NOT NULL EXCEPT SELECT city FROM customers WHERE id IN (SELECT customer_id FROM orders WHERE status = 'shipped');",
        ],
        fail: [
            "SELECT DISTINCT city FROM customers WHERE city IS NOT NULL;",
            "SELECT city FROM customers WHERE city IS NOT NULL EXCEPT SELECT c.city FROM customers c JOIN orders o ON o.customer_id = c.id;",
        ],
    },
    "insert-select": {
        pass: [
            "INSERT INTO archived_orders (id, customer_id, ordered_at, status) SELECT id, customer_id, ordered_at, status FROM orders WHERE status IN ('cancelled');",
        ],
        fail: [
            "INSERT INTO archived_orders SELECT * FROM orders;",
            "INSERT INTO archived_orders VALUES (4, 6, '2025-11-20', 'cancelled'), (9, 2, '2025-12-09', 'cancelled'), (15, 11, '2026-01-09', 'cancelled'), (20, 8, '2026-01-30', 'cancelled'), (25, 7, '2026-02-16', 'cancelled');",
            "INSERT INTO archived_orders SELECT * FROM orders WHERE status = 'cancelled'; DELETE FROM orders WHERE status = 'cancelled';",
            "INSERT INTO archived_orders SELECT * FROM orders WHERE status <> 'shipped';",
        ],
    },
    "update-subquery": {
        pass: [
            "UPDATE products SET price = ROUND(price * 1.1, 2) WHERE id IN (SELECT product_id FROM reviews GROUP BY product_id HAVING AVG(rating) >= 4.5);",
            "UPDATE products SET price = price * 110 / 100 WHERE (SELECT AVG(rating) FROM reviews r WHERE r.product_id = products.id) >= 4.5;",
        ],
        fail: [
            "UPDATE products SET price = price * 1.1 WHERE id IN (SELECT product_id FROM reviews GROUP BY product_id HAVING AVG(rating) > 4.5);",
            "UPDATE products SET price = price * 1.1;",
            "UPDATE products SET price = price * 1.1 WHERE id IN (1, 2, 6, 12, 15, 16);",
            "UPDATE products SET price = price * 1.1 WHERE id IN (SELECT product_id FROM reviews WHERE rating >= 4.5);",
            "UPDATE products SET price = price + 1.1 WHERE id IN (SELECT product_id FROM reviews GROUP BY product_id HAVING AVG(rating) >= 4.5);",
        ],
    },

    "delete-subquery": {
        pass: [
            "DELETE FROM reviews WHERE EXISTS (SELECT 1 FROM products p WHERE p.id = reviews.product_id AND p.stock = 0);",
        ],
        fail: [
            "DELETE FROM reviews WHERE product_id IN (3, 5, 8);",
            "DELETE FROM reviews;",
            "DELETE FROM products WHERE stock = 0;",
            "DELETE FROM reviews WHERE product_id IN (SELECT id FROM products WHERE stock < 5);",
        ],
    },
    // ── Pro course ───────────────────────────────────────────────────────────
    "window-over": {
        pass: ["SELECT p.name, p.price, round(avg(p.price) over (), 2) AS AVG_PRICE FROM products p;"],
        fail: [
            // Right numbers, but no window: the level is about OVER.
            "SELECT name, price, (SELECT ROUND(AVG(price), 2) FROM products) AS avg_price FROM products;",
            "SELECT name, price, ROUND(AVG(price), 2) AS avg_price FROM products;",
            "SELECT name, price, AVG(price) OVER () AS avg_price FROM products;",
        ],
    },
    "partition-by": {
        pass: [
            "SELECT name, category, price, ROUND(AVG(price) OVER (PARTITION BY category ORDER BY category), 2) AS category_avg FROM products;",
        ],
        fail: [
            "SELECT name, category, price, ROUND(AVG(price) OVER (), 2) AS category_avg FROM products;",
            "SELECT name, category, price, ROUND(AVG(price), 2) AS category_avg FROM products GROUP BY category;",
        ],
    },
    "row-number": {
        pass: [
            "SELECT customer_id, id, ordered_at, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY id) AS order_no FROM orders ORDER BY customer_id;",
        ],
        fail: [
            "SELECT customer_id, id, ordered_at, ROW_NUMBER() OVER (ORDER BY ordered_at) AS order_no FROM orders;",
            "SELECT customer_id, id, ordered_at, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ordered_at DESC) AS order_no FROM orders;",
        ],
    },
    rank: {
        pass: [
            "SELECT customer_id, COUNT(id) AS orders, RANK() OVER (ORDER BY COUNT(id) DESC) AS place FROM orders GROUP BY customer_id ORDER BY place;",
        ],
        fail: [
            "SELECT customer_id, COUNT(*) AS orders, ROW_NUMBER() OVER (ORDER BY COUNT(*) DESC) AS place FROM orders GROUP BY customer_id;",
            "SELECT customer_id, COUNT(*) AS orders, DENSE_RANK() OVER (ORDER BY COUNT(*) DESC) AS place FROM orders GROUP BY customer_id;",
            "SELECT customer_id, COUNT(*) AS orders, RANK() OVER (ORDER BY COUNT(*)) AS place FROM orders GROUP BY customer_id;",
        ],
    },
    "running-total": {
        pass: [
            "SELECT o.ordered_at, SUM(i.unit_price * i.quantity) AS revenue, SUM(SUM(i.unit_price * i.quantity)) OVER (ORDER BY o.ordered_at ROWS UNBOUNDED PRECEDING) AS running_total FROM order_items i JOIN orders o ON o.id = i.order_id GROUP BY o.ordered_at ORDER BY o.ordered_at;",
        ],
        fail: [
            "SELECT o.ordered_at, SUM(i.quantity * i.unit_price) AS revenue, SUM(SUM(i.quantity * i.unit_price)) OVER () AS running_total FROM orders o JOIN order_items i ON i.order_id = o.id GROUP BY o.ordered_at;",
            "SELECT o.ordered_at, SUM(i.unit_price) AS revenue, SUM(SUM(i.unit_price)) OVER (ORDER BY o.ordered_at) AS running_total FROM orders o JOIN order_items i ON i.order_id = o.id GROUP BY o.ordered_at;",
        ],
    },
    lag: {
        pass: [
            "SELECT customer_id, id, ordered_at, julianday(ordered_at) - julianday(LAG(ordered_at, 1) OVER (PARTITION BY customer_id ORDER BY id)) AS days_since FROM orders;",
        ],
        fail: [
            "SELECT customer_id, id, ordered_at, julianday(ordered_at) - julianday(LAG(ordered_at) OVER (ORDER BY ordered_at)) AS days_since FROM orders;",
            "SELECT customer_id, id, ordered_at, julianday(LEAD(ordered_at) OVER (PARTITION BY customer_id ORDER BY ordered_at)) - julianday(ordered_at) AS days_since FROM orders;",
        ],
    },
    "top-per-group": {
        pass: [
            "SELECT category, name, price FROM (SELECT category, name, price, RANK() OVER (PARTITION BY category ORDER BY price DESC) AS r FROM products) t WHERE r = 1;",
        ],
        fail: [
            // SQLite's bare-column trick gives the same rows, but the level is about windows.
            "SELECT category, name, MAX(price) FROM products GROUP BY category;",
            "SELECT category, name, price FROM (SELECT category, name, price, ROW_NUMBER() OVER (PARTITION BY category ORDER BY price) AS rn FROM products) WHERE rn = 1;",
            "SELECT category, name, price FROM (SELECT category, name, price, ROW_NUMBER() OVER (ORDER BY price DESC) AS rn FROM products) WHERE rn = 1;",
        ],
    },
    cte: {
        pass: [
            "WITH t AS (SELECT order_id, SUM(unit_price * quantity) AS total FROM order_items GROUP BY 1) SELECT * FROM t WHERE total > 100 ORDER BY total DESC;",
        ],
        fail: [
            "WITH t AS (SELECT order_id, SUM(quantity * unit_price) AS total FROM order_items GROUP BY order_id) SELECT order_id, total FROM t WHERE total >= 100;",
            "SELECT order_id, SUM(quantity * unit_price) AS total FROM order_items GROUP BY order_id HAVING total > 100;",
            "WITH order_totals AS (SELECT order_id, SUM(quantity) AS total FROM order_items GROUP BY order_id) SELECT order_id, total FROM order_totals WHERE total > 1;",
            "WITH order_totals AS (SELECT order_id, SUM(quantity * unit_price) AS total FROM order_items GROUP BY order_id) SELECT order_id, total FROM order_totals WHERE total > 50;",
        ],
    },
    "cte-chain": {
        pass: [
            "WITH spent AS (SELECT o.customer_id, SUM(i.quantity * i.unit_price) AS total FROM orders o JOIN order_items i ON i.order_id = o.id WHERE o.status = 'shipped' GROUP BY o.customer_id) SELECT customer_id, total FROM spent WHERE total > (SELECT AVG(total) FROM spent);",
        ],
        fail: [
            "WITH spent AS (SELECT o.customer_id, SUM(i.quantity * i.unit_price) AS total FROM orders o JOIN order_items i ON i.order_id = o.id GROUP BY o.customer_id), average AS (SELECT AVG(total) AS avg_total FROM spent) SELECT customer_id, total FROM spent, average WHERE total > avg_total;",
            "WITH spent AS (SELECT o.customer_id, SUM(i.quantity * i.unit_price) AS total FROM orders o JOIN order_items i ON i.order_id = o.id WHERE o.status = 'shipped' GROUP BY o.customer_id) SELECT customer_id, total FROM spent WHERE total > (SELECT AVG(quantity * unit_price) FROM order_items);",
        ],
    },
    "recursive-days": {
        pass: [
            "WITH RECURSIVE d(day) AS (SELECT date('2026-02-01') UNION ALL SELECT date(day, '+1 day') FROM d WHERE day < '2026-02-07') SELECT d.day, COUNT(o.id) AS orders FROM d LEFT JOIN orders o ON o.ordered_at = d.day GROUP BY d.day ORDER BY d.day;",
        ],
        fail: [
            "WITH RECURSIVE d(day) AS (SELECT '2026-02-01' UNION ALL SELECT date(day, '+1 day') FROM d WHERE day < '2026-02-07') SELECT d.day, COUNT(o.id) FROM d LEFT JOIN orders o ON o.ordered_at = d.day GROUP BY d.day;",
            "SELECT ordered_at, COUNT(*) FROM orders WHERE ordered_at BETWEEN '2026-02-01' AND '2026-02-07' GROUP BY ordered_at;",
            "WITH RECURSIVE d(day) AS (SELECT '2026-02-01' UNION ALL SELECT date(day, '+1 day') FROM d WHERE day < '2026-02-07') SELECT d.day, COUNT(*) FROM d LEFT JOIN orders o ON o.ordered_at = d.day GROUP BY d.day;",
            "WITH RECURSIVE d(day) AS (SELECT '2026-02-01' UNION ALL SELECT date(day, '+1 day') FROM d WHERE day < '2026-02-07') SELECT d.day, COUNT(o.id) FROM d LEFT JOIN orders o ON o.ordered_at = d.day GROUP BY d.day ORDER BY d.day DESC;",
        ],
    },
    "recursive-tree": {
        pass: [
            "WITH RECURSIVE t AS (SELECT id, name, 0 AS depth FROM staff WHERE manager_id IS NULL UNION SELECT s.id, s.name, t.depth + 1 FROM t JOIN staff s ON s.manager_id = t.id) SELECT name, depth FROM t ORDER BY depth, name;",
        ],
        fail: [
            // Only one level deep: the hidden staff tree goes further.
            "SELECT e.name, CASE WHEN e.manager_id IS NULL THEN 0 WHEN m.manager_id IS NULL THEN 1 ELSE 2 END FROM staff e LEFT JOIN staff m ON m.id = e.manager_id;",
            "WITH RECURSIVE t AS (SELECT id, name, 1 AS depth FROM staff WHERE manager_id IS NULL UNION ALL SELECT s.id, s.name, t.depth + 1 FROM t JOIN staff s ON s.manager_id = t.id) SELECT name, depth FROM t;",
        ],
    },
    "recursive-path": {
        pass: [
            "WITH RECURSIVE c AS (SELECT id, name AS path FROM staff WHERE manager_id IS NULL UNION ALL SELECT s.id, c.path || ' > ' || s.name FROM c JOIN staff s ON s.manager_id = c.id) SELECT path FROM c ORDER BY path;",
        ],
        fail: [
            "WITH RECURSIVE c AS (SELECT id, name AS path FROM staff WHERE manager_id IS NULL UNION ALL SELECT s.id, s.name || ' > ' || c.path FROM c JOIN staff s ON s.manager_id = c.id) SELECT path FROM c;",
            "WITH RECURSIVE c AS (SELECT id, name AS path FROM staff WHERE manager_id IS NULL UNION ALL SELECT s.id, c.path || '>' || s.name FROM c JOIN staff s ON s.manager_id = c.id) SELECT path FROM c;",
        ],
    },
    "explain-plan": {
        pass: ["explain query plan select * from orders where customer_id = 3"],
        fail: ["SELECT * FROM orders WHERE customer_id = 3;", "EXPLAIN SELECT * FROM orders WHERE customer_id = 3;"],
    },
    "create-index": {
        pass: [
            "create index by_customer on orders(customer_id)",
            "CREATE INDEX IF NOT EXISTS i ON orders (customer_id);",
        ],
        fail: [
            "CREATE INDEX idx ON orders (ordered_at);",
            "CREATE INDEX idx ON order_items (order_id);",
            "CREATE INDEX idx ON orders (customer_id, ordered_at);",
            "CREATE UNIQUE INDEX idx ON orders (id);",
        ],
    },
    "composite-index": {
        pass: ["CREATE INDEX pending_by_date ON orders (status, ordered_at);"],
        fail: [
            "CREATE INDEX idx ON orders (ordered_at, status);",
            "CREATE INDEX a ON orders (status); CREATE INDEX b ON orders (ordered_at);",
            "CREATE INDEX idx ON orders (status);",
        ],
    },
    "unique-index": {
        pass: ["CREATE UNIQUE INDEX one_mail ON customers (email);"],
        fail: ["CREATE INDEX idx ON customers (email);", "CREATE UNIQUE INDEX idx ON customers (name, email);"],
    },
    transaction: {
        pass: [
            "BEGIN IMMEDIATE; INSERT INTO orders VALUES (31, 4, '2026-03-02', 'pending'); INSERT INTO order_items VALUES (31, 4, 1, 20); UPDATE products SET stock = stock - 1 WHERE id = 4; COMMIT;",
            "BEGIN TRANSACTION; INSERT INTO orders VALUES (31, 4, date('now'), 'pending'); INSERT INTO order_items VALUES (31, 4, 1, 20); UPDATE products SET stock = stock - 1 WHERE id = 4; COMMIT;",
            // Letting SQLite number the order gives 31 as well: the newest order is 30 on both datasets.
            "BEGIN; INSERT INTO orders (customer_id, ordered_at, status) VALUES (4, '2026-03-02', 'pending'); INSERT INTO order_items VALUES (last_insert_rowid(), 4, 1, 20.00); UPDATE products SET stock = stock - 1 WHERE id = 4; COMMIT;",
        ],
        fail: [
            // The keywords are there, the changes are not between them.
            "BEGIN; COMMIT; INSERT INTO orders VALUES (31, 4, '2026-03-02', 'pending'); INSERT INTO order_items VALUES (31, 4, 1, 20.00); UPDATE products SET stock = stock - 1 WHERE id = 4;",
            // Never committed: nothing is saved.
            "BEGIN; INSERT INTO orders VALUES (31, 4, '2026-03-02', 'pending'); INSERT INTO order_items VALUES (31, 4, 1, 20.00); UPDATE products SET stock = stock - 1 WHERE id = 4;",
            // Right data, but not as one transaction.
            "INSERT INTO orders VALUES (31, 4, '2026-03-02', 'pending'); INSERT INTO order_items VALUES (31, 4, 1, 20.00); UPDATE products SET stock = stock - 1 WHERE id = 4;",
            "BEGIN; INSERT INTO orders VALUES (31, 4, '2026-03-02', 'pending'); INSERT INTO order_items VALUES (31, 4, 1, 20.00); COMMIT;",
            "BEGIN; INSERT INTO orders VALUES (31, 4, '2026-03-02', 'pending'); INSERT INTO order_items VALUES (31, 4, 1, 20.00); UPDATE products SET stock = stock - 1 WHERE id = 4; ROLLBACK;",
        ],
    },
    rollback: {
        pass: ["BEGIN TRANSACTION; DELETE FROM order_items; SELECT * FROM order_items; ROLLBACK;"],
        fail: [
            "BEGIN; DELETE FROM order_items; COMMIT;",
            "SELECT COUNT(*) FROM order_items;",
            "DELETE FROM order_items; ROLLBACK;",
        ],
    },
    upsert: {
        pass: [
            "INSERT INTO products (id, name, category, price, stock) VALUES (4, 'x', 'Game', 1, 10), (40, 'Pixel Pals', 'Game', 19.99, 10) ON CONFLICT (id) DO UPDATE SET stock = products.stock + 10;",
        ],
        fail: [
            "UPDATE products SET stock = stock + 10 WHERE id = 4; INSERT INTO products (id, name, category, price, stock) VALUES (40, 'Pixel Pals', 'Game', 19.99, 10);",
            "INSERT OR REPLACE INTO products (id, name, category, price, stock) VALUES (4, 'Dungeon Dash', 'Game', 20.00, 10), (40, 'Pixel Pals', 'Game', 19.99, 10);",
            "INSERT INTO products (id, name, category, price, stock) VALUES (4, 'Dungeon Dash', 'Game', 20.00, 10), (40, 'Pixel Pals', 'Game', 19.99, 10) ON CONFLICT (id) DO UPDATE SET stock = excluded.stock;",
            "INSERT INTO products (id, name, category, price, stock) VALUES (4, 'Dungeon Dash', 'Game', 20.00, 10), (40, 'Pixel Pals', 'Game', 19.99, 10) ON CONFLICT DO NOTHING;",
        ],
    },
    returning: {
        pass: [
            "update orders set status = 'shipped' where ordered_at < '2026-02-28' and status = 'pending' returning id, customer_id",
        ],
        fail: [
            "SELECT id, customer_id FROM orders WHERE status = 'pending' AND ordered_at < '2026-02-28';",
            "UPDATE orders SET status = 'shipped' WHERE status = 'pending' RETURNING id, customer_id;",
            "UPDATE orders SET status = 'shipped' WHERE status = 'pending' AND ordered_at <= '2026-02-28' RETURNING id, customer_id;",
        ],
    },
    "check-constraint": {
        pass: [
            "CREATE TABLE coupons (code TEXT PRIMARY KEY, percent INTEGER NOT NULL CHECK (percent BETWEEN 1 AND 50)); INSERT INTO coupons VALUES ('SPRING', 20);",
            "CREATE TABLE coupons (code TEXT NOT NULL PRIMARY KEY, percent INTEGER NOT NULL, CHECK (percent >= 1 AND percent <= 50));",
        ],
        fail: [
            "CREATE TABLE coupons (code TEXT PRIMARY KEY, percent INTEGER NOT NULL CHECK (percent > 1 AND percent <= 50));",
            "CREATE TABLE coupons (code TEXT PRIMARY KEY, percent INTEGER NOT NULL);",
            "CREATE TABLE coupons (code TEXT PRIMARY KEY, percent INTEGER CHECK (percent BETWEEN 1 AND 50));",
            "CREATE TABLE coupons (code TEXT, percent INTEGER NOT NULL CHECK (percent BETWEEN 1 AND 50));",
            "CREATE TABLE coupons (code TEXT PRIMARY KEY, percent INTEGER NOT NULL CHECK (percent BETWEEN 0 AND 50));",
        ],
    },
    "foreign-key": {
        pass: [
            "CREATE TABLE wishlist (customer_id INTEGER REFERENCES customers, product_id INTEGER REFERENCES products, PRIMARY KEY (customer_id, product_id));",
            // The task does not fix the order of the pair, and SQL names ignore case.
            "CREATE TABLE wishlist (customer_id INTEGER NOT NULL REFERENCES customers (id), product_id INTEGER NOT NULL REFERENCES products (id), PRIMARY KEY (product_id, customer_id));",
            "CREATE TABLE wishlist (Customer_ID INTEGER REFERENCES Customers (ID), Product_ID INTEGER REFERENCES Products (ID), PRIMARY KEY (customer_id, product_id));",
            "CREATE TABLE wishlist (customer_id INTEGER, product_id INTEGER, FOREIGN KEY (customer_id) REFERENCES customers (id), FOREIGN KEY (product_id) REFERENCES products (id), PRIMARY KEY (customer_id, product_id));",
        ],
        fail: [
            "CREATE TABLE wishlist (customer_id INTEGER, product_id INTEGER, PRIMARY KEY (customer_id, product_id));",
            // Points at the right table, but not at its key.
            "CREATE TABLE wishlist (customer_id INTEGER REFERENCES customers (name), product_id INTEGER REFERENCES products (id), PRIMARY KEY (customer_id, product_id));",
            "CREATE TABLE wishlist (customer_id INTEGER REFERENCES customers (id), product_id INTEGER REFERENCES products (id), PRIMARY KEY (customer_id));",
            "CREATE TABLE wishlist (id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers (id), product_id INTEGER REFERENCES products (id));",
            "CREATE TABLE wishlist (customer_id INTEGER REFERENCES products (id), product_id INTEGER REFERENCES customers (id), PRIMARY KEY (customer_id, product_id));",
        ],
    },
    view: {
        pass: [
            "CREATE VIEW product_ratings (name, avg_rating, reviews) AS SELECT p.name, ROUND(AVG(r.rating), 1), COUNT(r.id) FROM reviews r JOIN products p ON p.id = r.product_id GROUP BY r.product_id;",
        ],
        fail: [
            "CREATE TABLE product_ratings AS SELECT p.name, ROUND(AVG(r.rating), 1) AS avg_rating, COUNT(*) AS reviews FROM products p JOIN reviews r ON r.product_id = p.id GROUP BY p.id;",
            "CREATE VIEW product_ratings AS SELECT p.name, AVG(r.rating) AS avg_rating, COUNT(*) AS reviews FROM products p JOIN reviews r ON r.product_id = p.id GROUP BY p.id;",
            "CREATE VIEW product_ratings AS SELECT p.name, ROUND(AVG(r.rating), 1) AS avg_rating, COUNT(*) AS reviews FROM products p LEFT JOIN reviews r ON r.product_id = p.id GROUP BY p.id;",
        ],
    },
    trigger: {
        pass: [
            "CREATE TRIGGER t AFTER INSERT ON order_items BEGIN UPDATE products SET stock = stock - NEW.quantity WHERE id = NEW.product_id; END; INSERT INTO order_items VALUES (2, 6, 1, 34.50);",
            "CREATE TRIGGER t AFTER INSERT ON order_items FOR EACH ROW BEGIN UPDATE products SET stock = stock - new.quantity WHERE products.id = new.product_id; END;",
        ],
        fail: [
            "CREATE TRIGGER t AFTER INSERT ON order_items BEGIN UPDATE products SET stock = stock - 1 WHERE id = NEW.product_id; END;",
            "CREATE TRIGGER t AFTER INSERT ON order_items BEGIN UPDATE products SET stock = stock + NEW.quantity WHERE id = NEW.product_id; END;",
            "CREATE TRIGGER t AFTER DELETE ON order_items BEGIN UPDATE products SET stock = stock - OLD.quantity WHERE id = OLD.product_id; END;",
        ],
    },
    "drop-table": {
        pass: ["DROP TABLE IF EXISTS products_backup;", "drop table Products_Backup"],
        fail: [
            // Emptied, but the table is still there.
            "DELETE FROM products_backup;",
            "DROP TABLE products;",
            "DROP TABLE products_backup; DELETE FROM products;",
            "ALTER TABLE products_backup RENAME TO old_copy;",
        ],
    },
    "right-join": {
        pass: [
            "SELECT c.name, COUNT(r.product_id) AS reviews FROM reviews AS r RIGHT OUTER JOIN customers AS c ON r.customer_id = c.id GROUP BY c.id ORDER BY reviews;",
        ],
        fail: [
            // Right rows, but not the join the level is about.
            "SELECT c.name, COUNT(r.id) AS reviews FROM customers c LEFT JOIN reviews r ON r.customer_id = c.id GROUP BY c.id;",
            "SELECT c.name, COUNT(*) AS reviews FROM reviews r RIGHT JOIN customers c ON c.id = r.customer_id GROUP BY c.id;",
            "SELECT c.name, COUNT(r.id) AS reviews FROM reviews r JOIN customers c ON c.id = r.customer_id GROUP BY c.id;",
            "SELECT c.name, COUNT(r.id) AS reviews FROM customers c RIGHT JOIN reviews r ON c.id = r.customer_id GROUP BY c.id;",
            // Two customers of the hidden ledger share a name.
            "SELECT c.name, COUNT(r.id) AS reviews FROM reviews r RIGHT JOIN customers c ON c.id = r.customer_id GROUP BY c.name;",
        ],
    },
    "full-join": {
        pass: [
            "SELECT c.name AS customer, s.name AS employee FROM staff s FULL OUTER JOIN customers c ON c.name = s.name ORDER BY 1;",
        ],
        fail: [
            "SELECT c.name AS customer, s.name AS employee FROM customers c LEFT JOIN staff s ON s.name = c.name;",
            "SELECT c.name AS customer, s.name AS employee FROM customers c JOIN staff s ON s.name = c.name;",
            "SELECT c.name AS customer, s.name AS employee FROM customers c FULL JOIN staff s ON s.id = c.id;",
            "SELECT name AS customer FROM customers UNION SELECT name FROM staff;",
        ],
    },
    "cross-join": {
        pass: [
            "SELECT c.name AS console, g.name AS game, ROUND(g.price + c.price, 2) AS bundle_price FROM products g CROSS JOIN products c WHERE g.category = 'Game' AND c.category = 'Console';",
        ],
        fail: [
            "SELECT c.name AS console, g.name AS game, c.price + g.price AS bundle_price FROM products c, products g WHERE c.category = 'Console' AND g.category = 'Game';",
            "SELECT c.name AS console, g.name AS game, c.price + g.price AS bundle_price FROM products c CROSS JOIN products g WHERE c.category = 'Console' AND g.category <> 'Console';",
            "SELECT c.name AS console, g.name AS game, c.price AS bundle_price FROM products c CROSS JOIN products g WHERE c.category = 'Console' AND g.category = 'Game';",
        ],
    },
    "integer-division": {
        pass: [
            "SELECT name, CAST(stock / 6.0 AS INTEGER) AS full_boxes, stock - 6 * (stock / 6) AS loose FROM products;",
        ],
        fail: [
            "SELECT name, stock / 6.0 AS full_boxes, stock % 6 AS loose FROM products;",
            "SELECT name, ROUND(stock / 6.0) AS full_boxes, stock % 6 AS loose FROM products;",
            "SELECT name, stock % 6 AS full_boxes, stock / 6 AS loose FROM products;",
        ],
    },
    cast: {
        pass: [
            "SELECT customer_id, ROUND(100 * CAST(SUM(CASE WHEN status = 'shipped' THEN 1 ELSE 0 END) AS REAL) / COUNT(*), 1) AS shipped_percent FROM orders GROUP BY customer_id;",
            "SELECT customer_id, ROUND(SUM(status = 'shipped') * 100 / CAST(COUNT(*) AS REAL), 1) AS shipped_percent FROM orders GROUP BY customer_id;",
        ],
        fail: [
            // Cast after the whole numbers were already divided.
            "SELECT customer_id, ROUND(CAST(SUM(status = 'shipped') / COUNT(*) AS REAL) * 100, 1) AS shipped_percent FROM orders GROUP BY customer_id;",
            "SELECT customer_id, ROUND(SUM(status = 'shipped') / COUNT(*) * 100, 1) AS shipped_percent FROM orders GROUP BY customer_id;",
            // Right numbers without the keyword the level is about.
            "SELECT customer_id, ROUND(100.0 * SUM(status = 'shipped') / COUNT(*), 1) AS shipped_percent FROM orders GROUP BY customer_id;",
        ],
    },
    "moving-average": {
        pass: [
            "SELECT id, reviewed_at, rating, ROUND(AVG(rating) OVER (ORDER BY reviewed_at, id ROWS 2 PRECEDING), 2) AS recent_avg FROM reviews ORDER BY id;",
        ],
        fail: [
            // No frame: the average of everything so far.
            "SELECT id, reviewed_at, rating, ROUND(AVG(rating) OVER (ORDER BY reviewed_at, id), 2) AS recent_avg FROM reviews;",
            "SELECT id, reviewed_at, rating, ROUND(AVG(rating) OVER (ORDER BY reviewed_at, id ROWS 3 PRECEDING), 2) AS recent_avg FROM reviews;",
            "SELECT id, reviewed_at, rating, ROUND(AVG(rating) OVER (ORDER BY reviewed_at, id ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING), 2) AS recent_avg FROM reviews;",
            "SELECT id, reviewed_at, rating, ROUND(AVG(rating) OVER (ORDER BY id ROWS 2 PRECEDING), 2) AS recent_avg FROM reviews;",
        ],
    },
    "last-value": {
        pass: [
            "SELECT customer_id, id, ordered_at, MIN(ordered_at) OVER (PARTITION BY customer_id) AS first_order, LAST_VALUE(ordered_at) OVER (PARTITION BY customer_id ORDER BY ordered_at ROWS BETWEEN CURRENT ROW AND UNBOUNDED FOLLOWING) AS latest_order FROM orders;",
        ],
        fail: [
            // The default frame ends at the current row, so "latest" is just this order.
            "SELECT customer_id, id, ordered_at, FIRST_VALUE(ordered_at) OVER (PARTITION BY customer_id ORDER BY ordered_at) AS first_order, LAST_VALUE(ordered_at) OVER (PARTITION BY customer_id ORDER BY ordered_at) AS latest_order FROM orders;",
            "SELECT customer_id, id, ordered_at, MIN(ordered_at) OVER (PARTITION BY customer_id) AS first_order, MAX(ordered_at) OVER (PARTITION BY customer_id) AS latest_order FROM orders;",
        ],
    },
    "drop-index": {
        pass: ["DROP INDEX IF EXISTS idx_orders_id;"],
        fail: [
            "DROP INDEX idx_orders_customer;",
            "DROP INDEX idx_orders_id; DROP INDEX idx_orders_customer;",
            "SELECT name FROM sqlite_schema WHERE type = 'index';",
        ],
    },
    savepoint: {
        pass: [
            // The outermost savepoint is the transaction: releasing it saves.
            "SAVEPOINT all_of_it; INSERT INTO suppliers (name, country) VALUES ('Blue Cartridge', 'Portugal'); SAVEPOINT prices; UPDATE products SET price = price * 2; ROLLBACK TRANSACTION TO SAVEPOINT prices; RELEASE all_of_it;",
        ],
        fail: [
            // Everything thrown away, not just the prices.
            "BEGIN; INSERT INTO suppliers (name, country) VALUES ('Blue Cartridge', 'Portugal'); SAVEPOINT p; UPDATE products SET price = price * 2; ROLLBACK;",
            "BEGIN; INSERT INTO suppliers (name, country) VALUES ('Blue Cartridge', 'Portugal'); SAVEPOINT p; UPDATE products SET price = price * 2; COMMIT;",
            // Never committed, so nothing is saved.
            "BEGIN; INSERT INTO suppliers (name, country) VALUES ('Blue Cartridge', 'Portugal'); SAVEPOINT p; UPDATE products SET price = price * 2; ROLLBACK TO p;",
            // The supplier saved on its own, outside the transaction.
            "INSERT INTO suppliers (name, country) VALUES ('Blue Cartridge', 'Portugal'); BEGIN; SAVEPOINT p; UPDATE products SET price = price * 2; ROLLBACK TO p; COMMIT;",
            "INSERT INTO suppliers (name, country) VALUES ('Blue Cartridge', 'Portugal');",
        ],
    },
    "normalise-split": {
        pass: [
            "CREATE TABLE vendors (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, country TEXT NOT NULL, UNIQUE (name)); INSERT INTO vendors (name, country) SELECT vendor, vendor_country FROM old_sheet GROUP BY vendor;",
        ],
        fail: [
            // Nothing stops the same vendor a second time.
            "CREATE TABLE vendors (id INTEGER PRIMARY KEY, name TEXT NOT NULL, country TEXT NOT NULL); INSERT INTO vendors (name, country) SELECT DISTINCT vendor, vendor_country FROM old_sheet;",
            "CREATE TABLE vendors (id INTEGER PRIMARY KEY, name TEXT UNIQUE, country TEXT); INSERT INTO vendors (name, country) SELECT DISTINCT vendor, vendor_country FROM old_sheet;",
            "CREATE TABLE vendors (name TEXT NOT NULL UNIQUE, country TEXT NOT NULL); INSERT INTO vendors SELECT DISTINCT vendor, vendor_country FROM old_sheet;",
            // Typed by hand: the hidden shop has other vendors.
            "CREATE TABLE vendors (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, country TEXT NOT NULL); INSERT INTO vendors (name, country) VALUES ('Pixel Forge', 'Japan'), ('Retro Parts Co', 'USA'), ('Nordic Plastics', 'Sweden'), ('Isar Games', 'Germany');",
        ],
    },
    "normalise-link": {
        pass: [
            "CREATE TABLE parts (id INTEGER PRIMARY KEY, name TEXT, price REAL, vendor_id INTEGER, FOREIGN KEY (vendor_id) REFERENCES vendors); INSERT INTO parts (name, price, vendor_id) SELECT item, price, (SELECT id FROM vendors v WHERE v.name = old_sheet.vendor) FROM old_sheet;",
        ],
        fail: [
            // No reference.
            "CREATE TABLE parts (id INTEGER PRIMARY KEY, name TEXT, price REAL, vendor_id INTEGER); INSERT INTO parts (name, price, vendor_id) SELECT o.item, o.price, v.id FROM old_sheet o JOIN vendors v ON v.name = o.vendor;",
            // The vendor's name copied along after all.
            "CREATE TABLE parts (id INTEGER PRIMARY KEY, name TEXT, price REAL, vendor_id INTEGER REFERENCES vendors (id), vendor TEXT); INSERT INTO parts (name, price, vendor_id, vendor) SELECT o.item, o.price, v.id, o.vendor FROM old_sheet o JOIN vendors v ON v.name = o.vendor;",
            "CREATE TABLE parts (id INTEGER PRIMARY KEY, name TEXT, price REAL, vendor_id INTEGER REFERENCES vendors (id)); INSERT INTO parts (name, price, vendor_id) SELECT item, price, 1 FROM old_sheet;",
        ],
    },
    "drop-view": {
        pass: [
            "DROP VIEW IF EXISTS low_stock; CREATE VIEW low_stock (name, stock) AS SELECT name, stock FROM products WHERE stock <= 4;",
        ],
        fail: [
            "DROP VIEW low_stock; CREATE VIEW low_stock AS SELECT name, stock FROM products WHERE stock <= 5;",
            "DROP VIEW low_stock; CREATE TABLE low_stock AS SELECT name, stock FROM products WHERE stock < 5;",
            "DROP VIEW low_stock;",
        ],
    },
};

describe("answers given in several runs", () => {
    // A learner runs one statement, looks at the table, then runs the next. In a level that changes
    // data everything that ran is the answer, so the level's keyword may sit in an earlier run.
    const STEP_BY_STEP: Record<string, string[]> = {
        "alter-table": [
            "ALTER TABLE customers ADD COLUMN vip INTEGER DEFAULT 0;",
            "SELECT * FROM customers;",
            "UPDATE customers SET vip = 1 WHERE joined < '2023-01-01';",
        ],
        transaction: [
            "BEGIN;",
            "INSERT INTO orders (id, customer_id, ordered_at, status) VALUES (31, 4, '2026-03-02', 'pending');",
            "INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (31, 4, 1, 20.00);",
            "UPDATE products SET stock = stock - 1 WHERE id = 4;",
            "COMMIT;",
        ],
        rollback: ["BEGIN;", "DELETE FROM order_items;", "SELECT COUNT(*) FROM order_items;", "ROLLBACK;"],
        savepoint: [
            "BEGIN;",
            "INSERT INTO suppliers (name, country) VALUES ('Blue Cartridge', 'Portugal');",
            "SAVEPOINT prices;",
            "UPDATE products SET price = price * 2;",
            "ROLLBACK TO prices;",
            "COMMIT;",
        ],
    };

    for (const [id, history] of Object.entries(STEP_BY_STEP)) {
        it(`${id} passes when its statements are run one at a time`, async () => {
            const result = await grade(id, history);
            expect(result.missingKeywords).toEqual([]);
            expect(result.passed).toBe(true);
        });
    }

    it("notices a change to a column the task did not name", async () => {
        const spoiled: Record<string, string> = {
            update: "UPDATE products SET price = 5;",
            delete: "UPDATE orders SET quantity = 1;",
            "alter-table": "UPDATE customers SET city = 'Bonn';",
            "update-subquery": "UPDATE products SET stock = 0;",
            "delete-subquery": "UPDATE reviews SET rating = 5;",
        };
        for (const [id, mistake] of Object.entries(spoiled)) {
            const { solution } = findLevel(id)!.level.task;
            expect((await grade(id, [solution])).passed, id).toBe(true);
            expect((await grade(id, [mistake, solution])).passed, id).toBe(false);
        }
    });

    it("still wants the keyword of a query level in the query that answers it", async () => {
        const result = await grade("distinct", [
            "SELECT DISTINCT category FROM products;",
            "SELECT category FROM products GROUP BY category;",
        ]);
        expect(result.passed).toBe(false);
        expect(result.missingKeywords).toEqual(["DISTINCT"]);
    });
});

describe("typical answers", () => {
    it("covers every level", () => {
        expect(Object.keys(CASES).sort()).toEqual(ALL_LEVELS.map(entry => entry.level.id).sort());
    });

    for (const [id, { pass = [], fail = [] }] of Object.entries(CASES)) {
        for (const sql of pass) {
            it(`${id} passes: ${sql}`, async () => {
                expect((await grade(id, [sql])).passed).toBe(true);
            });
        }
        for (const sql of fail) {
            it(`${id} fails: ${sql}`, async () => {
                expect((await grade(id, [sql])).passed).toBe(false);
            });
        }
    }
});
