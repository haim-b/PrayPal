/**
 * Imports the Baladi texts the app took from other nusachs, from the Tiklal on Yad Meir
 * (https://www.yadmeir.co.il/?CategoryID=651): Birkat HaMazon, the bedtime Shma, Tfilat HaDerech and the Chanukah
 * candles (issue #22), and parts of the daily prayers, Musaf, Hallel, the counting of the Omer and Me'ein Shalosh.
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
const MEEIN_SHALOSH: Entry = { category: 658, anchor: 'ans136' };
const MORNING: Entry = { category: 656, anchor: 'ans120' };
const AMIDA: Entry = { category: 656, anchor: 'ans124' };
const TORAH_READING: Entry = { category: 656, anchor: 'ans128' };
const ORDER_OF_THE_DAY: Entry = { category: 656, anchor: 'ans129' };
const KTORET: Entry = { category: 656, anchor: 'ans130' };
const ARVIT_SHMA: Entry = { category: 657, anchor: 'ans115' };
const OMER: Entry = { category: 657, anchor: 'ans132' };
const ROSH_CHODESH_NIGHT: Entry = { category: 657, anchor: 'ans133' };
const FULL_KADDISH: Entry = { category: 660, anchor: 'ans162' };
const ROSH_CHODESH: Entry = { category: 661, anchor: 'ans169' };
const SUKKOT: Entry = { category: 661, anchor: 'ans171' };
const PESACH: Entry = { category: 661, anchor: 'ans175' };

/** A part of a text: some of its lines (`--list` lists them), or lines made by `make` from all of them. */
type Piece =
    | { readonly entry: Entry; readonly lines: readonly number[] }
    | { readonly entry: Entry; readonly make: (lines: string[], texts: Readonly<Record<string, string>>) => string };

/** The Birkat HaMazon line with the blessing הטוב והמטיב, the הרחמן lines, and the guest's in parentheses. */
const TOV_LINE = 32;

/** The order of the day's line with both ובא לציון and ואתה קדוש, up to where the congregation joins. */
const UVA_LETZION_LINE = 6;

