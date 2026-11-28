/** The logic behind the Psalms, Me'ein Shalosh, calendar and prayer direction screens. */
import { describe, expect, it } from 'vitest';
import { DummyLogger } from 'logger-interface';
import { Nusach } from '@praypal/contracts';
import { createJewishCalendar } from './day/calendar';
import { getCalendarMonth, isJewishLeapYear, shiftMonth } from './day/calendar-month';
import { getBearingToHarHabayit } from './day/prayer-direction';
import { ContentContext, type PrayerEnvironment } from './prayers/context';
import { buildMeeinShalosh, getMeeinShaloshFormat, NO_MEEIN_SHALOSH_CHOICES } from './prayers/meein-shalosh';
import {
    getPsalmParagraphIndex,
    getPsalmsMonthDayChoices,
    isValidPsalmChapterText,
    parsePsalmChapter,
} from './prayers/psalms-selection';
import PrayersAshkenaz from './texts/PrayersAshkenaz.json';
import PrayersBaladi from './texts/PrayersBaladi.json';
import PrayersEdotMizrach from './texts/PrayersEdotMizrach.json';
import PrayersSfard from './texts/PrayersSfard.json';
import Psalms from './texts/Psalms.json';

function createContext(nusach: Nusach): ContentContext {
    const env: PrayerEnvironment = {
        nusach,
        isInIsrael: true,
        showVeanenu: false,
        now: new Date(2025, 10, 20, 12),
        nightChatzot: new Date(2025, 10, 20, 0, 40),
        isLocationActive: true,
        hasLocation: true,
        requestCamera: async () => false,
        logger: new DummyLogger(),
    };
    return new ContentContext({ PrayersSfard, PrayersAshkenaz, PrayersEdotMizrach, PrayersBaladi, Psalms }, env);
}

describe('Psalms selection', () => {
    it('reads a chapter in digits or in Hebrew letters', () => {
        expect(parsePsalmChapter('23')).toBe(23);
        expect(parsePsalmChapter(' 7 ')).toBe(7);
        expect(parsePsalmChapter('קיט')).toBe(119);
        expect(parsePsalmChapter('כג')).toBe(23);
    });

    it('accepts only chapters 1 to 150, in digits or in letters', () => {
        for (const text of ['', '1', '150', ' 23 ', '+5', 'א', 'טו', 'טז', 'קיט', 'קנ']) {
            expect(isValidPsalmChapterText(text), text).toBe(true);
        }
        for (const text of ['0', '151', '-3', '1.5', 'abc', 'קנא', 'כך', 'יה', 'ם', 'ק נ', "כ'ג"]) {
            expect(isValidPsalmChapterText(text), text).toBe(false);
        }
    });

    it('counts the 11 paragraphs of chapter 119', () => {
        expect(getPsalmParagraphIndex(1)).toBe(0);
        expect(getPsalmParagraphIndex(119)).toBe(118);
        expect(getPsalmParagraphIndex(120)).toBe(129);
    });

    it('offers one choice per day of the month', () => {
        const choices = getPsalmsMonthDayChoices(createContext(Nusach.Sfard), 29);
        expect(choices).toHaveLength(29);
        expect(choices[14].title).toContain('ט"ו');
    });
});

describe("Me'ein Shalosh", () => {
    const ctx = createContext(Nusach.Sfard);
    const weekday = createJewishCalendar(new Date(2025, 10, 19, 12), true); // 28 Cheshvan 5786
    const roshChodesh = createJewishCalendar(new Date(2025, 10, 21, 12), true); // 1 Kislev 5786

    it('says nothing until a food is chosen', () => {
        expect(buildMeeinShalosh(ctx, getMeeinShaloshFormat(ctx, weekday), NO_MEEIN_SHALOSH_CHOICES)).toBeUndefined();
    });

    it('joins the chosen foods and adds Rosh Chodesh', () => {
        const choices = { ...NO_MEEIN_SHALOSH_CHOICES, mezonot: true, geffen: true };
        const regular = buildMeeinShalosh(ctx, getMeeinShaloshFormat(ctx, weekday), choices)!;
        const onRoshChodesh = buildMeeinShalosh(ctx, getMeeinShaloshFormat(ctx, roshChodesh), choices)!;

        expect(regular).toContain(ctx.current.MeeinShaloshMichya1);
        expect(regular).toContain(ctx.current.MeeinShaloshGeffen1);
        expect(regular).not.toContain(ctx.current.MeeinShaloshRoshChodesh);
        expect(onRoshChodesh).toContain(ctx.current.MeeinShaloshRoshChodesh);
    });
});

describe('Calendar month', () => {
    it('knows the leap years', () => {
        expect(isJewishLeapYear(5784)).toBe(true);
        expect(isJewishLeapYear(5786)).toBe(false);
        expect(isJewishLeapYear(5787)).toBe(true);
    });

    it('lays out Tishrei 5786 from Tuesday, with Rosh Hashana marked', () => {
        const days = getCalendarMonth(5786, 7, true);

        expect(days).toHaveLength(30);
        expect(days[0]).toMatchObject({ day: 1, dayTitle: 'א', column: 2, row: 1, hasEvent: true });
        // The first Sunday starts the second week.
        expect(days[5]).toMatchObject({ day: 6, column: 0, row: 2 });
        expect(days[1].civilTitle).toBe('24');
    });

    it('moves across years', () => {
        expect(shiftMonth(5786, 6, 1, true)).toEqual({ year: 5787, month: 7 });
        expect(shiftMonth(5786, 7, -1, true)).toEqual({ year: 5785, month: 6 });
        expect(shiftMonth(5787, 12, 1, true)).toEqual({ year: 5787, month: 13 });
    });
});

describe('Prayer direction', () => {
    it('points east from Tel Aviv and west from Amman', () => {
        const fromTelAviv = getBearingToHarHabayit({ latitude: 32.08, longitude: 34.78 });
        const fromAmman = getBearingToHarHabayit({ latitude: 31.95, longitude: 35.93 });

        expect(fromTelAviv).toBeGreaterThan(90);
        expect(fromTelAviv).toBeLessThan(130);
        expect(fromAmman).toBeGreaterThan(230);
        expect(fromAmman).toBeLessThan(270);
    });
});
