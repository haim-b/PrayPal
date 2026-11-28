import type { AppSettings, SettingName } from './app-settings';

/**
 * The user's settings, loaded once at startup and then read synchronously.
 * Changes are saved and announced with `SettingsChangedEventPayload`.
 */
export interface SettingsManager {
    /** Reads every setting from storage. Call once before using `get`. */
    load(): Promise<void>;
    /** Whether this is the app's first run, as `load` found it (`MainViewModel.IsFirstTime`). */
    isFirstRun(): boolean;
    get<K extends SettingName>(name: K): AppSettings[K];
    set<K extends SettingName>(name: K, value: AppSettings[K]): Promise<void>;
    /** Other stored values, such as first-run flags and screen preferences. */
    getValue(key: string): Promise<string | undefined>;
    setValue(key: string, value: string): Promise<void>;
}
export const SettingsManager = Symbol.for('SettingsManager');
