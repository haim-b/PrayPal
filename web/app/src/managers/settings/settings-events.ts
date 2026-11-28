import type { SettingName } from './app-settings';

/** Published on the EventBus after a setting changes (replaces `ISettingsListener`). */
export class SettingsChangedEventPayload {
    static readonly eventName = 'SettingsChanged';

    constructor(readonly settingName: SettingName) {}
}
