/**
 * Imports the Kinnot for Tisha B'Av from Hebrew Wikisource (issue #38).
 *
 *   npm run kinnot          (from web/; needs network)
 *
 * Output (committed): packages/content/src/texts/Kinnot.json: "Title", and one entry per set whose value is the whole
 * text: each kinnah starts with a "## <title>" line, paragraphs are separated by blank lines.
 *
 * The Ashkenaz (Polin) order serves nusach Sfard too. The page's notes on each kinnah's acrostic and author are left
 * out; its instructions (such as which kinnah is said only on Motzaei Shabbat) stay. The license, the niqqud
 * conventions and the check are in `wikisource.ts`.
 */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchRendered, findSuspectWords, toSections, type Section } from './wikisource';

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(webRoot, 'packages/content/src/texts/Kinnot.json');

const ASHKENAZ_PAGE = 'קינות לתשעה באב (אשכנז)';

/** The page's parts (its h2 headings), by the key Arvit and Shacharit look up. */
const ASHKENAZ_PARTS: Readonly<Record<string, string>> = {
    AshkenazNight: 'קינות לליל תשעה באב',
    AshkenazDay: 'קינות ליום תשעה באב',
};

/** Words Wikisource left without a vowel that no general rule restores, and their corrections. */
const CORRECTIONS: Readonly<Record<string, string>> = {
    'מאוּם': 'מְאוּם', // Daniel 1:4.
    'כּׁהֲנִים': 'כֹּהֲנִים', // A shin's dot where the holam goes.
    'בּצִמְאוֹן': 'בְּצִמְאוֹן',
    'בּידֵי': 'בִּידֵי',
    'בּיוֹם': 'בְּיוֹם',
    'בִּרְחובוֹת': 'בִּרְחוֹבוֹת',
    'הִצִּיתו': 'הִצִּיתוּ',
    'שָׁלפוּ': 'שָׁלְפוּ',
    'עֲדת': 'עֲדַת',
    'בַּעבוֹדוֹת': 'בַּעֲבוֹדוֹת',
    'עולָלַי': 'עוֹלָלַי',
    'שׁובֵר': 'שׁוֹבֵר',
    'כַּצּאֹן': 'כַּצֹּאן', // The holam on the alef.
    'אֲשׁר': 'אֲשֶׁר',
};

/** Words the check flags that are left as Wikisource has them. */
const KNOWN_CORRECT: ReadonlySet<string> = new Set<string>([
    // "סָח יֻלּד בְּתֶלֶף" (in "אז בהלך ירמיהו"): the lamed's vowel is missing, but which one isn't certain, and
    // Sefaria's text is Wikisource's.
    'יֻלּד',
]);

/** A note on the kinnah (its acrostic, author or sources), as opposed to an instruction for saying it. */
const NOTE = /^(סימן|מחבר|הקינה מיוסדת|הפיוט מיוסד|פסוקי איכה)/;

/** The page's notes, in gray boxes; the scholarly ones go. */
function dropNotes(html: string): string {
    return html.replace(
        /<span style="background-color: #F3F6FB;"><small><font color="black"><span style="font-family:narkisim;">([\s\S]*?)<\/span><\/font><\/small><\/span>(<br \/>)?/g,
        (box: string, content: string) => (NOTE.test(content.replace(/<[^>]+>/g, '').trim()) ? '' : box),
    );
}

const POINTED = /[\u05B0-\u05BC]/;
const HEBREW_NUMBER = /^[א-ת]{1,3}$/;

/** A kinnah's title: its number and first words, pointed, as a jump-list entry ("א. זְכֹר יְיָ מֶה הָיָה לָנוּ"). */
function titleOf(section: Section): string {
    // The first pointed paragraph is the kinnah's; an instruction before it is unpointed.
    const firstLine = section.paragraphs.find((p) => POINTED.test(p))?.split('\n')[0] ?? '';
    const words = firstLine
        .split(/[/,.:;]/)[0]
        .replace(/[[\]()]/g, '')
        .split(/\s+/)
        .filter((w) => w)
        .slice(0, 5)
        .join(' ');
    return HEBREW_NUMBER.test(section.title) && words ? `${section.title}. ${words}` : section.title;
}

function toText(sections: readonly Section[]): string {
    return sections.map((s) => `## ${titleOf(s)}\n${s.paragraphs.join('\n\n')}`).join('\n\n');
}

async function main(): Promise<void> {
    // The section's title in the prayers.
    const result: Record<string, string> = { Title: 'קינות' };
    let suspectCount = 0;

    const { html, revid } = await fetchRendered(ASHKENAZ_PAGE);
    const sections = toSections(dropNotes(html), { levels: '2-3', corrections: CORRECTIONS });
    console.log(`${ASHKENAZ_PAGE} (revision ${revid})`);

    for (const [key, part] of Object.entries(ASHKENAZ_PARTS)) {
        const start = sections.findIndex((s) => s.level === 2 && s.title === part);
        if (start < 0) {
            throw new Error(`${ASHKENAZ_PAGE}: no part "${part}"`);
        }
        const end = sections.findIndex((s, i) => i > start && s.level === 2);
        const kinnot = sections.slice(start + 1, end < 0 ? undefined : end).filter((s) => s.paragraphs.length > 0);
        const text = toText(kinnot);
        result[key] = text;

        const suspects = findSuspectWords(text, KNOWN_CORRECT);
        suspectCount += suspects.length;
        console.log(`${key}: ${kinnot.length} kinnot, ${text.length} characters`);
        for (const kinnah of kinnot) {
            console.log(`  ${titleOf(kinnah)}`);
        }
        for (const suspect of suspects) {
            console.log(`  suspect: ${suspect}`);
        }
    }

    writeFileSync(output, JSON.stringify(result, null, 2) + '\n');
    console.log(`Wrote ${output}. ${suspectCount} words to review.`);
}

await main();
