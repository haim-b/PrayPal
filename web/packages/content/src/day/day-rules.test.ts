import { describe, expect, it } from 'vitest';
import { JewishCalendar } from 'kosher-zmanim';
import { Nusach, Prayer } from '@praypal/contracts';
import { legacyYomTovIndex } from './calendar';
import {
    getMoedTitleKey,
    getParasha,
    isMoridHatal,
    isTachanunDay,
    isVetenBracha,
    showAttaChonantanu,
} from './day-rules';
import { DayJewishInfo } from './DayJewishInfo';

const { NISSAN, IYAR, SIVAN, ELUL, TISHREI, CHESHVAN, KISLEV, TAMMUZ } = JewishCalendar;

function jc(year: number, month: number, day: number, inIsrael = true): JewishCalendar {
    return new JewishCalendar(year, month, day, inIsrael);
}

describe('legacyYomTovIndex', () => {
    it('returns -1 on Lag BaOmer and Isru Chag, like the C# library', () => {
        expect(legacyYomTovIndex(jc(5786, IYAR, 18))).toBe(-1);
        expect(legacyYomTovIndex(jc(5786, NISSAN, 22))).toBe(-1);
    });

    it('keeps the other holidays', () => {
        expect(legacyYomTovIndex(jc(5787, TISHREI, 10))).toBe(JewishCalendar.YOM_KIPPUR);
    });
});

describe('isTachanunDay', () => {
    it('has Tachanun on a regular weekday', () => {
        expect(isTachanunDay(Prayer.Shacharit, Nusach.Sfard, jc(5786, CHESHVAN, 15))).toBe(true);
    });

    it('has no Tachanun on Rosh Chodesh, in Nissan, on Lag BaOmer or early Sivan', () => {
        expect(isTachanunDay(Prayer.Shacharit, Nusach.Sfard, jc(5786, KISLEV, 1))).toBe(false);
        expect(isTachanunDay(Prayer.Shacharit, Nusach.Sfard, jc(5786, NISSAN, 5))).toBe(false);
        expect(isTachanunDay(Prayer.Shacharit, Nusach.Sfard, jc(5786, IYAR, 18))).toBe(false);
        expect(isTachanunDay(Prayer.Shacharit, Nusach.Sfard, jc(5786, SIVAN, 10))).toBe(false);
    });

    it('has no Tachanun on Isru Chag in Israel', () => {
        expect(isTachanunDay(Prayer.Shacharit, Nusach.Sfard, jc(5786, TISHREI, 23))).toBe(false);
    });

    it('on Erev Rosh Hashana depends on the nusach', () => {
        expect(isTachanunDay(Prayer.Shacharit, Nusach.Sfard, jc(5786, ELUL, 29))).toBe(false);
        expect(isTachanunDay(Prayer.Shacharit, Nusach.EdotMizrach, jc(5786, ELUL, 29))).toBe(true);
    });

    it('in Mincha before Erev Yom Kippur depends on the nusach', () => {
        const day = jc(5786, TISHREI, 8);
        expect(day.getDayOfWeek()).not.toBe(6);
        expect(isTachanunDay(Prayer.Mincha, Nusach.Sfard, day)).toBe(true);
        expect(isTachanunDay(Prayer.Mincha, Nusach.EdotMizrach, day)).toBe(false);
    });

    it('in Mincha before Pesach Sheni is still said', () => {
        const day = jc(5786, IYAR, 13);
        expect(day.getDayOfWeek()).not.toBe(6);
        expect(isTachanunDay(Prayer.Mincha, Nusach.Sfard, day)).toBe(true);
    });

    it('matches DayJewishInfo for Shacharit', () => {
        for (const day of [jc(5786, CHESHVAN, 15), jc(5786, KISLEV, 1), jc(5786, ELUL, 29)]) {
            expect(new DayJewishInfo(day).isTachanunDay(Nusach.Ashkenaz)).toBe(
                isTachanunDay(Prayer.Shacharit, Nusach.Ashkenaz, day),
            );
        }
    });
});

describe('isMoridHatal', () => {
    it('switches on the first day of Pesach and on Shmini Atzeret', () => {
        expect(isMoridHatal(jc(5786, NISSAN, 14))).toBe(false);
        expect(isMoridHatal(jc(5786, NISSAN, 15))).toBe(true);
        expect(isMoridHatal(jc(5786, TAMMUZ, 1))).toBe(true);
        expect(isMoridHatal(jc(5787, TISHREI, 21))).toBe(true);
        expect(isMoridHatal(jc(5787, TISHREI, 22))).toBe(false);
        expect(isMoridHatal(jc(5787, CHESHVAN, 1))).toBe(false);
    });
});

describe('isVetenBracha', () => {
    it('in Israel starts asking for rain on 7 Cheshvan and stops on Pesach', () => {
        expect(isVetenBracha(jc(5787, CHESHVAN, 6))).toBe(true);
        expect(isVetenBracha(jc(5787, CHESHVAN, 7))).toBe(false);
        expect(isVetenBracha(jc(5787, KISLEV, 10))).toBe(false);
        expect(isVetenBracha(jc(5786, NISSAN, 14))).toBe(false);
        expect(isVetenBracha(jc(5786, NISSAN, 15))).toBe(true);
    });

    it('outside Israel starts asking for rain in December', () => {
        const kislev = jc(5787, KISLEV, 10, false);
        expect(isVetenBracha(kislev, new Date(2026, 10, 25))).toBe(true);
        expect(isVetenBracha(kislev, new Date(2026, 11, 10))).toBe(false);
    });
});

describe('showAttaChonantanu', () => {
    it('is shown on the day after Shabbat', () => {
        const day = jc(5786, CHESHVAN, 15);
        while (day.getDayOfWeek() !== 1) {
            day.back();
        }
        expect(showAttaChonantanu(day)).toBe(true);
        day.back();
        day.back();
        expect(showAttaChonantanu(day)).toBe(false);
    });
});

describe('getParasha', () => {
    it("returns the coming Shabbat's parasha on a weekday", () => {
        // In Israel, the Shabbat after Simchat Torah 5787 is Bereshit.
        expect(getParasha(jc(5787, TISHREI, 24))).toBe('בראשית');
    });
});

describe('getMoedTitleKey', () => {
    it('names holidays and Chanukah candles', () => {
        expect(getMoedTitleKey(jc(5787, TISHREI, 1), false)).toBe('RoshHashanaTitle');
        expect(getMoedTitleKey(jc(5787, KISLEV, 25), false)).toBe('Chanuka1');
        expect(getMoedTitleKey(jc(5786, IYAR, 18), false)).toBe('LagBaomerTitle');
        expect(getMoedTitleKey(jc(5786, CHESHVAN, 15), false)).toBeUndefined();
    });

    it('names Isru Chag after the holiday only when asked', () => {
        expect(getMoedTitleKey(jc(5786, NISSAN, 22), false)).toBeUndefined();
        expect(getMoedTitleKey(jc(5786, NISSAN, 22), true)).toBe('PesachTitle');
    });
});
