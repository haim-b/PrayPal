/**
 * Marks every kamatz katan ("o", as in חׇכְמָה) in the texts with its own character, U+05C7, which the app's prayer font
 * draws with a longer stem. Nothing else in the texts changes, and one character replaces one, so their lengths stay.
 *
 *   npm run kamatz-katan   (from web/; needs network the first time)
 *
 * Run it after importing or editing any text. Running it again changes nothing.
 *
 * Where the marks come from, in order:
 *  1. The phrases and words decided by hand, in `kamatz-katan-words.ts`.
 *  2. Sefaria's "Miqra according to the Masorah" (CC BY-SA), which marks kamatz katan throughout the Tanakh. The Torah,
 *     Tehillim and Eicha are matched to it chapter by chapter; elsewhere a word is marked as the Tanakh has it, unless
 *     the Tanakh has it both ways.
 *  3. Marks a text already has (some come with Wikisource's texts) are kept.
 * A word that could have a kamatz katan and that none of these decides is listed as undecided, for the hand-made list.
 *
 * Output: the text files, and `kamatz-katan-report.md` (not committed), which lists the words changed since the last
 * commit.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOUBTFUL, KATAN, PHRASES, REGULAR } from './kamatz-katan-words';
import { decodeEntities } from './wikisource';

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const textsDir = 'packages/content/src/texts';
const cacheDir = resolve(webRoot, 'node_modules/.cache/kamatz-katan');
const reportPath = resolve(webRoot, 'kamatz-katan-report.md');

const VERSION = 'Miqra according to the Masorah';
const USER_AGENT = 'PrayPal-text-import/1.0 (https://github.com/haim-b/PrayPal)';

const KAMATZ = '\u05B8';
const KAMATZ_KATAN = '\u05C7';

const TORAH = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy'];
const TANAKH = [
    ...TORAH,
    ...['Joshua', 'Judges', 'I Samuel', 'II Samuel', 'I Kings', 'II Kings', 'Isaiah', 'Jeremiah', 'Ezekiel'],
    ...['Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi'],
    ...['Psalms', 'Proverbs', 'Job', 'Song of Songs', 'Ruth', 'Lamentations', 'Ecclesiastes', 'Esther', 'Daniel', 'Ezra', 'Nehemiah'],
    ...['I Chronicles', 'II Chronicles'],
];

interface TextFile {
    name: string;
    title: string;
    /** For a text that is a book of the Tanakh: the key of each chapter, or of a part of one (Psalm 119). */
    chapterKey?: RegExp;
}

const FILES: readonly TextFile[] = [
    { name: 'PrayersSfard', title: 'Sfard' },
    { name: 'PrayersAshkenaz', title: 'Ashkenaz' },
    { name: 'PrayersEdotMizrach', title: 'Edot HaMizrach' },
    { name: 'PrayersBaladi', title: 'Baladi' },
    { name: 'Psalms', title: 'Tehillim', chapterKey: /^Psalm(\d+)(?:_\d+)?$/ },
    ...TORAH.map((name) => ({ name, title: name, chapterKey: /^Chapter(\d+)$/ })),
    { name: 'Lamentations', title: 'Eicha', chapterKey: /^Chapter(\d+)$/ },
    // The readings and haftarot of the fasts, among the app's strings.
    { name: 'AppResources', title: 'Fast-day readings' },
    { name: 'Slichot', title: 'Slichot' },
    { name: 'Kinnot', title: 'Kinnot' },
    { name: 'Books', title: 'Iggeret HaRamban' },
];

/** A letter, or one that has a point built into it (U+FB1D-U+FB4F, such as a vav with its holam). */
const LETTER = '[\u05D0-\u05EA\uFB1D-\uFB4F]';
/** Points and cantillation, and the joiners some texts have inside words. Not the maqaf, paseq and sof pasuk. */
const MARK = '[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7\u034F\u200D]';
const WORD = new RegExp(`${LETTER}(?:${LETTER}|${MARK})*`, 'g');
const LETTERS = new RegExp(`(${LETTER})(${MARK}*)`, 'g');

