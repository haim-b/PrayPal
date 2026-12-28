import { JewishCalendar } from 'kosher-zmanim';
import { describe, expect, it } from 'vitest';
import {
    ALOT_OFFSETS,
    CANDLE_LIGHTING_MINUTES,
    DEFAULT_ZMANIM_OPTIONS,
    DayCritical,
    NIGHTFALL_OFFSETS,
    Prayer,
    SHABBAT_END_OFFSETS,
    TimeCalcMethod,
    type Geoposition,
    type ZmanimOptions,
} from '@praypal/contracts';
import { createJewishCalendar } from './calendar';
import {
    JERUSALEM,
    createZmanimCalendar,
    getAlot,
    getArvitInfo,
    getChanukahNights,
    getCurrentPrayer,
    getDayInfo,
    getMealDays,
    getNightfall,
    getShabbatTimes,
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

    it('keeps Mincha on the day that is ending, even after sunset', () => {
        sameJewishDay(getDayInfo(at(21, 19, 30), JERUSALEM, true, DayCritical.PrevDay), at(21, 12));
        sameJewishDay(getDayInfo(at(21, 20, 10), JERUSALEM, true, DayCritical.PrevDay), at(21, 12));
    });

    it("gives Arvit the coming night's day from midday, and last night's after midnight", () => {
        sameJewishDay(getDayInfo(at(21, 11), JERUSALEM, true, DayCritical.NextDay), at(21, 12));
        sameJewishDay(getDayInfo(at(21, 15), JERUSALEM, true, DayCritical.NextDay), at(22, 12));
        sameJewishDay(getDayInfo(at(21, 21), JERUSALEM, true, DayCritical.NextDay), at(22, 12));
        sameJewishDay(getDayInfo(at(22, 1), JERUSALEM, true, DayCritical.NextDay), at(22, 12));
    });

    it('has no sunset cutoff without a position', () => {
        sameJewishDay(getDayInfo(at(21, 21), undefined, true), at(21, 12));
    });
});

describe('getMealDays', () => {
    it('is clear during the day', () => {
        expect(getMealDays(at(21, 18), JERUSALEM, true)).toBeUndefined();
        expect(getMealDays(at(21, 7), JERUSALEM, true)).toBeUndefined();
    });

    it('offers the day that ended and the new day from sunset until dawn', () => {
        for (const now of [at(21, 21), at(22, 2)]) {
            const days = getMealDays(now, JERUSALEM, true)!;
            sameJewishDay(days.earlier, at(21, 12));
            sameJewishDay(days.later, at(22, 12));
        }
    });
});

