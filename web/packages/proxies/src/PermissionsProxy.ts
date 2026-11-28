import { Capacitor, registerPlugin } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import type { PermissionKind, PermissionStatus, PermissionsService } from '@praypal/contracts';

/** The app's own Android plugin (`CameraPermissionPlugin.java`); the WebView can't report the camera permission. */
interface CameraPermissionPlugin {
    checkPermissions(): Promise<{ camera: string }>;
    requestPermissions(): Promise<{ camera: string }>;
}

const CameraPermission = registerPlugin<CameraPermissionPlugin>('CameraPermission');
const hasNativeCameraPermission = () => Capacitor.isPluginAvailable('CameraPermission');

/** iOS Safari exposes `requestPermission` on the orientation event constructor. */
interface IosDeviceOrientationEvent {
    requestPermission?: () => Promise<'granted' | 'denied'>;
}

/**
 * Permission checks and requests for location, camera and motion sensors.
 * Native apps use the Capacitor plugin; the web uses the Permissions API, or asks by trying the feature.
 */
export class PermissionsProxy implements PermissionsService {
    /** iOS can't report the motion permission, so remember the answer for this session. */
    private motionStatus: PermissionStatus | undefined;

    async check(kind: PermissionKind): Promise<PermissionStatus> {
        switch (kind) {
            case 'location':
                if (Capacitor.isNativePlatform()) {
                    const { location } = await Geolocation.checkPermissions();
                    return toStatus(location);
                }
                return queryWebPermission('geolocation');
            case 'camera':
                if (hasNativeCameraPermission()) {
                    const { camera } = await CameraPermission.checkPermissions();
                    return toStatus(camera);
                }
                return queryWebPermission('camera');
            case 'motion':
                if (this.motionStatus) {
                    return this.motionStatus;
                }
                return getIosOrientationPermissionRequest() ? 'prompt' : 'granted';
        }
    }

    async request(kind: PermissionKind): Promise<PermissionStatus> {
        switch (kind) {
            case 'location':
                return this.requestLocation();
            case 'camera':
                return requestCamera();
            case 'motion': {
                const requestPermission = getIosOrientationPermissionRequest();
                if (!requestPermission) {
                    return 'granted';
                }
                // Must be called from a user gesture on iOS.
                this.motionStatus = (await requestPermission()) === 'granted' ? 'granted' : 'denied';
                return this.motionStatus;
            }
        }
    }

    private async requestLocation(): Promise<PermissionStatus> {
        if (Capacitor.isNativePlatform()) {
            const { location } = await Geolocation.requestPermissions({ permissions: ['location'] });
            return toStatus(location);
        }

        // Browsers have no request API: asking for a position shows the prompt.
        try {
            await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 10000 });
            return 'granted';
        } catch (error) {
            if (isGeolocationDenied(error)) {
                return 'denied';
            }
            return this.check('location');
        }
    }
}

function toStatus(state: string): PermissionStatus {
    switch (state) {
        case 'granted':
            return 'granted';
        case 'denied':
            return 'denied';
        default:
            return 'prompt';
    }
}

async function queryWebPermission(name: string): Promise<PermissionStatus> {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
        return 'prompt';
    }

    try {
        const result = await navigator.permissions.query({ name: name as PermissionName });
        return toStatus(result.state);
    } catch {
        // Some browsers (and native WebViews) don't know this permission name.
        return 'prompt';
    }
}

async function requestCamera(): Promise<PermissionStatus> {
    if (hasNativeCameraPermission()) {
        const { camera } = await CameraPermission.requestPermissions();
        return toStatus(camera);
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        return 'denied';
    }

    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        stream.getTracks().forEach((track) => track.stop());
        return 'granted';
    } catch (error) {
        if (error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'SecurityError')) {
            return 'denied';
        }
        return queryWebPermission('camera');
    }
}

function getIosOrientationPermissionRequest(): (() => Promise<'granted' | 'denied'>) | undefined {
    if (typeof DeviceOrientationEvent === 'undefined') {
        return undefined;
    }
    const request = (DeviceOrientationEvent as unknown as IosDeviceOrientationEvent).requestPermission;
    return typeof request === 'function' ? request.bind(DeviceOrientationEvent) : undefined;
}

function isGeolocationDenied(error: unknown): boolean {
    // GeolocationPositionError.PERMISSION_DENIED is 1; Capacitor wraps it with a message instead.
    if (typeof error === 'object' && error !== null) {
        const { code, message } = error as { code?: unknown; message?: unknown };
        if (code === 1) {
            return true;
        }
        if (typeof message === 'string' && /denied/i.test(message)) {
            return true;
        }
    }
    return false;
}
