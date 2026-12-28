// @vitest-environment node
import { loadCatalogs } from "@mastery/i18n/testing";
import { localize } from "@mastery/i18n/text";
import { createNodeSandboxFactory } from "@mastery/sql-engine/node";
import { beforeAll, describe, expect, it } from "vitest";

import { ALL_LEVELS, COURSES, findCourse } from "~/content";
import { EXAMS, examPath, findExam, findExamTask } from "~/content/exams";
import { examVerdict, gradeExamTask } from "~/lib/exam/grade";
import { taskCount } from "~/lib/exam/rules";
import { LANGUAGES } from "~/lib/languages";
import { catalogs } from "~/locales";

/**
 * The exams' own test, like the courses' content test: every task's solution passes on both
 * datasets, other correct ways pass too, and the typical wrong answers fail, some of them only on
 * the hidden data. A task that breaks here would cost a learner the certificate.
 */

const factory = createNodeSandboxFactory();

beforeAll(() => loadCatalogs(catalogs));

const grade = (taskId: string, history: string[]) => {
    const found = findExamTask(taskId)!;
    return gradeExamTask(factory, findCourse(found.exam.course)!, found.task, history);
};

/**
 * Per task: other right answers, wrong answers, and wrong answers that only the hidden data
 * catches. Every task needs an entry, so a new task comes with its cases.
 */
