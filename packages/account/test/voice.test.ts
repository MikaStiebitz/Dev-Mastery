import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { pickBrowserVoice, voiceScore } from "../src/voice/browserVoice";
import { detectLanguage, GREETINGS, SPOKEN_LANGUAGES } from "../src/voice/languages";
import { resetVoiceSettingsForTests, updateVoiceSettings, voiceSettings } from "../src/voice/settings";
import { kokoro, supertonic, parakeetUnderstands, utterances } from "../src/voice/naturalVoice";
import { createSpeaker, stopSpeaking, speechModel } from "../src/voice/speaker";
import { SentenceCutter, speakableText, speechChunks } from "../src/voice/text";

/** What the tutor says aloud: in which voice, in which language, and cut into which sentences. */

type Listener = ((event?: unknown) => void) | null;

interface FakeUtterance {
    text: string;
    lang: string;
    rate: number;
    voice: { name: string } | null;
    onstart: Listener;
    onend: Listener;
    onerror: Listener;
}

const voice = (name: string, lang: string, localService = true, voiceURI = name) =>
    ({ name, lang, localService, voiceURI, default: false }) as SpeechSynthesisVoice;

/** The voices Chrome lists on a German Mac, in its order. */
const MAC = [
    voice("Anna", "de-DE"),
    voice("Eddy (Deutsch (Deutschland))", "de-DE"),
    voice("Grandma (Deutsch (Deutschland))", "de-DE"),
    voice("Samantha", "en-US"),
    voice("Google Deutsch", "de-DE", false),
    voice("Google US English", "en-US", false),
];

function fakeSynth(voices: SpeechSynthesisVoice[] = MAC) {
    const spoken: FakeUtterance[] = [];
    const synth = {
        speaking: false,
        pending: false,
        getVoices: () => voices,
        resume: () => {},
        cancel: () => {
            for (const utterance of spoken.splice(0)) utterance.onerror?.({ error: "interrupted" });
        },
        speak: (utterance: FakeUtterance) => spoken.push(utterance),
    };
    vi.stubGlobal("speechSynthesis", synth);
    vi.stubGlobal(
        "SpeechSynthesisUtterance",
        class {
            lang = "";
            rate = 1;
            voice = null;
            volume = 1;
            onstart: Listener = null;
            onend: Listener = null;
            onerror: Listener = null;
            constructor(public text: string) {}
        },
    );
    return spoken;
}

beforeEach(() => {
    window.localStorage.clear();
    resetVoiceSettingsForTests();
});
afterEach(() => {
    stopSpeaking();
    vi.unstubAllGlobals();
});

describe("choosing a browser voice", () => {
    it("prefers natural ones to the robotic ones listed first", () => {
        fakeSynth();
        expect(pickBrowserVoice("de")?.name).toBe("Google Deutsch");
        fakeSynth([
            voice("Microsoft Hedda - German (Germany)", "de-DE"),
            voice("Microsoft Katja Online (Natural) - German (Germany)", "de-DE", false),
            voice("Google Deutsch", "de-DE", false),
        ]);
        expect(pickBrowserVoice("de")?.name).toContain("Katja");
        fakeSynth([
            voice("Anna", "de-DE", true, "com.apple.voice.compact.de-DE.Anna"),
            voice("Eddy", "de-DE", true, "com.apple.eloquence.de-DE.Eddy"),
            voice("Petra", "de-DE", true, "com.apple.voice.premium.de-DE.Petra"),
        ]);
        expect(pickBrowserVoice("de")?.name).toBe("Petra");
    });

    it("takes the learner's pick, stays in the language, and has none for a language without voices", () => {
        fakeSynth();
        expect(pickBrowserVoice("de", "Anna")?.name).toBe("Anna");
        expect(pickBrowserVoice("de", "Samantha")?.name).toBe("Google Deutsch");
        expect(pickBrowserVoice("fa")).toBeUndefined();
        // Another region is better than nothing, but only then.
        fakeSynth([voice("Google UK English", "en-GB", false), voice("Google US English", "en-US", false)]);
        expect(pickBrowserVoice("en")?.lang).toBe("en-US");
    });

    it("never likes a joke voice", () => {
        for (const name of ["Zarvox", "Bad News", "Grandpa (Englisch (USA))", "Flo (Deutsch (Deutschland))"]) {
            expect(voiceScore(voice(name, "en-US"))).toBeLessThan(0);
        }
        expect(voiceScore(voice("Florian", "de-DE"))).toBeGreaterThan(0);
    });
});

