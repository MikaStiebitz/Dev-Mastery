// @vitest-environment node
import { createNodeSandboxFactory } from "@mastery/sql-engine/node";
import { describe, expect, it } from "vitest";

import { ALL_LEVELS, COURSES, findCourse } from "~/content";
import { EXAMS, examPath, findExam, findExamTask } from "~/content/exams";
import { examVerdict, gradeExamTask } from "~/lib/exam/grade";
import { taskCount } from "~/lib/exam/rules";
import { LANGUAGES } from "~/lib/languages";

/**
 * The exams' own test, like the courses' content test: every task's solution passes on both
 * datasets, other correct ways pass too, and the typical wrong answers fail, some of them only on
 * the hidden data. A task that breaks here would cost a learner the certificate.
 */

const factory = createNodeSandboxFactory();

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
                    expect(task.title[code].trim(), task.id).not.toBe("");
                    expect(task.goal[code].trim(), task.id).not.toBe("");
                }
                expect(schema).toContain(`CREATE TABLE ${task.focusTable} (`);
                if (task.task.kind === "state") expect(task.task.checkQuery, task.id).toMatch(/ORDER BY/);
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

    it("catches answers that only fit the visible data", async () => {
        for (const history of cases.hiddenOnly ?? []) {
            const result = await grade(id, history);
            expect(examVerdict(result), history.join(" ")).toBe("hiddenOnly");
        }
    });
});
