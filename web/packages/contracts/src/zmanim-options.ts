/**
 * The times that people calculate in different ways, and the opinions the user can choose from (issue #69).
 *
 * An opinion is the sun's angle below the horizon (`8.5deg`), or minutes before sunrise or after sunset (`72min`).
 */
export type ZmanOffset = `${number}deg` | `${number}min`;

/** Minutes before sunset. */
export const CANDLE_LIGHTING_MINUTES = [18, 20, 22, 30, 40] as const;
/** Before sunrise. */
export const ALOT_OFFSETS = ['16.1deg', '19.8deg', '72min', '90min'] as const satisfies readonly ZmanOffset[];
/** After sunset. */
export const NIGHTFALL_OFFSETS = ['8.5deg', '18min', '24min', '30min', '40min', '72min'] as const satisfies readonly ZmanOffset[];
/** After sunset. Later than most nightfall opinions, since some of the weekday is added to Shabbat. */
export const SHABBAT_END_OFFSETS = ['8.5deg', '40min', '42min', '50min', '60min', '72min'] as const satisfies readonly ZmanOffset[];

export interface ZmanimOptions {
    readonly candleLightingMinutes: number;
    readonly alot: ZmanOffset;
    readonly nightfall: ZmanOffset;
    readonly shabbatEnd: ZmanOffset;
}

export const DEFAULT_ZMANIM_OPTIONS: ZmanimOptions = {
    candleLightingMinutes: 18,
    alot: '16.1deg',
    nightfall: '8.5deg',
    shabbatEnd: '8.5deg',
};
