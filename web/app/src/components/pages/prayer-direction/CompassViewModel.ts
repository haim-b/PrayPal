import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { action, computed, makeObservable, observable, runInAction } from 'mobx';
import { handleActiveAwareWithCallback, type ActiveAware } from 'mvvm-lib';
import { RelayCommand } from 'mvvm-mobx';
import { CompassService, PermissionsService, type PermissionStatus, type Unsubscribe } from '@praypal/contracts';
import { getBearingToHarHabayit } from '@praypal/content';
import { t } from '../../../i18n';
import { LocationManager } from '../../../managers/location/LocationManager';
import { SettingsManager } from '../../../managers/settings/SettingsManager';

/**
 * A compass arrow pointing to the Temple Mount (`PrayerDirectionViewModel.cs`). It runs while it is active, which
 * `ViewModelPresenter` makes it while it is shown: on its page, or in a prayer's prayer direction dialog.
 */
@injectable()
export class CompassViewModel implements ActiveAware {
    @observable isActive = false;
    @observable bearing: number | undefined = undefined;
    @observable heading: number | undefined = undefined;
    /** Whether the compass needs calibrating; undefined when the device doesn't tell (issue #60). */
    @observable needsCalibration: boolean | undefined = undefined;
    @observable errorMessage: string | undefined = undefined;
    /** The permission the compass is missing, which the view offers to allow right there. */
    @observable missingPermission: 'location' | 'motion' | undefined = undefined;

    readonly allowCommand: RelayCommand;

    private stopCompass: Unsubscribe | undefined;
    private activation = 0;

    constructor(
        @inject(LocationManager) private readonly locationManager: LocationManager,
        @inject(SettingsManager) private readonly settingsManager: SettingsManager,
        @inject(CompassService) private readonly compassService: CompassService,
        @inject(PermissionsService) private readonly permissionsService: PermissionsService,
        @inject(Logger) private readonly logger: Logger,
    ) {
        this.allowCommand = new RelayCommand(() => this.allow());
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
        runInAction(() => {
            this.errorMessage = undefined;
            this.missingPermission = undefined;
        });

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
                if (this.settingsManager.get('useLocation')) {
                    this.showError(t('AqcuiringCurrentLocationFailed'));
                } else {
                    this.showError(t('CompassLocationPermissionNeeded'), 'location');
                }
                return;
            }

            runInAction(() => (this.bearing = getBearingToHarHabayit(position)));

            if (!motionPermission) {
                this.showError(t('CompassNotSupported'));
                return;
            }

            if ((await motionPermission) !== 'granted') {
                if (activation === this.activation) {
                    this.showError(t('CompassPermissionNeeded'), 'motion');
                }
                return;
            }

            const stop = await this.compassService.watchHeading(position, (reading) =>
                runInAction(() => {
                    this.heading = reading.heading;
                    this.needsCalibration = reading.needsCalibration;
                }),
            );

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
        this.needsCalibration = undefined;
    }

    @action private showError(message: string, missingPermission?: 'location' | 'motion'): void {
        this.errorMessage = message;
        this.missingPermission = missingPermission;
    }

    /** Asks for the missing permission (a tap, which iOS needs for the motion sensors), and starts again if allowed. */
    private async allow(): Promise<void> {
        const kind = this.missingPermission;
        if (!kind) {
            return;
        }

        try {
            if ((await this.permissionsService.request(kind)) !== 'granted') {
                return;
            }
            if (kind === 'location') {
                await this.settingsManager.set('useLocation', true);
                this.locationManager.forgetCached();
            }
        } catch (error) {
            this.logger.error(`Failed to ask for the ${kind} permission.`, error instanceof Error ? error : undefined);
            return;
        }

        if (this.isActive) {
            this.deactivate();
            await this.activate();
        }
    }
}
