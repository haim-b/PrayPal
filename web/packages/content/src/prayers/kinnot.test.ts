/** Issue #38: the Kinnot on Tisha B'Av, in Arvit and Shacharit, in each nusach. */
import { describe, expect, it } from 'vitest';
import { Nusach } from '@praypal/contracts';
import Kinnot from '../texts/Kinnot.json';
import { generatePlain, plain } from './test-documents';

const TITLE = Kinnot.Title;

// The test documents take the day from the date as is, so the night is given after midnight.
const DAYS = [
    // Thursday 9 Av 5786.
    { name: "Tisha B'Av", night: new Date(2026, 6, 23, 0, 30), day: new Date(2026, 6, 23, 9) },
    // 9 Av 5785 was Shabbat; the fast was on Sunday, 10 Av.
    { name: 'the postponed fast', night: new Date(2025, 7, 3, 0, 30), day: new Date(2025, 7, 3, 9) },
];

function kinnotTitles(paragraphs: { section: string; title: string }[]): string[] {
    return paragraphs.filter((p) => p.section === TITLE && p.title).map((p) => plain(p.title));
}

describe('Kinnot', () => {
    for (const nusach of [Nusach.Sfard, Nusach.Ashkenaz]) {
        for (const { name, night, day } of DAYS) {
            it(`come in Arvit after the Kaddish, before Aleinu, on ${name} (${Nusach[nusach]})`, async () => {
                const paragraphs = await generatePlain('Arvit', nusach, night);
                const sections = [...new Set(paragraphs.map((p) => p.section))];

                const kinnot = sections.indexOf(TITLE);
                expect(kinnot).toBeGreaterThan(sections.indexOf('קדיש שלם'));
                expect(kinnot).toBeLessThan(sections.indexOf('עלינו לשבח'));

                const titles = kinnotTitles(paragraphs);
                expect(titles).toHaveLength(5);
                expect(titles[0]).toBe('א. זכר יי מה היה לנו');
            });

            it(`come in Shacharit after the Torah reading, before Ashrei, on ${name} (${Nusach[nusach]})`, async () => {
                const paragraphs = await generatePlain('Shacharit', nusach, day);
                const sections = [...new Set(paragraphs.map((p) => p.section))];

                const kinnot = sections.indexOf(TITLE);
                expect(kinnot).toBeGreaterThan(sections.indexOf('הוצאת ספר תורה'));
                expect(kinnot).toBeLessThan(sections.indexOf('אשרי'));

                const titles = kinnotTitles(paragraphs);
                expect(titles).toHaveLength(41);
                expect(titles[0]).toBe('ו. שבת סורו מני שמעוני עוכרי');
                expect(titles).toContain('מה. אלי ציון ועריה');
            });
        }
    }

    it('are not said on another fast', async () => {
        const paragraphs = await generatePlain('Shacharit', Nusach.Sfard, new Date(2026, 6, 2, 8)); // 17 Tammuz.
        expect(paragraphs.some((p) => p.section === TITLE)).toBe(false);
    });

    const sectionsOf = async (textName: string, nusach: Nusach, now: Date) => [
        ...new Set((await generatePlain(textName, nusach, now)).map((p) => p.section)),
    ];

    for (const { name, night, day } of DAYS) {
        it(`come in Edot HaMizrach Arvit before it and after the Amida, in place of the Kaddish, on ${name}`, async () => {
            const sections = await sectionsOf('Arvit', Nusach.EdotMizrach, night);
            const before = sections.indexOf('קינות לפני ערבית');
            const kinnot = sections.indexOf(TITLE);

            expect(before).toBeGreaterThanOrEqual(0);
            expect(before).toBeLessThan(sections.indexOf('תפילת שמונה עשרה'));
            expect(kinnot).toBeGreaterThan(sections.indexOf('תפילת שמונה עשרה'));
            expect(kinnot).toBeLessThan(sections.indexOf('עלינו לשבח'));
            expect(sections).not.toContain('קדיש שלם');
        });

        it(`come in Edot HaMizrach Shacharit as the ark is opened and after the reading, on ${name}`, async () => {
            const sections = await sectionsOf('Shacharit', Nusach.EdotMizrach, day);
            const torah = sections.indexOf('הוצאת ספר תורה');

            expect(sections.indexOf('קינות בפתיחת ההיכל')).toBe(torah - 1);
            expect(sections.indexOf(TITLE)).toBe(torah + 1);
        });

        it(`come in Baladi Arvit before it and after Aleinu, on ${name}`, async () => {
            const sections = await sectionsOf('Arvit', Nusach.Baladi, night);

            expect(sections.indexOf('קינות לפני ערבית')).toBeLessThan(sections.indexOf('תפילת שמונה עשרה'));
            expect(sections.indexOf(TITLE)).toBeGreaterThan(sections.indexOf('עלינו לשבח'));
            expect(sections).toContain('קדיש שלם');
        });

        it(`come in Baladi Shacharit before the Torah is taken out, with a comfort at the end, on ${name}`, async () => {
            const sections = await sectionsOf('Shacharit', Nusach.Baladi, day);

            expect(sections.indexOf(TITLE)).toBe(sections.indexOf('הוצאת ספר תורה') - 1);
            expect(sections.at(-1)).toBe('נחמה');
        });
    }

    it('leave out Eicha itself and its placeholders', () => {
        const titles = Object.entries(Kinnot)
            .filter(([key]) => !key.endsWith('Title'))
            .flatMap(([, text]) => [...text.matchAll(/^## (.*)$/gm)].map((m) => m[1]));
        expect(titles).not.toContain('איכה');
        expect(Object.values(Kinnot).join('\n')).not.toMatch(/^…$/m);
    });

    it('have their scholarly notes left out, and every holam written out', () => {
        const text = Object.values(Kinnot).join('\n');
        expect(text).not.toMatch(/^(סימן|מחבר)/m);
        expect(text).not.toContain('ֺ');
        expect(text).not.toMatch(/[ב-דז-טך-רת]ּ?ש[ְ-ׇּ]*ׁ/);
        // An instruction for saying a kinnah stays.
        expect(text).toContain('את הקינה הבאה אומרים כשליל תשעה באב חל במוצאי שבת.');
    });
});