describe('getChanukahNights', () => {
    // Civil time on a day of 5787, given by its Jewish date.
    const on = (month: number, day: number, hours: number) => {
        const date = new JewishCalendar(5787, month, day).getDate();
        return new Date(date.year, date.month - 1, date.day, hours);
    };
    const nights = (now: Date) => getChanukahNights(now, JERUSALEM, true).map((d) => d.jewishCalendar.getDayOfChanukah());

    it('is empty outside Chanukah', () => {
        expect(nights(on(JewishCalendar.KISLEV, 24, 10))).toEqual([]);
        expect(nights(on(JewishCalendar.TEVES, 10, 20))).toEqual([]);
    });

    it("is tonight's from midday, and last night's until dawn", () => {
        expect(nights(on(JewishCalendar.KISLEV, 24, 15))).toEqual([1]);
        expect(nights(on(JewishCalendar.KISLEV, 24, 20))).toEqual([1]);
        expect(nights(on(JewishCalendar.KISLEV, 25, 2))).toEqual([1]);
    });

    it("offers last night's and tonight's in the morning", () => {
        expect(nights(on(JewishCalendar.KISLEV, 26, 10))).toEqual([2, 3]);
    });

    it('gives the candles text the night being lit', () => {
        expect(getDayInfo(on(JewishCalendar.KISLEV, 24, 15), JERUSALEM, true, DayCritical.Candles).jewishCalendar.getDayOfChanukah()).toBe(1);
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

describe('getShabbatTimes', () => {
    // Sunset in Jerusalem on 26-27 June 2026 is about 19:49.
    const isThisWeek = ({ start, end }: ReturnType<typeof getShabbatTimes>) => {
        expect([start!.getDay(), start!.getDate(), end!.getDay(), end!.getDate()]).toEqual([5, 26, 6, 27]);
    };
    const end = getShabbatTimes(at(24, 12), JERUSALEM).end!;

    it('is from 18 minutes before sunset on Friday until nightfall on Saturday', () => {
        const times = getShabbatTimes(at(24, 12), JERUSALEM);
        isThisWeek(times);
        const friday = createZmanimCalendar(at(26, 12), JERUSALEM);
        expect(getSunset(friday)!.getTime() - times.start!.getTime()).toBe(18 * 60_000);
        expect(times.end).toEqual(createZmanimCalendar(at(27, 12), JERUSALEM).getTzais()!.toJSDate());
    });

    it('is the same Shabbat from Sunday until it ends, and then the next', () => {
        for (const now of [at(21, 0), at(26, 12), at(26, 21), at(27, 0), at(27, 12), at(27, 20), new Date(end.getTime() - 1000)]) {
            isThisWeek(getShabbatTimes(now, JERUSALEM));
        }
        for (const now of [end, at(27, 23), at(28, 0)]) {
            expect(getShabbatTimes(now, JERUSALEM).start!.getMonth()).toBe(6);
        }
    });

    it('stays on a Shabbat that ends after midnight', () => {
        const helsinki: Geoposition = { latitude: 60.17, longitude: 24.94 };
        const options: ZmanimOptions = { ...DEFAULT_ZMANIM_OPTIONS, shabbatEnd: '72min' };
        const zone = 'Europe/Helsinki';
        // Sunset is about 22:50, in the same time as Jerusalem's in summer.
        const times = getShabbatTimes(at(28, 0, 1), helsinki, zone, options);
        expect([times.start!.getDate(), times.end!.getDate()]).toEqual([26, 28]);
        expect(getShabbatTimes(at(28, 12), helsinki, zone, options).start!.getMonth()).toBe(6);
    });
});

describe('the opinions on times (issue #69)', () => {
    const days = { summer: new Date(2026, 5, 26, 12), winter: new Date(2026, 11, 25, 12) }; // Fridays
    const HIGH: Geoposition = { ...JERUSALEM, altitude: 800 };

    for (const [season, friday] of Object.entries(days)) {
        for (const position of [JERUSALEM, HIGH]) {
            const zc = createZmanimCalendar(friday, position);
            const saturday = createZmanimCalendar(new Date(friday.getTime() + 24 * 3_600_000), position);
            const name = `${season}, altitude ${position.altitude}`;

            it(`keeps the usual times by default (${name})`, () => {
                expect(getAlot(zc, DEFAULT_ZMANIM_OPTIONS.alot)).toEqual(zc.getAlosHashachar()!.toJSDate());
                expect(getNightfall(zc, DEFAULT_ZMANIM_OPTIONS.nightfall)).toEqual(zc.getTzais()!.toJSDate());
                expect(getShabbatTimes(friday, position).start).toEqual(zc.getCandleLighting()!.toJSDate());
            });

            it(`calculates each choice (${name})`, () => {
                const minutesBetween = (a: Date, b: Date) => (b.getTime() - a.getTime()) / 60_000;
                for (const offset of ALOT_OFFSETS) {
                    const alot = getAlot(zc, offset)!;
                    if (offset.endsWith('min')) {
                        expect(minutesBetween(alot, getSunrise(zc)!)).toBeCloseTo(parseFloat(offset), 3);
                    }
                }
                expect(getAlot(zc, '19.8deg')).toEqual(zc.getAlos19Point8Degrees()!.toJSDate());

                for (const nightfall of NIGHTFALL_OFFSETS) {
                    const options = { ...DEFAULT_ZMANIM_OPTIONS, nightfall };
                    const arvit = getArvitInfo(friday, position, undefined, options)!;
                    expect(arvit.start).toEqual(getNightfall(zc, nightfall));
                    if (nightfall.endsWith('min')) {
                        expect(minutesBetween(getSunset(zc)!, arvit.start)).toBeCloseTo(parseFloat(nightfall), 3);
                    }
                    const during = new Date(arvit.start.getTime() + 1000);
                    expect(getCurrentPrayer(during, position, TimeCalcMethod.Gra, undefined, options)?.prayer).toBe(Prayer.Arvit);
                    const before = new Date(arvit.start.getTime() - 1000);
                    expect(getCurrentPrayer(before, position, TimeCalcMethod.Gra, undefined, options)).toBeUndefined();
                }

                for (const candleLightingMinutes of CANDLE_LIGHTING_MINUTES) {
                    const { start } = getShabbatTimes(friday, position, undefined, { ...DEFAULT_ZMANIM_OPTIONS, candleLightingMinutes });
                    expect(minutesBetween(start!, zc.getSeaLevelSunset()!.toJSDate())).toBeCloseTo(candleLightingMinutes, 3);
                }

                for (const shabbatEnd of SHABBAT_END_OFFSETS) {
                    const { end } = getShabbatTimes(friday, position, undefined, { ...DEFAULT_ZMANIM_OPTIONS, shabbatEnd });
                    expect(end).toEqual(getNightfall(saturday, shabbatEnd));
                }
            });
        }
    }

    it('uses the chosen dawn for the meal question', () => {
        // On 22 June, dawn is about 4:03 at 16.1 degrees, and later than that at 72 minutes.
        const alot72 = getAlot(createZmanimCalendar(at(22, 12), JERUSALEM), '72min')!;
        const now = new Date(alot72.getTime() - 60_000);
        expect(getMealDays(now, JERUSALEM, true)).toBeUndefined();
        expect(getMealDays(now, JERUSALEM, true, undefined, { ...DEFAULT_ZMANIM_OPTIONS, alot: '72min' })).toBeDefined();
    });
});
