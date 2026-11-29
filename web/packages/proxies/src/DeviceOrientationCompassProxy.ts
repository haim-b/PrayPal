import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { CompassReading, CompassService, Geoposition, Unsubscribe } from '@praypal/contracts';
import { headingFromRotation, rotationFromEuler } from './compass-heading';

/** The app's own Android plugin (`CompassPlugin.java`). */
interface CompassPlugin {
    start(options: { latitude: number; longitude: number; altitude?: number }): Promise<void>;
    stop(): Promise<void>;
    addListener(event: 'reading', listener: (reading: CompassReading) => void): Promise<PluginListenerHandle>;
}

const NativeCompass = registerPlugin<CompassPlugin>('Compass');
const hasNativeCompass = () => Capacitor.isPluginAvailable('Compass');

/** iOS Safari adds the compass heading and its accuracy to orientation events. */
interface IosDeviceOrientationEvent extends DeviceOrientationEvent {
    readonly webkitCompassHeading?: number;
    readonly webkitCompassAccuracy?: number;
}

/** iOS's accuracy, in degrees either way, beyond which the compass needs calibrating (negative: no reading). */
const MAX_IOS_ACCURACY = 20;

/**
 * The compass heading (issue #60).
 *
 * On Android, the app's own plugin reads the fused rotation sensor, turns magnetic north to true north for the
 * position, and tells when the magnetometer needs calibrating; the WebView can do neither.
 *
 * Elsewhere (the browser) it comes from the orientation events: Chrome's `deviceorientationabsolute`, or iOS's
 * `webkitCompassHeading`. Both are measured from magnetic north, which browsers don't correct; only iOS tells the
 * accuracy. Ask for the 'motion' permission first on iOS.
 */
export class DeviceOrientationCompassProxy implements CompassService {
    get isSupported(): boolean {
        return hasNativeCompass() || (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window);
    }

    async watchHeading(position: Geoposition, onReading: (reading: CompassReading) => void): Promise<Unsubscribe> {
        if (hasNativeCompass()) {
            const listener = await NativeCompass.addListener('reading', onReading);
            try {
                await NativeCompass.start({
                    latitude: position.latitude,
                    longitude: position.longitude,
                    altitude: position.altitude,
                });
            } catch (error) {
                await listener.remove();
                throw error;
            }
            return () => {
                void listener.remove();
                void NativeCompass.stop();
            };
        }

        if (!this.isSupported) {
            throw new Error('Device orientation is not supported.');
        }

        const eventName = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';

        const handler = (event: Event) => {
            const reading = toReading(event as IosDeviceOrientationEvent);
            if (reading) {
                onReading(reading);
            }
        };

        window.addEventListener(eventName, handler);
        return () => window.removeEventListener(eventName, handler);
    }
}

function toReading(event: IosDeviceOrientationEvent): CompassReading | undefined {
    if (typeof event.webkitCompassHeading === 'number' && !Number.isNaN(event.webkitCompassHeading)) {
        // Already for the top of the device, however it is tilted.
        const accuracy = event.webkitCompassAccuracy;
        return {
            heading: event.webkitCompassHeading,
            needsCalibration: typeof accuracy === 'number' ? accuracy < 0 || accuracy > MAX_IOS_ACCURACY : undefined,
        };
    }

    if (event.absolute && event.alpha !== null && event.beta !== null && event.gamma !== null) {
        return { heading: headingFromRotation(rotationFromEuler(event.alpha, event.beta, event.gamma)) };
    }

    return undefined;
}

