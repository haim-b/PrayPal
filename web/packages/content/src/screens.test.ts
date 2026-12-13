/** The logic behind the Psalms, Me'ein Shalosh, calendar and prayer direction screens. */
import { describe, expect, it } from 'vitest';
import { DummyLogger } from 'logger-interface';
import { Nusach } from '@praypal/contracts';
import { createJewishCalendar } from './day/calendar';
import { getCalendarMonth, isJewishLeapYear, shiftMonth } from './day/calendar-month';
import { getBearingToHarHabayit, HAR_HABAYIT } from './day/prayer-direction';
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

    it("ends Baladi's once for the wine and the fruit, with no slots left", () => {
        const baladi = createContext(Nusach.Baladi);
        const points = /[\u0591-\u05BD\u05BF-\u05C7]/g;
        const build = (choices: Partial<typeof NO_MEEIN_SHALOSH_CHOICES>) =>
            buildMeeinShalosh(baladi, getMeeinShaloshFormat(baladi, weekday), { ...NO_MEEIN_SHALOSH_CHOICES, ...choices })!.replace(points, '');

        const all = build({ mezonot: true, geffen: true, geffenIsrael: true, fruit: true, fruitIsrael: true });
        expect(all).toMatch(/ברוך אתה יי, על הארץ ועל המחיה: ועל פירותיה:$/);
        expect(all).not.toMatch(/[{}]/);
        expect(build({ geffen: true })).toMatch(/על הארץ ועל הפירות:$/);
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

    /** The bearing worked out another way: the chord to the target, in the north and east directions where one stands. */
    function chordBearing(from: { latitude: number; longitude: number }): number {
        const point = ({ latitude, longitude }: { latitude: number; longitude: number }) => {
            const [lat, lon] = [(latitude * Math.PI) / 180, (longitude * Math.PI) / 180];
            return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
        };
        const [lat, lon] = [(from.latitude * Math.PI) / 180, (from.longitude * Math.PI) / 180];
        const p = point(from);
        const t = point(HAR_HABAYIT);
        const d = t.map((v, i) => v - p[i]);
        const north = [-Math.sin(lat) * Math.cos(lon), -Math.sin(lat) * Math.sin(lon), Math.cos(lat)];
        const east = [-Math.sin(lon), Math.cos(lon), 0];
        const dot = (a: number[], b: number[]) => a.reduce((sum, v, i) => sum + v * b[i], 0);
        return ((Math.atan2(dot(d, east), dot(d, north)) * 180) / Math.PI + 360) % 360;
    }

    it('aims at the Foundation Stone, from near and far (issue #60)', () => {
        const places = {
            kotelPlaza: { latitude: 31.7767, longitude: 35.2343 },
            newYork: { latitude: 40.7128, longitude: -74.006 },
            london: { latitude: 51.5074, longitude: -0.1278 },
            melbourne: { latitude: -37.8136, longitude: 144.9631 },
            telAviv: { latitude: 32.08, longitude: 34.78 },
        };
        for (const [name, place] of Object.entries(places)) {
            expect(getBearingToHarHabayit(place), name).toBeCloseTo(chordBearing(place), 6);
        }
        // From the Kotel plaza the Foundation Stone is north-east, up the Mount.
        expect(getBearingToHarHabayit(places.kotelPlaza)).toBeCloseTo(31.5, 0);
        expect(getBearingToHarHabayit(places.newYork)).toBeCloseTo(54, 0);
    });
});
