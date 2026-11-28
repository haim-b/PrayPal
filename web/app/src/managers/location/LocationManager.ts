import type { Geoposition } from '@praypal/contracts';

/** The device position, when the user allows it (`LocationService.cs`). */
export interface LocationManager {
    /** Undefined when location is off, not allowed, or unavailable. */
    getCurrentPosition(): Promise<Geoposition | undefined>;
    /** Whether the device is travelling faster than walking. False when location is off or unavailable. */
    isTravelling(): Promise<boolean>;
    /** Drops the cached position and travelling answer, so the next calls ask the device again. */
    forgetCached(): void;
}
export const LocationManager = Symbol.for('LocationManager');
