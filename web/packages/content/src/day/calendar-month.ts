/** The Hebrew month grid of the calendar tool (`CalendarPageViewModel.cs`, `HebrewCalendarDayViewModel.cs`). */
import { HebrewDateFormatter, JewishCalendar } from 'kosher-zmanim';
import { legacyGeresh } from '../prayers/cs';
import { cloneCalendar, forwardOneDay, legacyYomTovIndex } from './calendar';

/** The calendar shows the years 5700 to 5799. */
export const CALENDAR_FIRST_YEAR = 5700;
export const CALENDAR_LAST_YEAR = 5799;

/** Leap years are years 3, 6, 8, 11, 14, 17 and 19 of the 19-year cycle. */
export function isJewishLeapYear(year: number): boolean {
    return (7 * year + 1) % 19 < 7;
}

export interface CalendarDay {
    readonly year: number;
    /** Nissan = 1 ... Adar (or Adar I) = 12, Adar II = 13, as `JewishCalendar` numbers them. */
    readonly month: number;
    readonly day: number;
    /** The day in Hebrew letters, for example "יד". */
    readonly dayTitle: string;
    /** The civil day; with the month on the first of either month, for example "1 בדצמ׳". */
    readonly civilTitle: string;
    /** A holiday, fast or other day with a title. */
    readonly hasEvent: boolean;
    /** 0 = Sunday ... 6 = Shabbat. */
    readonly column: number;
    /** The week of the month, from 1. */
    readonly row: number;
}

const dayFormatter = new HebrewDateFormatter();
dayFormatter.setUseGershGershayim(false);
dayFormatter.setUseFinalFormLetters(false);

const yearFormatter = new HebrewDateFormatter();
yearFormatter.setUseGershGershayim(true);
yearFormatter.setUseFinalFormLetters(true);

const civilMonthFormat = new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'short' });

/** A day of the month in Hebrew letters, without geresh marks: "יד". */
export function formatHebrewDayNumber(day: number): string {
    return dayFormatter.formatHebrewNumber(day);
}

/** A year in Hebrew letters, as the year picker shows it. */
export function formatHebrewYear(year: number): string {
    return legacyGeresh(yearFormatter.formatHebrewNumber(year));
}

/** The days of a Hebrew month, with their place in a Sunday-first grid. */
export function getCalendarMonth(year: number, month: number, inIsrael: boolean): CalendarDay[] {
    const jc = new JewishCalendar(year, month, 1, inIsrael);
    jc.setUseModernHolidays(true);

    const days: CalendarDay[] = [];
    let row = 1;

    while (jc.getJewishMonth() === month) {
        const civil = jc.getDate();
        const dayOfMonth = jc.getJewishDayOfMonth();
        const showCivilMonth = civil.day === 1 || dayOfMonth === 1;

        days.push({
            year,
            month,
            day: dayOfMonth,
            dayTitle: dayFormatter.formatHebrewNumber(dayOfMonth),
            civilTitle: showCivilMonth
                ? civilMonthFormat.format(new Date(civil.year, civil.month - 1, civil.day))
                : String(civil.day),
            hasEvent: legacyYomTovIndex(jc) >= 0,
            column: jc.getDayOfWeek() - 1,
            row,
        });

        if (jc.getDayOfWeek() === 7) {
            row++;
        }

        forwardOneDay(jc);
    }

    return days;
}

/** The calendar for a day of the grid, at noon local time. */
export function calendarDayToJewishCalendar(day: Pick<CalendarDay, 'year' | 'month' | 'day'>, inIsrael: boolean): JewishCalendar {
    return new JewishCalendar(day.year, day.month, day.day, inIsrael);
}

/** The first day of the month after (`step` 1) or before (`step` -1) the given one. */
export function shiftMonth(year: number, month: number, step: 1 | -1, inIsrael: boolean): { year: number; month: number } {
    const jc = new JewishCalendar(year, month, 1, inIsrael);

    if (step === 1) {
        const last = cloneCalendar(jc);
        last.setJewishDate(year, month, jc.getDaysInJewishMonth());
        forwardOneDay(last);
        return { year: last.getJewishYear(), month: last.getJewishMonth() };
    }

    jc.back();
    return { year: jc.getJewishYear(), month: jc.getJewishMonth() };
}

/** A civil date at local noon, from a Jewish calendar. */
export function jewishCalendarToDate(jc: JewishCalendar): Date {
    const d = jc.getDate();
    return new Date(d.year, d.month - 1, d.day, 12);
}
