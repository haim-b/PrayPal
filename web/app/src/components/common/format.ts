/** Date and time formatting for the screens, in Hebrew (the `he-IL` culture of the Xamarin app). */

const timeFormat = new Intl.DateTimeFormat('he-IL', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const shortDateFormat = new Intl.DateTimeFormat('he-IL', { day: '2-digit', month: '2-digit', year: 'numeric' });
const dayNameFormat = new Intl.DateTimeFormat('he-IL', { weekday: 'long' });

/** Keeps a time or range left to right inside right-to-left text (the Xamarin app used U+202D for this). */
function ltr(text: string): string {
    return `⁦${text}⁩`;
}

/** `{0:t}`: "05:42". */
export function formatTime(date: Date): string {
    return ltr(timeFormat.format(date));
}

/** `{0:t}-{1:t}`: "05:42-08:11". */
export function formatTimeRange(start: Date, end: Date): string {
    return ltr(`${timeFormat.format(start)}-${timeFormat.format(end)}`);
}

/** `ToString("d")`: "27.11.2026". */
export function formatShortDate(date: Date): string {
    return ltr(shortDateFormat.format(date));
}

/** `ToString("dddd")`: "יום שישי". */
export function formatDayName(date: Date): string {
    return dayNameFormat.format(date);
}
