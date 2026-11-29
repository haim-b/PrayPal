/**
 * Zmanim and prayer windows, ported from `TimeService.cs` and `HebDateHelper.cs` onto `kosher-zmanim`.
 * Pure functions: the location and settings come in as arguments (the app's ZmanimManager supplies them).
 *
 * Dates: a `Date` argument stands for a civil date and time in `timeZoneId` (the device time zone by default).
 */
import { ComplexZmanimCalendar, DateTime, GeoLocation } from 'kosher-zmanim';
import { DayCritical, Prayer, TimeCalcMethod, type Geoposition, type PrayerInfo } from '@praypal/contracts';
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

export function getSofZmanShma(zc: ComplexZmanimCalendar, method: TimeCalcMethod): Date | undefined {
    return toDate(method === TimeCalcMethod.Gra ? zc.getSofZmanShmaGRA() : zc.getSofZmanShmaMGA());
}

export function getSofZmanTfila(zc: ComplexZmanimCalendar, method: TimeCalcMethod): Date | undefined {
    return toDate(method === TimeCalcMethod.Gra ? zc.getSofZmanTfilaGRA() : zc.getSofZmanTfilaMGA());
}

/**
 * Which Jewish day it is at `now`. After sunset it is already the next day; `dayCritical` moves that
 * cutoff 30 minutes earlier (`PrevDay`) or later (`NextDay`) for prayers said around sunset.
 * Without a position there is no sunset cutoff, as in the C# code.
 */
export function getDayInfo(
    now: Date,
    position: Geoposition | undefined,
    inIsrael: boolean,
    dayCritical: DayCritical = DayCritical.None,
    timeZoneId?: string,
): DayJewishInfo {
    let date = now;

    if (position) {
        const sunset = getSunset(createZmanimCalendar(now, position, timeZoneId));

        if (sunset) {
            let cutoff = timeOfDayMs(sunset);

            if (dayCritical === DayCritical.PrevDay) {
                cutoff -= 30 * MINUTE_MS;
            } else if (dayCritical === DayCritical.NextDay) {
                cutoff += 30 * MINUTE_MS;
            }

            if (cutoff < timeOfDayMs(now)) {
                date = addDays(now, 1);
            }
        }
    }

    return new DayJewishInfo(createJewishCalendar(date, inIsrael));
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
export function getArvitInfo(date: Date, position: Geoposition, timeZoneId?: string): PrayerInfo | undefined {
    const start = toDate(createZmanimCalendar(date, position, timeZoneId).getTzais());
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
): PrayerInfo[] {
    const prayers: PrayerInfo[] = [];

    const lastNightsArvit = getArvitInfo(addDays(now, -1), position, timeZoneId);
    if (lastNightsArvit && lastNightsArvit.end > now) {
        prayers.push(lastNightsArvit);
    }

    addUpcomingPrayers(now, now, position, method, timeZoneId, prayers);
    if (prayers.length < 3) {
        addUpcomingPrayers(addDays(now, 1), now, position, method, timeZoneId, prayers);
    }

    return prayers.slice(0, 3);
}

function addUpcomingPrayers(
    date: Date,
    now: Date,
    position: Geoposition,
    method: TimeCalcMethod,
    timeZoneId: string | undefined,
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

    const arvit = getArvitInfo(date, position, timeZoneId);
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
): PrayerInfo | undefined {
    return getUpcomingPrayers(now, position, method, timeZoneId).find((p) => p.start <= now && now <= p.end);
}

/**
 * Candle lighting for this week's Shabbat (18 minutes before Friday's sunset).
 * On Shabbat itself (including Friday night) it is the Shabbat that has started.
 *
 * Changed from the C# code, which used Saturday's sunset by mistake, and which shifted the result by an hour
 * around daylight-saving changes to work around its time zone handling (`kosher-zmanim` handles that).
 */
export function getCandleLighting(
    now: Date,
    position: Geoposition,
    inIsrael: boolean,
    timeZoneId?: string,
): Date | undefined {
    const today = getDayInfo(now, position, inIsrael, DayCritical.None, timeZoneId).jewishCalendar.getDate();
    let date = new Date(today.year, today.month - 1, today.day);

    if (date.getDay() === 6) {
        date = addDays(date, -1);
    }
    while (date.getDay() !== 5) {
        date = addDays(date, 1);
    }

    return toDate(createZmanimCalendar(date, position, timeZoneId).getCandleLighting());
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
