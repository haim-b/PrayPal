/**
 * Imports the fast-day Slichot from Hebrew Wikisource (issue #39).
 *
 *   npm run slichot          (from web/; needs network)
 *
 * Output (committed): packages/content/src/texts/Slichot.json: "Title", and one entry per fast whose value is the
 * whole text: sections start with a "## <title>" line, paragraphs are separated by blank lines.
 *
 * The text is from Wikisource and is licensed CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/); the
 * app credits it on the About page. Wikisource's nusach Sfard pages for these fasts transclude the Ashkenaz (Polin)
 * pages, so one text serves both.
 *
 * The niqqud is brought to the app's conventions: holam for vav (U+05BA) becomes a plain holam (U+05B9), which every
 * font draws; cantillation, meteg and paseq are dropped. Afterwards the words are checked for letters left without
 * a vowel where one is expected, above all a bare vav after an unpointed letter (a missing holam or shuruk dot); the
 * report lists them for review.
 */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(webRoot, 'packages/content/src/texts/Slichot.json');

/** The fasts, by the key Shacharit looks up, and their Wikisource pages. */
const PAGES: Readonly<Record<string, string>> = {
    Tevet10: 'סידור/נוסח אשכנז/סליחות לעשרה בטבת',
    Esther: 'סידור/נוסח אשכנז/סליחות לתענית אסתר',
    Tammuz17: 'סידור/נוסח אשכנז/סליחות לשבעה עשר בתמוז',
};

const API = 'https://he.wikisource.org/w/api.php';
const USER_AGENT = 'PrayPal-slichot-import/1.0 (https://github.com/haim-b/PrayPal)';

async function fetchRendered(page: string): Promise<{ html: string; revid: number }> {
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

function decodeEntities(text: string): string {
    return text
        .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
        .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
        .replace(/&(\w+|#39);/g, (match, name: string) => ENTITIES[name] ?? match);
}

/** Words Wikisource left without a holam that no general rule restores, and their corrections. */
const CORRECTIONS: Readonly<Record<string, string>> = {
    'תַּהֲפךְ': 'תַּהֲפֹךְ',
};

/** Words the check flags that are correct as they are. */
const KNOWN_CORRECT: ReadonlySet<string> = new Set([
    // Isaiah 44:22, spelled as in the Masoretic text.
    'חַטֹּאותֶיךָ',
]);

/** The app's niqqud conventions (see the file comment). */
export function normalizeNiqqud(text: string): string {
    let result = text
        .replace(/ֺ/g, 'ֹ')
        // Cantillation (U+0591-U+05AF), meteg (U+05BD), paseq (U+05C0).
        .replace(/[֑-ֽ֯׀]/g, '')
        // Print often lets a shin's dot serve as the holam of the letter before it (משֶׁה for מֹשֶׁה, שְׁלשׁ for
        // שְׁלֹשׁ); on screen that holam is simply missing, so it is written out. Only a letter with no vowel of its
        // own (a dagesh at most) gets it, and not the silent letters א, ה, ו, י.
        .replace(/([ב-דז-טך-רת])(ּ?)(?=ש[ְ-ׇּ]*ׁ)/g, '$1$2ֹ')
        // A paseq or a dropped mark can leave doubled spaces.
        .replace(/[ \t]{2,}/g, ' ');

    for (const [wrong, right] of Object.entries(CORRECTIONS)) {
        result = result.split(wrong).join(right);
    }
    return result;
}

interface Section {
    title: string;
    paragraphs: string[];
}

/** The rendered page as sections of paragraphs. */
function toSections(html: string): Section[] {
    const body = html
        // The table of contents, verse sources (superscript) and inline styles go.
        .replace(/<div[^>]*id="toc"[\s\S]*?<\/div>\s*<\/div>/, '')
        .replace(/<div[^>]*class="toc"[\s\S]*?<\/ul>\s*<\/div>/, '')
        .replace(/<sup[\s\S]*?<\/sup>/g, '')
        .replace(/<style[\s\S]*?<\/style>/g, '');

    const sections: Section[] = [];
    let current: Section | undefined;

    // Split on headings, keeping them.
    for (const part of body.split(/(<h[2-4][^>]*>[\s\S]*?<\/h[2-4]>)/)) {
        const heading = /^<h[2-4][^>]*>([\s\S]*?)<\/h[2-4]>$/.exec(part);
        if (heading) {
            current = { title: decodeEntities(heading[1].replace(/<[^>]+>/g, '')).trim(), paragraphs: [] };
            sections.push(current);
            continue;
        }
        if (!current) {
            continue;
        }

        const text = decodeEntities(
            part
                .replace(/<br\s*\/?>/g, '\n')
                .replace(/<\/(p|dd|dt|li|div|tr)>/g, '\n\n')
                .replace(/<[^>]+>/g, ''),
        );
        for (const paragraph of text.split(/\n\s*\n/)) {
            const lines = paragraph
                .split('\n')
                .map((line) => normalizeNiqqud(line).trim())
                .filter((line) => line.length > 0);
            if (lines.length > 0) {
                current.paragraphs.push(lines.join('\n'));
            }
        }
    }

    // A heading whose paragraphs are all under sub-headings (such as "פיוטים") is left out.
    return sections.filter((section) => section.paragraphs.length > 0);
}

const LETTER = /[א-ת]/;
const POINT = /[ְ-ׇּׁׂ]/;
const VOWEL = /[ְ-ׇֻ]/;

/** Words where a letter that should carry a vowel has none, with the reason. For review, not for fixing blindly. */
export function findSuspectWords(text: string): string[] {
    const suspects = new Set<string>();

    // The maqaf (U+05BE) joins words; each side is checked on its own.
    for (const word of text.split(/[^ְ-ֽֿ-ׇא-ת]+/)) {
        if (KNOWN_CORRECT.has(word)) {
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

async function main(): Promise<void> {
    // The section's title in Shacharit.
    const result: Record<string, string> = { Title: 'סליחות' };
    let suspectCount = 0;

    for (const [key, page] of Object.entries(PAGES)) {
        const { html, revid } = await fetchRendered(page);
        const sections = toSections(html);
        const text = sections.map((s) => `## ${s.title}\n${s.paragraphs.join('\n\n')}`).join('\n\n');
        result[key] = text;

        const suspects = findSuspectWords(text);
        suspectCount += suspects.length;
        console.log(`${key}: ${page} (revision ${revid}), ${sections.length} sections, ${text.length} characters`);
        for (const suspect of suspects) {
            console.log(`  suspect: ${suspect}`);
        }
    }

    writeFileSync(output, JSON.stringify(result, null, 2) + '\n');
    console.log(`Wrote ${output}. ${suspectCount} words to review.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    await main();
}
