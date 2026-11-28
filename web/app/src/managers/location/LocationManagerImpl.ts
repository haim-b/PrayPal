import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { LocationService, PermissionsService, type Geoposition } from '@praypal/contracts';
import { SettingsManager } from '../settings/SettingsManager';
import type { LocationManager } from './LocationManager';

/** Remembers that the first-use location prompt was shown (Xamarin's `HasBeenRequestedAsync`). */
export const LOCATION_REQUESTED_KEY = 'LocationPermissionRequested';
/** A position is reused for this long, since every screen refresh asks for it. */
const CACHE_MS = 5 * 60 * 1000;

@injectable()
export class LocationManagerImpl implements LocationManager {
    private cached: { position: Geoposition; at: number } | undefined;

    constructor(
        @inject(LocationService) private readonly locationService: LocationService,
        @inject(PermissionsService) private readonly permissionsService: PermissionsService,
        @inject(SettingsManager) private readonly settingsManager: SettingsManager,
        @inject(Logger) private readonly logger: Logger,
    ) {}

    async getCurrentPosition(): Promise<Geoposition | undefined> {
        await this.requestOnFirstUse();

        if (!this.settingsManager.get('useLocation') || !this.locationService.isSupported) {
            return undefined;
        }

        if (this.cached && Date.now() - this.cached.at < CACHE_MS) {
            return this.cached.position;
        }

        try {
            const position = await this.locationService.getCurrentPosition();
            this.cached = { position, at: Date.now() };
            return position;
        } catch (error) {
            const exception = error instanceof Error ? error : undefined;

            if ((await this.permissionsService.check('location')) === 'denied') {
                this.logger.error('Location is not allowed. Turning it off.', exception);
                await this.settingsManager.set('useLocation', false);
            } else {
                this.logger.error('Failed to get the location.', exception);
            }

            return this.cached?.position;
        }
    }

    /** Like the Xamarin app: the first time location is needed, ask for it, and turn it on if allowed. */
    private async requestOnFirstUse(): Promise<void> {
        if (this.settingsManager.get('useLocation') || !this.locationService.isSupported) {
            return;
        }
        if (await this.settingsManager.getValue(LOCATION_REQUESTED_KEY)) {
            return;
        }

        await this.settingsManager.setValue(LOCATION_REQUESTED_KEY, 'true');

        try {
            if ((await this.permissionsService.request('location')) === 'granted') {
                await this.settingsManager.set('useLocation', true);
            }
        } catch (error) {
            this.logger.error('Failed to ask for the location permission.', error instanceof Error ? error : undefined);
        }
    }
}