describe("finding out the language of an answer", () => {
    it("hears German on the English site, technical English and all", () => {
        expect(detectLanguage("Ein Commit ist ein Snapshot, und HEAD zeigt auf den Branch.", "en")).toBe("de");
        expect(detectLanguage("What does `git status` tell you, and why is the file red?", "de")).toBe("en");
        expect(detectLanguage("Un commit es una instantánea de tu proyecto.", "en")).toBe("es");
        expect(detectLanguage("Um commit é uma foto do seu projeto, e não um arquivo.", "en")).toBe("pt");
        expect(detectLanguage("کامیت یک عکس فوری از پروژهٔ توست.", "en")).toBe("fa");
        expect(detectLanguage("कमिट आपके प्रोजेक्ट की तस्वीर है।", "en")).toBe("hi");
    });

    it("stays with the app's language when there is little to go by", () => {
        expect(detectLanguage("git rebase --continue", "de")).toBe("de");
        expect(detectLanguage("Genau!", "pt-BR")).toBe("pt-BR");
        expect(detectLanguage("```\nthe and is not for you\n```", "de")).toBe("de");
    });
});

describe("cutting an answer into sentences", () => {
    const stream = (text: string, step = 7) => {
        const cutter = new SentenceCutter();
        const out: string[] = [];
        for (let i = 0; i < text.length; i += step) out.push(...cutter.push(text.slice(i, i + step)));
        return [...out, ...cutter.finish()];
    };

    it("says the first sentence before the second is written", () => {
        const cutter = new SentenceCutter();
        expect(cutter.push("Ein Branch ist ein Zeiger. Er wa")).toEqual(["Ein Branch ist ein Zeiger."]);
        expect(cutter.push("ndert mit")).toEqual([]);
        expect(cutter.finish()).toEqual(["Er wandert mit"]);
    });

    it("does not stop at abbreviations, numbers and file names", () => {
        expect(stream("Nimm z. B. git log. Das sind ca. 3 Zeilen in README.md hier. Ok?")).toEqual([
            "Nimm z. B. git log.",
            "Das sind ca. 3 Zeilen in README.md hier.",
            "Ok?",
        ]);
    });

    it("leaves code blocks and Markdown out, at any place the stream breaks", () => {
        const text =
            "**So geht es:**\n\n```bash\ngit add . && git commit\n```\n\n- Erst `add`\n- Dann [commit](/git/x)\n";
        for (const step of [1, 2, 3, 5, 200]) {
            expect(stream(text, step)).toEqual(["So geht es:", "Erst add", "Dann commit"]);
        }
        expect(speakableText("Nutze `snake_case` und **fett**.")).toBe("Nutze snake case und fett.");
    });

    it("cuts very long sentences, which Chrome would otherwise swallow", () => {
        const sentence = "This is a sentence that is about sixty characters long, roughly. ";
        const parts = speechChunks(sentence.repeat(8));
        expect(parts.length).toBeGreaterThan(2);
        for (const part of parts) expect(part.length).toBeLessThanOrEqual(180);
        expect(parts.join(" ")).toBe(sentence.repeat(8).trim());
        const long = speechChunks("word ".repeat(100));
        for (const part of long) expect(part.length).toBeLessThanOrEqual(180);
        expect(long.join(" ").split(" ").length).toBe(100);
        expect(speechChunks("")).toEqual([]);
    });
});

