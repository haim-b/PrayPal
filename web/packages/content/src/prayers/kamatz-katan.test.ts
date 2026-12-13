/** Kamatz katan has its own character in the texts, U+05C7 (see `tools/kamatz-katan.ts`). */
import { describe, expect, it } from 'vitest';
import AppResources from '../texts/AppResources.json';
import Books from '../texts/Books.json';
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

const prayers: Record<string, Record<string, string>> = { PrayersSfard, PrayersAshkenaz, PrayersEdotMizrach, PrayersBaladi };
const all: Record<string, Record<string, string>> = {
    ...prayers,
    ...{ Psalms, Genesis, Exodus, Leviticus, Numbers, Deuteronomy, Lamentations, Slichot, Kinnot, AppResources, Books },
};

/** The text as words, without cantillation and with the points of each letter in one order. */
const wordsOf = (texts: Record<string, string>): string[] =>
    Object.values(texts)
        .join(' ')
        .normalize('NFD')
        .replace(/[֑-ֽ֯͏‍]/g, '')
        .split(/[^ְ-ׇּׁׂא-ת]+/);
const word = (text: string) => text.normalize('NFD');

/** "Every" (כל, with its prefixes), which has a kamatz katan whenever it has a kamatz. */
const EVERY = /^(?:[ובכלמשדה][ְ-ּׁׂ]*)*כּ?[ָׇ]ּ?ל$/;

describe('kamatz katan', () => {
    it.each(Object.keys(all))('%s: marked in every כל', (name) => {
        const every = wordsOf(all[name]).filter((w) => EVERY.test(w));
        expect(every.length).toBeGreaterThan(0);
        expect(every.filter((w) => !w.includes('ׇ'))).toEqual([]);
    });

    it.each(Object.keys(prayers))('%s: marked in קדשך and not in ברוך', (name) => {
        const words = wordsOf(prayers[name]);
        expect(words).not.toContain(word('קָדְשֶׁךָ'));
        expect(words).toContain(word('בָּרוּךְ'));
        expect(words.filter((w) => w.replace(/[^א-ת]/g, '') === 'ברוך' && w.includes('ׇ'))).toEqual([]);
    });

    it('marks words of the prayers that are not in the Tanakh', () => {
        expect(wordsOf(PrayersSfard)).toEqual(expect.arrayContaining(['כׇּתְבֵנוּ', 'בְּגׇבְהֵי', 'חׇכְמָה'].map(word)));
        expect(wordsOf(PrayersSfard)).not.toContain(word('כָּתְבֵנוּ'));
    });

    it('tells apart words that are spelled the same', () => {
        // "Guard my soul", and "my soul has guarded".
        expect(wordsOf(PrayersEdotMizrach)).toContain(word('שׇׁמְרָה'));
        expect(wordsOf({ text: Psalms.Psalm119_11 })).toContain(word('שָׁמְרָה'));
        // "Let Your anger turn back", and "did not sit".
        expect(wordsOf(PrayersSfard)).toContain(word('יָשׇׁב'));
        expect(wordsOf({ text: Psalms.Psalm1 })).toContain(word('יָשָׁב'));
    });
});
