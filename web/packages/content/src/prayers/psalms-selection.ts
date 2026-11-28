/** What the Psalms screen offers (`PsalmSelectionPageViewModel.cs`): by weekday, by day of the month, or by chapter. */
import { HebrewDateFormatter } from 'kosher-zmanim';
import type { ContentContext } from './context';
import { csFormat, legacyGeresh, NEW_LINE } from './cs';
import { TODAY_IN_MONTH_VERSES_SENTINEL, TODAY_IN_WEEK_VERSES_SENTINEL, VERSES_SENTINEL } from './psalms';

/** `new CultureInfo("he-IL").DateTimeFormat.DayNames`. */
const HEBREW_DAY_NAMES = ['יום ראשון', 'יום שני', 'יום שלישי', 'יום רביעי', 'יום חמישי', 'יום שישי', 'יום שבת'];

const dayNumberFormatter = new HebrewDateFormatter();
dayNumberFormatter.setUseGershGershayim(true);
dayNumberFormatter.setUseFinalFormLetters(false);

export interface PsalmsChoice {
    readonly title: string;
    readonly shortTitle?: string;
}

/** "Psalms for Sunday" ... "Psalms for Shabbat"; index 0 is Sunday. */
export function getPsalmsWeekDayChoices(ctx: ContentContext): PsalmsChoice[] {
    return HEBREW_DAY_NAMES.map((day) => ({ title: csFormat(ctx.app.PsalmForTitleFormat, day) }));
}

/** One choice per day of the month; index 0 is the 1st. */
export function getPsalmsMonthDayChoices(ctx: ContentContext, daysInMonth: number): PsalmsChoice[] {
    const choices: PsalmsChoice[] = [];
    for (let day = 1; day <= daysInMonth; day++) {
        const number = legacyGeresh(dayNumberFormatter.formatHebrewNumber(day));
        choices.push({
            title: csFormat(ctx.app.PsalmForMonthDayTitleFormat, number),
            shortTitle: csFormat(ctx.app.PsalmForMonthDayTitleShortFormat, number),
        });
    }
    return choices;
}

/** The prayers said before and after reading Psalms. */
export function getPsalmsReadingTexts(ctx: ContentContext): { before: string; after: string } {
    return {
        before: ctx.P('BeforeReading1') + NEW_LINE + ctx.P('BeforeReading2'),
        after: ctx.P('AfterReading'),
    };
}

/** The `Psalms` text parameter for a weekday (1 = Sunday ... 7 = Shabbat). */
export function psalmsWeekDayParameter(dayOfWeek: number): string {
    return TODAY_IN_WEEK_VERSES_SENTINEL + dayOfWeek;
}

/** The `Psalms` text parameter for a day of the month (1-30). */
export function psalmsMonthDayParameter(dayOfMonth: number): string {
    return TODAY_IN_MONTH_VERSES_SENTINEL + dayOfMonth;
}

/** The `Psalms` text parameter for the whole book. */
export const PSALMS_ALL_PARAMETER = VERSES_SENTINEL;

const GEMATRIA: Readonly<Record<string, number>> = {
    א: 1, ב: 2, ג: 3, ד: 4, ה: 5, ו: 6, ז: 7, ח: 8, ט: 9,
    י: 10, כ: 20, ל: 30, מ: 40, נ: 50, ס: 60, ע: 70, פ: 80, צ: 90,
    ק: 100, ר: 200, ש: 300, ת: 400,
};

/** A chapter typed as digits or Hebrew letters (`GetGematriyaValue`: other characters, final letters included, count 0). */
export function parsePsalmChapter(text: string): number {
    const trimmed = text.trim();
    if (/^[+-]?\d+$/.test(trimmed)) {
        return Number(trimmed);
    }

    let value = 0;
    for (const ch of text) {
        value += GEMATRIA[ch] ?? 0;
    }
    return value;
}

/** The number of chapters in Psalms. */
export const PSALMS_CHAPTER_COUNT = 150;

/** The chapters written in letters: א ... קנ, without geresh/gershayim or final letters (`PsalmEntry._validVerses`). */
const HEBREW_CHAPTER_NUMBERS: ReadonlySet<string> = (() => {
    const formatter = new HebrewDateFormatter();
    formatter.setUseGershGershayim(false);
    formatter.setUseFinalFormLetters(false);
    const numbers = new Set<string>();
    for (let chapter = 1; chapter <= PSALMS_CHAPTER_COUNT; chapter++) {
        numbers.add(formatter.formatHebrewNumber(chapter));
    }
    return numbers;
})();

/**
 * Whether the chapter box may hold this text (`PsalmEntry.IsTextValid`): empty, a chapter in letters,
 * or a number from 1 to 150 (as .NET `int.TryParse` reads it: surrounding spaces and a sign allowed).
 */
export function isValidPsalmChapterText(text: string): boolean {
    if (!text || HEBREW_CHAPTER_NUMBERS.has(text)) {
        return true;
    }

    if (/^\s*[+-]?\d+\s*$/.test(text)) {
        const chapter = Number(text.trim());
        return chapter > 0 && chapter <= PSALMS_CHAPTER_COUNT;
    }

    return false;
}

/**
 * The paragraph to open the whole book at, for a chapter (`GetVerseIndex`): chapter 119 takes 11 paragraphs,
 * so the chapters after it start 10 later. Zero-based.
 */
export function getPsalmParagraphIndex(chapter: number): number {
    return (chapter > 119 ? chapter + 10 : chapter) - 1;
}
