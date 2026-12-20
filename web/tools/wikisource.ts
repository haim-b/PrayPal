/**
 * Shared by the importers of texts from Hebrew Wikisource (`slichot-from-wikisource.ts`, `kinnot-from-wikisource.ts`).
 *
 * Wikisource's text is licensed CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/); the app credits it on
 * the About page.
 *
 * The niqqud is brought to the app's conventions: holam for vav (U+05BA) becomes a plain holam (U+05B9), and
 * `holam-haser.ts`, run after the import, marks the holam of every consonant vav by one rule; cantillation, meteg and
 * paseq are dropped; a holam that print lets a shin's dot stand for is written out. Afterwards `findSuspectWords` lists words with letters left without a vowel where one is expected, above all a
 * bare vav after an unpointed letter (a missing holam or shuruk dot), for review.
 */

const API = 'https://he.wikisource.org/w/api.php';
const USER_AGENT = 'PrayPal-wikisource-import/1.0 (https://github.com/haim-b/PrayPal)';

/** A page as rendered (templates and transclusions expanded), and its revision. */
export async function fetchRendered(page: string): Promise<{ html: string; revid: number }> {
    const params = new URLSearchParams({ action: 'parse', page, prop: 'text|revid', disableeditsection: '1', format: 'json' });
    const response = await fetch(`${API}?${params}`, { headers: { 'User-Agent': USER_AGENT } });
    if (!response.ok) {
        throw new Error(`${page}: HTTP ${response.status}`);
    }
    const json = (await response.json()) as { parse?: { text: { '*': string }; revid: number }; error?: { info: string } };
    if (!json.parse) {
        throw new Error(`${page}: ${json.error?.info ?? 'no content'}`);
    }
    return { html: json.parse.text['*'], revid: json.parse.revid };
}

const ENTITIES: Readonly<Record<string, string>> = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };

