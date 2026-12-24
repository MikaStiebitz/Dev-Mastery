# Translating Agentic Mastery

The app teaches how to work with AI: prompting for beginners, coding agents for developers, then MCP, skills and
orchestration, and a toolbox course about the agents, servers and plugins people use. There are lessons, quizzes and
exercises (rewrite a prompt, build a file, spot the risk, order, match), a directory, presets, a cheat sheet, news and
exams. Tone: a calm colleague who has done this before. Short sentences, no hype, no fear.

## Markup

- Only `` `code` `` and `**bold**`, also inside the example prompts. No `*italic*`, no links, no HTML.
- Shown plain, so add no marks: titles, course and level summaries, achievements, callout titles, the certificate,
  the share card and every text from `src/translations`.
- `{count}`, `{course}` and `⟦0⟧` are values. In `src/lib/builders.ts` they are names from the learner's file.

## The rewrite exercises: texts that are graded

Five exercises (`rewrite-summary`, `rewrite-bug-report`, `rewrite-plan-ready-task`, `subagent-brief-rewrite`,
`toolbox-rewrite-browser-check`) send the learner's prompt through rules in `src/content/rubrics.ts` and
`src/content/rubricPatterns/`. The same rules read your translation of two texts, and `content.test.ts` checks both:

- `weak` (`Make a summary of this report.`) must stay vague and fail. Do not improve it.
- `model` must meet every check. Say each thing the English model says, and do not shorten it.

A translation of both that passes is the first `good` entry and the `weak` entry in `src/test/rubric/<language>.ts`.
Use those texts. If you write another model and a check fails although the sentence is good, the rule is too narrow:
report it instead of bending the sentence.

The model speaks to an assistant, so it uses the plain imperative, also where the app says شما or आप to the learner.
"You may write in any of this app's languages" is true: the rules read all seven, whatever the page is in.

## Stays English

- Everything that ends up in a file or a terminal: code blocks, presets, commands, paths, field names, tool and event
  names (`PreToolUse`), permission modes (`plan`), and the `description:` lines of skills. Quotes of such lines in an
  explanation stay English too, for example "Drafts release notes from merged pull requests. Use when …".
- Product names, and MCP, LLM, API, CLI, IDE, CI, JSON, SKILL.md, stdio, Streamable HTTP.
- Terms people in the field say in English: prompt, token, agent, commit, diff, branch, sandbox, hook, skill, plugin.
  Decide once per term with `docs/translation-glossary/` and keep it: quiz answers repeat the words of the lessons.
- The MCP words Host, Client, Server, Tool, Resource, Prompt are names of roles. Give each one word and use the same
  one in the lesson, the match exercise and the exam. The context "MCP role" or "MCP primitive" marks them.
- News summaries exist in English and German only. Other languages show them in English inside a translated page.

## Texts that belong together

- "The Directory tab" (`src/content/toolbox.ts`, twice) is the menu entry `nav.directory`.
- "Finish the Beginner course." and the other achievements name courses. The titles are in `src/content/index.ts` order:
  Prompting basics (Beginner), Agentic coding (Advanced), MCP, skills and orchestration (Pro), The agent toolbox.
  Beginner, Advanced and Pro are the words of `tier.*` in the shared texts. Pro is also the paid plan.
- The certificate is one sentence over four lines: `certificate.awardedTo`, the name, `certificate.completed`,
  `certificate.in`. If your verb comes last, let `certificate.completed` end with a colon.
- `home.session.*` is a small terminal scene: two speakers (`you`, `agent`), one line each, few words.
- `lesson.weak` and `lesson.good` head every pair of example prompts. The weak one is weak on purpose.
- `spot.*`: the learner marks dangerous steps. The step texts must not give the answer away.
- Options of one question, items of one exercise and both sides of a match must differ. A test checks.

## Room

- The two cheat sheet lines in the code box ("goal → act → …", "Input: …") may have 80 characters, on one line.
- The first column of a table is a label: one to three words. `nav.*`, `home.session.*` and `share.card.*` are short.
