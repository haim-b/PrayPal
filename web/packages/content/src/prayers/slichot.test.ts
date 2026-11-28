/** Issue #39: Slichot in Shacharit on the fasts, for Sfard and Ashkenaz. */
import { describe, expect, it } from 'vitest';
import { Nusach } from '@praypal/contracts';
import Slichot from '../texts/Slichot.json';
import { plain, generatePlain } from './test-documents';

const FASTS = [
    { name: '10 Tevet', date: new Date(2025, 11, 30, 8) },
    { name: 'Taanit Esther', date: new Date(2026, 2, 2, 8) },
    { name: '17 Tammuz', date: new Date(2026, 6, 2, 8) },
];
const TITLE = Slichot.Title;
/** The confession's first words, in the Slichot and in Tachanun (punctuated differently in each). */
const ASHAMNU = /אשמנו[.,]? בגדנו/;

describe('Slichot', () => {
    for (const nusach of [Nusach.Sfard, Nusach.Ashkenaz]) {
        for (const { name, date } of FASTS) {
            it(`come after the Amida, before Avinu Malkenu and Tachanun, on ${name} (${Nusach[nusach]})`, async () => {
                const paragraphs = await generatePlain('Shacharit', nusach, date);
                const sections = [...new Set(paragraphs.map((p) => p.section))];

                const slichot = sections.indexOf(TITLE);
                expect(slichot).toBeGreaterThan(sections.indexOf('תפילת שמונה עשרה'));
                expect(slichot).toBeLessThan(sections.indexOf('אבינו מלכנו'));
                expect(slichot).toBeLessThan(sections.indexOf('סדר תחנון'));

                // Their own sections, each titled once.
                const titles = paragraphs.filter((p) => p.section === TITLE && p.title).map((p) => p.title);
                expect(titles).toContain('פתיחה');
                expect(titles).toContain('וידוי');
                expect(new Set(titles).size).toBe(titles.length);

                // The Viduy is said in the Slichot, not again in Tachanun.
                expect(paragraphs.filter((p) => ASHAMNU.test(p.text)).map((p) => p.section)).toEqual([TITLE]);
            });
        }
    }

    it('are not said on an ordinary day', async () => {
        const paragraphs = await generatePlain('Shacharit', Nusach.Sfard, new Date(2025, 10, 17, 8)); // A Monday.
        expect(paragraphs.some((p) => p.section === TITLE)).toBe(false);
        expect(paragraphs.some((p) => ASHAMNU.test(p.text))).toBe(true);
    });

    it('are not in Edot HaMizrach yet', async () => {
        const paragraphs = await generatePlain('Shacharit', Nusach.EdotMizrach, FASTS[0].date);
        expect(paragraphs.some((p) => p.section === TITLE)).toBe(false);
    });

    it('have every holam written out', () => {
        const text = Object.values(Slichot).join('\n');
        expect(text).not.toContain('ֺ');
        // The print habit of letting a shin's dot stand for the holam before it: שְׁלֹשׁ, not שְׁלשׁ.
        expect(plain(text)).toContain('שלש עשרה');
        expect(text).not.toMatch(/[ב-דז-טך-רת]ּ?ש[ְ-ׇּ]*ׁ/);
    });
});
