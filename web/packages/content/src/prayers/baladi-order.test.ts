/**
 * Baladi's daily prayers in the order and the texts of the Tiklal (https://www.yadmeir.co.il/?CategoryID=651), which the
 * C# app had mostly as Edot HaMizrach.
 */
import { describe, expect, it } from 'vitest';
import { Nusach } from '@praypal/contracts';
import { generatePlain, type PlainParagraph } from './test-documents';

/** Beginnings of psalms. */
const PSALM = {
    25: 'לדוד, אליך יי נפשי אשא',
    30: 'מזמור שיר חנכת הבית, לדוד',
    45: 'למנצח על ששנים',
    49: 'למנצח לבני קרח מזמור',
    83: 'שיר מזמור לאסף',
    98: 'מזמור, שירו ליי שיר חדש',
} as const;

const generate = (textName: string, ...[year, month, day, hour]: [number, number, number, number]) =>
    generatePlain(textName, Nusach.Baladi, new Date(year, month - 1, day, hour));

/** Where each text starts a paragraph or comes in one, in the document's order; fails when one is missing. */
function expectOrder(paragraphs: readonly PlainParagraph[], texts: readonly string[]): void {
    let index = -1;
    for (const text of texts) {
        const next = paragraphs.findIndex((p, i) => i > index && (p.text.includes(text) || p.section === text || p.title === text));
        expect(next, `"${text}" after paragraph ${index}`).toBeGreaterThan(index);
        index = next;
    }
}

const has = (paragraphs: readonly PlainParagraph[], text: string) => paragraphs.some((p) => p.text.includes(text));
const sections = (paragraphs: readonly PlainParagraph[]) => paragraphs.map((p) => p.section).filter((s, i, all) => s !== all[i - 1]);

describe('Baladi Shacharit', () => {
    it('puts the Torah back before Ashrei, and ends in the order of the Tiklal', async () => {
        // Monday 17 November 2025.
        const paragraphs = await generate('Shacharit', 2025, 11, 17, 7);
        expectOrder(paragraphs, [
            'אל ארך אפים ורב חסד',
            'ויהי בנסע הארן',
            'וידעת. כי יי אלהיך',
            'תהלה לדוד',
            'יענך יי ביום צרה',
            'ובא לציון גואל',
            'ואתה קדוש',
            'שיר של יום',
            PSALM[49],
            PSALM[45],
            'כי כל העמים ילכו',
            'תתקבל',
            'אתה הוא יי אלהינו שהקטירו',
            'תנא דבי אליהו',
            'רבי חנניא בן עקשיא',
            'דעתיד לחדתא עלמא',
            'עלינו לשבח',
            'אל תירא מפחד פתאם',
        ]);
        expect(has(paragraphs, 'השם עמכם')).toBe(false);
        expect(has(paragraphs, '<br>')).toBe(false);
    });

    it('adds the psalms of Rosh Chodesh and then of Chanukah, and Musaf after them', async () => {
        // Rosh Chodesh Tevet, Sunday 21 December 2025.
        const paragraphs = await generate('Shacharit', 2025, 12, 21, 7);
        expectOrder(paragraphs, [
            'תתקבל',
            'הושע יי את עמך את שארית ישראל',
            'ובא לציון',
            PSALM[98],
            PSALM[30],
            'כתר יתנו לך',
            'ראשי חדשים לעמך',
            'תתקבל',
            'עלינו לשבח',
        ]);
        expect(paragraphs.filter((p) => p.text.includes('ברכי נפשי את יי. יי אלהי'))).toEqual([]);
    });

    it('starts Psalm 118 at "מן המצר" in the partial Hallel only', async () => {
        // Rosh Chodesh Adar, Wednesday 18 February 2026.
        const partial = (await generate('Shacharit', 2026, 2, 18, 7)).filter((p) => p.section === 'הלל');
        expect(partial.some((p) => p.text.startsWith('מן המצר'))).toBe(true);
        expect(has(partial, 'יאמר נא ישראל')).toBe(false);
        expect(has(partial, 'יהללוך יי אלהינו')).toBe(false);

        // Chanukah.
        const full = (await generate('Shacharit', 2025, 12, 17, 7)).filter((p) => p.section === 'הלל');
        expect(has(full, 'יאמר נא ישראל')).toBe(true);
        expect(has(full, 'האל המלך המהלל')).toBe(true);
    });

    it('says Avinu Malkenu after Nefilat Apayim, in Aseret Yemei Teshuva', async () => {
        // Monday 29 September 2025.
        const paragraphs = (await generate('Shacharit', 2025, 9, 29, 7)).filter((p) => p.section === 'סדר תחנון');
        const index = paragraphs.findIndex((p) => p.title === 'אבינו מלכנו');
        expect(index).toBe(1);
    });

    it('says the Musaf of Chol HaMoed with the name of the holiday', async () => {
        const sukkot = await generate('Shacharit', 2025, 10, 9, 7);
        expect(has(sukkot, 'את יום מועד חג הסכות הזה. זמן שמחתנו: באהבה')).toBe(true);
        expect(has(sukkot, 'את יום מועד חג הסכות הזה: נעשה ונקריב')).toBe(true);
        const pesach = await generate('Shacharit', 2026, 4, 6, 7);
        expect(has(pesach, 'את יום מועד חג המצות הזה זמן חרותנו: באהבה')).toBe(true);
        expect(has(pesach, 'את יום מועד חג המצות הזה: נעשה ונקריב')).toBe(true);
    });
});

