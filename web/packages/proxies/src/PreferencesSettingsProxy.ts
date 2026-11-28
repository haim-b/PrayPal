import { Preferences } from '@capacitor/preferences';
import type { SettingsService } from '@praypal/contracts';

/**
 * Settings persisted through Capacitor Preferences: native key-value storage on Android/iOS, localStorage on the web.
 * Values are cached in memory after the first read.
 */
export class PreferencesSettingsProxy implements SettingsService {
    private readonly cache = new Map<string, string | undefined>();

    async get(key: string): Promise<string | undefined> {
        if (this.cache.has(key)) {
            return this.cache.get(key);
        }

        const { value } = await Preferences.get({ key });
        const result = value ?? undefined;
        this.cache.set(key, result);
        return result;
    }

    async set(key: string, value: string): Promise<void> {
        this.cache.set(key, value);
        await Preferences.set({ key, value });
    }

    async remove(key: string): Promise<void> {
        this.cache.set(key, undefined);
        await Preferences.remove({ key });
    }
}
