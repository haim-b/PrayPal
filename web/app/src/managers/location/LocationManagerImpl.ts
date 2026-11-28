import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { LocationService, PermissionsService, type GeoFix, type Geoposition } from '@praypal/contracts';
import { SettingsManager } from '../settings/SettingsManager';
import type { LocationManager } from './LocationManager';

/** Remembers that the first-use location prompt was shown (Xamarin's `HasBeenRequestedAsync`). */
export const LOCATION_REQUESTED_KEY = 'LocationPermissionRequested';
/** A position is reused for this long, since every screen refresh asks for it. */
const CACHE_MS = 5 * 60 * 1000;
/** Faster than this is travelling, not walking: 20 km/h. */
export const TRAVELLING_SPEED_MPS = 20 / 3.6;
/** Two fixes further apart than this are too old to give a speed. */
const MAX_FIX_GAP_MS = 30 * 60 * 1000;

/** The distance between two positions, in meters (haversine). */
function distanceMeters(a: Geoposition, b: Geoposition): number {
    const r = 6371000;
    const rad = (d: number) => (d * Math.PI) / 180;
    const dLat = rad(b.latitude - a.latitude);
    const dLon = rad(b.longitude - a.longitude);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
    return 2 * r * Math.asin(Math.sqrt(h));
}

/** The fix's own speed, or else the average speed since the previous fix. */
export function getSpeed(fix: GeoFix, previous: GeoFix | undefined): number | undefined {
    if (fix.speed !== undefined) {
        return fix.speed;
    }

    const seconds = previous ? (fix.timestamp - previous.timestamp) / 1000 : 0;
    if (!previous || seconds <= 0 || seconds * 1000 > MAX_FIX_GAP_MS) {
        return undefined;
    }

    return distanceMeters(previous, fix) / seconds;
}

@injectable()
export class LocationManagerImpl implements LocationManager {
    private cached: { position: Geoposition; at: number } | undefined;
    private lastFix: GeoFix | undefined;
    private travelling: { value: boolean; at: number } | undefined;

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

    forgetCached(): void {
        this.cached = undefined;
        this.travelling = undefined;
    }

    async isTravelling(): Promise<boolean> {
        if (!this.settingsManager.get('useLocation') || !this.locationService.isSupported) {
            return false;
        }

        if (this.travelling && Date.now() - this.travelling.at < CACHE_MS) {
            return this.travelling.value;
        }

        let value = false;
        try {
            const fix = await this.locationService.getFix();
            if (fix.timestamp !== this.lastFix?.timestamp) {
                const speed = getSpeed(fix, this.lastFix);
                value = speed !== undefined && speed >= TRAVELLING_SPEED_MPS;
                this.lastFix = fix;
            } else {
                value = this.travelling?.value ?? false;
            }
        } catch (error) {
            this.logger.warn(`Failed to get a location fix for the speed: ${String(error)}`);
        }

        this.travelling = { value, at: Date.now() };
        return value;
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
