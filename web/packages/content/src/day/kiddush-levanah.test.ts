import { describe, expect, it } from 'vitest';
import { DEFAULT_ZMANIM_OPTIONS, Nusach } from '@praypal/contracts';
import { getKiddushLevanahNow } from './kiddush-levanah';
import { JERUSALEM } from './zmanim';

// These tests run in Asia/Jerusalem (see vitest.config.ts). The molad of Kislev 5787 is on Monday night, 9 November
// 2026, so the time is from 12 November at night (3 days), or 16 November (7 days), until 24 November.
const at = (month: number, day: number, hours: number, minutes = 0) => new Date(2026, month - 1, day, hours, minutes);
const isSaid = (now: Date, nusach = Nusach.Ashkenaz) =>
    getKiddushLevanahNow(now, JERUSALEM, nusach, true) !== undefined;

describe('Kiddush Levanah (issue #58)', () => {
    it('is from 3 days after the molad, or 7 for Edot HaMizrach and Baladi', () => {
        expect(isSaid(at(11, 11, 21))).toBe(false);
        expect(isSaid(at(11, 14, 21))).toBe(true);
        expect(isSaid(at(11, 14, 21), Nusach.Sfard)).toBe(true);
        expect(isSaid(at(11, 14, 21), Nusach.EdotMizrach)).toBe(false);
        expect(isSaid(at(11, 14, 21), Nusach.Baladi)).toBe(false);
        expect(isSaid(at(11, 17, 21), Nusach.EdotMizrach)).toBe(true);
        expect(isSaid(at(11, 17, 21), Nusach.Baladi)).toBe(true);
    });

    it('is until half way to the next molad', () => {
        const time = getKiddushLevanahNow(at(11, 23, 21), JERUSALEM, Nusach.Ashkenaz, true)!;
        expect(time.end.toISOString()).toBe('2026-11-24T14:28:15.170Z');
        expect(isSaid(at(11, 24, 21))).toBe(false);
    });

    it('is only at night, until sunrise', () => {
        expect(isSaid(at(11, 17, 12))).toBe(false);
        expect(isSaid(at(11, 17, 17, 0))).toBe(false);
        expect(isSaid(at(11, 18, 1))).toBe(true);
        expect(isSaid(at(11, 18, 5))).toBe(true);
        expect(isSaid(at(11, 18, 8))).toBe(false);
    });

    it('starts at the chosen nightfall (issue #69)', () => {
        const options = { ...DEFAULT_ZMANIM_OPTIONS, nightfall: '72min' as const };
        const isSaidLater = (now: Date) =>
            getKiddushLevanahNow(now, JERUSALEM, Nusach.Ashkenaz, true, undefined, options) !== undefined;
        // Sunset is about 16:40.
        expect(isSaid(at(11, 17, 17, 30))).toBe(true);
        expect(isSaidLater(at(11, 17, 17, 30))).toBe(false);
        expect(isSaidLater(at(11, 17, 18, 0))).toBe(true);
    });

    it("isn't on Friday night", () => {
        expect(isSaid(at(11, 19, 21))).toBe(true);
        expect(isSaid(at(11, 20, 21))).toBe(false);
        expect(isSaid(at(11, 21, 1))).toBe(false);
        // Motzaei Shabbat.
        expect(isSaid(at(11, 21, 21))).toBe(true);
    });

    it("is only after Yom Kippur in Tishrei, and after Tisha B'Av in Av", () => {
        // Yom Kippur 5787 is on Monday, 21 September 2026; Tisha B'Av 5786 on Thursday, 23 July 2026.
        expect(isSaid(at(9, 19, 21))).toBe(false);
        expect(isSaid(at(9, 20, 21))).toBe(false);
        expect(isSaid(at(9, 21, 21))).toBe(true);
        expect(isSaid(at(7, 22, 21))).toBe(false);
        expect(isSaid(at(7, 23, 21))).toBe(true);
    });

    it("isn't on Yom Tov nights", () => {
        // Shavuot 5786 starts on Thursday night, 21 May 2026.
        expect(isSaid(at(5, 20, 21))).toBe(true);
        expect(isSaid(at(5, 21, 21))).toBe(false);
    });
});
