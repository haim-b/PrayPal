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

    it('sticks the heading of the section at the top', () => {
        expect(findActiveHeading(headingIndexes, 0)).toBe(0);
        expect(findActiveHeading(headingIndexes, 3)).toBe(0);
        expect(findActiveHeading(headingIndexes, 4)).toBe(4);
        expect(findActiveHeading(headingIndexes, 7)).toBe(4);
        expect(findActiveHeading([2], 1)).toBeUndefined();
    });
});
