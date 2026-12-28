import type { DayCritical, Geoposition, PrayerInfo } from '@praypal/contracts';
import type { DayChoice, DayJewishInfo, KiddushLevanahTime, ShabbatTimes } from '@praypal/content';

/**
 * Jewish day and prayer times for the user's location and settings (`TimeService.cs`).
 * Uses Jerusalem when the device location is off. `now`/`date` default to the current time.
 */
export interface ZmanimManager {
    /** The device position, or Jerusalem. */
    getPosition(): Promise<{ position: Geoposition; isDeviceLocation: boolean }>;
    getDayInfo(dayCritical?: DayCritical, now?: Date): Promise<DayJewishInfo>;
    /** From sunset until dawn, the two days a meal may belong to; otherwise undefined. */
    getMealDays(now?: Date): Promise<DayChoice | undefined>;
    /** The Chanukah nights whose candles may be lit now, earlier first; empty outside Chanukah. */
    getChanukahNights(now?: Date): Promise<DayJewishInfo[]>;
    getShacharitInfo(date?: Date): Promise<PrayerInfo | undefined>;
    getMinchaInfo(date?: Date): Promise<PrayerInfo | undefined>;
    getArvitInfo(date?: Date): Promise<PrayerInfo | undefined>;
    /** Up to three prayers whose time hasn't ended. */
    getUpcomingPrayers(now?: Date): Promise<PrayerInfo[]>;
    /** The prayer whose time it is now, if any (`Utils.GetCurrentPrayerAsync`). */
    getCurrentPrayer(now?: Date): Promise<PrayerInfo | undefined>;
    /** Dawn (alot hashachar). */
    getAlot(date?: Date): Promise<Date | undefined>;
    getSunrise(date?: Date): Promise<Date | undefined>;
    getSunset(date?: Date): Promise<Date | undefined>;
    /** When this week's Shabbat starts and ends. */
    getShabbatTimes(now?: Date): Promise<ShabbatTimes>;
    getNightChatzot(fallBackToCivilMidnight: boolean, date?: Date): Promise<Date | undefined>;
    /** This month's time for Kiddush Levanah in the user's nusach, if it may be said now (issue #58). */
    getKiddushLevanah(now?: Date): Promise<KiddushLevanahTime | undefined>;
}
export const ZmanimManager = Symbol.for('ZmanimManager');
