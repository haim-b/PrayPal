/** The Baladi third blessing for an individual in Shacharit and Mincha: "האל הקדוש", or "המלך הקדוש" in Aseret Yemei Teshuva. */
import { describe, expect, it } from 'vitest';
import { Nusach } from '@praypal/contracts';
import { generatePlain } from './test-documents';

/** A regular weekday: Tuesday 18 November 2025. */
const REGULAR = { name: 'a regular day', date: 2025, month: 10, day: 18, word: 'האל הקדוש', other: 'המלך הקדוש' };
/** In Aseret Yemei Teshuva: Monday 29 September 2025, 7 Tishrei 5786. */
const ASERET_YEMEI_TESHUVA = {
    name: 'Aseret Yemei Teshuva',
    date: 2025,
    month: 8,
    day: 29,
    word: 'המלך הקדוש',
    other: 'האל הקדוש',
};

const PRAYERS = [
    { textName: 'Shacharit', hour: 7 },
    { textName: 'Mincha', hour: 14 },
];

describe('Baladi third blessing for an individual', () => {
    for (const { textName, hour } of PRAYERS) {
        for (const c of [REGULAR, ASERET_YEMEI_TESHUVA]) {
            it(`${textName} says "${c.word}" on ${c.name}`, async () => {
                const paragraphs = await generatePlain(textName, Nusach.Baladi, new Date(c.date, c.month, c.day, hour));
                expect(paragraphs.filter((p) => p.text.includes('{0}'))).toEqual([]);

                const blessing = paragraphs.filter((p) => p.text.startsWith('יחיד אומר: אתה קדוש'));
                expect(blessing).toHaveLength(1);

                // Twice on regular days: in the chazan's Kdusha and in the individual's text. In Aseret Yemei Teshuva both
                // go on to ובכן, which has it at its end.
                const endings = paragraphs.filter((p) => p.text.includes(`ברוך אתה יי, ${c.word}.`));
                expect(endings.map((p) => p.text.split(' ')[0])).toEqual(c === REGULAR ? ['נקדישך', 'יחיד'] : ['ובכן,']);
                expect(paragraphs.some((p) => p.text.includes(`ברוך אתה יי, ${c.other}`))).toBe(false);
            });
        }
    }
});
