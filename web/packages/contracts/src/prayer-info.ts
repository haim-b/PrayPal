/** A daily prayer, used for prayer time windows (from `PrayPal.Common.Prayer`). */
export enum Prayer {
    Shacharit = 0,
    Mincha = 1,
    Arvit = 2,
    Mussaf = 3,
}

/** The time window of a prayer (from `PrayPal.Common.PrayerInfo`). Views format the names and times. */
export interface PrayerInfo {
    readonly prayer: Prayer;
    readonly start: Date;
    readonly end: Date;
    /** Shacharit only: the latest time for reciting Shma. */
    readonly endOfShma?: Date;
}
