/** What the chazan's repetition leaves out of the Amida (issue #61). */
import { describe, expect, it } from 'vitest';
import { Nusach } from '@praypal/contracts';
import { generatePlain } from './test-documents';

/** Tuesday 18 November 2025. */
const REGULAR = new Date(2025, 10, 18, 12);
/** Monday 29 September 2025, 7 Tishrei 5786. */
const ASERET_YEMEI_TESHUVA = new Date(2025, 8, 29, 12);
/** Tuesday 30 December 2025, 10 Tevet 5786. */
const FAST = new Date(2025, 11, 30, 12);
/** Thursday 9 October 2025, Chol HaMoed Sukkot 5786. */
const CHOL_HAMOED = new Date(2025, 9, 9, 12);

const NUSACHS = [Nusach.Sfard, Nusach.Ashkenaz, Nusach.EdotMizrach, Nusach.Baladi];
const AMIDA = 'תפילת שמונה עשרה';
const MUSAF = 'תפילת מוסף';

const amida = async (textName: string, nusach: Nusach, day: Date, title = AMIDA) => {
    const paragraphs = (await generatePlain(textName, nusach, day)).filter((p) => p.section === title);
    expect(paragraphs.length).toBeGreaterThan(0);
    return paragraphs;
};
const count = (text: string, part: string) => text.split(part).length - 1;

describe("the chazan's repetition", () => {
    for (const nusach of NUSACHS) {
        const cases = [
            ...['Shacharit', 'Mincha'].flatMap((name) => [
                { name, day: REGULAR, dayName: 'a regular day', title: AMIDA, ending: 'האל הקדוש' },
                { name, day: ASERET_YEMEI_TESHUVA, dayName: 'Aseret Yemei Teshuva', title: AMIDA, ending: 'המלך הקדוש' },
                { name, day: FAST, dayName: 'a fast', title: AMIDA, ending: 'האל הקדוש' },
            ]),
            { name: 'Shacharit', day: CHOL_HAMOED, dayName: 'Chol HaMoed (Musaf)', title: MUSAF, ending: 'האל הקדוש' },
        ];

        for (const c of cases) {
            it(`${Nusach[nusach]} ${c.name} on ${c.dayName}: has the third blessing once, and no personal ending`, async () => {
                const said = (await amida(c.name, nusach, c.day, c.title)).filter((p) => !p.isSilentOnly);
                const text = said.map((p) => p.text).join('\n');

                expect(count(text, c.ending)).toBe(1);
                expect(text).not.toContain('יחיד אומר');
                expect(said.map((p) => p.title)).not.toContain('בתפילת הלחש אומר');
                expect(text).not.toContain('שפתי מדבר מרמה');
                expect(text).not.toContain('ושפתותי מדבר מרמה');
                expect(text).toContain('יהיו לרצון');
                // Its own parts stay.
                expect(said.map((p) => p.title)).toContain('מודים דרבנן');
            });
        }

        it(`${Nusach[nusach]} Arvit has none`, async () => {
            for (const day of [REGULAR, FAST]) {
                expect((await generatePlain('Arvit', nusach, day)).some((p) => p.isSilentOnly)).toBe(false);
            }
        });
    }
});