const CASES: Record<string, { pass?: string[][]; fail: string[][]; hiddenOnly?: string[][] }> = {
    "exam-b-games-in-stock": {
        pass: [["SELECT name, stock FROM products WHERE stock > 10 AND category = 'Game' ORDER BY name;"]],
        fail: [
            ["SELECT name, stock FROM products WHERE stock > 10;"],
            ["SELECT name, stock FROM products WHERE category = 'Game' AND stock >= 10;"],
            ["SELECT name FROM products WHERE category = 'Game' AND stock > 10;"],
        ],
        hiddenOnly: [["SELECT name, stock FROM products WHERE id IN (1, 4, 10);"]],
    },
    "exam-b-no-email-north": {
        pass: [["SELECT name, city FROM customers WHERE (city = 'Berlin' OR city = 'Hamburg') AND email IS NULL;"]],
        fail: [
            ["SELECT name, city FROM customers WHERE email IS NULL;"],
            ["SELECT name, city FROM customers WHERE city = 'Berlin' OR city = 'Hamburg' AND email IS NULL;"],
        ],
        hiddenOnly: [["SELECT name, city FROM customers WHERE name IN ('Ben Okafor', 'Emil Novak');"]],
    },
    "exam-b-super-anywhere": {
        pass: [["SELECT name, price FROM products WHERE instr(name, 'Super') > 0;"]],
        fail: [["SELECT name, price FROM products WHERE name LIKE 'Super%';"]],
        hiddenOnly: [["SELECT name, price FROM products WHERE id IN (1, 12, 13);"]],
    },
    "exam-b-price-band": {
        pass: [["SELECT name, price FROM products WHERE price BETWEEN 20 AND 40;"]],
        fail: [
            ["SELECT name, price FROM products WHERE price > 20 AND price < 40;"],
            ["SELECT name, price FROM products WHERE price > 20 AND price <= 40;"],
            ["SELECT name, price FROM products WHERE price >= 20 AND price < 40;"],
        ],
        hiddenOnly: [["SELECT name, price FROM products WHERE id IN (1, 4, 6, 11, 12);"]],
    },
    "exam-b-cheapest-games": {
        pass: [["SELECT name, price FROM products WHERE category = 'Game' ORDER BY price ASC LIMIT 3 OFFSET 0;"]],
        fail: [
            ["SELECT name, price FROM products ORDER BY price LIMIT 3;"],
            ["SELECT name, price FROM products WHERE category = 'Game' ORDER BY price DESC LIMIT 3;"],
            ["SELECT name, price FROM products WHERE category = 'Game' LIMIT 3;"],
        ],
        hiddenOnly: [["SELECT name, price FROM products WHERE id IN (10, 8, 4) ORDER BY price;"]],
    },
    "exam-b-newest-customers": {
        fail: [
            ["SELECT name, joined FROM customers ORDER BY joined LIMIT 5;"],
            ["SELECT name, joined FROM customers ORDER BY id DESC LIMIT 5;"],
        ],
    },
    "exam-b-restock-consoles": {
        pass: [["UPDATE products SET stock = 10 WHERE stock = 0 AND category = 'Console';"]],
        fail: [
            ["UPDATE products SET stock = 10 WHERE stock = 0;"],
            ["UPDATE products SET stock = 10 WHERE category = 'Console';"],
            ["SELECT * FROM products;"],
        ],
        hiddenOnly: [["UPDATE products SET stock = 10 WHERE id = 5;"]],
    },
    "exam-b-old-cancellations": {
        pass: [["DELETE FROM orders WHERE ordered_at < '2026-02-01' AND status = 'cancelled';"]],
        fail: [
            ["DELETE FROM orders WHERE status = 'cancelled';"],
            ["DELETE FROM orders WHERE ordered_at < '2026-02-01';"],
        ],
        hiddenOnly: [["DELETE FROM orders WHERE id = 3;"]],
    },
    "exam-a-category-stats": {
        pass: [["SELECT category, COUNT(id), ROUND(SUM(price) / COUNT(*), 2) FROM products GROUP BY category;"]],
        fail: [
            ["SELECT category, COUNT(*), AVG(price) FROM products GROUP BY category;"],
            ["SELECT category, COUNT(*) FROM products GROUP BY category;"],
        ],
    },
    "exam-a-regulars": {
        fail: [
            ["SELECT customer_id, COUNT(*) FROM orders GROUP BY customer_id HAVING COUNT(*) > 3;"],
            [
                "SELECT customer_id, COUNT(*) FROM orders WHERE status = 'shipped' GROUP BY customer_id HAVING COUNT(*) >= 3;",
            ],
        ],
    },
    "exam-a-shipped-with-names": {
        pass: [
            [
                "SELECT orders.id, customers.name FROM customers, orders WHERE customers.id = orders.customer_id AND status = 'shipped';",
            ],
        ],
        fail: [
            ["SELECT o.id, c.name FROM orders o JOIN customers c ON c.id = o.customer_id;"],
            ["SELECT o.id, c.name FROM orders o JOIN customers c ON c.id = o.id WHERE o.status = 'shipped';"],
        ],
    },
    "exam-a-unreviewed": {
        pass: [["SELECT name FROM products WHERE id NOT IN (SELECT product_id FROM reviews);"]],
        fail: [["SELECT p.name FROM products p JOIN reviews r ON r.product_id = p.id WHERE r.rating IS NULL;"]],
        hiddenOnly: [["SELECT name FROM products WHERE id = 14;"]],
    },
    "exam-a-customer-revenue": {
        pass: [
            [
                "SELECT c.name, ROUND(SUM(i.quantity * i.unit_price), 2) FROM orders o JOIN order_items i ON i.order_id = o.id JOIN customers c ON c.id = o.customer_id WHERE o.status = 'shipped' GROUP BY o.customer_id;",
            ],
        ],
        fail: [
            [
                "SELECT c.name, ROUND(SUM(i.quantity * i.unit_price), 2) FROM customers c JOIN orders o ON o.customer_id = c.id JOIN order_items i ON i.order_id = o.id GROUP BY c.id;",
            ],
            [
                "SELECT c.name, ROUND(SUM(i.quantity * i.unit_price), 2) FROM customers c JOIN orders o ON o.customer_id = c.id JOIN order_items i ON i.order_id = o.id WHERE o.status <> 'cancelled' GROUP BY c.id;",
            ],
        ],
        hiddenOnly: [
            [
                "SELECT c.name, ROUND(SUM(i.quantity * i.unit_price), 2) FROM customers c JOIN orders o ON o.customer_id = c.id JOIN order_items i ON i.order_id = o.id WHERE o.status = 'shipped' GROUP BY c.name;",
            ],
        ],
    },
    "exam-a-top-rated": {
        fail: [
            [
                "SELECT p.name, ROUND(AVG(r.rating), 2) FROM products p JOIN reviews r ON r.product_id = p.id GROUP BY p.id HAVING AVG(r.rating) > 4;",
            ],
            [
                "SELECT p.name, ROUND(AVG(r.rating), 2) FROM products p JOIN reviews r ON r.product_id = p.id WHERE r.rating >= 4 GROUP BY p.id;",
            ],
        ],
    },
    "exam-a-never-ordered": {
        pass: [["SELECT c.name FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.id IS NULL;"]],
        fail: [["SELECT name FROM customers WHERE id IN (SELECT customer_id FROM orders);"]],
        hiddenOnly: [["SELECT name FROM customers WHERE id IN (13, 14);"]],
    },
    "exam-a-japan-prices": {
        pass: [
            [
                "UPDATE products SET price = ROUND(price * 1.1, 2) WHERE supplier_id IN (SELECT id FROM suppliers WHERE country = 'Japan');",
            ],
            [
                "UPDATE products SET price = price + price / 10 WHERE EXISTS (SELECT 1 FROM suppliers s WHERE s.id = products.supplier_id AND s.country = 'Japan');",
            ],
        ],
        fail: [
            ["UPDATE products SET price = price * 1.1;"],
            [
                "UPDATE products SET price = price * 0.9 WHERE supplier_id IN (SELECT id FROM suppliers WHERE country = 'Japan');",
            ],
        ],
        hiddenOnly: [["UPDATE products SET price = price * 1.1 WHERE supplier_id = 1;"]],
    },
    "exam-p-price-rank": {
        pass: [
            [
                "SELECT name, category, price, RANK() OVER (PARTITION BY category ORDER BY price DESC) AS place FROM products ORDER BY category, place;",
            ],
            [
                "SELECT name, category, price, DENSE_RANK() OVER (PARTITION BY category ORDER BY price DESC) FROM products;",
            ],
        ],
        fail: [
            ["SELECT name, category, price, RANK() OVER (ORDER BY price DESC) FROM products;"],
            ["SELECT name, category, price, RANK() OVER (PARTITION BY category ORDER BY price) FROM products;"],
        ],
        hiddenOnly: [
            [
                "SELECT name, category, price, ROW_NUMBER() OVER (PARTITION BY category ORDER BY price DESC) FROM products;",
            ],
        ],
    },
    "exam-p-previous-order": {
        pass: [
            [
                "SELECT o.customer_id, o.id, o.ordered_at, (SELECT MAX(p.ordered_at) FROM orders p WHERE p.customer_id = o.customer_id AND p.ordered_at < o.ordered_at) FROM orders o;",
            ],
        ],
        fail: [
            ["SELECT customer_id, id, ordered_at, LAG(ordered_at) OVER (ORDER BY ordered_at) FROM orders;"],
            [
                "SELECT customer_id, id, ordered_at, LEAD(ordered_at) OVER (PARTITION BY customer_id ORDER BY ordered_at) FROM orders;",
            ],
        ],
    },
    "exam-p-staff-depth": {
        pass: [
            [
                "WITH RECURSIVE t AS (SELECT id, 0 AS d FROM staff WHERE manager_id IS NULL UNION ALL SELECT s.id, t.d + 1 FROM staff s JOIN t ON s.manager_id = t.id) SELECT s.name, t.d FROM t JOIN staff s ON s.id = t.id ORDER BY t.d;",
            ],
        ],
        fail: [["SELECT name, manager_id FROM staff;"], ["SELECT name, 1 FROM staff;"]],
        hiddenOnly: [
            ["SELECT name, CASE WHEN manager_id IS NULL THEN 0 WHEN manager_id = 1 THEN 1 ELSE 2 END FROM staff;"],
        ],
    },
    "exam-p-big-spenders": {
        pass: [
            [
                `SELECT o.customer_id, ROUND(SUM(i.quantity * i.unit_price), 2) FROM orders o JOIN order_items i ON i.order_id = o.id
WHERE o.status = 'shipped' GROUP BY o.customer_id
HAVING SUM(i.quantity * i.unit_price) > (SELECT AVG(t) FROM (SELECT SUM(i2.quantity * i2.unit_price) AS t FROM orders o2 JOIN order_items i2 ON i2.order_id = o2.id WHERE o2.status = 'shipped' GROUP BY o2.customer_id));`,
            ],
        ],
        fail: [
            [
                "WITH totals AS (SELECT o.customer_id, SUM(i.quantity * i.unit_price) AS total FROM orders o JOIN order_items i ON i.order_id = o.id GROUP BY o.customer_id) SELECT customer_id, ROUND(total, 2) FROM totals WHERE total > (SELECT AVG(total) FROM totals);",
            ],
            [
                "WITH totals AS (SELECT o.customer_id, SUM(i.quantity * i.unit_price) AS total FROM orders o JOIN order_items i ON i.order_id = o.id WHERE o.status = 'shipped' GROUP BY o.customer_id) SELECT customer_id, ROUND(total, 2) FROM totals WHERE total > (SELECT AVG(quantity * unit_price) FROM order_items);",
            ],
        ],
    },
    "exam-p-archive-pending": {
        pass: [
            [
                "BEGIN;",
                "INSERT INTO archived_orders (id, customer_id, ordered_at, status) SELECT id, customer_id, ordered_at, status FROM orders WHERE status = 'pending' AND ordered_at < '2026-02-26';",
                "DELETE FROM orders WHERE id IN (SELECT id FROM archived_orders);",
                "COMMIT;",
            ],
            [
                "SAVEPOINT backlog; INSERT INTO archived_orders SELECT * FROM orders WHERE status = 'pending' AND ordered_at < '2026-02-26'; DELETE FROM orders WHERE id IN (SELECT id FROM archived_orders); RELEASE backlog;",
            ],
        ],
        fail: [
            // The right rows, moved in two separate steps: not "together or not at all".
            [
                "INSERT INTO archived_orders SELECT * FROM orders WHERE status = 'pending' AND ordered_at < '2026-02-26';",
                "DELETE FROM orders WHERE id IN (SELECT id FROM archived_orders);",
            ],
            // Right inside a transaction that is never committed.
            [
                "BEGIN; INSERT INTO archived_orders SELECT * FROM orders WHERE status = 'pending' AND ordered_at < '2026-02-26'; DELETE FROM orders WHERE id IN (SELECT id FROM archived_orders);",
            ],
            [
                "INSERT INTO archived_orders SELECT * FROM orders WHERE status = 'pending' AND ordered_at < '2026-02-26';",
            ],
            ["DELETE FROM orders WHERE status = 'pending' AND ordered_at < '2026-02-26';"],
            [
                "BEGIN; INSERT INTO archived_orders SELECT * FROM orders WHERE status = 'pending' AND ordered_at <= '2026-02-26'; DELETE FROM orders WHERE status = 'pending' AND ordered_at <= '2026-02-26'; COMMIT;",
            ],
            [
                "BEGIN; INSERT INTO archived_orders SELECT * FROM orders WHERE status = 'pending'; DELETE FROM orders WHERE status = 'pending'; COMMIT;",
            ],
        ],
        hiddenOnly: [
            [
                "BEGIN; INSERT INTO archived_orders SELECT * FROM orders WHERE id = 27; DELETE FROM orders WHERE id = 27; COMMIT;",
            ],
        ],
    },
    "exam-p-price-list": {
        pass: [
            [
                "INSERT INTO products (id, name, category, price, stock, released, supplier_id) VALUES (2, '-', '-', 139.00, 0, 0, NULL), (17, 'Pixel Pin', 'Accessory', 4.50, 40, 2026, 3) ON CONFLICT (id) DO UPDATE SET price = excluded.price;",
            ],
        ],
        fail: [
            ["UPDATE products SET price = 139.00 WHERE id = 2;"],
            ["INSERT INTO products VALUES (17, 'Pixel Pin', 'Accessory', 4.50, 40, 2026, 3);"],
        ],
        hiddenOnly: [
            [
                "INSERT OR REPLACE INTO products (id, name, category, price, stock, released, supplier_id) VALUES (2, 'Retro Box', 'Console', 139.00, 3, 1994, 2), (17, 'Pixel Pin', 'Accessory', 4.50, 40, 2026, 3);",
            ],
        ],
    },
    "exam-p-order-index": {
        pass: [["CREATE INDEX IF NOT EXISTS by_customer ON orders(customer_id, ordered_at);"]],
        fail: [
            ["CREATE INDEX by_date ON orders (ordered_at, customer_id);"],
            ["CREATE INDEX by_customer ON orders (customer_id);"],
        ],
    },
    "exam-p-revenue-view": {
        pass: [
            [
                "CREATE VIEW product_revenue (product_id, revenue) AS SELECT product_id, SUM(quantity * unit_price) FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE status = 'shipped') GROUP BY product_id;",
            ],
        ],
        fail: [
            [
                "CREATE TABLE product_revenue AS SELECT i.product_id, SUM(i.quantity * i.unit_price) AS revenue FROM order_items i JOIN orders o ON o.id = i.order_id WHERE o.status = 'shipped' GROUP BY i.product_id;",
            ],
            [
                "CREATE VIEW product_revenue AS SELECT product_id, SUM(quantity * unit_price) AS revenue FROM order_items GROUP BY product_id;",
            ],
        ],
    },
};

