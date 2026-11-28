import { paragraphAnchorId, sectionAnchorId, type ReaderItem, type ReaderSection } from './TextReaderViewModel';

/** One row of the virtualized reader: a section's heading or one of its paragraphs. */
export type ReaderRow =
    | { readonly kind: 'heading'; readonly key: string; readonly anchorId: string; readonly title: string }
    | {
          readonly kind: 'item';
          readonly key: string;
          readonly anchorId: string;
          readonly item: ReaderItem;
          /** A section's first paragraph has room above it, below the heading. */
          readonly isFirstInSection: boolean;
      };

export interface ReaderRows {
    readonly rows: readonly ReaderRow[];
    /** Each heading's and paragraph's anchor id, to its row. */
    readonly indexByAnchor: ReadonlyMap<string, number>;
    /** The rows that are headings, in order: the one above the top of the screen sticks there. */
    readonly headingIndexes: readonly number[];
}

/**
 * Flattens the sections into rows. A section without a title has no heading row, but its first paragraph's row
 * still carries the section's anchor, so jumping to the section works.
 */
export function toReaderRows(sections: readonly ReaderSection[]): ReaderRows {
    const rows: ReaderRow[] = [];
    const indexByAnchor = new Map<string, number>();
    const headingIndexes: number[] = [];

    sections.forEach((section, sectionIndex) => {
        const sectionAnchor = sectionAnchorId(sectionIndex);

        if (section.title) {
            headingIndexes.push(rows.length);
            indexByAnchor.set(sectionAnchor, rows.length);
            rows.push({ kind: 'heading', key: sectionAnchor, anchorId: sectionAnchor, title: section.title });
        }

        section.items.forEach((item, itemIndex) => {
            const anchorId = paragraphAnchorId(item.index);
            if (!indexByAnchor.has(sectionAnchor)) {
                indexByAnchor.set(sectionAnchor, rows.length);
            }
            indexByAnchor.set(anchorId, rows.length);
            rows.push({ kind: 'item', key: anchorId, anchorId, item, isFirstInSection: itemIndex === 0 });
        });
    });

    return { rows, indexByAnchor, headingIndexes };
}

/** The heading of the section that row `firstVisible` belongs to: the last heading at or before it. */
export function findActiveHeading(headingIndexes: readonly number[], firstVisible: number): number | undefined {
    let active: number | undefined;
    for (const index of headingIndexes) {
        if (index > firstVisible) {
            break;
        }
        active = index;
    }
    return active;
}