/** How Chol HaMoed is named in the two middle parts of its Musaf. */
const SUKKOT_NAME = letters('חג הסכות הזה:');
const SUKKOT_NAME_AND_JOY = letters('חג הסכות הזה. זמן שמחתנו:');
const PESACH_NAME = letters('חג המצות הזה:');
const PESACH_NAME_AND_JOY = letters('חג המצות הזה זמן חרותנו:');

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

    // Shacharit.
    ModeAni: { entry: MORNING, lines: [1] },
    ElokayNezor: { entry: AMIDA, lines: [85] },
    // When there's one Cohen or none, then the Cohanim's blessing with their own prayers before and after it.
    BirkatCohanim: {
        entry: AMIDA,
        make: (l) =>
            [
                ['אם אין כהנים, אומר השליח ציבור:', l[60], l[61], l[62], l[63], l[64]],
                ['כשהכהנים עולים לדוכן, הם אומרים בלחש:', l[67]],
                [
                    'כשיש שני כהנים או יותר, אומר הגדול שבציבור:',
                    l[68].slice(l[68].lastIndexOf(':', l[68].length - 2) + 1).trim(),
                ],
                ['הכהנים מברכים:', l[70]],
                ['השליח ציבור מקריא לכהנים מילה במילה, חוץ מהמילה הראשונה:', l[72], l[73], l[74]],
                ['בזמן שים שלום, אומרים הכהנים בלחש:', l[76]],
            ]
                .map((part) => part.join('\n'))
                .join('\n\n'),
    },
    KadishShalem: {
        entry: FULL_KADDISH,
        // The app's half Kaddish, and what this one adds.
        make: (lines, texts) => `${texts.HaziKadish.replaceAll('~', '').trim()}\n\n${lines[1]}`,
    },
    BarchuTorah: { entry: TORAH_READING, make: (l) => `${l[3]}\n${l[4]}\n${l[5]} ${l[6]}` },
    BrachaBeforeTorah: { entry: TORAH_READING, lines: [8] },
    TorahBookReplacing1: {
        entry: TORAH_READING,
        make: (l) =>
            [
                ['יש מדלגים על קטע זה בימי החול:', l[27]],
                ['החזן:', l[29]],
                ['החזן:', l[31]],
                ['החזן:', l[33]],
                ['הקהל:', l[35]],
            ]
                .map((part) => part.join('\n'))
                .join('\n\n'),
    },
    UvaLetzion: {
        entry: ORDER_OF_THE_DAY,
        make: ({ [UVA_LETZION_LINE]: line }) =>
            `בבית האבל מתחילים מ"ואתה קדוש":\n${line.slice(0, line.search(letters('ואתה קדוש')))}`,
    },
    VeataKadosh1: {
        entry: ORDER_OF_THE_DAY,
        make: ({ [UVA_LETZION_LINE]: line }) => line.slice(line.search(letters('ואתה קדוש'))),
    },
    VeataKadosh2: { entry: ORDER_OF_THE_DAY, lines: [7] },
    // After the day's psalms.
    AfterDayVerse: { entry: ORDER_OF_THE_DAY, lines: [38] },
    KtoretHasamim2: { entry: KTORET, lines: [1, 2] },
    PitumHaktoret1: { entry: KTORET, lines: [3] },
    PitumHaktoret2: { entry: KTORET, lines: [4, 5, 6, 9] },
    KavehElHashemEnding: { entry: KTORET, lines: [10] },
    AleinuLeshabeach: { entry: KTORET, lines: [23, 24] },
    AfterAleinu: { entry: KTORET, lines: [25, 26] },

    // Arvit.
    BrachotBeforeShmaArvit: { entry: ARVIT_SHMA, lines: [9, 10] },
    BrachotAfterShmaArvit1: { entry: ARVIT_SHMA, lines: [18, 19, 20] },
    BrachotAfterShmaArvit2: { entry: ARVIT_SHMA, lines: [21] },
    InArvitInChul: { entry: ARVIT_SHMA, make: (l) => `${l[22]}\n${l[23]}` },
    ShaarHarachamim: { entry: ROSH_CHODESH_NIGHT, lines: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] },
    SfiratHaOmerBlessing: { entry: OMER, lines: [3] },
    // The 49 counts, in Aramaic, each after its date.
    OmerCounts: {
        entry: OMER,
        make: (lines) =>
            lines
                .slice(4, 53)
                .map((line) => line.slice(line.search(letters('האידנא'))))
                .join('|'),
    },
    OmerYesterday_F0: {
        entry: OMER,
        make: (l) => `לפני הברכה מזכיר המברך את הספירה של אתמול:\n${l[1].replace(/\.{2,}/, '{0}')}`,
    },
    AfterSfiratHaOmer1: { entry: OMER, lines: [54] },

    // Hallel and Musaf.
    HallelEnding3: {
        entry: SUKKOT,
        // Each line is said twice: the site has its first word again at its end.
        make: (lines) =>
            [
                lines[32],
                ...lines
                    .slice(33, 39)
                    .flatMap((line) => Array<string>(2).fill(line.slice(0, line.lastIndexOf(':') + 1))),
            ].join('\n'),
    },
    HallelEnding4: { entry: SUKKOT, lines: [39] },
    KdushatKeter: { entry: ROSH_CHODESH, lines: [28] },
    MussafRoshChodeshSE1: { entry: ROSH_CHODESH, lines: [30, 31] },
    MussafRoshChodeshSE2: { entry: ROSH_CHODESH, lines: [32] },
    // "{0}" is the holiday, which the document adds.
    MusasfCholHamoed1: { entry: SUKKOT, lines: [50, 51] },
    MusasfCholHamoed2: { entry: SUKKOT, lines: [52] },
    MussafSukkot1: { entry: SUKKOT, make: (lines) => find(lines, SUKKOT_NAME_AND_JOY) },
    MussafSukkot2: { entry: SUKKOT, make: (lines) => find(lines, SUKKOT_NAME) },
    MussafPesach1: { entry: PESACH, make: (lines) => find(lines, PESACH_NAME_AND_JOY) },
    MussafPesach2: { entry: PESACH, make: (lines) => find(lines, PESACH_NAME) },
    MusasfCholHamoed3: { entry: SUKKOT, lines: [53] },
    MusasfCholHamoed4: { entry: SUKKOT, lines: [54, 55] },

    // Me'ein Shalosh: "{0}" is the foods, "{1}" the day's mention and "{2}" the ending.
    MeeinShalosh: { entry: MEEIN_SHALOSH, make: (l) => `${l[0].slice(l[0].search(letters('ברוך')))} {0} ${l[7]}` },
    MeeinShaloshMichyaEnding: { entry: MEEIN_SHALOSH, lines: [9] },
    MeeinShaloshFruitEndingIsrael: { entry: MEEIN_SHALOSH, lines: [11] },
    MeeinShaloshFruitEnding: { entry: MEEIN_SHALOSH, lines: [13] },
};

