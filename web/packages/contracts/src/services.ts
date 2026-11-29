import { GeoFix, Geoposition } from './geoposition';

/** Key-value persistence for settings (Capacitor Preferences / localStorage). */
export interface SettingsService {
    get(key: string): Promise<string | undefined>;
    set(key: string, value: string): Promise<void>;
    remove(key: string): Promise<void>;
}
export const SettingsService = Symbol.for('SettingsService');

export interface LocationService {
    readonly isSupported: boolean;
    /** Throws when the position is unavailable or permission is denied. */
    getCurrentPosition(): Promise<Geoposition>;
    /** A recent, accurate fix with the speed, if any. Throws like `getCurrentPosition`. */
    getFix(): Promise<GeoFix>;
}
export const LocationService = Symbol.for('LocationService');

export type PermissionStatus = 'granted' | 'denied' | 'prompt';
export type PermissionKind = 'location' | 'camera' | 'motion';

export interface PermissionsService {
    check(kind: PermissionKind): Promise<PermissionStatus>;
    request(kind: PermissionKind): Promise<PermissionStatus>;
}
export const PermissionsService = Symbol.for('PermissionsService');

/** Stops a subscription. */
export type Unsubscribe = () => void;

/** A compass reading. */
export interface CompassReading {
    /**
     * Where the top of the screen points (or the back of the device, when it is held upright), in degrees clockwise
     * from true north.
     */
    readonly heading: number;
    /** Whether the compass needs calibrating; undefined when the device doesn't tell. */
    readonly needsCalibration?: boolean;
}

export interface CompassService {
    readonly isSupported: boolean;
    /** Calls `onReading` with each reading. `position` gives the magnetic declination there, to turn to true north. */
    watchHeading(position: Geoposition, onReading: (reading: CompassReading) => void): Promise<Unsubscribe>;
}
export const CompassService = Symbol.for('CompassService');

export interface CameraService {
    readonly isSupported: boolean;
    openFrontCamera(): Promise<MediaStream>;
}
export const CameraService = Symbol.for('CameraService');

/** Loads a bundled text resource (generated from the app's .resx files). */
export interface TextResourcesService {
    load(name: string): Promise<Readonly<Record<string, string>>>;
}
export const TextResourcesService = Symbol.for('TextResourcesService');

export interface TelemetryService {
    trackError(error: Error, context?: Record<string, unknown>): void;
    trackEvent(name: string, properties?: Record<string, string>): void;
}
export const TelemetryService = Symbol.for('TelemetryService');

/** Keeps the screen from turning off. Where it isn't supported, both calls do nothing. */
export interface ScreenWakeService {
    readonly isSupported: boolean;
    /** Keeps the screen on until `allowSleep`, also after the app returns from the background. */
    keepOn(): Promise<void>;
    /** Back to the device's own screen timeout. */
    allowSleep(): Promise<void>;
}
export const ScreenWakeService = Symbol.for('ScreenWakeService');

export interface ExternalLinksService {
    openEmail(to: string, subject?: string): Promise<void>;
    openUrl(url: string): Promise<void>;
}
export const ExternalLinksService = Symbol.for('ExternalLinksService');
