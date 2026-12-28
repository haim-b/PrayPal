/** Issue #67: the prayers in the wording of a man or a woman. */
import { describe, expect, it } from 'vitest';
import { Gender, Nusach } from '@praypal/contracts';
import PrayersAshkenaz from '../texts/PrayersAshkenaz.json';
import PrayersBaladi from '../texts/PrayersBaladi.json';
import PrayersEdotMizrach from '../texts/PrayersEdotMizrach.json';
import PrayersSfard from '../texts/PrayersSfard.json';
import { genderText, genderTexts } from './gender-text';
import { generatePlain, plain } from './test-documents';

const NUSACHS = [Nusach.Sfard, Nusach.Ashkenaz, Nusach.EdotMizrach, Nusach.Baladi];
const WEEKDAY = new Date(2026, 10, 30, 9);
/** Talit without Tfillin. */
const CHOL_HAMOED = new Date(2026, 8, 29, 9);
const MARKERS = /לנקבה|האשה אומרת|גברים אומרים|נשים אומרות/;
const TALIT_TFILLIN = /טלית|תפילין|תפלין|בציצית/;

const shacharit = (nusach: Nusach, gender: Gender, date = WEEKDAY) =>
    generatePlain('Shacharit', nusach, date, true, undefined, gender);

const count = (text: string, part: string) => text.split(part).length - 1;

describe('genderText', () => {
    it('leaves the text as it is for both', () => {
        expect(genderText(PrayersSfard.ModeAni, Gender.Both)).toBe(PrayersSfard.ModeAni);
    });

    it('keeps one word, with its own niqqud', () => {
        expect(genderText('מוֹדֶה ~(לנקבה:~ מוֹדָה) אֲנִי', Gender.Male)).toBe('מוֹדֶה אֲנִי');
        expect(genderText('מוֹדֶה ~(לנקבה:~ מוֹדָה) אֲנִי', Gender.Female)).toBe('מוֹדָה אֲנִי');
    });

    it('keeps one block of blessings, and what everyone says around it', () => {
        const text = 'א\n\n~גברים אומרים:~\nב\nג\n\n~נשים אומרות:~\nד\nה\n\nו';
        expect(genderText(text, Gender.Male)).toBe('א\nב\nג\nו');
        expect(genderText(text, Gender.Female)).toBe('א\nד\nה\nו');
    });

    it('leaves no marker of the other wording in any text', () => {
        for (const texts of [PrayersSfard, PrayersAshkenaz, PrayersEdotMizrach, PrayersBaladi]) {
            for (const gender of [Gender.Male, Gender.Female]) {
                for (const [key, text] of Object.entries(genderTexts(texts, gender))) {
                    expect(plain(text), key).not.toMatch(MARKERS);
                }
            }
        }
    });
});

describe.each(NUSACHS.map((nusach) => [Nusach[nusach], nusach] as const))('Shacharit by gender (%s)', (_name, nusach) => {
    const inSection = async (gender: Gender, title: string) =>
        (await shacharit(nusach, gender))
            .filter((p) => p.section === title)
            .map((p) => p.text)
            .join('\n');

    it('has only the chosen blessings', async () => {
        const men = await inSection(Gender.Male, 'ברכות השחר');
        for (const said of ['שלא עשני גוי.', 'שלא עשני עבד.', 'שלא עשני אשה.']) {
            expect(count(men, said), said).toBe(1);
        }
        expect(men).not.toMatch(/גויה|שפחה|שעשני כרצונו/);

        const women = await inSection(Gender.Female, 'ברכות השחר');
        for (const said of ['שלא עשני גויה.', 'שלא עשני שפחה.', 'שעשני כרצונו.']) {
            expect(count(women, said), said).toBe(1);
        }
        expect(women).not.toMatch(/עשני (גוי\.|עבד|אשה)/);

        // The blessings everyone says are all still there.
        for (const text of [men, women]) {
            expect(count(text, 'לשכוי בינה')).toBe(1);
            expect(count(text, 'פוקח עורים')).toBe(1);
        }
        const both = await inSection(Gender.Both, 'ברכות השחר');
        for (const text of [men, women]) {
            expect(count(text, 'ותנומה מעפעפי')).toBe(count(both, 'ותנומה מעפעפי'));
        }
    });

    it('has one word for מודה', async () => {
        for (const gender of [Gender.Male, Gender.Female]) {
            const opening = (await shacharit(nusach, gender)).slice(0, 8).map((p) => p.text);
            expect(opening.filter((text) => text.includes('מודה אני לפניך'))).toHaveLength(2);
            expect(opening.join('\n')).not.toMatch(/מודה[^א-ת]*מודה|מודה\)/);
        }
    });

    it('has Talit and Tfillin only when not for a woman', async () => {
        for (const date of [WEEKDAY, CHOL_HAMOED]) {
            const all = await shacharit(nusach, Gender.Both, date);
            const women = await shacharit(nusach, Gender.Female, date);
            const mentions = (paragraphs: typeof all) =>
                paragraphs.filter((p) => TALIT_TFILLIN.test(p.section + p.title + p.text));

            expect(mentions(await shacharit(nusach, Gender.Male, date))).toEqual(mentions(all));
            expect(mentions(all).length).toBeGreaterThan(0);
            expect(mentions(women)).toEqual([]);

            // Nothing else is dropped.
            const talit = new Set(['טלית ותפילין', 'עטיפת טלית']);
            expect(women.map((p) => p.section)).toEqual(all.map((p) => p.section).filter((title) => !talit.has(title)));
        }
    });
});
