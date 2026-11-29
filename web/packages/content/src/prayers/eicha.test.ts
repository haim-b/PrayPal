/** Issue #57: Megillat Eicha in Arvit on Tisha B'Av, in each nusach. */
import { describe, expect, it } from 'vitest';
import { Nusach } from '@praypal/contracts';
import { generatePlain } from './test-documents';

const EICHA = 'מגילת איכה';
const KINNOT = 'קינות';

// The test documents take the day from the date as is, so the night is given after midnight. Thursday 9 Av 5786.
const NIGHT = new Date(2026, 6, 23, 0, 30);
const DAY = new Date(2026, 6, 23, 9);

const sectionsOf = (paragraphs: { section: string }[]) =>
    paragraphs.map((p) => p.section).filter((s, i, all) => s !== all[i - 1]);

describe('Eicha', () => {
    it('has the five chapters, and השיבנו again at the end', async () => {
        const eicha = (await generatePlain('Arvit', Nusach.Sfard, NIGHT)).filter((p) => p.section === EICHA);

        expect(eicha.map((p) => p.title)).toEqual(['פרק א', 'פרק ב', 'פרק ג', 'פרק ד', 'פרק ה']);
        // (`plain` drops the paseq, the maqaf and the sof pasuq too.)
        expect(eicha[0].text).toMatch(/^איכה +ישבה בדד/);
        // A ketiv, then its qere; God's name as in the Torah texts.
        expect(eicha[4].text).toContain('ונשוב (ונשובה)');
        expect(eicha[4].text).toMatch(
            /כי אםמאס מאסתנו קצפת עלינו עדמאד השיבנו יהוה +אליך ונשוב \(ונשובה\) חדש ימינו כקדם$/,
        );
    });

    for (const nusach of [Nusach.Sfard, Nusach.Ashkenaz]) {
        it(`comes after the Kaddish, right before the Kinnot (${Nusach[nusach]})`, async () => {
            const sections = sectionsOf(await generatePlain('Arvit', nusach, NIGHT));
            expect(sections.indexOf(EICHA)).toBe(sections.indexOf('קדיש שלם') + 1);
            expect(sections.indexOf(KINNOT)).toBe(sections.indexOf(EICHA) + 1);
        });
    }

    for (const nusach of [Nusach.EdotMizrach, Nusach.Baladi]) {
        it(`comes after למי אבכה, before the Kinnot (${Nusach[nusach]})`, async () => {
            const paragraphs = await generatePlain('Arvit', nusach, NIGHT);
            const sections = sectionsOf(paragraphs);
            const eicha = sections.indexOf(EICHA);

            // למי אבכה just before it, under its own title, and no Kinnot before it (but those before Arvit).
            expect(sections[eicha - 1]).toBe(nusach === Nusach.Baladi ? 'קריאת איכה' : 'למי אבכה');
            expect(
                paragraphs.find((p) => p.section === sections[eicha - 1] && p.text.includes('למי אבכה')),
            ).toBeDefined();
            expect(sections.slice(0, eicha)).not.toContain(KINNOT);
            expect(sections[eicha + 1]).toBe(KINNOT);
        });
    }

    it("isn't read on other nights, nor in Shacharit", async () => {
        expect(sectionsOf(await generatePlain('Arvit', Nusach.Sfard, new Date(2026, 6, 20, 0, 30)))).not.toContain(
            EICHA,
        );
        for (const nusach of [Nusach.Sfard, Nusach.Ashkenaz, Nusach.EdotMizrach, Nusach.Baladi]) {
            expect(sectionsOf(await generatePlain('Shacharit', nusach, DAY))).not.toContain(EICHA);
        }
    });
});
