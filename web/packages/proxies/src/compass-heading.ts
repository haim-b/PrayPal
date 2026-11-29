/**
 * The heading the prayer compass shows, from the device's rotation (issue #60). `CompassPlugin.java` does the same on
 * Android.
 *
 * The heading is where the top of the device points (the app is portrait only), so the arrow drawn on the screen turns
 * the right way however the device is tilted. Held near upright, the top points up and gives no steady direction, so
 * the back of the device is used instead.
 */

const RAD = Math.PI / 180;

/** The top of the screen gives the heading until it is within 25° of straight up (or down). */
export const MIN_TOP_HORIZONTAL = Math.sin(25 * RAD);

/** A rotation matrix, row-major, from the device's axes to the earth's (x east, y north, z up). */
export type RotationMatrix = readonly [number, number, number, number, number, number, number, number, number];

/** The rotation of a `deviceorientation` event: alpha about z, then beta about x, then gamma about y, in degrees. */
export function rotationFromEuler(alpha: number, beta: number, gamma: number): RotationMatrix {
    const [cA, sA] = [Math.cos(alpha * RAD), Math.sin(alpha * RAD)];
    const [cB, sB] = [Math.cos(beta * RAD), Math.sin(beta * RAD)];
    const [cG, sG] = [Math.cos(gamma * RAD), Math.sin(gamma * RAD)];
    return [
        cA * cG - sA * sB * sG,
        -sA * cB,
        cA * sG + sA * sB * cG,
        sA * cG + cA * sB * sG,
        cA * cB,
        sA * sG - cA * sB * cG,
        -cB * sG,
        sB,
        cB * cG,
    ];
}

/** The heading, in degrees clockwise from the north the rotation is measured from. */
export function headingFromRotation(r: RotationMatrix): number {
    // The top of the device, in its own axes, is +y; its back is -z.
    const top = { east: r[1], north: r[4] };
    const back = { east: -r[2], north: -r[5] };
    const direction = Math.hypot(top.east, top.north) >= MIN_TOP_HORIZONTAL ? top : back;
    return normalizeDegrees(Math.atan2(direction.east, direction.north) / RAD);
}

export function normalizeDegrees(degrees: number): number {
    return ((degrees % 360) + 360) % 360;
}
