/**
 * When Kiddush Levanah (Birkat HaLevanah) may be said (issue #58): at night, from some days after the molad until half
 * way to the next molad.
 */
import { JewishCalendar } from 'kosher-zmanim';
import { DEFAULT_ZMANIM_OPTIONS, Nusach, type Geoposition, type ZmanimOptions } from '@praypal/contracts';
import { createZmanimCalendar, getDayInfo, getNightfall, getSunrise } from './zmanim';

export interface KiddushLevanahTime {
    /** The earliest time this month: 3 days after the molad, or 7 for Edot HaMizrach and Baladi. */
    readonly start: Date;
    /** The latest: half way between this molad and the next. */
    readonly end: Date;
}

/** This month's time for Kiddush Levanah in the nusach. */
export function getKiddushLevanahTime(jc: JewishCalendar, nusach: Nusach): KiddushLevanahTime {
    const afterSevenDays = nusach === Nusach.EdotMizrach || nusach === Nusach.Baladi;
    const start = afterSevenDays ? jc.getTchilasZmanKidushLevana7Days() : jc.getTchilasZmanKidushLevana3Days();
    return { start: start.toJSDate(), end: jc.getSofZmanKidushLevanaBetweenMoldos().toJSDate() };
}

/**
 * This month's time for Kiddush Levanah, if it may be said at `now`: it is night (from nightfall until sunrise), within
 * the month's time, and not on a night it isn't said: Shabbat or Yom Tov, in Tishrei before Yom Kippur is over, or in
 * Av before Tisha B'Av is over.
 */
export function getKiddushLevanahNow(
    now: Date,
    position: Geoposition,
    nusach: Nusach,
    inIsrael: boolean,
    timeZoneId?: string,
    options: ZmanimOptions = DEFAULT_ZMANIM_OPTIONS,
): KiddushLevanahTime | undefined {
    const zc = createZmanimCalendar(now, position, timeZoneId);
    const nightfall = getNightfall(zc, options.nightfall);
    const sunrise = getSunrise(zc);
    const isNight = (nightfall !== undefined && now >= nightfall) || (sunrise !== undefined && now < sunrise);
    if (!isNight) {
        return undefined;
    }

    // The night belongs to the Jewish day it starts.
    const jc = getDayInfo(now, position, inIsrael, undefined, timeZoneId).jewishCalendar;
    if (!isSaidOn(jc)) {
        return undefined;
    }

    const time = getKiddushLevanahTime(jc, nusach);
    return now >= time.start && now <= time.end ? time : undefined;
}

function isSaidOn(jc: JewishCalendar): boolean {
    if (jc.getDayOfWeek() === 7 || jc.isYomTovAssurBemelacha()) {
        return false;
    }
    const day = jc.getJewishDayOfMonth();
    switch (jc.getJewishMonth()) {
        case JewishCalendar.TISHREI:
            return day > 10;
        case JewishCalendar.AV:
            return day > 9 && jc.getYomTovIndex() !== JewishCalendar.TISHA_BEAV;
        default:
            return true;
    }
}