describe("speaking with the browser's voice", () => {
    it("starts while the answer is still coming, and each sentence gets the voice of its language", () => {
        const spoken = fakeSynth();
        const said: string[] = [];
        const onEnd = vi.fn();
        const speaker = createSpeaker("en", { onSentence: text => said.push(text), onEnd })!;
        speaker.push("Ein Commit ist ein Bild von deinem Projekt. Was ");
        expect(spoken.map(({ text, lang }) => [text, lang])).toEqual([
            ["Ein Commit ist ein Bild von deinem Projekt.", "de-DE"],
        ]);
        expect(spoken[0]!.voice?.name).toBe("Google Deutsch");
        spoken[0]!.onstart?.();
        expect(said).toEqual(["Ein Commit ist ein Bild von deinem Projekt."]);
        spoken[0]!.onend?.();
        // Everything so far was said, but the answer goes on.
        expect(onEnd).not.toHaveBeenCalled();
        speaker.push("ist ein Branch?");
        speaker.finish();
        expect(spoken).toHaveLength(2);
        expect(spoken[1]!.lang).toBe("de-DE");
        spoken[1]!.onend?.();
        expect(onEnd).toHaveBeenCalledTimes(1);
        expect(onEnd).toHaveBeenCalledWith(true);
    });

    it("reports not finished when stopped, so the conversation does not start listening", () => {
        fakeSynth();
        const onEnd = vi.fn();
        const speaker = createSpeaker("en", { onEnd })!;
        speaker.push("Hello there. How are you?");
        speaker.finish();
        stopSpeaking();
        expect(onEnd).toHaveBeenCalledTimes(1);
        expect(onEnd).toHaveBeenCalledWith(false);
    });

    it("ends at once when there is nothing to say, and reads one answer at a time", () => {
        fakeSynth();
        const first = vi.fn();
        const second = vi.fn();
        createSpeaker("en", { onEnd: first })!.push("First answer. ");
        const speaker = createSpeaker("en", { onEnd: second })!;
        expect(first).toHaveBeenCalledWith(false);
        speaker.push("```\ncode only\n```");
        speaker.finish();
        expect(second).toHaveBeenCalledWith(true);
    });

    it("speaks at the learner's speed", () => {
        const spoken = fakeSynth();
        updateVoiceSettings({ rate: 1.3 });
        const speaker = createSpeaker("en", { onEnd: () => {} })!;
        speaker.push("This is quick. ");
        expect(spoken[0]!.rate).toBe(1.3);
        expect(voiceSettings().rate).toBe(1.3);
    });
});

describe("voice settings", () => {
    it("survive a reload, and nonsense in the storage does not", () => {
        updateVoiceSettings({ listen: "de", browserVoices: { de: "Anna" }, naturalVoice: 5 });
        resetVoiceSettingsForTests();
        expect(voiceSettings()).toMatchObject({ listen: "de", browserVoices: { de: "Anna" }, naturalVoice: 5 });
        window.localStorage.setItem("dev-mastery-voice", '{"engine":"loud","rate":99,"naturalVoice":-3,"listen":7}');
        resetVoiceSettingsForTests();
        expect(voiceSettings()).toEqual({
            engine: "browser",
            naturalVoice: 0,
            kokoroVoice: 0,
            parakeet: false,
            browserVoices: {},
            rate: 1,
            listen: null,
            offerDeclined: false,
        });
    });
});

it("greets in every language on offer, and recognises it", () => {
    for (const [code] of SPOKEN_LANGUAGES) expect(detectLanguage(GREETINGS[code]!, code)).toBe(code);
});

it("remembers local recognition and routes speech to a compatible model", () => {
    updateVoiceSettings({ engine: "kokoro", kokoroVoice: 2, parakeet: true });
    resetVoiceSettingsForTests();
    expect(voiceSettings()).toMatchObject({ engine: "kokoro", kokoroVoice: 2, parakeet: true });
    expect(speechModel("en-GB")).toBe(kokoro);
    expect(speechModel("zh-CN")).toBe(kokoro);
    expect(speechModel("de-AT")).toBe(supertonic);
    expect(speechModel("fa")).toBeNull();
    expect(parakeetUnderstands("de-CH")).toBe(true);
    expect(parakeetUnderstands("tr")).toBe(false);
    expect(SPOKEN_LANGUAGES.filter(([code]) => parakeetUnderstands(code))).toHaveLength(25);
});

it("removes long silences and separates a long interview answer only at a pause", () => {
    const samples = new Float32Array(24 * 16000);
    expect(utterances(samples)).toEqual([]);
    samples.fill(0.03, 4 * 16000, 17 * 16000);
    samples.fill(0.04, 18 * 16000, 22 * 16000);
    const clips = utterances(samples);
    expect(clips.map(clip => clip.length)).toEqual([13 * 16000 + 6400, 4 * 16000 + 6400]);
    expect(clips[0]![3200]).toBeCloseTo(0.24);
});
