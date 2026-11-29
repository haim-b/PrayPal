import { describe, expect, it } from 'vitest';
import { DayCritical, Prayer, TimeCalcMethod } from '@praypal/contracts';
import { createJewishCalendar } from './calendar';
import {
    JERUSALEM,
    createZmanimCalendar,
    getCandleLighting,
    getCurrentPrayer,
    getDayInfo,
    getSofZmanTfila,
    getSunrise,
    getSunset,
    getUpcomingPrayers,
} from './zmanim';

// These tests run in Asia/Jerusalem (see vitest.config.ts). 21 June 2026 is a Sunday.
const at = (day: number, hours: number, minutes = 0) => new Date(2026, 5, day, hours, minutes);
const minutesOfDay = (d: Date) => d.getHours() * 60 + d.getMinutes();

function sameJewishDay(a: ReturnType<typeof getDayInfo>, date: Date) {
    const expected = createJewishCalendar(date, true);
    expect(a.jewishCalendar.getJewishYear()).toBe(expected.getJewishYear());
    expect(a.jewishCalendar.getJewishMonth()).toBe(expected.getJewishMonth());
    expect(a.jewishCalendar.getJewishDayOfMonth()).toBe(expected.getJewishDayOfMonth());
}

describe('sunrise and sunset in Jerusalem', () => {
    const zc = createZmanimCalendar(at(21, 12), JERUSALEM);

    it('are at the expected times on the summer solstice', () => {
        const sunrise = getSunrise(zc)!;
        const sunset = getSunset(zc)!;
        expect(sunrise.getDate()).toBe(21);
        expect(minutesOfDay(sunrise)).toBeGreaterThanOrEqual(5 * 60 + 25);
        expect(minutesOfDay(sunrise)).toBeLessThanOrEqual(5 * 60 + 40);
        expect(minutesOfDay(sunset)).toBeGreaterThanOrEqual(19 * 60 + 40);
        expect(minutesOfDay(sunset)).toBeLessThanOrEqual(19 * 60 + 55);
    });

    it('MGA ends the time for Tfila earlier than GRA', () => {
        expect(getSofZmanTfila(zc, TimeCalcMethod.Mga)!.getTime()).toBeLessThan(
            getSofZmanTfila(zc, TimeCalcMethod.Gra)!.getTime(),
        );
    });
});

describe('getDayInfo', () => {
    it('is the civil date during the day', () => {
        sameJewishDay(getDayInfo(at(21, 12), JERUSALEM, true), at(21, 12));
    });

    it('moves to the next day after sunset', () => {
        sameJewishDay(getDayInfo(at(21, 21), JERUSALEM, true), at(22, 12));
    });

    it('moves the cutoff by 30 minutes for prayers said around sunset', () => {
        sameJewishDay(getDayInfo(at(21, 20), JERUSALEM, true, DayCritical.NextDay), at(21, 12));
        sameJewishDay(getDayInfo(at(21, 19, 30), JERUSALEM, true, DayCritical.PrevDay), at(22, 12));
    });

    it('has no sunset cutoff without a position', () => {
        sameJewishDay(getDayInfo(at(21, 21), undefined, true), at(21, 12));
    });
});

describe('getUpcomingPrayers', () => {
    it('lists the day in order in the morning', () => {
        const prayers = getUpcomingPrayers(at(21, 7), JERUSALEM, TimeCalcMethod.Gra);
        expect(prayers.map((p) => p.prayer)).toEqual([Prayer.Shacharit, Prayer.Mincha, Prayer.Arvit]);
        expect(prayers[0].endOfShma!.getTime()).toBeLessThan(prayers[0].end.getTime());
    });

    it("starts with last night's Arvit after midnight, until sunrise (issue #59)", () => {
        const now = at(21, 1);
        const prayers = getUpcomingPrayers(now, JERUSALEM, TimeCalcMethod.Gra);
        expect(prayers.map((p) => p.prayer)).toEqual([Prayer.Arvit, Prayer.Shacharit, Prayer.Mincha]);
        expect(prayers[0].start.getDate()).toBe(20);
        expect(prayers[0].end.getTime()).toBe(prayers[1].start.getTime());
        expect(getCurrentPrayer(now, JERUSALEM, TimeCalcMethod.Gra)?.prayer).toBe(Prayer.Arvit);

        // After sunrise, it's Shacharit's time.
        const morning = new Date(prayers[0].end.getTime() + 60_000);
        expect(getCurrentPrayer(morning, JERUSALEM, TimeCalcMethod.Gra)?.prayer).toBe(Prayer.Shacharit);
    });

    it('starts with Arvit late at night and continues into tomorrow', () => {
        const now = at(21, 23);
        const prayers = getUpcomingPrayers(now, JERUSALEM, TimeCalcMethod.Gra);
        expect(prayers.map((p) => p.prayer)).toEqual([Prayer.Arvit, Prayer.Shacharit, Prayer.Mincha]);
        expect(prayers[1].start.getDate()).toBe(22);
        expect(getCurrentPrayer(now, JERUSALEM, TimeCalcMethod.Gra)?.prayer).toBe(Prayer.Arvit);
    });
});

describe('getCandleLighting', () => {
    const friday = (d: Date) => {
        expect(d.getDay()).toBe(5);
        expect(d.getDate()).toBe(26);
        expect(minutesOfDay(d)).toBeGreaterThanOrEqual(19 * 60 + 20);
        expect(minutesOfDay(d)).toBeLessThanOrEqual(19 * 60 + 40);
    };

    it("is this Friday's, 18 minutes before sunset", () => {
        friday(getCandleLighting(at(24, 12), JERUSALEM, true)!);
    });

    it('on Shabbat is the Shabbat that started', () => {
        friday(getCandleLighting(at(26, 21), JERUSALEM, true)!);
        friday(getCandleLighting(at(27, 12), JERUSALEM, true)!);
    });
});
