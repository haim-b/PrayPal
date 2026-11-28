/** Ports of `Psalms/PsalmsBook.cs` and `Psalms/PsalmsTextGenerator.cs`. */
import { HebrewDateFormatter, JewishCalendar } from 'kosher-zmanim';
import { csFormat, legacyGeresh } from './cs';
import type { ContentContext } from './context';
import { SpanModel } from './models';
import { SpansPrayerBase } from './PrayerBase';
import { PrayersHelper } from './PrayersHelper';

export const TODAY_IN_WEEK_VERSES_SENTINEL = 'PsalmsTodayInWeekVerses';
export const TODAY_IN_MONTH_VERSES_SENTINEL = 'PsalmsTodayInMonthVerses';
export const VERSES_SENTINEL = 'Verse';

const verseFormatter = new HebrewDateFormatter();
verseFormatter.setUseGershGershayim(false);
verseFormatter.setUseFinalFormLetters(false);

const dayFormatter = new HebrewDateFormatter();
dayFormatter.setUseGershGershayim(true);
dayFormatter.setUseFinalFormLetters(false);
const dayNumber = (n: number) => legacyGeresh(dayFormatter.formatHebrewNumber(n));

/** `new CultureInfo("he-IL").DateTimeFormat.DayNames`. */
const HEBREW_DAY_NAMES = ['יום ראשון', 'יום שני', 'יום שלישי', 'יום רביעי', 'יום חמישי', 'יום שישי', 'יום שבת'];

const monthDayFromTo = new Map<number, [number, number]>([
    [1, [1, 9]],
    [2, [10, 17]],
    [3, [18, 22]],
    [4, [23, 28]],
    [5, [29, 34]],
    [6, [35, 38]],
    [7, [39, 43]],
    [8, [44, 48]],
    [9, [49, 54]],
    [10, [55, 59]],
    [11, [60, 65]],
    [12, [66, 68]],
    [13, [69, 71]],
    [14, [72, 76]],
    [15, [77, 78]],
    [16, [79, 82]],
    [17, [83, 87]],
    [18, [88, 89]],
    [19, [90, 96]],
    [20, [97, 103]],
    [21, [104, 105]],
    [22, [106, 107]],
    [23, [108, 112]],
    [24, [113, 118]],
    [27, [120, 134]],
    [28, [135, 139]],
    [29, [140, 144]],
    [30, [145, 150]],
]);

interface PsalmsDocument {
    title: string | null;
    texts: SpanModel[];
}

/** `PsalmsTextGenerator`. */
export class PsalmsTextGenerator {
    constructor(private readonly ctx: ContentContext) {}

    private get A() {
        return this.ctx.app;
    }

    static getVerseRangeForWeekDay(dayOfWeek: number): [number, number] {
        switch (dayOfWeek) {
            case 1:
                return [1, 29];
            case 2:
                return [30, 50];
            case 3:
                return [51, 72];
            case 4:
                return [73, 89];
            case 5:
                return [90, 106];
            case 6:
                return [107, 119];
            case 7:
                return [120, 150];
        }
        throw new RangeError('dayOfWeek');
    }

    private psalm119(title: string, from: number, to: number): SpanModel {
        const p119 = new SpanModel(title, this.ctx.psalm('Psalm119_1') as string);
        p119.shortTitle = 'קיט';
        for (let i = from; i <= to; i++) {
            p119.add(this.ctx.psalm('Psalm119_' + i) as string);
        }
        return p119;
    }

    getVersesTodayForWeek(dayOfWeek: number): PsalmsDocument {
        const result: PsalmsDocument = { title: null, texts: [] };
        const p = result.texts;

        const range = (from: number, to: number) => {
            for (let i = from; i <= to; i++) {
                p.push(this.getPsalm(i));
            }
        };

        if (dayOfWeek >= 1 && dayOfWeek <= 7) {
            result.title = csFormat(this.A.PsalmForTitleFormat, HEBREW_DAY_NAMES[dayOfWeek - 1]);
        }

        switch (dayOfWeek) {
            case 1:
                range(1, 29);
                break;
            case 2:
                range(30, 50);
                break;
            case 3:
                range(51, 72);
                break;
            case 4:
                range(73, 89);
                break;
            case 5:
                range(90, 106);
                break;
            case 6:
                range(107, 118);
                p.push(this.psalm119(csFormat(this.A.PsalmVerseTitleFormat, verseFormatter.formatHebrewNumber(119)), 2, 11));
                break;
            case 7:
                range(120, 150);
                break;
            default:
                break;
        }

        return result;
    }

