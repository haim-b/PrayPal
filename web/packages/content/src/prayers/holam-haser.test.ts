/** The holam of a consonant vav has its own character in the texts, U+05BA (see `tools/holam-haser.ts`). */
import { describe, expect, it } from 'vitest';
import AppResources from '../texts/AppResources.json';
import Books from '../texts/Books.json';
import CommonResources from '../texts/CommonResources.json';
import Deuteronomy from '../texts/Deuteronomy.json';
import Exodus from '../texts/Exodus.json';
import Genesis from '../texts/Genesis.json';
import Kinnot from '../texts/Kinnot.json';
import Lamentations from '../texts/Lamentations.json';
import Leviticus from '../texts/Leviticus.json';
import Numbers from '../texts/Numbers.json';
import PrayersAshkenaz from '../texts/PrayersAshkenaz.json';
import PrayersBaladi from '../texts/PrayersBaladi.json';
import PrayersEdotMizrach from '../texts/PrayersEdotMizrach.json';
import PrayersSfard from '../texts/PrayersSfard.json';
import Psalms from '../texts/Psalms.json';
import Slichot from '../texts/Slichot.json';

const all: Record<string, Record<string, string>> = {
    ...{ PrayersSfard, PrayersAshkenaz, PrayersEdotMizrach, PrayersBaladi, Psalms, Lamentations, Slichot, Kinnot },
    ...{ Genesis, Exodus, Leviticus, Numbers, Deuteronomy, AppResources, CommonResources, Books },
};

/** A vav with a plain holam after a letter with a vowel (not a holam), or after a joiner. */
const UNMARKED = /[\u05B0-\u05B8\u05BB\u05C7][\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7\u034F\u200D]*\u05D5[^\u05D0-\u05EA\s]*?\u05B9|\u05D5\u200D\u05B9/;

describe('holam haser', () => {
    it.each(Object.keys(all))('%s: marked on every consonant vav', (name) => {
        const unmarked = Object.values(all[name]).filter((text) => UNMARKED.test(text));
        expect(unmarked.map((text) => text.match(UNMARKED)?.[0])).toEqual([]);
    });

    it('in the Shema', () => {
        const shema = Object.values(PrayersSfard).join(' ');
        expect(shema).toContain('\u05DE\u05B4\u05E6\u05B0\u05D5\u05BA\u05EA\u05B8\u05D9');
        expect(shema).toContain('\u05E9\u05B8\u05C1\u05DC\u05D5\u05B9\u05DD');
    });
});
