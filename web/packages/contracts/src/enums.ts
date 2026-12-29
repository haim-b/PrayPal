/** Prayer rite. Numeric values match the Xamarin app's stored settings. */
export enum Nusach {
    Ashkenaz = 0,
    Sfard = 1,
    EdotMizrach = 2,
    Baladi = 3,
}

/** Who the prayers are worded for (issue #67). */
export enum Gender {
    /** Both wordings, each with its instruction, as the texts have them. */
    Both = 0,
    Male = 1,
    Female = 2,
}

/** How the user prays (issue #70). */
export enum PrayingMode {
    /** In a minyan. */
    Regular = 0,
    /** Leading the prayer. */
    Chazan = 1,
    /** Without a minyan. */
    Alone = 2,
}

/** The days of Adar the user's town celebrates Purim on (issue #71). */
export enum PurimDays {
    Fourteenth = 0,
    /** A town walled in Yehoshua's days, such as Jerusalem. */
    Fifteenth = 1,
    /** A town that may have been walled. */
    Both = 2,
}

export enum Theme {
    FromOS = 0,
    Light = 1,
    Dark = 2,
}

/** Halachic hour calculation: the Vilna Gaon (GRA) or the Magen Avraham (MGA). */
export enum TimeCalcMethod {
    Gra = 0,
    Mga = 1,
}

/**
 * How a text picks its Hebrew day around the change of day (see `getDayInfo` in `@praypal/content`).
 */
export enum DayCritical {
    /** The Hebrew day as it is: the next day starts at sunset. */
    None = 0,
    /** Said for the day that is ending (Mincha): doesn't move at sunset. */
    PrevDay = 1,
    /** Said for the coming night (Arvit, Bedtime Shma): from midday it is the next day. */
    NextDay = 2,
    /** A blessing after food: from sunset until dawn it depends on when the meal started, so the user may be asked. */
    MealStart = 3,
    /** Chanukah candles: the night being lit; in the morning, the user may be asked which night. */
    Candles = 4,
}

export const PrayerNames = {
    Shacharit: 'Shacharit',
    BirkatHamazon: 'BirkatHamazon',
    Mincha: 'Mincha',
    Arvit: 'Arvit',
    TfilatHaDerech: 'TfilatHaDerech',
    HannukahCandles: 'HannukahCandles',
    MeeinShalosh: 'MeeinShalosh',
    BedtimeShma: 'BedtimeShma',
    KiddushLevanah: 'KiddushLevanah',
} as const;
export type PrayerName = (typeof PrayerNames)[keyof typeof PrayerNames];

export const BookNames = {
    IggerretHaramban: 'IggerretHaramban',
    Psalms: 'Psalms',
    /** A book of the Torah, named by the text parameter (`Genesis`…`Deuteronomy`). */
    Torah: 'Torah',
} as const;
export type BookName = (typeof BookNames)[keyof typeof BookNames];

export type TextName = PrayerName | BookName | 'Parasha';
