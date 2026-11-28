import { inject, injectable } from 'inversify';
import EventBus from 'js-event-bus';
import { Logger } from 'logger-interface';
import { publish } from 'mvvm-lib-local';
import { SettingsService } from '@praypal/contracts';
import { DEFAULT_SETTINGS, SETTING_KEYS, type AppSettings, type SettingName } from './app-settings';
import { SettingsChangedEventPayload } from './settings-events';
import type { SettingsManager } from './SettingsManager';

/** The Xamarin Preferences key. */
const APP_ALREADY_RAN_KEY = 'AppAlreadyRan';

@injectable()
export class SettingsManagerImpl implements SettingsManager {
    private readonly values: AppSettings = { ...DEFAULT_SETTINGS };
    private firstRun = false;

    constructor(
        @inject(SettingsService) private readonly settingsService: SettingsService,
        @inject(EventBus) private readonly eventBus: EventBus,
        @inject(Logger) private readonly logger: Logger,
    ) {}

    async load(): Promise<void> {
        const names = Object.keys(SETTING_KEYS) as SettingName[];
        await Promise.all(
            names.map(async (name) => {
                const stored = await this.settingsService.get(SETTING_KEYS[name]);
                if (stored !== undefined) {
                    this.assign(name, parse(DEFAULT_SETTINGS[name], stored));
                }
            }),
        );

        this.firstRun = (await this.settingsService.get(APP_ALREADY_RAN_KEY)) !== 'true';
        if (this.firstRun) {
            await this.settingsService.set(APP_ALREADY_RAN_KEY, 'true');
        }
    }

    isFirstRun(): boolean {
        return this.firstRun;
    }

    get<K extends SettingName>(name: K): AppSettings[K] {
        return this.values[name];
    }

    async set<K extends SettingName>(name: K, value: AppSettings[K]): Promise<void> {
        if (this.values[name] === value) {
            return;
        }

        this.values[name] = value;
        try {
            await this.settingsService.set(SETTING_KEYS[name], String(value));
        } catch (error) {
            this.logger.error(`Failed to save the setting ${name}.`, error instanceof Error ? error : undefined);
        }
        publish(this.eventBus, new SettingsChangedEventPayload(name));
    }

    getValue(key: string): Promise<string | undefined> {
        return this.settingsService.get(key);
    }

    setValue(key: string, value: string): Promise<void> {
        return this.settingsService.set(key, value);
    }

    private assign<K extends SettingName>(name: K, value: AppSettings[K] | undefined): void {
        if (value !== undefined) {
            this.values[name] = value;
        }
    }
}

/** Parses a stored string into the type of the default value. Unreadable values are ignored. */
function parse<T>(defaultValue: T, stored: string): T | undefined {
    switch (typeof defaultValue) {
        case 'boolean':
            if (stored === 'true' || stored === 'false') {
                return (stored === 'true') as T;
            }
            return undefined;
        case 'number': {
            const n = Number(stored);
            return Number.isFinite(n) ? (n as T) : undefined;
        }
        default:
            return stored as T;
    }
}
