/**
 * Imports the Baladi texts the app took from other nusachs (issue #22): Birkat HaMazon, the bedtime Shma, Tfilat
 * HaDerech and the Chanukah candles, from the Tiklal on Yad Meir (https://www.yadmeir.co.il/?CategoryID=651).
 *
 *   npm run baladi          (from web/; needs network)
 *
 * Output (committed): packages/content/src/texts/PrayersBaladi.json gets the keys in `PIECES` (most of them replace
 * copies of the Edot HaMizrach texts the C# app had there). The psalms are the app's own (the documents add them),
 * and the site's halachic notes are left out. The niqqud is brought to the app's conventions (`wikisource.ts`), and
 * each instruction is set apart so `markInstructions` marks it.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { markInstructions } from './instructions';
import { decodeEntities, normalizeNiqqud } from './wikisource';

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(webRoot, 'packages/content/src/texts/PrayersBaladi.json');

const SITE = 'https://www.yadmeir.co.il/?CategoryID=';
const USER_AGENT = 'PrayPal-text-import/1.0 (https://github.com/haim-b/PrayPal)';

/** An entry on a category page: the category and the entry's anchor. */
interface Entry {
    readonly category: number;
    readonly anchor: string;
}

const BIRKAT_HAMAZON: Entry = { category: 658, anchor: 'ans134' };
const BEDTIME_SHMA: Entry = { category: 658, anchor: 'ans142' };
const TFILAT_HADERECH: Entry = { category: 659, anchor: 'ans149' };
const CHANUKAH: Entry = { category: 661, anchor: 'ans172' };

/** A part of a text: some of its lines (`--list` lists them), or lines made by `make` from all of them. */
type Piece =
    | { readonly entry: Entry; readonly lines: readonly number[] }
    | { readonly entry: Entry; readonly make: (lines: string[]) => string };

/** The Birkat HaMazon line with the blessing הטוב והמטיב, the הרחמן lines, and the guest's in parentheses. */
const TOV_LINE = 32;

const PIECES: Readonly<Record<string, Piece>> = {
    // Before it, after the psalms (23 and 67, which the document adds).
    BeforeBirkatHamazon: { entry: BIRKAT_HAMAZON, lines: [4, 7, 8] },
    Zimmun: { entry: BIRKAT_HAMAZON, lines: [10, 11, 12, 13] },
    BirkatHamazon_P1: { entry: BIRKAT_HAMAZON, lines: [15] },
    BirkatHamazon_P2: { entry: BIRKAT_HAMAZON, lines: [16] },
    BirkatHamazon_P3: { entry: BIRKAT_HAMAZON, lines: [23] },
    BirkatHamazon_P4: { entry: BIRKAT_HAMAZON, lines: [24] },
    BirkatHamazon_P5: { entry: BIRKAT_HAMAZON, lines: [31] },
    BirkatHamazon_P6: {
        entry: BIRKAT_HAMAZON,
        make: (lines) => lines[TOV_LINE].slice(0, lines[TOV_LINE].indexOf(':') + 1),
    },
    BirkatHamazon_P7: {
        entry: BIRKAT_HAMAZON,
        make: (lines) => {
            const line = lines[TOV_LINE];
            return line.slice(line.indexOf(':') + 1, line.indexOf('(המתארח'));
        },
    },
    // The guest's blessing.
    BirkatHamazon_P8: {
        entry: BIRKAT_HAMAZON,
        make: (lines) => lines[TOV_LINE].slice(lines[TOV_LINE].indexOf('(המתארח')),
    },
    // "{0}" is מגדיל or מגדול, which the document picks.
    BirkatHamazon_P10: { entry: BIRKAT_HAMAZON, lines: [33, 34] },
    BedtimeShma2: { entry: BEDTIME_SHMA, lines: [1] },
    TfilatHaderech: { entry: TFILAT_HADERECH, lines: [1, 2, 3, 4] },
    HannukahCandlesBlessing: { entry: CHANUKAH, lines: [2, 3] },
    HanerotHalalu: { entry: CHANUKAH, lines: [6, 7] },
};

/**
 * Word-for-word edits of each part, made before the instructions are marked: an instruction run into the text, or
 * after it, is put before it with a colon, so it is marked like the others.
 */
