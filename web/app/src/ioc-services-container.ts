/** Contract services bound to their proxies (the transport layer). All singletons. */
import type { Container, ServiceIdentifier } from 'inversify';
import {
    CameraService,
    CompassService,
    ExternalLinksService,
    LocationService,
    PermissionsService,
    ScreenWakeService,
    SettingsService,
    TelemetryService,
    TextResourcesService,
} from '@praypal/contracts';
import {
    BrowserExternalLinksProxy,
    BundledTextResourcesProxy,
    ConsoleTelemetryProxy,
    DeviceOrientationCompassProxy,
    GeolocationProxy,
    MediaDevicesCameraProxy,
    PermissionsProxy,
    PreferencesSettingsProxy,
    ScreenWakeLockProxy,
    SentryTelemetryProxy,
} from '@praypal/proxies';

/** Reporting goes to Sentry in release builds that have a DSN, and to the console otherwise. */
const useSentry = import.meta.env.PROD && !!import.meta.env.VITE_SENTRY_DSN;

export function registerServices(container: Container): void {
    function registerProxy<TService>(token: ServiceIdentifier<TService>, ProxyCtor: new () => TService): void {
        container
            .bind<TService>(token)
            .toDynamicValue(() => new ProxyCtor())
            .inSingletonScope();
    }

    registerProxy(SettingsService, PreferencesSettingsProxy);
    registerProxy(LocationService, GeolocationProxy);
    registerProxy(PermissionsService, PermissionsProxy);
    registerProxy(CompassService, DeviceOrientationCompassProxy);
    registerProxy(CameraService, MediaDevicesCameraProxy);
    registerProxy(TextResourcesService, BundledTextResourcesProxy);
    registerProxy(ExternalLinksService, BrowserExternalLinksProxy);
    registerProxy(ScreenWakeService, ScreenWakeLockProxy);
    registerProxy<TelemetryService>(TelemetryService, useSentry ? SentryTelemetryProxy : ConsoleTelemetryProxy);
}
