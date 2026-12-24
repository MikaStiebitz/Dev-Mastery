import { SHARED_LANGUAGE_EXPLICIT_KEY, SHARED_LANGUAGE_KEY } from "@mastery/i18n/createI18n";
import { loadCatalogs } from "@mastery/i18n/testing";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ExerciseSwitch } from "~/components/level/LevelPage";
import { QuizView } from "~/components/level/QuizView";
import { ALL_LEVELS, type Exercise, type ExerciseLevel, type Localized, type Question, type QuizLevel } from "~/content";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { correctIndexes, lpmAnswer, stpAnswers, vlsmPlan } from "~/lib/exercises";
import { parseCidr, parseIp, prefixToMask, formatIp, subnetFacts, toBinaryOctet } from "~/lib/net/ip";
import type { Language } from "~/lib/languages";
import { buildNetwork } from "~/lib/net/scenario";
import { catalogs } from "~/locales";
import type { TranslationKey } from "~/translations/en";

import { CODES, ownDigits, plain, shown, ui } from "./speak";

/** The language of the page under test. */
let language: Language = "en";

function speak(next: Language) {
    language = next;
    localStorage.setItem(SHARED_LANGUAGE_KEY, next);
    localStorage.setItem(SHARED_LANGUAGE_EXPLICIT_KEY, "1");
}

afterEach(() => {
    cleanup();
    speak("en");
});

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
    return loadCatalogs(catalogs);
});

const wrap = (ui: ReactNode) => <LanguageProvider>{ui}</LanguageProvider>;

const say = (text: Localized) => shown(text, language);
const t = (key: TranslationKey, values?: Record<string, string | number>) => ui(key, language, values);

/** The element with the least text around the wanted one: "Switch" must not find "Layer-3 switch". */
function byText(selector: string, text: string): HTMLElement {
    const words = (element: HTMLElement) => element.textContent?.replace(/\s+/g, " ").trim() ?? "";
    const hits = [...document.querySelectorAll<HTMLElement>(selector)].filter(element => words(element).includes(text));
    if (hits.length === 0) throw new Error(`No ${selector} contains "${text}"`);
    return hits.reduce((best, hit) => (words(hit).length <= words(best).length ? hit : best));
}

/** The typed-answer fields (AnswerField and selects), in order. */
const fields = () => [...document.querySelectorAll<HTMLInputElement>("input.gm-field")];
const selects = () => [...document.querySelectorAll<HTMLSelectElement>("select")];
const setValue = (input: HTMLInputElement | HTMLSelectElement, value: number | string) => fireEvent.change(input, { target: { value: String(value) } });
/** What the number pads of a phone can type. An iPhone's has no slash, minus or letter. */
const PADS: Record<string, RegExp> = { decimal: /^[\d.]*$/, numeric: /^\d*$/ };
/** Types an answer with the digits of the language's keyboard, if the keyboard a phone opens has all its signs. */
const typeIn = (input: HTMLInputElement, value: number | string) => {
    expect(String(value)).toMatch(PADS[input.getAttribute("inputmode") ?? ""] ?? /^/);
    setValue(input, ownDigits(String(value), language));
};
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

/** The console input of the open device tab. */
function terminalInput(): HTMLInputElement {
    const label = [...document.querySelectorAll("label")].find(element => element.querySelector(".sr-only")?.textContent === t("term.input"));
    if (!label) throw new Error("No console on screen");
    return label.querySelector("input")!;
}

