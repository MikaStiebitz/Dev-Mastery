import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ExerciseSwitch } from "~/components/level/LevelPage";
import { QuizView } from "~/components/level/QuizView";
import { ALL_LEVELS, type Exercise, type ExerciseLevel, type Localized, type Question, type QuizLevel } from "~/content";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { correctIndexes, lpmAnswer, stpAnswers, vlsmPlan } from "~/lib/exercises";
import { parseCidr, parseIp, prefixToMask, formatIp, subnetFacts, toBinaryOctet } from "~/lib/net/ip";
import { buildNetwork } from "~/lib/net/scenario";

afterEach(cleanup);

// Reduced motion, so nothing waits on an animation.
beforeAll(() => {
    window.matchMedia = ((query: string) => ({
        matches: query.includes("reduce"),
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
    })) as typeof window.matchMedia;
    Element.prototype.scrollIntoView ??= () => {};
});

const wrap = (ui: ReactNode) => <LanguageProvider>{ui}</LanguageProvider>;

/** What RichText shows for a content string: the `code` and **bold** markers are gone. */
const plain = (text: string) => text.replace(/`/g, "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
const en = (text: Localized) => plain(text.en);

function byText(selector: string, text: string): HTMLElement {
    const hits = [...document.querySelectorAll<HTMLElement>(selector)].filter(element =>
        element.textContent?.replace(/\s+/g, " ").trim().includes(text),
    );
    if (hits.length === 0) throw new Error(`No ${selector} contains "${text}"`);
    // The innermost one: a label inside a fieldset also matches the fieldset's own text.
    return hits.find(hit => !hits.some(other => other !== hit && hit.contains(other))) ?? hits[0]!;
}

/** The typed-answer fields (AnswerField and selects), in order. */
const fields = () => [...document.querySelectorAll<HTMLInputElement>("input.gm-field")];
const selects = () => [...document.querySelectorAll<HTMLSelectElement>("select")];
const setValue = (input: HTMLInputElement | HTMLSelectElement, value: number | string) => fireEvent.change(input, { target: { value: String(value) } });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

/** The console input of the open device tab. */
function terminalInput(): HTMLInputElement {
    const label = [...document.querySelectorAll("label")].find(element => element.querySelector(".sr-only")?.textContent === "Command");
    if (!label) throw new Error("No console on screen");
    return label.querySelector("input")!;
}

function type(command: string) {
    const input = terminalInput();
    fireEvent.change(input, { target: { value: command } });
    fireEvent.keyDown(input, { key: "Enter" });
}

function openDevice(name: string) {
    fireEvent.click(within(screen.getByRole("tablist")).getByRole("tab", { name }));
}

function solve(level: ExerciseLevel, onSolved: (mistakes: number) => void) {
    const exercise = level.exercise;
    render(wrap(<ExerciseSwitch level={level} onSolved={onSolved} />));
    switch (exercise.kind) {
        case "lab": {
            for (const [device, setup] of Object.entries(exercise.solution.hosts ?? {})) {
                openDevice(device);
                const form = document.querySelector<HTMLInputElement>(`input[id="${device}-ip"]`)!.closest("form")!;
                const [dhcp, manual] = within(form).getAllByRole("radio");
                fireEvent.click(setup.dhcp ? dhcp! : manual!);
                if (!setup.dhcp) {
                    const cidr = parseCidr(setup.ip!)!;
                    setValue(document.getElementById(`${device}-ip`) as HTMLInputElement, formatIp(cidr.ip));
                    setValue(document.getElementById(`${device}-mask`) as HTMLInputElement, formatIp(prefixToMask(cidr.prefix)));
                    setValue(document.getElementById(`${device}-gw`) as HTMLInputElement, setup.gateway ?? "");
                    setValue(document.getElementById(`${device}-dns`) as HTMLInputElement, setup.dns ?? "");
                }
                fireEvent.submit(form);
            }
            for (const [device, commands] of Object.entries(exercise.solution.commands)) {
                openDevice(device);
                for (const command of commands) type(command);
            }
            return;
        }
        case "subnet": {
            for (let round = 0; round < exercise.rounds; round++) {
                const [ip, prefix] = screen.getByTestId("subnet-address").textContent!.split("/");
                const facts = subnetFacts(parseIp(ip!)!, Number(prefix));
                const answer: Record<string, string> = {
                    network: formatIp(facts.network),
                    broadcast: formatIp(facts.broadcast),
                    first: formatIp(facts.first),
                    last: formatIp(facts.last),
                    hosts: String(facts.hosts),
                    mask: formatIp(facts.mask),
                    prefix: `/${facts.prefix}`,
                    wildcard: formatIp(facts.wildcard),
                };
                const inputs = fields();
                expect(inputs).toHaveLength(exercise.fields.length);
                exercise.fields.forEach((field, index) => setValue(inputs[index]!, answer[field]!));
                click("Check");
                if (round < exercise.rounds - 1) click(/Next address/);
            }
            return;
        }
        case "binary": {
            for (let round = 0; round < exercise.rounds; round++) {
                const shown = screen.getByTestId("binary-value").textContent!.trim();
                if (screen.queryByRole("group", { name: "The eight bits of an octet" })) {
                    toBinaryOctet(Number(shown))
                        .split("")
                        .forEach((bit, position) => {
                            if (bit === "1") fireEvent.click(screen.getByRole("button", { name: `Bit with value ${2 ** (7 - position)}` }));
                        });
                } else {
                    setValue(fields()[0]!, parseInt(shown.replace(/\s/g, ""), 2));
                }
                click("Check");
            }
            return;
        }
        case "fill": {
            const inputs = fields();
            expect(inputs).toHaveLength(exercise.parts.length);
            exercise.parts.forEach((part, index) => setValue(inputs[index]!, part.answer));
            click("Check");
            return;
        }
        case "vlsm": {
            const plan = vlsmPlan(exercise);
            exercise.needs.forEach((need, index) => setValue(fields()[index]!, plan[need.id]!));
            click("Check");
            return;
        }
        case "lpm": {
            exercise.destinations.forEach((destination, index) => setValue(selects()[index]!, String(lpmAnswer(exercise, destination))));
            click("Check");
            return;
        }
        case "stp": {
            const network = buildNetwork(exercise.network);
            const answers = stpAnswers(network, exercise.vlan);
            setValue(selects()[0]!, answers.root);
            for (const [device, port] of Object.entries(answers.rootPorts)) {
                const select = screen.getByLabelText(`Root port of ${network.name(device)}`) as HTMLSelectElement;
                setValue(select, port);
            }
            const chips = [...document.querySelectorAll<HTMLButtonElement>("fieldset button[aria-pressed]")];
            for (const key of answers.blocked) {
                const [device, port] = key.split("|") as [string, string];
                const short = port.replace(/^GigabitEthernet/, "Gi").replace(/^FastEthernet/, "Fa");
                const chip = chips.find(button => button.textContent === `${network.name(device)} ${short}`);
                if (!chip) throw new Error(`No chip for ${key}`);
                fireEvent.click(chip);
            }
            click("Check");
            return;
        }
        case "order": {
            // Selection sort with the move buttons: bring each item to its place, from the top.
            exercise.items.forEach((item, target) => {
                for (let guard = 0; guard < 20; guard++) {
                    const rows = [...document.querySelectorAll("ol > li")];
                    const at = rows.findIndex(row => row.textContent?.includes(plain(item.text.en)));
                    if (at <= target) break;
                    fireEvent.click(within(rows[at] as HTMLElement).getByRole("button", { name: /^Move up/ }));
                }
            });
            click("Check");
            return;
        }
        case "match": {
            for (const pair of exercise.pairs) {
                fireEvent.click(byText("button[aria-pressed]", plain(pair.left.en)));
                const rights = [...document.querySelectorAll<HTMLButtonElement>("button:not([aria-pressed])")];
                const right = rights.find(
                    button => !button.disabled && button.textContent?.replace(/\s+/g, " ").includes(plain(pair.right.en)),
                );
                if (!right) throw new Error(`No free partner "${pair.right.en}"`);
                fireEvent.click(right);
            }
            click("Check");
            return;
        }
    }
}

const exerciseLevels = ALL_LEVELS.flatMap(entry => (entry.level.kind === "exercise" ? [entry.level] : []));

describe("every exercise can be solved in the UI", () => {
    for (const level of exerciseLevels) {
        it(`${level.id} (${level.exercise.kind})`, async () => {
            const onSolved = vi.fn();
            solve(level, onSolved);
            await waitFor(() => expect(onSolved).toHaveBeenCalledTimes(1));
            expect(onSolved).toHaveBeenCalledWith(0);
        });
    }
});

function answerQuiz(level: QuizLevel, wrongFirst: boolean) {
    level.questions.forEach((question: Question, index) => {
        const right = new Set(correctIndexes(question));
        const target =
            wrongFirst && index === 0
                ? question.choices
                      .map((_, i) => i)
                      .filter(i => !right.has(i))
                      .slice(0, 1)
                : [...right];
        for (const choice of target) {
            const label = byText("label", plain(question.choices[choice]!.text.en));
            fireEvent.click(label.querySelector("input")!);
        }
        fireEvent.click(screen.getByRole("button", { name: "Check" }));
        fireEvent.click(
            screen.getByRole("button", { name: index === level.questions.length - 1 ? "See result" : "Next question" }),
        );
    });
}

describe("quizzes", () => {
    const quizzes = ALL_LEVELS.flatMap(entry => (entry.level.kind === "quiz" ? [entry.level] : []));
    for (const level of quizzes) {
        it(`${level.id}: all right is no mistakes, a wrong first answer is one`, () => {
            const perfect = vi.fn();
            render(wrap(<QuizView level={level} onSolved={perfect} />));
            answerQuiz(level, false);
            expect(perfect).toHaveBeenCalledWith(0);
            cleanup();

            const flawed = vi.fn();
            render(wrap(<QuizView level={level} onSolved={flawed} />));
            answerQuiz(level, true);
            expect(flawed).toHaveBeenCalledWith(1);
        });
    }
});

describe("a wrong attempt is not a solution", () => {
    const first = <K extends Exercise["kind"]>(kind: K) =>
        exerciseLevels.find(level => level.exercise.kind === kind)! as ExerciseLevel & { exercise: Extract<Exercise, { kind: K }> };

    it("wrong subnet answers are marked, counted and not accepted", () => {
        const level = first("subnet");
        const onSolved = vi.fn();
        render(wrap(<ExerciseSwitch level={level} onSolved={onSolved} />));
        fields().forEach(input => setValue(input, "1.2.3.4"));
        click("Check");
        expect(onSolved).not.toHaveBeenCalled();
        expect(screen.getByText("Attempts: 1")).toBeTruthy();
        expect(fields().some(input => input.getAttribute("aria-invalid") === "true")).toBe(true);
    });

    it("a lab is not solved by looking around", () => {
        const level = first("lab");
        const onSolved = vi.fn();
        render(wrap(<ExerciseSwitch level={level} onSolved={onSolved} />));
        type("show ip interface brief");
        type("no such command");
        expect(onSolved).not.toHaveBeenCalled();
        expect(document.body.textContent).toMatch(/Invalid input|Unknown command/);
    });

    it("the wrong root bridge is not accepted", () => {
        const level = first("stp");
        const network = buildNetwork(level.exercise.network);
        const answers = stpAnswers(network, level.exercise.vlan);
        const wrong = network.topology.devices.find(device => device.kind.includes("switch") && device.id !== answers.root)!;
        const onSolved = vi.fn();
        render(wrap(<ExerciseSwitch level={level} onSolved={onSolved} />));
        setValue(selects()[0]!, wrong.id);
        click("Check");
        expect(onSolved).not.toHaveBeenCalled();
    });
});

describe("english texts are what the tests look for", () => {
    it("has the labels the helpers rely on", () => {
        expect(en({ en: "A `b` **c**", de: "" })).toBe("A b c");
    });
});
