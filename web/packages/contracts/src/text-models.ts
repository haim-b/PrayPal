/** A piece of text with uniform styling. From `RunModel`. */
export interface Run {
    readonly text: string;
    readonly isHighlighted: boolean;
    readonly isBold: boolean;
    /** An instruction ("גברים אומרים:"), not a text to say (issue #29). */
    readonly isInstruction?: boolean;
}

/**
 * A non-text item placed among the paragraphs (`SpecialControlModel`). The app makes its view model, which the reader
 * shows with the View registered for the view model's class (Xamarin's `SpanContentTemplateSelector`).
 */
export type SpecialContentKind = 'tefillin-mirror';

/** What a paragraph shows: its text, or a special item. */
export type ParagraphContent = readonly Run[] | SpecialContentKind;

/** Whether a paragraph's content is text rather than a special item. */
export function isTextContent(content: ParagraphContent): content is readonly Run[] {
    return Array.isArray(content);
}

/**
 * What a paragraph is, where the praying modes treat it differently (issue #70):
 * - `kadish`: a Kadish, or its ending in a paragraph of its own;
 * - `minyan`: said only in a minyan (Barchu, and what comes around the Torah reading);
 * - `torahReading`: the verses read from the Torah and the Haftarah;
 * - `repetition`: said only in the chazan's repetition, and `congregation`: said by the congregation during it;
 * - `midot`: the 13 Midot;
 * - `mournerHallel`: a Hallel that many don't say in a mourner's house.
 */
export type ParagraphPart = 'kadish' | 'minyan' | 'torahReading' | 'repetition' | 'congregation' | 'midot' | 'mournerHallel';

/** A paragraph. From `ParagraphModel` (and `SpecialControlModel`, whose content is its kind). */
export interface Paragraph {
    readonly title?: string;
    readonly subtitle?: string;
    readonly content: ParagraphContent;
    readonly isCollapsible: boolean;
    /** Whether a collapsible paragraph starts open (collapsible paragraphs usually start collapsed). */
    readonly isExpanded: boolean;
    readonly isLtr: boolean;
    /** Justified text. */
    readonly isTextStretched: boolean;
    /**
     * Said in the individual's Amida but not in the chazan's repetition (issue #61). An Amida that is repeated has some,
     * at least at its end; one that isn't (Arvit) has none.
     */
    readonly isSilentOnly?: boolean;
    readonly part?: ParagraphPart;
    /** A `kadish` that the mourners say: whether it is open is one choice for all of them, kept for the next prayers. */
    readonly isKadishYatom?: boolean;
    /** What someone praying alone says in place of a `minyan` paragraph, which is otherwise left out. */
    readonly aloneContent?: readonly Run[];
}

/** A titled group of paragraphs (a jump-list entry). From `SpanModel`; documents without groups have one untitled section. */
export interface Section {
    readonly title?: string;
    readonly shortTitle?: string;
    /** The title is on the panel of the section's Kadish, so the section has no heading of its own. */
    readonly isTitleInPanel?: boolean;
    readonly paragraphs: readonly Paragraph[];
}

/** A generated prayer or book text. */
export interface TextDocument {
    readonly title?: string;
    /** False for documents that are one list of paragraphs (the jump list then lists paragraphs). */
    readonly hasGroups: boolean;
    /** A prayer said facing Jerusalem: the reader offers the prayer direction (issue #60). */
    readonly hasPrayerDirection?: boolean;
    readonly sections: readonly Section[];
}
