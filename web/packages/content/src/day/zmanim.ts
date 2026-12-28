/**
 * Zmanim and prayer windows, ported from `TimeService.cs` and `HebDateHelper.cs` onto `kosher-zmanim`.
 * Pure functions: the location and settings come in as arguments (the app's ZmanimManager supplies them).
 *
 * Dates: a `Date` argument stands for a civil date and time in `timeZoneId` (the device time zone by default).
 */
import { ComplexZmanimCalendar, DateTime, GeoLocation } from 'kosher-zmanim';
import {
    DEFAULT_ZMANIM_OPTIONS,
    DayCritical,
    Prayer,
    TimeCalcMethod,
    type Geoposition,
    type PrayerInfo,
    type ZmanOffset,
    type ZmanimOptions,
} from '@praypal/contracts';
import { createJewishCalendar } from './calendar';
import { DayJewishInfo } from './DayJewishInfo';

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;

/** Har HaBayit, used when location is off. (The Xamarin app fell back to Greenwich.) */
export const JERUSALEM: Geoposition = { latitude: 31.778, longitude: 35.2354, altitude: 0 };

export function localTimeZoneId(): string {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/** Builds the zmanim calendar for the civil date of `date` at `position`. */
export function createZmanimCalendar(
    date: Date,
    position: Geoposition,
    timeZoneId: string = localTimeZoneId(),
): ComplexZmanimCalendar {
    const location = new GeoLocation(
        null,
        position.latitude,
        position.longitude,
        Math.max(position.altitude ?? 0, 0),
        timeZoneId,
    );
    const zc = new ComplexZmanimCalendar(location);
    zc.setDate(
        DateTime.fromObject({
            year: date.getFullYear(),
            month: date.getMonth() + 1,
            day: date.getDate(),
            zone: timeZoneId,
        }),
    );
    return zc;
}

type Zman = { toJSDate(): Date } | null;

function toDate(zman: Zman): Date | undefined {
    return zman ? zman.toJSDate() : undefined;
}

function addDays(date: Date, days: number): Date {
    return new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate() + days,
        date.getHours(),
        date.getMinutes(),
        date.getSeconds(),
        date.getMilliseconds(),
    );
}

function timeOfDayMs(date: Date): number {
    return ((date.getHours() * 60 + date.getMinutes()) * 60 + date.getSeconds()) * 1000 + date.getMilliseconds();
}

export function getSunrise(zc: ComplexZmanimCalendar): Date | undefined {
    return toDate(zc.getSunrise());
}

export function getSunset(zc: ComplexZmanimCalendar): Date | undefined {
    return toDate(zc.getSunset());
}

/**
 * Splits an opinion into its number and unit. Minutes count from the sunrise or sunset that the app shows, so they
 * match what the user sees.
 */
function parseOffset(offset: ZmanOffset): { value: number; isDegrees: boolean } {
    return { value: parseFloat(offset), isDegrees: offset.endsWith('deg') };
}

/** Dawn (alot hashachar). */
export function getAlot(zc: ComplexZmanimCalendar, offset: ZmanOffset): Date | undefined {
    const { value, isDegrees } = parseOffset(offset);
    return toDate(
        isDegrees
            ? zc.getSunriseOffsetByDegrees(ComplexZmanimCalendar.GEOMETRIC_ZENITH + value)
            : ComplexZmanimCalendar.getTimeOffset(zc.getSunrise(), -value * MINUTE_MS),
    );
}

/** Nightfall (tzet hakochavim), or the end of Shabbat. */
export function getNightfall(zc: ComplexZmanimCalendar, offset: ZmanOffset): Date | undefined {
    const { value, isDegrees } = parseOffset(offset);
    return toDate(
        isDegrees
            ? zc.getSunsetOffsetByDegrees(ComplexZmanimCalendar.GEOMETRIC_ZENITH + value)
            : ComplexZmanimCalendar.getTimeOffset(zc.getSunset(), value * MINUTE_MS),
    );
}

export function getSofZmanShma(zc: ComplexZmanimCalendar, method: TimeCalcMethod): Date | undefined {
    return toDate(method === TimeCalcMethod.Gra ? zc.getSofZmanShmaGRA() : zc.getSofZmanShmaMGA());
}

