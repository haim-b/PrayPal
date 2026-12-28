import { Gender, Nusach, Theme, TimeCalcMethod } from '@praypal/contracts';

/** The user's settings (from the static `Settings` class in C#). */
export interface AppSettings {
    language: string;
    nusach: Nusach;
    /** Whose wording the prayers have (issue #67). */
    gender: Gender;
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
}

export type SettingName = keyof AppSettings;

export const DEFAULT_SETTINGS: Readonly<AppSettings> = {
    language: 'he',
    nusach: Nusach.Sfard,
    gender: Gender.Both,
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
};

/** Storage keys, the same names the Xamarin app used. */
export const SETTING_KEYS: Readonly<Record<SettingName, string>> = {
    language: 'Language',
    nusach: 'Nusach',
    gender: 'Gender',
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
};

/** Settings that change times or texts, so screens showing them must reload (`Settings.TimeAffecingSettings`). */
export const TIME_AFFECTING_SETTINGS: ReadonlySet<SettingName> = new Set<SettingName>([
    'useLocation',
    'timeCalcMethod',
    'isInIsrael',
    'nusach',
    'gender',
]);