interface Letter {
    letter: string;
    /** The points, sorted, with a plain kamatz for either kind. */
    points: string;
    isKatan: boolean;
}

function toLetters(word: string): Letter[] {
    return [...word.matchAll(LETTERS)].map(([whole, , marks]) => {
        const [letter, ...points] = whole.normalize('NFD');
        const plain = points
            .join('')
            .replace(/[^\u05B0-\u05BC\u05C1\u05C2\u05C7]/g, '')
            .replace(/\u05BA/g, '\u05B9')
            .replaceAll(KAMATZ_KATAN, KAMATZ);
        return { letter, points: [...new Set(plain)].sort().join(''), isKatan: marks.includes(KAMATZ_KATAN) };
    });
}

/** The word without cantillation and without the difference between the two kinds of kamatz. */
const toKey = (word: string): string =>
    toLetters(word)
        .map((l) => l.letter + l.points)
        .join('');

/** The word without cantillation, its points in one order, as `marksOf` has its kamatz letters. */
const toMarked = (word: string): string =>
    toLetters(word)
        .map((l) => l.letter + (l.isKatan ? l.points.replace(KAMATZ, KAMATZ_KATAN) : l.points))
        .join('');

/** Which letters have a kamatz katan: "1" or "0" for each letter. */
const marksOf = (word: string): string =>
    toLetters(word)
        .map((l) => (l.isKatan ? '1' : '0'))
        .join('');

function applyMarks(word: string, marks: string): string {
    let i = 0;
    return word.replace(LETTERS, (match) => {
        const isKatan = marks[i++] === '1';
        return isKatan ? match.replace(KAMATZ, KAMATZ_KATAN) : match.replace(KAMATZ_KATAN, KAMATZ);
    });
}

const wordsOf = (text: string): string[] => text.match(WORD) ?? [];

/** Whether a word has a kamatz in a place where it could be katan, by the rules of syllables (the stress isn't known). */
function couldHaveKatan(word: string): boolean {
    const letters = toLetters(word);
    return letters.some(({ points }, i) => {
        if (!points.includes(KAMATZ)) {
            return false;
        }
        const next = letters[i + 1];
        if (!next) {
            return false;
        }
        // Before a sheva, a dagesh or a chataf kamatz.
        const isLast = i === letters.length - 2;
        if (isLast && /[הך]/.test(next.letter)) {
            // "Her" (הּ) and "your" (ךְ), which are stressed.
            return false;
        }
        if (/[\u05B0\u05B3]/.test(next.points) || (next.points.includes('\u05BC') && next.letter !== 'ו')) {
            return true;
        }
        // Closed by the word's last letter: only short words, joined to the next one (כׇּל, רׇב), can be katan.
        return isLast && next.points === '' && !/[אהוי]/.test(next.letter) && (letters.length === 2 || next.letter === 'ל');
    });
}

// --- The Tanakh ---

async function fetchBook(book: string): Promise<string[]> {
    const path = resolve(cacheDir, `${book}.json`);
    if (existsSync(path)) {
        return JSON.parse(readFileSync(path, 'utf8')) as string[];
    }

    const url = `https://www.sefaria.org/api/v3/texts/${encodeURIComponent(book)}?version=${encodeURIComponent(`hebrew|${VERSION}`)}`;
    for (let attempt = 1; ; attempt++) {
        try {
            const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
            const json = (await response.json()) as { versions: { versionTitle: string; text: string[][] }[] };
            const version = json.versions.find((v) => v.versionTitle === VERSION);
            if (!version) {
                throw new Error(`no version "${VERSION}"`);
            }
            const chapters = version.text.map((chapter) =>
                decodeEntities(
                    chapter
                        .join(' ')
                        .replace(/<[^>]+>/g, '')
                        .replace(/&thinsp;/g, ' '),
                ),
            );
            mkdirSync(cacheDir, { recursive: true });
            writeFileSync(path, JSON.stringify(chapters));
            return chapters;
        } catch (error) {
            // Sefaria refuses requests that come too fast.
            if (attempt === 6) {
                throw new Error(`${book}: ${String(error)}`);
            }
            await new Promise((done) => setTimeout(done, 3000 * attempt));
        }
    }
}

