/** Issue #47: Arvit has "ברוך ה' לעולם" after Hashkiveinu: abroad in Sfard and Ashkenaz, always in Baladi. */
import { describe, expect, it } from 'vitest';
import { Nusach } from '@praypal/contracts';
import { generatePlain } from './test-documents';

/** A weekday evening: Tuesday 18 November 2025. */
const EVENING = new Date(2025, 10, 18, 20);
const BLESSING = 'ברוך יי לעולם אמן ואמן';

describe('Arvit abroad', () => {
    for (const nusach of [Nusach.Sfard, Nusach.Ashkenaz]) {
        it(`says "ברוך ה' לעולם" abroad only, after Hashkiveinu (${Nusach[nusach]})`, async () => {
            const abroad = await generatePlain('Arvit', nusach, EVENING, false);
            const index = abroad.findIndex((p) => p.text.startsWith(BLESSING));
            expect(index).toBeGreaterThan(0);
            expect(abroad.filter((p) => p.text.startsWith(BLESSING))).toHaveLength(1);
            // Right after the second blessing after Shma (Hashkiveinu), in the same section.
            expect(abroad[index - 1].text).toContain('השכיבנו');
            expect(abroad[index - 1].section).toBe(abroad[index].section);

            const inIsrael = await generatePlain('Arvit', nusach, EVENING, true);
            expect(inIsrael.some((p) => p.text.startsWith(BLESSING))).toBe(false);
        });
    }
});

describe('Arvit Baladi', () => {
    for (const inIsrael of [true, false]) {
        it(`says "ברוך ה' לעולם" after Hashkiveinu ${inIsrael ? 'in Israel' : 'abroad'}`, async () => {
            const paragraphs = await generatePlain('Arvit', Nusach.Baladi, EVENING, inIsrael);
            // In the middle of its paragraph, after an instruction and "ברוך שומר עמו ישראל לעד".
            const index = paragraphs.findIndex((p) => p.text.includes(BLESSING));
            expect(index).toBeGreaterThan(0);
            expect(paragraphs.filter((p) => p.text.includes(BLESSING))).toHaveLength(1);
            expect(paragraphs[index - 1].text).toContain('השכיבנו');
        });
    }

    it('uses the Baladi texts', async () => {
        const paragraphs = await generatePlain('Arvit', Nusach.Baladi, EVENING);
        const text = paragraphs.map((p) => p.text).join('\n');
        // The Baladi Hashkiveinu ends "שומר (את) עמו ישראל לעד. אמן:"
        expect(text).toContain('שומר (את) עמו ישראל לעד. אמן');
    });
});