const EDITS: Readonly<Record<string, readonly (readonly [RegExp, string])[]>> = {
    BeforeBirkatHamazon: [[/^(ויש נוהגים להוסיף) /m, '$1: ']],
    Zimmun: [
        [/^(המברך אומר|ואומר|והמברך חוזר ואומר|והם עונים) /gm, '$1: '],
        [/\. (והם עונים) /g, '.\n$1: '],
        [/\((מעשרה מוסיף|מעשרה מוסיפים) /g, '($1: '],
    ],
    BirkatHamazon_P5: [[/\(המברך אומר בלחש\)/g, '(המברך אומר בלחש:)']],
    BirkatHamazon_P8: [[/^\(המתארח אצל חבירו המנהג שמוסיף (.*)\)$/s, 'המתארח אצל חבירו מוסיף: $1']],
    BirkatHamazon_P10: [
        // A note, not an instruction for saying it.
        [/ צריך ליתן לב לענות אמן[^\n]*/g, ''],
        [/^\S+ \(ר"ח, חוהמ"ע, חנוכה ופורים אומר \S+\) /m, '{0} '],
        [/\n+/g, ' '],
    ],
    TfilatHaderech: [
        [/^ואומר ג' פעמים /m, 'שלוש פעמים: '],
        [/\(נ"א /g, '(נ"א: '],
        [/\(אם הם רבים, /g, '(אם הם רבים: '],
    ],
    HannukahCandlesBlessing: [[/\(ועונים (\S+)\)/g, '(ועונים: אמן)']],
    HanerotHalalu: [[/^(לאחר שהדליק נר אחד, בעודו עסוק בהדלקת שאר הנרות, אומר)$/m, '$1:']],
};

/** An entry's lines: its title is the first. */
function entryLines(html: string, anchor: string): string[] {
    const start = html.indexOf(`<a name="${anchor}">`);
    if (start === -1) {
        throw new Error(`No entry ${anchor}.`);
    }
    const end = html.indexOf('<a name="ans', start + 10);
    const body = html.slice(start, end === -1 ? undefined : end);
    return decodeEntities(body.replace(/<br\s*\/?>|<\/div>|<\/p>/g, '\n').replace(/<[^>]+>/g, ''))
        .split('\n')
        .map((line) => line.replace(/\s+/g, ' ').trim())
        .filter((line) => line && line !== 'לראש העמוד');
}

/** The app's conventions. */
function normalize(text: string): string {
    return normalizeNiqqud(text.normalize('NFC'))
        .replace(/\u200D/g, '')
        .replace(/[ \t]{2,}/g, ' ')
        .trim();
}

async function fetchCategory(category: number): Promise<string> {
    const response = await fetch(SITE + category, { headers: { 'User-Agent': USER_AGENT } });
    if (!response.ok) {
        throw new Error(`Category ${category}: HTTP ${response.status}`);
    }
    return response.text();
}

async function main(): Promise<void> {
    const pages = new Map<number, string>();
    for (const { entry } of Object.values(PIECES)) {
        if (!pages.has(entry.category)) {
            pages.set(entry.category, await fetchCategory(entry.category));
        }
    }
    const linesOf = (entry: Entry) => entryLines(pages.get(entry.category)!, entry.anchor);

    if (process.argv.includes('--list')) {
        for (const entry of [BIRKAT_HAMAZON, BEDTIME_SHMA, TFILAT_HADERECH, CHANUKAH]) {
            linesOf(entry).forEach((line, i) => console.log(`${entry.anchor} ${i}: ${line.slice(0, 80)}`));
        }
        return;
    }

    const texts = JSON.parse(readFileSync(output, 'utf8')) as Record<string, string>;
    for (const [key, piece] of Object.entries(PIECES)) {
        const lines = linesOf(piece.entry);
        let text = 'make' in piece ? piece.make(lines) : piece.lines.map((i) => lines[i]).join('\n\n');
        text = normalize(text);
        for (const [from, to] of EDITS[key] ?? []) {
            if (!text.match(from)) {
                throw new Error(`${key}: the edit of "${String(from)}" found nothing`);
            }
            text = text.replace(from, to);
        }
        texts[key] = markInstructions(text.trim());
    }

    writeFileSync(output, JSON.stringify(texts, null, 2) + '\n');
    console.log(`Wrote ${Object.keys(PIECES).join(', ')} to ${output}.`);
}

await main();