export function getSofZmanTfila(zc: ComplexZmanimCalendar, method: TimeCalcMethod): Date | undefined {
    return toDate(method === TimeCalcMethod.Gra ? zc.getSofZmanTfilaGRA() : zc.getSofZmanTfilaMGA());
}

/** The Jewish day whose daytime falls on the civil date of `date`. */
function daytimeDay(date: Date, inIsrael: boolean): DayJewishInfo {
    return new DayJewishInfo(createJewishCalendar(date, inIsrael));
}

/** The time of day of a zman on `now`'s civil date, or `fallbackHours` when there is no position or no such zman. */
function zmanTimeOfDay(
    now: Date,
    position: Geoposition | undefined,
    timeZoneId: string | undefined,
    zman: (zc: ComplexZmanimCalendar) => Date | undefined,
    fallbackHours: number,
): number {
    const date = position ? zman(createZmanimCalendar(now, position, timeZoneId)) : undefined;
    return date ? timeOfDayMs(date) : fallbackHours * HOUR_MS;
}

/** Midday (chatzot) of `now`'s civil date, as a time of day. */
function chatzotTimeOfDay(now: Date, position: Geoposition | undefined, timeZoneId: string | undefined): number {
    return zmanTimeOfDay(now, position, timeZoneId, (zc) => toDate(zc.getChatzos()), 12);
}

/** Dawn (alot hashachar) of `now`'s civil date, as a time of day. */
function alotTimeOfDay(
    now: Date,
    position: Geoposition | undefined,
    timeZoneId: string | undefined,
    options: ZmanimOptions,
): number {
    return zmanTimeOfDay(now, position, timeZoneId, (zc) => getAlot(zc, options.alot), 5);
}

/**
 * Which Jewish day a text is for at `now`.
 * - `None`: the Jewish day as it is: after sunset it is already the next day. Without a position there is no sunset
 *   cutoff, as in the C# code.
 * - `PrevDay` (Mincha): the day whose afternoon it is. It doesn't move at sunset, so a late Mincha is still for the
 *   day that is ending.
 * - `NextDay` (Arvit, Bedtime Shma): from midday it is the coming night's day (an early Arvit after plag, or Friday's
 *   early Shabbat Arvit); after midnight it is still last night's day.
 * - `MealStart` and `Candles` have two possible days around the change of day (see `getMealDays` and
 *   `getChanukahNights`); here they give the default, the later one.
 */
export function getDayInfo(
    now: Date,
    position: Geoposition | undefined,
    inIsrael: boolean,
    dayCritical: DayCritical = DayCritical.None,
    timeZoneId?: string,
    options: ZmanimOptions = DEFAULT_ZMANIM_OPTIONS,
): DayJewishInfo {
    switch (dayCritical) {
        case DayCritical.PrevDay:
            return daytimeDay(now, inIsrael);
        case DayCritical.NextDay:
            return daytimeDay(
                timeOfDayMs(now) >= chatzotTimeOfDay(now, position, timeZoneId) ? addDays(now, 1) : now,
                inIsrael,
            );
        case DayCritical.Candles: {
            const nights = getChanukahNights(now, position, inIsrael, timeZoneId, options);
            if (nights.length) {
                return nights[nights.length - 1];
            }
            break;
        }
    }

    let date = now;

    if (position) {
        const sunset = getSunset(createZmanimCalendar(now, position, timeZoneId));

        if (sunset && timeOfDayMs(sunset) < timeOfDayMs(now)) {
            date = addDays(now, 1);
        }
    }

    return daytimeDay(date, inIsrael);
}

/** Two Jewish days a text might be for, when it isn't clear from the time alone. */
export interface DayChoice {
    readonly earlier: DayJewishInfo;
    readonly later: DayJewishInfo;
}

/**
 * The days a meal eaten until `now` may belong to: a blessing after food follows the day on which the meal started.
 * From sunset until dawn the meal may have started on the day that ended, or after sunset; otherwise it is clear,
 * and this returns undefined.
 */
