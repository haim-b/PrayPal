/** When Purim is celebrated (issue #71): on the 14th of Adar, the 15th, or both. */
import { describe, expect, it } from 'vitest';
import { Nusach, PurimDays } from '@praypal/contracts';
import { JewishCalendar } from '../day/calendar';
import { isJewishLeapYear, jewishCalendarToDate } from '../day/calendar-month';
import { generateDocument, toPlain, type PlainParagraph } from './test-documents';

const { Fourteenth, Fifteenth, Both } = PurimDays;
const CHOICES = [Fourteenth, Fifteenth, Both];
const NUSACHS = [Nusach.Sfard, Nusach.Ashkenaz, Nusach.EdotMizrach, Nusach.Baladi];

/** A day of the Adar in which the 14th is on the given weekday (1 = Sunday), in the first such year from 5785. */
function adar(day: number, weekdayOf14: number): Date {
    for (let year = 5785; ; year++) {
        const month = isJewishLeapYear(year) ? JewishCalendar.ADAR_II : JewishCalendar.ADAR;
        if (new JewishCalendar(year, month, 14, true).getDayOfWeek() === weekdayOf14) {
            return jewishCalendarToDate(new JewishCalendar(year, month, day, true));
        }
    }
}

const generate = async (textName: string, nusach: Nusach, now: Date, purimDays?: PurimDays) =>
    toPlain(await generateDocument(textName, nusach, now, { purimDays }));

const has = (paragraphs: readonly PlainParagraph[], text: string) => paragraphs.some((p) => p.text.includes(text));
const AL_HANISSIM = 'בימי מרדכי ואסתר';
const PURIM_READING = 'ויבא עמלק';
/** Said as the ark is opened. */
const TACHANUN_DAY_VERSES = 'ארך אפים ורב חסד ואמת';
const hasTachanun = (paragraphs: readonly PlainParagraph[]) => paragraphs.some((p) => p.section.includes('תחנון'));
const squeeze = (text: string) => text.replace(/[^א-ת]/g, '');
/** Psalm 20. */
const hasLamnatzeach = (paragraphs: readonly PlainParagraph[]) =>
    paragraphs.some((p) => /יענך(יהוה|ה|יי)ביוםצרה/.test(squeeze(p.text)));

for (const nusach of NUSACHS) {
    describe(`Purim in ${Nusach[nusach]}`, () => {
        // Purim is on a Sunday, Tuesday, Thursday or Friday.
        for (const weekday of [1, 3, 5, 6]) {
            for (const choice of CHOICES) {
                it(`14th on day ${weekday}, ${PurimDays[choice]}`, async () => {
                    for (const day of [14, 15]) {
                        const now = adar(day, weekday);
                        const isPurim = choice === Both || (choice === Fourteenth) === (day === 14);
                        const texts = day === 15 && weekday === 6 ? ['BirkatHamazon'] : ['BirkatHamazon', 'Shacharit', 'Mincha', 'Arvit'];

                        for (const text of texts) {
                            const document = await generate(text, nusach, now, choice);
                            expect([day, text, has(document, AL_HANISSIM)]).toEqual([day, text, isPurim]);
                            expect(hasTachanun(document)).toBe(false);

                            if (text === 'Shacharit') {
                                expect([day, has(document, PURIM_READING)]).toEqual([day, isPurim && !(choice === Both && day === 15)]);
                                expect(hasLamnatzeach(document)).toBe(false);
                                expect(has(document, TACHANUN_DAY_VERSES)).toBe(false);
                            }
                        }
                    }
                });
            }
        }

        it('reads the weekly portion on a Thursday that is not the town’s Purim', async () => {
            const count = async (choice: PurimDays) =>
                (await generate('Shacharit', nusach, adar(14, 5), choice)).filter((p) => p.part === 'torahReading').length;
            expect(await count(Fifteenth)).toBeGreaterThanOrEqual(3);
        });

        it('has the verses before the reading only on a Monday with Tachanun', async () => {
            // The 15th on a Monday, and a week later.
            const [purim, regular] = await Promise.all([15, 22].map((day) => generate('Shacharit', nusach, adar(day, 1))));
            expect([has(purim, TACHANUN_DAY_VERSES), has(regular, TACHANUN_DAY_VERSES)]).toEqual([false, true]);
        });

        it('has no Tachanun on the Sunday after a Shabbat Purim, only in a walled town', async () => {
            const sunday = adar(16, 6);
            expect(sunday.getDay()).toBe(0);
            for (const choice of CHOICES) {
                const shacharit = await generate('Shacharit', nusach, sunday, choice);
                expect([hasTachanun(shacharit), hasLamnatzeach(shacharit)]).toEqual([choice !== Fifteenth, choice !== Fifteenth]);
                expect(hasTachanun(await generate('Mincha', nusach, sunday, choice))).toBe(choice !== Fifteenth);
                expect(has(await generate('BirkatHamazon', nusach, sunday, choice), AL_HANISSIM)).toBe(false);
            }
            // Another 16th of Adar is a regular day there too.
            expect(hasTachanun(await generate('Shacharit', nusach, adar(16, 3), Fifteenth))).toBe(true);
        });

        it('is the same on other days, and without a choice', async () => {
            for (const now of [adar(13, 3), adar(17, 3), new Date(2025, 11, 16, 12)]) {
                const usual = await generate('Shacharit', nusach, now);
                for (const choice of CHOICES) {
                    expect(await generate('Shacharit', nusach, now, choice)).toEqual(usual);
                }
            }
            expect(await generate('Shacharit', nusach, adar(14, 3))).toEqual(await generate('Shacharit', nusach, adar(14, 3), Fourteenth));
        });
    });
}

it('says the Purim psalm on the day of the reading', async () => {
    for (const [nusach, psalm] of [
        [Nusach.EdotMizrach, 'אילת השחר'],
        [Nusach.Baladi, 'אל דמי לך'],
    ] as const) {
        const days = async (choice: PurimDays) =>
            Promise.all([14, 15].map(async (day) => has(await generate('Shacharit', nusach, adar(day, 3), choice), psalm)));
        expect(await days(Fourteenth)).toEqual([true, false]);
        expect(await days(Fifteenth)).toEqual([false, true]);
        expect(await days(Both)).toEqual([true, false]);
    }
});
