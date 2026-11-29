/** Generated text resources (see `tools/resx-to-json.ts`). Each loads lazily, so the bundler makes one chunk per file. */
type TextModule = Promise<{ default: Record<string, string> }>;

export const textResourceLoaders = {
    PrayersSfard: (): TextModule => import('./PrayersSfard.json'),
    PrayersAshkenaz: (): TextModule => import('./PrayersAshkenaz.json'),
    PrayersEdotMizrach: (): TextModule => import('./PrayersEdotMizrach.json'),
    PrayersBaladi: (): TextModule => import('./PrayersBaladi.json'),
    Psalms: (): TextModule => import('./Psalms.json'),
    Genesis: (): TextModule => import('./Genesis.json'),
    Exodus: (): TextModule => import('./Exodus.json'),
    Leviticus: (): TextModule => import('./Leviticus.json'),
    Numbers: (): TextModule => import('./Numbers.json'),
    Deuteronomy: (): TextModule => import('./Deuteronomy.json'),
    /** The fast-day Slichot, from Wikisource (CC BY-SA; see `tools/slichot-from-wikisource.ts`). */
    Slichot: (): TextModule => import('./Slichot.json'),
    /** The Kinnot for Tisha B'Av, from Wikisource (CC BY-SA; see `tools/kinnot-from-wikisource.ts`). */
    Kinnot: (): TextModule => import('./Kinnot.json'),
    /** Megillat Eicha, from Sefaria (CC BY-SA; see `tools/eicha-from-sefaria.ts`). */
    Lamentations: (): TextModule => import('./Lamentations.json'),
} as const;

export type TextResourceName = keyof typeof textResourceLoaders;

export function isTextResourceName(name: string): name is TextResourceName {
    return Object.prototype.hasOwnProperty.call(textResourceLoaders, name);
}
