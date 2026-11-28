/** Issue #47: outside Israel, Arvit has "ברוך ה' לעולם" after the blessings after Shma. */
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
