import type { Geoposition } from '@praypal/contracts';

/** The device position, when the user allows it (`LocationService.cs`). */
export interface LocationManager {
    /** Undefined when location is off, not allowed, or unavailable. */
    getCurrentPosition(): Promise<Geoposition | undefined>;
}
export const LocationManager = Symbol.for('LocationManager');