    getVersesTodayForMonth(jc: JewishCalendar, dayOfMonth?: number): PsalmsDocument {
        if (dayOfMonth === undefined) {
            dayOfMonth = jc.getJewishDayOfMonth();
        }

        const result: PsalmsDocument = { title: null, texts: [] };
        const p = result.texts;

        let fromTo = monthDayFromTo.get(dayOfMonth);

        if (fromTo) {
            result.title = csFormat(this.A.PsalmForMonthDayTitleFormat, dayNumber(dayOfMonth));

            for (let i = fromTo[0]; i <= fromTo[1]; i++) {
                p.push(this.getPsalm(i));
            }

            if (jc.getDaysInJewishMonth() === 29 && dayOfMonth === 29) {
                fromTo = monthDayFromTo.get(30)!;

                // As in C#: `<`, so the last psalm (150) is left out.
                for (let i = fromTo[0]; i < fromTo[1]; i++) {
                    p.push(this.getPsalm(i));
                }
            }
        } else if (dayOfMonth === 25) {
            result.title = csFormat(this.A.PsalmForMonthDayTitleFormat, dayNumber(25));

            const title = csFormat(
                this.A.PsalmVerseTitleFormat + ': {1}-{2}',
                verseFormatter.formatHebrewNumber(119),
                verseFormatter.formatHebrewNumber(1),
                verseFormatter.formatHebrewNumber(96),
            );
            p.push(this.psalm119(title, 2, 6));
        } else if (dayOfMonth === 26) {
            result.title = csFormat(this.A.PsalmForMonthDayTitleFormat, dayNumber(26));

            const title = csFormat(
                this.A.PsalmVerseTitleFormat + ': {1}-{2}',
                verseFormatter.formatHebrewNumber(119),
                verseFormatter.formatHebrewNumber(97),
                verseFormatter.formatHebrewNumber(176),
            );
            p.push(this.psalm119(title, 7, 11));
        }

        return result;
    }

    getAllVerses(): PsalmsDocument {
        const result: PsalmsDocument = { title: this.A.TehillimTitle, texts: [] };

        for (let i = 1; i <= 150; i++) {
            if (i === 119) {
                result.texts.push(this.psalm119(csFormat(this.A.PsalmVerseTitleFormat, verseFormatter.formatHebrewNumber(119)), 2, 11));
            } else {
                result.texts.push(this.getPsalm(i));
            }
        }

        return result;
    }

    /** `PrayersHelper.GetPsalm(number, true)`. */
    private getPsalm(num: number): SpanModel {
        return new PrayersHelper(this.ctx).getPsalm(num, true);
    }
}

/** `PsalmsBook`: a weekday's, a month day's, or all of the Psalms, chosen by the text parameter. */
export class PsalmsBook extends SpansPrayerBase {
    static readonly textName = 'Psalms';

    private documentFactory: (() => PsalmsDocument) | undefined;
    private parameter: string | undefined;

    constructor(ctx: ContentContext) {
        super(ctx);
    }

    /** `ContentGenerationParameter`. Like C#, it's parsed when set (before `create`). */
    get contentGenerationParameter(): string | undefined {
        return this.parameter;
    }

    set contentGenerationParameter(value: string | undefined) {
        this.parameter = value;
        this.documentFactory = this.parseParameter(value);
    }

    protected async createOverride(): Promise<void> {
        if (!this.documentFactory) {
            throw new Error('NullReferenceException: no content generation parameter');
        }

        const doc = this.documentFactory();
        this.title = doc.title;

        for (const span of doc.texts) {
            this.items.push(span);
        }
    }

    private parseParameter(parameter: string | undefined): () => PsalmsDocument {
        if (!parameter) {
            throw new Error('ArgumentNullException: parameter');
        }

        const generator = new PsalmsTextGenerator(this.ctx);

        if (parameter.startsWith(TODAY_IN_WEEK_VERSES_SENTINEL)) {
            let dayOrVerse = parseIntStrict(parameter.replace(TODAY_IN_WEEK_VERSES_SENTINEL, ''));

            if (dayOrVerse === undefined) {
                // As in C#, this reads the day before the document is created.
                dayOrVerse = this.dayInfo.jewishCalendar.getDayOfWeek();
            }

            const day = dayOrVerse;
            return () => generator.getVersesTodayForWeek(day);
        } else if (parameter.startsWith(TODAY_IN_MONTH_VERSES_SENTINEL)) {
            const dayOrVerse = parseIntStrict(parameter.replace(TODAY_IN_MONTH_VERSES_SENTINEL, ''));

            if (dayOrVerse === undefined) {
                throw new Error('InvalidOperationException: Parameter has no valid day.');
            }

            return () => generator.getVersesTodayForMonth(this.dayInfo.jewishCalendar, dayOrVerse);
        } else if (parameter.startsWith(VERSES_SENTINEL)) {
            return () => generator.getAllVerses();
        }

        throw new Error('NotSupportedException: Content generation parameter value is invalid.');
    }

    protected getTitle(): string | null | undefined {
        return this.title;
    }

    get useCompactZoomedOutItems(): boolean {
        return true;
    }
}

/** `int.TryParse`: an optional sign and digits only. */
function parseIntStrict(value: string): number | undefined {
    const trimmed = value.trim();
    if (!/^[+-]?\d+$/.test(trimmed)) {
        return undefined;
    }
    const n = Number(trimmed);
    return Number.isSafeInteger(n) && Math.abs(n) <= 2147483647 ? n : undefined;
}
