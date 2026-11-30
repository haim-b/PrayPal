import { inject, injectable } from 'inversify';
import EventBus from 'js-event-bus';
import { Logger } from 'logger-interface';
import { action, computed, makeObservable, observable, runInAction } from 'mobx';
import { InteractionManager } from 'mvvm-mobx';
import {
    MultipleConcurrentInteractionManager,
    NotificationsInteractionManager,
    PaneViewModelBase,
    subscribe,
} from 'mvvm-lib-local';
import { Theme } from '@praypal/contracts';
import { SettingsChangedEventPayload } from '../../managers/settings/settings-events';
import { SettingsManager } from '../../managers/settings/SettingsManager';

/**
 * The app itself, for its whole run: loads the settings before any page shows, owns the toasts, and gives the
 * shell the theme. Pages hang off `MainViewModel`, not here.
 */
@injectable()
export class AppViewModel extends PaneViewModelBase {
    @observable isInitialized = false;
    @observable theme: Theme = Theme.FromOS;
    @observable accent = '';

    constructor(
        @inject(SettingsManager) private readonly settingsManager: SettingsManager,
        @inject(NotificationsInteractionManager) readonly notifications: MultipleConcurrentInteractionManager,
        @inject(EventBus) eventBus: EventBus,
        @inject(InteractionManager) interactionManager: InteractionManager,
        @inject(Logger) logger: Logger,
    ) {
        super(interactionManager, logger);
        makeObservable(this);

        subscribe(eventBus, SettingsChangedEventPayload, ({ settingName }) => {
            if (settingName === 'theme' || settingName === 'accent') {
                this.readAppearance();
            }
        });

        void this.init();
    }

    /** The color mode to show; undefined follows the system. */
    @computed get forcedColorMode(): 'light' | 'dark' | undefined {
        switch (this.theme) {
            case Theme.Light:
                return 'light';
            case Theme.Dark:
                return 'dark';
            default:
                return undefined;
        }
    }

    private async init(): Promise<void> {
        await this.runLongWork(async () => {
            try {
                await this.settingsManager.load();
            } catch (error) {
                // The defaults still make a working app.
                this.logger.error('Failed to load the settings.', error instanceof Error ? error : undefined);
            }

            runInAction(() => {
                this.readAppearance();
                this.isInitialized = true;
            });
        });
    }

    @action private readAppearance(): void {
        this.theme = this.settingsManager.get('theme');
        this.accent = this.settingsManager.get('accent');
    }
}
