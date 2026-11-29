/**
 * Imports Kiddush Levanah (Birkat HaLevanah) for each nusach (issue #58).
 *
 *   npm run kiddush-levanah          (from web/; needs network)
 *
 * Output (committed): the nusach's prayer texts (packages/content/src/texts/Prayers<nusach>.json) get the parts of
 * Kiddush Levanah the app doesn't already have, each a key (see `PIECES`), paragraphs separated by blank lines. The
 * whole psalms, Aleinu and the Kaddish are the app's own (the document adds them), and the sources' introductions and
 * directions for standing or moving are left out.
 *
 * Sources:
 * - Ashkenaz, Sfard and Edot HaMizrach from Sefaria's siddurim: the Metsudah siddur (1981, CC BY), Torat Emet (public
 *   domain) and the Shaliehsaboo edition (CC0).
 * - Baladi from Hebrew Wikisource's Baladi siddur (CC BY-SA 4.0), as Sefaria has no Baladi siddur.
 *
 * The texts are brought to the app's conventions (the niqqud as in `wikisource.ts`, God's name as יְיָ, no verse
 * references, "שלוש פעמים" for ג"פ), and each instruction is set apart so `markInstructions` marks it.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { markInstructions } from './instructions';
import { fetchRendered, findSuspectWords, normalizeNiqqud, toSections } from './wikisource';

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const textsDir = resolve(webRoot, 'packages/content/src/texts');

const SEFARIA = 'https://www.sefaria.org/api/v3/texts';
const USER_AGENT = 'PrayPal-text-import/1.0 (https://github.com/haim-b/PrayPal)';

interface SefariaSource {
    readonly ref: string;
    readonly version: string;
}

const SEFARIA_SOURCES: Readonly<Record<string, SefariaSource>> = {
    Ashkenaz: { ref: 'Siddur Ashkenaz, Weekday, Maariv, Birkat HaLevana', version: 'The Metsudah siddur, 1981' },
    Sfard: { ref: 'Siddur Sefard, Kiddush Levanah', version: 'Torat Emet 357' },
    EdotMizrach: { ref: 'Siddur Edot HaMizrach, Blessing of the Moon', version: ' Shaliehsaboo Edition' },
};

const BALADI_PAGE = 'סידור/נוסח תימן בלדי/ברכת הלבנה';

/** A source paragraph by its index, or with an instruction put before it. */
type Part = number | readonly [number, string];

/**
 * The parts each nusach's prayer texts get, by key, as source paragraphs (`--list` lists them). The rest are the
 * psalms (whole or some of their verses), Aleinu and the Kaddish the app has, the sources' titles and introductions, and directions for standing or
 * moving ("ישים פניו למזרח", "ורוקד").
 */
