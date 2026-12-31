/** Issue #58: Kiddush Levanah (Birkat HaLevanah) in every nusach. */
import { describe, expect, it } from 'vitest';
import { Nusach } from '@praypal/contracts';
import { generateDocument, generatePlain } from './test-documents';

const NOW = new Date(2026, 10, 17, 21);
const generate = (nusach: Nusach) => generatePlain('KiddushLevanah', nusach, NOW);
const textOf = (paragraphs: Awaited<ReturnType<typeof generate>>) => paragraphs.map((p) => p.text).join('\n');

describe('Kiddush Levanah', () => {
    for (const nusach of [Nusach.Sfard, Nusach.Ashkenaz, Nusach.EdotMizrach, Nusach.Baladi]) {
        it(`has the blessing, the verses said three times and the psalms (${Nusach[nusach]})`, async () => {
            const paragraphs = await generate(nusach);
            const text = textOf(paragraphs);

            expect(text).toContain('מחדש חדשים');
            expect(text).toContain('כאבן ידמו');
            expect(text).toContain('דוד מלך ישראל חי וקים');
            // Psalms 121 and 150, whole and under their titles, from the app's psalms.
            const titles = paragraphs.map((p) => p.title);
            expect(titles).toContain('תהילים קכא');
            expect(titles).toContain('תהילים קנ');
            // God's name as in the app's other texts; no abbreviations or directions for moving.
            expect(text).not.toMatch(/יהוה|ג"פ|ג' פעמים|ידלג|ורוקד|ישים פניו/);
            expect(text).not.toContain('~');
        });
    }

    it("has verses 1-6 of Psalm 148, and in Edot HaMizrach verses 4 and 10 of Psalm 8, from the app's psalms", async () => {
        for (const nusach of [Nusach.Sfard, Nusach.Ashkenaz, Nusach.EdotMizrach]) {
            const psalm148 = (await generate(nusach)).find((p) => p.title === 'תהילים קמח')!;
            expect(psalm148.text).toMatch(/^הללויה, הללו את יי מן השמים.*חק נתן ולא יעבור\.$/);
        }
        const psalm8 = (await generate(Nusach.EdotMizrach)).find((p) => p.title === 'תהילים ח')!;
        expect(psalm8.text).toMatch(/^כי אראה שמיך.*אשר כוננתה\. יי אדנינו, מה אדיר שמך בכל הארץ\.$/);
    });

    it("hasn't the sources' introductions", async () => {
        expect(textOf(await generate(Nusach.Ashkenaz))).not.toContain('אין לקדש החדש');
        expect(textOf(await generate(Nusach.Sfard))).not.toContain('עיקר קידוש הלבנה');
    });

    it('ends with Aleinu and the Kaddish Yatom, collapsed, in Sfard and Ashkenaz', async () => {
        for (const nusach of [Nusach.Sfard, Nusach.Ashkenaz]) {
            const paragraphs = await generate(nusach);
            const sections = [...new Set(paragraphs.map((p) => p.section))];
            expect(sections).toEqual(['קידוש לבנה', 'עלינו לשבח']);

            const kadish = paragraphs[paragraphs.length - 1];
            expect(kadish.title).toBe('קדיש יתום');
            expect(kadish.isCollapsible).toBe(true);
            expect(kadish.text).toContain('יתגדל ויתקדש');
            expect(kadish.text).toContain('עשה שלום');
        }
    });

    it('marks only the Kaddish Yatom, whose panel stays as the user left it', async () => {
        for (const nusach of [Nusach.Sfard, Nusach.Ashkenaz, Nusach.EdotMizrach, Nusach.Baladi]) {
            const { sections } = await generateDocument('KiddushLevanah', nusach, NOW);
            const marked = sections.flatMap((s) => s.paragraphs.filter((p) => p.isKadishYatom).map((p) => p.title));
            expect(marked).toEqual(nusach === Nusach.Sfard || nusach === Nusach.Ashkenaz ? ['קדיש יתום'] : []);
        }
    });

    it('has the Kaddish DeRabanan, collapsed, in Edot HaMizrach and Baladi', async () => {
        for (const nusach of [Nusach.EdotMizrach, Nusach.Baladi]) {
            const paragraphs = await generate(nusach);
            expect([...new Set(paragraphs.map((p) => p.section))]).toEqual(['ברכת הלבנה']);

            const kadish = paragraphs.find((p) => p.title === 'קדיש דרבנן')!;
            expect(kadish.isCollapsible).toBe(true);
            expect(kadish.text).toMatch(/על ישראל,? ועל רבנן/);
            expect(textOf(paragraphs)).toMatch(/שלום עליכם/);
        }
    });
});
