/**
 * The document models of the C# app (`RunModel`, `ParagraphModel`, `SpanModel`, `SpecialControlModel`).
 * They're mutable lists like the C# ones, so the ported documents can build them the same way;
 * `toTextDocument` turns the result into the contracts' plain `TextDocument`.
 */
import type { ParagraphPart, SpecialContentKind } from '@praypal/contracts';

export class RunModel {
    constructor(
        readonly text: string,
        readonly isHighlighted = false,
        readonly isBold = false,
    ) {
        if (text === null || text === undefined || text === '') {
            throw new Error('ArgumentException: text');
        }
    }
}

type Title = string | null | undefined;

export class ParagraphModel {
    readonly runs: RunModel[] = [];
    title: Title;
    subTitle: Title;
    isExpanded = true;
    isLtr = false;
    isTextStretched = false;
    /** New in this app: said in the individual's Amida but not in the chazan's repetition (issue #61). */
    isSilentOnly = false;
    /** New in this app, for the praying modes (issue #70). */
    part: ParagraphPart | undefined = undefined;
    /** New in this app: its panel's state is remembered. */
    isKadishYatom = false;
    /** What someone praying alone says in place of a `minyan` paragraph. */
    aloneText: string | undefined = undefined;
    private collapsible = false;

    /** The protected parameterless constructor (for SpecialControlModel). */
    constructor();
    /** `new ParagraphModel(content)` */
    constructor(content: string);
    /** `new ParagraphModel(title, content)` */
    constructor(title: Title, content: string);
    /** `new ParagraphModel(title, params RunModel[])` / `(title, IEnumerable<RunModel>)` */
    constructor(title: Title, ...runs: RunModel[]);
    constructor(title: Title, runs: Iterable<RunModel>);
    constructor(...args: unknown[]) {
        if (args.length === 0) {
            // The protected constructor, for SpecialControlModel. Like C#, it doesn't set IsExpanded.
            this.isExpanded = false;
            return;
        }

        if (args.length === 1) {
            this.runs.push(new RunModel(args[0] as string));
            return;
        }

        this.title = args[0] as Title;
        const rest = args.slice(1);

        if (rest.length === 1 && !(rest[0] instanceof RunModel)) {
            const value = rest[0];
            if (typeof value === 'string' || value === null || value === undefined) {
                this.runs.push(new RunModel(value as string));
            } else {
                this.runs.push(...(value as Iterable<RunModel>));
            }
        } else {
            this.runs.push(...(rest as RunModel[]));
        }
    }

    get isCollapsible(): boolean {
        return this.collapsible;
    }

    /** Like C#, making a paragraph collapsible also collapses it. */
    set isCollapsible(value: boolean) {
        this.collapsible = value;
        this.isExpanded = !value;
    }

    get content(): readonly RunModel[] {
        return this.runs;
    }

    /** `Add(string)` and `List<RunModel>.Add(RunModel)`. */
    add(item: string | RunModel): void {
        this.runs.push(typeof item === 'string' || item === null || item === undefined ? new RunModel(item as string) : item);
    }

    addRange(runs: Iterable<RunModel>): void {
        this.runs.push(...runs);
    }

    /** `ParagraphModel.Combine`: the runs of all paragraphs, with a space run between paragraphs. */
    static combine(...paragraphs: ParagraphModel[]): RunModel[] {
        const space = new RunModel(' ');
        const result: RunModel[] = [];
        paragraphs.forEach((p, i) => {
            if (i > 0) {
                result.push(space);
            }
            result.push(...p.content);
        });
        return result;
    }
}

/**
 * A paragraph that shows a special item instead of text (`SpecialControlModel`). C# held the item's view model; here
 * content stays free of UI, so it holds the item's kind and the app makes the view model.
 */
export class SpecialControlModel extends ParagraphModel {
    constructor(readonly special: SpecialContentKind) {
        super();
    }

    override add(): void {
        throw new Error('Cannot add text to a control model.');
    }
}

export class SpanModel {
    readonly paragraphs: ParagraphModel[] = [];
    shortTitle: Title;

    constructor(
        readonly title: Title,
        ...paragraphTexts: string[]
    ) {
        this.add(...paragraphTexts);
    }

    /** `Add(params string[])` and `List<ParagraphModel>.Add(ParagraphModel)`. */
    add(...items: (string | ParagraphModel)[]): void {
        for (const item of items) {
            this.paragraphs.push(item instanceof ParagraphModel ? item : new ParagraphModel(item));
        }
    }

    /** Adds one at a time, like `List.AddRange` over a lazy sequence: items before a failure stay. */
    addRange(paragraphs: Iterable<ParagraphModel>): void {
        for (const p of paragraphs) {
            this.paragraphs.push(p);
        }
    }

    get count(): number {
        return this.paragraphs.length;
    }
}

/**
 * A span of a text imported in sections (the Slichot, the Kinnot): each section starts with a "## <title>" line and
 * its paragraphs are separated by blank lines. The section's title goes on its first paragraph.
 */
export function sectionedSpan(title: Title, text: string): SpanModel {
    const span = new SpanModel(title);
    for (const section of text.split(/^## /m).filter((s) => s.trim())) {
        const [sectionTitle, ...rest] = section.split('\n');
        rest.join('\n')
            .split(/\n\s*\n/)
            .map((p) => p.trim())
            .filter((p) => p)
            .forEach((paragraph, index) => span.add(new ParagraphModel(index === 0 ? sectionTitle.trim() : null, paragraph)));
    }
    return span;
}