/** Matches words by their letters, whatever their pointing. */
function letters(words: string): RegExp {
    return new RegExp(
        [...words]
            .map((c) => (/[א-ת]/.test(c) ? c + '[\\u0591-\\u05BD\\u05BF-\\u05C7]*' : c === '.' ? '\\.' : c))
            .join(''),
    );
}

/** The first match in the lines. */
function find(lines: readonly string[], words: RegExp): string {
    const match = lines.map((line) => words.exec(line)).find((m) => m);
    if (!match) {
        throw new Error(`Nothing matches ${String(words)}.`);
    }
    return match[0];
}

/** "(אמן)" after a blessing. */
const DROP_AMEN = [new RegExp(` ?\\(${letters('אמן').source}\\)`, 'g'), ''] as const;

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
    BirkatCohanim: [
        [new RegExp(`\\((${letters('כן יהי רצון').source})\\)`, 'g'), 'עונים: $1'],
        // After the Cohanim's own blessing, and after each verse.
        [new RegExp(` \\((${letters('אמן').source})\\):?`, 'g'), '. עונים: $1'],
        [/[:.]\. /g, '. '],
    ],
    KadishShalem: [[new RegExp(`\\. \\(${letters('אמן').source}\\)$`), '. (עונים: אמן)']],
    BrachaBeforeTorah: [DROP_AMEN],
    AleinuLeshabeach: [[/\(בעשי"ת: /g, '(בעשרת ימי תשובה: ']],
    AfterAleinu: [[/^יש נוהגים לומר בלחש [^\n]*\n+/, 'יש נוהגים לומר בלחש:\n']],
    BrachotBeforeShmaArvit: [DROP_AMEN],
    BrachotAfterShmaArvit1: [
        DROP_AMEN,
        [/^ואומרים בלחש: (\S+)\n+וחוזר ש"ץ בקול רם ואומר: ([^\n]*)\n+/, 'בלחש: $1\nהש"ץ חוזר: $2\n\n'],
    ],
    BrachotAfterShmaArvit2: [DROP_AMEN, [/\*/, '']],
    InArvitInChul: [DROP_AMEN, [/^\*/, '']],
    SfiratHaOmerBlessing: [DROP_AMEN],
    AfterSfiratHaOmer1: [DROP_AMEN],
    HallelEnding3: [[/ (ועונים הציבור) /, '\n$1: ']],
    MusasfCholHamoed1: [[SUKKOT_NAME_AND_JOY, '{0}']],
    MusasfCholHamoed2: [[SUKKOT_NAME, '{0}']],
    MeeinShaloshFruitEnding: [[/\)$/, '']],
    MeeinShalosh: [
        // A vav in parentheses with its space, for "עלינו ועל".
        [/ \((\S+ \S+)\) (?=\S+ יִשְׂרָאֵל)/, ' ($1)'],
        [/\. (?=\S+ \S+ \S+, \S+ \S+$)/, '. {1}'],
        [/$/, ' {2}'],
    ],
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
        for (const entry of new Set(Object.values(PIECES).map((piece) => piece.entry))) {
            linesOf(entry).forEach((line, i) => console.log(`${entry.anchor} ${i}: ${line.slice(0, 80)}`));
        }
        return;
    }

    const texts = JSON.parse(readFileSync(output, 'utf8')) as Record<string, string>;
    for (const [key, piece] of Object.entries(PIECES)) {
        const lines = linesOf(piece.entry);
        let text = 'make' in piece ? piece.make(lines, texts) : piece.lines.map((i) => lines[i]).join('\n\n');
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