describe("exam structure", () => {
    it("belongs to existing courses, one exam per course at most", () => {
        const courses = EXAMS.map(exam => exam.course);
        expect(new Set(courses).size).toBe(courses.length);
        for (const course of courses) expect(findCourse(course), course).toBeDefined();
        // Every course has an exam: the certificate needs one.
        for (const course of COURSES) expect(findExam(course.id), course.id).toBeDefined();
        expect(examPath("beginner")).toBe("/exam/beginner/");
    });

    it("has unique task ids that no level uses", () => {
        const ids = EXAMS.flatMap(exam => exam.pool.map(task => task.id));
        expect(new Set(ids).size).toBe(ids.length);
        const levelIds = new Set(ALL_LEVELS.map(entry => entry.level.id));
        for (const id of ids) {
            expect(levelIds.has(id), id).toBe(false);
            expect(id).toMatch(/^exam-[a-z0-9]+(-[a-z0-9]+)*$/);
        }
    });

    it("has at least two variants per slot, and a pass mark it can reach", () => {
        for (const exam of EXAMS) {
            const slots = new Set(exam.pool.map(task => task.slot));
            for (const slot of slots) {
                expect(
                    exam.pool.filter(task => task.slot === slot).length,
                    `${exam.course} slot ${slot}`,
                ).toBeGreaterThanOrEqual(2);
            }
            expect(exam.passMark).toBeGreaterThan(0);
            expect(exam.passMark).toBeLessThanOrEqual(taskCount(exam));
            expect(exam.minutes).toBeGreaterThan(0);
        }
    });

    it("writes every text in every language, and opens tables that exist", () => {
        for (const exam of EXAMS) {
            const schema = findCourse(exam.course)!.dataset.schema;
            for (const task of exam.pool) {
                for (const { code } of LANGUAGES) {
                    expect(localize(task.title, code).trim(), `${task.id} ${code}`).not.toBe("");
                    expect(localize(task.goal, code).trim(), `${task.id} ${code}`).not.toBe("");
                }
                expect(schema).toContain(`CREATE TABLE ${task.focusTable} (`);
                if (task.task.kind === "state") expect(task.task.checkQuery, task.id).toMatch(/ORDER BY/);
            }
        }
    });

    it("names the values an answer needs as they stand in the data, in every language", () => {
        for (const task of EXAMS.flatMap(exam => exam.pool)) {
            const values = [...task.task.solution.matchAll(/'%?([^'%]*)%?'/g)]
                .map(match => match[1]!)
                .filter(value => /\p{L}{2}/u.test(value));
            for (const { code } of LANGUAGES) {
                for (const value of values) expect(localize(task.goal, code), `${task.id} ${code}`).toContain(value);
            }
        }
    });

    it("has cases for every task", () => {
        const ids = EXAMS.flatMap(exam => exam.pool.map(task => task.id));
        expect(Object.keys(CASES).sort()).toEqual([...ids].sort());
    });
});