const tanakh = new Map<string, string[]>();
for (const book of TANAKH) {
    tanakh.set(book, await fetchBook(book));
}

/** Each word of the Tanakh with a kamatz, and the ways it is marked. */
const lexicon = new Map<string, Set<string>>();
for (const word of [...tanakh.values()].flat().flatMap(wordsOf)) {
    const key = toKey(word);
    if (key.includes(KAMATZ)) {
        lexicon.set(key, (lexicon.get(key) ?? new Set()).add(marksOf(word)));
    }
}

// --- The decisions made by hand ---

const handWords = new Map<string, string>();
for (const word of [...KATAN, ...REGULAR]) {
    const key = toKey(word);
    if (handWords.has(key)) {
        throw new Error(`${word} is listed twice in kamatz-katan-words.ts.`);
    }
    handWords.set(key, marksOf(word));
}
for (const word of KATAN) {
    if (!word.includes(KAMATZ_KATAN)) {
        throw new Error(`${word} is in KATAN without a kamatz katan.`);
    }
}
for (const word of REGULAR) {
    if (word.includes(KAMATZ_KATAN)) {
        throw new Error(`${word} is in REGULAR with a kamatz katan.`);
    }
}
const handPhrases = PHRASES.map((phrase) => {
    const words = wordsOf(phrase);
    return { phrase, keys: words.map(toKey), marks: words.map(marksOf), used: false };
});
const doubtful = new Map(DOUBTFUL.map(({ word, note }) => [toKey(word), note]));
const usedHandWords = new Set<string>();

// --- Marking ---

type Source = 'Tanakh' | 'by hand' | 'already marked' | 'undecided' | 'none';

interface Decision {
    marks: string;
    source: Source;
}

interface Occurrence {
    key: string;
    before: string;
    after: string;
    source: Source;
    /** The text's key. */
    where: string;
    context: string;
}

