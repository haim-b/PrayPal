import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { action, computed, makeObservable, observable, runInAction } from 'mobx';
import { handleActiveAwareWithCallback, type ActiveAware } from 'mvvm-lib';
import { CompassService, PermissionsService, type PermissionStatus, type Unsubscribe } from '@praypal/contracts';
import { getBearingToHarHabayit } from '@praypal/content';
import { t } from '../../../i18n';
import { LocationManager } from '../../../managers/location/LocationManager';
import { SettingsManager } from '../../../managers/settings/SettingsManager';

/**
 * A compass arrow pointing to the Temple Mount (`PrayerDirectionViewModel.cs`). It runs while it is active, which
 * `ViewModelPresenter` makes it while it is shown: on its page, or in its open panel at the top of a prayer.
 */
@injectable()
export class CompassViewModel implements ActiveAware {
    @observable isActive = false;
    @observable bearing: number | undefined = undefined;
    @observable heading: number | undefined = undefined;
    @observable errorMessage: string | undefined = undefined;

    private stopCompass: Unsubscribe | undefined;
    private activation = 0;

    constructor(
        @inject(LocationManager) private readonly locationManager: LocationManager,
        @inject(SettingsManager) private readonly settingsManager: SettingsManager,
        @inject(CompassService) private readonly compassService: CompassService,
        @inject(PermissionsService) private readonly permissionsService: PermissionsService,
        @inject(Logger) private readonly logger: Logger,
    ) {
        makeObservable(this);
        handleActiveAwareWithCallback(
            this,
            () => void this.activate(),
            () => this.deactivate(),
        );
    }

    /** The arrow's rotation, in degrees clockwise from the top of the screen. */
    @computed get angle(): number | undefined {
        return this.bearing === undefined || this.heading === undefined ? undefined : this.bearing - this.heading;
    }

    private async activate(): Promise<void> {
        const activation = ++this.activation;
        runInAction(() => (this.errorMessage = undefined));

        // Asked first, before anything waits: iOS lets a page ask for the motion sensors only while handling a tap
        // (opening the panel is one). Elsewhere the sensors need no permission and this answers 'granted'.
        const motionPermission: Promise<PermissionStatus> | undefined = this.compassService.isSupported
            ? this.permissionsService.request('motion').catch((): PermissionStatus => 'denied')
            : undefined;

        try {
            const position = await this.locationManager.getCurrentPosition();

            if (activation !== this.activation) {
                return;
            }

            if (!position) {
                this.showError(
                    this.settingsManager.get('useLocation') ? t('AqcuiringCurrentLocationFailed') : t('NeedToEnableAppLocationMessage'),
                );
                return;
            }

            runInAction(() => (this.bearing = getBearingToHarHabayit(position)));

            if (!motionPermission) {
                this.showError(t('CompassNotSupported'));
                return;
            }

            if ((await motionPermission) !== 'granted') {
                if (activation === this.activation) {
                    this.showError(t('CompassPermissionNeeded'));
                }
                return;
            }

            const stop = await this.compassService.watchHeading((heading) => runInAction(() => (this.heading = heading)));

            if (activation !== this.activation) {
                stop();
                return;
            }

            this.stopCompass = stop;
        } catch (error) {
            this.logger.error('Failed to start the prayer direction.', error instanceof Error ? error : undefined);
            this.showError(error instanceof Error ? error.message : String(error));
        }
    }

    @action private deactivate(): void {
        this.activation++;
        this.stopCompass?.();
        this.stopCompass = undefined;
        this.heading = undefined;
    }

    @action private showError(message: string): void {
        this.errorMessage = message;
    }
}
