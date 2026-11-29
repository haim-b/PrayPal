/**
 * Imports Megillat Eicha (Lamentations), read in Arvit on Tisha B'Av (issue #57).
 *
 *   npm run eicha          (from web/; needs network)
 *
 * Output (committed): packages/content/src/texts/Lamentations.json, like the Torah books' texts: one entry per
 * chapter ("Chapter1"…), its verses separated by "&", pointed and with cantillation, a ketiv followed by its qere in
 * parentheses ("ונשוב (וְנָשׁוּבָה)"), and God's name as "יְהוָה".
 *
 * Source: Sefaria's "Miqra according to the Masorah" (CC BY-SA), which marks the ketiv and qere apart.
 */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeEntities } from './wikisource';

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(webRoot, 'packages/content/src/texts/Lamentations.json');

const VERSION = 'Miqra according to the Masorah';
const URL = `https://www.sefaria.org/api/v3/texts/Lamentations?version=${encodeURIComponent(`hebrew|${VERSION}`)}`;
const USER_AGENT = 'PrayPal-text-import/1.0 (https://github.com/haim-b/PrayPal)';

/** Cantillation, between a letter and its points. */
const MARK = '[\\u0591-\\u05C7]*';

/** A verse in the Torah texts' conventions. */
function toVerse(html: string): string {
    return (
        decodeEntities(
            html
                // A ketiv and its qere, in either order: the ketiv, then the qere in parentheses.
                .replace(
                    /<span class="mam-kq">(?:<span class="mam-kq-k">\(([^)]*)\)<\/span>\s*<span class="mam-kq-q">\[([^\]]*)\]<\/span>|<span class="mam-kq-q">\[([^\]]*)\]<\/span>\s*<span class="mam-kq-k">\(([^)]*)\)<\/span>)<\/span>/g,
                    (
                        _,
                        k1: string | undefined,
                        q1: string | undefined,
                        q2: string | undefined,
                        k2: string | undefined,
                    ) => `${k1 ?? k2} (${q1 ?? q2})`,
                )
                // The open and closed paragraph marks.
                .replace(/<span class="mam-spi-[^"]*">[^<]*<\/span>/g, '')
                .replace(/<[^>]+>/g, '')
                .replace(/&thinsp;/g, ' '),
        )
            .replace(/[\u2009\u00A0]/g, ' ')
            // God's name as the Torah texts write it, without the holam.
            .replace(new RegExp(`(י${MARK}ה)\\u05B9(?=${MARK}ו${MARK}ה)`, 'g'), '$1')
            // The Torah texts have no qamatz katan.
            .replace(/\u05C7/g, '\u05B8')
            .replace(/\s+/g, ' ')
            .trim()
    );
}

async function main(): Promise<void> {
    const response = await fetch(URL, { headers: { 'User-Agent': USER_AGENT } });
    if (!response.ok) {
        throw new Error(`Lamentations: HTTP ${response.status}`);
    }
    const json = (await response.json()) as { versions: { versionTitle: string; license: string; text: string[][] }[] };
    const version = json.versions.find((v) => v.versionTitle === VERSION);
    if (!version) {
        throw new Error(`Lamentations: no version "${VERSION}"`);
    }
    console.log(`Lamentations: "${version.versionTitle}" (${version.license})`);

    const result: Record<string, string> = {};
    version.text.forEach((chapter, i) => {
        const verses = chapter.map(toVerse);
        const leftovers = verses.filter((verse) => /[<>{}[\]&]|יְהֹו/.test(verse));
        if (leftovers.length > 0) {
            throw new Error(`Chapter ${i + 1}: markup left in ${leftovers.join(' | ')}`);
        }
        result[`Chapter${i + 1}`] = verses.join('&');
        console.log(`Chapter ${i + 1}: ${verses.length} verses`);
    });

    writeFileSync(output, JSON.stringify(result, null, 2) + '\n');
    console.log(`Wrote ${output}.`);
}

await main();
