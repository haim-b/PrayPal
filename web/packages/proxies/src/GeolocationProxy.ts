import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import type { GeoFix, Geoposition, LocationService } from '@praypal/contracts';

/** How old a cached position may be. The Xamarin app used the last known location, so an old fix is fine. */
const MAXIMUM_AGE_MS = 30 * 60 * 1000;
/** The Xamarin app gave up after 7 seconds. */
const TIMEOUT_MS = 7000;
/** A movement fix must be recent; GPS can take a while to answer. */
const FIX_MAXIMUM_AGE_MS = 60 * 1000;
const FIX_TIMEOUT_MS = 15000;

/** Device location through Capacitor Geolocation (the browser Geolocation API on the web). */
export class GeolocationProxy implements LocationService {
    readonly isSupported: boolean =
        Capacitor.isNativePlatform() || (typeof navigator !== 'undefined' && 'geolocation' in navigator);

    async getCurrentPosition(): Promise<Geoposition> {
        const position = await Geolocation.getCurrentPosition({
            enableHighAccuracy: false,
            timeout: TIMEOUT_MS,
            maximumAge: MAXIMUM_AGE_MS,
        });

        return {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            altitude: position.coords.altitude ?? undefined,
        };
    }

    async getFix(): Promise<GeoFix> {
        const position = await Geolocation.getCurrentPosition({
            enableHighAccuracy: true,
            timeout: FIX_TIMEOUT_MS,
            maximumAge: FIX_MAXIMUM_AGE_MS,
        });

        return {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            altitude: position.coords.altitude ?? undefined,
            speed: position.coords.speed ?? undefined,
            timestamp: position.timestamp,
        };
    }
}
