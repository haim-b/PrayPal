/** The books of the Torah, read through from the books tab. */
import { Nusach } from '@praypal/contracts';
import { describe, expect, it } from 'vitest';
import { generatePlain } from './test-documents';

const NOW = new Date(2026, 11, 18, 10);

describe('Torah books', () => {
    it.each([
        ['Genesis', 50, 'בראשית ברא אלהים'],
        ['Exodus', 40, 'ואלה שמות'],
        ['Leviticus', 27, 'ויקרא אל משה'],
        ['Numbers', 36, 'וידבר יהוה אל משה במדבר סיני'],
        ['Deuteronomy', 34, 'אלה הדברים'],
    ])('%s: a section for each of its %i chapters, from its first verse', async (book, chapters, opening) => {
        const paragraphs = await generatePlain('Torah', Nusach.Sfard, NOW, true, book);
        expect(paragraphs).toHaveLength(chapters);
        expect(paragraphs[0].section).toBe('פרק א');
        // The plain text has no maqaf, which joins words.
        expect(paragraphs[0].text.replace(/\s/g, '')).toContain(opening.replace(/\s/g, ''));
    });

    it('needs a book', async () => {
        await expect(generatePlain('Torah', Nusach.Sfard, NOW, true, 'Joshua')).rejects.toThrow('No Torah book Joshua.');
    });
});