export function decodeEntities(text: string): string {
    return text
        .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
        .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
        .replace(/&(\w+|#39);/g, (match, name: string) => ENTITIES[name] ?? match);
}

/** A Hebrew letter or point, for word boundaries. */
const HEBREW = '[\\u0591-\\u05C7\\u05D0-\\u05EA]';

/** The app's niqqud conventions (see the file comment), then word-for-word `corrections`. */
export function normalizeNiqqud(text: string, corrections: Readonly<Record<string, string>> = {}): string {
    let result = text
        .replace(/ֺ/g, 'ֹ')
        // Cantillation (U+0591-U+05AF), meteg (U+05BD), paseq (U+05C0).
        .replace(/[֑-ֽ֯׀]/g, '')
        // Print often lets a shin's dot serve as the holam of the letter before it (משֶׁה for מֹשֶׁה, שְׁלשׁ for
        // שְׁלֹשׁ); on screen that holam is simply missing, so it is written out. Only a letter with no vowel of its
        // own (a dagesh at most) gets it, and not the silent letters א, ה, ו, י.
        .replace(/([ב-דז-טך-רת])(ּ?)(?=ש[ְ-ׇּ]*ׁ)/g, '$1$2ֹ')
        // A paseq or a dropped mark can leave doubled spaces; a wider gap (em spaces, setting a refrain apart) is
        // kept as one em space.
        .replace(/\u00A0/g, ' ')
        .replace(/[ \t]*\u2003[ \t\u2003]*/g, '\u2003')
        .replace(/[ \t]{2,}/g, ' ');

    for (const [wrong, right] of Object.entries(corrections)) {
        // Whole words only: a wrong word can be the start of a right one (הִצִּיתו, הִצִּיתוּ).
        result = result.replace(new RegExp(`(?<!${HEBREW})${wrong}(?!${HEBREW})`, 'g'), right);
    }
    return result;
}

export interface Section {
    /** The heading's level: 2 for `<h2>` and so on. */
    level: number;
    title: string;
    paragraphs: string[];
}

/** The rendered page as sections of paragraphs, one per heading of `levels` (default h2-h4). */
export function toSections(
    html: string,
    options: { levels?: string; corrections?: Readonly<Record<string, string>> } = {},
): Section[] {
    const levels = options.levels ?? '2-4';
    const body = html
        // The table of contents, verse sources (superscript), inline styles and comments go.
        // (It ends with its list; a nested list ends inside an item.)
        .replace(/<div[^>]*class="toc"[\s\S]*?<\/ul>\s*<\/div>/, '')
        .replace(/<sup[\s\S]*?<\/sup>/g, '')
        .replace(/<style[\s\S]*?<\/style>/g, '')
        .replace(/<!--[\s\S]*?-->/g, '');

    const sections: Section[] = [];
    let current: Section | undefined;

    // Split on headings, keeping them.
    const headingPattern = new RegExp(`(<h[${levels}][^>]*>[\\s\\S]*?<\\/h[${levels}]>)`);
    for (const part of body.split(headingPattern)) {
        const heading = /^<h(\d)[^>]*>([\s\S]*?)<\/h\d>$/.exec(part);
        if (heading) {
            current = { level: Number(heading[1]), title: decodeEntities(heading[2].replace(/<[^>]+>/g, '')).trim(), paragraphs: [] };
            sections.push(current);
            continue;
        }
        if (!current) {
            continue;
        }

        const text = decodeEntities(
            part
                // A cell's blocks (a refrain word in a <div>, say) stay on the row's line.
                .replace(/<td[^>]*>([\s\S]*?)<\/td>/g, (_, cell: string) => `<td>${cell.replace(/<\/?(div|p)[^>]*>/g, '').replace(/\s+/g, ' ').trim()}</td>`)
                .replace(/<br\s*\/?>/g, '\n')
                // A table row is a line, its cells side by side; an empty row (a spacer between stanzas) and the
                // table's end end a paragraph.
                .replace(/<tr>\s*(<td[^>]*>\s*<\/td>\s*)+<\/tr>/g, '\n\n')
                .replace(/<tr[^>]*>\s*/g, '')
                .replace(/<\/td>\s*/g, ' ')
                .replace(/<\/tr>\s*/g, '\n')
                .replace(/<\/(p|dd|dt|li|div|table)>/g, '\n\n')
                .replace(/<[^>]+>/g, ''),
        );
        for (const paragraph of text.split(/\n\s*\n/)) {
            const lines = paragraph
                .split('\n')
                .map((line) => normalizeNiqqud(line, options.corrections).replace(/[ \t]+$/, '').trim())
                .filter((line) => line.length > 0);
            if (lines.length > 0) {
                current.paragraphs.push(lines.join('\n'));
            }
        }
    }

    return sections;
}

const LETTER = /[א-ת]/;
const POINT = /[ְ-ׇּׁׂ]/;
const VOWEL = /[ְ-ׇֻ]/;

/** Words where a letter that should carry a vowel has none, with the reason. For review, not for fixing blindly. */
export function findSuspectWords(text: string, knownCorrect: ReadonlySet<string> = new Set()): string[] {
    const suspects = new Set<string>();

    // The maqaf (U+05BE) joins words; each side is checked on its own.
    for (const word of text.split(/[^ְ-ֽֿ-ׇא-ת]+/)) {
        if (knownCorrect.has(word)) {
            continue;
        }
        // Only pointed words with at least three letters; abbreviations and instructions are unpointed.
        const letters = [...word.matchAll(/([א-ת])([ְ-ׇ]*)/g)].map((m) => ({ letter: m[1], marks: m[2] }));
        if (letters.length < 3 || !POINT.test(word)) {
            continue;
        }

        letters.forEach(({ letter, marks }, i) => {
            const isLast = i === letters.length - 1;
            const next = letters[i + 1];
            if (VOWEL.test(marks) || !LETTER.test(letter)) {
                return;
            }

            if (letter === 'ו' && !marks.includes('ּ') && !isLast) {
                // A bare vav inside a word: a missing holam or shuruk, unless the letter before carries the vowel
                // (the silent vav of ָיו is at the end, so not here).
                const previous = letters[i - 1];
                if (previous && !VOWEL.test(previous.marks)) {
                    suspects.add(`${word}  (bare vav: missing holam/shuruk?)`);
                }
                return;
            }

            // Matres lectionis and silent letters: א, ה, ו, י without a vowel are fine; so is a word's last letter.
            if (isLast || 'אהוי'.includes(letter)) {
                return;
            }
            // A letter followed by a holam-male or shuruk vav takes its vowel from that vav.
            if (next && next.letter === 'ו' && /[ֹּ]/.test(next.marks)) {
                return;
            }
            suspects.add(`${word}  (no vowel on ${letter})`);
        });
    }

    return [...suspects];
}
