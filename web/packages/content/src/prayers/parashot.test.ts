/** The Shacharit Torah reading on Rosh Chodesh Tevet, during Hanukkah (issue #54). */
import { describe, expect, it } from 'vitest';
import { DummyLogger } from 'logger-interface';
import { Nusach } from '@praypal/contracts';
import { createJewishCalendar } from '../day/calendar';
import Deuteronomy from '../texts/Deuteronomy.json';
import Exodus from '../texts/Exodus.json';
import Genesis from '../texts/Genesis.json';
import Leviticus from '../texts/Leviticus.json';
import Numbers from '../texts/Numbers.json';
import PrayersAshkenaz from '../texts/PrayersAshkenaz.json';
import PrayersBaladi from '../texts/PrayersBaladi.json';
import PrayersEdotMizrach from '../texts/PrayersEdotMizrach.json';
import PrayersSfard from '../texts/PrayersSfard.json';
import Psalms from '../texts/Psalms.json';
import { ContentContext } from './context';
import type { ParagraphModel } from './models';
import { Parashot } from './parashot';

const ctx = new ContentContext(
    {
        PrayersSfard,
        PrayersAshkenaz,
        PrayersEdotMizrach,
        PrayersBaladi,
        Psalms,
        torah: { Genesis, Exodus, Leviticus, Numbers, Deuteronomy },
    },
    {
        nusach: Nusach.Sfard,
        isInIsrael: true,
        showVeanenu: false,
        now: new Date(2025, 11, 21, 8),
        nightChatzot: new Date(2025, 11, 21, 23, 40),
        isLocationActive: true,
        hasLocation: true,
        requestCamera: async () => true,
        logger: new DummyLogger(),
    },
);

const pasuk = (chapter: number, verse: number) =>
    (Numbers as Record<string, string>)[`Chapter${chapter}`].split('&')[verse - 1].trim();
const text = (p: ParagraphModel) => p.content.map((r) => r.text).join('');
const count = (haystack: string, needle: string) => haystack.split(needle).length - 1;

describe('Torah reading on Rosh Chodesh during Hanukkah', () => {
    // Kislev had 30 days in 5785 and 5786, so both 30 Kislev (day 6) and 1 Tevet (day 7) are Rosh Chodesh.
    const cases = [
        { date: new Date(2025, 11, 20, 12), day: 6, first: 42 },
        { date: new Date(2025, 11, 21, 12), day: 7, first: 48 },
        { date: new Date(2024, 11, 31, 12), day: 6, first: 42 },
    ];

    for (const { date, day, first } of cases) {
        it(`reads three readers of Rosh Chodesh and Hanukkah day ${day} in the second book (${date.toDateString()})`, () => {
            const jc = createJewishCalendar(date, true);
            expect(jc.isRoshChodesh() && jc.getDayOfChanukah()).toBe(day);

            const readers = [...new Parashot(ctx).getParashaReadingForShacharit(jc)];

            expect(readers.map((r) => r.title)).toEqual(['כהן', 'לוי', 'ישראל', 'רביעי (בספר שני)']);

            const israel = text(readers[2]);
            expect(israel).toContain(pasuk(28, 6));
            expect(israel).toContain(pasuk(28, 15));

            const fourth = text(readers[3]);
            for (let verse = first; verse < first + 6; verse++) {
                expect(count(fourth, pasuk(7, verse))).toBe(1);
            }
            expect(fourth).not.toContain(pasuk(7, first - 1));
            expect(fourth).not.toContain(pasuk(7, first + 6));
        });
    }
});
