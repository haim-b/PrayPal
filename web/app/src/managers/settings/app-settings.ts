import { DEFAULT_ZMANIM_OPTIONS, Gender, Nusach, PrayingMode, PurimDays, Theme, TimeCalcMethod, type ZmanOffset } from '@praypal/contracts';

/** The user's settings (from the static `Settings` class in C#). */
export interface AppSettings {
    language: string;
    nusach: Nusach;
    /** Whose wording the prayers have (issue #67). */
    gender: Gender;
    /** How the user prayed last, for the next prayer too (issue #70). */
    prayingMode: PrayingMode;
    isInMourningHouse: boolean;
    /** Whether the user left the Kadish Yatom open, for the next prayer too. */
    isKadishYatomOpen: boolean;
    /** When the user's town celebrates Purim (issue #71). */
    purimDays: PurimDays;
    isInIsrael: boolean;
    useLocation: boolean;
    theme: Theme;
    /** The accent color's name in `ACCENT_PALETTES` (issue #10). */
    accent: string;
    useLargeFont: boolean;
    /** The text's size is the one the user pinched it to, not `useLargeFont`'s (issue #66; see `text-size.ts`). */
    usePinchTextSize: boolean;
    /** 0 until the user first pinches. */
    pinchedTextSize: number;
    /** How fast a text scrolls by itself, from 1 to `MAX_AUTO_SCROLL_SPEED` (issue #62). */
    autoScrollSpeed: number;
    showVeanenu: boolean;
    timeCalcMethod: TimeCalcMethod;
    /** How the times that have several opinions are calculated (issue #69; see `ZmanimOptions`). */
    candleLightingMinutes: number;
    shabbatEnd: ZmanOffset;
    alot: ZmanOffset;
    nightfall: ZmanOffset;
}

export type SettingName = keyof AppSettings;

export const DEFAULT_SETTINGS: Readonly<AppSettings> = {
    language: 'he',
    nusach: Nusach.Sfard,
    gender: Gender.Both,
    prayingMode: PrayingMode.Regular,
    isInMourningHouse: false,
    isKadishYatomOpen: false,
    purimDays: PurimDays.Fourteenth,
    isInIsrael: true,
    useLocation: false,
    theme: Theme.FromOS,
    accent: 'blue',
    useLargeFont: false,
    usePinchTextSize: false,
    pinchedTextSize: 0,
    autoScrollSpeed: 5,
    showVeanenu: false,
    timeCalcMethod: TimeCalcMethod.Gra,
    ...DEFAULT_ZMANIM_OPTIONS,
};

/** Storage keys, the same names the Xamarin app used. */
export const SETTING_KEYS: Readonly<Record<SettingName, string>> = {
    language: 'Language',
    nusach: 'Nusach',
    gender: 'Gender',
    prayingMode: 'PrayingMode',
    isInMourningHouse: 'IsInMourningHouse',
    isKadishYatomOpen: 'IsKadishYatomOpen',
    purimDays: 'PurimDays',
    isInIsrael: 'IsInIsrael',
    useLocation: 'UseLocation',
    theme: 'Theme',
    accent: 'AccentColor',
    useLargeFont: 'UseLargeFont',
    usePinchTextSize: 'UsePinchTextSize',
    pinchedTextSize: 'PinchedTextSize',
    autoScrollSpeed: 'AutoScrollSpeed',
    showVeanenu: 'ShowVeanenu',
    timeCalcMethod: 'TimeCalcMethod',
    candleLightingMinutes: 'CandleLightingMinutes',
    shabbatEnd: 'ShabbatEnd',
    alot: 'Alot',
    nightfall: 'Nightfall',
};

/** Settings that change times or texts, so screens showing them must reload (`Settings.TimeAffecingSettings`). */
export const TIME_AFFECTING_SETTINGS: ReadonlySet<SettingName> = new Set<SettingName>([
    'useLocation',
    'timeCalcMethod',
    'candleLightingMinutes',
    'shabbatEnd',
    'alot',
    'nightfall',
    'isInIsrael',
    'nusach',
    'gender',
    'isInMourningHouse',
    'purimDays',
]);
