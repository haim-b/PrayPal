export interface Geoposition {
    readonly longitude: number;
    readonly latitude: number;
    readonly altitude?: number;
}

/** A fresh position fix, for telling whether the device is moving. */
export interface GeoFix extends Geoposition {
    /** Meters per second, when the device reports it. */
    readonly speed?: number;
    /** When the fix was taken, in milliseconds since the epoch. */
    readonly timestamp: number;
}