export function getMealDays(
    now: Date,
    position: Geoposition | undefined,
    inIsrael: boolean,
    timeZoneId?: string,
    options: ZmanimOptions = DEFAULT_ZMANIM_OPTIONS,
): DayChoice | undefined {
    if (!position) {
        return undefined;
    }

    const time = timeOfDayMs(now);
    const sunset = getSunset(createZmanimCalendar(now, position, timeZoneId));

    if (sunset && time > timeOfDayMs(sunset)) {
        return { earlier: daytimeDay(now, inIsrael), later: daytimeDay(addDays(now, 1), inIsrael) };
    }

    if (time < alotTimeOfDay(now, position, timeZoneId, options)) {
        return { earlier: daytimeDay(addDays(now, -1), inIsrael), later: daytimeDay(now, inIsrael) };
    }

    return undefined;
}

/**
 * The Chanukah nights whose candles `now` may be for, earlier first, each as the Jewish day that the night starts:
 * - from midday until midnight, tonight's;
 * - from midnight until dawn, last night's (it may still be lit while people are awake);
 * - from dawn until midday, during Chanukah, either last night's or tonight's, so the user chooses (on the morning
 *   before the first night there is nothing yet: the first night starts at midday).
 * Days that aren't Chanukah are left out, so outside Chanukah the list is empty.
 */
export function getChanukahNights(
    now: Date,
    position: Geoposition | undefined,
    inIsrael: boolean,
    timeZoneId?: string,
    options: ZmanimOptions = DEFAULT_ZMANIM_OPTIONS,
): DayJewishInfo[] {
    const time = timeOfDayMs(now);
    const lastNight = () => daytimeDay(now, inIsrael);
    const tonight = () => daytimeDay(addDays(now, 1), inIsrael);
    let nights: DayJewishInfo[];

    if (time >= chatzotTimeOfDay(now, position, timeZoneId)) {
        nights = [tonight()];
    } else if (time < alotTimeOfDay(now, position, timeZoneId, options)) {
        nights = [lastNight()];
    } else {
        const last = lastNight();
        nights = last.jewishCalendar.isChanukah() ? [last, tonight()] : [];
    }

    return nights.filter((day) => day.jewishCalendar.isChanukah());
}

/** Shacharit: from sunrise until the end of the time for Tfila (GRA or MGA). */
export function getShacharitInfo(
    date: Date,
    position: Geoposition,
    method: TimeCalcMethod,
    timeZoneId?: string,
): PrayerInfo | undefined {
    const zc = createZmanimCalendar(date, position, timeZoneId);
    const start = getSunrise(zc);
    const end = getSofZmanTfila(zc, method);

    if (!start || !end) {
        return undefined;
    }

    return { prayer: Prayer.Shacharit, start, end, endOfShma: getSofZmanShma(zc, method) };
}

/** Mincha: from Mincha Gedola until sunset. */
export function getMinchaInfo(date: Date, position: Geoposition, timeZoneId?: string): PrayerInfo | undefined {
    const zc = createZmanimCalendar(date, position, timeZoneId);
    const start = toDate(zc.getMinchaGedola());
    const end = getSunset(zc);

    if (!start || !end) {
        return undefined;
    }

    return { prayer: Prayer.Mincha, start, end };
}

/** Arvit: from nightfall until the next day's sunrise. */
export function getArvitInfo(
    date: Date,
    position: Geoposition,
    timeZoneId?: string,
    options: ZmanimOptions = DEFAULT_ZMANIM_OPTIONS,
): PrayerInfo | undefined {
    const start = getNightfall(createZmanimCalendar(date, position, timeZoneId), options.nightfall);
    const end = getSunrise(createZmanimCalendar(addDays(date, 1), position, timeZoneId));

    if (!start || !end) {
        return undefined;
    }

    return { prayer: Prayer.Arvit, start, end };
}

/**
 * The prayers whose time hasn't ended yet, starting from `now`: up to three, continuing into tomorrow
 * when needed (`HebDateHelper.GetPrayersInfo` with relative prayers). After midnight, last night's Arvit comes first
 * until sunrise (issue #59).
 */
