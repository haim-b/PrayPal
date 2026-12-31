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
          /** In an Amida shown as the chazan's repetition. */
          readonly isInRepetition: boolean;
      }
    /** The button that shows an Amida as the chazan's repetition, or (`isOn`) as the silent prayer again (issue #61). */
    | { readonly kind: 'repetition'; readonly key: string; readonly sectionIndex: number; readonly isOn: boolean };

export interface ReaderRows {
    readonly rows: readonly ReaderRow[];
    /** Each heading's and paragraph's anchor id, to its row. */
    readonly indexByAnchor: ReadonlyMap<string, number>;
    /** The rows that are headings, in order: the one above the top of the screen sticks there. */
    readonly headingIndexes: readonly number[];
}

/**
 * Flattens the sections into rows. A section without a title (or with its title on its panel) has no heading row, but its first paragraph's row
 * still carries the section's anchor, so jumping to the section works.
 *
 * An Amida that is repeated has the repetition's button where the silent prayer ends (a Kadish may follow in the same
 * section). A section in `repetitionSections` leaves out what only the silent prayer has, and has its button at the top.
 */
export function toReaderRows(sections: readonly ReaderSection[], repetitionSections: ReadonlySet<number> = new Set()): ReaderRows {
    const rows: ReaderRow[] = [];
    const indexByAnchor = new Map<string, number>();
    const headingIndexes: number[] = [];

    sections.forEach((section, sectionIndex) => {
        const sectionAnchor = sectionAnchorId(sectionIndex);

        if (section.title && !section.isTitleInPanel) {
            headingIndexes.push(rows.length);
            indexByAnchor.set(sectionAnchor, rows.length);
            rows.push({ kind: 'heading', key: sectionAnchor, anchorId: sectionAnchor, title: section.title });
        }

        const isInRepetition = repetitionSections.has(sectionIndex);
        const lastSilentItem = section.items.findLast((item) => item.paragraph.isSilentOnly);

        if (isInRepetition) {
            rows.push({ kind: 'repetition', key: `repetition-${sectionIndex}`, sectionIndex, isOn: true });
        }

        section.items.forEach((item, itemIndex) => {
            if (isInRepetition && item.paragraph.isSilentOnly) {
                return;
            }

            const anchorId = paragraphAnchorId(item.index);
            if (!indexByAnchor.has(sectionAnchor)) {
                indexByAnchor.set(sectionAnchor, rows.length);
            }
            indexByAnchor.set(anchorId, rows.length);
            rows.push({ kind: 'item', key: anchorId, anchorId, item, isFirstInSection: itemIndex === 0, isInRepetition });

            if (item === lastSilentItem) {
                rows.push({ kind: 'repetition', key: `repetition-${sectionIndex}`, sectionIndex, isOn: false });
            }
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