function markText(text: string, chapter: string | undefined): { text: string; decisions: (Decision & { start: number; word: string })[] } {
    const matches = [...text.matchAll(WORD)].map((m) => ({ word: m[0], start: m.index, key: toKey(m[0]) }));

    // The chapter's own words in the Tanakh, by key, in order.
    const own = new Map<string, string[]>();
    for (const word of chapter === undefined ? [] : wordsOf(chapter)) {
        const key = toKey(word);
        own.set(key, [...(own.get(key) ?? []), marksOf(word)]);
    }
    const counts = new Map<string, number>();
    for (const { key } of matches) {
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    const byPhrase = new Map<number, string>();
    for (const phrase of handPhrases) {
        for (let i = 0; i + phrase.keys.length <= matches.length; i++) {
            if (phrase.keys.every((key, j) => matches[i + j].key === key)) {
                phrase.marks.forEach((marks, j) => byPhrase.set(i + j, marks));
                phrase.used = true;
            }
        }
    }

    const seen = new Map<string, number>();
    const decisions = matches.map(({ word, start, key }, i) => {
        const nth = seen.get(key) ?? 0;
        seen.set(key, nth + 1);

        const decide = (): Decision => {
            const current = marksOf(word);
            if (!key.includes(KAMATZ)) {
                return { marks: current, source: 'none' };
            }
            const phrase = byPhrase.get(i);
            if (phrase !== undefined) {
                return { marks: phrase, source: 'by hand' };
            }
            const ownMarks = own.get(key);
            if (ownMarks && (new Set(ownMarks).size === 1 || ownMarks.length === counts.get(key))) {
                return { marks: ownMarks[nth] ?? ownMarks[0], source: 'Tanakh' };
            }
            const hand = handWords.get(key);
            if (hand !== undefined) {
                usedHandWords.add(key);
                return { marks: hand, source: 'by hand' };
            }
            const known = lexicon.get(key);
            if (current.includes('1')) {
                // A mark from an earlier run still counts as the Tanakh's, so the report gives the real reason.
                return { marks: current, source: known?.size === 1 && known.has(current) ? 'Tanakh' : 'already marked' };
            }
            if (known?.size === 1) {
                return { marks: [...known][0], source: 'Tanakh' };
            }
            return { marks: current, source: known || couldHaveKatan(word) ? 'undecided' : 'none' };
        };
        return { ...decide(), start, word };
    });

    let result = '';
    let end = 0;
    for (const { start, word, marks } of decisions) {
        result += text.slice(end, start) + applyMarks(word, marks);
        end = start + word.length;
    }
    return { text: result + text.slice(end), decisions };
}

/** The words around a word, without cantillation. */
function contextOf(text: string, start: number, length: number): string {
    const clean = (s: string) => s.replace(/[\u0591-\u05AF\u05BD]/g, '').replace(/[&~|\s]+/g, ' ');
    const before = clean(text.slice(Math.max(0, start - 60), start)).split(' ').slice(-4).join(' ');
    const after = clean(text.slice(start + length, start + length + 60)).split(' ').slice(0, 4).join(' ');
    return `${before}**${clean(text.slice(start, start + length))}**${after}`;
}

const occurrences = new Map<string, Occurrence[]>();
for (const file of FILES) {
    const path = resolve(webRoot, textsDir, `${file.name}.json`);
    const source = readFileSync(path, 'utf8');
    const texts = JSON.parse(source) as Record<string, string>;
    const committed = JSON.parse(
        execFileSync('git', ['show', `HEAD:./${textsDir}/${file.name}.json`], { cwd: webRoot, encoding: 'utf8', maxBuffer: 1 << 26 }),
    ) as Record<string, string>;

    const list: Occurrence[] = [];
    let output = source;
    for (const [where, text] of Object.entries(texts)) {
        const number = file.chapterKey?.exec(where)?.[1];
        const chapter = number === undefined ? undefined : tanakh.get(file.name)?.[Number(number) - 1];
        const marked = markText(text, chapter);

        if (marked.text.replaceAll(KAMATZ_KATAN, KAMATZ) !== text.replaceAll(KAMATZ_KATAN, KAMATZ)) {
            throw new Error(`${file.name}.${where}: more than the kamatz changed.`);
        }
        if (marked.text !== text) {
            // Replaced in place, so the file keeps its own formatting.
            const at = JSON.stringify(text);
            if (!output.includes(at)) {
                throw new Error(`${file.name}.${where}: the text isn't in the file as JSON.stringify writes it.`);
            }
            output = output.replaceAll(at, () => JSON.stringify(marked.text));
        }

        // Before: the committed text, when it is the same but for the marks.
        const old = committed[where];
        const isSame = old !== undefined && old.length === text.length;
        for (const { start, word, source: from } of marked.decisions) {
            if (from !== 'none') {
                list.push({
                    key: toKey(word),
                    before: toMarked(isSame ? old.slice(start, start + word.length) : word),
                    after: toMarked(marked.text.slice(start, start + word.length)),
                    source: from,
                    where,
                    context: contextOf(marked.text, start, word.length),
                });
            }
        }
    }
    if (output !== source) {
        writeFileSync(path, output);
    }
    occurrences.set(file.title, list);
}

// --- The report ---

const groupBy = <T>(items: readonly T[], keyOf: (item: T) => string): Map<string, T[]> => {
    const groups = new Map<string, T[]>();
    for (const item of items) {
        groups.set(keyOf(item), [...(groups.get(keyOf(item)) ?? []), item]);
    }
    return groups;
};
const places = (list: readonly Occurrence[]): string => {
    const all = [...new Set(list.map((o) => o.where.replace(/^(Psalm|Chapter)(?=\d)/, '')))];
    return all.slice(0, 6).join(', ') + (all.length > 6 ? `, and ${all.length - 6} more` : '');
};
const unique = (values: readonly string[]): string[] => [...new Set(values)];
const everything = [...occurrences].flatMap(([title, list]) => list.map((o) => ({ ...o, title })));

const lines: string[] = ['# Kamatz katan: the words affected', ''];
const changed = everything.filter((o) => o.before !== o.after);
lines.push(
    `${changed.length} words changed (${unique(changed.map((o) => o.after)).length} different ones). "Where" is the text's key, or the chapter.`,
    '',
);

const toRule = groupBy(
    everything.filter((o) => (doubtful.has(o.key) && o.source !== 'Tanakh') || o.source === 'undecided'),
    (o) => o.key,
);
lines.push(`## Doubtful words (${toRule.size})`, '', 'Shown as they are marked now.', '');
lines.push('| Word | Now | Times | In context | Note |', '|---|---|---|---|---|');
for (const [key, list] of toRule) {
    const kinds = unique(list.map((o) => (o.after.includes(KAMATZ_KATAN) ? 'katan' : 'regular'))).join(' / ');
    const contexts = unique(list.map((o) => `${o.title}: ${o.context}`)).slice(0, 2).join('<br>');
    lines.push(`| ${unique(list.map((o) => o.after)).join(' / ')} | ${kinds} | ${list.length} | ${contexts} | ${doubtful.get(key) ?? 'Undecided'} |`);
}

lines.push('', '## Changed words', '');
for (const [title, list] of occurrences) {
    const groups = [...groupBy(list.filter((o) => o.before !== o.after), (o) => o.after)].sort((a, b) => b[1].length - a[1].length);
    const total = groups.reduce((sum, [, g]) => sum + g.length, 0);
    lines.push(`### ${title} (${total}, ${groups.length} different)`, '', '| Word | Times | Where | Decided by |', '|---|---|---|---|');
    for (const [after, group] of groups) {
        const removed = after.includes(KAMATZ_KATAN) ? '' : ' (mark removed)';
        lines.push(`| ${after}${removed} | ${group.length} | ${places(group)} | ${unique(group.map((o) => o.source)).join(', ')} |`);
    }
    lines.push('');
}

const both = [...groupBy(everything, (o) => o.key)].filter(([, list]) => unique(list.map((o) => o.after)).length > 1);
lines.push(`## Words that occur both ways (${both.length})`, '', '| Word | Times | In context |', '|---|---|---|');
for (const [, list] of both) {
    for (const [after, group] of groupBy(list, (o) => o.after)) {
        const contexts = unique(group.map((o) => `${o.title} ${places([o])}: ${o.context}`));
        lines.push(`| ${after} | ${group.length} | ${contexts.slice(0, 12).join('<br>')}${contexts.length > 12 ? `<br>and ${contexts.length - 12} more` : ''} |`);
    }
}

const leftRegular = groupBy(
    everything.filter((o) => o.source === 'by hand' && !o.after.includes(KAMATZ_KATAN)),
    (o) => o.after,
);
lines.push('', `## Words left regular by hand (${leftRegular.size})`, '', [...leftRegular.keys()].sort().join(' · '), '');
writeFileSync(reportPath, lines.join('\n'));

// --- Summary ---

const undecided = groupBy(everything.filter((o) => o.source === 'undecided'), (o) => o.key);
for (const [title, list] of occurrences) {
    console.log(`${title}: ${list.filter((o) => o.after.includes(KAMATZ_KATAN)).length} marked, ${list.filter((o) => o.before !== o.after).length} changed`);
}
for (const [key] of handWords) {
    if (!usedHandWords.has(key)) {
        console.warn(`Not used: ${key}`);
    }
}
for (const { phrase, used } of handPhrases) {
    if (!used) {
        console.warn(`Phrase not found: ${phrase}`);
    }
}
console.log(`Undecided: ${undecided.size}`);
if (process.argv.includes('--undecided')) {
    for (const [key, list] of undecided) {
        console.log(`${key}\t${list.length}\t${list[0].title}\t${list[0].context}`);
    }
}
console.log(`Wrote ${reportPath}.`);