describe.each(EXAMS.flatMap(exam => exam.pool.map(task => task.id)))("exam task %s", id => {
    const cases = CASES[id]!;

    it("passes with its solution on both datasets", async () => {
        const result = await grade(id, [findExamTask(id)!.task.task.solution]);
        expect(result.passed).toBe(true);
        expect(result.hidden?.comparison.equal).toBe(true);
    });

    it("fails without an answer", async () => {
        expect((await grade(id, [])).passed).toBe(false);
    });

    it("passes other right answers", async () => {
        for (const history of cases.pass ?? []) {
            const result = await grade(id, history);
            expect(result.passed, history.join(" ")).toBe(true);
        }
    });

    it("fails wrong answers", async () => {
        for (const history of cases.fail) {
            const result = await grade(id, history);
            expect(result.passed, history.join(" ")).toBe(false);
        }
    });

    it("says why changes that look right do not count", async () => {
        const { solution } = findExamTask(id)!.task.task;
        if (!findExamTask(id)!.task.task.atomic) return;
        const apart = solution.replace(/\b(BEGIN|COMMIT);/g, "");
        expect(examVerdict(await grade(id, [apart]))).toBe("notAtomic");
        expect(examVerdict(await grade(id, [solution.replace(/COMMIT;/, "")]))).toBe("open");
    });

    it("catches answers that only fit the visible data", async () => {
        for (const history of cases.hiddenOnly ?? []) {
            const result = await grade(id, history);
            expect(examVerdict(result), history.join(" ")).toBe("hiddenOnly");
        }
    });
});