export function getUpcomingPrayers(
    now: Date,
    position: Geoposition,
    method: TimeCalcMethod,
    timeZoneId?: string,
    options: ZmanimOptions = DEFAULT_ZMANIM_OPTIONS,
): PrayerInfo[] {
    const prayers: PrayerInfo[] = [];

    const lastNightsArvit = getArvitInfo(addDays(now, -1), position, timeZoneId, options);
    if (lastNightsArvit && lastNightsArvit.end > now) {
        prayers.push(lastNightsArvit);
    }

    addUpcomingPrayers(now, now, position, method, timeZoneId, options, prayers);
    if (prayers.length < 3) {
        addUpcomingPrayers(addDays(now, 1), now, position, method, timeZoneId, options, prayers);
    }

    return prayers.slice(0, 3);
}

function addUpcomingPrayers(
    date: Date,
    now: Date,
    position: Geoposition,
    method: TimeCalcMethod,
    timeZoneId: string | undefined,
    options: ZmanimOptions,
    prayers: PrayerInfo[],
): void {
    const shacharit = getShacharitInfo(date, position, method, timeZoneId);
    if (shacharit && shacharit.end > now) {
        prayers.push(shacharit);
    }
    if (prayers.length === 3) {
        return;
    }

    const mincha = getMinchaInfo(date, position, timeZoneId);
    if (mincha && mincha.end > now) {
        prayers.push(mincha);
    }
    if (prayers.length === 3) {
        return;
    }

    const arvit = getArvitInfo(date, position, timeZoneId, options);
    if (arvit && arvit.end > now) {
        prayers.push(arvit);
    }
}

/** The prayer whose time window contains `now`, if any (`HebDateHelper.GetNextPrayer`). */
export function getCurrentPrayer(
    now: Date,
    position: Geoposition,
    method: TimeCalcMethod,
    timeZoneId?: string,
    options: ZmanimOptions = DEFAULT_ZMANIM_OPTIONS,
): PrayerInfo | undefined {
    return getUpcomingPrayers(now, position, method, timeZoneId, options).find((p) => p.start <= now && now <= p.end);
}

/** When Shabbat starts (candle lighting, on Friday) and ends (on Saturday night). */
export interface ShabbatTimes {
    readonly start: Date | undefined;
    readonly end: Date | undefined;
}

/**
 * The times of this week's Shabbat; from when it starts until it ends, it is the Shabbat that has started.
 *
 * Changed from the C# code, which used Saturday's sunset for candle lighting by mistake, and which shifted the result
 * by an hour around daylight-saving changes to work around its time zone handling (`kosher-zmanim` handles that).
 */
export function getShabbatTimes(
    now: Date,
    position: Geoposition,
    timeZoneId?: string,
    options: ZmanimOptions = DEFAULT_ZMANIM_OPTIONS,
): ShabbatTimes {
    const endOf = (saturday: Date) =>
        getNightfall(createZmanimCalendar(saturday, position, timeZoneId), options.shabbatEnd);

    // The last Saturday, or today. In the far north it may end after midnight.
    let saturday = addDays(now, -((now.getDay() + 1) % 7));
    const lastEnd = endOf(saturday);
    if (lastEnd ? lastEnd <= now : now.getDay() !== 6) {
        saturday = addDays(saturday, 7);
    }

    const friday = createZmanimCalendar(addDays(saturday, -1), position, timeZoneId);
    friday.setCandleLightingOffset(options.candleLightingMinutes);
    return { start: toDate(friday.getCandleLighting()), end: endOf(saturday) };
}

/**
 * Chatzot HaLayla, approximated as `date`'s midday minus 12 hours (so the midnight that starts `date`), as in C#.
 * Without a result, falls back to 23:59:59 on `date` if `fallBackToCivilMidnight` is set.
 */
export function getNightChatzot(
    date: Date,
    position: Geoposition,
    fallBackToCivilMidnight: boolean,
    timeZoneId?: string,
): Date | undefined {
    const chatzot = toDate(createZmanimCalendar(date, position, timeZoneId).getChatzos());

    if (chatzot) {
        return new Date(chatzot.getTime() - 12 * HOUR_MS);
    }

    if (!fallBackToCivilMidnight) {
        return undefined;
    }

    return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59);
}
