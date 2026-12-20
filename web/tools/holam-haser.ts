/**
 * Marks every holam on a vav that is a consonant (as in מִצְוֹת and עֲוֹן) with its own character, U+05BA, which the
 * prayer font draws between the vav and the next letter, not over the vav. One character replaces one, so the texts
 * keep their lengths.
 *
 *   npm run holam-haser   (from web/)
 *
 * Run it after importing or editing any text. Running it again changes nothing.
 *
 * The vav is a consonant if the letter before it has a vowel of its own. Otherwise the holam is the vav's vowel
 * (holam male, as in שָׁלוֹם) and stays as it is. Some texts (the Torah's) mark a consonant vav by putting a zero-width
 * joiner before its holam; that holam is changed too.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const textsDir = resolve(dirname(fileURLToPath(import.meta.url)), '../packages/content/src/texts');

const FILES = [
    ...['PrayersSfard', 'PrayersAshkenaz', 'PrayersEdotMizrach', 'PrayersBaladi', 'Psalms', 'Lamentations'],
    ...['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy'],
    ...['AppResources', 'CommonResources', 'Slichot', 'Kinnot', 'Books'],
];

const HOLAM = '\u05B9';
const HOLAM_HASER = '\u05BA';
/** The vowels, sheva among them. Not a holam: in these texts a holam before a vav is a shin's dot typed wrong (כְּשֹוֹנֵא). */
const VOWEL = '[\u05B0-\u05B8\u05BB\u05C7]';
/** Points and cantillation, and the joiners some texts have inside words, as in `tools/kamatz-katan.ts`. */
const MARK = '[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7\u034F\u200D]';
/** The vav's other marks, which may come before its holam. */
const VAV_MARK = '[\u0591-\u05B8\u05BB-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7\u034F]';

const AFTER_VOWEL = new RegExp(`(?<=${VOWEL}${MARK}*)\u05D5(${VAV_MARK}*)${HOLAM}`, 'g');
const AFTER_JOINER = new RegExp(`\u05D5(${VAV_MARK}*\u200D${VAV_MARK}*)${HOLAM}`, 'g');

let total = 0;
for (const name of FILES) {
    const path = resolve(textsDir, `${name}.json`);
    const source = readFileSync(path, 'utf8');
    let count = 0;
    const toHaser = (_: string, marks: string) => {
        count++;
        return `\u05D5${marks}${HOLAM_HASER}`;
    };
    const output = source.replace(AFTER_VOWEL, toHaser).replace(AFTER_JOINER, toHaser);
    if (output !== source) {
        writeFileSync(path, output);
    }
    console.log(`${name}: ${count} changed`);
    total += count;
}
console.log(`Total: ${total} changed`);
