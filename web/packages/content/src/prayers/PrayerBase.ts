/**
 * Ports of `PrayerBase.cs`, `SpansPrayerBase.cs` and `ParagraphsPrayerBase.cs`.
 *
 * C# picked between the `Add` overloads by argument types (and, in `SpansPrayerBase`, preferred its own
 * `Add(string title, params string[] texts)` over the inherited `Add(string text, string title = null)`).
 * Here each overload has its own name:
 *   addText(text, title?, isCollapsible?)   PrayerBase.Add(string text, string title = null, bool isCollapsible = false)
 *   addParagraph(p)                         PrayerBase.Add(ParagraphModel paragraph)
 *   addSpan(title, ...texts)                SpansPrayerBase.Add(string title, params string[] texts)
 *   addSpanParagraphs(title, paragraphs)    SpansPrayerBase.Add(string title, params ParagraphModel[] / IEnumerable<ParagraphModel>)
 */
import { Nusach, type TextDocument } from '@praypal/contracts';
import type { DayJewishInfo } from '../day/DayJewishInfo';
import { ContentContext } from './context';
import { ParagraphModel, sectionedSpan, SpanModel, SpecialControlModel } from './models';
import { createParagraphForStringFormat, PrayersHelper } from './PrayersHelper';
import { toTextDocument } from './to-text-document';

type Title = string | null | undefined;

export abstract class PrayerBase<T extends SpanModel | ParagraphModel> {
    protected readonly items: T[] = [];
    title: Title;
    hasGroups = false;
    private dayInfoValue: DayJewishInfo | undefined;
    private helper: PrayersHelper | undefined;

    constructor(protected readonly ctx: ContentContext) {
        this.title = this.getTitle();
    }

    async create(dayInfo: DayJewishInfo): Promise<void> {
        this.validateDayInfo(dayInfo);
        this.dayInfoValue = dayInfo;
        this.items.length = 0;
        await this.createOverride();
    }

    protected validateDayInfo(dayInfo: DayJewishInfo): void {
        if (!dayInfo) {
            throw new Error('ArgumentNullException: dayInfo');
        }
    }

    protected abstract createOverride(): Promise<void>;

    protected abstract getTitle(): Title;

    protected getItems(): T[] {
        return this.items;
    }

    get Items(): T[] {
        return this.getItems();
    }

    /** The nusach of the class (`NusachAttribute`); classes without one log an error and use Sfard, like C#. */
    getNusach(): Nusach {
        const nusachs = (this.constructor as { nusachs?: readonly Nusach[] }).nusachs;
        if (!nusachs || nusachs.length === 0) {
            this.ctx.env.logger.error(this.constructor.name + '/GetNusach: Cannot find NusachAttribute.');
            return Nusach.Sfard;
        }
        return nusachs[0];
    }

    get isDayCritical(): boolean {
        return false;
    }

    get useCompactZoomedOutItems(): boolean {
        return false;
    }

    protected get dayInfo(): DayJewishInfo {
        if (!this.dayInfoValue) {
            throw new Error('The document was not created yet.');
        }
        return this.dayInfoValue;
    }

    /** `CommonPrayerTextProvider.Current`. */
    protected get T() {
        return this.ctx.current;
    }

    /** `AppResources`. */
    protected get A() {
        return this.ctx.app;
    }

    /** `CommonResources`. */
    protected get C() {
        return this.ctx.common;
    }

    /** `Psalms.<name>`. */
    protected P(name: string): string {
        return this.ctx.P(name);
    }

    /** `PrayersHelper`. */
    protected get H(): PrayersHelper {
        return (this.helper ??= new PrayersHelper(this.ctx));
    }

    protected abstract addStringFormat(
        text: string,
        argument: string | null | undefined,
        isHighlighted?: boolean,
        isBold?: boolean,
        title?: Title,
        isCollapsible?: boolean,
    ): void;

    protected abstract addText(text: string, title?: Title, isCollapsible?: boolean): void;

    protected abstract addParagraph(paragraph: ParagraphModel): void;

    abstract getItemsCount(): number;

    /** The generated document, in the contracts' shape. */
    toTextDocument(): TextDocument {
        return toTextDocument(this.title, this.items, this.hasGroups);
    }
}

export abstract class SpansPrayerBase extends PrayerBase<SpanModel> {
    constructor(ctx: ContentContext) {
        super(ctx);
        this.hasGroups = true;
    }

    protected addStringFormat(
        text: string,
        argument: string | null | undefined,
        isHighlighted = false,
        isBold = false,
        title: Title = null,
        _isCollapsible = false,
    ): void {
        const p = createParagraphForStringFormat(text, argument, isHighlighted, isBold, null, false);

        if (p !== null) {
            const span = new SpanModel(title);
            span.add(p);
            this.items.push(span);
        }
    }

    protected addText(text: string, title: Title = null, _isCollapsible = false): void {
        this.items.push(new SpanModel(title, text));
    }

    protected addParagraph(paragraph: ParagraphModel): void {
        if (!paragraph) {
            throw new Error('ArgumentNullException: paragraph');
        }

        const span = new SpanModel(null);
        span.add(paragraph);
        this.items.push(span);
    }

    protected addSpan(title: Title, ...texts: string[]): void {
        if (texts.length === 0) {
            throw new Error('ArgumentException: At least one text is required.');
        }

        this.items.push(new SpanModel(title, ...texts));
    }

    /**
     * A set of Kinnot (issue #38) as a span, on Tisha B'Av only. Nothing when there's no set, or it wasn't loaded.
     * Returns whether it was added.
     */
    protected addKinnot(set: string | undefined): boolean {
        const text = set && this.dayInfo.isTishaBeav ? this.ctx.kinnotText(set) : undefined;
        if (!set || !text) {
            return false;
        }
        this.items.push(sectionedSpan(this.ctx.kinnotTitle(set), text));
        return true;
    }

    protected addSpanParagraphs(title: Title, texts: Iterable<ParagraphModel>): void {
        const list = [...texts];

        const span = new SpanModel(title);
        span.addRange(list);

        this.items.push(span);
    }

    /**
     * New in this app: the prayer compass, collapsed, as the prayer's first paragraph, in an untitled section (no
     * heading, and not in the jump list). For the prayers said facing Jerusalem: Shacharit, Mincha and Arvit.
     */
    protected addPrayerCompass(): void {
        const compass = new SpecialControlModel('prayer-compass');
        compass.title = this.A.PrayingDirectionTitle;
        compass.isCollapsible = true;
        this.addParagraph(compass);
    }

    getItemsCount(): number {
        return this.items.reduce((n, s) => n + s.count, 0);
    }
}

export abstract class ParagraphsPrayerBase extends PrayerBase<ParagraphModel> {
    constructor(ctx: ContentContext) {
        super(ctx);
        this.hasGroups = false;
    }

    protected addStringFormat(
        text: string,
        argument: string | null | undefined,
        isHighlighted = false,
        isBold = false,
        title: Title = null,
        isCollapsible = false,
    ): void {
        const p = createParagraphForStringFormat(text, argument, isHighlighted, isBold, title, isCollapsible);

        if (p !== null) {
            this.items.push(p);
        }
    }

    protected addText(text: string, title: Title = null, isCollapsible = false): void {
        const p = new ParagraphModel(title, text);
        p.isCollapsible = isCollapsible;
        this.items.push(p);
    }

    protected addParagraph(paragraph: ParagraphModel): void {
        if (!paragraph) {
            throw new Error('ArgumentNullException: paragraph');
        }

        this.items.push(paragraph);
    }

    getItemsCount(): number {
        return this.items.length;
    }
}
