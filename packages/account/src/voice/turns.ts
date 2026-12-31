/**
 * Whose turn it is in a conversation by voice, judged by words alone: is what the microphone hears the
 * learner, or the tutor's own voice from the loudspeaker? Is it an interruption, or just an "aha"? Has the
 * learner finished, or are they looking for the next word?
 *
 * The word lists mix all languages on purpose. A word that means something else in another language only makes
 * the tutor wait a second longer.
 */

const list = (words: string) => new Set(words.split(/\s+/));

/** "Stop", "wait a moment": the tutor falls silent and listens, but there is nothing to answer. */
const WAIT = list(
    `stop stopp halt warte wart moment sekunde wait hold para espera alto momento attends attendez arrête aspetta
    fermo wacht czekaj stój bekle dur dakika saniye стоп подожди погоди чекай зачекай قف انتظر توقف صبر وایسا
    спри изчакай počkej počkejte vent stands περίμενε oota odota pysähdy čekaj stani várj állj
    tunggu berhenti palauk sustok pagaidi apstājies stenna așteaptă oprește počkaj počkajte počakaj vänta stanna đợi dừng
    रुको रुकिए ठहरो रुकें 待って 待って下さい ストップ 잠깐 잠깐만 멈춰 等等 等一下 停`,
);
/** What may stand around such a word without changing it. */
const AROUND = list(
    "mal bitte kurz eine einen ein please a on one second minute un une una um bir por favor lütfen کن",
);

/** Sounds of listening. They do not interrupt anybody. */
const LISTENING = list(
    `ja jo mhm hm hmm mm aha ah oh ach so achso ok okay oke genau klar gut stimmt verstehe super cool alles yes yeah
    yep right sure i see got it uh huh sí si vale claro ya entiendo bien oui d'accord certo capito tak dobrze sim
    entendi tá evet tamam anladım peki да ага угу понятно так نعم طيب أجل بله آره باشه اوکی हाँ ठीक है अच्छा जी
    добре ano jasně jo fint ναι εντάξει jah selge joo selvä da razumijem igen értem iya baik taip supratau jā skaidrs
    iva bine înțeleg áno rozumiem razumem precis okej vâng rồi
    はい うん ええ 네 예 응 嗯 对 好 好的`,
);

/** Nobody ends a sentence on these: there is more to come. */
const OPEN_END = list(
    `und oder aber weil dass wenn also äh ähm öh der die ein eine einen einem dem den für von im wie ob and or but
    because if um uh the a an with for of to like y o pero porque que entonces eh el la un una con de en et ou mais
    parce alors euh le une avec pour e ma perché che se allora il per di maar omdat dus het een met voor van i lub
    ale bo że jeśli więc z mas então com ve veya ama çünkü eğer yani şey ile için и или но если ну э і або але бо
    якщо و أو لكن لأن إذا يعني یا ولی چون که اگر یعنی با برای और या लेकिन क्योंकि कि अगर तो मतलब`,
);

const WORD =
    /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]|[\p{L}\p{N}](?:[\p{L}\p{M}\p{N}'’\u200c]*[\p{L}\p{M}\p{N}])?/gu;

/** The words of a text, in lower case. Chinese and Japanese put no spaces, so there each sign counts. */
export const wordsOf = (text: string): string[] => text.toLowerCase().match(WORD) ?? [];

/** The text without its first `count` words. */
export function afterWords(text: string, count: number): string {
    if (count <= 0) return text.trim();
    const next = [...text.matchAll(WORD)][count];
    return next ? text.slice(next.index).trim() : "";
}

const every = (words: readonly string[], set: ReadonlySet<string>) => words.every(word => set.has(word));

/** Nothing but "stop" or "wait a moment". */
export function isOnlyWait(text: string): boolean {
    const words = wordsOf(text);
    if (!words.length) return false;
    return (
        WAIT.has(words.join("")) ||
        (words.some(word => WAIT.has(word)) && words.every(w => WAIT.has(w) || AROUND.has(w)))
    );
}

/**
 * What the learner said, without the tutor's own voice at the front. Echo cancellation takes most of it away
 * before anybody listens; this catches the rest. `said` is what the tutor said lately. The recognition
 * mishears some of an echo as well, so one word in five may differ.
 *
 * `strict` is for while the tutor speaks: there even a word or two of its text is taken for an echo. In the
 * learner's own turn they are more likely an answer ("Is it a pointer or a copy?" "A pointer").
 */
export function withoutEcho(heard: string, said: string, strict = true): string {
    const words = wordsOf(heard);
    const tutor = wordsOf(said);
    if (!words.length || !tutor.length) return heard.trim();
    // Edit distance of every beginning of `words` to the best matching stretch of `tutor`.
    let row = new Array<number>(tutor.length + 1).fill(0);
    let echo = 0;
    let before = 0;
    for (let i = 1; i <= words.length; i += 1) {
        const next = [i];
        for (let j = 1; j <= tutor.length; j += 1)
            next[j] = Math.min(row[j - 1]! + (words[i - 1] === tutor[j - 1] ? 0 : 1), row[j]! + 1, next[j - 1]! + 1);
        row = next;
        const errors = Math.min(...row);
        const all = i === words.length;
        // An echo ends with a word that fits. One that does not is where the learner begins.
        if (errors <= Math.floor(i / 5) && (all || errors === before) && (i >= 4 || (strict && (all || i === 3))))
            echo = i;
        before = errors;
    }
    return afterWords(heard, echo);
}

/** Is this the learner taking the word? `final`: the recognition is sure of it. */
export function isInterruption(text: string, final: boolean): boolean {
    const words = wordsOf(text);
    if (!words.length) return false;
    if (isOnlyWait(text)) return true;
    if (every(words, LISTENING) || LISTENING.has(words.join(""))) return false;
    return final || words.length >= 2;
}

/** How long a silence ends the learner's turn, in milliseconds. */
export function pauseAfter(text: string, final: boolean, patience = 1): number {
    const words = wordsOf(text);
    const open = /[,:–-]\s*$|(\.\.\.|…)\s*$/.test(text) || OPEN_END.has(words.at(-1) ?? "");
    const pause = open ? 2200 : words.length < 2 ? 1300 : final ? 700 : 1300;
    return pause * patience;
}
