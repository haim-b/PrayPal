import { Calendar, JewishCalendar } from 'kosher-zmanim';

export { JewishCalendar };

/** Builds the calendar for a civil date (local time zone), like `new JewishCalendar(date, Settings.IsInIsrael)` in C#. */
export function createJewishCalendar(date: Date, inIsrael: boolean, useModernHolidays = false): JewishCalendar {
    const jc = new JewishCalendar(date);
    jc.setInIsrael(inIsrael);
    jc.setUseModernHolidays(useModernHolidays);
    return jc;
}

/** From `JewishCalendar.CloneEx()`: same Jewish date and settings. */
export function cloneCalendar(jc: JewishCalendar): JewishCalendar {
    const clone = new JewishCalendar(jc.getJewishYear(), jc.getJewishMonth(), jc.getJewishDayOfMonth(), jc.getInIsrael());
    clone.setUseModernHolidays(jc.isUseModernHolidays());
    return clone;
}

/** Moves the calendar one day forward (C# `forward()`). */
export function forwardOneDay(jc: JewishCalendar): void {
    jc.forward(Calendar.DATE, 1);
}

/**
 * The C# Zmanim library predates some holiday codes that `kosher-zmanim` returns.
 * It returned -1 on those days, and the prayer logic relies on that (Lag BaOmer, for example, is checked through
 * the Omer count). This returns the index the old library would have returned.
 */
export function legacyYomTovIndex(jc: JewishCalendar): number {
    const index = jc.getYomTovIndex();
    switch (index) {
        case JewishCalendar.LAG_BAOMER:
        case JewishCalendar.ISRU_CHAG:
        case JewishCalendar.SHUSHAN_PURIM_KATAN:
        case JewishCalendar.YOM_KIPPUR_KATAN:
        case JewishCalendar.BEHAB:
            return -1;
        default:
            return index;
    }
}

/**
 * The C# library's `CholHamoed`: only the Chol HaMoed indices. (`kosher-zmanim`'s `isCholHamoed()` also counts
 * Hoshana Rabba.)
 */
export function legacyIsCholHamoed(jc: JewishCalendar): boolean {
    const index = legacyYomTovIndex(jc);
    return index === JewishCalendar.CHOL_HAMOED_PESACH || index === JewishCalendar.CHOL_HAMOED_SUCCOS;
}

/**
 * The C# library's `ErevYomTov`: the eves of Pesach, Shavuot, Rosh Hashana, Yom Kippur and Sukkot.
 * (`kosher-zmanim`'s `isErevYomTov()` also counts Hoshana Rabba and the eve of the last day of Pesach.)
 */
export function legacyIsErevYomTov(jc: JewishCalendar): boolean {
    const index = legacyYomTovIndex(jc);
    return (
        index === JewishCalendar.EREV_PESACH ||
        index === JewishCalendar.EREV_SHAVUOS ||
        index === JewishCalendar.EREV_ROSH_HASHANA ||
        index === JewishCalendar.EREV_YOM_KIPPUR ||
        index === JewishCalendar.EREV_SUCCOS
    );
}

/** Runs `fn` with the calendar set to the out-of-Israel scheme, so the second-day holidays count as Isru Chag. */
export function withDiasporaScheme<T>(jc: JewishCalendar, fn: () => T): T {
    const inIsrael = jc.getInIsrael();
    try {
        jc.setInIsrael(false);
        return fn();
    } finally {
        jc.setInIsrael(inIsrael);
    }
}

/** Day of week as `Date.getDay()` numbers it: 0 = Sunday ... 6 = Saturday (C# `DayOfWeek`). */
export function civilDayOfWeek(jc: JewishCalendar): number {
    return jc.getDayOfWeek() - 1;
}
