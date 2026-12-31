import { describe, expect, it } from 'vitest';
import type { Paragraph } from '@praypal/contracts';
import { findActiveHeading, toReaderRows } from './reader-rows';
import type { ReaderSection } from './TextReaderViewModel';

const paragraph = { content: [], isCollapsible: false, isExpanded: true } as unknown as Paragraph;
const section = (title: string | undefined, ...indexes: number[]): ReaderSection => ({
    title,
    items: indexes.map((index) => ({ index, paragraph })),
});

describe('reader rows', () => {
    const { rows, indexByAnchor, headingIndexes } = toReaderRows([
        section('ברכות השחר', 0, 1),
        section(undefined, 2),
        section('פסוקי דזמרה', 3, 4, 5),
    ]);

    it('lists each heading before its paragraphs', () => {
        expect(rows.map((row) => row.key)).toEqual([
            'section-0',
            'paragraph-0',
            'paragraph-1',
            'paragraph-2',
            'section-2',
            'paragraph-3',
            'paragraph-4',
            'paragraph-5',
        ]);
        expect(headingIndexes).toEqual([0, 4]);
    });

    it('marks the first paragraph of each section', () => {
        const first = rows.flatMap((row) => (row.kind === 'item' && row.isFirstInSection ? [row.item.index] : []));
        expect(first).toEqual([0, 2, 3]);
    });

    it('finds the row of a heading, a paragraph, and an untitled section', () => {
        expect(indexByAnchor.get('section-2')).toBe(4);
        expect(indexByAnchor.get('paragraph-4')).toBe(6);
        // No heading: its first paragraph.
        expect(indexByAnchor.get('section-1')).toBe(3);
    });

    it('has no heading for a section whose title is on its panel', () => {
        const { rows, indexByAnchor, headingIndexes } = toReaderRows([
            section('תחנון', 0),
            { ...section('קדיש שלם', 1), isTitleInPanel: true },
            section('קדיש יתום', 2),
        ]);
        expect(rows.map((row) => row.key)).toEqual(['section-0', 'paragraph-0', 'paragraph-1', 'section-2', 'paragraph-2']);
        expect(headingIndexes).toEqual([0, 3]);
        expect(indexByAnchor.get('section-1')).toBe(2);
    });

    describe('with an Amida that is repeated (issue #61)', () => {
        const silentOnly = { ...paragraph, isSilentOnly: true } as Paragraph;
        const amida: ReaderSection = {
            title: 'תפילת שמונה עשרה',
            // Paragraph 5 is a Kadish after the Amida, in its section.
            items: [paragraph, silentOnly, paragraph, silentOnly, paragraph].map((p, i) => ({ index: i + 1, paragraph: p })),
        };
        const sections = [section('אשרי', 0), amida, section('תחנון', 6)];

        it('offers the repetition where the silent prayer ends', () => {
            const { rows } = toReaderRows(sections);
            expect(rows.map((row) => row.key)).toEqual([
                'section-0',
                'paragraph-0',
                'section-1',
                'paragraph-1',
                'paragraph-2',
                'paragraph-3',
                'paragraph-4',
                'repetition-1',
                'paragraph-5',
                'section-2',
                'paragraph-6',
            ]);
            expect(rows[7]).toMatchObject({ kind: 'repetition', sectionIndex: 1, isOn: false });
        });

        it('shows the repetition without what only the individual says, and offers the way back at its top', () => {
            const { rows, indexByAnchor, headingIndexes } = toReaderRows(sections, new Set([1]));
            expect(rows.map((row) => row.key)).toEqual([
                'section-0',
                'paragraph-0',
                'section-1',
                'repetition-1',
                'paragraph-1',
                'paragraph-3',
                'paragraph-5',
                'section-2',
                'paragraph-6',
            ]);
            expect(rows[3]).toMatchObject({ kind: 'repetition', sectionIndex: 1, isOn: true });
            expect(rows.flatMap((row) => (row.kind === 'item' && row.isInRepetition ? [row.item.index] : []))).toEqual([1, 3, 5]);
            expect(indexByAnchor.get('section-1')).toBe(2);
            expect(headingIndexes).toEqual([0, 2, 7]);
        });
    });

    it('sticks the heading of the section at the top', () => {
        expect(findActiveHeading(headingIndexes, 0)).toBe(0);
        expect(findActiveHeading(headingIndexes, 3)).toBe(0);
        expect(findActiveHeading(headingIndexes, 4)).toBe(4);
        expect(findActiveHeading(headingIndexes, 7)).toBe(4);
        expect(findActiveHeading([2], 1)).toBeUndefined();
    });
});