const PIECES: Readonly<Record<string, Readonly<Record<string, readonly Part[]>>>> = {
    Ashkenaz: {
        KiddushLevanah: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        KiddushLevanahTana: [15],
    },
    Sfard: {
        // Said three times, as the direction left out (7) said.
        KiddushLevanah: [3, 5, 6, [8, 'שלוש פעמים: '], 9, 10, 11, 12, 13, 14, 15],
        KiddushLevanahTana: [18],
    },
    EdotMizrach: {
        KiddushLevanahAfterPsalm19: [2],
        KiddushLevanah: [6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
        KiddushLevanahTana: [18],
        KiddushLevanahAfterKadish: [23, 24, 25],
    },
    Baladi: {
        KiddushLevanahTana: [0],
        KiddushLevanah: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
        KiddushLevanahBeforeKadish: [17, 18],
        KiddushLevanahAfterKadish: [23],
    },
};

/**
 * Word-for-word edits of each part, made before the instructions are marked: an instruction run into the text, or
 * after it, is put before it with a colon ("שלוש פעמים: …"), so it is marked like the others.
 */
const EDITS: Readonly<Record<string, readonly (readonly [RegExp, string])[]>> = {
    Ashkenaz: [
        [/^ג"פ /gm, 'שלוש פעמים: '],
        [/^(אומרים לג' גברי|ומשיבים) /gm, '$1: '],
    ],
    Sfard: [[/\(([^()]*)ג"פ:\)/g, '$1שלוש פעמים:']],
    EdotMizrach: [
        // A direction for moving.
        [/ ידלג ג"פ /g, ' '],
        // The verse ending לשם יחוד is said twice: its own paragraph.
        [/ (וִיהִי .*): שתי פעמים$/gm, '\n\nשתי פעמים: $1:'],
        [/^(.*) שבע פעמים$/gm, 'שבע פעמים: $1'],
        [/^(.*) שלש פעמים\. (.*)$/gm, 'שלוש פעמים: $1. $2'],
        [/שלש פעמים/g, 'שלוש פעמים'],
    ],
    Baladi: [
        [/^(אומרים זה לזה) (.*) ג' פעמים\.$/gm, '$1 שלוש פעמים: $2.'],
        [/שלש פעמים/g, 'שלוש פעמים'],
    ],
};

/** Words the sources left without a holam, and their corrections. */
const CORRECTIONS: Readonly<Record<string, string>> = {
    שֶׁלּא: 'שֶׁלֹּא',
    מַלְכוּתו: 'מַלְכוּתוֹ',
    יוצְרֵךְ: 'יוֹצְרֵךְ',
    דּודִי: 'דּוֹדִי',
    עולָה: 'עוֹלָה',
    כְּמו: 'כְּמוֹ',
    הַמְּארוֹת: 'הַמְּאֹרוֹת',
    רְצון: 'רְצוֹן',
};

/** The app's conventions, for every source. */
function normalize(paragraph: string): string {
    return (
        // The points in Unicode's order (a shin's dot after its vowel, say), so the corrections match however they
        // were typed.
        normalizeNiqqud(paragraph.normalize('NFC'), CORRECTIONS_NFC)
            // Verse references ("(תהילים י״ט:א׳-ג׳)") and the Ben Ish Chai's ("(בא"ח ש"ב ויקרא הכ"ג)").
            .replace(/\s*\((?:תהילים|תהלים|בא"ח)[^)]*\)/g, '')
            .replace(/יְהֹוָה|יְהוָה/g, 'יְיָ')
            // A ketiv and its keri ("ששי [שֵׁשׁ]"): the keri is said.
            .replace(/[א-ת]+ \[([^\]]+)\]/g, '$1')
            // The congregation's responses, as instructions: "[אָמֵן]", "(אָמֵן)".
            .replace(/[[(]אָמֵן[\])]/g, '(אמן)')
            .replace(/[ \t]{2,}/g, ' ')
            .trim()
    );
}

const CORRECTIONS_NFC = Object.fromEntries(
    Object.entries(CORRECTIONS).map(([wrong, right]) => [wrong.normalize('NFC'), right.normalize('NFC')]),
);

async function fetchSefaria({ ref, version }: SefariaSource): Promise<string[]> {
    const url = `${SEFARIA}/${encodeURIComponent(ref)}?version=${encodeURIComponent(`hebrew|${version}`)}&return_format=text_only`;
    const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (!response.ok) {
        throw new Error(`${ref}: HTTP ${response.status}`);
    }
    const json = (await response.json()) as { versions: { versionTitle: string; license: string; text: unknown }[] };
    const found = json.versions.find((v) => v.versionTitle === version);
    if (!found) {
        throw new Error(`${ref}: no version "${version}"`);
    }
    console.log(`${ref}: "${found.versionTitle}" (${found.license})`);
    const flatten = (value: unknown): string[] => (Array.isArray(value) ? value.flatMap(flatten) : [String(value)]);
    return flatten(found.text);
}

async function fetchBaladi(): Promise<string[]> {
    const { html, revid } = await fetchRendered(BALADI_PAGE);
    console.log(`${BALADI_PAGE} (revision ${revid})`);
    // The page has no headings; the psalms' names (in green) go, like the other sources' verse references.
    const body = html.replace(/<small><font color="green">[\s\S]*?<\/font><\/small>(<br \/>)?/g, '');
    return toSections(`<h2>-</h2>${body}`)[0].paragraphs;
}

async function main(): Promise<void> {
    const sources: Record<string, string[]> = {};
    for (const [nusach, source] of Object.entries(SEFARIA_SOURCES)) {
        sources[nusach] = await fetchSefaria(source);
    }
    sources.Baladi = await fetchBaladi();

    if (process.argv.includes('--list')) {
        for (const [nusach, paragraphs] of Object.entries(sources)) {
            paragraphs.forEach((p, i) => console.log(`${nusach} ${i}: ${normalize(p).slice(0, 70)}`));
        }
        return;
    }

    let suspectCount = 0;
    for (const [nusach, paragraphs] of Object.entries(sources)) {
        const file = resolve(textsDir, `Prayers${nusach}.json`);
        const texts = JSON.parse(readFileSync(file, 'utf8')) as Record<string, string>;
        const unused = new Set(EDITS[nusach]);
        // Keys an earlier import wrote that are no longer made.
        const stale = new Set(Object.keys(texts).filter((key) => key.startsWith('KiddushLevanah')));

        for (const [key, parts] of Object.entries(PIECES[nusach])) {
            let text = parts
                .map((part) =>
                    typeof part === 'number' ? normalize(paragraphs[part]) : part[1] + normalize(paragraphs[part[0]]),
                )
                .join('\n\n');
            for (const edit of EDITS[nusach]) {
                if (text.match(edit[0])) {
                    text = text.replaceAll(edit[0], edit[1]);
                    unused.delete(edit);
                }
            }

            const suspects = findSuspectWords(text);
            suspectCount += suspects.length;
            for (const suspect of suspects) {
                console.log(`  ${nusach} ${key} suspect: ${suspect}`);
            }
            texts[key] = markInstructions(text);
            stale.delete(key);
        }

        if (unused.size > 0) {
            throw new Error(
                `${nusach}: edits that found nothing: ${[...unused].map(([from]) => String(from)).join(', ')}`,
            );
        }
        for (const key of stale) {
            delete texts[key];
        }
        writeFileSync(file, JSON.stringify(texts, null, 2) + '\n');
        console.log(`Wrote ${Object.keys(PIECES[nusach]).join(', ')} to ${file}.`);
    }
    console.log(`${suspectCount} words to review.`);
}

await main();
