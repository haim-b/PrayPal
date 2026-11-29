/** Prayer rite. Numeric values match the Xamarin app's stored settings. */
export enum Nusach {
    Ashkenaz = 0,
    Sfard = 1,
    EdotMizrach = 2,
    Baladi = 3,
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
 * For day-sensitive texts (Arvit, Birkat HaMazon): around sunset the user may be praying for the
 * previous or the next Hebrew day.
 */
export enum DayCritical {
    None = 0,
    PrevDay = 1,
    NextDay = 2,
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
} as const;
export type BookName = (typeof BookNames)[keyof typeof BookNames];

export type TextName = PrayerName | BookName | 'Parasha';
