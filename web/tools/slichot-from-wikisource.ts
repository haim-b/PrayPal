/**
 * Imports the fast-day Slichot from Hebrew Wikisource (issue #39).
 *
 *   npm run slichot          (from web/; needs network)
 *
 * Output (committed): packages/content/src/texts/Slichot.json: "Title", and one entry per fast whose value is the
 * whole text: sections start with a "## <title>" line, paragraphs are separated by blank lines.
 *
 * Wikisource's nusach Sfard pages for these fasts transclude the Ashkenaz (Polin) pages, so one text serves both. The
 * license, the niqqud conventions and the check are in `wikisource.ts`.
 */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { markInstructions } from './instructions';
import { fetchRendered, findSuspectWords, toSections } from './wikisource';

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(webRoot, 'packages/content/src/texts/Slichot.json');

/** The fasts, by the key Shacharit looks up, and their Wikisource pages. */
const PAGES: Readonly<Record<string, string>> = {
    Tevet10: 'סידור/נוסח אשכנז/סליחות לעשרה בטבת',
    Esther: 'סידור/נוסח אשכנז/סליחות לתענית אסתר',
    Tammuz17: 'סידור/נוסח אשכנז/סליחות לשבעה עשר בתמוז',
};

/** Words Wikisource left without a holam that no general rule restores, and their corrections. */
const CORRECTIONS: Readonly<Record<string, string>> = {
    'תַּהֲפךְ': 'תַּהֲפֹךְ',
};

/** Words the check flags that are correct as they are. */
const KNOWN_CORRECT: ReadonlySet<string> = new Set([
    // Isaiah 44:22, spelled as in the Masoretic text.
    'חַטֹּאותֶיךָ',
]);

async function main(): Promise<void> {
    // The section's title in Shacharit.
    const result: Record<string, string> = { Title: 'סליחות' };
    let suspectCount = 0;

    for (const [key, page] of Object.entries(PAGES)) {
        const { html, revid } = await fetchRendered(page);
        // A heading whose paragraphs are all under sub-headings (such as "פיוטים") is left out.
        const sections = toSections(html, { corrections: CORRECTIONS }).filter((section) => section.paragraphs.length > 0);
        const text = sections.map((s) => `## ${s.title}\n${s.paragraphs.join('\n\n')}`).join('\n\n');
        result[key] = markInstructions(text);

        const suspects = findSuspectWords(text, KNOWN_CORRECT);
        suspectCount += suspects.length;
        console.log(`${key}: ${page} (revision ${revid}), ${sections.length} sections, ${text.length} characters`);
        for (const suspect of suspects) {
            console.log(`  suspect: ${suspect}`);
        }
    }

    writeFileSync(output, JSON.stringify(result, null, 2) + '\n');
    console.log(`Wrote ${output}. ${suspectCount} words to review.`);
}

await main();