function type(command: string) {
    const input = terminalInput();
    fireEvent.change(input, { target: { value: ownDigits(command, language) } });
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
                    typeIn(document.getElementById(`${device}-ip`) as HTMLInputElement, formatIp(cidr.ip));
                    typeIn(document.getElementById(`${device}-mask`) as HTMLInputElement, formatIp(prefixToMask(cidr.prefix)));
                    typeIn(document.getElementById(`${device}-gw`) as HTMLInputElement, setup.gateway ?? "");
                    typeIn(document.getElementById(`${device}-dns`) as HTMLInputElement, setup.dns ?? "");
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
                exercise.fields.forEach((field, index) => typeIn(inputs[index]!, answer[field]!));
                click(t("exercise.check"));
                if (round < exercise.rounds - 1) click(t("drill.next"));
            }
            return;
        }
        case "binary": {
            for (let round = 0; round < exercise.rounds; round++) {
                const shown = screen.getByTestId("binary-value").textContent!.trim();
                if (screen.queryByRole("group", { name: t("binary.bits") })) {
                    toBinaryOctet(Number(shown))
                        .split("")
                        .forEach((bit, position) => {
                            if (bit === "1") fireEvent.click(screen.getByRole("button", { name: t("binary.bit", { weight: String(2 ** (7 - position)) }) }));
                        });
                } else {
                    typeIn(fields()[0]!, parseInt(shown.replace(/\s/g, ""), 2));
                }
                click(t("exercise.check"));
            }
            return;
        }
        case "fill": {
            const inputs = fields();
            expect(inputs).toHaveLength(exercise.parts.length);
            exercise.parts.forEach((part, index) => typeIn(inputs[index]!, part.answer));
            click(t("exercise.check"));
            return;
        }
        case "vlsm": {
            const plan = vlsmPlan(exercise);
            exercise.needs.forEach((need, index) => typeIn(fields()[index]!, plan[need.id]!));
            click(t("exercise.check"));
            return;
        }
        case "lpm": {
            exercise.destinations.forEach((destination, index) => setValue(selects()[index]!, String(lpmAnswer(exercise, destination))));
            click(t("exercise.check"));
            return;
        }
        case "stp": {
            const network = buildNetwork(exercise.network);
            const answers = stpAnswers(network, exercise.vlan);
            setValue(selects()[0]!, answers.root);
            for (const [device, port] of Object.entries(answers.rootPorts)) {
                const select = screen.getByLabelText(t("stp.rootPort", { device: network.name(device) })) as HTMLSelectElement;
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
            click(t("exercise.check"));
            return;
        }
        case "order": {
            // Selection sort with the move buttons: bring each item to its place, from the top.
            exercise.items.forEach((item, target) => {
                for (let guard = 0; guard < 20; guard++) {
                    const rows = [...document.querySelectorAll("ol > li")];
                    const at = rows.findIndex(row => row.textContent?.replace(/\s+/g, " ").includes(say(item.text)));
                    if (at <= target) break;
                    fireEvent.click(within(rows[at] as HTMLElement).getByRole("button", { name: name => name.startsWith(t("order.up")) }));
                }
            });
            click(t("exercise.check"));
            return;
        }
        case "match": {
            for (const pair of exercise.pairs) {
                fireEvent.click(byText("button[aria-pressed]", say(pair.left)));
                fireEvent.click(byText("button:not([aria-pressed]):not(:disabled)", say(pair.right)));
            }
            click(t("exercise.check"));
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

const quizzes = ALL_LEVELS.flatMap(entry => (entry.level.kind === "quiz" ? [entry.level] : []));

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
            const label = byText("label", say(question.choices[choice]!.text));
            fireEvent.click(label.querySelector("input")!);
        }
        click(t("quiz.check"));
        click(t(index === level.questions.length - 1 ? "quiz.finish" : "quiz.next"));
    });
}

describe("quizzes", () => {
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

describe.each(CODES.filter(code => code !== "en"))("in %s", code => {
    const kinds = [...new Set(exerciseLevels.map(level => level.exercise.kind))];

    it.each(kinds)("a %s exercise can be solved, typed with the digits of the language", async kind => {
        speak(code);
        const onSolved = vi.fn();
        solve(exerciseLevels.find(level => level.exercise.kind === kind)!, onSolved);
        await waitFor(() => expect(onSolved).toHaveBeenCalledTimes(1));
        expect(onSolved).toHaveBeenCalledWith(0);
    });

    it("a quiz can be answered", () => {
        speak(code);
        const onSolved = vi.fn();
        render(wrap(<QuizView level={quizzes[0]!} onSolved={onSolved} />));
        answerQuiz(quizzes[0]!, false);
        expect(onSolved).toHaveBeenCalledWith(0);
    });
});

it("a match and an order count in the digits of the language", () => {
    const first = (kind: Exercise["kind"]) => exerciseLevels.find(level => level.exercise.kind === kind)!;
    speak("fa");
    render(wrap(<ExerciseSwitch level={first("match")} onSolved={vi.fn()} />));
    fireEvent.click(document.querySelectorAll("button[aria-pressed]")[1]!);
    expect(screen.getByRole("status").textContent).toMatch(/: ۲$/);
    cleanup();
    render(wrap(<ExerciseSwitch level={first("order")} onSolved={vi.fn()} />));
    const numbers = [...document.querySelectorAll("ol > li")].map(row => row.textContent![0]);
    expect(numbers.slice(0, 3)).toEqual(["۱", "۲", "۳"]);
});

describe("a wrong attempt is not a solution", () => {
    const first = <K extends Exercise["kind"]>(kind: K) =>
        exerciseLevels.find(level => level.exercise.kind === kind)! as ExerciseLevel & { exercise: Extract<Exercise, { kind: K }> };

    it("wrong subnet answers are marked, counted and not accepted", () => {
        const level = first("subnet");
        const onSolved = vi.fn();
        render(wrap(<ExerciseSwitch level={level} onSolved={onSolved} />));
        fields().forEach(input => setValue(input, "1.2.3.4"));
        click(t("exercise.check"));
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
        click(t("exercise.check"));
        expect(onSolved).not.toHaveBeenCalled();
    });
});

describe("the texts the tests look for", () => {
    it("come without their markup", () => {
        expect(plain("A `b` **c**")).toBe("A b c");
    });
});
