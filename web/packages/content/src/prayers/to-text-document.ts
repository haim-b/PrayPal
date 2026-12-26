import type { Paragraph, Section, TextDocument } from '@praypal/contracts';
import { instructionParts } from './instructions';
import { ParagraphModel, SpanModel, SpecialControlModel } from './models';

function orUndefined(value: string | null | undefined): string | undefined {
    return value === null || value === undefined ? undefined : value;
}

export function toParagraph(p: ParagraphModel): Paragraph {
    return {
        title: orUndefined(p.title),
        subtitle: orUndefined(p.subTitle),
        content:
            p instanceof SpecialControlModel
                ? p.special
                : p.content.flatMap((r) =>
                      instructionParts(r.text).map((part) => ({
                          text: part.text,
                          isHighlighted: r.isHighlighted,
                          isBold: r.isBold,
                          ...(part.isInstruction && { isInstruction: true }),
                      })),
                  ),
        isCollapsible: p.isCollapsible,
        isExpanded: p.isExpanded,
        isLtr: p.isLtr,
        isTextStretched: p.isTextStretched,
        ...(p.isSilentOnly && { isSilentOnly: true }),
    };
}

/** Converts a generated document (spans, or a flat list of paragraphs) to the contracts' `TextDocument`. */
export function toTextDocument(
    title: string | null | undefined,
    items: readonly (SpanModel | ParagraphModel)[],
    hasGroups: boolean,
    hasPrayerDirection = false,
): TextDocument {
    let sections: Section[];

    if (hasGroups) {
        sections = (items as SpanModel[]).map((s) => ({
            title: orUndefined(s.title),
            shortTitle: orUndefined(s.shortTitle),
            paragraphs: s.paragraphs.map(toParagraph),
        }));
    } else {
        sections = [{ paragraphs: (items as ParagraphModel[]).map(toParagraph) }];
    }

    return { title: orUndefined(title), hasGroups, ...(hasPrayerDirection && { hasPrayerDirection }), sections };
}
