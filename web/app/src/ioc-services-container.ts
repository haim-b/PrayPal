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
import { sentryDsn } from './telemetry';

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
    registerProxy<TelemetryService>(TelemetryService, sentryDsn ? SentryTelemetryProxy : ConsoleTelemetryProxy);
}