describe('Baladi fasts', () => {
    // 10 Tevet, Tuesday 30 December 2025 (its Arvit is on the evening before).
    for (const [textName, day, hour] of [
        ['Arvit', 29, 20],
        ['Shacharit', 30, 7],
        ['Mincha', 30, 14],
    ] as const) {
        it(`have Anenu in the silent ${textName}`, async () => {
            const paragraphs = await generate(textName, 2025, 12, day + (textName === 'Arvit' ? 1 : 0), hour);
            const index = paragraphs.findIndex((p) => p.text.startsWith('שמע קולנו'));
            expect(paragraphs[index + 1].text).toMatch(/^עננו יי אלהינו/);
            expect(paragraphs[index + 2].text).toMatch(/^כי אתה שומע/);
        });
    }

    it("replace תשכון with רחם on Tisha B'Av", async () => {
        // Thursday 23 July 2026.
        for (const [textName, hour] of [
            ['Shacharit', 7],
            ['Mincha', 14],
        ] as const) {
            const paragraphs = await generate(textName, 2026, 7, 23, hour);
            expect(has(paragraphs, 'העיר האבלה החרבה')).toBe(true);
            expect(has(paragraphs, 'תשכון בתוך ירושלים')).toBe(false);
        }
    });
});

describe('Baladi Mincha', () => {
    it('says Psalms 42 and 43 on Hoshana Rabba too', async () => {
        for (const day of [9, 13]) {
            const paragraphs = await generate('Mincha', 2025, 10, day, 14);
            expectOrder(paragraphs, ['כאיל תערג', 'שפטני אלהים', 'רבי חנניא בן עקשיא', 'דעתיד לחדתא']);
        }
    });
});

describe('Baladi Arvit', () => {
    it('starts with "שער הרחמים" on Rosh Chodesh only', async () => {
        // Rosh Chodesh Adar's second day, given as its day.
        expect(sections(await generate('Arvit', 2026, 2, 18, 20)).slice(0, 2)).toEqual(['שער הרחמים', 'ברכי נפשי']);
        expect(sections(await generate('Arvit', 2025, 11, 18, 20))[0]).toBe('קריאת שמע וברכותיה');
    });

    it('ends with the psalms, רבי חנניא and Aleinu', async () => {
        const paragraphs = await generate('Arvit', 2025, 11, 18, 20);
        expectOrder(paragraphs, ['תתקבל', 'למנצח על הגתית', 'שיר למעלות', 'רבי חנניא בן עקשיא', 'דעתיד לחדתא', 'עלינו לשבח']);
    });

    it('counts the Omer in Aramaic, with the count of yesterday', async () => {
        const omer = async (month: number, day: number) =>
            (await generate('Arvit', 2026, month, day, 20)).filter((p) => p.section === 'ספירת העומר').map((p) => p.text);

        const first = await omer(4, 3);
        expect(first[0]).toMatch(/^ברוך אתה יי/);
        expect(first[1]).toBe('האידנא חד יומא בעומרא:');

        const eighth = await omer(4, 10);
        expect(eighth[0]).toContain('אתמול שבעא יומי בעומרא.');
        expect(eighth[2]).toBe('האידנא תמניא יומי בעומרא דאנון חד שבועא וחד יומא:');
        expect(eighth).toHaveLength(5);

        expect((await omer(5, 21))[2]).toContain('ארבעין ותשעא יומי בעומרא דאנון שבעא שבועי שלמי');
    });
});
