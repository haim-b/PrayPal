import type { CompassService, Unsubscribe } from '@praypal/contracts';

/** iOS Safari adds the compass heading to orientation events. */
interface IosDeviceOrientationEvent extends DeviceOrientationEvent {
    readonly webkitCompassHeading?: number;
}

/**
 * Compass heading from the device orientation sensors.
 * Android/Chrome sends `deviceorientationabsolute` (alpha counts counter-clockwise from north);
 * iOS sends `deviceorientation` with `webkitCompassHeading` (clockwise from north).
 * Ask for the 'motion' permission first on iOS.
 */
export class DeviceOrientationCompassProxy implements CompassService {
    readonly isSupported: boolean = typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;

    async watchHeading(onHeading: (headingDegrees: number) => void): Promise<Unsubscribe> {
        if (!this.isSupported) {
            throw new Error('Device orientation is not supported.');
        }

        const eventName = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';

        const handler = (event: Event) => {
            const heading = toHeading(event as IosDeviceOrientationEvent);
            if (heading !== undefined) {
                onHeading(heading);
            }
        };

        window.addEventListener(eventName, handler);
        return () => window.removeEventListener(eventName, handler);
    }
}

function toHeading(event: IosDeviceOrientationEvent): number | undefined {
    if (typeof event.webkitCompassHeading === 'number' && !Number.isNaN(event.webkitCompassHeading)) {
        return event.webkitCompassHeading;
    }

    if (event.absolute && event.alpha !== null) {
        return (360 - event.alpha) % 360;
    }

    return undefined;
}
