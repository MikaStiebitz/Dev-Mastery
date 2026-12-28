import { FileSystem } from "~/models/FileSystem";
import { GitRepository } from "~/models/GitRepository";
import { CommandProcessor } from "~/models/CommandProcessor";
import type { ProgressManager } from "~/models/ProgressManager";
import { normalizeCommandLine, splitCommandRespectingQuotes } from "~/commands/base/CommandParser";
import { didCommandFail } from "~/models/commandOutcome";
import { ScenarioBuilder } from "~/simulation/builder";
import { ghFailed, runGh } from "./gh";
import { GitHubPlatform } from "./platform";
import type { Text } from "./types";

/** The team repository every lesson plays in. */
export const REPO_URL = "https://github.com/lumo/shop.git";

/** Something a teammate did on GitHub, shown in the terminal and in the pull request. */
export interface Activity {
    author: string;
    text: Text;
}

export interface LessonCommand {
    command: string;
    failed: boolean;
    output: readonly string[];
}

export interface LessonState {
    repo: GitRepository;
    fs: FileSystem;
    github: GitHubPlatform;
    history: readonly LessonCommand[];
    facts: Readonly<Record<string, string>>;
}

export interface Hint {
    key: string;
    /** Commands or YAML to go with it; never translated. */
    code?: string;
}

export interface Lesson {
    id: string;
    part: "github" | "actions";
    free: boolean;
    /** Build the team's repository and GitHub page. */
    setup: (builder: LessonBuilder) => void;
    goals: { id: string; check: (state: LessonState) => boolean }[];
    /** Teammates answering what the player did; each happens once. */
    reactions?: { id: string; when: (state: LessonState) => boolean; apply: (state: LessonState) => Activity }[];
    /** Ways to get it badly wrong; the lesson then has to be restarted. */
    failures?: { id: string; when: (state: LessonState) => boolean }[];
    hints: Hint[];
    /** A file or snippet the lesson is about, shown with the explanation. */
    example?: string;
}

export class LessonBuilder extends ScenarioBuilder {
    constructor(
        fs: FileSystem,
        repo: GitRepository,
        processor: CommandProcessor,
        readonly github: GitHubPlatform,
    ) {
        super(fs, repo, processor);
    }

    /**
     * GitHub notices what has been pushed so far: workflows on it have already run, and nothing
     * before this point counts as the player's doing.
     */
    live(): this {
        this.github.settle();
        return this;
    }

    /** Run the workflows for everything on the server, as if it had just been pushed. */
    ran(): this {
        this.github.sync();
        return this;
    }
}

export type LessonStatus = "playing" | "solved" | "failed";

export interface LessonUpdate {
    activity: Activity[];
    status: LessonStatus;
    failureId: string | null;
}

/**
 * One sitting at a lesson: the local clone, the GitHub side, and the judging. Pure and synchronous,
 * like the colleague simulation, so every lesson is played through in a unit test.
 */
export class LessonSession {
    readonly fileSystem = new FileSystem();
    readonly gitRepository = new GitRepository(this.fileSystem);
    readonly commandProcessor: CommandProcessor;
    readonly github: GitHubPlatform;
    readonly scrollback: readonly string[];

    private readonly facts: Record<string, string>;
    private readonly history: LessonCommand[] = [];
    private readonly fired = new Set<string>();
    private currentStatus: LessonStatus = "playing";
    private failureId: string | null = null;
    private hints = 0;

    constructor(
        readonly lesson: Lesson,
        progressManager: ProgressManager,
        private readonly translate: (value: Text) => string = value => ("raw" in value ? value.raw : value.key),
    ) {
        this.commandProcessor = new CommandProcessor(this.fileSystem, this.gitRepository, progressManager);
        this.github = new GitHubPlatform(this.gitRepository, REPO_URL);
        const builder = new LessonBuilder(this.fileSystem, this.gitRepository, this.commandProcessor, this.github);
        lesson.setup(builder);
        this.facts = { ...builder.facts };
        this.scrollback = [...builder.scrollback];
        this.commandProcessor.setCurrentDirectory("/");
    }

    get status(): LessonStatus {
        return this.currentStatus;
    }

    get failure(): string | null {
        return this.failureId;
    }

    get hintsShown(): number {
        return this.hints;
    }

    hint(): void {
        this.hints = Math.min(this.lesson.hints.length, this.hints + 1);
    }

    goals(): { id: string; done: boolean }[] {
        // A solved lesson stays solved: what the player tries afterwards does not untick it.
        return this.lesson.goals.map(goal => ({
            id: goal.id,
            done: this.currentStatus === "solved" || safe(() => goal.check(this.state())),
        }));
    }

    /** Run one command, `git …`, `gh …` or a shell command, and judge what it did. */
    run(typed: string): { output: string[]; update: LessonUpdate } {
        const command = normalizeCommandLine(typed).trim();
        const words = splitCommandRespectingQuotes(command);
        const isGh = words[0]?.toLowerCase() === "gh";
        let output: string[];
        if (isGh) {
            output = runGh(
                {
                    platform: this.github,
                    branch: this.gitRepository.getBranchName(),
                    text: this.translate,
                    git: line => this.commandProcessor.processCommand(line),
                },
                words.slice(1),
            );
        } else {
            const refused = this.refusedPush(words);
            output = refused ?? this.commandProcessor.processCommand(command);
        }
        const failed = isGh ? ghFailed(output) : didCommandFail(output, command);
        this.history.push({ command, failed, output });
        this.github.sync();
        return { output, update: this.judge() };
    }

    /** A push GitHub turns down because of who pushes, which the Git engine knows nothing about. */
    private refusedPush(words: string[]): string[] | null {
        if (words[0] !== "git" || words[1] !== "push") return null;
        const branch = this.gitRepository.getBranchName();
        const remote =
            words.slice(2).find(word => !word.startsWith("-")) ??
            (branch ? this.gitRepository.getUpstream(branch)?.remote : undefined);
        const url = remote === undefined ? undefined : this.gitRepository.getRemotes()[remote];
        return url === undefined ? null : this.github.pushRefusal(url);
    }

    /** A file was saved, or an editor or hunk picker finished something. */
    afterEdit(): LessonUpdate {
        this.github.sync();
        return this.judge();
    }

    private state(): LessonState {
        return {
            repo: this.gitRepository,
            fs: this.fileSystem,
            github: this.github,
            history: this.history,
            facts: this.facts,
        };
    }

    private judge(): LessonUpdate {
        const activity: Activity[] = [];
        if (this.currentStatus === "playing") {
            const state = this.state();
            const failure = this.lesson.failures?.find(f => safe(() => f.when(state)));
            if (failure) {
                this.currentStatus = "failed";
                this.failureId = failure.id;
            } else {
                for (const reaction of this.lesson.reactions ?? []) {
                    if (this.fired.has(reaction.id) || !safe(() => reaction.when(state))) continue;
                    this.fired.add(reaction.id);
                    activity.push(reaction.apply(state));
                    this.github.sync();
                }
                if (this.lesson.goals.every(goal => safe(() => goal.check(state)))) this.currentStatus = "solved";
            }
        }
        return { activity, status: this.currentStatus, failureId: this.failureId };
    }
}

/** A check that throws is not met: players can leave the repository in shapes no author pictured. */
function safe(check: () => boolean): boolean {
    try {
        return check() === true;
    } catch {
        return false;
    }
}
