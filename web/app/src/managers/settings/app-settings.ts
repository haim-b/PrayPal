import { Nusach, Theme, TimeCalcMethod } from '@praypal/contracts';

/** The user's settings (from the static `Settings` class in C#). */
export interface AppSettings {
    language: string;
    nusach: Nusach;
    isInIsrael: boolean;
    useLocation: boolean;
    theme: Theme;
    /** The accent color's name in `ACCENT_PALETTES` (issue #10). */
    accent: string;
    useLargeFont: boolean;
    showVeanenu: boolean;
    timeCalcMethod: TimeCalcMethod;
}

export type SettingName = keyof AppSettings;

export const DEFAULT_SETTINGS: Readonly<AppSettings> = {
    language: 'he',
    nusach: Nusach.Sfard,
    isInIsrael: true,
    useLocation: false,
    theme: Theme.FromOS,
    accent: 'blue',
    useLargeFont: false,
    showVeanenu: false,
    timeCalcMethod: TimeCalcMethod.Gra,
};

/** Storage keys, the same names the Xamarin app used. */
export const SETTING_KEYS: Readonly<Record<SettingName, string>> = {
    language: 'Language',
    nusach: 'Nusach',
    isInIsrael: 'IsInIsrael',
    useLocation: 'UseLocation',
    theme: 'Theme',
    accent: 'AccentColor',
    useLargeFont: 'UseLargeFont',
    showVeanenu: 'ShowVeanenu',
    timeCalcMethod: 'TimeCalcMethod',
};

/** Settings that change times or texts, so screens showing them must reload (`Settings.TimeAffecingSettings`). */
export const TIME_AFFECTING_SETTINGS: ReadonlySet<SettingName> = new Set<SettingName>([
    'useLocation',
    'timeCalcMethod',
    'isInIsrael',
    'nusach',
]);
