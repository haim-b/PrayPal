/** Issue #22: Baladi's own Birkat HaMazon, bedtime Shma, Tfilat HaDerech and Chanukah candles, from the Tiklal. */
import { describe, expect, it } from 'vitest';
import { Nusach } from '@praypal/contracts';
import { findDocument } from './registry';
import { generatePlain } from './test-documents';

const WEEKDAY = new Date(2026, 10, 18, 12);
// 1 Tevet 5787: Rosh Chodesh, during Chanukah.
const ROSH_CHODESH_TEVET = new Date(2026, 11, 10, 12);
const textOf = (paragraphs: { text: string }[]) => paragraphs.map((p) => p.text).join('\n');

describe('Baladi texts', () => {
    it('has its own version of every text the other nusachs have', () => {
        for (const name of ['BirkatHamazon', 'BedtimeShma', 'TfilatHaDerech', 'HannukahCandles']) {
            expect(findDocument(name, Nusach.Baladi)?.className).toMatch(/Baladi$/);
        }
    });

    it('has Birkat HaMazon from the Tiklal, with psalms 23 and 67 before it, collapsed', async () => {
        const paragraphs = await generatePlain('BirkatHamazon', Nusach.Baladi, WEEKDAY);
        const text = textOf(paragraphs);

        expect(paragraphs.slice(0, 2).map((p) => [p.title, p.isCollapsible])).toEqual([
            ['תהילים כג', true],
            ['תהילים סז', true],
        ]);
        expect(text).toContain('רבותי ברכו');
        expect(text).toContain('הזן ברחמיו את הכל');
        expect(text).toContain('בונה ברחמיו את ירושלים');
        expect(text).toContain(': מגדיל ישועות מלכו');
        expect(text).not.toContain('{0}');
        // No notes, nor Al HaNisim on a weekday.
        expect(text).not.toMatch(/מצוה לומר על השולחן|ונוטלים מים אחרונים|על הנסים/);
    });

    it('has Al HaNisim and מגדול on Chanukah, and no הרחמן for Rosh Chodesh', async () => {
        const text = textOf(await generatePlain('BirkatHamazon', Nusach.Baladi, ROSH_CHODESH_TEVET));

        expect(text).toContain('בימי מתתיה');
        expect(text).toContain('יעלה ויבא');
        expect(text).toContain(': מגדול ישועות מלכו');
        expect(text).not.toContain('יחדש עלינו');
    });

    it('has the bedtime Shma: המפיל and the Shma', async () => {
        const text = textOf(await generatePlain('BedtimeShma', Nusach.Baladi, WEEKDAY));
        expect(text).toMatch(/^ברוך אתה יי, אלהינו מלך העולם, המפיל חבלי שינה/);
        expect(text).toContain('שמע ישראל');
    });

    it('has Tfilat HaDerech, ending with Psalm 121', async () => {
        const paragraphs = await generatePlain('TfilatHaDerech', Nusach.Baladi, WEEKDAY);
        expect(textOf(paragraphs)).toContain('ברוך שומע התפילה');
        expect(paragraphs[paragraphs.length - 1].title).toBe('תהילים קכא');
    });

    it('has the Chanukah candles with Psalm 30 and no Maoz Tzur', async () => {
        const paragraphs = await generatePlain('HannukahCandles', Nusach.Baladi, ROSH_CHODESH_TEVET);
        const text = textOf(paragraphs);

        expect(text).toContain('להדליק נר שלחנכה');
        expect(text).toContain('הנרות הללו');
        expect(paragraphs.map((p) => p.section)).toContain('תהילים ל');
        expect(text).not.toContain('מעוז צור');
    });
});
